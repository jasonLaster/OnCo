/**
 * Idempotent Bun CLI to sync curated non-entity reference datasets from `src/data/`
 * into the `siteContent` table on Convex via `/mirror` (`siteHashes`, `siteUpsertBatch`, `sitePrune`).
 *
 * Strictly scoped to 7 disjoint categories:
 *   country | uk-pathway | cancer-geography | guideline | clinical-guide | matrix | catalog
 *
 * Usage:
 *   bun run packages/convex-mirror/src/site-sync-content.ts --dry-run [--category CAT]
 *   bun run packages/convex-mirror/src/site-sync-content.ts --status [--config FILE] [--category CAT]
 *   bun run packages/convex-mirror/src/site-sync-content.ts [--config FILE] [--allow-remote] [--category CAT] [--workers 4]
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import {
  byteBatches,
  createRpcClient,
  loadConfig,
  mapPool,
  REPO_ROOT,
  sha256Hex,
  type RpcClient,
} from "./client";

export const CONTENT_CATEGORIES = [
  "country",
  "uk-pathway",
  "cancer-geography",
  "guideline",
  "clinical-guide",
  "matrix",
  "catalog",
] as const;

export type ContentCategory = (typeof CONTENT_CATEGORIES)[number];

const CATEGORY_SET = new Set<string>(CONTENT_CATEGORIES);

export const SOFT_MAX_PAYLOAD_BYTES = 700_000;
export const HARD_MAX_PAYLOAD_BYTES = 750_000;
export const CONVEX_MAX_OBJECT_KEYS = 1024;
export const CONVEX_MAX_ARRAY_ITEMS = 8192;
export const CONVEX_MAX_DEPTH = 16;
export const DEFAULT_BATCH_MAX_ITEMS = 50;
export const DEFAULT_BATCH_MAX_BYTES = 600_000;
export const DEFAULT_PRUNE_BATCH = 500;
export const DEFAULT_WORKERS = 4;

/** Convex returned object keys must be non-empty printable ASCII (0x20..0x7E) and not start with '$'. */
export function isConvexSafeKey(key: string): boolean {
  return key.length > 0 && !key.startsWith("$") && /^[\x20-\x7e]+$/.test(key);
}

export type SiteContentRow = {
  slug: string;
  category: ContentCategory;
  itemCount: number;
  sha256: string;
  payloadJson: string;
};

export type SkippedNote = {
  category: ContentCategory;
  source: string;
  reason: string;
};

export type ShardedNote = {
  category: ContentCategory;
  baseSlug: string;
  parts: string[];
  originalBytes: number;
};

export type CollectResult = {
  rows: SiteContentRow[];
  skipped: SkippedNote[];
  sharded: ShardedNote[];
};

export type CategorySyncSummary = {
  category: ContentCategory;
  localRows: number;
  remoteRowsBefore: number;
  remoteRowsAfter: number;
  totalBytes: number;
  maxRowBytes: number;
  inserted: number;
  updated: number;
  unchanged: number;
  pruned: number;
};

export type SyncSummary = {
  categories: CategorySyncSummary[];
  totalRows: number;
  totalBytes: number;
  maxRowBytes: number;
  inserted: number;
  updated: number;
  unchanged: number;
  pruned: number;
  sharded: ShardedNote[];
  skipped: SkippedNote[];
};

const COUNTRY_FILE_RE = /^country-([a-z]{2})\.ts$/;

export const GUIDELINE_MODULES: ReadonlyArray<{ slug: string; path: string }> = [
  { slug: "guideline/guideline-map", path: "src/data/guideline-map.ts" },
  { slug: "guideline/guideline-versions", path: "src/data/guideline-versions.ts" },
  { slug: "guideline/regional-approvals", path: "src/data/regional-approvals.ts" },
  { slug: "guideline/coverage-uk", path: "src/data/coverage-uk.ts" },
  { slug: "guideline/coverage-us", path: "src/data/coverage-us.ts" },
  { slug: "guideline/coverage-rankings", path: "src/data/coverage-rankings.ts" },
  { slug: "guideline/regimens", path: "src/data/regimens.ts" },
  { slug: "guideline/interactions", path: "src/data/interactions.ts" },
  { slug: "guideline/exclusivity", path: "src/data/exclusivity.ts" },
  { slug: "guideline/calendar", path: "src/data/calendar.ts" },
  { slug: "guideline/catalysts", path: "src/data/catalysts.ts" },
];

export const CLINICAL_GUIDE_MODULES: ReadonlyArray<{ slug: string; path: string }> = [
  { slug: "clinical-guide/red-flags", path: "src/data/red-flags.ts" },
  { slug: "clinical-guide/recovery-matrix", path: "src/data/recovery-matrix.ts" },
  { slug: "clinical-guide/first-60-days-checklists", path: "src/data/first-60-days-checklists.ts" },
  { slug: "clinical-guide/side-effect-guidance", path: "src/data/side-effect-guidance.ts" },
  { slug: "clinical-guide/symptom-paths", path: "src/data/symptom-paths.ts" },
  { slug: "clinical-guide/staging", path: "src/data/staging.ts" },
  { slug: "clinical-guide/survivorship", path: "src/data/survivorship.ts" },
  { slug: "clinical-guide/surveillance", path: "src/data/surveillance.ts" },
  { slug: "clinical-guide/irae", path: "src/data/irae.ts" },
  { slug: "clinical-guide/hair-loss", path: "src/data/hair-loss.ts" },
  { slug: "clinical-guide/hair-questions", path: "src/data/hair-questions.ts" },
  { slug: "clinical-guide/assistance-schemes", path: "src/data/assistance-schemes.ts" },
  { slug: "clinical-guide/referral-routes", path: "src/data/referral-routes.ts" },
  { slug: "clinical-guide/journeys", path: "src/data/journeys.ts" },
  { slug: "clinical-guide/paths", path: "src/data/paths.ts" },
  { slug: "clinical-guide/report-fields", path: "src/data/report-fields.ts" },
  { slug: "clinical-guide/questions", path: "src/data/questions.ts" },
];

