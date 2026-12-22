/**
 * Synchronous, SHA-256-verified, lazy per-table reader for materialized Convex site datasets
 * stored at `.convex-edition/site/<manifestSha256>/` and pinned by `convex-site.lock.json`.
 *
 * Zero network calls, zero module-load disk reads, and importing one table never parses
 * unrelated large tables (such as `siteTranslations.json`).
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { convexRoot } from "./convex-root";
import { applyReviewBundles, loadPoolBundles, poolOverlayPaths } from "./pool-bundle";

export const SITE_FORMAT = "onco-site-v1" as const;

export const SITE_TABLES = [
  "paperResultReviews",
  "enrolmentEnvelopes",
  "regulatoryRecords",
  "rareDossiers",
  "siteTranslations",
  "siteSimpleSummaries",
  "trialSites",
  "targetEnrichments",
  "siteContent",
  "backfillSidecars",
  "backfillProvenance",
] as const;

/** Additive site tables that may be absent from older convex-site.lock.json files until synced. */
export const OPTIONAL_SITE_TABLES = new Set<SiteTableName>([
  "backfillSidecars",
  "backfillProvenance",
]);

export type SiteTableName = (typeof SITE_TABLES)[number];

export type SiteTableMeta = {
  rows: number;
  bytes: number;
  sha256: string;
};

export type SiteLock = {
  format: typeof SITE_FORMAT;
  manifestSha256: string;
  rows: number;
  bytes: number;
  tables: Record<SiteTableName, SiteTableMeta>;
  cutAt: string;
};

export type SiteContentRawRow = {
  slug: string;
  category: string;
  itemCount: number;
  sha256: string;
  payloadJson: string;
};

export type PaperResultReviewRawRow = {
  pmid: string;
  decisionCount: number;
  sha256: string;
  payloadJson: string;
};

export type EnrolmentEnvelopeRawRow = {
  key: string;
  wave: string;
  trial?: string;
  sha256: string;
  payloadJson: string;
};

export type RegulatoryRecordRawRow = {
  recordId: string;
  agency?: string;
  drug?: string;
  cancer?: string;
  sha256: string;
  payloadJson: string;
};

export type RareDossierRawRow = {
  slug: string;
  name: string;
  sourceKind: "generated" | "hand";
  orpha?: string;
  hub?: string;
  hasSignoff: boolean;
  surveillanceCount: number;
  searchText: string;
  sha256: string;
  payloadJson: string;
};

export type SiteTranslationRawRow = {
  entityId: string;
  lang: string;
  text: string;
  reviewed?: boolean;
  sha256: string;
};

export type SiteSimpleSummaryRawRow = {
  entityId: string;
  text: string;
  sha256: string;
};

export type TrialSiteRawRow = {
  trialId: string;
  countries: string[];
  siteCount: number;
  sha256: string;
  payloadJson: string;
};

export type TargetEnrichmentRawRow = {
  targetId: string;
  wikidataId?: string;
  sha256: string;
  payloadJson: string;
};

export type BackfillSidecarRawRow = {
  pmid: string;
  pmcid: string;
  model: string;
  effort: string;
  entryCount: number;
  quotedCount: number;
  sha256: string;
  payloadJson: string;
};

export type BackfillProvenanceRawRow = {
  key: string;
  pmid: string;
  target: string;
  entryId: string;
  model: string;
  effort: string;
  audit: string;
  auditModel?: string;
  date: string;
  sha256: string;
  payloadJson: string;
};

const DIGEST_RE = /^[a-f0-9]{64}$/;

function sha256Hex(buf: Buffer): string {
  return createHash("sha256").update(buf).digest("hex");
}

function checkedSiteFile(dir: string, file: string, expectedSha: string, expectedBytes?: number): string {
  const fullPath = join(dir, file);
  if (!existsSync(fullPath)) {
    throw Error(`Missing Convex site cache at ${dir} (${file}). Run: bun run convex:materialize`);
  }
  const bytes = readFileSync(fullPath);
  if (expectedBytes !== undefined && bytes.byteLength !== expectedBytes) {
    throw Error(`Convex site byte length mismatch: ${file} (${bytes.byteLength} !== ${expectedBytes})`);
  }
  if (!DIGEST_RE.test(expectedSha) || sha256Hex(bytes) !== expectedSha) {
    throw Error(`Convex site SHA-256 mismatch: ${file}`);
  }
  return bytes.toString("utf8");
}

