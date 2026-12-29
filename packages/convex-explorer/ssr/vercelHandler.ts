import type { IncomingMessage, ServerResponse } from "node:http";
import { resolveLegacyEvalRedirect } from "../src/review/model";
import { renderEvidenceSsr } from "./render";

declare const __ONCO_EVIDENCE_HTML__: string;
declare const __ONCO_CONVEX_URL__: string;

export function reconstructOriginalPath(rawUrl: string): string {
  const parsed = new URL(rawUrl, "https://onco.jlast.io");
  const ssrPath = parsed.searchParams.get("__ssr_path");
  parsed.searchParams.delete("__ssr_path");
  parsed.searchParams.delete("ssrpath");
  const pathname = ssrPath ? (ssrPath.startsWith("/") ? ssrPath : "/" + ssrPath) : parsed.pathname;
  const qs = parsed.searchParams.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

/**
 * Crawlers answered before any Convex read. GPTBot (22 Dec, ~115/min), ExaSearchBot (23 Dec, ~1,689/hr),
 * PerplexityBot (24 Dec, ~180/min; Perplexity-User intentionally allowed), and ClaudeBot + meta-externalagent
 * (29 Dec, ~450 req/20m; Claude-User intentionally allowed) walking SSR pages put database I/O past the
 * spending limit's pace (docs/ops/CONVEX-SPEND.md).
 * Also in public/robots.txt.
 */
const PAUSED_CRAWLERS = /GPTBot|ExaSearchBot|PerplexityBot|ClaudeBot|meta-externalagent/i;

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (PAUSED_CRAWLERS.test(String(req.headers["user-agent"] ?? ""))) {
    res.statusCode = 429;
    res.setHeader("Retry-After", "86400");
    res.setHeader("Cache-Control", "no-store");
    res.end("Crawling is paused for this user agent. See /robots.txt.\n");
    return;
  }

  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "onco.jlast.io");
  const proto = String(req.headers["x-forwarded-proto"] || "https");
  const origin = `${proto}://${host}`;
  const requestPath = reconstructOriginalPath(req.url || "/");
  const cleanPathname = new URL(requestPath, origin).pathname.replace(/\/+$/, "");
  if (cleanPathname === "/ask" || cleanPathname.startsWith("/ask/")) {
    res.statusCode = 308;
    res.setHeader("Location", "/#getting-started");
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=3600");
    res.end();
    return;
  }

  const evalRedirect = resolveLegacyEvalRedirect(`${origin}${requestPath}`);
  if (evalRedirect) {
    res.statusCode = 308;
    res.setHeader("Location", evalRedirect);
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=3600");
    res.end();
    return;
  }

  const convexUrl =
    process.env.VITE_CONVEX_URL ||
    (typeof __ONCO_CONVEX_URL__ !== "undefined" && __ONCO_CONVEX_URL__) ||
    "https://expert-gazelle-103.convex.cloud";

  const result = await renderEvidenceSsr({
    requestUrl: `${origin}${requestPath}`,
    template: __ONCO_EVIDENCE_HTML__,
    convexUrl,
    origin,
  });

  res.statusCode = result.status;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", result.cacheControl);
  res.setHeader("X-Onco-SSR", result.ssrHit ? "hit" : "fallback");
  res.setHeader("Server-Timing", `ssr;dur=${result.durationMs}`);
  res.end(result.html);
}
