/**
 * Read-only daily reader estimator for onco.jlast.io using Vercel CDN request logs.
 *
 * Guarantees:
 * - Zero Convex reads (reads only Vercel CDN edge request logs via `vercel logs requests`).
 * - Zero new paid services (uses Vercel's included 24h request log retention).
 * - Zero PII collected, stored, or printed (no IPs, cookies, or personal identifiers).
 * - Never runs `vercel link` or modifies `.vercel/`.
 *
 * Usage:
 *   npx tsx scripts/ops/count-readers.ts
 *   npx tsx scripts/ops/count-readers.ts --since 24h --max-pages 30
 *   npx tsx scripts/ops/count-readers.ts --json
 *   npx tsx scripts/ops/count-readers.ts --input /path/to/logs.jsonl
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const INTERNAL_CHECK_UA_PREFIX = "OnCo-Internal-Check/";

export type VercelRequestRecord = {
  timestamp: string;
  requestId?: string;
  requestHostname?: string;
  requestPath: string;
  requestMethod?: string;
  httpStatus: number;
  route?: string;
  pathType?: string;
  cacheResult?: string;
  edgeNetworkRegion?: string;
  clientIpCountry?: string;
  clientUserAgent?: string;
  wafAction?: string;
};

export type RequestCategory =
  | "internal-check"
  | "crawler-or-bot"
  | "external-mcp"
  | "likely-real-reader";

export type ClassificationReason =
  | "internal-ua-label"
  | "internal-build-id-path"
  | "internal-legacy-ua"
  | "mcp-internal"
  | "mcp-external"
  | "explicit-bot-ua"
  | "bot-only-path"
  | "waf-flagged"
  | "rate-limited-429"
  | "non-browser-ua"
  | "spoofed-html-crawler"
  | "browser-asset-confirmed"
  | "browser-low-volume-unconfirmed";

export type ClassifiedRecord = {
  record: VercelRequestRecord;
  path: string;
  category: RequestCategory;
  reason: ClassificationReason;
  isStaticAsset: boolean;
  isMcp: boolean;
  cohortKey: string;
};

export type CountEntry = { key: string; count: number };

export type DayBucket = {
  dayUtc: string;
  totalRequests: number;
  internalChecks: number;
  crawlersOrBots: number;
  externalMcp: number;
  likelyRealReaderRequests: number;
  likelyRealReaderPageviews: number;
  confirmedReaderSessions: number;
  unconfirmedReaderSessions: number;
};

export type ReaderReport = {
  dataSource: {
    provider: "vercel-logs-requests";
    project: string;
    scope: string;
    environment: string;
    retentionNote: string;
  };
  window: {
    requestedSince: string;
    requestedUntil: string;
    logTimeRangeStart: string | null;
    logTimeRangeEnd: string | null;
    oldestRecordAt: string | null;
    newestRecordAt: string | null;
    coveredHours: number;
    pagesFetched: number;
    truncatedByMaxPages: boolean;
  };
  totals: {
    totalRequests: number;
    internalChecks: number;
    crawlersOrBots: number;
    externalMcp: number;
    likelyRealReaderRequests: number;
    likelyRealReaderPageviews: number;
    likelyRealReaderStaticAssets: number;
  };
  readerEstimates: {
    confirmedBrowserSessions: number;
    unconfirmedLowVolumeBrowserSessions: number;
    confirmedReadersPerDay: number;
    upperBoundReadersPerDay: number;
    confirmedPageviewsPerDay: number;
    upperBoundPageviewsPerDay: number;
    sessionWindowMinutes: number;
  };
  mcp: {
    total: number;
    internalCheck: number;
    externalClient: number;
    byMethod: Record<string, number>;
    byStatus: Record<string, number>;
    topExternalUas: CountEntry[];
  };
  botBreakdownByReason: Record<string, number>;
  topInternalUas: CountEntry[];
  topInternalPaths: CountEntry[];
  topBotUas: CountEntry[];
  topBotPaths: CountEntry[];
  topReaderPaths: CountEntry[];
  topReaderCountries: CountEntry[];
  byUtcDay: DayBucket[];
  caveats: string[];
};

const INTERNAL_LEGACY_UA_RE =
  /\b(?:onco search health|github-hookshot|githubactions|vercelbot|vercel-screenshot|vercel-favicon|vercel-edge|curl|wget|httpie|undici|node-fetch|axios)\b|^bun\/|^go-http-client\/|^python-requests\/|^python-urllib\//i;

const EXPLICIT_BOT_UA_RE =
  /(?:bot\b|crawler|spider|slurp|scraper|archiver|indexer|fetcher|monitor|uptime|pingdom|datadog|check_http|headless|headlesschrome|phantomjs|playwright|puppeteer|selenium|gptbot|chatgpt-user|oai-searchbot|claudebot|claude-web|anthropic-ai|perplexitybot|perplexity-user|exasearchbot|bravebot|shapbot|googlebot|bingbot|applebot|bytespider|ccbot|facebookexternalhit|meta-externalagent|duckduckbot|yandexbot|baiduspider|semrushbot|ahrefsbot|mj12bot|dotbot|petalbot|amazonbot|dataforseobot|twitterbot|linkedinbot|slackbot|discordbot|whatsapp|telegrambot|screaming frog|scrapy|aiohttp|libwww-perl|okhttp|^java\/|^ruby\b|^php\/)/i;

const BROWSER_UA_RE =
  /^Mozilla\/5\.0\b.*(?:Chrome\/\d+|Firefox\/\d+|Safari\/\d+|Edg\/\d+|EdgA\/\d+|EdgiOS\/\d+|CriOS\/\d+|FxiOS\/\d+|OPR\/\d+)/;

const BOT_ONLY_PATHS = new Set([
  "/robots.txt",
  "/sitemap.xml",
  "/xmlrpc.php",
  "/wp-login.php",
  "/ads.txt",
  "/security.txt",
]);

const STATIC_ASSET_PREFIXES = [
  "/assets/",
  "/data/",
  "/docs-diagrams/",
  "/reports/fonts/",
];

const STATIC_ASSET_EXACT = new Set([
  "/favicon.ico",
  "/favicon.svg",
  "/apple-touch-icon.png",
  "/manifest.webmanifest",
  "/site.webmanifest",
]);

/** High-volume HTML-only cohort threshold to catch spoofed desktop-UA scrapers. */
export const SPOOFED_CRAWLER_MIN_HTML_HITS = 15;
export const SPOOFED_CRAWLER_HIGH_RATE_HITS = 50;
export const SPOOFED_CRAWLER_MIN_ASSET_RATIO = 0.05;
export const SESSION_BUCKET_MS = 30 * 60 * 1000;

