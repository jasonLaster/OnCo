import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const evidenceHtmlPath = resolve(import.meta.dirname, "dist/evidence.html");
const evidenceHtmlTemplate = readFileSync(evidenceHtmlPath, "utf8");
const convexUrl = process.env.VITE_CONVEX_URL || "https://expert-gazelle-103.convex.cloud";

export default defineConfig({
  plugins: [react()],
  define: {
    __ONCO_EVIDENCE_HTML__: JSON.stringify(evidenceHtmlTemplate),
    __ONCO_CONVEX_URL__: JSON.stringify(convexUrl),
  },
  ssr: {
    noExternal: true,
    target: "node",
  },
  build: {
    ssr: resolve(import.meta.dirname, "ssr/vercelHandler.ts"),
    outDir: resolve(import.meta.dirname, "dist-ssr"),
    emptyOutDir: true,
    target: "node20",
    minify: "esbuild",
    rollupOptions: {
      output: {
        entryFileNames: "ssr.mjs",
        format: "es",
      },
    },
  },
});
