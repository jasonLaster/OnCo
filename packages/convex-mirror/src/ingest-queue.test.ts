import { expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineSchema } from "convex/server";
import { ingestTables } from "../convex/ingestSchema.js";
import * as queue from "../convex/ingestQueue.js";
import { candidateRow, enqueue, type ListQueue } from "./trial-result-enqueue";
import {
  buildRows,
  cancerHintFor,
  extractIds,
  isTrialReport,
  normalizeDoi,
  priorityFor,
  readLedger,
  resolveMetadata,
  scanDirectory,
  summarize,
  upload,
  type Corpus,
  type Get,
  type QueueRow,
} from "./ingest-queue-sync";
import type { RpcClient } from "./client";

const corpus = (): Corpus => ({
  extracted: new Map([
    ["111", { resultsCount: 4, claimsCount: 2, wave: "2026-12-w31-pilot", pool: "188", verifiedResults: 4 }],
    ["222", { resultsCount: 3, claimsCount: 0, pool: "189", verifiedResults: 1 }],
  ]),
  ids: new Map([
    ["111", { title: "Adjuvant capecitabine in triple-negative breast cancer", year: 2020, journal: "JAMA" }],
    ["222", { title: "Lymphoma outcomes after CAR-T", year: 2021 }],
    ["333", { title: "A randomized phase III trial of osimertinib in NSCLC", year: 2019, doi: "10.1000/abc" }],
    ["444", { title: "Tumour biology of fluoropyrimidine toxicity", year: 2018 }],
    ["555", { title: "Pyrimidine metabolism review", year: 2015 }],
  ]),
  dois: new Map(),
});

