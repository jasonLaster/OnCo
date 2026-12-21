import { expect, test } from "bun:test";
import * as site from "../convex/site.js";
import type { RpcClient } from "./client";
import {
  ENRICHMENT_TABLES,
  MAX_BATCH_BYTES,
  TABLE_BATCH_LIMITS,
  TRANSLATION_LANGS,
  assertEnrichmentTable,
  buildSimpleSummaryRows,
  buildTargetEnrichmentRows,
  buildTranslationRows,
  buildTrialSiteRows,
  loadEnrichmentDataset,
  parseOnlySelection,
  runStatus,
  runSync,
  syncSiteTable,
  type SiteSimpleSummaryRow,
  type SiteTranslationRow,
  type TargetEnrichmentRow,
  type TrialSiteRow,
} from "./site-sync-enrichment";

function handlerOf(fn: unknown) {
  return (fn as { _handler: (ctx: unknown, args: unknown) => Promise<unknown> })._handler;
}

type Doc = Record<string, unknown> & { _id: string };

/**
 * In-memory Convex mock backed by the real `convex/site.js` handlers so sync/status/prune tests
 * exercise the exact production normalization, index scoping, and patch-clearing rules.
 */
function createSiteMockRpc() {
  const tables = new Map<string, Doc[]>();
  const calls: Array<{ op: string; args: Record<string, unknown> }> = [];
  let seq = 0;

  const listOf = (table: string) => {
    let rows = tables.get(table);
    if (!rows) {
      rows = [];
      tables.set(table, rows);
    }
    return rows;
  };

  function makeQuery(table: string, initialRows: Doc[]) {
    let working = [...initialRows];
    return {
      withIndex(_index: string, cb?: (q: { eq: (field: string, value: unknown) => unknown }) => unknown) {
        const filters: Record<string, unknown> = {};
        const builder = {
          eq(field: string, value: unknown) {
            filters[field] = value;
            return builder;
          },
        };
        if (cb) cb(builder);
        working = working.filter(doc => Object.entries(filters).every(([k, v]) => doc[k] === v));
        return makeQuery(table, working);
      },
      async unique() {
        if (working.length > 1) throw new Error(`Expected unique row in ${table}`);
        return working[0] ?? null;
      },
      async paginate(opts: { cursor: string | null; numItems: number }) {
        const start = opts.cursor ? Number(opts.cursor) : 0;
        const slice = working.slice(start, start + opts.numItems);
        const next = start + slice.length;
        const isDone = next >= working.length;
        return {
          page: slice,
          isDone,
          continueCursor: isDone ? "" : String(next),
        };
      },
    };
  }

  const ctx = {
    db: {
      query: (table: string) => makeQuery(table, listOf(table)),
      async insert(table: string, doc: Record<string, unknown>) {
        const id = `${table}:${++seq}`;
        listOf(table).push({ ...doc, _id: id });
        return id;
      },
      async patch(id: string, patch: Record<string, unknown>) {
        for (const rows of tables.values()) {
          const idx = rows.findIndex(r => r._id === id);
          if (idx >= 0) {
            const next = { ...rows[idx] };
            for (const [k, v] of Object.entries(patch)) {
              if (v === undefined) delete next[k];
              else next[k] = v;
            }
            rows[idx] = next;
            return;
          }
        }
        throw new Error("Row not found: " + id);
      },
      async delete(id: string) {
        for (const rows of tables.values()) {
          const idx = rows.findIndex(r => r._id === id);
          if (idx >= 0) {
            rows.splice(idx, 1);
            return;
          }
        }
      },
    },
  };

  const rpc = (async <T = unknown>(op: string, args: Record<string, unknown> = {}): Promise<T> => {
    calls.push({ op, args });
    if (op === "siteHashes") return (await handlerOf(site.siteHashes)(ctx, args)) as T;
    if (op === "siteUpsertBatch") return (await handlerOf(site.siteUpsertBatch)(ctx, args)) as T;
    if (op === "sitePrune") return (await handlerOf(site.sitePrune)(ctx, args)) as T;
    throw new Error(`Unexpected op: ${op}`);
  }) as RpcClient;
  rpc.endpoint = "/mirror";
  rpc.site = "http://127.0.0.1:3211";

  return { rpc, ctx, tables, calls };
}

