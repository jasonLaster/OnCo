/**
 * Real primary-source fetcher and disk archiver for the Two-Auditor Pipeline (PREREGISTRATION.md Section 3.1).
 *
 * Fetches and archives cited primary source URLs (PubMed, Europe PMC, DailyMed, FDA, ClinicalTrials.gov, journal pages)
 * with:
 *   - Blocked-host refusal (refuses OnCo, Convex, GitHub, localhost, and bare IPs via `proxyRefuses`)
 *   - Configurable timeout and exponential-backoff retries on transient errors (429, 5xx, network/timeout)
 *   - Atomic local disk cache under `<cacheDir>/` (safe under bounded concurrency)
 *   - In-flight request deduplication so concurrent workers fetch each URL at most once
 *   - Readable plain-text extraction from HTML/XML/JSON (including ClinicalTrials.gov v2 API fallback for SPA study URLs
 *     and Europe PMC fallback when PubMed HTML fails)
 *   - Deterministic quote-existence verification wrapper for both `answerQuote` and `source.excerpt`
 *
 * Supports an injected `fetchFn` so all unit tests run 100% offline with zero network calls.
 */
import { execFile } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { verifyFindingQuotes, type QuoteVerificationResult } from "./audit-pipeline";
import { mentionsBlockedHost } from "./parity";
import { proxyRefuses } from "./proxy";
import { sha256 } from "./schema";
import type { PooledFinding } from "./symmetric-audit";

export const DEFAULT_FETCH_TIMEOUT_MS = 20_000;
export const DEFAULT_FETCH_MAX_RETRIES = 2;
export const DEFAULT_FETCH_RETRY_DELAY_MS = 500;
export const MAX_SOURCE_BODY_BYTES = 4 * 1024 * 1024; // 4 MiB cap per archived source

const DEFAULT_USER_AGENT = "Mozilla/5.0 (compatible; source-verification/1.0)";

export interface ArchivedSourceRecord {
  url: string;
  fetchedUrl: string;
  fetchedAt: string;
  status: number;
  contentType: string;
  textSha256: string;
  text: string;
}

export interface SourceFetcherOptions {
  /** Directory on disk for archived source JSON files. When omitted, caches in memory only. */
  cacheDir?: string;
  /** Per-attempt HTTP timeout in milliseconds (default 20000). */
  timeoutMs?: number;
  /** Retry count after the initial attempt on transient failures (default 2 -> up to 3 attempts). */
  maxRetries?: number;
  /** Base retry delay in milliseconds; multiplied by 2^(attempt-1) (default 500). */
  retryDelayMs?: number;
  /** Injectable fetch implementation for offline tests. Defaults to `globalThis.fetch`. */
  fetchFn?: typeof fetch;
  /** Injectable PDF reader. Defaults to the `pdftotext` command. */
  pdfToText?: (pdf: Buffer) => Promise<string | null>;
  /** Injectable clock for deterministic tests. */
  now?: () => string;
  /** Optional sleep override for fast unit tests. */
  sleep?: (ms: number) => Promise<void>;
}