export function readSiteLock(root: string): SiteLock {
  const lockPath = join(root, "convex-site.lock.json");
  if (!existsSync(lockPath)) {
    throw Error(`Missing Convex site lock at ${lockPath}. Run: bun run convex:materialize`);
  }
  const lock = JSON.parse(readFileSync(lockPath, "utf8")) as SiteLock;
  if (
    !lock ||
    lock.format !== SITE_FORMAT ||
    !DIGEST_RE.test(lock.manifestSha256) ||
    !Number.isSafeInteger(lock.rows) ||
    lock.rows < 0 ||
    !Number.isSafeInteger(lock.bytes) ||
    lock.bytes < 0 ||
    typeof lock.cutAt !== "string" ||
    !lock.tables ||
    typeof lock.tables !== "object"
  ) {
    throw Error("Invalid Convex site lock");
  }
  let totalRows = 0;
  let totalBytes = 0;
  for (const table of SITE_TABLES) {
    const meta = lock.tables[table];
    if (!meta && OPTIONAL_SITE_TABLES.has(table)) continue;
    if (
      !meta ||
      !Number.isSafeInteger(meta.rows) ||
      meta.rows < 0 ||
      !Number.isSafeInteger(meta.bytes) ||
      meta.bytes < 0 ||
      !DIGEST_RE.test(meta.sha256)
    ) {
      throw Error(`Invalid Convex site lock table entry: ${table}`);
    }
    totalRows += meta.rows;
    totalBytes += meta.bytes;
  }
  if (totalRows !== lock.rows || totalBytes !== lock.bytes) {
    throw Error("Invalid Convex site lock totals");
  }
  return lock;
}

export function verifySiteManifest(dir: string, lock: SiteLock): void {
  if (!existsSync(dir)) {
    throw Error(`Missing Convex site cache at ${dir}. Run: bun run convex:materialize`);
  }
  const manifest = JSON.parse(checkedSiteFile(dir, "manifest.json", lock.manifestSha256)) as {
    format?: string;
    rows?: number;
    bytes?: number;
    tables?: Record<string, SiteTableMeta>;
  };
  if (
    manifest.format !== lock.format ||
    manifest.rows !== lock.rows ||
    manifest.bytes !== lock.bytes ||
    !manifest.tables ||
    typeof manifest.tables !== "object"
  ) {
    throw Error("Convex site manifest does not match lock");
  }
  const expectedTables = SITE_TABLES.filter(table => Boolean(lock.tables[table]) || !OPTIONAL_SITE_TABLES.has(table));
  const manifestKeys = Object.keys(manifest.tables);
  if (manifestKeys.length !== expectedTables.length) {
    throw Error("Convex site manifest table count does not match lock");
  }
  for (const table of expectedTables) {
    const expected = lock.tables[table];
    const actual = manifest.tables[table];
    if (
      !expected ||
      !actual ||
      actual.rows !== expected.rows ||
      actual.bytes !== expected.bytes ||
      actual.sha256 !== expected.sha256
    ) {
      throw Error(`Convex site manifest table mismatch: ${table}`);
    }
  }
}

export function loadSiteTable<T = Record<string, unknown>>(
  dir: string,
  lock: SiteLock,
  table: SiteTableName,
): T[] {
  const meta = lock.tables[table];
  if (!meta) {
    throw Error(`Unknown Convex site table: ${table}`);
  }
  verifySiteManifest(dir, lock);
  const text = checkedSiteFile(dir, `${table}.json`, meta.sha256, meta.bytes);
  const parsed = JSON.parse(text);
  if (!Array.isArray(parsed) || parsed.length !== meta.rows) {
    throw Error(`Incomplete Convex site table: ${table}`);
  }
  return parsed as T[];
}

/**
 * Recursively converts `{ _entries: [[key, value], ...] }` objects (used by `site-sync-content`
 * for non-ASCII / `$`-prefixed / >1024-key dictionaries) back into plain JS objects, while
 * preserving arrays and normal objects.
 */
