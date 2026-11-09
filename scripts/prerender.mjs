// Prerender each route as a complete static document. Links work without JavaScript.
import { readFile, rm, mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const ssrDir = join(root, ".ssr");
const { render, pages } = await import(pathToFileURL(join(ssrDir, "entry-server.js")).href);
let template = await readFile(join(dist, "index.html"), "utf8");
if (!template.includes("<!--app-->")) throw new Error("Missing app placeholder");

const css = template.match(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/);
if (!css) throw new Error("Missing stylesheet");
const styles = (await readFile(join(dist, css[1]), "utf8")).trim();
template = template.replace(css[0], () => `<style>${styles}</style>`);

const js = template.match(/<script type="module"[^>]*src="(\/assets\/[^"]+\.js)"[^>]*><\/script>/);
if (!js) throw new Error("Missing module script");
const loader =
  `<script>addEventListener("load",function(){var s=document.createElement("script");` +
  `s.type="module";s.src=${JSON.stringify(js[1])};document.head.appendChild(s)},{once:true})</script>`;
template = template.replace(js[0], "").replace("</body>", () => `${loader}</body>`);

const escape = (value) => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const documents = [...pages, { path: "/404/", title: "Page not found | NJ Hackers", description: "Find your way back to NJ Hackers." }];
for (const page of documents) {
  let html = template.replace("<!--app-->", () => render(page.path));
  html = html.replace(/<title>[^<]*<\/title>/, () => `<title>${escape(page.title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, () => `<meta name="description" content="${escape(page.description)}"`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, () => `<meta property="og:title" content="${escape(page.title)}"`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, () => `<meta property="og:description" content="${escape(page.description)}"`);
  // Every page title is set in Pirata One; only the homepage uses the board art and the blackletter monogram.
  if (page.path !== "/") {
    html = html.replace(/\s*<link rel="preload" href="\/(art\/nj-board-480.webp|fonts\/unifraktur-maguntia-latin.woff2)"[^>]*>/g, "");
  }
  const output = page.path === "/404/" ? join(dist, "404.html") : join(dist, page.path.slice(1), "index.html");
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, html);
  console.log(`prerendered ${page.path}`);
}
await rm(ssrDir, { recursive: true, force: true });