export interface SourceFetcher {
  /** Fetch (or read from cache) readable text for a primary source URL. Returns null if unreachable/unreadable. */
  fetchSource(url: string): Promise<string | null>;
  /** Fetch and return the full archived record, or null if unreachable/unreadable. */
  fetchRecord(url: string): Promise<ArchivedSourceRecord | null>;
  /** Snapshot of all cached URL -> readable text entries loaded or fetched so far. */
  getSourceTexts(): Map<string, string>;
  /** Verify answerQuote, source.excerpt, and arbitration.sourceExcerpt after fetching any missing source URL. */
  fetchAndVerifyQuotes(
    finding: Pick<PooledFinding, "id" | "defectClass" | "answerQuote" | "source" | "arbitration"> & {
      status?: PooledFinding["status"];
    },
    answerText: string,
    extraSourceTexts?: ReadonlyMap<string, string>,
  ): Promise<QuoteVerificationResult>;
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function atomicWriteJson(filePath: string, data: unknown): void {
  mkdirSync(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.tmp.${process.pid}.${randomBytes(4).toString("hex")}`;
  writeFileSync(tmpPath, JSON.stringify(data, null, 2), "utf8");
  renameSync(tmpPath, filePath);
}

/** Validate URL scheme and ensure it does not target a blocked OnCo/Convex/GitHub/local host. */
export function assertFetchableSourceUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error(`invalid source URL: ${rawUrl}`);
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error(`unsupported source URL protocol ${parsed.protocol}: ${rawUrl}`);
  }
  if (proxyRefuses(parsed.hostname) || mentionsBlockedHost(rawUrl)) {
    throw new Error(`refusing to fetch blocked host in source URL: ${parsed.hostname}`);
  }
  return parsed;
}

const HTML_ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&apos;": "'",
  "&nbsp;": " ",
  "&ndash;": "–",
  "&mdash;": "—",
  "&plusmn;": "±",
  "&le;": "≤",
  "&ge;": "≥",
  "&times;": "×",
  "&minus;": "−",
  "&middot;": "·",
  "&lsquo;": "‘",
  "&rsquo;": "’",
  "&ldquo;": "“",
  "&rdquo;": "”",
  "&alpha;": "α",
  "&beta;": "β",
  "&gamma;": "γ",
};

/** One pass, so text that itself shows an entity (`&amp;lt;`) is decoded once. */
function decodeHtmlEntities(text: string): string {
  return text.replace(/&(?:#(\d+)|#x([0-9a-f]+)|[a-z]+);/gi, (m, dec?: string, hex?: string) => {
    if (!dec && !hex) return HTML_ENTITIES[m.toLowerCase()] ?? m;
    const code = dec ? Number(dec) : parseInt(hex!, 16);
    return code <= 0x10ffff ? String.fromCodePoint(code) : m;
  });
}

/** Tags that sit inside a word or a phrase: `(<i>n</i>=5)` reads "(n=5)". Any other tag separates words. */
const INLINE_TAGS = /<\/?(?:a|abbr|b|bold|em|font|i|italic|mark|sc|small|span|strong|sub|sup|u|xref)\b[^>]*>/gi;

/**
 * Convert raw HTTP response body (HTML, XML, JSON, or plain text) into clean searchable text
 * suitable for verbatim `source.excerpt` verification.
 */
export function extractReadableText(body: string, contentType = ""): string {
  const ct = contentType.toLowerCase();
  if (ct.includes("application/json")) {
    try {
      const parsed = JSON.parse(body);
      // Include both formatted JSON and flattened string values so quotes from JSON fields match cleanly.
      const strings: string[] = [];
      const walk = (v: unknown) => {
        if (typeof v === "string") {
          // Europe PMC returns abstracts and titles with markup, sometimes escaped, inside the JSON string.
          const unescaped = v.replace(/&lt;(\/?[a-z][a-z0-9]*)&gt;/gi, "<$1>");
          const trimmed = /<\/[a-z][a-z0-9]*>/i.test(unescaped) ? extractReadableText(unescaped, "text/html") : decodeHtmlEntities(v).trim();
          if (trimmed) strings.push(trimmed);
        } else if (Array.isArray(v)) {
          for (const item of v) walk(item);
        } else if (v && typeof v === "object") {
          for (const val of Object.values(v)) walk(val);
        }
      };
      walk(parsed);
      return strings.length > 0 ? `${strings.join("\n")}\n\n${body}` : body;
    } catch {
      return body;
    }
  }
  if (ct.includes("text/plain")) {
    return body.replace(/\r\n/g, "\n").trim();
  }
  // HTML or XML (PubMed, DailyMed SPL XML, FDA pages, Europe PMC, journal articles)
  const stripped = body
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/\s+/g, " ") // a line break in the page source is only a space to a reader
    .replace(INLINE_TAGS, "")
    .replace(/<\/?(?:p|div|br|li|tr|td|th|h[1-6]|section|article|header|footer|blockquote|pre|dt|dd)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ");

  return decodeHtmlEntities(stripped)
    .replace(/\r\n/g, "\n")
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Resolve primary + optional API fallback URLs for well-known clinical primary source hosts.
 * - ClinicalTrials.gov study pages are JS SPAs, so the v2 REST API is tried first.
 * - Europe PMC article pages are script-built too, so its REST API stands in for them.
 * - PubMed pages refuse scripts, so Europe PMC and then NCBI E-utilities supply the abstract; the page is tried last.
 */
export function resolveFetchCandidates(rawUrl: string): string[] {
  const parsed = assertFetchableSourceUrl(rawUrl);
  const europePmc = "https://www.ebi.ac.uk/europepmc/webservices/rest";
  const abstractOf = (pmid: string) => `${europePmc}/search?query=EXT_ID:${pmid}%20AND%20SRC:MED&resultType=core&format=json`;
  const host = parsed.hostname.toLowerCase();

  // ClinicalTrials.gov SPA study page -> official v2 JSON API first, then original URL
  if (host === "clinicaltrials.gov" || host === "www.clinicaltrials.gov") {
    const nctMatch = /\/(?:study|show)\/(NCT\d{8})\b/i.exec(parsed.pathname);
    if (nctMatch) {
      return [`https://clinicaltrials.gov/api/v2/studies/${nctMatch[1].toUpperCase()}`, rawUrl];
    }
  }