export function decodeConvexSafe<T = unknown>(value: unknown): T {
  if (value === null || typeof value !== "object") return value as T;
  if (Array.isArray(value)) {
    return value.map(item => decodeConvexSafe(item)) as T;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj);
  if (
    keys.length === 1 &&
    keys[0] === "_entries" &&
    Array.isArray(obj._entries) &&
    obj._entries.every(
      entry => Array.isArray(entry) && entry.length === 2 && typeof entry[0] === "string",
    )
  ) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of obj._entries as Array<[string, unknown]>) {
      out[k] = decodeConvexSafe(v);
    }
    return out as T;
  }
  const out: Record<string, unknown> = {};
  for (const k of keys) {
    out[k] = decodeConvexSafe(obj[k]);
  }
  return out as T;
}

// ---------------------------------------------------------------------------
// Lazy per-table in-memory cache
// ---------------------------------------------------------------------------

let cachedRoot: string | undefined;
let cachedLock: SiteLock | undefined;
let cachedDir: string | undefined;
let manifestVerified = false;
const rawTableCache = new Map<SiteTableName, unknown[]>();

let contentBySlugCache: Map<string, SiteContentRawRow> | undefined;
const contentDataCache = new Map<string, unknown>();
const contentCategoryCache = new Map<string, Array<{ slug: string; category: string; itemCount: number; data: unknown }>>();
const auxObjectCache = new Map<string, Record<string, unknown>>();
const auxArrayCache = new Map<string, unknown[]>();
const auxFilesCache = new Map<string, Array<{ name: string; data: unknown }>>();
let paperResultReviewsCache: Array<{ pmid: string; decisionCount: number; payload: unknown }> | undefined;
let overlaidReviews: { key: string; rows: Array<{ pmid: string; decisionCount: number; payload: unknown }> } | undefined;
let enrolmentEnvelopesCache: Array<{ key: string; wave: string; trial?: string; payload: unknown }> | undefined;
let regulatoryRecordsCache: Array<{ recordId: string; agency?: string; drug?: string; cancer?: string; payload: unknown }> | undefined;
let rareDossiersCache:
  | Array<{
      slug: string;
      name: string;
      sourceKind: "generated" | "hand";
      orpha?: string;
      hub?: string;
      hasSignoff: boolean;
      surveillanceCount: number;
      payload: unknown;
    }>
  | undefined;
let translationsCache: Array<{ entityId: string; lang: string; text: string; reviewed?: boolean }> | undefined;
let translationsByLangCache: Record<string, Record<string, string>> | undefined;
let reviewedTranslationsCache: Record<string, Record<string, string>> | undefined;
let simpleSummariesCache: Record<string, string> | undefined;
let trialSitesCache: Record<string, unknown> | undefined;
let targetEnrichmentsCache: Record<string, unknown> | undefined;

export function resetSiteCache(): void {
  cachedRoot = undefined;
  cachedLock = undefined;
  cachedDir = undefined;
  manifestVerified = false;
  rawTableCache.clear();
  contentBySlugCache = undefined;
  contentDataCache.clear();
  contentCategoryCache.clear();
  auxObjectCache.clear();
  auxArrayCache.clear();
  auxFilesCache.clear();
  paperResultReviewsCache = undefined;
  overlaidReviews = undefined;
  enrolmentEnvelopesCache = undefined;
  regulatoryRecordsCache = undefined;
  rareDossiersCache = undefined;
  translationsCache = undefined;
  translationsByLangCache = undefined;
  reviewedTranslationsCache = undefined;
  backfillSidecarsCache = undefined;
  backfillProvenanceCache = undefined;
  simpleSummariesCache = undefined;
  trialSitesCache = undefined;
  targetEnrichmentsCache = undefined;
}

function resolveSiteContext(): { lock: SiteLock; dir: string } {
  const root = convexRoot();
  if (cachedRoot !== root) {
    resetSiteCache();
    cachedRoot = root;
  }
  if (!cachedLock || !cachedDir) {
    cachedLock = readSiteLock(root);
    cachedDir = join(root, ".convex-edition", "site", cachedLock.manifestSha256);
  }
  if (!existsSync(cachedDir)) {
    throw Error(`Missing Convex site cache at ${cachedDir}. Run: bun run convex:materialize`);
  }
  if (!manifestVerified) {
    verifySiteManifest(cachedDir, cachedLock);
    manifestVerified = true;
  }
  return { lock: cachedLock, dir: cachedDir };
}

