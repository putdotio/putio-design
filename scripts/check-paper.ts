import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";

import { decode } from "jpeg-js";

import { connectPaper, paperContent } from "./paper-client.ts";
import { diffImages } from "./visual-diff.ts";

const root = "paper/out/baselines";
const { values: { capture }, positionals } = parseArgs({
  options: { capture: { type: "boolean" } },
  allowPositionals: true,
});

function baselineNames() {
  if (capture) {
    const [file, ...boards] = positionals;
    if (!file || !boards.length || !positionals.every((id) => /^[\w-]+$/.test(id))) {
      throw new Error("Usage: pnpm paper:check --capture FILE_ID BOARD_ID ...");
    }
    mkdirSync(root, { recursive: true });
    return boards.map((board) => `${file}.${board}.jpg`);
  }
  if (positionals.length) throw new Error("Use --capture to add boards");
  const names = readdirSync(root).filter((name) => name.endsWith(".jpg"));
  if (!names.length) throw new Error("Capture at least one approved board first");
  return names;
}

const names = baselineNames();
await connectPaper();
for (const name of names) {
  const match = /^([\w-]+)\.([\w-]+)\.jpg$/.exec(name);
  if (!match) throw new Error(`Invalid baseline name: ${name}`);
  const [, fileId, nodeId] = match;
  const path = join(root, name);
  const content = await paperContent("get_screenshot", { fileId, nodeId, scale: 1 });
  const image = content.find((part) => part.type === "image" && part.mimeType === "image/jpeg");
  if (typeof image?.data !== "string") throw new Error(`${nodeId}: expected a JPEG screenshot`);
  const bytes = Buffer.from(image.data, "base64");
  const actual = decode(bytes, { formatAsRGBA: false });
  if (capture) {
    writeFileSync(path, bytes, { flag: "wx" });
    console.log(`Captured ${nodeId}`);
    continue;
  }
  const expected = decode(readFileSync(path), { formatAsRGBA: false });
  const diff = diffImages(expected, actual);
  if (!diff.pass) {
    console.error(`${nodeId}: ${diff.err3Pct}% changed`, diff.hotspots.slice(0, 3));
    process.exitCode = 1;
  } else {
    console.log(`${nodeId}: passed`);
  }
}