export function normalizePath(rawPath: string | undefined): string {
  if (!rawPath) return "/";
  const clean = rawPath.split("?")[0]?.split("#")[0] || "/";
  return clean.startsWith("/") ? clean : `/${clean}`;
}

export function groupPathForSummary(path: string): string {
  if (path.startsWith("/assets/")) return "/assets/*";
  if (path.startsWith("/entities/drugs/")) return "/entities/drugs/*";
  if (path.startsWith("/entities/papers/")) return "/entities/papers/*";
  if (path.startsWith("/entities/trials/")) return "/entities/trials/*";
  if (path.startsWith("/entities/cancers/")) return "/entities/cancers/*";
  if (path.startsWith("/entities/")) return "/entities/*";
  if (path.startsWith("/data/")) return "/data/*";
  if (path.startsWith("/docs-diagrams/")) return "/docs-diagrams/*";
  return path;
}

export function isStaticAssetPath(path: string): boolean {
  if (STATIC_ASSET_EXACT.has(path)) return true;
  if (STATIC_ASSET_PREFIXES.some((prefix) => path.startsWith(prefix))) return true;
  return /\.(?:js|mjs|css|woff2?|ttf|eot|svg|png|jpe?g|webp|ico|map)$/i.test(path);
}

export function isBotOnlyPath(path: string): boolean {
  if (BOT_ONLY_PATHS.has(path)) return true;
  if (path.startsWith("/sitemap") && path.endsWith(".xml")) return true;
  if (path.startsWith("/.well-known/") || path.startsWith("/.git") || path.startsWith("/.env")) return true;
  if (path.startsWith("/wp-admin") || path.startsWith("/wp-content") || path.startsWith("/wp-includes")) return true;
  return false;
}

export function isMcpPath(path: string): boolean {
  return path === "/mcp" || path.startsWith("/mcp/");
}

export function isInternalCheckUa(ua: string): "label" | "legacy" | null {
  if (ua.includes(INTERNAL_CHECK_UA_PREFIX)) return "label";
  if (INTERNAL_LEGACY_UA_RE.test(ua)) return "legacy";
  return null;
}

export function isExplicitBotUa(ua: string): boolean {
  return EXPLICIT_BOT_UA_RE.test(ua);
}