function readCachedTable<T>(table: SiteTableName): T[] {
  const { lock, dir } = resolveSiteContext();
  const hit = rawTableCache.get(table);
  if (hit) return hit as T[];
  const meta = lock.tables[table];
  const text = checkedSiteFile(dir, `${table}.json`, meta.sha256, meta.bytes);
  const parsed = JSON.parse(text);
  if (!Array.isArray(parsed) || parsed.length !== meta.rows) {
    throw Error(`Incomplete Convex site table: ${table}`);
  }
  rawTableCache.set(table, parsed);
  return parsed as T[];
}

function getContentBySlug(): Map<string, SiteContentRawRow> {
  if (!contentBySlugCache) {
    const rows = readCachedTable<SiteContentRawRow>("siteContent");
    const map = new Map<string, SiteContentRawRow>();
    for (const row of rows) {
      map.set(row.slug, row);
    }
    contentBySlugCache = map;
  }
  return contentBySlugCache;
}

export function siteContentRow(slug: string): SiteContentRawRow | undefined {
  return getContentBySlug().get(slug);
}

export function siteContentData<T = unknown>(slug: string): T {
  if (contentDataCache.has(slug)) {
    return contentDataCache.get(slug) as T;
  }
  const row = siteContentRow(slug);
  if (!row) {
    throw Error(`Missing siteContent row: ${slug}`);
  }
  const decoded = decodeConvexSafe<T>(JSON.parse(row.payloadJson));
  contentDataCache.set(slug, decoded);
  return decoded;
}

export function siteContentCategory<T = unknown>(
  category: string,
): Array<{ slug: string; category: string; itemCount: number; data: T }> {
  const hit = contentCategoryCache.get(category);
  if (hit) {
    return hit as Array<{ slug: string; category: string; itemCount: number; data: T }>;
  }
  const rows = readCachedTable<SiteContentRawRow>("siteContent");
  const out: Array<{ slug: string; category: string; itemCount: number; data: T }> = [];
  for (const row of rows) {
    if (row.category !== category) continue;
    const data = siteContentData<T>(row.slug);
    out.push({
      slug: row.slug,
      category: row.category,
      itemCount: row.itemCount,
      data,
    });
  }
  contentCategoryCache.set(category, out);
  return out;
}

function normalizeAuxPrefix(prefix: string): string {
  return prefix.replace(/^\/+|\/+$/g, "");
}

function compareSlug(a: SiteContentRawRow, b: SiteContentRawRow): number {
  return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;
}

export function siteAuxData<T = unknown>(slug: string): T {
  return siteContentData<T>(`aux/${normalizeAuxPrefix(slug)}`);
}

/**
 * Loads an auxiliary object stored either as a single `aux/<prefix>` row or split across
 * `aux/<prefix>/part-*` rows in sorted slug order, merged into one plain object.
 */
export function siteAuxObject<T extends Record<string, unknown> = Record<string, unknown>>(prefix: string): T {
  const clean = normalizeAuxPrefix(prefix);
  const hit = auxObjectCache.get(clean);
  if (hit) return hit as T;

  const base = `aux/${clean}`;
  if (siteContentRow(base)) {
    const data = siteContentData<unknown>(base);
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw Error(`Expected object payload for siteContent row: ${base}`);
    }
    auxObjectCache.set(clean, data as Record<string, unknown>);
    return data as T;
  }

  const partPrefix = `${base}/part-`;
  const parts = readCachedTable<SiteContentRawRow>("siteContent")
    .filter(row => row.slug.startsWith(partPrefix))
    .sort(compareSlug);
  if (parts.length === 0) {
    throw Error(`Missing siteContent aux object: ${base}`);
  }

  const merged: Record<string, unknown> = {};
  for (const part of parts) {
    const chunk = siteContentData<unknown>(part.slug);
    if (!chunk || typeof chunk !== "object" || Array.isArray(chunk)) {
      throw Error(`Expected object payload for siteContent row: ${part.slug}`);
    }
    Object.assign(merged, chunk);
  }
  auxObjectCache.set(clean, merged);
  return merged as T;
}

/**
 * Loads an auxiliary array stored either as a single `aux/<prefix>` row or split across
 * `aux/<prefix>/part-*` rows in sorted slug order, concatenated into one array.
 */
