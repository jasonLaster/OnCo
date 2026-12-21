/**
 * Idempotent Bun sync CLI for the 4 high-row-count enrichment tables in `convex/site.js`:
 *   - `siteTranslations`    (`src/data/i18n/{ar,de,es,fr,hi,ja,pt,zh}.ts` + `reviewed.ts`)
 *   - `siteSimpleSummaries` (`src/data/simple.ts` / `src/data/simple/part-*.ts`)
 *   - `trialSites`          (`src/data/trial-sites.ts`)
 *   - `targetEnrichments`   (`src/data/target-expression-hpa.ts`, `target-xrefs*.ts`,
 *                            `structures.ts`, `wikidata-ids.ts`, `cell-line-ids.ts`,
 *                            `assay-records.ts`)
 *
 * Usage:
 *   bun run packages/convex-mirror/src/site-sync-enrichment.ts --dry-run
 *   bun run packages/convex-mirror/src/site-sync-enrichment.ts --config FILE --allow-remote --workers 4
 *   bun run packages/convex-mirror/src/site-sync-enrichment.ts --status --config FILE [--allow-remote]
 *   bun run packages/convex-mirror/src/site-sync-enrichment.ts --only siteTranslations:es,trialSites --dry-run
 *
 * Strictly scoped to the 4 enrichment tables; never touches `siteContent` or any other table.
 */
import { parseArgs } from "node:util";
import type { CellLineIds } from "../../../src/data/cell-line-ids";
import type { TranslationReview } from "../../../src/data/i18n/reviewed";
import type { StructureDef } from "../../../src/data/structures";
import type { TargetHpaExpression } from "../../../src/data/target-expression-hpa";
import type { TargetXref } from "../../../src/data/target-xrefs";
import type { TrialSites } from "../../../src/data/trial-sites";
import { canonical } from "../convex/lib/canonical.js";
import {
  byteBatches,
  createRpcClient,
  loadConfig,
  mapPool,
  sha256Hex,
  type RpcClient,
} from "./client";

export const ENRICHMENT_TABLES = [
  "siteTranslations",
  "siteSimpleSummaries",
  "trialSites",
  "targetEnrichments",
] as const;

export type EnrichmentTable = (typeof ENRICHMENT_TABLES)[number];

export const TRANSLATION_LANGS = ["ar", "de", "es", "fr", "hi", "ja", "pt", "zh"] as const;
export type TranslationLang = (typeof TRANSLATION_LANGS)[number];

const ENRICHMENT_TABLE_SET = new Set<string>(ENRICHMENT_TABLES);
const TRANSLATION_LANG_SET = new Set<string>(TRANSLATION_LANGS);

export const MAX_BATCH_BYTES = 600_000;
export const MAX_PRUNE_ITEMS = 400;
export const MAX_PRUNE_BYTES = 200_000;
export const HASH_PAGE_SIZE = 500;

export const TABLE_BATCH_LIMITS: Record<EnrichmentTable, { maxItems: number; maxBytes: number }> = {
  siteTranslations: { maxItems: 400, maxBytes: MAX_BATCH_BYTES },
  siteSimpleSummaries: { maxItems: 400, maxBytes: MAX_BATCH_BYTES },
  trialSites: { maxItems: 150, maxBytes: MAX_BATCH_BYTES },
  targetEnrichments: { maxItems: 150, maxBytes: MAX_BATCH_BYTES },
};

export type SiteTranslationRow = {
  entityId: string;
  lang: TranslationLang;
  text: string;
  reviewed?: boolean;
  sha256: string;
};

export type SiteSimpleSummaryRow = {
  entityId: string;
  text: string;
  sha256: string;
};

export type TrialSiteRow = {
  trialId: string;
  countries: string[];
  siteCount: number;
  sha256: string;
  payloadJson: string;
};

