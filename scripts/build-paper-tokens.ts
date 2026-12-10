import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";

type FlatToken = {
  cssName: string;
  type: string;
  mode: "light" | "dark" | "global" | "tv";
  value: string | number;
};
type PaperType = "color" | "fontFamily" | "fontSize" | "fontWeight" | "letterSpacing" | "lineHeight" | "radius" | "spacing";
type PaperToken = { type: PaperType; name: string; value: string };

const root = process.cwd();
const out = path.join(root, "paper/out");
const read = (rel: string): string => readFileSync(path.join(root, rel), "utf8");

const NAMESPACES: ReadonlyArray<readonly [string, PaperType]> = [
  ["--color-", "color"],
  ["--font-weight-", "fontWeight"],
  ["--font-", "fontFamily"],
  ["--text-", "fontSize"],
  ["--leading-", "lineHeight"],
  ["--tracking-", "letterSpacing"],
  ["--radius", "radius"],
  ["--spacing", "spacing"],
];
const INSTALLED_FACES: Readonly<Record<string, string>> = { "Berkeley Mono": "Berkeley Mono Variable" };
const LITERAL = /^[^;{}]+$/;

const theme = /@theme[^{]*\{([\s\S]*?)\n\}/.exec(read("dist/css/tailwind.css"))?.[1];
if (!theme) throw new Error("dist/css/tailwind.css has no @theme block; run pnpm tokens:build");

const flat = Object.values(JSON.parse(read("dist/tokens.flat.json")) as Record<string, FlatToken>);
const byMode = new Map<string, Partial<Record<FlatToken["mode"], string>>>();
for (const token of flat) {
  const modes = byMode.get(token.cssName) ?? {};
  modes[token.mode] = String(token.value);
  byMode.set(token.cssName, modes);
}

const firstFamily = (stack: string): string => {
  const family = stack.split(",")[0]?.trim().replace(/^["']|["']$/g, "") ?? "";
  return INSTALLED_FACES[family] ?? family;
};

const tokens: PaperToken[] = [];
const cssVars: Record<string, string> = {};
const skipped: string[] = [];

for (const [, name, source] of theme.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
  const type = NAMESPACES.find(([prefix]) => name.startsWith(prefix))?.[1];
  const cssName = /^var\((--[\w-]+)\)$/.exec(source.trim())?.[1];
  if (!type || !cssName || name.slice(2).includes("--")) {
    skipped.push(name);
    continue;
  }
  const modes = byMode.get(cssName);
  if (!modes) throw new Error(`${name} points at ${cssName}, which dist/tokens.flat.json does not define`);
  const base = modes.dark ?? modes.global;
  if (base === undefined) throw new Error(`${cssName} has no dark or global value`);
  cssVars[cssName] = name;
  tokens.push({ type, name, value: type === "fontFamily" ? firstFamily(base) : base });
  if (type === "color" && modes.light !== undefined) {
    tokens.push({ type, name: name.replace(/^--color-/, "--color-light-"), value: modes.light });
  }
}

const names = new Set<string>();
for (const token of tokens) {
  if (names.has(token.name)) throw new Error(`Paper token ${token.name} is defined twice`);
  names.add(token.name);
  if (!LITERAL.test(token.value) || token.value.includes("var(")) throw new Error(`Paper token ${token.name} has a non-literal value: ${token.value}`);
}

mkdirSync(out, { recursive: true });
writeFileSync(path.join(out, "tokens.json"), `${JSON.stringify({ tokens, cssVars }, null, 2)}\n`);

const tally = new Map<PaperType, number>();
for (const token of tokens) tally.set(token.type, (tally.get(token.type) ?? 0) + 1);
const counts = [...tally].map(([type, count]) => `${count} ${type}`);
console.log(`Built ${tokens.length} Paper tokens into paper/out/tokens.json (${counts.join(", ")}); skipped ${skipped.length} theme keys Paper has no type for`);