test("parseOnlySelection and assertEnrichmentTable strictly scope to the 4 enrichment tables", () => {
  const full = parseOnlySelection(undefined);
  expect([...full.tables]).toEqual([...ENRICHMENT_TABLES]);
  expect(full.translationLangs).toEqual([...TRANSLATION_LANGS]);

  const subset = parseOnlySelection("siteTranslations:es,siteTranslations:zh,trialSites");
  expect([...subset.tables]).toEqual(["siteTranslations", "trialSites"]);
  expect(subset.translationLangs).toEqual(["es", "zh"]);

  const allTrans = parseOnlySelection("siteTranslations,siteTranslations:fr");
  expect([...allTrans.tables]).toEqual(["siteTranslations"]);
  expect(allTrans.translationLangs).toEqual([...TRANSLATION_LANGS]);

  expect(() => assertEnrichmentTable("siteContent")).toThrow("Disallowed table");
  expect(() => parseOnlySelection("siteContent")).toThrow("Disallowed table");
  expect(() => parseOnlySelection("rareDossiers")).toThrow("Disallowed table");
  expect(() => parseOnlySelection("siteTranslations:xx")).toThrow("Unknown translation language");
  expect(() => parseOnlySelection(", ,")).toThrow("empty selection");
});

test("buildTranslationRows attaches reviewed flags and deterministic sha256 per language", () => {
  const emptyLangs = Object.fromEntries(TRANSLATION_LANGS.map(l => [l, {}])) as Record<
    (typeof TRANSLATION_LANGS)[number],
    Record<string, string>
  >;
  const built = buildTranslationRows(
    {
      ...emptyLangs,
      es: { tnbc: "Cáncer de mama triple negativo.", nsclc: "Cáncer de pulmón." },
      fr: { tnbc: "Cancer du sein triple négatif." },
    },
    {
      tnbc: [{ lang: "es" }],
    },
  );

  expect(built.es.map(r => r.entityId)).toEqual(["nsclc", "tnbc"]);
  expect(built.es[0].reviewed).toBeUndefined();
  expect(built.es[1].reviewed).toBe(true);
  expect(built.fr[0].reviewed).toBeUndefined();

  // Changing review status changes sha256
  const unreviewed = buildTranslationRows({ ...emptyLangs, es: { tnbc: "Cáncer de mama triple negativo." } }, {});
  expect(unreviewed.es[0].sha256).not.toBe(built.es[1].sha256);
});

test("buildSimpleSummaryRows and buildTrialSiteRows compute sorted keys, countries, and site counts", () => {
  const simpleRows = buildSimpleSummaryRows({ z: "Z text", a: "A text" });
  expect(simpleRows.map(r => r.entityId)).toEqual(["a", "z"]);
  expect(simpleRows[0].sha256).toHaveLength(64);

  const trialRows = buildTrialSiteRows({
    NCT00002: {
      sha: "abc123",
      countries: {
        US: [
          ["Boston", 3],
          ["New York", 2],
        ],
        CA: [["Toronto", 1]],
      },
      institutions: { "dana-farber": ["Dana-Farber Cancer Institute"] },
    },
  });
  expect(trialRows).toHaveLength(1);
  expect(trialRows[0].trialId).toBe("NCT00002");
  expect(trialRows[0].countries).toEqual(["CA", "US"]);
  expect(trialRows[0].siteCount).toBe(6);
  expect(JSON.parse(trialRows[0].payloadJson)).toEqual({
    countries: {
      CA: [["Toronto", 1]],
      US: [
        ["Boston", 3],
        ["New York", 2],
      ],
    },
    institutions: { "dana-farber": ["Dana-Farber Cancer Institute"] },
    sha: "abc123",
  });
});