export function siteAuxArray<T = unknown>(prefix: string): T[] {
  const clean = normalizeAuxPrefix(prefix);
  const hit = auxArrayCache.get(clean);
  if (hit) return hit as T[];

  const base = `aux/${clean}`;
  if (siteContentRow(base)) {
    const data = siteContentData<unknown>(base);
    if (!Array.isArray(data)) {
      throw Error(`Expected array payload for siteContent row: ${base}`);
    }
    auxArrayCache.set(clean, data);
    return data as T[];
  }

  const partPrefix = `${base}/part-`;
  const parts = readCachedTable<SiteContentRawRow>("siteContent")
    .filter(row => row.slug.startsWith(partPrefix))
    .sort(compareSlug);
  if (parts.length === 0) {
    throw Error(`Missing siteContent aux array: ${base}`);
  }

  const out: unknown[] = [];
  for (const part of parts) {
    const chunk = siteContentData<unknown>(part.slug);
    if (!Array.isArray(chunk)) {
      throw Error(`Expected array payload for siteContent row: ${part.slug}`);
    }
    for (const item of chunk) out.push(item);
  }
  auxArrayCache.set(clean, out);
  return out as T[];
}

/**
 * Lists all `siteContent` rows under `aux/<prefix>/` in sorted slug order, returning each
 * row's suffix name (after `aux/<prefix>/`) and decoded payload.
 */
export function siteAuxFilesByPrefix<T = unknown>(prefix: string): Array<{ name: string; data: T }> {
  const clean = normalizeAuxPrefix(prefix);
  const hit = auxFilesCache.get(clean);
  if (hit) return hit as Array<{ name: string; data: T }>;

  const fullPrefix = `aux/${clean}/`;
  const rows = readCachedTable<SiteContentRawRow>("siteContent")
    .filter(row => row.slug.startsWith(fullPrefix))
    .sort(compareSlug);
  const out = rows.map(row => ({
    name: row.slug.slice(fullPrefix.length),
    data: siteContentData<T>(row.slug),
  }));
  auxFilesCache.set(clean, out);
  return out;
}

export function sitePaperResultReviews(): Array<{ pmid: string; decisionCount: number; payload: unknown }> {
  if (!paperResultReviewsCache) {
    const rows = readCachedTable<PaperResultReviewRawRow>("paperResultReviews");
    paperResultReviewsCache = rows.map(row => ({
      pmid: row.pmid,
      decisionCount: row.decisionCount,
      payload: JSON.parse(row.payloadJson),
    }));
  }
  // ONCO_POOL_OVERLAY (src/lib/pool-bundle.ts) applies a pool's reviews in memory. Unset, this is the verified cache.
  const paths = poolOverlayPaths();
  if (!paths.length) return paperResultReviewsCache;
  const key = paths.join(",");
  if (overlaidReviews?.key !== key) overlaidReviews = { key, rows: applyReviewBundles(paperResultReviewsCache, loadPoolBundles(paths)) };
  return overlaidReviews.rows;
}

export function siteEnrolmentEnvelopes(): Array<{ key: string; wave: string; trial?: string; payload: unknown }> {
  if (!enrolmentEnvelopesCache) {
    const rows = readCachedTable<EnrolmentEnvelopeRawRow>("enrolmentEnvelopes");
    enrolmentEnvelopesCache = rows.map(row => ({
      key: row.key,
      wave: row.wave,
      ...(row.trial !== undefined && { trial: row.trial }),
      payload: JSON.parse(row.payloadJson),
    }));
  }
  return enrolmentEnvelopesCache;
}

export function siteRegulatoryRecords(): Array<{
  recordId: string;
  agency?: string;
  drug?: string;
  cancer?: string;
  payload: unknown;
}> {
  if (!regulatoryRecordsCache) {
    const rows = readCachedTable<RegulatoryRecordRawRow>("regulatoryRecords");
    regulatoryRecordsCache = rows.map(row => ({
      recordId: row.recordId,
      ...(row.agency !== undefined && { agency: row.agency }),
      ...(row.drug !== undefined && { drug: row.drug }),
      ...(row.cancer !== undefined && { cancer: row.cancer }),
      payload: JSON.parse(row.payloadJson),
    }));
  }
  return regulatoryRecordsCache;
}

export function siteRareDossiers(): Array<{
  slug: string;
  name: string;
  sourceKind: "generated" | "hand";
  orpha?: string;
  hub?: string;
  hasSignoff: boolean;
  surveillanceCount: number;
  payload: unknown;
}> {
  if (!rareDossiersCache) {
    const rows = readCachedTable<RareDossierRawRow>("rareDossiers");
    rareDossiersCache = rows.map(row => ({
      slug: row.slug,
      name: row.name,
      sourceKind: row.sourceKind,
      ...(row.orpha !== undefined && { orpha: row.orpha }),
      ...(row.hub !== undefined && { hub: row.hub }),
      hasSignoff: row.hasSignoff,
      surveillanceCount: row.surveillanceCount,
      payload: JSON.parse(row.payloadJson),
    }));
  }
  return rareDossiersCache;
}

