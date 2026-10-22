import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    target: "es2022",
    // three.js (the lanyard badge) is one big lazy chunk on its own; everything else stays small.
    chunkSizeWarningLimit: 800,
  },
});
