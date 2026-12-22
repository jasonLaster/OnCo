import { expect, test } from "bun:test";
import { getFunctionName } from "convex/server";
import router from "../convex/http.js";
import schema from "../convex/schema.js";
import * as site from "../convex/site.js";
import { siteTables } from "../convex/siteSchema.js";

function handlerOf(fn: unknown) {
  return (fn as { _handler: (ctx: unknown, args: unknown) => Promise<unknown> })._handler;
}

type Doc = Record<string, unknown> & { _id: string };

function createMockDb() {
  const tables = new Map<string, Doc[]>();
  const indexCalls: Array<{ table: string; index: string; filters: Record<string, unknown> }> = [];
  const paginateCalls: Array<{ table: string; opts: Record<string, unknown> }> = [];
  let seq = 0;

  const listOf = (table: string) => {
    let rows = tables.get(table);
    if (!rows) {
      rows = [];
      tables.set(table, rows);
    }
    return rows;
  };

  function makeQuery(table: string, initialRows: Doc[], indexName?: string) {
    let working = [...initialRows];
    const queryObj = {
      withIndex(index: string, cb?: (q: { eq: (field: string, value: unknown) => unknown }) => unknown) {
        const filters: Record<string, unknown> = {};
        const builder = {
          eq(field: string, value: unknown) {
            filters[field] = value;
            return builder;
          },
        };
        if (cb) cb(builder);
        indexCalls.push({ table, index, filters });
        working = working.filter(doc => Object.entries(filters).every(([k, v]) => doc[k] === v));
        return makeQuery(table, working, index);
      },
      withSearchIndex(
        index: string,
        cb: (q: {
          search: (field: string, text: string) => unknown;
          eq: (field: string, value: unknown) => unknown;
        }) => unknown,
      ) {
        const filters: Record<string, unknown> = {};
        let searchField = "";
        let searchQuery = "";
        const builder = {
          search(field: string, text: string) {
            searchField = field;
            searchQuery = text.toLowerCase();
            return builder;
          },
          eq(field: string, value: unknown) {
            filters[field] = value;
            return builder;
          },
        };
        cb(builder);
        indexCalls.push({ table, index, filters: { ...filters, [searchField]: searchQuery } });
        const terms = searchQuery.split(/\s+/).filter(Boolean);
        working = working.filter(doc => {
          const hay = String(doc[searchField] ?? "").toLowerCase();
          return (
            terms.every(t => hay.includes(t)) &&
            Object.entries(filters).every(([k, v]) => doc[k] === v)
          );
        });
        return makeQuery(table, working, index);
      },
      filter(cb: (f: { field: (name: string) => string; eq: (a: string, b: unknown) => (d: Doc) => boolean }) => (d: Doc) => boolean) {
        const pred = cb({
          field: name => name,
          eq: (name, value) => doc => doc[name] === value,
        });
        working = working.filter(pred);
        return makeQuery(table, working, indexName);
      },
      async unique() {
        if (working.length > 1) throw Error(`Expected unique row in ${table}`);
        return working[0] ?? null;
      },
      async take(n: number) {
        return working.slice(0, n);
      },
      async paginate(opts: { cursor: string | null; numItems: number; maximumBytesRead?: number }) {
        paginateCalls.push({ table, opts });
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
    return queryObj;
  }

  const ctx = {
    db: {
      query(table: string) {
        return makeQuery(table, listOf(table));
      },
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
        throw Error("Row not found: " + id);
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

  return { ctx, tables, indexCalls, paginateCalls };
}

test("all 11 additive site tables are registered in schema without disturbing existing tables", () => {
  const expected = [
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
  ];
  expect(Object.keys(siteTables)).toEqual(expected);
  expect(site.SITE_TABLE_NAMES).toEqual(expected);
  const schemaTables = (schema as unknown as { tables: Record<string, unknown> }).tables;
  for (const name of expected) {
    expect(schemaTables[name]).toBeDefined();
  }
  // Core evidence & explorer tables remain intact.
  for (const existing of ["heads", "bodies", "dataEditions", "explorerEntities", "explorerArticles"]) {
    expect(schemaTables[existing]).toBeDefined();
  }
});

test("siteUpsertBatch handles insert, unchanged, update (clearing omitted optionals), and sitePrune across all 9 tables", async () => {
  const { ctx, tables } = createMockDb();
  const upsert = handlerOf(site.siteUpsertBatch);
  const hashes = handlerOf(site.siteHashes);
  const prune = handlerOf(site.sitePrune);

  const fixtures: Array<{ table: string; row: Record<string, unknown>; updated: Record<string, unknown>; key: string }> = [
    {
      table: "paperResultReviews",
      row: { pmid: "12345678", decisionCount: 2, sha256: "h1", payloadJson: '{"ok":true}' },
      updated: { pmid: "12345678", decisionCount: 3, sha256: "h2", payloadJson: '{"ok":false}' },
      key: "12345678",
    },
    {
      table: "enrolmentEnvelopes",
      row: { key: "w1:nct1", wave: "w1", trial: "NCT001", sha256: "h1", payloadJson: "{}" },
      updated: { key: "w1:nct1", wave: "w1", sha256: "h2", payloadJson: '{"v":2}' },
      key: "w1:nct1",
    },
    {
      table: "regulatoryRecords",
      row: { recordId: "fda-1", agency: "FDA", drug: "drug-a", cancer: "breast", sha256: "h1", payloadJson: "{}" },
      updated: { recordId: "fda-1", agency: "FDA", sha256: "h2", payloadJson: '{"v":2}' },
      key: "fda-1",
    },
    {
      table: "rareDossiers",
      row: {
        slug: "synovial-sarcoma",
        name: "Synovial Sarcoma",
        sourceKind: "hand",
        orpha: "ORPHA:3273",
        hub: "sarcoma",
        hasSignoff: true,
        surveillanceCount: 4,
        searchText: "synovial sarcoma ss18",
        sha256: "h1",
        payloadJson: '{"slug":"synovial-sarcoma"}',
      },
      updated: {
        slug: "synovial-sarcoma",
        name: "Synovial Sarcoma Updated",
        sourceKind: "hand",
        hub: "sarcoma",
        hasSignoff: false,
        surveillanceCount: 5,
        searchText: "synovial sarcoma updated",
        sha256: "h2",
        payloadJson: '{"slug":"synovial-sarcoma","v":2}',
      },
      key: "synovial-sarcoma",
    },
    {
      table: "siteTranslations",
      row: { entityId: "paper:123", lang: "es", text: "Resumen", reviewed: true, sha256: "h1" },
      updated: { entityId: "paper:123", lang: "es", text: "Resumen actualizado", sha256: "h2" },
      key: "es:paper:123",
    },
    {
      table: "siteSimpleSummaries",
      row: { entityId: "cancer-nsclc", text: "Simple summary", sha256: "h1" },
      updated: { entityId: "cancer-nsclc", text: "Updated summary", sha256: "h2" },
      key: "cancer-nsclc",
    },
    {
      table: "trialSites",
      row: { trialId: "NCT00001", countries: ["US", "UK"], siteCount: 12, sha256: "h1", payloadJson: "[]" },
      updated: { trialId: "NCT00001", countries: ["US"], siteCount: 5, sha256: "h2", payloadJson: "[1]" },
      key: "NCT00001",
    },
    {
      table: "targetEnrichments",
      row: { targetId: "target-egfr", wikidataId: "Q419256", sha256: "h1", payloadJson: "{}" },
      updated: { targetId: "target-egfr", sha256: "h2", payloadJson: '{"v":2}' },
      key: "target-egfr",
    },
    {
      table: "siteContent",
      row: { slug: "faq-trials", category: "guides", itemCount: 8, sha256: "h1", payloadJson: "[]" },
      updated: { slug: "faq-trials", category: "guides", itemCount: 9, sha256: "h2", payloadJson: "[1]" },
      key: "faq-trials",
    },
  ];

  for (const { table, row, updated, key } of fixtures) {
    expect(await upsert(ctx, { table, rows: [row] })).toEqual({ inserted: 1, updated: 0, unchanged: 0 });
    expect(await upsert(ctx, { table, rows: [row] })).toEqual({ inserted: 0, updated: 0, unchanged: 1 });
    expect(await upsert(ctx, { table, rows: [updated] })).toEqual({ inserted: 0, updated: 1, unchanged: 0 });

    const page = (await hashes(ctx, { table })) as { rows: Array<{ key: string; sha256: string }>; isDone: boolean };
    expect(page.isDone).toBe(true);
    expect(page.rows).toEqual([{ key, sha256: "h2" }]);
  }

  // Omitted optional field (`trial`, `orpha`, `reviewed`, `wikidataId`) was cleared on patch.
  expect(tables.get("enrolmentEnvelopes")![0].trial).toBeUndefined();
  expect(tables.get("rareDossiers")![0].orpha).toBeUndefined();
  expect(tables.get("siteTranslations")![0].reviewed).toBeUndefined();
  expect(tables.get("targetEnrichments")![0].wikidataId).toBeUndefined();

  // Prune all 9 tables including composite key with colon in entityId.
  for (const { table, key } of fixtures) {
    expect(await prune(ctx, { table, keys: [key, "missing:key"] })).toEqual({ deleted: 1 });
    expect(tables.get(table)).toHaveLength(0);
  }
});

test("siteHashes enforces maximumBytesRead, clamps numItems <= 500, and uses scoped indexes", async () => {
  const { ctx, indexCalls, paginateCalls } = createMockDb();
  const upsert = handlerOf(site.siteUpsertBatch);
  const hashes = handlerOf(site.siteHashes);

  await upsert(ctx, {
    table: "siteContent",
    rows: [
      { slug: "a", category: "guides", itemCount: 1, sha256: "s1", payloadJson: "{}" },
      { slug: "b", category: "about", itemCount: 1, sha256: "s2", payloadJson: "{}" },
    ],
  });
  await upsert(ctx, {
    table: "siteTranslations",
    rows: [
      { entityId: "e1", lang: "es", text: "hola", sha256: "t1" },
      { entityId: "e1", lang: "fr", text: "bonjour", sha256: "t2" },
    ],
  });
  await upsert(ctx, {
    table: "enrolmentEnvelopes",
    rows: [
      { key: "k1", wave: "wave-1", sha256: "w1", payloadJson: "{}" },
      { key: "k2", wave: "wave-2", sha256: "w2", payloadJson: "{}" },
    ],
  });

  indexCalls.length = 0;
  paginateCalls.length = 0;

  const byCategory = (await hashes(ctx, { table: "siteContent", category: "guides", numItems: 9999 })) as {
    rows: Array<{ key: string; sha256: string }>;
  };
  expect(byCategory.rows).toEqual([{ key: "a", sha256: "s1" }]);
  expect(indexCalls.at(-1)).toEqual({ table: "siteContent", index: "by_category", filters: { category: "guides" } });
  expect(paginateCalls.at(-1)?.opts).toEqual({ cursor: null, numItems: 500, maximumBytesRead: 6_000_000 });

  const byLang = (await hashes(ctx, { table: "siteTranslations", lang: "es" })) as {
    rows: Array<{ key: string; sha256: string }>;
  };
  expect(byLang.rows).toEqual([{ key: "es:e1", sha256: "t1" }]);
  expect(indexCalls.at(-1)).toEqual({ table: "siteTranslations", index: "by_lang_entity", filters: { lang: "es" } });

  const byWave = (await hashes(ctx, { table: "enrolmentEnvelopes", wave: "wave-2" })) as {
    rows: Array<{ key: string; sha256: string }>;
  };
  expect(byWave.rows).toEqual([{ key: "k2", sha256: "w2" }]);
  expect(indexCalls.at(-1)).toEqual({ table: "enrolmentEnvelopes", index: "by_wave", filters: { wave: "wave-2" } });

  await expect(hashes(ctx, { table: "unknownTable" })).rejects.toThrow("Unknown site table");
  await expect(hashes(ctx, { table: "rareDossiers", category: "x" })).rejects.toThrow("only supported for siteContent");
  await expect(hashes(ctx, { table: "rareDossiers", lang: "es" })).rejects.toThrow("only supported for siteTranslations");
  await expect(hashes(ctx, { table: "rareDossiers", wave: "w1" })).rejects.toThrow("only supported for enrolmentEnvelopes");
});

test("siteUpsertBatch and sitePrune reject unknown tables, oversized batches, and malformed keys", async () => {
  const { ctx } = createMockDb();
  const upsert = handlerOf(site.siteUpsertBatch);
  const prune = handlerOf(site.sitePrune);

  await expect(upsert(ctx, { table: "heads", rows: [] })).rejects.toThrow("Unknown site table");
  await expect(prune(ctx, { table: "explorerEntities", keys: [] })).rejects.toThrow("Unknown site table");
  await expect(
    upsert(ctx, {
      table: "siteSimpleSummaries",
      rows: Array.from({ length: 501 }, (_, i) => ({ entityId: `e${i}`, text: "x", sha256: "h" })),
    }),
  ).rejects.toThrow("Batch too large");
  await expect(
    prune(ctx, { table: "siteSimpleSummaries", keys: Array.from({ length: 501 }, (_, i) => `e${i}`) }),
  ).rejects.toThrow("Prune batch too large");
  await expect(prune(ctx, { table: "siteTranslations", keys: ["no-colon"] })).rejects.toThrow("Invalid translation key");
  await expect(
    upsert(ctx, { table: "rareDossiers", rows: [{ slug: "x", name: "X", sourceKind: "bad", hasSignoff: true, surveillanceCount: 0, searchText: "", sha256: "h", payloadJson: "{}" }] }),
  ).rejects.toThrow("Invalid sourceKind");
});

test("public read queries return indexed, bounded results across all site tables", async () => {
  const { ctx, indexCalls } = createMockDb();
  const upsert = handlerOf(site.siteUpsertBatch);

  await upsert(ctx, {
    table: "rareDossiers",
    rows: [
      {
        slug: "chordoma",
        name: "Chordoma",
        sourceKind: "hand",
        orpha: "ORPHA:178",
        hub: "sarcoma",
        hasSignoff: true,
        surveillanceCount: 3,
        searchText: "chordoma brachyury skull base",
        sha256: "r1",
        payloadJson: '{"summary":"Chordoma dossier"}',
      },
      {
        slug: "epithelioid-sarcoma",
        name: "Epithelioid Sarcoma",
        sourceKind: "generated",
        hub: "sarcoma",
        hasSignoff: false,
        surveillanceCount: 1,
        searchText: "epithelioid sarcoma ini1",
        sha256: "r2",
        payloadJson: '{"summary":"ES dossier"}',
      },
    ],
  });
  await upsert(ctx, {
    table: "paperResultReviews",
    rows: [{ pmid: "39000001", decisionCount: 4, sha256: "p1", payloadJson: '{"decisions":[1,2,3,4]}' }],
  });
  await upsert(ctx, {
    table: "enrolmentEnvelopes",
    rows: [
      { key: "w1:a", wave: "w1", trial: "NCT100", sha256: "e1", payloadJson: '{"n":100}' },
      { key: "w2:b", wave: "w2", trial: "NCT200", sha256: "e2", payloadJson: '{"n":200}' },
    ],
  });
  await upsert(ctx, {
    table: "regulatoryRecords",
    rows: [
      { recordId: "fda-1", agency: "FDA", drug: "osimertinib", cancer: "nsclc", sha256: "reg1", payloadJson: '{"year":2024}' },
      { recordId: "ema-1", agency: "EMA", drug: "osimertinib", cancer: "nsclc", sha256: "reg2", payloadJson: '{"year":2024}' },
    ],
  });
  await upsert(ctx, {
    table: "siteContent",
    rows: [
      { slug: "glossary", category: "reference", itemCount: 50, sha256: "c1", payloadJson: '{"items":[]}' },
      { slug: "about", category: "pages", itemCount: 1, sha256: "c2", payloadJson: '{"title":"About"}' },
    ],
  });
  await upsert(ctx, {
    table: "siteSimpleSummaries",
    rows: [{ entityId: "NCT100", text: "Plain-language trial summary", sha256: "ss1" }],
  });
  await upsert(ctx, {
    table: "siteTranslations",
    rows: [{ entityId: "NCT100", lang: "es", text: "Resumen del ensayo", reviewed: true, sha256: "tr1" }],
  });
  await upsert(ctx, {
    table: "trialSites",
    rows: [{ trialId: "NCT100", countries: ["US", "CA"], siteCount: 20, sha256: "ts1", payloadJson: '{"sites":20}' }],
  });
  await upsert(ctx, {
    table: "targetEnrichments",
    rows: [{ targetId: "target-her2", wikidataId: "Q411576", sha256: "te1", payloadJson: '{"gene":"ERBB2"}' }],
  });

  // getRareDossier
  expect(await handlerOf(site.getRareDossier)(ctx, { slug: "chordoma" })).toMatchObject({
    slug: "chordoma",
    orpha: "ORPHA:178",
    payload: { summary: "Chordoma dossier" },
  });
  expect(await handlerOf(site.getRareDossier)(ctx, { slug: "missing" })).toBeNull();

  // searchRareDossiers (search index + browse filters)
  const searched = (await handlerOf(site.searchRareDossiers)(ctx, { q: "brachyury", hub: "sarcoma", hasSignoff: true })) as {
    items: Array<{ slug: string }>;
  };
  expect(searched.items.map(i => i.slug)).toEqual(["chordoma"]);
  expect(searched.items[0]).not.toHaveProperty("payloadJson");

  const byHub = (await handlerOf(site.searchRareDossiers)(ctx, { hub: "sarcoma", sourceKind: "generated" })) as {
    items: Array<{ slug: string }>;
  };
  expect(byHub.items.map(i => i.slug)).toEqual(["epithelioid-sarcoma"]);

  // getPaperResultReview
  expect(await handlerOf(site.getPaperResultReview)(ctx, { pmid: "39000001" })).toEqual({
    pmid: "39000001",
    decisionCount: 4,
    sha256: "p1",
    payload: { decisions: [1, 2, 3, 4] },
  });
  expect(await handlerOf(site.getPaperResultReview)(ctx, { pmid: "0" })).toBeNull();

  // listEnrolmentEnvelopes
  const envByTrial = (await handlerOf(site.listEnrolmentEnvelopes)(ctx, { trial: "NCT100" })) as {
    items: Array<{ key: string }>;
    isDone: boolean;
  };
  expect(envByTrial.items.map(i => i.key)).toEqual(["w1:a"]);
  expect(envByTrial.isDone).toBe(true);

  const envByWave = (await handlerOf(site.listEnrolmentEnvelopes)(ctx, { wave: "w2" })) as {
    items: Array<{ key: string }>;
  };
  expect(envByWave.items.map(i => i.key)).toEqual(["w2:b"]);

  // listRegulatoryRecords
  const fda = (await handlerOf(site.listRegulatoryRecords)(ctx, { agency: "FDA" })) as {
    items: Array<{ recordId: string; agency: string }>;
  };
  expect(fda.items.map(i => i.recordId)).toEqual(["fda-1"]);

  // getSiteContent & listSiteContent
  expect(await handlerOf(site.getSiteContent)(ctx, { slug: "glossary" })).toMatchObject({
    slug: "glossary",
    category: "reference",
    itemCount: 50,
    payload: { items: [] },
  });
  const refList = (await handlerOf(site.listSiteContent)(ctx, { category: "reference" })) as {
    items: Array<{ slug: string }>;
  };
  expect(refList.items.map(i => i.slug)).toEqual(["glossary"]);

  // getEntityExtras (parallel indexed lookups)
  indexCalls.length = 0;
  const extras = await handlerOf(site.getEntityExtras)(ctx, { entityId: "NCT100", lang: "es" });
  expect(extras).toEqual({
    entityId: "NCT100",
    lang: "es",
    simpleSummary: { text: "Plain-language trial summary", sha256: "ss1" },
    translation: { lang: "es", text: "Resumen del ensayo", reviewed: true, sha256: "tr1" },
    trialSites: { trialId: "NCT100", countries: ["US", "CA"], siteCount: 20, sha256: "ts1", payload: { sites: 20 } },
    targetEnrichment: null,
  });
  expect(indexCalls.map(c => `${c.table}:${c.index}`).sort()).toEqual([
    "siteSimpleSummaries:by_entity_id",
    "siteTranslations:by_entity_lang",
    "targetEnrichments:by_target_id",
    "trialSites:by_trial_id",
  ]);

  // getEntityExtras without lang skips siteTranslations query
  indexCalls.length = 0;
  const targetExtras = await handlerOf(site.getEntityExtras)(ctx, { entityId: "target-her2" });
  expect(targetExtras).toMatchObject({
    entityId: "target-her2",
    lang: null,
    translation: null,
    targetEnrichment: { targetId: "target-her2", wikidataId: "Q411576", payload: { gene: "ERBB2" } },
  });
  expect(indexCalls.some(c => c.table === "siteTranslations")).toBe(false);
});

test("/mirror dispatches site ops only with ONCO_MIRROR_TOKEN and blocks unauthenticated and ONCO_OPS_TOKEN callers", async () => {
  const oldMirror = process.env.ONCO_MIRROR_TOKEN;
  const oldOps = process.env.ONCO_OPS_TOKEN;
  const handler = handlerOf(router.lookup("/mirror", "POST")![0]);
  try {
    process.env.ONCO_MIRROR_TOKEN = "m".repeat(40);
    process.env.ONCO_OPS_TOKEN = "o".repeat(40);
    for (const op of ["siteHashes", "siteUpsertBatch", "sitePrune"]) {
      const run = async (ref: Parameters<typeof getFunctionName>[0]) => getFunctionName(ref);
      const send = (authorization: string) =>
        handler(
          { runQuery: run, runMutation: run },
          new Request("http://localhost/mirror", {
            method: "POST",
            headers: { authorization },
            body: JSON.stringify({ op, args: { table: "siteContent" } }),
          }),
        );
      expect((await send("")).status).toBe(401);
      expect((await send("Bearer " + "z".repeat(40))).status).toBe(401);
      expect((await send("Bearer " + process.env.ONCO_OPS_TOKEN)).status).toBe(403);
      const ok = await send("Bearer " + process.env.ONCO_MIRROR_TOKEN);
      expect(ok.status).toBe(200);
      expect(await ok.json()).toBe("site:" + op);
    }
  } finally {
    if (oldMirror === undefined) delete process.env.ONCO_MIRROR_TOKEN;
    else process.env.ONCO_MIRROR_TOKEN = oldMirror;
    if (oldOps === undefined) delete process.env.ONCO_OPS_TOKEN;
    else process.env.ONCO_OPS_TOKEN = oldOps;
  }
});
