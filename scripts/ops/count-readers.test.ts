import { describe, expect, it } from "vitest";
import {
  classifyRecords,
  formatTextReport,
  parseVercelJsonl,
  summarizeReport,
  type VercelRequestRecord,
} from "./count-readers";

const REAL_CHROME_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36";
const REAL_FIREFOX_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:151.0) Gecko/20100101 Firefox/151.0";

function rec(overrides: Partial<VercelRequestRecord> = {}): VercelRequestRecord {
  return {
    timestamp: "2026-12-26T12:00:00.000Z",
    requestId: `req-${Math.random().toString(36).slice(2)}`,
    requestHostname: "onco.jlast.io",
    requestPath: "/",
    requestMethod: "GET",
    httpStatus: 200,
    edgeNetworkRegion: "sfo1",
    clientIpCountry: "US",
    clientUserAgent: REAL_CHROME_UA,
    wafAction: "allow",
    ...overrides,
  };
}

describe("count-readers classifier", () => {
  it("classifies OnCo-Internal-Check UA, /build-id.txt, and legacy internal UAs as internal-check", () => {
    const records: VercelRequestRecord[] = [
      rec({ requestPath: "/claims", clientUserAgent: "OnCo-Internal-Check/1.0 (deploy-check)" }),
      rec({ requestPath: "/build-id.txt", clientUserAgent: REAL_CHROME_UA }),
      rec({ requestPath: "/ops", clientUserAgent: "curl/8.7.1" }),
      rec({ requestPath: "/skill.md", clientUserAgent: "node-fetch/3.3.2" }),
    ];

    const out = classifyRecords(records);
    expect(out.map((r) => [r.category, r.reason])).toEqual([
      ["internal-check", "internal-ua-label"],
      ["internal-check", "internal-build-id-path"],
      ["internal-check", "internal-legacy-ua"],
      ["internal-check", "internal-legacy-ua"],
    ]);
  });

  it("separates /mcp internal checks from external MCP clients", () => {
    const records: VercelRequestRecord[] = [
      rec({
        requestPath: "/mcp",
        requestMethod: "POST",
        clientUserAgent: "OnCo-Internal-Check/1.0 (mcp-smoke)",
      }),
      rec({
        requestPath: "/mcp",
        requestMethod: "POST",
        clientUserAgent: "Perplexity-User/1.0",
        wafAction: "log",
      }),
      rec({
        requestPath: "/mcp",
        requestMethod: "GET",
        httpStatus: 405,
        clientUserAgent: "ClaudeDesktop/1.0",
      }),
    ];

    const report = summarizeReport(records, {
      project: "onco-explorer",
      scope: "jlasters-projects",
      environment: "production",
      requestedSince: "24h",
      requestedUntil: "now",
      logTimeRangeStart: "2026-12-25T12:00:00.000Z",
      logTimeRangeEnd: "2026-12-26T12:00:00.000Z",
      pagesFetched: 1,
      truncatedByMaxPages: false,
    });

    expect(report.mcp.total).toBe(3);
    expect(report.mcp.internalCheck).toBe(1);
    expect(report.mcp.externalClient).toBe(2);
    expect(report.totals.internalChecks).toBe(1);
    expect(report.totals.externalMcp).toBe(2);
    expect(report.totals.likelyRealReaderPageviews).toBe(0);
  });

  it("classifies explicit bots, WAF-flagged requests, 429s, and bot-only paths as crawler-or-bot", () => {
    const records: VercelRequestRecord[] = [
      rec({ requestPath: "/entities/drugs/nivolumab", clientUserAgent: "GPTBot/1.0" }),
      rec({ requestPath: "/graph", clientUserAgent: "Mozilla/5.0 HeadlessChrome/159.0.0.0 Safari/537.36" }),
      rec({ requestPath: "/robots.txt", clientUserAgent: REAL_CHROME_UA }),
      rec({ requestPath: "/claims", clientUserAgent: REAL_CHROME_UA, wafAction: "log" }),
      rec({ requestPath: "/claims", clientUserAgent: REAL_CHROME_UA, httpStatus: 429 }),
      rec({ requestPath: "/claims", clientUserAgent: "" }),
    ];

    const out = classifyRecords(records);
    expect(out.every((r) => r.category === "crawler-or-bot")).toBe(true);
    expect(out.map((r) => r.reason)).toEqual([
      "explicit-bot-ua",
      "explicit-bot-ua",
      "bot-only-path",
      "waf-flagged",
      "rate-limited-429",
      "non-browser-ua",
    ]);
  });

  it("detects high-volume spoofed desktop-UA HTML-only crawlers", () => {
    const crawlerHits = Array.from({ length: 20 }, (_, i) =>
      rec({
        timestamp: `2026-12-26T12:${String(i).padStart(2, "0")}:00.000Z`,
        requestPath: i % 2 === 0 ? "/graph" : "/claims",
        clientUserAgent: REAL_FIREFOX_UA,
        edgeNetworkRegion: "cle1",
      }),
    );

    const out = classifyRecords(crawlerHits);
    expect(out.every((r) => r.category === "crawler-or-bot" && r.reason === "spoofed-html-crawler")).toBe(true);
  });

  it("distinguishes asset-confirmed browser sessions from low-volume unconfirmed browser sessions", () => {
    const records: VercelRequestRecord[] = [
      // Confirmed reader 1: HTML + JS/CSS asset
      rec({ timestamp: "2026-12-26T10:00:00.000Z", requestPath: "/trials", edgeNetworkRegion: "sfo1" }),
      rec({ timestamp: "2026-12-26T10:00:01.000Z", requestPath: "/assets/app-abc.js", edgeNetworkRegion: "sfo1" }),
      rec({ timestamp: "2026-12-26T10:05:00.000Z", requestPath: "/claims", edgeNetworkRegion: "sfo1" }),
      // Unconfirmed low-volume browser reader 2 (no static assets loaded, different POP/country)
      rec({
        timestamp: "2026-12-26T11:00:00.000Z",
        requestPath: "/decisions",
        edgeNetworkRegion: "lhr1",
        clientIpCountry: "GB",
      }),
    ];

    const report = summarizeReport(records, {
      project: "onco-explorer",
      scope: "jlasters-projects",
      environment: "production",
      requestedSince: "24h",
      requestedUntil: "now",
      logTimeRangeStart: "2026-12-25T12:00:00.000Z",
      logTimeRangeEnd: "2026-12-26T12:00:00.000Z",
      pagesFetched: 1,
      truncatedByMaxPages: false,
    });

    expect(report.totals.likelyRealReaderPageviews).toBe(3);
    expect(report.totals.likelyRealReaderStaticAssets).toBe(1);
    expect(report.readerEstimates.confirmedBrowserSessions).toBe(1);
    expect(report.readerEstimates.unconfirmedLowVolumeBrowserSessions).toBe(1);
    expect(report.readerEstimates.confirmedReadersPerDay).toBe(1);
    expect(report.readerEstimates.upperBoundReadersPerDay).toBe(2);
    expect(formatTextReport(report)).toContain("Conservative (asset-confirmed browser sessions): 1/day");
  });

  it("parses Vercel JSONL output cleanly and ignores malformed lines", () => {
    const jsonl = [
      JSON.stringify({
        type: "request",
        data: rec({ requestPath: "/claims" }),
      }),
      "not-json-noise",
      JSON.stringify({
        type: "summary",
        timeRange: { start: "2026-12-25T12:00:00.000Z", end: "2026-12-26T12:00:00.000Z" },
        pagination: { hasMore: false },
      }),
    ].join("\n");

    const parsed = parseVercelJsonl(jsonl);
    expect(parsed.records).toHaveLength(1);
    expect(parsed.records[0].requestPath).toBe("/claims");
    expect(parsed.summary?.pagination?.hasMore).toBe(false);
  });
});
