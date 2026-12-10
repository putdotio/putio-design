import { readFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { parseArgs } from "node:util";

import { planSync, type LiveToken, type PaperToken, type SyncPlan } from "./paper-tokens.ts";

type Json = Record<string, unknown>;
type ToolResult = { content: Array<{ type: string; text?: string }>; isError?: boolean };
type Resource = { id: string; name: string; type: string; parentId?: string; archived?: boolean };
type TokenResult = { name: string; result?: string; error?: string };

const { values: args } = parseArgs({
  options: {
    apply: { type: "boolean", default: false },
    folder: { type: "string", default: "put.io" },
    file: { type: "string", multiple: true },
  },
});

const endpoint = process.env.PAPER_MCP_URL ?? "http://127.0.0.1:29979/mcp";
let session: string | null = null;
let nextId = 0;

const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

async function rpc(method: string, params: Json, notify = false): Promise<unknown> {
  const headers: Record<string, string> = { "content-type": "application/json", accept: "application/json, text/event-stream" };
  if (session) headers["mcp-session-id"] = session;
  const message = notify ? { jsonrpc: "2.0", method, params } : { jsonrpc: "2.0", id: ++nextId, method, params };
  let res: Response;
  try {
    res = await fetch(endpoint, { method: "POST", headers, body: JSON.stringify(message) });
  } catch (cause) {
    throw new Error(`Paper Desktop's MCP is not reachable at ${endpoint}; open Paper Desktop and sign in`, { cause });
  }
  session = res.headers.get("mcp-session-id") ?? session;
  if (notify) return null;
  const body = await res.text();
  if (!res.ok) throw new Error(`${method}: HTTP ${res.status} ${body.slice(0, 300)}`);
  const messages = (res.headers.get("content-type") ?? "").includes("text/event-stream")
    ? body.split("\n").filter((line) => line.startsWith("data:")).map((line) => JSON.parse(line.slice(5)) as unknown)
    : [JSON.parse(body) as unknown];
  const reply = messages.find((m) => isObject(m) && m.id === nextId);
  if (!isObject(reply)) throw new Error(`${method}: no reply`);
  if (reply.error) throw new Error(`${method}: ${JSON.stringify(reply.error)}`);
  return reply.result;
}

async function tool(name: string, input: Json): Promise<Json> {
  const result = (await rpc("tools/call", { name, arguments: input })) as ToolResult;
  const text = result.content.filter((c) => c.type === "text").map((c) => c.text ?? "").join("\n");
  if (result.isError) throw new Error(`${name}: ${text.slice(0, 500)}`);
  const last = JSON.parse(text.trim().split("\n").at(-1) ?? "null") as unknown;
  if (!isObject(last)) throw new Error(`${name}: unexpected reply ${text.slice(0, 200)}`);
  return last;
}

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

  await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "putio-design-token-sync", version: "1" } });
  await rpc("notifications/initialized", {}, true);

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