test("buildTargetEnrichmentRows merges all 6 enrichment maps into unified rows per entity ID", () => {
  const rows = buildTargetEnrichmentRows({
    hpa: {
      her2: {
        version: "25.1",
        licence: "CC BY-SA 3.0",
        genes: [
          {
            symbol: "ERBB2",
            ensembl: "ENSG00000141736",
            proteinClass: ["Cancer-related genes"],
            rnaTissue: { specificity: "Low", distribution: "Detected in all", enriched: [] },
            rnaCancer: { specificity: "Low", distribution: "Detected in all", enriched: [] },
            bloodLineage: { specificity: "Not detected", distribution: "Not detected", enriched: [] },
            normalHigh: [],
            normalMedium: [],
            cancers: [],
          },
        ],
      },
    },
    xrefs: {
      her2: { genes: [{ symbol: "ERBB2", name: "erb-b2", hgnc: "HGNC:3430" }] },
    },
    structures: {
      trastuzumab: [{ label: "Trastuzumab", source: "pdb", query: "1N8Z" }],
    },
    wikidataIds: {
      her2: "Q411576",
      trastuzumab: "Q411577",
    },
    cellLines: {
      A549: { cellosaurus: "CVCL_0023", depmap: "ACH-000681" },
    },
    assays: {
      "pdl1-22c3": "dako-pd-l1-22c3-pharmdx",
    },
  });

  expect(rows.map(r => r.targetId)).toEqual(["A549", "her2", "pdl1-22c3", "trastuzumab"]);

  const her2 = rows.find(r => r.targetId === "her2")!;
  expect(her2.wikidataId).toBe("Q411576");
  const her2Payload = JSON.parse(her2.payloadJson);
  expect(Object.keys(her2Payload).sort()).toEqual(["hpa", "wikidataId", "xrefs"]);

  const cell = rows.find(r => r.targetId === "A549")!;
  expect(cell.wikidataId).toBeUndefined();
  expect(JSON.parse(cell.payloadJson)).toEqual({ cellLine: { cellosaurus: "CVCL_0023", depmap: "ACH-000681" } });

  const assay = rows.find(r => r.targetId === "pdl1-22c3")!;
  expect(JSON.parse(assay.payloadJson)).toEqual({ assays: "dako-pd-l1-22c3-pharmdx" });

  const drug = rows.find(r => r.targetId === "trastuzumab")!;
  expect(drug.wikidataId).toBe("Q411577");
  expect(JSON.parse(drug.payloadJson)).toEqual({
    structure: [{ label: "Trastuzumab", query: "1N8Z", source: "pdb" }],
    wikidataId: "Q411577",
  });
});

