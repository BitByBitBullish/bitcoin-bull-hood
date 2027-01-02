// npm install, then: node build.mjs
// Builds the hood two times from the same source and stamps the pages so nobody gets an old cached copy.
//   index.html, hood3d.js        the whole hood, with the video lists that play from YouTube
//   ooga/index.html, ooga/...    the one for Ooga Booga Land: no videos, no YouTube, no real artist or celebrity. In the source it's the parts where __OOGA__ is true
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
// two files get an empty stand in for Ooga Booga Land: the TVs and the visit counter
const noTv = { name: "no-tv", setup(b) { for (const f of ["tv", "visits"]) b.onResolve({ filter: new RegExp(`/${f}\\.js$`) }, () => ({ path: new URL(`./src3d/${f}-none.js`, import.meta.url).pathname })); } };
const make = (ooga, outfile) => build({ entryPoints: ["src3d/main.js"], bundle: true, minify: true, format: "iife", target: "es2020", outfile, legalComments: "none", define: { __OOGA__: String(ooga) }, plugins: ooga ? [noTv] : [], banner: { js: "/* The Bitcoin Block. Includes three.js (MIT). See THIRD-PARTY.md */" }, alias: { "three/addons": "./node_modules/three/examples/jsm" } });
const stamp = (html, dir) => { for (const f of ["hood3d.js", "style.css"]) { const v = createHash("sha256").update(readFileSync(dir + f)).digest("hex").slice(0, 10); html = html.replace(new RegExp(`\\./${f.replace(".", "\\.")}(\\?v=\\w+)?`, "g"), `./${f}?v=${v}`); } writeFileSync(dir + "index.html", html); writeFileSync(dir + "version.txt", html.match(/hood3d\.js\?v=(\w+)/)[1] + "\n"); };
mkdirSync("ooga/voice", { recursive: true }); for (const f of readdirSync("voice")) copyFileSync("voice/" + f, "ooga/voice/" + f); await Promise.all([make(false, "hood3d.js"), make(true, "ooga/hood3d.js")]);
const html = readFileSync("index.html", "utf8"); stamp(html, "");
// the Ooga page is the same page without the TV and without permission to open anything from YouTube
const css = readFileSync("style.css", "utf8"); writeFileSync("ooga/style.css", css);
const must = (s, a, b) => { const r = s.replace(a, b); if (r === s) throw new Error("build.mjs: could not find " + a); return r; };
let page = must(must(html, / frame-src [^;]*;/, ""), " https://abacus.jasoncameron.dev/hit/", ""); page = must(page, /<div id="tv" [\s\S]*?<div id="tv-hint"[^>]*><\/div>\s*<\/div>/, '<div id="tv" hidden><button type="button" id="tv-back"></button><button type="button" id="tv-close"></button></div>');
page = must(page, 'content="https://bitbybitbullish.github.io/bitcoin-bull-hood/">', 'content="https://bitbybitbullish.github.io/bitcoin-bull-hood/ooga/">'); page = must(page, "bitcoin-bull-hood/preview.png", "bitcoin-bull-hood/ooga/preview.png"); copyFileSync("preview.png", "ooga/preview.png"); stamp(page, "ooga/");
if (/youtube/i.test(readFileSync("ooga/index.html", "utf8") + readFileSync("ooga/hood3d.js", "utf8"))) console.warn("build.mjs: the word YouTube is still in the Ooga build");
if (/abacus/i.test(readFileSync("ooga/index.html", "utf8") + readFileSync("ooga/hood3d.js", "utf8"))) throw new Error("build.mjs: the visit counter is in the Ooga build");