export const MATRIX_MODULES: ReadonlyArray<{ slug: string; path: string }> = [
  // precision-matrix/index.ts aggregates all 6 files (types, dosing, molecular, radiation, surgery, index).
  { slug: "matrix/precision-matrix", path: "src/data/precision-matrix/index.ts" },
  { slug: "matrix/cancer-compare-biliary", path: "src/data/cancer-compare/biliary.ts" },
  { slug: "matrix/checkpoint-map", path: "src/data/checkpoint-map.ts" },
  { slug: "matrix/tumour-tests", path: "src/data/tumour-tests.ts" },
  { slug: "matrix/km-curves", path: "src/data/km-curves.ts" },
  { slug: "matrix/setting-shares", path: "src/data/setting-shares.ts" },
  { slug: "matrix/test-coverage", path: "src/data/test-coverage.ts" },
  { slug: "matrix/survival-map", path: "src/data/survival-map.ts" },
  { slug: "matrix/globocan-map", path: "src/data/globocan-map.ts" },
  { slug: "matrix/confidence", path: "src/data/confidence.ts" },
  { slug: "matrix/hotspots", path: "src/data/hotspots.ts" },
  { slug: "matrix/spread", path: "src/data/spread.ts" },
  { slug: "matrix/resistance", path: "src/data/resistance.ts" },
];

export const CATALOG_MODULES: ReadonlyArray<{ slug: string; path: string }> = [
  { slug: "catalog/open-source", path: "src/data/open-source.ts" },
  { slug: "catalog/software", path: "src/data/software.ts" },
  { slug: "catalog/openmedical", path: "src/data/openmedical.ts" },
  { slug: "catalog/data-sources", path: "src/data/data-sources.ts" },
  { slug: "catalog/model-registry", path: "src/data/model-registry.ts" },
  { slug: "catalog/combination-ideas", path: "src/data/combination-ideas.ts" },
  { slug: "catalog/hub-ideas", path: "src/data/hub-ideas.ts" },
  { slug: "catalog/open-questions", path: "src/data/open-questions.ts" },
  { slug: "catalog/preclinical-models", path: "src/data/preclinical-models.ts" },
  { slug: "catalog/assays", path: "src/data/assays.ts" },
  { slug: "catalog/biomarkers", path: "src/data/biomarkers.ts" },
  { slug: "catalog/virotherapy", path: "src/data/virotherapy.ts" },
  { slug: "catalog/isotopes", path: "src/data/isotopes.ts" },
  { slug: "catalog/manufacturing", path: "src/data/manufacturing.ts" },
  { slug: "catalog/manufacturing-wave", path: "src/data/manufacturing-wave.ts" },
  { slug: "catalog/deals", path: "src/data/deals.ts" },
  { slug: "catalog/company-financials", path: "src/data/company-financials.ts" },
  { slug: "catalog/funding", path: "src/data/funding.ts" },
  { slug: "catalog/cost-levers", path: "src/data/cost-levers.ts" },
  { slug: "catalog/pulse", path: "src/data/pulse.ts" },
  { slug: "catalog/digests", path: "src/data/digests.ts" },
  { slug: "catalog/incidents", path: "src/data/incidents.ts" },
  { slug: "catalog/body-regions", path: "src/data/body-regions.ts" },
  { slug: "catalog/free-wave", path: "src/data/free-wave.ts" },
  { slug: "catalog/law-wave", path: "src/data/law-wave.ts" },
  { slug: "catalog/complementary", path: "src/data/complementary.ts" },
  { slug: "catalog/payloads", path: "src/data/payloads.ts" },
  { slug: "catalog/idea-picks", path: "src/data/idea-picks.ts" },
];

/**
 * Recursively convert a JS value into a pure JSON-serializable structure.
 * - Drops functions, symbols, and undefined object properties.
 * - Converts Set -> sorted Array (for primitives) and Map -> sorted plain Object.
 * - Drops non-empty objects whose properties were ALL functions/symbols (e.g., function registries).
 */
export function sanitizeForJson(value: unknown, stack = new Set<object>()): unknown {
  if (value === null) return null;
  if (value === undefined) return undefined;
  const t = typeof value;
  if (t === "function" || t === "symbol") return undefined;
  if (t === "string" || t === "boolean") return value;
  if (t === "number") return Number.isFinite(value) ? value : null;
  if (t === "bigint") return value.toString();

  if (typeof value !== "object") return undefined;
  if (stack.has(value)) {
    throw new Error("Circular reference detected during JSON sanitization");
  }

  if (value instanceof Date) return value.toISOString();
  if (value instanceof RegExp) return value.toString();

  if (value instanceof Set) {
    stack.add(value);
    try {
      const arr: unknown[] = [];
      for (const item of value) {
        const clean = sanitizeForJson(item, stack);
        if (clean !== undefined) arr.push(clean);
      }
      if (arr.every(x => typeof x === "string")) {
        (arr as string[]).sort();
      } else if (arr.every(x => typeof x === "number")) {
        (arr as number[]).sort((a, b) => a - b);
      }
      return arr;
    } finally {
      stack.delete(value);
    }
  }

  if (value instanceof Map) {
    stack.add(value);
    try {
      const entries: Array<[string, unknown]> = [];
      for (const [k, v] of value.entries()) {
        const clean = sanitizeForJson(v, stack);
        if (clean !== undefined) entries.push([String(k), clean]);
      }
      entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
      if (entries.length > CONVEX_MAX_OBJECT_KEYS || entries.some(([k]) => !isConvexSafeKey(k))) {
        return { _entries: entries };
      }
      return Object.fromEntries(entries);
    } finally {
      stack.delete(value);
    }
  }

  if (Array.isArray(value)) {
    stack.add(value);
    try {
      const out: unknown[] = [];
      for (const item of value) {
        const clean = sanitizeForJson(item, stack);
        if (clean !== undefined) out.push(clean);
      }
      return out;
    } finally {
      stack.delete(value);
    }
  }

  stack.add(value);
  try {
    const rawEntries = Object.entries(value as Record<string, unknown>);
    if (rawEntries.length === 0) return {};
    const keptEntries: Array<[string, unknown]> = [];
    for (const [k, v] of rawEntries) {
      const clean = sanitizeForJson(v, stack);
      if (clean !== undefined) {
        keptEntries.push([k, clean]);
      }
    }
    // If every property on a non-empty object was a function/symbol/undefined, skip the hollow shell.
    if (keptEntries.length === 0) return undefined;
    // Convex query return values reject non-ASCII / $-prefixed / empty keys or >1024 fields on one object.
    // Encode such dictionaries losslessly as `{ _entries: [[key, value], ...] }` so Unicode keys stay intact.
    if (keptEntries.length > CONVEX_MAX_OBJECT_KEYS || keptEntries.some(([k]) => !isConvexSafeKey(k))) {
      return { _entries: keptEntries };
    }
    return Object.fromEntries(keptEntries);
  } finally {
    stack.delete(value);
  }
}

