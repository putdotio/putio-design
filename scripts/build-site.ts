import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const sourceSha = process.env.DESIGN_SOURCE_SHA;
if (!sourceSha) throw new Error("DESIGN_SOURCE_SHA is required");

rmSync(".site", { recursive: true, force: true });
cpSync("system", ".site", { recursive: true });

// Unknown URLs return index.html with status 200, so the check after the deploy
// looks for this tag to know it got this page from this build.
const page = ".site/design-system.html";
const html = readFileSync(page, "utf8");
const stamped = html.replace("</head>", `<meta name="source-sha" content="${sourceSha}">\n</head>`);
if (stamped === html) throw new Error(`${page} has no </head> to stamp`);
writeFileSync(page, stamped);
