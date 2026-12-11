export type Json = Record<string, unknown>;

const endpoint = process.env.PAPER_MCP_URL ?? "http://127.0.0.1:29979/mcp";
let session: string | null = null;
let nextId = 0;

export const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

async function rpc(method: string, params: Json, notify = false): Promise<unknown> {
  const headers: Record<string, string> = { "content-type": "application/json", accept: "application/json, text/event-stream" };
  if (session) headers["mcp-session-id"] = session;
  const message = notify ? { jsonrpc: "2.0", method, params } : { jsonrpc: "2.0", id: ++nextId, method, params };
  let res: Response;
  try {
    res = await fetch(endpoint, { method: "POST", headers, body: JSON.stringify(message), signal: AbortSignal.timeout(30_000) });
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

export async function connectPaper() {
  await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "putio-design", version: "1" } });
  await rpc("notifications/initialized", {}, true);
}

export async function paperContent(name: string, input: Json) {
  const result = await rpc("tools/call", { name, arguments: input });
  if (!isObject(result) || !Array.isArray(result.content) || !result.content.every(isObject)) throw new Error(`${name}: invalid content`);
  if (result.isError) throw new Error(`${name}: ${String(result.content[0]?.text).slice(0, 500)}`);
  return result.content;
}

export async function tool(name: string, input: Json): Promise<Json> {
  const content = await paperContent(name, input);
  const text = content.filter((c) => c.type === "text").map((c) => c.text ?? "").join("\n");
  const last = JSON.parse(text.trim().split("\n").at(-1) ?? "null") as unknown;
  if (!isObject(last)) throw new Error(`${name}: unexpected reply ${text.slice(0, 200)}`);
  return last;
}