/**
 * Extract all JSON-serializable named exports from an imported ES module,
 * with top-level keys sorted alphabetically for deterministic hashing.
 */
export function extractModuleExports(
  mod: Record<string, unknown>,
  opts: { excludeKeys?: ReadonlySet<string> } = {},
): { data: Record<string, unknown>; skippedExports: string[] } {
  const data: Record<string, unknown> = {};
  const skippedExports: string[] = [];
  const keys = Object.keys(mod).sort();
  for (const key of keys) {
    if (key === "__esModule" || key === "default") continue;
    if (opts.excludeKeys?.has(key)) continue;
    const clean = sanitizeForJson(mod[key]);
    if (clean === undefined) {
      skippedExports.push(key);
      continue;
    }
    data[key] = clean;
  }
  return { data, skippedExports };
}

/** Compute a meaningful non-negative itemCount for a sanitized payload. */
export function computeItemCount(payload: unknown): number {
  if (Array.isArray(payload)) return payload.length;
  if (!payload || typeof payload !== "object") return 1;
  const obj = payload as Record<string, unknown>;

  // CountryDive shape: { iso2, sections: [{ cards: [...] }] }
  if (typeof obj.iso2 === "string" && Array.isArray(obj.sections)) {
    const cards = (obj.sections as Array<Record<string, unknown>>).reduce(
      (sum, sec) => sum + (Array.isArray(sec?.cards) ? sec.cards.length : 0),
      0,
    );
    return cards || obj.sections.length;
  }

  // UkPathway shape: { cancerId, timeline, funding, tests, centres, ... }
  if (typeof obj.cancerId === "string" && Array.isArray(obj.timeline) && Array.isArray(obj.funding)) {
    const listKeys = ["timeline", "presentations", "centres", "funding", "tests", "trials", "figures", "support", "nations"];
    return listKeys.reduce((sum, k) => sum + (Array.isArray(obj[k]) ? (obj[k] as unknown[]).length : 0), 0);
  }

  // CancerGeography shape: { cancerId, regions, programmes, figures, prevention, spotlights }
  if (typeof obj.cancerId === "string" && Array.isArray(obj.regions) && Array.isArray(obj.spotlights)) {
    const listKeys = ["regions", "programmes", "figures", "prevention", "spotlights"];
    return listKeys.reduce((sum, k) => sum + (Array.isArray(obj[k]) ? (obj[k] as unknown[]).length : 0), 0);
  }

  // Sharded payload wrapper
  if (obj._shard && Array.isArray(obj.items)) {
    return obj.items.length;
  }

  const keys = Object.keys(obj);
  if (keys.length === 0) return 0;

  // Single-export wrapper: inspect the wrapped value directly.
  if (keys.length === 1) {
    const inner = obj[keys[0]!];
    if (Array.isArray(inner)) return inner.length;
    if (inner && typeof inner === "object") return Object.keys(inner as Record<string, unknown>).length;
    return 1;
  }

  // Multi-export module or record map: if values are predominantly arrays/collections (module exports),
  // take the largest collection size (or sum of array lengths if multiple arrays exist), else key count.
  const vals = Object.values(obj);
  const arrayLengths = vals.filter(Array.isArray).map(a => a.length);
  if (arrayLengths.length > 0 && keys.length <= 25) {
    const dictSizes = vals
      .filter(v => v && typeof v === "object" && !Array.isArray(v))
      .map(v => Object.keys(v as Record<string, unknown>).length);
    const maxDict = dictSizes.length ? Math.max(...dictSizes) : 0;
    const sumArrays = arrayLengths.reduce((a, b) => a + b, 0);
    return Math.max(sumArrays, maxDict);
  }
  return keys.length;
}

export function computeRowHash(category: ContentCategory, itemCount: number, payloadJson: string): string {
  return sha256Hex(`${category}\n${itemCount}\n${payloadJson}`);
}

export function makeRow(slug: string, category: ContentCategory, payload: unknown, itemCount?: number): SiteContentRow {
  const payloadJson = JSON.stringify(payload);
  const count = itemCount ?? computeItemCount(payload);
  return {
    slug,
    category,
    itemCount: count,
    sha256: computeRowHash(category, count, payloadJson),
    payloadJson,
  };
}

function byteLen(s: string): number {
  return Buffer.byteLength(s, "utf8");
}

function splitArrayIntoByteChunks(items: unknown[], maxBytes: number): unknown[][] {
  const chunks: unknown[][] = [];
  let current: unknown[] = [];
  let currentBytes = 2; // "[]"
  for (const item of items) {
    const itemBytes = byteLen(JSON.stringify(item)) + 1;
    if (current.length > 0 && currentBytes + itemBytes > maxBytes) {
      chunks.push(current);
      current = [];
      currentBytes = 2;
    }
    current.push(item);
    currentBytes += itemBytes;
  }
  if (current.length > 0) chunks.push(current);
  return chunks;
}

function splitObjectEntriesIntoByteChunks(
  entries: Array<[string, unknown]>,
  maxBytes: number,
): Array<Array<[string, unknown]>> {
  const chunks: Array<Array<[string, unknown]>> = [];
  let current: Array<[string, unknown]> = [];
  let currentBytes = 2; // "{}"
  for (const entry of entries) {
    const entryBytes = byteLen(JSON.stringify(entry[0])) + byteLen(JSON.stringify(entry[1])) + 2;
    if (current.length > 0 && currentBytes + entryBytes > maxBytes) {
      chunks.push(current);
      current = [];
      currentBytes = 2;
    }
    current.push(entry);
    currentBytes += entryBytes;
  }
  if (current.length > 0) chunks.push(current);
  return chunks;
}