export function isBrowserUa(ua: string): boolean {
  return BROWSER_UA_RE.test(ua) && !EXPLICIT_BOT_UA_RE.test(ua);
}

export function cohortKeyFor(rec: VercelRequestRecord): string {
  const ua = (rec.clientUserAgent || "(empty)").trim();
  const region = (rec.edgeNetworkRegion || "unknown").trim();
  const country = (rec.clientIpCountry || "unknown").trim();
  return `${ua} | ${region} | ${country}`;
}

/**
 * Two-pass classifier:
 *  1) Aggregate per-(UA, edgeRegion, country) cohort HTML vs static-asset counts
 *     to detect high-volume spoofed desktop-UA HTML crawlers.
 *  2) Classify each request into internal-check, crawler-or-bot, external-mcp,
 *     or likely-real-reader (confirmed browser render vs low-volume unconfirmed).
 */
export function classifyRecords(records: readonly VercelRequestRecord[]): ClassifiedRecord[] {
  const cohortStats = new Map<
    string,
    { htmlHits: number; assetHits: number; wafFlagged: number; total: number }
  >();

  for (const rec of records) {
    const path = normalizePath(rec.requestPath);
    const key = cohortKeyFor(rec);
    let stats = cohortStats.get(key);
    if (!stats) {
      stats = { htmlHits: 0, assetHits: 0, wafFlagged: 0, total: 0 };
      cohortStats.set(key, stats);
    }
    stats.total += 1;
    if (isStaticAssetPath(path)) stats.assetHits += 1;
    else if (!isMcpPath(path)) stats.htmlHits += 1;
    if (rec.wafAction === "deny" || rec.wafAction === "challenge" || rec.wafAction === "log") {
      stats.wafFlagged += 1;
    }
  }

  const spoofedCrawlerCohorts = new Set<string>();
  const assetConfirmedCohorts = new Set<string>();
  for (const [key, stats] of cohortStats.entries()) {
    const assetRatio = stats.total > 0 ? stats.assetHits / stats.total : 0;
    const isSpoofed =
      (stats.htmlHits >= SPOOFED_CRAWLER_MIN_HTML_HITS && stats.assetHits === 0) ||
      (stats.htmlHits >= SPOOFED_CRAWLER_HIGH_RATE_HITS && assetRatio < SPOOFED_CRAWLER_MIN_ASSET_RATIO);
    if (isSpoofed) {
      spoofedCrawlerCohorts.add(key);
    } else if (stats.assetHits > 0 && stats.wafFlagged === 0) {
      assetConfirmedCohorts.add(key);
    }
  }

  return records.map((record) => {
    const path = normalizePath(record.requestPath);
    const ua = (record.clientUserAgent || "").trim();
    const isAsset = isStaticAssetPath(path);
    const mcp = isMcpPath(path);
    const cohortKey = cohortKeyFor(record);
    const internalMatch = isInternalCheckUa(ua);

    if (mcp) {
      if (internalMatch) {
        return {
          record,
          path,
          category: "internal-check",
          reason: "mcp-internal",
          isStaticAsset: false,
          isMcp: true,
          cohortKey,
        };
      }
      return {
        record,
        path,
        category: "external-mcp",
        reason: "mcp-external",
        isStaticAsset: false,
        isMcp: true,
        cohortKey,
      };
    }

    if (internalMatch === "label") {
      return {
        record,
        path,
        category: "internal-check",
        reason: "internal-ua-label",
        isStaticAsset: isAsset,
        isMcp: false,
        cohortKey,
      };
    }

    if (path === "/build-id.txt") {
      return {
        record,
        path,
        category: "internal-check",
        reason: "internal-build-id-path",
        isStaticAsset: false,
        isMcp: false,
        cohortKey,
      };
    }

    if (internalMatch === "legacy") {
      return {
        record,
        path,
        category: "internal-check",
        reason: "internal-legacy-ua",
        isStaticAsset: isAsset,
        isMcp: false,
        cohortKey,
      };
    }

    if (isBotOnlyPath(path)) {
      return {
        record,
        path,
        category: "crawler-or-bot",
        reason: "bot-only-path",
        isStaticAsset: false,
        isMcp: false,
        cohortKey,
      };
    }

    if (isExplicitBotUa(ua)) {
      return {
        record,
        path,
        category: "crawler-or-bot",
        reason: "explicit-bot-ua",
        isStaticAsset: isAsset,
        isMcp: false,
        cohortKey,
      };
    }

    if (record.httpStatus === 429) {
      return {
        record,
        path,
        category: "crawler-or-bot",
        reason: "rate-limited-429",
        isStaticAsset: isAsset,
        isMcp: false,
        cohortKey,
      };
    }

    if (record.wafAction === "deny" || record.wafAction === "challenge" || record.wafAction === "log") {
      return {
        record,
        path,
        category: "crawler-or-bot",
        reason: "waf-flagged",
        isStaticAsset: isAsset,
        isMcp: false,
        cohortKey,
      };
    }

    if (!isBrowserUa(ua)) {
      return {
        record,
        path,
        category: "crawler-or-bot",
        reason: "non-browser-ua",
        isStaticAsset: isAsset,
        isMcp: false,
        cohortKey,
      };
    }

    if (spoofedCrawlerCohorts.has(cohortKey)) {
      return {
        record,
        path,
        category: "crawler-or-bot",
        reason: "spoofed-html-crawler",
        isStaticAsset: isAsset,
        isMcp: false,
        cohortKey,
      };
    }

    return {
      record,
      path,
      category: "likely-real-reader",
      reason: assetConfirmedCohorts.has(cohortKey)
        ? "browser-asset-confirmed"
        : "browser-low-volume-unconfirmed",
      isStaticAsset: isAsset,
      isMcp: false,
      cohortKey,
    };
  });
}

