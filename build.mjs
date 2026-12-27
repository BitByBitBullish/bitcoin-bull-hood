// npm install, then: node build.mjs
// Bundles the game into hood3d.js and stamps index.html so nobody gets an old cached copy.
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
await build({ entryPoints: ["src3d/main.js"], bundle: true, minify: true, format: "iife", target: "es2020", outfile: "hood3d.js", legalComments: "none", banner: { js: "/* Bitcoin Bull Hood. Includes three.js (MIT). See THIRD-PARTY.md */" }, alias: { "three/addons": "./node_modules/three/examples/jsm" } });
let html = readFileSync("index.html", "utf8");
for (const f of ["hood3d.js", "style.css"]) { const v = createHash("sha256").update(readFileSync(f)).digest("hex").slice(0, 10); html = html.replace(new RegExp(`\\./${f.replace(".", "\\.")}(\\?v=\\w+)?`, "g"), `./${f}?v=${v}`); }
writeFileSync("index.html", html);
writeFileSync("version.txt", html.match(/hood3d\.js\?v=(\w+)/)[1] + "\n");