/**
 * If a row's `payloadJson` exceeds `softMaxBytes` (default 700 KB), split it cleanly
 * into `<slug>/part-1`, `<slug>/part-2`, ... so every emitted row stays strictly < `hardMaxBytes` (750 KB).
 */
export function buildRowsWithSharding(
  slug: string,
  category: ContentCategory,
  payload: unknown,
  opts: { softMaxBytes?: number; hardMaxBytes?: number; itemCount?: number } = {},
): { rows: SiteContentRow[]; sharded?: ShardedNote } {
  const softMax = opts.softMaxBytes ?? SOFT_MAX_PAYLOAD_BYTES;
  const hardMax = opts.hardMaxBytes ?? HARD_MAX_PAYLOAD_BYTES;

  const single = makeRow(slug, category, payload, opts.itemCount);
  const originalBytes = byteLen(single.payloadJson);
  if (originalBytes <= softMax) {
    return { rows: [single] };
  }

  // Reserve headroom for `_shard` envelope metadata.
  const chunkBudget = Math.max(1024, softMax - 512);
  let partPayloads: Array<{ payload: unknown; itemCount: number }> = [];

  if (Array.isArray(payload)) {
    const chunks = splitArrayIntoByteChunks(payload, chunkBudget);
    const totalParts = chunks.length;
    partPayloads = chunks.map((items, idx) => ({
      payload: {
        _shard: { baseSlug: slug, part: idx + 1, totalParts },
        items,
      },
      itemCount: items.length,
    }));
  } else if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    const entries = Object.entries(obj);

    // Check if a single large array or dictionary field dominates this object (e.g., module export wrapper).
    let largestKey = "";
    let largestBytes = 0;
    for (const [k, v] of entries) {
      const b = byteLen(JSON.stringify(v));
      if (b > largestBytes) {
        largestBytes = b;
        largestKey = k;
      }
    }

    const largestVal = obj[largestKey];
    const siblingEntries = entries.filter(([k]) => k !== largestKey);
    const siblingsBytes = byteLen(JSON.stringify(Object.fromEntries(siblingEntries)));

    if (Array.isArray(largestVal) && largestBytes > chunkBudget) {
      const firstBudget = Math.max(1024, chunkBudget - siblingsBytes);
      const chunks = splitArrayIntoByteChunks(largestVal, Math.min(chunkBudget, firstBudget));
      const totalParts = chunks.length;
      partPayloads = chunks.map((chunk, idx) => ({
        payload: {
          _shard: { baseSlug: slug, part: idx + 1, totalParts, splitField: largestKey },
          ...(idx === 0 ? Object.fromEntries(siblingEntries) : {}),
          [largestKey]: chunk,
        },
        itemCount: chunk.length,
      }));
    } else if (
      largestVal &&
      typeof largestVal === "object" &&
      !Array.isArray(largestVal) &&
      largestBytes > chunkBudget &&
      entries.length <= 20
    ) {
      const innerEntries = Object.entries(largestVal as Record<string, unknown>);
      const firstBudget = Math.max(1024, chunkBudget - siblingsBytes);
      const chunks = splitObjectEntriesIntoByteChunks(innerEntries, Math.min(chunkBudget, firstBudget));
      const totalParts = chunks.length;
      partPayloads = chunks.map((chunk, idx) => ({
        payload: {
          _shard: { baseSlug: slug, part: idx + 1, totalParts, splitField: largestKey },
          ...(idx === 0 ? Object.fromEntries(siblingEntries) : {}),
          [largestKey]: Object.fromEntries(chunk),
        },
        itemCount: chunk.length,
      }));
    } else {
      const chunks = splitObjectEntriesIntoByteChunks(entries, chunkBudget);
      const totalParts = chunks.length;
      partPayloads = chunks.map((chunk, idx) => ({
        payload: {
          _shard: { baseSlug: slug, part: idx + 1, totalParts },
          ...Object.fromEntries(chunk),
        },
        itemCount: chunk.length,
      }));
    }
  } else {
    throw new Error(`Primitive payload for ${slug} exceeds ${softMax} bytes (${originalBytes} bytes) and cannot be sharded`);
  }

  const rows: SiteContentRow[] = [];
  const parts: string[] = [];
  for (let i = 0; i < partPayloads.length; i++) {
    const partSlug = `${slug}/part-${i + 1}`;
    const row = makeRow(partSlug, category, partPayloads[i]!.payload, partPayloads[i]!.itemCount);
    const bytes = byteLen(row.payloadJson);
    if (bytes >= hardMax) {
      throw new Error(`Sharded row ${partSlug} still exceeds hard limit (${bytes} >= ${hardMax} bytes)`);
    }
    rows.push(row);
    parts.push(partSlug);
  }

  return {
    rows,
    sharded: { category, baseSlug: slug, parts, originalBytes },
  };
}

export function parseCategories(raw: string[] | undefined): ContentCategory[] {
  if (!raw || raw.length === 0) return [...CONTENT_CATEGORIES];
  const out: ContentCategory[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    for (const part of item.split(",").map(s => s.trim()).filter(Boolean)) {
      if (!CATEGORY_SET.has(part)) {
        throw new Error(
          `Unknown or out-of-scope category "${part}". Allowed: ${CONTENT_CATEGORIES.join(", ")}`,
        );
      }
      if (!seen.has(part)) {
        seen.add(part);
        out.push(part as ContentCategory);
      }
    }
  }
  if (out.length === 0) return [...CONTENT_CATEGORIES];
  return out;
}

async function importRepoModule(repoRoot: string, relPath: string): Promise<Record<string, unknown>> {
  const fullPath = resolve(repoRoot, relPath);
  if (!existsSync(fullPath)) {
    throw new Error(`Missing dataset module: ${relPath} (${fullPath})`);
  }
  return (await import(fullPath)) as Record<string, unknown>;
}