  // PubMed answers scripts with a cookie page, so the abstract comes from Europe PMC, then from NCBI's own API
  if (host === "pubmed.ncbi.nlm.nih.gov") {
    const pmidMatch = /^\/(\d{4,9})\/?$/.exec(parsed.pathname);
    if (pmidMatch) {
      return [
        abstractOf(pmidMatch[1]),
        `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&id=${pmidMatch[1]}&retmode=xml`,
        rawUrl,
      ];
    }
  }

  // Europe PMC article pages are filled in by script, so the page itself holds no article text.
  if (host === "europepmc.org" || host === "www.europepmc.org") {
    const med = /\/(?:article|abstract)\/med\/(\d{4,9})\b/i.exec(parsed.pathname);
    if (med) return [abstractOf(med[1])];
    const pmc = /\/(?:article\/pmc|articles)\/(?:pmc)?(\d{4,9})\b/i.exec(parsed.pathname);
    if (pmc) return [`${europePmc}/PMC${pmc[1]}/fullTextXML`, rawUrl];
  }

  return [rawUrl];
}

/** FDA labels are PDFs. Null when `pdftotext` is missing or cannot read the file, never the raw bytes. */
export function pdfToText(pdf: Buffer): Promise<string | null> {
  return new Promise((resolve) => {
    const child = execFile("pdftotext", ["-enc", "UTF-8", "-", "-"], { timeout: 30_000, maxBuffer: 4 * MAX_SOURCE_BODY_BYTES }, (error, stdout) =>
      resolve(error ? null : stdout.replaceAll("\f", "\n")),
    );
    child.stdin?.on("error", () => {});
    child.stdin?.end(pdf);
  });
}

const READABLE_TYPE = /^(?:$|text\/|application\/(?:json|xml|xhtml\+xml|[a-z0-9.+-]+\+(?:json|xml))\b)/i;
/** A cookie, script or robot check served with status 200. Archived as a source, it would fail every true quote. */
const BOT_WALL = /cookies must be enabled|enable javascript and cookies|checking your browser|just a moment\.\.\.|verify (?:that )?you are (?:a )?human|access denied/i;
const isBotWall = (text: string) => text.length < 2_000 && BOT_WALL.test(text);
const MAX_REDIRECTS = 5;

function isRetryableStatus(status: number): boolean {
  return status === 429 || (status >= 500 && status <= 599);
}

