import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { buildIdPlugin } from "./build-id";
import { resolveLegacyEvalRedirect } from "./src/review/model";

const LEGACY_REDIRECTS: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^\/evidence\/decisions(?:\/(.*))?$/, m => `/decisions${m[1] ? "/" + m[1] : ""}`],
  [/^\/evidence\/graph(?:\/(.*))?$/, m => `/graph${m[1] ? "/" + m[1] : ""}`],
  [/^\/evidence\/entities(?:\/(.*))?$/, m => `/entities${m[1] ? "/" + m[1] : ""}`],
  [/^\/evidence\/?$/, () => "/claims"],
  [/^\/catalog\/?$/, () => "/entities"],
  [/^\/entity\/(.+)$/, m => `/entities/id/${m[1]}`],
  [/^\/slices(?:\/(.*))?$/, m => `/graph${m[1] ? "/" + m[1] : ""}`],
  [/^\/conflicts\/?$/, () => "/claims?focus=contested"],
  [/^\/ask(?:\/.*)?$/, () => "/#getting-started"],
];

export default defineConfig({
  base: "/",
  build: { rollupOptions: { input: ["app.html", "evals.html", "ops.html", "legacy.html"] } },
  plugins: [
    react(),
    buildIdPlugin(),
    {
      name: "unified-editorial-reader",
      configureServer(server) {
        const indexHtmlPath = resolve(import.meta.dirname, "app.html");
        server.middlewares.use(async (req, res, next) => {
          const url = req.url ?? "/";
          const parsed = new URL(url, "http://127.0.0.1");
          const pathname = parsed.pathname;

          const evalRedirect = resolveLegacyEvalRedirect(url);
          if (evalRedirect) {
            res.statusCode = 308;
            res.setHeader("Location", evalRedirect);
            res.end();
            return;
          }

          for (const [pattern, dest] of LEGACY_REDIRECTS) {
            const match = pathname.match(pattern);
            if (match) {
              const target = dest(match);
              const qs = target.includes("?") || target.includes("#") ? "" : parsed.search;
              res.statusCode = 308;
              res.setHeader("Location", target + qs);
              res.end();
              return;
            }
          }

          if (/^\/evals(?:[/?]|$)/.test(url)) {
            req.url = "/evals.html";
            return next();
          }

          if (/^\/(?:ops|admin|ingest)(?:[/?]|$)/.test(url)) {
            req.url = "/ops.html";
            return next();
          }

          if (/^\/(?:research|editions|design)(?:[/?]|$)/.test(url)) {
            req.url = "/legacy.html";
            return next();
          }

          if (pathname === "/" || /^\/(?:claims|decisions|graph|entities|trials|docs|blog)(?:\/|$)/.test(pathname)) {
            const accept = String(req.headers.accept ?? "");
            if (req.method === "GET" && (!accept || accept.includes("text/html") || accept.includes("*/*"))) {
              try {
                const rawTemplate = readFileSync(indexHtmlPath, "utf8");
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
            req.url = "/app.html";
          }
          next();
        });
      },
    },
  ],
});