function pushResult(
  target: CollectResult,
  built: { rows: SiteContentRow[]; sharded?: ShardedNote },
): void {
  target.rows.push(...built.rows);
  if (built.sharded) target.sharded.push(built.sharded);
}

async function collectCountryCategory(repoRoot: string, out: CollectResult, opts: { softMaxBytes?: number }): Promise<void> {
  const dataDir = resolve(repoRoot, "src/data");
  const countryFiles = readdirSync(dataDir)
    .filter(f => COUNTRY_FILE_RE.test(f))
    .sort();

  for (const file of countryFiles) {
    const match = COUNTRY_FILE_RE.exec(file);
    if (!match) continue;
    const iso2 = match[1]!;
    const mod = await importRepoModule(repoRoot, `src/data/${file}`);
    const { data, skippedExports } = extractModuleExports(mod);
    if (skippedExports.length > 0) {
      out.skipped.push({
        category: "country",
        source: `src/data/${file}`,
        reason: `Skipped non-JSON exports: ${skippedExports.join(", ")}`,
      });
    }
    const keys = Object.keys(data);
    if (keys.length === 0) {
      out.skipped.push({ category: "country", source: `src/data/${file}`, reason: "No JSON-serializable exports" });
      continue;
    }
    // Single `<ISO2>_DIVE` export unwraps directly to the CountryDive object; multi-export Wave-1 pages preserve all exports.
    const payload = keys.length === 1 && keys[0]!.endsWith("_DIVE") ? data[keys[0]!] : data;
    pushResult(out, buildRowsWithSharding(`country/${iso2}`, "country", payload, opts));
  }

  // country-extras.ts -> country/_extras
  const extrasMod = await importRepoModule(repoRoot, "src/data/country-extras.ts");
  const extrasPayload = sanitizeForJson(extrasMod.countryExtras);
  if (extrasPayload !== undefined) {
    pushResult(out, buildRowsWithSharding("country/_extras", "country", extrasPayload, opts));
  }

  // country-codes.ts -> country/_codes
  const codesMod = await importRepoModule(repoRoot, "src/data/country-codes.ts");
  const { data: codesData } = extractModuleExports(codesMod);
  pushResult(out, buildRowsWithSharding("country/_codes", "country", codesData, opts));

  // china.ts CHINA_FACTS -> country/_china-facts (entity arrays in china.ts belong to explorerEntities)
  const chinaMod = await importRepoModule(repoRoot, "src/data/china.ts");
  const chinaFacts = sanitizeForJson(chinaMod.CHINA_FACTS);
  if (chinaFacts === undefined) {
    throw new Error("Expected CHINA_FACTS export in src/data/china.ts");
  }
  pushResult(out, buildRowsWithSharding("country/_china-facts", "country", chinaFacts, opts));
}

async function collectUkPathwayCategory(repoRoot: string, out: CollectResult, opts: { softMaxBytes?: number }): Promise<void> {
  const mod = await importRepoModule(repoRoot, "src/lib/uk-pathway.ts");
  const pathways = mod.UK_PATHWAYS as Array<Record<string, unknown>> | undefined;
  if (!Array.isArray(pathways) || pathways.length === 0) {
    throw new Error("Expected non-empty UK_PATHWAYS in src/lib/uk-pathway.ts");
  }
  const sorted = [...pathways].sort((a, b) => String(a.cancerId).localeCompare(String(b.cancerId)));
  for (const pathway of sorted) {
    const cancerId = String(pathway.cancerId ?? "").trim();
    if (!cancerId) throw new Error("UK_PATHWAYS entry missing cancerId");
    const clean = sanitizeForJson(pathway);
    pushResult(out, buildRowsWithSharding(`uk-pathway/${cancerId}`, "uk-pathway", clean, opts));
  }
}

async function collectCancerGeographyCategory(
  repoRoot: string,
  out: CollectResult,
  opts: { softMaxBytes?: number },
): Promise<void> {
  const mod = await importRepoModule(repoRoot, "src/lib/cancer-geography.ts");
  const geographies = mod.CANCER_GEOGRAPHIES as Array<Record<string, unknown>> | undefined;
  if (!Array.isArray(geographies) || geographies.length === 0) {
    throw new Error("Expected non-empty CANCER_GEOGRAPHIES in src/lib/cancer-geography.ts");
  }
  const sorted = [...geographies].sort((a, b) => String(a.cancerId).localeCompare(String(b.cancerId)));
  for (const geo of sorted) {
    const cancerId = String(geo.cancerId ?? "").trim();
    if (!cancerId) throw new Error("CANCER_GEOGRAPHIES entry missing cancerId");
    const clean = sanitizeForJson(geo);
    pushResult(out, buildRowsWithSharding(`cancer-geography/${cancerId}`, "cancer-geography", clean, opts));
  }

  // Per-sex GLOBOCAN site rate tables paired with CANCER_GEOGRAPHIES (gallbladder & NHL).
  const siteRates = sanitizeForJson(mod.SITE_RATES);
  if (siteRates !== undefined) {
    pushResult(out, buildRowsWithSharding("cancer-geography/_site-rates", "cancer-geography", siteRates, opts));
  }

  // Document dipg-geography.ts transparently: its default export is an entity Spike (in explorerEntities)
  // and dipgUkPathway is an intentionally unregistered UkPathway (not a CancerGeography).
  const dipgPath = resolve(repoRoot, "src/data/spikes/dipg-geography.ts");
  if (existsSync(dipgPath)) {
    out.skipped.push({
      category: "cancer-geography",
      source: "src/data/spikes/dipg-geography.ts",
      reason: "Entity spike (already in explorerEntities) + unregistered dipgUkPathway (not a CancerGeography)",
    });
  }
}

