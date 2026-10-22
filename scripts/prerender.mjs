// Renders the app to HTML once at build time and writes it into dist/index.html, so the
// page arrives complete (content, headings, links) before any JavaScript runs.
// Runs after `vite build` and `vite build --ssr src/entry-server.tsx --outDir .ssr`.
import { readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const ssrDir = join(root, ".ssr");
const page = join(root, "dist", "index.html");

const { render } = await import(pathToFileURL(join(ssrDir, "entry-server.js")).href);
const html = await readFile(page, "utf8");
if (!html.includes("<!--app-->")) throw new Error("dist/index.html has no <!--app--> placeholder");
await writeFile(page, html.replace("<!--app-->", render()));
await rm(ssrDir, { recursive: true, force: true });
console.log("prerendered dist/index.html");