export type TargetEnrichmentPayload = {
  hpa?: TargetHpaExpression;
  xrefs?: TargetXref;
  structure?: StructureDef[];
  wikidataId?: string;
  cellLine?: CellLineIds;
  assays?: string;
};

export type TargetEnrichmentRow = {
  targetId: string;
  wikidataId?: string;
  sha256: string;
  payloadJson: string;
};

export type TargetEnrichmentSources = {
  hpa: Record<string, TargetHpaExpression>;
  xrefs: Record<string, TargetXref>;
  structures: Record<string, StructureDef[]>;
  wikidataIds: Record<string, string>;
  cellLines: Record<string, CellLineIds>;
  assays: Readonly<Record<string, string>>;
};

export type SyncSelection = {
  tables: Set<EnrichmentTable>;
  translationLangs: TranslationLang[];
};

export type TableSyncStats = {
  table: EnrichmentTable;
  lang?: TranslationLang;
  desired: number;
  existing: number;
  toUpsert: number;
  batches: number;
  maxBatchItems: number;
  maxBatchBytes: number;
  inserted: number;
  updated: number;
  unchanged: number;
  pruned: number;
  dryRun: boolean;
  seconds: number;
};

export type TableStatusStats = {
  table: EnrichmentTable;
  lang?: TranslationLang;
  local: number;
  remote: number;
  inSync: number;
  missing: number;
  changed: number;
  stale: number;
};

export type EnrichmentDataset = {
  translationsByLang: Record<TranslationLang, SiteTranslationRow[]>;
  simpleSummaries: SiteSimpleSummaryRow[];
  trialSites: TrialSiteRow[];
  targetEnrichments: TargetEnrichmentRow[];
};

