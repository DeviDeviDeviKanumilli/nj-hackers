// Renders the app to HTML once at build time and writes it into dist/index.html, so the
// page arrives complete (content, headings, links) before any JavaScript runs.
// Runs after `vite build` and `vite build --ssr src/entry-server.tsx --outDir .ssr`.
//
// NJ Hackers perf: it also arranges the page so the first screen needs nothing but the HTML:
// - the stylesheet is inlined into <head>, so there's no second request before first paint;
// - the app script starts after the page's `load` event, so it never competes with the HTML,
//   fonts and hero image for bandwidth. Until then the prerendered page is complete and its
//   links work; the effects switch on once the script arrives.
import { readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const ssrDir = join(root, ".ssr");
const page = join(dist, "index.html");

const { render } = await import(pathToFileURL(join(ssrDir, "entry-server.js")).href);
let html = await readFile(page, "utf8");
if (!html.includes("<!--app-->")) throw new Error("dist/index.html has no <!--app--> placeholder");
html = html.replace("<!--app-->", render());

const css = html.match(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/);
if (!css) throw new Error("dist/index.html has no stylesheet link to inline");
const styles = (await readFile(join(dist, css[1]), "utf8")).trim();
html = html.replace(css[0], () => `<style>${styles}</style>`);

const js = html.match(/<script type="module"[^>]*src="(\/assets\/[^"]+\.js)"[^>]*><\/script>/);
if (!js) throw new Error("dist/index.html has no module script to defer");
const loader =
  `<script>addEventListener("load",function(){var s=document.createElement("script");` +
  `s.type="module";s.src=${JSON.stringify(js[1])};document.head.appendChild(s)},{once:true})</script>`;
html = html.replace(js[0], "").replace("</body>", () => `${loader}</body>`);

await writeFile(page, html);
await rm(ssrDir, { recursive: true, force: true });
console.log(`prerendered dist/index.html (styles inlined, ${js[1]} starts after load)`);