async function collectModuleList(
  repoRoot: string,
  category: ContentCategory,
  modules: ReadonlyArray<{ slug: string; path: string }>,
  out: CollectResult,
  opts: { softMaxBytes?: number },
): Promise<void> {
  for (const spec of modules) {
    const mod = await importRepoModule(repoRoot, spec.path);
    const { data, skippedExports } = extractModuleExports(mod);
    if (skippedExports.length > 0) {
      out.skipped.push({
        category,
        source: spec.path,
        reason: `Skipped non-JSON exports: ${skippedExports.join(", ")}`,
      });
    }
    if (Object.keys(data).length === 0) {
      out.skipped.push({ category, source: spec.path, reason: "No JSON-serializable exports" });
      continue;
    }
    pushResult(out, buildRowsWithSharding(spec.slug, category, data, opts));
  }
}

async function collectCatalogCategory(repoRoot: string, out: CollectResult, opts: { softMaxBytes?: number }): Promise<void> {
  await collectModuleList(repoRoot, "catalog", CATALOG_MODULES, out, opts);

  // Declarative schematic alias & metadata tables from schematics.ts
  const schematicsMod = await importRepoModule(repoRoot, "src/data/schematics.ts");
  const animatedIds =
    schematicsMod.ALL_ANIMATED && typeof schematicsMod.ALL_ANIMATED === "object"
      ? Object.keys(schematicsMod.ALL_ANIMATED as Record<string, unknown>).sort()
      : [];
  const schematicPayload = sanitizeForJson({
    ANIMATED_IDS: animatedIds,
    SCHEMATIC_ALIAS: schematicsMod.SCHEMATIC_ALIAS,
    SPECIFIC_IDS: schematicsMod.SPECIFIC_IDS,
  });
  if (schematicPayload !== undefined) {
    pushResult(out, buildRowsWithSharding("catalog/schematic-aliases", "catalog", schematicPayload, opts));
  }
  out.skipped.push({
    category: "catalog",
    source: "src/data/schematics.ts",
    reason: "Skipped mesh builder functions & ALL_ANIMATED function map (kept SCHEMATIC_ALIAS, SPECIFIC_IDS, ANIMATED_IDS)",
  });

  // Declarative organ schematic metadata from organ-schematics.ts (build() mesh builders stripped)
  const organMod = await importRepoModule(repoRoot, "src/data/organ-schematics.ts");
  const organClean = sanitizeForJson(organMod.ORGAN_SCHEMATICS);
  if (organClean !== undefined) {
    pushResult(out, buildRowsWithSharding("catalog/organ-schematics", "catalog", { ORGAN_SCHEMATICS: organClean }, opts));
  }
  out.skipped.push({
    category: "catalog",
    source: "src/data/organ-schematics.ts",
    reason: "Stripped per-organ build() mesh functions and helper functions (kept declarative ORGAN_SCHEMATICS metadata)",
  });

  // Declarative mechanics atlas metadata from mechanics-atlas.ts
  const mechanicsMod = await importRepoModule(repoRoot, "src/data/mechanics-atlas.ts");
  const { data: mechanicsData } = extractModuleExports(mechanicsMod);
  if (Object.keys(mechanicsData).length > 0) {
    pushResult(out, buildRowsWithSharding("catalog/mechanics", "catalog", mechanicsData, opts));
  }

  // Note schematics-functional-model.ts if present (pure function map, no JSON data)
  if (existsSync(resolve(repoRoot, "src/data/schematics-functional-model.ts"))) {
    out.skipped.push({
      category: "catalog",
      source: "src/data/schematics-functional-model.ts",
      reason: "Contains only mesh builder functions (FUNCTIONAL_MODEL_SCHEMATICS); no JSON-serializable metadata",
    });
  }

  // person-trial-links.generated.json
  const ptlPath = resolve(repoRoot, "src/data/person-trial-links.generated.json");
  if (!existsSync(ptlPath)) {
    throw new Error(`Missing src/data/person-trial-links.generated.json at ${ptlPath}`);
  }
  const ptl = JSON.parse(readFileSync(ptlPath, "utf8")) as Record<string, unknown>;
  const ptlCount =
    ptl.links && typeof ptl.links === "object"
      ? Object.keys(ptl.links as Record<string, unknown>).length
      : computeItemCount(ptl);
  pushResult(out, buildRowsWithSharding("catalog/person-trial-links", "catalog", ptl, { ...opts, itemCount: ptlCount }));
}

export async function collectSiteContent(
  opts: {
    repoRoot?: string;
    categories?: ReadonlyArray<ContentCategory>;
    softMaxBytes?: number;
  } = {},
): Promise<CollectResult> {
  const repoRoot = opts.repoRoot ?? REPO_ROOT;
  const categories = opts.categories ?? CONTENT_CATEGORIES;
  const out: CollectResult = { rows: [], skipped: [], sharded: [] };

  for (const cat of categories) {
    if (!CATEGORY_SET.has(cat)) {
      throw new Error(`Out-of-scope category refused: ${cat}`);
    }
    switch (cat) {
      case "country":
        await collectCountryCategory(repoRoot, out, opts);
        break;
      case "uk-pathway":
        await collectUkPathwayCategory(repoRoot, out, opts);
        break;
      case "cancer-geography":
        await collectCancerGeographyCategory(repoRoot, out, opts);
        break;
      case "guideline":
        await collectModuleList(repoRoot, "guideline", GUIDELINE_MODULES, out, opts);
        break;
      case "clinical-guide":
        await collectModuleList(repoRoot, "clinical-guide", CLINICAL_GUIDE_MODULES, out, opts);
        break;
      case "matrix":
        await collectModuleList(repoRoot, "matrix", MATRIX_MODULES, out, opts);
        break;
      case "catalog":
        await collectCatalogCategory(repoRoot, out, opts);
        break;
    }
  }

  validateCollectedRows(out.rows);
  return out;
}