function topEntries(counts: Map<string, number>, limit = 10): CountEntry[] {
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([key, count]) => ({ key, count }));
}

function inc(map: Map<string, number>, key: string, by = 1): void {
  map.set(key, (map.get(key) ?? 0) + by);
}

export type ReportMeta = {
  project: string;
  scope: string;
  environment: string;
  requestedSince: string;
  requestedUntil: string;
  logTimeRangeStart: string | null;
  logTimeRangeEnd: string | null;
  pagesFetched: number;
  truncatedByMaxPages: boolean;
};

export function summarizeReport(
  records: readonly VercelRequestRecord[],
  meta: ReportMeta,
): ReaderReport {
  const classified = classifyRecords(records);

  let oldestMs = Infinity;
  let newestMs = -Infinity;
  let oldestRecordAt: string | null = null;
  let newestRecordAt: string | null = null;

  const totals = {
    totalRequests: classified.length,
    internalChecks: 0,
    crawlersOrBots: 0,
    externalMcp: 0,
    likelyRealReaderRequests: 0,
    likelyRealReaderPageviews: 0,
    likelyRealReaderStaticAssets: 0,
  };

  const mcpByMethod: Record<string, number> = {};
  const mcpByStatus: Record<string, number> = {};
  const mcpExternalUas = new Map<string, number>();
  let mcpTotal = 0;
  let mcpInternal = 0;
  let mcpExternal = 0;

  const botBreakdownByReason: Record<string, number> = {};
  const internalUas = new Map<string, number>();
  const internalPaths = new Map<string, number>();
  const botUas = new Map<string, number>();
  const botPaths = new Map<string, number>();
  const readerPaths = new Map<string, number>();
  const readerCountries = new Map<string, number>();

  const confirmedSessions = new Set<string>();
  const unconfirmedSessions = new Set<string>();
  let confirmedPageviews = 0;
  let unconfirmedPageviews = 0;

  const dayMap = new Map<
    string,
    {
      totalRequests: number;
      internalChecks: number;
      crawlersOrBots: number;
      externalMcp: number;
      likelyRealReaderRequests: number;
      likelyRealReaderPageviews: number;
      confirmedSessions: Set<string>;
      unconfirmedSessions: Set<string>;
    }
  >();

  for (const item of classified) {
    const tsMs = Date.parse(item.record.timestamp);
    if (Number.isFinite(tsMs)) {
      if (tsMs < oldestMs) {
        oldestMs = tsMs;
        oldestRecordAt = item.record.timestamp;
      }
      if (tsMs > newestMs) {
        newestMs = tsMs;
        newestRecordAt = item.record.timestamp;
      }
    }

    const dayUtc = Number.isFinite(tsMs) ? new Date(tsMs).toISOString().slice(0, 10) : "unknown";
    let day = dayMap.get(dayUtc);
    if (!day) {
      day = {
        totalRequests: 0,
        internalChecks: 0,
        crawlersOrBots: 0,
        externalMcp: 0,
        likelyRealReaderRequests: 0,
        likelyRealReaderPageviews: 0,
        confirmedSessions: new Set(),
        unconfirmedSessions: new Set(),
      };
      dayMap.set(dayUtc, day);
    }
    day.totalRequests += 1;

    const ua = (item.record.clientUserAgent || "(empty)").trim();
    const summaryPath = groupPathForSummary(item.path);

    if (item.isMcp) {
      mcpTotal += 1;
      const method = item.record.requestMethod || "UNKNOWN";
      const statusKey = String(item.record.httpStatus);
      mcpByMethod[method] = (mcpByMethod[method] ?? 0) + 1;
      mcpByStatus[statusKey] = (mcpByStatus[statusKey] ?? 0) + 1;
      if (item.category === "internal-check") {
        mcpInternal += 1;
      } else {
        mcpExternal += 1;
        inc(mcpExternalUas, ua);
      }
    }

    if (item.category === "internal-check") {
      totals.internalChecks += 1;
      day.internalChecks += 1;
      inc(internalUas, ua);
      inc(internalPaths, summaryPath);
    } else if (item.category === "crawler-or-bot") {
      totals.crawlersOrBots += 1;
      day.crawlersOrBots += 1;
      botBreakdownByReason[item.reason] = (botBreakdownByReason[item.reason] ?? 0) + 1;
      inc(botUas, ua);
      inc(botPaths, summaryPath);
    } else if (item.category === "external-mcp") {
      totals.externalMcp += 1;
      day.externalMcp += 1;
    } else {
      totals.likelyRealReaderRequests += 1;
      day.likelyRealReaderRequests += 1;
      const isOkPageview =
        !item.isStaticAsset &&
        (item.record.httpStatus === 200 || item.record.httpStatus === 304) &&
        (!item.record.requestMethod || item.record.requestMethod === "GET" || item.record.requestMethod === "HEAD");
      if (item.isStaticAsset) {
        totals.likelyRealReaderStaticAssets += 1;
      } else if (isOkPageview) {
        totals.likelyRealReaderPageviews += 1;
        day.likelyRealReaderPageviews += 1;
        inc(readerPaths, summaryPath);
        inc(readerCountries, (item.record.clientIpCountry || "unknown").trim());
        const bucket = Number.isFinite(tsMs) ? Math.floor(tsMs / SESSION_BUCKET_MS) : 0;
        const sessionKey = `${item.cohortKey}#${bucket}`;
        if (item.reason === "browser-asset-confirmed") {
          confirmedPageviews += 1;
          confirmedSessions.add(sessionKey);
          day.confirmedSessions.add(sessionKey);
        } else {
          unconfirmedPageviews += 1;
          unconfirmedSessions.add(sessionKey);
          day.unconfirmedSessions.add(sessionKey);
        }
      }
    }
  }

  let coveredHours = 0;
  if (!meta.truncatedByMaxPages && meta.logTimeRangeStart && meta.logTimeRangeEnd) {
    const span = Date.parse(meta.logTimeRangeEnd) - Date.parse(meta.logTimeRangeStart);
    if (Number.isFinite(span) && span > 0) coveredHours = span / 3_600_000;
  } else if (Number.isFinite(oldestMs) && Number.isFinite(newestMs) && newestMs > oldestMs) {
    coveredHours = (newestMs - oldestMs) / 3_600_000;
  }

  const dayScale = coveredHours > 0 ? 24 / coveredHours : 0;
  const confirmedCount = confirmedSessions.size;
  const upperBoundCount = confirmedSessions.size + unconfirmedSessions.size;

  const byUtcDay: DayBucket[] = [...dayMap.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([dayUtc, d]) => ({
      dayUtc,
      totalRequests: d.totalRequests,
      internalChecks: d.internalChecks,
      crawlersOrBots: d.crawlersOrBots,
      externalMcp: d.externalMcp,
      likelyRealReaderRequests: d.likelyRealReaderRequests,
      likelyRealReaderPageviews: d.likelyRealReaderPageviews,
      confirmedReaderSessions: d.confirmedSessions.size,
      unconfirmedReaderSessions: d.unconfirmedSessions.size,
    }));

  const caveats = [
    "Vercel CDN request logs without Observability Plus retain at most 24 hours of history; multi-day trends require running this script daily or enabling a log drain.",
    "No IP addresses, cookies, or user IDs are read or stored. Sessions are approximated by distinct (User-Agent, Vercel edge POP, country, 30-min bucket) cohorts.",
    "Conservative reader count requires the cohort to pass WAF (allow) and load at least one static asset (/assets/*, /favicon.ico, etc.). Returning readers with a 100% warm browser cache appear in the upper-bound unconfirmed bucket, which may also include low-volume spoofed scrapers.",
    "High-volume HTML-only cohorts (>= 15 HTML hits with 0 static assets, or >= 50 HTML hits with < 5% asset ratio) are classified as spoofed-html-crawler bots.",
    "Manual/agent checks that do not send OnCo-Internal-Check/1.0 (<check-name>) or hit /build-id.txt cannot be distinguished from external traffic if they use a browser User-Agent.",
  ];
  if (meta.truncatedByMaxPages) {
    caveats.unshift(
      `Pagination stopped at --max-pages (${meta.pagesFetched}); covered ${coveredHours.toFixed(2)}h of the requested window and scaled per-day figures linearly.`,
    );
  }

  return {
    dataSource: {
      provider: "vercel-logs-requests",
      project: meta.project,
      scope: meta.scope,
      environment: meta.environment,
      retentionNote: "Vercel free/standard CDN request log retention: max 24h (Observability Plus required for >1d).",
    },
    window: {
      requestedSince: meta.requestedSince,
      requestedUntil: meta.requestedUntil,
      logTimeRangeStart: meta.logTimeRangeStart,
      logTimeRangeEnd: meta.logTimeRangeEnd,
      oldestRecordAt,
      newestRecordAt,
      coveredHours: Number(coveredHours.toFixed(2)),
      pagesFetched: meta.pagesFetched,
      truncatedByMaxPages: meta.truncatedByMaxPages,
    },
    totals,
    readerEstimates: {
      confirmedBrowserSessions: confirmedCount,
      unconfirmedLowVolumeBrowserSessions: unconfirmedSessions.size,
      confirmedReadersPerDay: Number((confirmedCount * dayScale).toFixed(1)),
      upperBoundReadersPerDay: Number((upperBoundCount * dayScale).toFixed(1)),
      confirmedPageviewsPerDay: Number((confirmedPageviews * dayScale).toFixed(1)),
      upperBoundPageviewsPerDay: Number(((confirmedPageviews + unconfirmedPageviews) * dayScale).toFixed(1)),
      sessionWindowMinutes: SESSION_BUCKET_MS / 60_000,
    },
    mcp: {
      total: mcpTotal,
      internalCheck: mcpInternal,
      externalClient: mcpExternal,
      byMethod: mcpByMethod,
      byStatus: mcpByStatus,
      topExternalUas: topEntries(mcpExternalUas, 10),
    },
    botBreakdownByReason,
    topInternalUas: topEntries(internalUas, 10),
    topInternalPaths: topEntries(internalPaths, 10),
    topBotUas: topEntries(botUas, 10),
    topBotPaths: topEntries(botPaths, 10),
    topReaderPaths: topEntries(readerPaths, 10),
    topReaderCountries: topEntries(readerCountries, 10),
    byUtcDay,
    caveats,
  };
}

