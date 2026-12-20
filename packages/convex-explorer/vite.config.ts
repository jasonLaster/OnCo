import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { buildIdPlugin } from "./build-id";

export default defineConfig({
  base: "/",
  build: { rollupOptions: { input: ["index.html", "review.html", "evidence.html"] } },
  plugins: [
    react(),
    buildIdPlugin(),
    {
      name: "standalone-readers",
      configureServer(server) {
        const evidenceHtmlPath = resolve(import.meta.dirname, "evidence.html");
        server.middlewares.use(async (req, res, next) => {
          const url = req.url ?? "";
          if (/^\/review(?:[/?]|$)/.test(url)) {
            req.url = "/review.html";
            return next();
          }
          if (/^\/(?:evidence|entities)(?:[/?]|$)/.test(url)) {
            const accept = String(req.headers.accept ?? "");
            if (req.method === "GET" && (!accept || accept.includes("text/html") || accept.includes("*/*"))) {
              try {
                const rawTemplate = readFileSync(evidenceHtmlPath, "utf8");
                const template = await server.transformIndexHtml(url, rawTemplate);
                const mod = (await server.ssrLoadModule("/ssr/render.tsx")) as {
                  renderEvidenceSsr: typeof import("./ssr/render").renderEvidenceSsr;
                };
                const origin = `http://${req.headers.host || "127.0.0.1:4173"}`;
                const convexUrl = process.env.VITE_CONVEX_URL || "https://expert-gazelle-103.convex.cloud";
                const result = await mod.renderEvidenceSsr({
                  requestUrl: `${origin}${url}`,
                  template,
                  convexUrl,
                  origin,
                });
                res.statusCode = result.status;
                res.setHeader("Content-Type", "text/html; charset=utf-8");
                res.setHeader("X-Onco-SSR", result.ssrHit ? "hit" : "fallback");
                res.setHeader("Server-Timing", `ssr;dur=${result.durationMs}`);
                res.end(result.html);
                return;
              } catch {
                /* Fall back to client-rendered dev shell if SSR fails. */
              }
            }
            req.url = "/evidence.html";
          }
          next();
        });
      },
    },
  ],
});