test("runSync and runStatus are idempotent, scope siteTranslations by lang, update changed rows, and prune stale keys", async () => {
  const { rpc, ctx, tables, calls } = createSiteMockRpc();

  // Seed an unrelated table (`siteContent`) to verify strict disjointness.
  await handlerOf(site.siteUpsertBatch)(ctx, {
    table: "siteContent",
    rows: [{ slug: "keep-me", category: "guides", itemCount: 1, sha256: "keep", payloadJson: "{}" }],
  });

  const emptyLangs = Object.fromEntries(TRANSLATION_LANGS.map(l => [l, []])) as Record<
    (typeof TRANSLATION_LANGS)[number],
    SiteTranslationRow[]
  >;
  const initialDataset = {
    translationsByLang: {
      ...emptyLangs,
      es: buildTranslationRows(
        {
          ...(Object.fromEntries(TRANSLATION_LANGS.map(l => [l, {}])) as Record<
            (typeof TRANSLATION_LANGS)[number],
            Record<string, string>
          >),
          es: { her2: "Receptor HER2.", stale: "Para borrar." },
        },
        { her2: [{ lang: "es" }] },
      ).es,
      fr: buildTranslationRows(
        {
          ...(Object.fromEntries(TRANSLATION_LANGS.map(l => [l, {}])) as Record<
            (typeof TRANSLATION_LANGS)[number],
            Record<string, string>
          >),
          fr: { her2: "Récepteur HER2." },
        },
        {},
      ).fr,
    },
    simpleSummaries: buildSimpleSummaryRows({ her2: "A growth signal receptor.", old: "Old summary." }),
    trialSites: buildTrialSiteRows({
      NCT100: { sha: "s1", countries: { US: [["Boston", 2]] } },
    }),
    targetEnrichments: buildTargetEnrichmentRows({
      hpa: {},
      xrefs: { her2: { genes: [{ symbol: "ERBB2", name: "erb-b2", hgnc: "HGNC:3430" }] } },
      structures: {},
      wikidataIds: { her2: "Q411576" },
      cellLines: {},
      assays: {},
    }),
  };

  const selection = parseOnlySelection(undefined);

  // 1. Initial sync inserts everything
  const first = await runSync(rpc, initialDataset, selection, { workers: 4, dryRun: false });
  expect(first.ok).toBe(true);
  expect(first.tables.siteTranslations?.inserted).toBe(3);
  expect(first.tables.siteSimpleSummaries?.inserted).toBe(2);
  expect(first.tables.trialSites?.inserted).toBe(1);
  expect(first.tables.targetEnrichments?.inserted).toBe(1);

  // Verify siteTranslations queried siteHashes with lang filters
  const transHashCalls = calls.filter(c => c.op === "siteHashes" && c.args.table === "siteTranslations");
  expect(transHashCalls.map(c => c.args.lang)).toEqual([...TRANSLATION_LANGS]);

  // 2. Status reports 100% in sync
  const status1 = await runStatus(rpc, initialDataset, selection);
  expect(status1.ok).toBe(true);
  expect(status1.tables.siteTranslations).toMatchObject({ local: 3, remote: 3, inSync: 3, missing: 0, changed: 0, stale: 0 });
  expect(status1.translationsByLang?.es).toMatchObject({ local: 2, remote: 2, inSync: 2 });
  expect(status1.translationsByLang?.fr).toMatchObject({ local: 1, remote: 1, inSync: 1 });

  // 3. Re-running with identical data performs zero writes
  calls.length = 0;
  const second = await runSync(rpc, initialDataset, selection, { workers: 4, dryRun: false });
  expect(second.tables.siteTranslations).toMatchObject({ inserted: 0, updated: 0, unchanged: 3, pruned: 0 });
  expect(second.tables.siteSimpleSummaries).toMatchObject({ inserted: 0, updated: 0, unchanged: 2, pruned: 0 });
  expect(second.tables.trialSites).toMatchObject({ inserted: 0, updated: 0, unchanged: 1, pruned: 0 });
  expect(second.tables.targetEnrichments).toMatchObject({ inserted: 0, updated: 0, unchanged: 1, pruned: 0 });
  expect(calls.filter(c => c.op === "siteUpsertBatch" || c.op === "sitePrune")).toHaveLength(0);

  // 4. Modify rows (clear reviewed & wikidataId, update text, remove stale rows)
  const updatedDataset = {
    translationsByLang: {
      ...emptyLangs,
      es: buildTranslationRows(
        {
          ...(Object.fromEntries(TRANSLATION_LANGS.map(l => [l, {}])) as Record<
            (typeof TRANSLATION_LANGS)[number],
            Record<string, string>
          >),
          es: { her2: "Receptor HER2 actualizado." },
        },
        {},
      ).es,
      fr: initialDataset.translationsByLang.fr,
    },
    simpleSummaries: buildSimpleSummaryRows({ her2: "A growth signal receptor." }),
    trialSites: buildTrialSiteRows({
      NCT100: { sha: "s2", countries: { US: [["Boston", 4]], GB: [["London", 1]] } },
    }),
    targetEnrichments: buildTargetEnrichmentRows({
      hpa: {},
      xrefs: { her2: { genes: [{ symbol: "ERBB2", name: "erb-b2", hgnc: "HGNC:3430" }] } },
      structures: {},
      wikidataIds: {},
      cellLines: {},
      assays: {},
    }),
  };

  const third = await runSync(rpc, updatedDataset, selection, { workers: 4, dryRun: false });
  expect(third.tables.siteTranslations).toMatchObject({ inserted: 0, updated: 1, unchanged: 1, pruned: 1 });
  expect(third.tables.siteSimpleSummaries).toMatchObject({ inserted: 0, updated: 0, unchanged: 1, pruned: 1 });
  expect(third.tables.trialSites).toMatchObject({ inserted: 0, updated: 1, unchanged: 0, pruned: 0 });
  expect(third.tables.targetEnrichments).toMatchObject({ inserted: 0, updated: 1, unchanged: 0, pruned: 0 });

  // Verify getEntityExtras reflects cleared optionals and updated payloads
  const her2Extras = (await handlerOf(site.getEntityExtras)(ctx, { entityId: "her2", lang: "es" })) as {
    simpleSummary: { text: string } | null;
    translation: { text: string; reviewed: boolean } | null;
    targetEnrichment: { wikidataId: string | null; payload: { xrefs?: { genes: unknown[] } } } | null;
  };
  expect(her2Extras.simpleSummary?.text).toBe("A growth signal receptor.");
  expect(her2Extras.translation).toMatchObject({ text: "Receptor HER2 actualizado.", reviewed: false });
  expect(her2Extras.targetEnrichment?.wikidataId).toBeNull();
  expect(her2Extras.targetEnrichment?.payload.xrefs?.genes).toHaveLength(1);

  const trialExtras = (await handlerOf(site.getEntityExtras)(ctx, { entityId: "NCT100" })) as {
    trialSites: { countries: string[]; siteCount: number } | null;
  };
  expect(trialExtras.trialSites).toMatchObject({ countries: ["GB", "US"], siteCount: 5 });

  // Verify `siteContent` was completely untouched!
  expect(tables.get("siteContent")).toHaveLength(1);
  expect(tables.get("siteContent")![0].slug).toBe("keep-me");
});

