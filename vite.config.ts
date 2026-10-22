import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// NJ Hackers perf: the app is written against React, but ships Preact through its React
// compatibility layer (about 4 KB instead of about 60 KB, gzipped). Types still come from
// @types/react, so the source doesn't change. The prerender uses the same aliases, so the
// HTML it writes is exactly what the browser hydrates.
const preact = {
  "react-dom/test-utils": "preact/test-utils",
  "react-dom/client": "preact/compat/client",
  "react-dom/server": "preact/compat/server",
  "react-dom": "preact/compat",
  "react/jsx-runtime": "preact/jsx-runtime",
  "react/jsx-dev-runtime": "preact/jsx-dev-runtime",
  react: "preact/compat",
};

// The three components that use motion only need a small part of it: see src/lib/motion-lite.tsx.
const motion = { "motion/react": "/src/lib/motion-lite.tsx" };

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: Object.entries({ ...preact, ...motion }).map(([find, replacement]) => ({
      find: new RegExp(`^${find}$`),
      replacement,
    })),
  },
  // Bundle dependencies into the prerender too, so they resolve through the aliases above.
  ssr: { noExternal: true },
  build: {
    target: "es2022",
    // three.js (the lanyard badge) is one big lazy chunk on its own; everything else stays small.
    chunkSizeWarningLimit: 800,
  },
});