export function assertConvexSafeValue(value: unknown, slug: string, path = "$", depth = 1): void {
  if (depth > CONVEX_MAX_DEPTH) {
    throw new Error(`Row "${slug}" exceeds Convex max nesting depth (${depth} > ${CONVEX_MAX_DEPTH}) at ${path}`);
  }
  if (value === null || typeof value !== "object") return;
  if (Array.isArray(value)) {
    if (value.length > CONVEX_MAX_ARRAY_ITEMS) {
      throw new Error(`Row "${slug}" array at ${path} exceeds Convex limit (${value.length} > ${CONVEX_MAX_ARRAY_ITEMS})`);
    }
    for (let i = 0; i < value.length; i++) {
      assertConvexSafeValue(value[i], slug, `${path}[${i}]`, depth + 1);
    }
    return;
  }
  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length > CONVEX_MAX_OBJECT_KEYS) {
    throw new Error(`Row "${slug}" object at ${path} exceeds Convex key limit (${entries.length} > ${CONVEX_MAX_OBJECT_KEYS})`);
  }
  for (const [k, v] of entries) {
    if (!isConvexSafeKey(k)) {
      throw new Error(`Row "${slug}" has Convex-unsafe object key ${JSON.stringify(k)} at ${path}`);
    }
    assertConvexSafeValue(v, slug, `${path}.${k}`, depth + 1);
  }
}

export function validateCollectedRows(rows: ReadonlyArray<SiteContentRow>): void {
  const seen = new Set<string>();
  for (const row of rows) {
    if (!CATEGORY_SET.has(row.category)) {
      throw new Error(`Invalid or out-of-scope category "${row.category}" on slug "${row.slug}"`);
    }
    if (!row.slug) {
      throw new Error("Empty slug detected");
    }
    if (seen.has(row.slug)) {
      throw new Error(`Duplicate slug detected: ${row.slug}`);
    }
    seen.add(row.slug);
    const bytes = byteLen(row.payloadJson);
    if (bytes >= HARD_MAX_PAYLOAD_BYTES) {
      throw new Error(`Row "${row.slug}" payloadJson is ${bytes} bytes (>= ${HARD_MAX_PAYLOAD_BYTES} limit)`);
    }
    // Verify valid JSON round-trip and Convex public query return-value compatibility.
    const parsed = JSON.parse(row.payloadJson);
    assertConvexSafeValue(parsed, row.slug);
  }
}

type HashPage = {
  rows: Array<{ key: string; sha256: string }>;
  isDone: boolean;
  continueCursor: string;
};

/**
 * Fetch all remote `{ slug -> sha256 }` hashes for a SINGLE category in `CONTENT_CATEGORIES`.
 * Always passes `category` so sibling categories owned by other workers are never queried or pruned.
 */
export async function fetchCategoryHashes(
  rpc: RpcClient,
  category: ContentCategory,
): Promise<Map<string, string>> {
  if (!CATEGORY_SET.has(category)) {
    throw new Error(`Refusing to query siteHashes for out-of-scope category: ${category}`);
  }
  const map = new Map<string, string>();
  let cursor: string | null = null;
  while (true) {
    const page = await rpc<HashPage>("siteHashes", {
      table: "siteContent",
      category,
      cursor,
      numItems: 500,
    });
    for (const r of page.rows) {
      map.set(r.key, r.sha256);
    }
    if (page.isDone) break;
    cursor = page.continueCursor;
  }
  return map;
}

export async function syncSiteContent(
  rpc: RpcClient,
  collected: CollectResult,
  opts: {
    categories?: ReadonlyArray<ContentCategory>;
    workers?: number;
    dryRun?: boolean;
    statusOnly?: boolean;
    maxBatchItems?: number;
    maxBatchBytes?: number;
  } = {},
): Promise<SyncSummary> {
  validateCollectedRows(collected.rows);
  const categories = opts.categories ?? CONTENT_CATEGORIES;
  const workers = Math.max(1, opts.workers ?? DEFAULT_WORKERS);
  const maxBatchItems = opts.maxBatchItems ?? DEFAULT_BATCH_MAX_ITEMS;
  const maxBatchBytes = opts.maxBatchBytes ?? DEFAULT_BATCH_MAX_BYTES;

  const byCategory = new Map<ContentCategory, SiteContentRow[]>();
  for (const c of categories) byCategory.set(c, []);
  for (const row of collected.rows) {
    const list = byCategory.get(row.category);
    if (!list) {
      throw new Error(`Collected row "${row.slug}" belongs to unselected category "${row.category}"`);
    }
    list.push(row);
  }

  const summaries: CategorySyncSummary[] = [];
  for (const category of categories) {
    const localRows = byCategory.get(category) ?? [];
    const totalBytes = localRows.reduce((sum, r) => sum + byteLen(r.payloadJson), 0);
    const maxRowBytes = localRows.reduce((max, r) => Math.max(max, byteLen(r.payloadJson)), 0);

    if (opts.dryRun) {
      summaries.push({
        category,
        localRows: localRows.length,
        remoteRowsBefore: 0,
        remoteRowsAfter: localRows.length,
        totalBytes,
        maxRowBytes,
        inserted: 0,
        updated: 0,
        unchanged: 0,
        pruned: 0,
      });
      continue;
    }

    const remote = await fetchCategoryHashes(rpc, category);
    const localSlugs = new Set(localRows.map(r => r.slug));
    const toUpsert: SiteContentRow[] = [];
    let unchanged = 0;

    for (const row of localRows) {
      const existingHash = remote.get(row.slug);
      if (existingHash === row.sha256) {
        unchanged++;
      } else {
        toUpsert.push(row);
      }
    }

    const toPrune: string[] = [];
    for (const remoteSlug of remote.keys()) {
      if (!localSlugs.has(remoteSlug)) {
        toPrune.push(remoteSlug);
      }
    }

    if (opts.statusOnly) {
      const inserted = toUpsert.filter(r => !remote.has(r.slug)).length;
      const updated = toUpsert.length - inserted;
      summaries.push({
        category,
        localRows: localRows.length,
        remoteRowsBefore: remote.size,
        remoteRowsAfter: remote.size,
        totalBytes,
        maxRowBytes,
        inserted,
        updated,
        unchanged,
        pruned: toPrune.length,
      });
      continue;
    }

    let inserted = 0;
    let updated = 0;
    let batchUnchanged = 0;
    if (toUpsert.length > 0) {
      const batches = byteBatches(toUpsert, maxBatchItems, maxBatchBytes);
      const results = await mapPool(batches, workers, batch =>
        rpc<{ inserted: number; updated: number; unchanged: number }>("siteUpsertBatch", {
          table: "siteContent",
          rows: batch,
        }),
      );
      for (const r of results) {
        inserted += r.inserted;
        updated += r.updated;
        batchUnchanged += r.unchanged;
      }
    }

    let pruned = 0;
    if (toPrune.length > 0) {
      for (let i = 0; i < toPrune.length; i += DEFAULT_PRUNE_BATCH) {
        const keys = toPrune.slice(i, i + DEFAULT_PRUNE_BATCH);
        const res = await rpc<{ deleted: number }>("sitePrune", {
          table: "siteContent",
          keys,
        });
        pruned += res.deleted;
      }
    }

    summaries.push({
      category,
      localRows: localRows.length,
      remoteRowsBefore: remote.size,
      remoteRowsAfter: remote.size + inserted - pruned,
      totalBytes,
      maxRowBytes,
      inserted,
      updated,
      unchanged: unchanged + batchUnchanged,
      pruned,
    });
  }

  return {
    categories: summaries,
    totalRows: summaries.reduce((s, c) => s + c.localRows, 0),
    totalBytes: summaries.reduce((s, c) => s + c.totalBytes, 0),
    maxRowBytes: summaries.reduce((m, c) => Math.max(m, c.maxRowBytes), 0),
    inserted: summaries.reduce((s, c) => s + c.inserted, 0),
    updated: summaries.reduce((s, c) => s + c.updated, 0),
    unchanged: summaries.reduce((s, c) => s + c.unchanged, 0),
    pruned: summaries.reduce((s, c) => s + c.pruned, 0),
    sharded: collected.sharded,
    skipped: collected.skipped,
  };
}