test("scanner keeps public identifiers only: no path, file name or text leaves the directory", () => {
  const dir = mkdtempSync(join(tmpdir(), "ingest-private-"));
  try {
    mkdirSync(join(dir, "Jane Doe chemo diary"), { recursive: true });
    mkdirSync(join(dir, ".hidden"), { recursive: true });
    mkdirSync(join(dir, "node_modules", "x"), { recursive: true });
    writeFileSync(
      join(dir, "Jane Doe chemo diary", "my-oncologist-notes.md"),
      "# Dr Smith said my tumour is HER2+\nPatient MRN 99887766 on 2026-03-02.\nRead PMID: 31013172 and https://doi.org/10.1056/NEJMoa1814447.\nPMC6445678\n",
    );
    writeFileSync(join(dir, "reading.json"), JSON.stringify({ pmid: "27566443", note: "secret plan" }));
    writeFileSync(join(dir, "multi.md"), "PMID 20525992 PMID 36856617 10.1000/loose.one");
    writeFileSync(join(dir, ".hidden", "x.md"), "PMID: 11111111");
    writeFileSync(join(dir, "node_modules", "x", "y.md"), "PMID: 22222222");
    writeFileSync(join(dir, "image.png"), "PMID: 33333333");
    writeFileSync(join(dir, "late.md"), "x".repeat(13_000) + "PMID: 44444444");

    const result = scanDirectory(dir);
    const json = JSON.stringify(result);
    for (const leak of [dir, "Jane", "chemo", "oncologist", "notes", "Dr Smith", "MRN", "99887766", "secret", "HER2", "tmp", "reading", "multi"]) {
      expect(json).not.toContain(leak);
    }
    expect(result.filesRead).toBe(4); // late.md is read, but only its first 12 KB
    expect(result.papers).toContainEqual({ pmid: "31013172", pmcid: "PMC6445678", doi: "10.1056/nejmoa1814447" });
    expect(result.papers).toContainEqual({ pmid: "27566443" });
    expect(result.papers).toContainEqual({ pmid: "20525992" });
    expect(result.papers).toContainEqual({ pmid: "36856617" });
    expect(result.papers).toContainEqual({ doi: "10.1000/loose.one" });
    const found = result.papers.map(p => p.pmid);
    for (const skipped of ["11111111", "22222222", "33333333", "44444444"]) expect(found).not.toContain(skipped);

    // Nothing built from the scan can carry a private word either.
    const rows = buildRows({ corpus: corpus(), scanned: result.papers, now: 1 });
    expect(JSON.stringify(rows)).not.toMatch(/Jane|chemo|oncologist|Smith|MRN|secret|ingest-private/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("identifier extraction normalises DOIs and ignores unlabelled numbers", () => {
  expect(normalizeDoi("https://doi.org/10.1200/JCO.2020.1234).")).toBe("10.1200/jco.2020.1234");
  expect(normalizeDoi("doi: 10.1/short")).toBeUndefined();
  const ids = extractIds(
    'pubmed.ncbi.nlm.nih.gov/12345678/ "pmid": "87654321", 1234567 PMC123456 pmc123456 doi 10.1016/S0140-6736(20)30123-4',
  );
  expect(ids.pmids.sort()).toEqual(["12345678", "87654321"]);
  expect(ids.pmcids).toEqual(["PMC123456"]);
  expect(ids.dois).toEqual(["10.1016/s0140-6736(20)30123-4"]);
});

test("title classification respects word boundaries", () => {
  expect(cancerHintFor("Fluoropyrimidine toxicity in colorectal cancer")).toBe("colorectal");
  expect(cancerHintFor("Pyrimidine metabolism")).toBeUndefined();
  expect(cancerHintFor("Her2-low breast cancer")).toBe("breast");
  expect(cancerHintFor("Mesothelioma and lung cancer")).toBe("lung");
  expect(isTrialReport("A randomized phase III trial")).toBe(true);
  expect(isTrialReport("Phase II/III study of x")).toBe(true);
  expect(isTrialReport("Unrandomized cohort")).toBe(false);
});

test("priorities rank research library above trial reports above backlog above extracted", () => {
  expect(priorityFor("research-library", true)).toBe(100);
  expect(priorityFor("research-library", false)).toBe(80);
  expect(priorityFor("trial-report", false)).toBe(75);
  expect(priorityFor("trial-result", false)).toBe(70);
  expect(priorityFor("corpus-backlog", true)).toBe(60);
  expect(priorityFor("corpus-backlog", false)).toBe(40);
  expect(priorityFor("extracted", true)).toBe(10);

  const rows = buildRows({
    corpus: corpus(),
    scanned: [{ pmid: "444", pmcid: "PMC1234567" }, { pmid: "999" }, { pmid: "111" }],
    now: 5,
  });
  const byKey = new Map(rows.map(r => [r.key, r]));
  expect(byKey.get("pmid:444")).toMatchObject({ sourceBucket: "research-library", priority: 100, status: "pending", pmcid: "PMC1234567" });
  expect(byKey.get("pmid:999")).toMatchObject({ sourceBucket: "research-library", priority: 80, title: "PMID 999 (title not resolved yet)" });
  expect(byKey.get("pmid:333")).toMatchObject({ sourceBucket: "trial-report", priority: 75, doi: "10.1000/abc", cancerHint: "lung" });
  expect(byKey.get("pmid:555")).toMatchObject({ sourceBucket: "corpus-backlog", priority: 40 });
  // An extracted paper stays extracted even when the research directory mentions it.
  expect(byKey.get("pmid:111")).toMatchObject({ sourceBucket: "extracted", status: "verified", resultsCount: 4, claimsCount: 2, wave: "2026-12-w31-pilot", pool: "188", cancerHint: "breast" });
  expect(byKey.get("pmid:222")).toMatchObject({ status: "extracted", cancerHint: "lymphoma" });
  const priorities = rows.map(r => r.priority);
  expect(priorities).toEqual([...priorities].sort((a, b) => b - a));
  for (const row of rows) expect(row.searchText).toBe(row.searchText.toLowerCase());
});

test("the Convex article cache decides full text and PDF, never a guess", () => {
  const cache = new Map([
    ["333", { sourceKind: "pmc-fulltext", xmlStorageId: "x", pdfStorageId: "p" }],
    ["555", { sourceKind: "abstract-only" }],
  ]);
  const rows = new Map(buildRows({ corpus: corpus(), cache, now: 1 }).map(r => [r.key, r]));
  expect(rows.get("pmid:333")).toMatchObject({ hasFullText: true, hasPdf: true, articleCached: true });
  expect(rows.get("pmid:555")).toMatchObject({ hasFullText: false, hasPdf: false, articleCached: true });
  expect(rows.get("pmid:444")).toMatchObject({ hasFullText: false, hasPdf: false, articleCached: false });
});

test("summary aggregates every bucket, status and readiness count", () => {
  const cache = new Map([["333", { sourceKind: "pmc-fulltext", pdfStorageId: "p" }]]);
  const rows = buildRows({ corpus: corpus(), scanned: [{ pmid: "999" }], cache, now: 9 });
  expect(summarize(rows, 9, "a".repeat(40))).toEqual({
    total: 6,
    byStatus: { pending: 4, verified: 1, extracted: 1 },
    byBucket: { extracted: 2, "trial-report": 1, "corpus-backlog": 2, "research-library": 1 },
    fullTextReady: 1,
    pdfStored: 1,
    pendingFullText: 1,
    updatedAt: 9,
    commit: "a".repeat(40),
  });
});

test("ledger provenance keeps the latest wave and pool, and only identifier-shaped labels", () => {
  const ledger = readLedger(
    [
      JSON.stringify({ event: "assign", pool: "188", wave: "2026-12-w31-pilot", pmids: ["111"] }),
      JSON.stringify({ event: "run", pool: "188", pmids: ["111"], verification: { byPmid: { "111": 3 } } }),
      JSON.stringify({ event: "run", pool: "188", pmids: ["111"], verification: { byPmid: { "111": 1 } }, model: "gpt 5/x y" }),
      "not json",
      JSON.stringify({ event: "assign", pool: "/Users/me/private", wave: "w", pmids: ["222"] }),
    ].join("\n"),
  );
  expect(ledger.get("111")).toEqual({ pool: "188", wave: "2026-12-w31-pilot", verifiedResults: 4 });
  expect(ledger.get("222")).toEqual({ wave: "w" });
});

function fakeDb() {
  const rows: Record<string, unknown>[] = [];
  let id = 0;
  return {
    rows,
    ctx: {
      db: {
        query: () => ({
          withIndex: (_name: string, build: (q: { eq: (f: string, v: unknown) => unknown }) => unknown) => {
            let want: [string, unknown] = ["", undefined];
            build({ eq: (f, v) => ((want = [f, v]), {}) });
            return { unique: async () => rows.find(r => r[want[0]] === want[1]) ?? null };
          },
        }),
        insert: async (_t: string, doc: Record<string, unknown>) => void rows.push({ _id: "id" + ++id, _creationTime: 1, ...doc }),
        replace: async (rid: string, doc: Record<string, unknown>) => {
          const i = rows.findIndex(r => r._id === rid);
          rows[i] = { _id: rid, _creationTime: 1, ...doc };
        },
      },
    },
  };
}
const upsert = (queue.upsertBatch as unknown as { _handler: (ctx: unknown, args: unknown) => Promise<Record<string, number>> })._handler;
const row = (over: Partial<QueueRow> = {}): QueueRow => ({
  key: "pmid:1001", pmid: "1001", title: "T", sourceBucket: "corpus-backlog", priority: 40, status: "pending",
  hasFullText: false, hasPdf: false, articleCached: false, resultsCount: 0, claimsCount: 0, searchText: "t 1001", updatedAt: 1, ...over,
});

test("upsertBatch inserts, updates, skips unchanged rows and never moves a worker's progress backwards", async () => {
  const { ctx, rows } = fakeDb();
  expect(await upsert(ctx, { rows: [row(), row({ key: "pmid:1002", pmid: "1002" })] })).toEqual({ inserted: 2, updated: 0, unchanged: 0 });
  // Same content, newer clock: nothing is written.
  expect(await upsert(ctx, { rows: [row({ updatedAt: 99 })] })).toEqual({ inserted: 0, updated: 0, unchanged: 1 });
  rows[0] = { ...rows[0], status: "in_progress", wave: "w1", pool: "7" };
  expect(await upsert(ctx, { rows: [row({ hasFullText: true, priority: 60, updatedAt: 100 })] })).toEqual({ inserted: 0, updated: 1, unchanged: 0 });
  expect(rows[0]).toMatchObject({ status: "in_progress", wave: "w1", pool: "7", hasFullText: true, priority: 60 });
  // A finished paper overrides it.
  await upsert(ctx, { rows: [row({ status: "extracted", sourceBucket: "extracted", priority: 10 })] });
  expect(rows[0]).toMatchObject({ status: "extracted", wave: "w1" });
});

test("upsertBatch refuses oversized batches, duplicate keys and labels that look like paths", async () => {
  const { ctx } = fakeDb();
  await expect(upsert(ctx, { rows: Array.from({ length: 101 }, (_, i) => row({ key: "pmid:" + (2000 + i) })) })).rejects.toThrow("Large batch");
  await expect(upsert(ctx, { rows: [row(), row()] })).rejects.toThrow("Duplicate key");
  await expect(upsert(ctx, { rows: [row({ key: "file:/Users/me/x.md" })] })).rejects.toThrow("Invalid queue key");
  await expect(upsert(ctx, { rows: [row({ pool: "/Users/me/notes" })] })).rejects.toThrow("Invalid pool");
  await expect(upsert(ctx, { rows: [row({ title: " " })] })).rejects.toThrow("Invalid title");
});

test("upload sends bounded batches then the summary", async () => {
  const calls: { op: string; n?: number }[] = [];
  const rpc = (async (op: string, args: { rows?: unknown[] }) => {
    calls.push({ op, n: args.rows?.length });
    return { inserted: args.rows?.length ?? 0, updated: 0, unchanged: 0 };
  }) as unknown as RpcClient;
  const rows = Array.from({ length: 250 }, (_, i) => row({ key: "pmid:" + (3000 + i), pmid: String(3000 + i) }));
  const result = await upload(rpc, rows, summarize(rows, 1), () => {});
  expect(calls.map(c => c.n)).toEqual([100, 100, 50, undefined]);
  expect(calls.at(-1)!.op).toBe("ingestQueueSetSummary");
  expect(result.inserted).toBe(250);
});

test("trial-result candidates skip queued keys, pass row validation and recount the summary from the table", async () => {
  const candidates = Array.from({ length: 150 }, (_, i) => ({
    key: "pmid:" + (5000 + i), pmid: String(5000 + i), title: `Pembrolizumab in melanoma: phase III results ${i}`,
    doi: "10.1000/ABC" + i, priority: 30 + (i % 60), ...(i % 2 ? { pmcid: "PMC" + i } : {}),
  }));
  const ops: { op: string; n?: number; summary?: unknown }[] = [];
  const stored: { key: string; sourceBucket: string }[] = [{ key: "pmid:5000", sourceBucket: "trial-report" }];
  const rpc = (async (op: string, args: { rows?: ReturnType<typeof candidateRow>[] }) => {
    ops.push({ op, n: args.rows?.length, ...(op === "ingestQueueSetSummary" && { summary: args }) });
    if (op === "ingestQueueUpsertBatch") {
      for (const r of args.rows!) {
        queue.validateRow(r);
        stored.push({ key: r.key, sourceBucket: r.sourceBucket });
      }
      return { inserted: args.rows!.length, updated: 0, unchanged: 0 };
    }
    if (op === "ingestQueueStatus") {
      const byBucket: Record<string, number> = {};
      for (const r of stored) byBucket[r.sourceBucket] = (byBucket[r.sourceBucket] ?? 0) + 1;
      return { rows: stored.length, byStatus: { pending: stored.length }, byBucket, fullText: 0, pdf: 0, pendingFullText: 0, isDone: true, continueCursor: "" };
    }
    return null;
  }) as unknown as RpcClient;
  // Two items per page, so paging is exercised.
  const list: ListQueue = async ({ sourceBucket, cursor }) => {
    const rows = stored.filter(r => !sourceBucket || r.sourceBucket === sourceBucket);
    const at = Number(cursor ?? 0);
    return { items: rows.slice(at, at + 2), hasMore: at + 2 < rows.length, nextCursor: at + 2 < rows.length ? String(at + 2) : null };
  };
  const result = await enqueue(rpc, list, candidates, 7, () => {});
  expect(result.alreadyQueued).toEqual({ "trial-report": 1 });
  expect(ops.filter(o => o.op === "ingestQueueUpsertBatch").map(o => o.n)).toEqual([100, 49]);
  expect(result.trialResultRows).toBe(149);
  expect(result.summary.byBucket).toEqual({ "trial-report": 1, "trial-result": 149 });
  const row1 = candidateRow(candidates[1]!, 7);
  expect(row1).toMatchObject({ sourceBucket: "trial-result", status: "pending", priority: 31, pmcid: "PMC1", doi: "10.1000/abc1", hasFullText: false, articleCached: false, cancerHint: "melanoma" });
  expect(row1.searchText).toContain("pmc1");
});

test("metadata resolution batches 200 PMIDs per NCBI request and fills clean public fields", async () => {
  const urls: string[] = [];
  const get: Get = async url => {
    urls.push(url);
    if (url.includes("esummary")) {
      const ids = new URL(url).searchParams.get("id")!.split(",");
      return {
        result: Object.fromEntries([
          ["uids", ids],
          ...ids.map(id => [id, { title: `Title ${id} `, fulljournalname: "Journal of Tests", pubdate: "2021 Mar 4", articleids: [{ idtype: "doi", value: "10.1000/X" + id }, { idtype: "pmc", value: "PMC" + id }] }]),
        ]),
      };
    }
    const ids = decodeURIComponent(url.split("ids=")[1]!).split(",");
    return { records: ids.map(id => (id.startsWith("10.") ? { doi: id, pmid: "777", pmcid: "PMC777" } : { pmid: id, pmcid: "PMC" + id })) };
  };
  const big: Corpus = { extracted: new Map(), dois: new Map(), ids: new Map(Array.from({ length: 450 }, (_, i) => [String(5000 + i), {}])) };
  const { resolved, scanned } = await resolveMetadata(big, [{ doi: "10.1000/loose" }], get);
  const summaries = urls.filter(u => u.includes("esummary"));
  expect(summaries.length).toBe(3);
  for (const url of summaries) expect(new URL(url).searchParams.get("id")!.split(",").length).toBeLessThanOrEqual(200);
  expect(scanned[0]).toEqual({ doi: "10.1000/loose", pmid: "777", pmcid: "PMC777" });
  expect(resolved.get("5001")).toEqual({ title: "Title 5001", journal: "Journal of Tests", year: 2021, doi: "10.1000/x5001", pmcid: "PMC5001" });
  const rows = buildRows({ corpus: big, scanned, resolved, now: 1 });
  expect(rows.find(r => r.key === "pmid:5001")).toMatchObject({ title: "Title 5001", year: 2021, pmcid: "PMC5001", priority: 60 });
  expect(rows.find(r => r.key === "pmid:777")).toMatchObject({ sourceBucket: "research-library", pmcid: "PMC777" });
});

test("the schema exposes the queue and its summary with the indexes the Explorer reads", () => {
  const schema = defineSchema({ ...ingestTables });
  expect(Object.keys(schema.tables).sort()).toEqual(["ingestQueue", "ingestQueueMeta"]);
  const indexes = (schema.tables.ingestQueue as unknown as { indexes: { indexDescriptor: string }[]; searchIndexes: { indexDescriptor: string }[] });
  expect(indexes.indexes.map(i => i.indexDescriptor).sort()).toEqual(["by_bucket_priority", "by_key", "by_pmid", "by_priority", "by_status_priority"]);
  expect(indexes.searchIndexes.map(i => i.indexDescriptor)).toEqual(["search_text"]);
});