export function siteTranslations(): Array<{ entityId: string; lang: string; text: string; reviewed?: boolean }> {
  if (!translationsCache) {
    const rows = readCachedTable<SiteTranslationRawRow>("siteTranslations");
    translationsCache = rows.map(row => ({
      entityId: row.entityId,
      lang: row.lang,
      text: row.text,
      ...(row.reviewed !== undefined && { reviewed: row.reviewed }),
    }));
  }
  return translationsCache;
}

export function siteTranslationsByLang(lang: string): Record<string, string> {
  if (!translationsByLangCache) {
    const byLang: Record<string, Record<string, string>> = {};
    for (const row of siteTranslations()) {
      const bucket = (byLang[row.lang] ??= {});
      bucket[row.entityId] = row.text;
    }
    translationsByLangCache = byLang;
  }
  return translationsByLangCache[lang] ?? {};
}

/** Returns reviewed translations keyed by `entityId -> lang -> text`. */
export function siteReviewedTranslations(): Record<string, Record<string, string>> {
  if (!reviewedTranslationsCache) {
    const out: Record<string, Record<string, string>> = {};
    for (const row of siteTranslations()) {
      if (!row.reviewed) continue;
      const bucket = (out[row.entityId] ??= {});
      bucket[row.lang] = row.text;
    }
    reviewedTranslationsCache = out;
  }
  return reviewedTranslationsCache;
}

export function siteSimpleSummaries(): Record<string, string> {
  if (!simpleSummariesCache) {
    const rows = readCachedTable<SiteSimpleSummaryRawRow>("siteSimpleSummaries");
    const out: Record<string, string> = {};
    for (const row of rows) {
      out[row.entityId] = row.text;
    }
    simpleSummariesCache = out;
  }
  return simpleSummariesCache;
}

export function siteTrialSites(): Record<string, unknown> {
  if (!trialSitesCache) {
    const rows = readCachedTable<TrialSiteRawRow>("trialSites");
    const out: Record<string, unknown> = {};
    for (const row of rows) {
      out[row.trialId] = JSON.parse(row.payloadJson);
    }
    trialSitesCache = out;
  }
  return trialSitesCache;
}

export function siteTargetEnrichments(): Record<string, unknown> {
  if (!targetEnrichmentsCache) {
    const rows = readCachedTable<TargetEnrichmentRawRow>("targetEnrichments");
    const out: Record<string, unknown> = {};
    for (const row of rows) {
      out[row.targetId] = JSON.parse(row.payloadJson);
    }
    targetEnrichmentsCache = out;
  }
  return targetEnrichmentsCache;
}

function readOptionalCachedTable<T>(table: SiteTableName): T[] {
  const root = convexRoot();
  if (!existsSync(join(root, "convex-site.lock.json"))) return [];
  const lock = readSiteLock(root);
  if (!lock.tables[table]) return [];
  return readCachedTable<T>(table);
}

let backfillSidecarsCache: Record<string, unknown> | undefined;
let backfillProvenanceCache: BackfillProvenanceRawRow[] | undefined;

export function siteBackfillSidecars(): Record<string, unknown> {
  if (!backfillSidecarsCache) {
    const rows = readOptionalCachedTable<BackfillSidecarRawRow>("backfillSidecars");
    const out: Record<string, unknown> = {};
    for (const row of rows) {
      out[row.pmid] = JSON.parse(row.payloadJson);
    }
    backfillSidecarsCache = out;
  }
  return backfillSidecarsCache;
}

export function siteBackfillSidecar(pmid: string): unknown | undefined {
  const map = siteBackfillSidecars();
  return Object.hasOwn(map, pmid) ? map[pmid] : undefined;
}

export function siteBackfillProvenance(): BackfillProvenanceRawRow[] {
  if (!backfillProvenanceCache) {
    backfillProvenanceCache = readOptionalCachedTable<BackfillProvenanceRawRow>("backfillProvenance");
  }
  return backfillProvenanceCache;
}