function fmtKb(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function printSummary(summary: SyncSummary, mode: "dry-run" | "status" | "sync"): void {
  console.log(`\n=== siteContent ${mode} summary ===`);
  for (const c of summary.categories) {
    if (mode === "dry-run") {
      console.log(
        `  ${c.category.padEnd(17)} rows=${String(c.localRows).padStart(4)}  total=${fmtKb(c.totalBytes).padStart(10)}  maxRow=${fmtKb(c.maxRowBytes).padStart(8)}`,
      );
    } else if (mode === "status") {
      console.log(
        `  ${c.category.padEnd(17)} local=${String(c.localRows).padStart(4)}  remote=${String(c.remoteRowsBefore).padStart(4)}  inSync=${String(c.unchanged).padStart(4)}  pendingInsert=${c.inserted}  pendingUpdate=${c.updated}  pendingPrune=${c.pruned}  bytes=${fmtKb(c.totalBytes)}`,
      );
    } else {
      console.log(
        `  ${c.category.padEnd(17)} rows=${String(c.localRows).padStart(4)}  remote=${String(c.remoteRowsAfter).padStart(4)}  +${c.inserted} ~${c.updated} =${c.unchanged} -${c.pruned}  total=${fmtKb(c.totalBytes)}  maxRow=${fmtKb(c.maxRowBytes)}`,
      );
    }
  }
  console.log(
    `  TOTAL             rows=${String(summary.totalRows).padStart(4)}  total=${fmtKb(summary.totalBytes).padStart(10)}  maxRow=${fmtKb(summary.maxRowBytes).padStart(8)}`,
  );
  if (mode === "sync") {
    console.log(
      `  CHANGES           inserted=${summary.inserted}  updated=${summary.updated}  unchanged=${summary.unchanged}  pruned=${summary.pruned}`,
    );
  }
  if (summary.sharded.length > 0) {
    console.log(`\nSharded payloads (${summary.sharded.length}):`);
    for (const s of summary.sharded) {
      console.log(`  [${s.category}] ${s.baseSlug} (${fmtKb(s.originalBytes)}) -> ${s.parts.join(", ")}`);
    }
  } else {
    console.log(`\nSharded payloads: none (all rows <= ${fmtKb(SOFT_MAX_PAYLOAD_BYTES)})`);
  }
  if (summary.skipped.length > 0) {
    console.log(`\nSkipped non-JSON items (${summary.skipped.length}):`);
    for (const s of summary.skipped) {
      console.log(`  [${s.category}] ${s.source}: ${s.reason}`);
    }
  }
}

export async function main(argv = process.argv.slice(2)): Promise<void> {
  const { values } = parseArgs({
    args: argv,
    options: {
      config: { type: "string" },
      "allow-remote": { type: "boolean", default: false },
      "dry-run": { type: "boolean", default: false },
      status: { type: "boolean", default: false },
      category: { type: "string", multiple: true },
      workers: { type: "string", default: String(DEFAULT_WORKERS) },
    },
    strict: true,
    allowPositionals: false,
  });

  const categories = parseCategories(values.category);
  const workers = Number.parseInt(values.workers ?? String(DEFAULT_WORKERS), 10);
  if (!Number.isFinite(workers) || workers < 1 || workers > 16) {
    throw new Error(`Invalid --workers value "${values.workers}": expected integer 1..16`);
  }

  const t0 = performance.now();
  const collected = await collectSiteContent({ categories });
  const collectMs = Math.round(performance.now() - t0);
  console.log(
    `Collected ${collected.rows.length} siteContent rows across ${categories.length} categories in ${collectMs} ms`,
  );

  if (values["dry-run"]) {
    const noopRpc = (async () => {
      throw new Error("Unexpected RPC call during --dry-run");
    }) as unknown as RpcClient;
    const summary = await syncSiteContent(noopRpc, collected, { categories, dryRun: true });
    printSummary(summary, "dry-run");
    return;
  }

  const cfg = loadConfig(values.config);
  const statusOnly = Boolean(values.status);
  // Status is strictly read-only (siteHashes internalQuery); live sync writes require --allow-remote for remote targets.
  const rpc = createRpcClient(cfg.site, cfg.token, "/mirror", {
    allowRemote: statusOnly ? true : Boolean(values["allow-remote"]),
  });

  const summary = await syncSiteContent(rpc, collected, {
    categories,
    workers,
    statusOnly,
  });
  printSummary(summary, statusOnly ? "status" : "sync");
}

if (import.meta.main) {
  main().catch(err => {
    console.error("site-sync-content failed:", err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}
