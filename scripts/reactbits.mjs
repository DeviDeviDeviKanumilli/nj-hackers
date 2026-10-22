// Vendors React Bits components (https://reactbits.dev) from the official registry into
// src/components/reactbits/<Name>/, using the TypeScript + plain CSS variant.
//
//   npm run reactbits -- SplitText Noise          add or refresh components
//   npm run reactbits -- --list                   list the vendored components
//
// Re-fetching overwrites local edits to that component; components we changed say so in
// a "NJ Hackers:" comment at the top of the file.
import { mkdir, readdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "src", "components", "reactbits");
const VARIANT = "TS-CSS";

const args = process.argv.slice(2);
if (args[0] === "--list") {
  console.log((await readdir(outDir)).join("\n"));
  process.exit(0);
}
if (!args.length) {
  console.error("Usage: npm run reactbits -- <ComponentName> [...more]");
  process.exit(1);
}

const deps = new Set();
for (const name of args) {
  const url = `https://reactbits.dev/r/${name}-${VARIANT}.json`;
  // The registry rejects some default user agents.
  const res = await fetch(url, { headers: { "User-Agent": "curl/8.9.1", Accept: "application/json" } });
  if (!res.ok) throw new Error(`${name}: ${res.status} ${res.statusText} (${url})`);
  const item = await res.json();
  for (const file of item.files ?? []) {
    const base = file.path.split("/").pop();
    const dest = join(outDir, name, base);
    await mkdir(dirname(dest), { recursive: true });
    await writeFile(dest, file.content.replace(/\r\n/g, "\n"));
    console.log(`wrote src/components/reactbits/${name}/${base}`);
  }
  for (const d of item.dependencies ?? []) deps.add(d);
}
if (deps.size) console.log(`\nnpm dependencies these components declare:\n  ${[...deps].join(" ")}`);
