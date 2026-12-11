import { readFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { parseArgs } from "node:util";

import { planSync, type LiveToken, type PaperToken, type SyncPlan } from "./paper-tokens.ts";

import { connectPaper, isObject, tool, type Json } from "./paper-client.ts";

type Resource = { id: string; name: string; type: string; parentId?: string; archived?: boolean };
type TokenResult = { name: string; result?: string; error?: string };

const { values: args } = parseArgs({
  options: {
    apply: { type: "boolean", default: false },
    folder: { type: "string", default: "put.io" },
    file: { type: "string", multiple: true },
  },
});

function listOf<T>(value: unknown, key: string, check: (item: Json) => boolean): T[] {
  if (!Array.isArray(value)) throw new Error(`Paper reply has no ${key} list`);
  for (const item of value) if (!isObject(item) || !check(item)) throw new Error(`Paper reply has a malformed ${key} entry: ${JSON.stringify(item)}`);
  return value as T[];
}

const resources = async (parentId?: string): Promise<Resource[]> =>
  listOf<Resource>((await tool("list_resources", { limit: 200, ...(parentId ? { parentId } : {}) })).resources, "resources", (r) => typeof r.id === "string" && typeof r.name === "string");

const liveTokens = async (fileId: string): Promise<LiveToken[]> =>
  listOf<LiveToken>((await tool("get_tokens", { fileId, format: "json" })).tokens, "tokens", (t) => typeof t.name === "string" && typeof t.type === "string");

async function writeTokens(name: "create_tokens" | "set_tokens", fileId: string, tokens: Json[], expected: string): Promise<string[]> {
  if (tokens.length === 0) return [];
  const results = listOf<TokenResult>((await tool(name, { fileId, tokens })).tokens, "tokens", (t) => typeof t.name === "string");
  return results.filter((r) => r.result !== expected).map((r) => `${r.name}: ${r.error ?? r.result ?? "no result"}`);
}

async function usedBy(fileId: string, tokenName: string): Promise<number> {
  const found = await tool("find_nodes", { fileId, filters: [{ styleValue: `var(${tokenName})` }] });
  return typeof found.total === "number" ? found.total : listOf<Json>(found.nodes, "nodes", () => true).length;
}

const summary = (plan: SyncPlan, blocked: string[]): string =>
  `create ${plan.create.length}, update ${plan.update.length}, delete ${plan.stale.length - blocked.length}, blocked ${blocked.length + plan.retyped.length}`;

async function main(): Promise<number> {
  const payloadPath = path.join(process.cwd(), "paper/out/tokens.json");
  let payload: { tokens: PaperToken[] };
  try {
    payload = JSON.parse(readFileSync(payloadPath, "utf8")) as { tokens: PaperToken[] };
  } catch (cause) {
    throw new Error("paper/out/tokens.json is missing or unreadable; run pnpm paper:tokens", { cause });
  }

  await connectPaper();

  const folders = (await resources()).filter((r) => r.type === "folder" && r.name === args.folder);
  if (folders.length !== 1) throw new Error(`Expected one Paper folder named "${args.folder}", found ${folders.length}`);
  const files = (await resources(folders[0]?.id)).filter((r) => r.type === "file" && !r.archived && (!args.file || args.file.includes(r.name)));
  if (files.length === 0) throw new Error(`No Paper files to sync in "${args.folder}"`);

  let failed = false;
  for (const file of files) {
    const plan = planSync(payload.tokens, await liveTokens(file.id));
    const blocked: string[] = [];
    for (const token of plan.stale) {
      const uses = await usedBy(file.id, token.name);
      if (uses > 0) blocked.push(`${token.name}: still used by ${uses} node(s)`);
    }
    for (const { want, have } of plan.retyped) blocked.push(`${want.name}: is ${have.type} in Paper, ${want.type} in the payload`);
    console.log(`${file.name}: ${summary(plan, blocked)}${args.apply ? "" : " (dry run)"}`);
    for (const line of blocked) console.log(`  blocked ${line}`);
    if (blocked.length > 0) failed = true;
    if (!args.apply) {
      for (const t of plan.create) console.log(`  create ${t.name} = ${t.value}`);
      for (const t of plan.update) console.log(`  update ${t.name} = ${t.value}`);
      for (const t of plan.stale) if (!blocked.some((b) => b.startsWith(`${t.name}:`))) console.log(`  delete ${t.name}`);
      continue;
    }
    const deletable = plan.stale.filter((t) => !blocked.some((b) => b.startsWith(`${t.name}:`)));
    const errors = [
      ...(await writeTokens("create_tokens", file.id, plan.create, "created")),
      ...(await writeTokens("set_tokens", file.id, plan.update.map((t) => ({ name: t.name, value: t.value })), "updated")),
      ...(await writeTokens("set_tokens", file.id, deletable.map((t) => ({ name: t.name, delete: true })), "deleted")),
    ];
    for (const line of errors) console.log(`  failed ${line}`);
    if (errors.length > 0) failed = true;
  }
  return failed ? 1 : 0;
}

main().then(
  (code) => process.exit(code),
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  },
);
