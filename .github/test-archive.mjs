import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";

const archive = process.argv[2];
assert(archive, "Expected the package archive path");
const files = execFileSync("tar", ["-tzf", archive], { encoding: "utf8" }).trim().split("\n");
const assets = readdirSync("system/assets").map((name) => `package/system/assets/${name}`);

assert(assets.length > 0, "Missing brand assets");
assert.deepEqual(files.filter((file) => file.startsWith("package/system/assets/")).sort(), assets.sort());
assert(files.includes("package/dist/tokens.d.ts"), "Missing token declarations");
assert(!files.some((file) => /\.(woff2?|ttf|otf|ttc|eot)$/i.test(file)), "Font files must stay out of the package");