export function parseVercelJsonl(text: string): {
  records: VercelRequestRecord[];
  summary: {
    timeRange?: { start?: string; end?: string };
    pagination?: { hasMore?: boolean; next?: string };
  } | null;
} {
  const records: VercelRequestRecord[] = [];
  let summary: {
    timeRange?: { start?: string; end?: string };
    pagination?: { hasMore?: boolean; next?: string };
  } | null = null;

  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    let parsed: { type?: string; data?: VercelRequestRecord; timeRange?: { start?: string; end?: string }; pagination?: { hasMore?: boolean; next?: string } };
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      continue;
    }
    if (parsed.type === "request" && parsed.data) {
      records.push(parsed.data);
    } else if (parsed.type === "summary") {
      summary = { timeRange: parsed.timeRange, pagination: parsed.pagination };
    }
  }
  return { records, summary };
}

export function fetchVercelLogs(opts: {
  project: string;
  scope: string;
  environment: string;
  since: string;
  until?: string;
  limit: number;
  maxPages: number;
}): {
  records: VercelRequestRecord[];
  logTimeRangeStart: string | null;
  logTimeRangeEnd: string | null;
  pagesFetched: number;
  truncatedByMaxPages: boolean;
} {
  const seenIds = new Set<string>();
  const records: VercelRequestRecord[] = [];
  let nextCursor: string | undefined;
  let logTimeRangeStart: string | null = null;
  let logTimeRangeEnd: string | null = null;
  let pagesFetched = 0;
  let hasMore = false;

  for (let page = 0; page < opts.maxPages; page++) {
    const args = nextCursor
      ? ["logs", "requests", "--next", nextCursor, "-n", String(opts.limit), "--json"]
      : [
          "logs",
          "requests",
          "-p",
          opts.project,
          "--scope",
          opts.scope,
          "-e",
          opts.environment,
          "-s",
          opts.since,
          ...(opts.until ? ["-u", opts.until] : []),
          "-n",
          String(opts.limit),
          "--json",
        ];

    const out = execFileSync("vercel", args, {
      encoding: "utf8",
      maxBuffer: 128 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    });
    pagesFetched += 1;

    const parsed = parseVercelJsonl(out);
    if (page === 0 && parsed.summary?.timeRange) {
      logTimeRangeStart = parsed.summary.timeRange.start ?? null;
      logTimeRangeEnd = parsed.summary.timeRange.end ?? null;
    }

    for (const rec of parsed.records) {
      if (rec.requestId) {
        if (seenIds.has(rec.requestId)) continue;
        seenIds.add(rec.requestId);
      }
      records.push(rec);
    }

    hasMore = Boolean(parsed.summary?.pagination?.hasMore && parsed.summary?.pagination?.next);
    if (!hasMore) break;
    nextCursor = parsed.summary?.pagination?.next;
  }

  return {
    records,
    logTimeRangeStart,
    logTimeRangeEnd,
    pagesFetched,
    truncatedByMaxPages: hasMore,
  };
}