test("syncSiteTable enforces batch size and byte limits", async () => {
  const { rpc, calls } = createSiteMockRpc();
  const manySummaries: SiteSimpleSummaryRow[] = Array.from({ length: 850 }, (_, i) => ({
    entityId: `e-${String(i).padStart(4, "0")}`,
    text: `Plain summary for entity ${i}`,
    sha256: `sha-${i}`,
  }));

  const stats = await syncSiteTable(rpc, {
    table: "siteSimpleSummaries",
    rows: manySummaries,
    keyOf: r => r.entityId,
    workers: 4,
    dryRun: false,
  });

  expect(stats.batches).toBe(3); // 400 + 400 + 50
  expect(stats.maxBatchItems).toBeLessThanOrEqual(TABLE_BATCH_LIMITS.siteSimpleSummaries.maxItems);
  expect(stats.maxBatchBytes).toBeLessThanOrEqual(MAX_BATCH_BYTES);
  expect(stats.inserted).toBe(850);

  const upsertCalls = calls.filter(c => c.op === "siteUpsertBatch");
  expect(upsertCalls).toHaveLength(3);
  for (const call of upsertCalls) {
    const rows = call.args.rows as unknown[];
    expect(rows.length).toBeLessThanOrEqual(400);
    expect(Buffer.byteLength(JSON.stringify(rows), "utf8")).toBeLessThanOrEqual(MAX_BATCH_BYTES);
  }
});

test("live src/data/ dataset loads cleanly with expected counts, zero duplicates, and all 4 target-xrefs files merged", async () => {
  const selection = parseOnlySelection(undefined);
  const dataset = await loadEnrichmentDataset(selection);

  const dry = await runSync(null, dataset, selection, { workers: 4, dryRun: true });
  expect(dry.ok).toBe(true);
  expect(dry.dryRun).toBe(true);

  expect(dry.tables.siteTranslations!.desired).toBeGreaterThan(50_000);
  expect(dry.tables.siteSimpleSummaries!.desired).toBeGreaterThan(10_000);
  expect(dry.tables.trialSites!.desired).toBeGreaterThan(2_500);
  expect(dry.tables.targetEnrichments!.desired).toBeGreaterThan(3_000);

  // Batch limits respected on real corpus
  for (const table of ENRICHMENT_TABLES) {
    const stats = dry.tables[table]!;
    expect(stats.maxBatchItems).toBeLessThanOrEqual(TABLE_BATCH_LIMITS[table].maxItems);
    expect(stats.maxBatchBytes).toBeLessThanOrEqual(MAX_BATCH_BYTES);
  }

  // Spot-check that all 4 target-xrefs files + other enrichment maps are represented
  const teById = new Map<string, TargetEnrichmentRow>(
    dataset.targetEnrichments!.map(r => [r.targetId, r]),
  );
  expect(teById.has("her2")).toBe(true); // target-xrefs.ts + HPA
  expect(teById.has("ctnnb1")).toBe(true); // target-xrefs-genes.ts
  expect(teById.has("grb7")).toBe(true); // target-xrefs-cansim.ts
  expect(teById.has("tap1")).toBe(true); // target-xrefs-education.ts
  expect(teById.has("trastuzumab")).toBe(true); // structures.ts + wikidata-ids.ts
  expect(teById.has("A549")).toBe(true); // cell-line-ids.ts
  expect(teById.has("pdl1-22c3")).toBe(true); // assay-records.ts

  const her2Payload = JSON.parse(teById.get("her2")!.payloadJson);
  expect(her2Payload.hpa?.genes?.length).toBeGreaterThan(0);
  expect(her2Payload.xrefs?.genes?.length).toBeGreaterThan(0);

  // Spot-check trialSites shape
  const sampleTrial: TrialSiteRow = dataset.trialSites![0];
  expect(sampleTrial.trialId).toMatch(/^NCT\d+/);
  expect(sampleTrial.countries.length).toBeGreaterThan(0);
  expect(sampleTrial.siteCount).toBeGreaterThan(0);
});