/** Load all archived source texts from a cache directory into a URL -> text map. */
export function loadCachedSources(cacheDir: string): Map<string, string> {
  const map = new Map<string, string>();
  if (!existsSync(cacheDir)) return map;
  for (const name of readdirSync(cacheDir)) {
    if (!name.endsWith(".json") || name.includes(".tmp.")) continue;
    try {
      const parsed = JSON.parse(readFileSync(path.join(cacheDir, name), "utf8")) as Partial<ArchivedSourceRecord>;
      if (typeof parsed.url === "string" && typeof parsed.text === "string") {
        map.set(parsed.url, parsed.text);
      }
    } catch {
      // Ignore corrupt or unrelated files; they will be re-fetched if requested.
    }
  }
  return map;
}

/**
 * Create a primary-source fetcher with timeout, retries, blocked-host protection,
 * in-flight deduplication, and optional atomic disk caching.
 */
export function createSourceFetcher(opts: SourceFetcherOptions = {}): SourceFetcher {
  const cacheDir = opts.cacheDir ? path.resolve(opts.cacheDir) : undefined;
  const timeoutMs = opts.timeoutMs ?? DEFAULT_FETCH_TIMEOUT_MS;
  const maxRetries = opts.maxRetries ?? DEFAULT_FETCH_MAX_RETRIES;
  const retryDelayMs = opts.retryDelayMs ?? DEFAULT_FETCH_RETRY_DELAY_MS;
  const fetchFn = opts.fetchFn ?? globalThis.fetch;
  const readPdf = opts.pdfToText ?? pdfToText;
  const now = opts.now ?? (() => new Date().toISOString());
  const sleep = opts.sleep ?? defaultSleep;

  const memoryCache = new Map<string, ArchivedSourceRecord>();
  const inFlight = new Map<string, Promise<ArchivedSourceRecord | null>>();

  if (cacheDir && existsSync(cacheDir)) {
    for (const name of readdirSync(cacheDir)) {
      if (!name.endsWith(".json") || name.includes(".tmp.")) continue;
      try {
        const parsed = JSON.parse(readFileSync(path.join(cacheDir, name), "utf8")) as Partial<ArchivedSourceRecord>;
        if (
          typeof parsed.url === "string" &&
          typeof parsed.fetchedUrl === "string" &&
          typeof parsed.fetchedAt === "string" &&
          typeof parsed.status === "number" &&
          typeof parsed.contentType === "string" &&
          typeof parsed.textSha256 === "string" &&
          typeof parsed.text === "string"
        ) {
          memoryCache.set(parsed.url, parsed as ArchivedSourceRecord);
        }
      } catch {
        // Ignore corrupt cache entries so they can be re-fetched cleanly.
      }
    }
  }

  function cacheFilePath(url: string): string | null {
    if (!cacheDir) return null;
    return path.join(cacheDir, `${sha256(url)}.json`);
  }

  /** Follows redirects one at a time, so a blocked host is refused before it is asked for anything. */
  async function fetchFollowing(start: string, signal: AbortSignal): Promise<Response> {
    let url = start;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const res = await fetchFn(url, {
        method: "GET",
        redirect: "manual",
        signal,
        headers: {
          "User-Agent": DEFAULT_USER_AGENT,
          Accept: "text/html,application/xhtml+xml,application/xml,application/json,application/pdf,text/plain;q=0.9,*/*;q=0.8",
        },
      });
      const location = res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
      if (!location) {
        if (res.url) assertFetchableSourceUrl(res.url);
        return res;
      }
      url = assertFetchableSourceUrl(new URL(location, url).href).href;
    }
    throw new Error(`too many redirects from ${start}`);
  }

  async function fetchSingleCandidate(candidateUrl: string): Promise<{ status: number; contentType: string; body: string } | null> {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const controller = new AbortController();
      // Runs until the body is read: a server can send headers at once and then stall.
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetchFollowing(candidateUrl, controller.signal);
        if (res.ok) {
          const contentType = res.headers.get("content-type") ?? "";
          const bytes = Buffer.from(await res.arrayBuffer());
          if (/^application\/pdf\b/i.test(contentType) || bytes.subarray(0, 5).toString("latin1") === "%PDF-") {
            const text = await readPdf(bytes);
            return text === null ? null : { status: res.status, contentType: "text/plain", body: text };
          }
          if (!READABLE_TYPE.test(contentType)) return null;
          return { status: res.status, contentType, body: bytes.subarray(0, MAX_SOURCE_BODY_BYTES).toString("utf8") };
        }
        if (!isRetryableStatus(res.status) || attempt === maxRetries) return null;
      } catch (err) {
        if ((err as Error).message?.startsWith("refusing to fetch blocked host")) throw err;
        if (attempt === maxRetries) return null;
      } finally {
        clearTimeout(timer);
      }

      if (retryDelayMs > 0) {
        await sleep(retryDelayMs * 2 ** attempt);
      }
    }
    return null;
  }

  async function fetchRecord(url: string): Promise<ArchivedSourceRecord | null> {
    assertFetchableSourceUrl(url);

    const existing = memoryCache.get(url);
    if (existing) return existing;

    const diskPath = cacheFilePath(url);
    if (diskPath && existsSync(diskPath)) {
      try {
        const parsed = JSON.parse(readFileSync(diskPath, "utf8")) as ArchivedSourceRecord;
        if (parsed.url === url && typeof parsed.text === "string" && parsed.text.length > 0) {
          memoryCache.set(url, parsed);
          return parsed;
        }
      } catch {
        // Corrupt cache file: fall through to re-fetch.
      }
    }

    const active = inFlight.get(url);
    if (active) return active;

    const work = (async (): Promise<ArchivedSourceRecord | null> => {
      const candidates = resolveFetchCandidates(url);
      for (const candidateUrl of candidates) {
        const fetched = await fetchSingleCandidate(candidateUrl);
        if (!fetched) continue;
        const text = extractReadableText(fetched.body, fetched.contentType);
        if (!text.trim() || isBotWall(text)) continue;
        // An empty search result is a readable reply but not a source.
        if (candidateUrl.includes("/europepmc/webservices/rest/search") && /"hitCount"\s*:\s*0\b/.test(fetched.body)) continue;
        const record: ArchivedSourceRecord = {
          url,
          fetchedUrl: candidateUrl,
          fetchedAt: now(),
          status: fetched.status,
          contentType: fetched.contentType,
          textSha256: sha256(text),
          text,
        };
        memoryCache.set(url, record);
        if (diskPath) {
          atomicWriteJson(diskPath, record);
        }
        return record;
      }
      return null;
    })();

    inFlight.set(url, work);
    try {
      return await work;
    } finally {
      inFlight.delete(url);
    }
  }

  async function fetchSource(url: string): Promise<string | null> {
    const rec = await fetchRecord(url);
    return rec ? rec.text : null;
  }

  function getSourceTexts(): Map<string, string> {
    const map = new Map<string, string>();
    for (const [url, rec] of memoryCache) {
      map.set(url, rec.text);
    }
    return map;
  }

  async function fetchAndVerifyQuotes(
    finding: Pick<PooledFinding, "id" | "defectClass" | "answerQuote" | "source" | "arbitration"> & {
      status?: PooledFinding["status"];
    },
    answerText: string,
    extraSourceTexts?: ReadonlyMap<string, string>,
  ): Promise<QuoteVerificationResult> {
    const combined = new Map<string, string>(extraSourceTexts ?? []);
    for (const [url, rec] of memoryCache) {
      if (!combined.has(url)) combined.set(url, rec.text);
    }
    if (!combined.has(finding.source.url)) {
      const fetched = await fetchSource(finding.source.url);
      if (fetched !== null) combined.set(finding.source.url, fetched);
    }
    return verifyFindingQuotes(finding, answerText, combined);
  }

  return {
    fetchSource,
    fetchRecord,
    getSourceTexts,
    fetchAndVerifyQuotes,
  };
}