export function formatTextReport(r: ReaderReport): string {
  const lines: string[] = [];
  lines.push(`# onco.jlast.io Reader Count (${r.dataSource.provider})`);
  lines.push("");
  lines.push(
    `Window: ${r.window.oldestRecordAt ?? r.window.logTimeRangeStart ?? "n/a"} -> ${r.window.newestRecordAt ?? r.window.logTimeRangeEnd ?? "n/a"} (${r.window.coveredHours}h covered, ${r.window.pagesFetched} page(s)${r.window.truncatedByMaxPages ? ", TRUNCATED at --max-pages" : ""})`,
  );
  lines.push("");
  lines.push("## Summary");
  lines.push(`- Total requests: ${r.totals.totalRequests.toLocaleString("en-US")}`);
  lines.push(`- Internal checks: ${r.totals.internalChecks.toLocaleString("en-US")}`);
  lines.push(`- Crawlers / bots: ${r.totals.crawlersOrBots.toLocaleString("en-US")}`);
  lines.push(`- External /mcp: ${r.totals.externalMcp.toLocaleString("en-US")}`);
  lines.push(
    `- Likely real reader requests: ${r.totals.likelyRealReaderRequests.toLocaleString("en-US")} (${r.totals.likelyRealReaderPageviews} pageviews, ${r.totals.likelyRealReaderStaticAssets} static assets)`,
  );
  lines.push("");
  lines.push("## Likely Real Readers / Day");
  lines.push(
    `- Conservative (asset-confirmed browser sessions): ${r.readerEstimates.confirmedReadersPerDay}/day (${r.readerEstimates.confirmedBrowserSessions} sessions in window, ${r.readerEstimates.confirmedPageviewsPerDay} pageviews/day)`,
  );
  lines.push(
    `- Upper bound (+ low-volume asset-less browser sessions): ${r.readerEstimates.upperBoundReadersPerDay}/day (${r.readerEstimates.confirmedBrowserSessions + r.readerEstimates.unconfirmedLowVolumeBrowserSessions} sessions in window, ${r.readerEstimates.upperBoundPageviewsPerDay} pageviews/day)`,
  );
  lines.push("");
  lines.push("## /mcp Breakdown");
  lines.push(`- Total: ${r.mcp.total} (internal-check: ${r.mcp.internalCheck}, external client: ${r.mcp.externalClient})`);
  lines.push(`- Methods: ${JSON.stringify(r.mcp.byMethod)} | Statuses: ${JSON.stringify(r.mcp.byStatus)}`);
  if (r.mcp.topExternalUas.length) {
    lines.push("- Top external /mcp UAs:");
    for (const u of r.mcp.topExternalUas.slice(0, 5)) lines.push(`  - ${u.count}x ${u.key}`);
  }
  lines.push("");
  lines.push("## Bot / Crawler Breakdown");
  lines.push(`- By reason: ${JSON.stringify(r.botBreakdownByReason)}`);
  if (r.topBotUas.length) {
    lines.push("- Top bot UAs:");
    for (const u of r.topBotUas.slice(0, 8)) lines.push(`  - ${u.count}x ${u.key}`);
  }
  if (r.topBotPaths.length) {
    lines.push("- Top bot paths:");
    for (const p of r.topBotPaths.slice(0, 8)) lines.push(`  - ${p.count}x ${p.key}`);
  }
  lines.push("");
  lines.push("## Internal Checks");
  if (r.topInternalUas.length) {
    for (const u of r.topInternalUas.slice(0, 5)) lines.push(`  - UA: ${u.count}x ${u.key}`);
  } else {
    lines.push("  - (none in window)");
  }
  if (r.topInternalPaths.length) {
    for (const p of r.topInternalPaths.slice(0, 5)) lines.push(`  - Path: ${p.count}x ${p.key}`);
  }
  lines.push("");
  lines.push("## Likely Real Reader Paths & Countries");
  for (const p of r.topReaderPaths.slice(0, 8)) lines.push(`  - ${p.count}x ${p.key}`);
  if (r.topReaderCountries.length) {
    lines.push(`- Countries: ${r.topReaderCountries.map((c) => `${c.key}=${c.count}`).join(", ")}`);
  }
  lines.push("");
  lines.push("## Caveats");
  for (const c of r.caveats) lines.push(`- ${c}`);
  return lines.join("\n");
}

