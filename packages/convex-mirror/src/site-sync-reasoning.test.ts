import { describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as site from "../convex/site.js";
import type { RpcClient } from "./client";
import {
  MAX_PAYLOAD_BYTES,
  OWNED_SITE_CONTENT_CATEGORIES,
  assertOwnedSiteContentCategory,
  assertPayloadWithinLimit,
  assertUniqueKeys,
  buildEnrolmentEnvelopeRows,
  buildPaperResultReviewRows,
  buildRegulatoryRecordRows,
  buildSiteContentRows,
  countReviewDecisions,
  diffRows,
  fetchSiteHashes,
  parseCliArgs,
  sanitizeForJson,
  syncReasoningDatasets,
  type ReasoningDatasetBundle,
} from "./site-sync-reasoning";

function handlerOf(fn: unknown) {
  return (fn as { _handler: (ctx: unknown, args: unknown) => Promise<unknown> })._handler;
}

type Doc = Record<string, unknown> & { _id: string };

/**
 * In-memory Convex DB harness wired directly to the real `convex/site.js` handlers
 * (`siteHashes`, `siteUpsertBatch`, `sitePrune`) so tests exercise real schema validation,
 * category-scoped hashing, idempotency, and prune isolation end to end.
 */
function createSiteHarness() {
  const tables = new Map<string, Doc[]>();
  const rpcCalls: Array<{ op: string; args: Record<string, unknown> }> = [];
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
    const queryObj = {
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
      filter(cb: (f: { field: (n: string) => string; eq: (a: string, b: unknown) => (d: Doc) => boolean }) => (d: Doc) => boolean) {
        const pred = cb({ field: n => n, eq: (n, v) => doc => doc[n] === v });
        working = working.filter(pred);
        return makeQuery(table, working);
      },
      async unique() {
        if (working.length > 1) throw Error(`Expected unique row in ${table}`);
        return working[0] ?? null;
      },
      async paginate(opts: { cursor: string | null; numItems: number }) {
        const start = opts.cursor ? Number(opts.cursor) : 0;
        const slice = working.slice(start, start + opts.numItems);
        const next = start + slice.length;
        const isDone = next >= working.length;
        return { page: slice, isDone, continueCursor: isDone ? "" : String(next) };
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

  const hashesHandler = handlerOf(site.siteHashes);
  const upsertHandler = handlerOf(site.siteUpsertBatch);
  const pruneHandler = handlerOf(site.sitePrune);

  const rpc = (async <T = unknown>(op: string, args: Record<string, unknown> = {}): Promise<T> => {
    rpcCalls.push({ op, args });
    if (op === "siteHashes") return (await hashesHandler(ctx, args)) as T;
    if (op === "siteUpsertBatch") return (await upsertHandler(ctx, args)) as T;
    if (op === "sitePrune") return (await pruneHandler(ctx, args)) as T;
    throw Error("Unexpected op: " + op);
  }) as RpcClient;
  rpc.endpoint = "/mirror";
  rpc.site = "http://127.0.0.1:3211";

  return { rpc, tables, rpcCalls, listOf };
}

describe("pure helpers & validation guards", () => {
  test("countReviewDecisions counts groups + endpoints accurately", () => {
    expect(countReviewDecisions({ pmid: "1", groups: { A: {}, B: {} }, endpoints: { OS: {} } })).toBe(3);
    expect(countReviewDecisions({ pmid: "2", groups: { A: {} } })).toBe(1);
    expect(countReviewDecisions({ pmid: "3" })).toBe(0);
  });

  test("sanitizeForJson preserves function sources without throwing", () => {
    const fn = (a: number) => a + 1;
    const cleaned = sanitizeForJson({ ok: true, undef: undefined, nested: [{ derive: fn }] }) as Record<string, unknown>;
    expect(cleaned.ok).toBe(true);
    expect("undef" in cleaned).toBe(false);
    expect((cleaned.nested as Array<{ derive: { __fnSource: string } }>)[0].derive.__fnSource).toContain("=>");
    expect(() => JSON.stringify(cleaned)).not.toThrow();
  });

  test("assertOwnedSiteContentCategory rejects unscoped or foreign categories", () => {
    for (const cat of OWNED_SITE_CONTENT_CATEGORIES) {
      expect(() => assertOwnedSiteContentCategory(cat)).not.toThrow();
    }
    expect(() => assertOwnedSiteContentCategory(undefined)).toThrow("Refusing unscoped");
    expect(() => assertOwnedSiteContentCategory("guides")).toThrow("Refusing unscoped");
    expect(() => assertOwnedSiteContentCategory("glossary")).toThrow("Refusing unscoped");
  });

  test("assertPayloadWithinLimit rejects oversized payloads", () => {
    expect(assertPayloadWithinLimit("small", "{}")).toBe(2);
    const huge = "x".repeat(MAX_PAYLOAD_BYTES);
    expect(() => assertPayloadWithinLimit("huge", huge)).toThrow("exceeds limit");
  });

  test("assertUniqueKeys detects duplicates", () => {
    expect(() => assertUniqueKeys([{ k: "a" }, { k: "b" }], x => x.k, "ok")).not.toThrow();
    expect(() => assertUniqueKeys([{ k: "a" }, { k: "a" }], x => x.k, "dup")).toThrow("Duplicate key");
  });

  test("diffRows splits inserts, updates, unchanged, and prunes", () => {
    const remote = new Map([
      ["k1", "sha-same"],
      ["k2", "sha-old"],
      ["k3", "sha-stale"],
    ]);
    const local = [
      { key: "k1", sha: "sha-same" },
      { key: "k2", sha: "sha-new" },
      { key: "k4", sha: "sha-added" },
    ];
    const d = diffRows(local, r => r.key, r => r.sha, remote);
    expect(d.toInsert.map(r => r.key)).toEqual(["k4"]);
    expect(d.toUpdate.map(r => r.key)).toEqual(["k2"]);
    expect(d.unchanged).toBe(1);
    expect(d.toPrune).toEqual(["k3"]);
  });

  test("parseCliArgs parses flags and validates bounds", () => {
    const opts = parseCliArgs(["--config", "/tmp/c.json", "--allow-remote", "--dry-run", "--workers", "4"]);
    expect(opts.config).toBe("/tmp/c.json");
    expect(opts.allowRemote).toBe(true);
    expect(opts.dryRun).toBe(true);
    expect(opts.workers).toBe(4);
    expect(opts.datasets).toEqual([
      "paperResultReviews",
      "enrolmentEnvelopes",
      "regulatoryRecords",
      "siteContent",
    ]);
    expect(() => parseCliArgs(["--workers", "0"])).toThrow("Invalid --workers");
    expect(() => parseCliArgs(["--only", "rareDossiers"])).toThrow("Unknown dataset");
  });
});

describe("buildPaperResultReviewRows", () => {
  test("reads fixture directory, counts V2 decisions, and rejects PMID mismatch", () => {
    const dir = mkdtempSync(join(tmpdir(), "onco-reviews-"));
    try {
      writeFileSync(
        join(dir, "1001.json"),
        JSON.stringify({ pmid: "1001", reviewedBy: "test", groups: { A: { decision: "arm" } }, endpoints: { OS: { decision: "canonical" }, PFS: { decision: "canonical" } } }),
      );
      writeFileSync(join(dir, "1002.json"), JSON.stringify({ pmid: "1002", reviewedBy: "test" }));
      writeFileSync(join(dir, "index.ts"), "// ignored");

      const { rows, totalDecisions } = buildPaperResultReviewRows(dir);
      expect(rows.map(r => r.pmid)).toEqual(["1001", "1002"]);
      expect(rows.map(r => r.decisionCount)).toEqual([3, 0]);
      expect(totalDecisions).toBe(3);

      writeFileSync(join(dir, "1003.json"), JSON.stringify({ pmid: "9999" }));
      expect(() => buildPaperResultReviewRows(dir)).toThrow("PMID mismatch");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("scoped sync engine with real convex/site.js handlers", () => {
  const sampleBundle: ReasoningDatasetBundle = {
    paperResultReviews: [
      { pmid: "10235147", decisionCount: 3, sha256: "rev-sha-1", payloadJson: JSON.stringify({ pmid: "10235147" }) },
      { pmid: "10441603", decisionCount: 1, sha256: "rev-sha-2", payloadJson: JSON.stringify({ pmid: "10441603" }) },
    ],
    enrolmentEnvelopes: [
      { key: "wave15/flaura/flaura-itt", wave: "wave15", trial: "flaura", sha256: "env-sha-1", payloadJson: JSON.stringify({ cohortId: "flaura-itt" }) },
      { key: "all-subtype-exclusions/all-leukemia", wave: "all-subtype-exclusions", sha256: "env-sha-2", payloadJson: JSON.stringify({ cancer: "all-leukemia" }) },
    ],
    regulatoryRecords: [
      { recordId: "nice-ng101-2025-04", agency: "NICE", drug: "tamoxifen", cancer: "breast-cancer", sha256: "reg-sha-1", payloadJson: JSON.stringify({ id: "nice-ng101-2025-04" }) },
    ],
    siteContent: [
      { slug: "decision-tool/gallbladder-polyp", category: "decision-tool", itemCount: 10, sha256: "dt-sha-1", payloadJson: JSON.stringify({ id: "gallbladder-polyp" }) },
      { slug: "compiled-tool/gallbladder-polyp-decision", category: "compiled-tool", itemCount: 10, sha256: "ct-sha-1", payloadJson: JSON.stringify({ modelId: "gallbladder-polyp-decision" }) },
      { slug: "paper-inconsistencies", category: "paper-inconsistencies", itemCount: 20, sha256: "pi-sha-1", payloadJson: JSON.stringify({ items: [] }) },
    ],
    meta: {
      totalReviewDecisions: 4,
      envelopeCountsByWave: { wave15: 1, "all-subtype-exclusions": 1 },
      siteContentCountsByCategory: { "decision-tool": 1, "compiled-tool": 1, "paper-inconsistencies": 1 },
    },
  };

  test("first sync inserts all rows, second sync is completely idempotent, and foreign siteContent categories are NEVER touched or pruned", async () => {
    const harness = createSiteHarness();

    // Seed foreign siteContent categories owned by other workers, plus one stale decision-tool row.
    await harness.rpc("siteUpsertBatch", {
      table: "siteContent",
      rows: [
        { slug: "guide/first-60-days", category: "guides", itemCount: 5, sha256: "foreign-1", payloadJson: "{}" },
        { slug: "glossary/terms", category: "glossary", itemCount: 99, sha256: "foreign-2", payloadJson: "{}" },
        { slug: "decision-tool/obsolete-aid", category: "decision-tool", itemCount: 1, sha256: "stale-1", payloadJson: "{}" },
      ],
    });
    harness.rpcCalls.length = 0;

    // Pass 1: sync
    const pass1 = await syncReasoningDatasets(harness.rpc, sampleBundle, { workers: 2 });
    const byScope1 = Object.fromEntries(pass1.map(s => [s.scope, s]));

    expect(byScope1.paperResultReviews.inserted).toBe(2);
    expect(byScope1.enrolmentEnvelopes.inserted).toBe(2);
    expect(byScope1.regulatoryRecords.inserted).toBe(1);
    expect(byScope1["siteContent:decision-tool"].inserted).toBe(1);
    expect(byScope1["siteContent:decision-tool"].pruned).toBe(1);
    expect(byScope1["siteContent:compiled-tool"].inserted).toBe(1);
    expect(byScope1["siteContent:paper-inconsistencies"].inserted).toBe(1);

    // Every siteHashes call for siteContent MUST pass an owned category!
    const siteContentHashCalls = harness.rpcCalls.filter(
      c => c.op === "siteHashes" && c.args.table === "siteContent",
    );
    expect(siteContentHashCalls.length).toBe(3);
    expect(siteContentHashCalls.map(c => c.args.category)).toEqual([
      "decision-tool",
      "compiled-tool",
      "paper-inconsistencies",
    ]);

    // Foreign siteContent rows MUST remain untouched!
    const allSiteContent = harness.listOf("siteContent");
    const slugs = allSiteContent.map(d => d.slug).sort();
    expect(slugs).toEqual([
      "compiled-tool/gallbladder-polyp-decision",
      "decision-tool/gallbladder-polyp",
      "glossary/terms",
      "guide/first-60-days",
      "paper-inconsistencies",
    ]);

    // Pass 2: idempotency check
    const pass2 = await syncReasoningDatasets(harness.rpc, sampleBundle, { workers: 2 });
    for (const s of pass2) {
      expect(s.inserted).toBe(0);
      expect(s.updated).toBe(0);
      expect(s.pruned).toBe(0);
      expect(s.unchanged).toBe(s.localCount);
    }

    // fetchSiteHashes refuses unscoped siteContent call
    await expect(fetchSiteHashes(harness.rpc, "siteContent")).rejects.toThrow("Refusing unscoped");
  });
});

describe("real repo dataset builders (integrity checks)", () => {
  test("real src/data builders produce valid, unique, under-750KB rows for all 4 datasets", async () => {
    const reviews = buildPaperResultReviewRows();
    expect(reviews.rows.length).toBeGreaterThanOrEqual(2900);
    expect(reviews.totalDecisions).toBe(48619);

    const envelopes = await buildEnrolmentEnvelopeRows();
    expect(envelopes.rows.length).toBeGreaterThanOrEqual(700);
    expect(envelopes.countsByWave.wave15).toBe(18);
    expect(envelopes.countsByWave.wave16).toBeGreaterThan(0);
    expect(envelopes.countsByWave.wave23).toBeGreaterThan(0);
    expect(envelopes.countsByWave.wave24).toBeGreaterThan(0);
    expect(envelopes.countsByWave.wave25).toBeGreaterThan(0);
    expect(envelopes.countsByWave.wave26).toBeGreaterThan(0);
    expect(envelopes.countsByWave["cohort-pilot"]).toBe(9);
    expect(envelopes.countsByWave["all-subtype-exclusions"]).toBe(1);

    const regulatory = await buildRegulatoryRecordRows();
    expect(regulatory.length).toBe(1143);
    expect(regulatory.every(r => r.agency === "NICE" || r.agency === "FDA" || r.agency === "EMA")).toBe(true);

    const content = await buildSiteContentRows();
    expect(content.countsByCategory["decision-tool"]).toBe(9);
    expect(content.countsByCategory["compiled-tool"]).toBe(16);
    expect(content.countsByCategory["paper-inconsistencies"]).toBe(1);
    expect(content.rows.every(r => Buffer.byteLength(r.payloadJson, "utf8") < MAX_PAYLOAD_BYTES)).toBe(true);
  }, 30_000);
});