function codeUnitCompare(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function canonicalJson(value: unknown): string {
  return canonical(JSON.parse(JSON.stringify(value)));
}

export function assertEnrichmentTable(table: string): asserts table is EnrichmentTable {
  if (!ENRICHMENT_TABLE_SET.has(table)) {
    throw new Error(
      `Disallowed table "${table}". Only ${ENRICHMENT_TABLES.join(", ")} are permitted by site-sync-enrichment.`,
    );
  }
}

export function assertUniqueKeys<T>(rows: readonly T[], keyOf: (row: T) => string, label: string): Set<string> {
  const seen = new Set<string>();
  const dupes: string[] = [];
  for (const row of rows) {
    const key = keyOf(row);
    if (!key) throw new Error(`Empty key in ${label}`);
    if (seen.has(key)) dupes.push(key);
    else seen.add(key);
  }
  if (dupes.length > 0) {
    throw new Error(`Duplicate keys in ${label}: ${dupes.slice(0, 5).join(", ")} (${dupes.length} total)`);
  }
  return seen;
}

export function parseOnlySelection(only?: string): SyncSelection {
  if (!only || !only.trim()) {
    return {
      tables: new Set<EnrichmentTable>(ENRICHMENT_TABLES),
      translationLangs: [...TRANSLATION_LANGS],
    };
  }
  const tables = new Set<EnrichmentTable>();
  const langs = new Set<TranslationLang>();
  let allLangs = false;

  for (const rawToken of only.split(",")) {
    const token = rawToken.trim();
    if (!token) continue;
    if (token.startsWith("siteTranslations:")) {
      const lang = token.slice("siteTranslations:".length);
      if (!TRANSLATION_LANG_SET.has(lang)) {
        throw new Error(`Unknown translation language "${lang}". Expected one of: ${TRANSLATION_LANGS.join(", ")}`);
      }
      tables.add("siteTranslations");
      langs.add(lang as TranslationLang);
      continue;
    }
    assertEnrichmentTable(token);
    tables.add(token);
    if (token === "siteTranslations") allLangs = true;
  }

  if (tables.size === 0) {
    throw new Error(`--only produced an empty selection. Expected one or more of: ${ENRICHMENT_TABLES.join(", ")}`);
  }

  return {
    tables,
    translationLangs: tables.has("siteTranslations")
      ? allLangs
        ? [...TRANSLATION_LANGS]
        : TRANSLATION_LANGS.filter(l => langs.has(l))
      : [],
  };
}

export function buildTranslationRows(
  tablesByLang: Record<TranslationLang, Record<string, string>>,
  reviewedMap: Record<string, ReadonlyArray<Pick<TranslationReview, "lang">>>,
): Record<TranslationLang, SiteTranslationRow[]> {
  const result = {} as Record<TranslationLang, SiteTranslationRow[]>;
  for (const lang of TRANSLATION_LANGS) {
    const map = tablesByLang[lang] ?? {};
    const rows: SiteTranslationRow[] = [];
    for (const entityId of Object.keys(map).sort(codeUnitCompare)) {
      if (!entityId) throw new Error(`Empty entityId in siteTranslations:${lang}`);
      const text = map[entityId];
      if (typeof text !== "string") {
        throw new Error(`Invalid translation text for ${lang}:${entityId}`);
      }
      const isReviewed = (reviewedMap[entityId] ?? []).some(r => r.lang === lang);
      const base = isReviewed
        ? { entityId, lang, text, reviewed: true as const }
        : { entityId, lang, text };
      rows.push({
        ...base,
        sha256: sha256Hex(canonicalJson(base)),
      });
    }
    assertUniqueKeys(rows, r => `${r.lang}:${r.entityId}`, `siteTranslations:${lang}`);
    result[lang] = rows;
  }
  return result;
}

export function buildSimpleSummaryRows(simpleMap: Record<string, string>): SiteSimpleSummaryRow[] {
  const rows: SiteSimpleSummaryRow[] = [];
  for (const entityId of Object.keys(simpleMap).sort(codeUnitCompare)) {
    if (!entityId) throw new Error("Empty entityId in siteSimpleSummaries");
    const text = simpleMap[entityId];
    if (typeof text !== "string") {
      throw new Error(`Invalid simple summary text for ${entityId}`);
    }
    rows.push({
      entityId,
      text,
      sha256: sha256Hex(canonicalJson({ entityId, text })),
    });
  }
  assertUniqueKeys(rows, r => r.entityId, "siteSimpleSummaries");
  return rows;
}

export function buildTrialSiteRows(trialSitesMap: Record<string, TrialSites>): TrialSiteRow[] {
  const rows: TrialSiteRow[] = [];
  for (const trialId of Object.keys(trialSitesMap).sort(codeUnitCompare)) {
    if (!trialId) throw new Error("Empty trialId in trialSites");
    const entry = trialSitesMap[trialId];
    const countries = Object.keys(entry.countries ?? {}).sort(codeUnitCompare);
    let siteCount = 0;
    for (const country of countries) {
      const cities = entry.countries[country] ?? [];
      for (const [, count] of cities) {
        if (typeof count !== "number" || !Number.isFinite(count) || count < 0) {
          throw new Error(`Invalid site count for ${trialId} (${country})`);
        }
        siteCount += count;
      }
    }
    const payloadJson = canonicalJson(entry);
    rows.push({
      trialId,
      countries,
      siteCount,
      sha256: sha256Hex(canonicalJson({ trialId, countries, siteCount, payloadJson })),
      payloadJson,
    });
  }
  assertUniqueKeys(rows, r => r.trialId, "trialSites");
  return rows;
}

export function buildTargetEnrichmentRows(sources: TargetEnrichmentSources): TargetEnrichmentRow[] {
  const allIds = new Set<string>();
  for (const map of [
    sources.hpa,
    sources.xrefs,
    sources.structures,
    sources.wikidataIds,
    sources.cellLines,
    sources.assays,
  ]) {
    for (const id of Object.keys(map)) {
      if (!id) throw new Error("Empty targetId in targetEnrichments source");
      allIds.add(id);
    }
  }

  const rows: TargetEnrichmentRow[] = [];
  for (const targetId of [...allIds].sort(codeUnitCompare)) {
    const payload: TargetEnrichmentPayload = {};
    if (Object.prototype.hasOwnProperty.call(sources.hpa, targetId)) {
      payload.hpa = sources.hpa[targetId];
    }
    if (Object.prototype.hasOwnProperty.call(sources.xrefs, targetId)) {
      payload.xrefs = sources.xrefs[targetId];
    }
    if (Object.prototype.hasOwnProperty.call(sources.structures, targetId)) {
      payload.structure = sources.structures[targetId];
    }
    const wikidataId = Object.prototype.hasOwnProperty.call(sources.wikidataIds, targetId)
      ? sources.wikidataIds[targetId]
      : undefined;
    if (wikidataId !== undefined) {
      if (typeof wikidataId !== "string" || !wikidataId) {
        throw new Error(`Invalid wikidataId for ${targetId}`);
      }
      payload.wikidataId = wikidataId;
    }
    if (Object.prototype.hasOwnProperty.call(sources.cellLines, targetId)) {
      payload.cellLine = sources.cellLines[targetId];
    }
    if (Object.prototype.hasOwnProperty.call(sources.assays, targetId)) {
      payload.assays = sources.assays[targetId];
    }

    const payloadJson = canonicalJson(payload);
    const hashInput =
      wikidataId !== undefined
        ? { targetId, wikidataId, payloadJson }
        : { targetId, payloadJson };
    rows.push({
      targetId,
      ...(wikidataId !== undefined && { wikidataId }),
      sha256: sha256Hex(canonicalJson(hashInput)),
      payloadJson,
    });
  }

  assertUniqueKeys(rows, r => r.targetId, "targetEnrichments");
  return rows;
}

export async function loadEnrichmentDataset(selection: SyncSelection): Promise<Partial<EnrichmentDataset>> {
  const dataset: Partial<EnrichmentDataset> = {};

  if (selection.tables.has("siteTranslations")) {
    const [
      { tldr_ar },
      { tldr_de },
      { tldr_es },
      { tldr_fr },
      { tldr_hi },
      { tldr_ja },
      { tldr_pt },
      { tldr_zh },
      { reviewed },
    ] = await Promise.all([
      import("../../../src/data/i18n/ar"),
      import("../../../src/data/i18n/de"),
      import("../../../src/data/i18n/es"),
      import("../../../src/data/i18n/fr"),
      import("../../../src/data/i18n/hi"),
      import("../../../src/data/i18n/ja"),
      import("../../../src/data/i18n/pt"),
      import("../../../src/data/i18n/zh"),
      import("../../../src/data/i18n/reviewed"),
    ]);
    dataset.translationsByLang = buildTranslationRows(
      {
        ar: tldr_ar,
        de: tldr_de,
        es: tldr_es,
        fr: tldr_fr,
        hi: tldr_hi,
        ja: tldr_ja,
        pt: tldr_pt,
        zh: tldr_zh,
      },
      reviewed,
    );
  }

  if (selection.tables.has("siteSimpleSummaries")) {
    const { simple } = await import("../../../src/data/simple");
    dataset.simpleSummaries = buildSimpleSummaryRows(simple);
  }

  if (selection.tables.has("trialSites")) {
    const { TRIAL_SITES } = await import("../../../src/data/trial-sites");
    dataset.trialSites = buildTrialSiteRows(TRIAL_SITES);
  }

  if (selection.tables.has("targetEnrichments")) {
    // Note: `targetXrefs` already merges `target-xrefs-genes.ts`, `target-xrefs-cansim.ts`,
    // and transitively `target-xrefs-education.ts`, with hand-fetched overrides winning.
    const [
      { targetExpressionHpa },
      { targetXrefs },
      { structures },
      { wikidataIds },
      { CELL_LINE_IDS },
      { ASSAY_RECORD },
    ] = await Promise.all([
      import("../../../src/data/target-expression-hpa"),
      import("../../../src/data/target-xrefs"),
      import("../../../src/data/structures"),
      import("../../../src/data/wikidata-ids"),
      import("../../../src/data/cell-line-ids"),
      import("../../../src/data/assay-records"),
    ]);
    dataset.targetEnrichments = buildTargetEnrichmentRows({
      hpa: targetExpressionHpa,
      xrefs: targetXrefs,
      structures,
      wikidataIds,
      cellLines: CELL_LINE_IDS,
      assays: ASSAY_RECORD,
    });
  }

  return dataset;
}

export async function fetchSiteHashes(
  rpc: RpcClient,
  table: EnrichmentTable,
  opts: { lang?: TranslationLang } = {},
): Promise<Map<string, string>> {
  assertEnrichmentTable(table);
  const existing = new Map<string, string>();
  let cursor: string | null = null;
  while (true) {
    const page = await rpc<{
      rows: Array<{ key: string; sha256: string }>;
      isDone: boolean;
      continueCursor: string;
    }>("siteHashes", {
      table,
      ...(opts.lang !== undefined && { lang: opts.lang }),
      cursor,
      numItems: HASH_PAGE_SIZE,
    });
    for (const row of page.rows) {
      existing.set(row.key, row.sha256);
    }
    if (page.isDone) return existing;
    cursor = page.continueCursor;
  }
}

export async function syncSiteTable<TRow extends { sha256: string }>(
  rpc: RpcClient | null,
  params: {
    table: EnrichmentTable;
    lang?: TranslationLang;
    rows: readonly TRow[];
    keyOf: (row: TRow) => string;
    workers: number;
    dryRun: boolean;
    onProgress?: (msg: string) => void;
  },
): Promise<TableSyncStats> {
  assertEnrichmentTable(params.table);
  const { maxItems, maxBytes } = TABLE_BATCH_LIMITS[params.table];
  if (maxItems > 400 || maxBytes > MAX_BATCH_BYTES) {
    throw new Error(`Batch limits exceeded for ${params.table}`);
  }
  const label = params.lang ? `${params.table}:${params.lang}` : params.table;
  const started = performance.now();
  const desiredKeys = assertUniqueKeys(params.rows, params.keyOf, label);

  if (params.dryRun) {
    const batches = byteBatches(params.rows, maxItems, maxBytes);
    let maxBatchItems = 0;
    let maxBatchBytes = 0;
    for (const batch of batches) {
      if (batch.length > maxBatchItems) maxBatchItems = batch.length;
      const bytes = Buffer.byteLength(JSON.stringify(batch), "utf8");
      if (bytes > maxBatchBytes) maxBatchBytes = bytes;
    }
    return {
      table: params.table,
      ...(params.lang && { lang: params.lang }),
      desired: params.rows.length,
      existing: 0,
      toUpsert: params.rows.length,
      batches: batches.length,
      maxBatchItems,
      maxBatchBytes,
      inserted: 0,
      updated: 0,
      unchanged: 0,
      pruned: 0,
      dryRun: true,
      seconds: Number(((performance.now() - started) / 1000).toFixed(2)),
    };
  }

  if (!rpc) throw new Error("Missing RPC client for live sync");

  const existing = await fetchSiteHashes(rpc, params.table, params.lang ? { lang: params.lang } : {});
  const toUpsert = params.rows.filter(r => existing.get(params.keyOf(r)) !== r.sha256);
  const preUnchanged = params.rows.length - toUpsert.length;
  const staleKeys = [...existing.keys()].filter(k => !desiredKeys.has(k)).sort(codeUnitCompare);

  const batches = byteBatches(toUpsert, maxItems, maxBytes);
  let maxBatchItems = 0;
  let maxBatchBytes = 0;
  for (const batch of batches) {
    if (batch.length > maxBatchItems) maxBatchItems = batch.length;
    const bytes = Buffer.byteLength(JSON.stringify(batch), "utf8");
    if (bytes > maxBatchBytes) maxBatchBytes = bytes;
  }

  let inserted = 0;
  let updated = 0;
  let serverUnchanged = 0;
  let doneBatches = 0;

  await mapPool(batches, params.workers, async batch => {
    const res = await rpc<{ inserted: number; updated: number; unchanged: number }>("siteUpsertBatch", {
      table: params.table,
      rows: batch,
    });
    inserted += res.inserted;
    updated += res.updated;
    serverUnchanged += res.unchanged;
    doneBatches++;
    if (params.onProgress && (doneBatches % 5 === 0 || doneBatches === batches.length)) {
      const elapsed = ((performance.now() - started) / 1000).toFixed(1);
      params.onProgress(
        `[site-sync-enrichment] ${label}: batch ${doneBatches}/${batches.length} (ins=${inserted}, upd=${updated}, unch=${preUnchanged + serverUnchanged}) ${elapsed}s`,
      );
    }
  });

  let pruned = 0;
  for (const batch of byteBatches(staleKeys, MAX_PRUNE_ITEMS, MAX_PRUNE_BYTES)) {
    const res = await rpc<{ deleted: number }>("sitePrune", {
      table: params.table,
      keys: batch,
    });
    pruned += res.deleted;
  }

  const seconds = Number(((performance.now() - started) / 1000).toFixed(2));
  if (params.onProgress) {
    params.onProgress(
      `[site-sync-enrichment] ${label} done in ${seconds}s: desired=${params.rows.length}, existing=${existing.size}, ins=${inserted}, upd=${updated}, unch=${preUnchanged + serverUnchanged}, pruned=${pruned}`,
    );
  }

  return {
    table: params.table,
    ...(params.lang && { lang: params.lang }),
    desired: params.rows.length,
    existing: existing.size,
    toUpsert: toUpsert.length,
    batches: batches.length,
    maxBatchItems,
    maxBatchBytes,
    inserted,
    updated,
    unchanged: preUnchanged + serverUnchanged,
    pruned,
    dryRun: false,
    seconds,
  };
}

export async function statusSiteTable<TRow extends { sha256: string }>(
  rpc: RpcClient,
  params: {
    table: EnrichmentTable;
    lang?: TranslationLang;
    rows: readonly TRow[];
    keyOf: (row: TRow) => string;
  },
): Promise<TableStatusStats> {
  assertEnrichmentTable(params.table);
  const label = params.lang ? `${params.table}:${params.lang}` : params.table;
  const desiredKeys = assertUniqueKeys(params.rows, params.keyOf, label);
  const existing = await fetchSiteHashes(rpc, params.table, params.lang ? { lang: params.lang } : {});

  let inSync = 0;
  let missing = 0;
  let changed = 0;
  for (const row of params.rows) {
    const key = params.keyOf(row);
    const remoteSha = existing.get(key);
    if (remoteSha === undefined) missing++;
    else if (remoteSha === row.sha256) inSync++;
    else changed++;
  }
  let stale = 0;
  for (const key of existing.keys()) {
    if (!desiredKeys.has(key)) stale++;
  }

  return {
    table: params.table,
    ...(params.lang && { lang: params.lang }),
    local: params.rows.length,
    remote: existing.size,
    inSync,
    missing,
    changed,
    stale,
  };
}

export async function runSync(
  rpc: RpcClient | null,
  dataset: Partial<EnrichmentDataset>,
  selection: SyncSelection,
  opts: { workers: number; dryRun: boolean; onProgress?: (msg: string) => void },
) {
  const started = performance.now();
  const translationByLang: Partial<Record<TranslationLang, TableSyncStats>> = {};
  const tables: Partial<Record<EnrichmentTable, TableSyncStats>> = {};

  if (selection.tables.has("siteTranslations") && dataset.translationsByLang) {
    let desired = 0;
    let existing = 0;
    let toUpsert = 0;
    let batches = 0;
    let maxBatchItems = 0;
    let maxBatchBytes = 0;
    let inserted = 0;
    let updated = 0;
    let unchanged = 0;
    let pruned = 0;
    const t0 = performance.now();
    for (const lang of selection.translationLangs) {
      const stats = await syncSiteTable(rpc, {
        table: "siteTranslations",
        lang,
        rows: dataset.translationsByLang[lang],
        keyOf: r => `${r.lang}:${r.entityId}`,
        workers: opts.workers,
        dryRun: opts.dryRun,
        onProgress: opts.onProgress,
      });
      translationByLang[lang] = stats;
      desired += stats.desired;
      existing += stats.existing;
      toUpsert += stats.toUpsert;
      batches += stats.batches;
      maxBatchItems = Math.max(maxBatchItems, stats.maxBatchItems);
      maxBatchBytes = Math.max(maxBatchBytes, stats.maxBatchBytes);
      inserted += stats.inserted;
      updated += stats.updated;
      unchanged += stats.unchanged;
      pruned += stats.pruned;
    }
    tables.siteTranslations = {
      table: "siteTranslations",
      desired,
      existing,
      toUpsert,
      batches,
      maxBatchItems,
      maxBatchBytes,
      inserted,
      updated,
      unchanged,
      pruned,
      dryRun: opts.dryRun,
      seconds: Number(((performance.now() - t0) / 1000).toFixed(2)),
    };
  }

  if (selection.tables.has("siteSimpleSummaries") && dataset.simpleSummaries) {
    tables.siteSimpleSummaries = await syncSiteTable(rpc, {
      table: "siteSimpleSummaries",
      rows: dataset.simpleSummaries,
      keyOf: r => r.entityId,
      workers: opts.workers,
      dryRun: opts.dryRun,
      onProgress: opts.onProgress,
    });
  }

  if (selection.tables.has("trialSites") && dataset.trialSites) {
    tables.trialSites = await syncSiteTable(rpc, {
      table: "trialSites",
      rows: dataset.trialSites,
      keyOf: r => r.trialId,
      workers: opts.workers,
      dryRun: opts.dryRun,
      onProgress: opts.onProgress,
    });
  }

  if (selection.tables.has("targetEnrichments") && dataset.targetEnrichments) {
    tables.targetEnrichments = await syncSiteTable(rpc, {
      table: "targetEnrichments",
      rows: dataset.targetEnrichments,
      keyOf: r => r.targetId,
      workers: opts.workers,
      dryRun: opts.dryRun,
      onProgress: opts.onProgress,
    });
  }

  return {
    ok: true,
    dryRun: opts.dryRun,
    workers: opts.workers,
    seconds: Number(((performance.now() - started) / 1000).toFixed(2)),
    tables,
    ...(selection.tables.has("siteTranslations") && { translationsByLang: translationByLang }),
  };
}

export async function runStatus(
  rpc: RpcClient,
  dataset: Partial<EnrichmentDataset>,
  selection: SyncSelection,
) {
  const started = performance.now();
  const translationsByLang: Partial<Record<TranslationLang, TableStatusStats>> = {};
  const tables: Partial<Record<EnrichmentTable, TableStatusStats>> = {};

  if (selection.tables.has("siteTranslations") && dataset.translationsByLang) {
    let local = 0;
    let remote = 0;
    let inSync = 0;
    let missing = 0;
    let changed = 0;
    let stale = 0;
    for (const lang of selection.translationLangs) {
      const stats = await statusSiteTable(rpc, {
        table: "siteTranslations",
        lang,
        rows: dataset.translationsByLang[lang],
        keyOf: r => `${r.lang}:${r.entityId}`,
      });
      translationsByLang[lang] = stats;
      local += stats.local;
      remote += stats.remote;
      inSync += stats.inSync;
      missing += stats.missing;
      changed += stats.changed;
      stale += stats.stale;
    }
    tables.siteTranslations = {
      table: "siteTranslations",
      local,
      remote,
      inSync,
      missing,
      changed,
      stale,
    };
  }

  if (selection.tables.has("siteSimpleSummaries") && dataset.simpleSummaries) {
    tables.siteSimpleSummaries = await statusSiteTable(rpc, {
      table: "siteSimpleSummaries",
      rows: dataset.simpleSummaries,
      keyOf: r => r.entityId,
    });
  }

  if (selection.tables.has("trialSites") && dataset.trialSites) {
    tables.trialSites = await statusSiteTable(rpc, {
      table: "trialSites",
      rows: dataset.trialSites,
      keyOf: r => r.trialId,
    });
  }

  if (selection.tables.has("targetEnrichments") && dataset.targetEnrichments) {
    tables.targetEnrichments = await statusSiteTable(rpc, {
      table: "targetEnrichments",
      rows: dataset.targetEnrichments,
      keyOf: r => r.targetId,
    });
  }

  const allInSync = Object.values(tables).every(
    t => t !== undefined && t.missing === 0 && t.changed === 0 && t.stale === 0 && t.local === t.remote,
  );

  return {
    ok: allInSync,
    seconds: Number(((performance.now() - started) / 1000).toFixed(2)),
    tables,
    ...(selection.tables.has("siteTranslations") && { translationsByLang }),
  };
}

function parsePositiveInt(raw: string, flag: string): number {
  const n = Number(raw);
  if (!Number.isSafeInteger(n) || n < 1) {
    throw new Error(`Invalid ${flag}: expected positive integer, got "${raw}"`);
  }
  return n;
}

async function main() {
  const { values } = parseArgs({
    args: Bun.argv.slice(2),
    strict: true,
    options: {
      config: { type: "string" },
      "allow-remote": { type: "boolean", default: false },
      "dry-run": { type: "boolean", default: false },
      status: { type: "boolean", default: false },
      only: { type: "string" },
      workers: { type: "string", default: "4" },
    },
  });

  const workers = parsePositiveInt(values.workers, "--workers");
  const dryRun = Boolean(values["dry-run"]);
  const statusMode = Boolean(values.status);
  if (dryRun && statusMode) {
    throw new Error("Cannot combine --dry-run with --status");
  }

  const selection = parseOnlySelection(values.only);
  const dataset = await loadEnrichmentDataset(selection);

  if (dryRun) {
    const result = await runSync(null, dataset, selection, { workers, dryRun: true });
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  const cfg = loadConfig(values.config);
  const allowRemote = Boolean(values["allow-remote"]);
  if (!cfg.local) {
    if (new URL(cfg.site).protocol !== "https:") {
      throw new Error("Remote Convex targets require HTTPS");
    }
    if (!statusMode && !allowRemote) {
      throw new Error(`Refusing to write to non-loopback deployment ${cfg.site} without --allow-remote`);
    }
  }

  const rpc = createRpcClient(cfg.site, cfg.token, "/mirror", {
    allowRemote: allowRemote || statusMode,
  });

  if (statusMode) {
    const result = await runStatus(rpc, dataset, selection);
    console.log(JSON.stringify({ site: cfg.site, convexUrl: cfg.convexUrl, ...result }, null, 2));
    return;
  }

  const result = await runSync(rpc, dataset, selection, {
    workers,
    dryRun: false,
    onProgress: msg => console.error(msg),
  });
  console.log(JSON.stringify({ site: cfg.site, convexUrl: cfg.convexUrl, ...result }, null, 2));
}

if (import.meta.main) {
  main().catch(err => {
    const msg = err instanceof Error ? err.message : "Unknown error";
    console.error(`[site-sync-enrichment] Failed: ${msg}`);
    process.exitCode = 1;
  });
}