function getArg(argv: string[], flag: string): string | undefined {
  const idx = argv.indexOf(flag);
  if (idx >= 0 && idx + 1 < argv.length) return argv[idx + 1];
  const prefix = `${flag}=`;
  const eq = argv.find((a) => a.startsWith(prefix));
  return eq ? eq.slice(prefix.length) : undefined;
}

function main(): void {
  const argv = process.argv.slice(2);
  if (argv.includes("--help") || argv.includes("-h")) {
    console.log(
      [
        "Usage: npx tsx scripts/ops/count-readers.ts [options]",
        "  --since <TIME>      Start time (default: 24h; free-tier max is 24h)",
        "  --until <TIME>      End time (default: now)",
        "  --project <NAME>    Vercel project (default: onco-explorer)",
        "  --scope <TEAM>      Vercel scope/team (default: jlasters-projects)",
        "  --environment <ENV> Vercel environment (default: production)",
        "  --limit <N>         Records per page (default: 10000, max: 10000)",
        "  --max-pages <N>     Max pages to paginate (default: 30)",
        "  --input <PATH>      Read Vercel JSONL file instead of calling vercel CLI",
        "  --json              Emit JSON report",
      ].join("\n"),
    );
    return;
  }

  const project = getArg(argv, "--project") ?? "onco-explorer";
  const scope = getArg(argv, "--scope") ?? "jlasters-projects";
  const environment = getArg(argv, "--environment") ?? "production";
  const since = getArg(argv, "--since") ?? "24h";
  const until = getArg(argv, "--until");
  const limit = Math.min(10000, Math.max(1, Number(getArg(argv, "--limit") ?? 10000)));
  const maxPages = Math.max(1, Number(getArg(argv, "--max-pages") ?? 30));
  const inputPath = getArg(argv, "--input");
  const asJson = argv.includes("--json");

  let records: VercelRequestRecord[];
  let logTimeRangeStart: string | null = null;
  let logTimeRangeEnd: string | null = null;
  let pagesFetched = 1;
  let truncatedByMaxPages = false;

  if (inputPath) {
    const parsed = parseVercelJsonl(readFileSync(inputPath, "utf8"));
    records = parsed.records;
    logTimeRangeStart = parsed.summary?.timeRange?.start ?? null;
    logTimeRangeEnd = parsed.summary?.timeRange?.end ?? null;
    truncatedByMaxPages = Boolean(parsed.summary?.pagination?.hasMore);
  } else {
    const fetched = fetchVercelLogs({ project, scope, environment, since, until, limit, maxPages });
    records = fetched.records;
    logTimeRangeStart = fetched.logTimeRangeStart;
    logTimeRangeEnd = fetched.logTimeRangeEnd;
    pagesFetched = fetched.pagesFetched;
    truncatedByMaxPages = fetched.truncatedByMaxPages;
  }

  const report = summarizeReport(records, {
    project,
    scope,
    environment,
    requestedSince: since,
    requestedUntil: until ?? "now",
    logTimeRangeStart,
    logTimeRangeEnd,
    pagesFetched,
    truncatedByMaxPages,
  });

  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(formatTextReport(report));
  }
}

const isEntrypoint = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isEntrypoint) {
  main();
}
