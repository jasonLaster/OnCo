import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { canonical } from "../convex/lib/canonical.js";
import type { SiteTableName } from "../../../src/lib/convex-site";
import type { RpcClient } from "./client";
import { materializeSite, verifySiteCommand, verifySiteDir } from "./site-materialize";

// This directory is also discovered by the root Vitest suite.
const runner = process.versions.bun ? "bun:test" : "vitest";
const { afterEach, expect, test }: typeof import("vitest") = await import(runner);

const dirs: string[] = [];
function makeTmpRoot() {
  const dir = mkdtempSync(join(tmpdir(), "onco-site-mat-"));
  dirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function sampleDataset(): Record<SiteTableName, Array<Record<string, unknown>>> {
  return {
    paperResultReviews: [
      { pmid: "200", decisionCount: 1, sha256: "s2", payloadJson: '{"id":"200"}' },
      { pmid: "100", decisionCount: 2, sha256: "s1", payloadJson: '{"id":"100"}' },
    ],
    enrolmentEnvelopes: [
      { key: "w2:nct2", wave: "w2", sha256: "e2", payloadJson: '{"w":2}' },
      { key: "w1:nct1", wave: "w1", trial: "NCT001", sha256: "e1", payloadJson: '{"w":1}' },
    ],
    regulatoryRecords: [
      { recordId: "ema-2", agency: "EMA", sha256: "r2", payloadJson: '{"a":"EMA"}' },
      { recordId: "fda-1", agency: "FDA", drug: "drug-a", cancer: "breast", sha256: "r1", payloadJson: '{"a":"FDA"}' },
    ],
    rareDossiers: [
      {
        slug: "zeta",
        name: "Zeta",
        sourceKind: "generated",
        hasSignoff: false,
        surveillanceCount: 0,
        searchText: "zeta",
        sha256: "d2",
        payloadJson: '{"slug":"zeta"}',
      },
      {
        slug: "alpha",
        name: "Alpha",
        sourceKind: "hand",
        orpha: "ORPHA:1",
        hub: "sarcoma",
        hasSignoff: true,
        surveillanceCount: 3,
        searchText: "alpha",
        sha256: "d1",
        payloadJson: '{"slug":"alpha"}',
      },
    ],
    siteTranslations: [
      { entityId: "b", lang: "fr", text: "bonjour b", sha256: "t3" },
      { entityId: "a", lang: "es", text: "hola a", reviewed: true, sha256: "t1" },
      { entityId: "b", lang: "es", text: "hola b", sha256: "t2" },
    ],
    siteSimpleSummaries: [
      { entityId: "z", text: "simple z", sha256: "ss2" },
      { entityId: "a", text: "simple a", sha256: "ss1" },
    ],
    trialSites: [
      { trialId: "NCT002", countries: ["US"], siteCount: 2, sha256: "ts2", payloadJson: '{"countries":{"US":[["NYC",2]]}}' },
      { trialId: "NCT001", countries: ["GB"], siteCount: 1, sha256: "ts1", payloadJson: '{"countries":{"GB":[["London",1]]}}' },
    ],
    targetEnrichments: [
      { targetId: "tp53", sha256: "te2", payloadJson: '{"assays":"a2"}' },
      { targetId: "egfr", wikidataId: "Q419255", sha256: "te1", payloadJson: '{"wikidataId":"Q419255"}' },
    ],
    siteContent: [
      { slug: "guideline/regimens", category: "guideline", itemCount: 2, sha256: "sc2", payloadJson: '{"items":[1,2]}' },
      { slug: "country/gb", category: "country", itemCount: 1, sha256: "sc1", payloadJson: '{"iso2":"GB"}' },
      { slug: "country/de", category: "country", itemCount: 1, sha256: "sc0", payloadJson: '{"iso2":"DE"}' },
    ],
    backfillSidecars: [],
    backfillProvenance: [],
  };
}

function mockSiteClient(
  data: Record<SiteTableName, Array<Record<string, unknown>>>,
  pageSize = 1,
) {
  let calls = 0;
  const client = (async (op: string, args: Record<string, unknown> = {}) => {
    calls++;
    if (op !== "sitePage") throw Error("Unexpected op: " + op);
    const table = args.table as SiteTableName;
    const rows = data[table];
    if (!rows) throw Error("Unknown table: " + table);
    const opts = args.paginationOpts as { cursor: string | null; numItems: number };
    const start = opts.cursor ? Number(opts.cursor) : 0;
    const slice = rows.slice(start, start + pageSize);
    const next = start + slice.length;
    const isDone = next >= rows.length;
    return {
      rows: slice,
      isDone,
      continueCursor: isDone ? "" : String(next),
    };
  }) as RpcClient;
  client.endpoint = "/api/query";
  client.site = "https://example.convex.cloud";
  return { client, getCalls: () => calls };
}

test("materializes all 9 tables deterministically, writes lock, and verifies cleanly", async () => {
  const root = makeTmpRoot();
  const data = sampleDataset();
  const { client, getCalls } = mockSiteClient(data, 1);

  const first = await materializeSite(client, { root, writeLock: true });
  expect(first.cached).toBe(false);
  expect(first.lock.format).toBe("onco-site-v1");
  expect(first.lock.rows).toBe(20);
  expect(getCalls()).toBeGreaterThan(0);

  // Verify deterministic sorting was applied to multi-row tables
  const reviews = JSON.parse(readFileSync(join(first.dir, "paperResultReviews.json"), "utf8"));
  expect(reviews.map((r: { pmid: string }) => r.pmid)).toEqual(["100", "200"]);

  const translations = JSON.parse(readFileSync(join(first.dir, "siteTranslations.json"), "utf8"));
  expect(translations.map((r: { lang: string; entityId: string }) => `${r.lang}:${r.entityId}`)).toEqual([
    "es:a",
    "es:b",
    "fr:b",
  ]);

  const content = JSON.parse(readFileSync(join(first.dir, "siteContent.json"), "utf8"));
  expect(content.map((r: { category: string; slug: string }) => `${r.category}:${r.slug}`)).toEqual([
    "country:country/de",
    "country:country/gb",
    "guideline:guideline/regimens",
  ]);

  // Verify command passes on both default root lock and explicit --dir
  expect(verifySiteCommand(undefined, root).rows).toBe(20);
  expect(verifySiteCommand(first.dir, root).manifestSha256).toBe(first.lock.manifestSha256);

  // Fast-path idempotency: second call without --write-lock or --force makes ZERO network calls
  const callsAfterFirst = getCalls();
  const second = await materializeSite(client, { root });
  expect(second.cached).toBe(true);
  expect(second.dir).toBe(first.dir);
  expect(getCalls()).toBe(callsAfterFirst);

  // --force bypasses fast-path and re-downloads with identical manifestSha256
  const forced = await materializeSite(client, { root, force: true });
  expect(forced.cached).toBe(false);
  expect(forced.lock.manifestSha256).toBe(first.lock.manifestSha256);
  expect(getCalls()).toBeGreaterThan(callsAfterFirst);
});

test("detects tampering on verify and re-materializes corrupt cache automatically", async () => {
  const root = makeTmpRoot();
  const data = sampleDataset();
  const { client, getCalls } = mockSiteClient(data, 50);

  const first = await materializeSite(client, { root, writeLock: true });
  const callsAfterFirst = getCalls();

  // Tamper with one table file
  writeFileSync(join(first.dir, "trialSites.json"), "[]");
  expect(() => verifySiteDir(first.dir, first.lock)).toThrow(/byte length|SHA-256/);

  // Re-running materialize detects corrupt cache and repairs it from Convex
  const repaired = await materializeSite(client, { root });
  expect(repaired.cached).toBe(false);
  expect(getCalls()).toBeGreaterThan(callsAfterFirst);
  expect(verifySiteDir(repaired.dir, first.lock).ok).toBe(true);
});

test("fails closed when remote content differs from pinned lock without --write-lock", async () => {
  const root = makeTmpRoot();
  const data = sampleDataset();
  const firstClient = mockSiteClient(data, 50);
  const first = await materializeSite(firstClient.client, { root, writeLock: true });

  // Remove cached dir so materialize must hit remote
  rmSync(first.dir, { recursive: true, force: true });

  // Mutate remote dataset
  data.siteSimpleSummaries.push({ entityId: "new-entity", text: "added", sha256: "ss3" });
  const changedClient = mockSiteClient(data, 50);

  await expect(materializeSite(changedClient.client, { root })).rejects.toThrow(/manifestSha256 mismatch/);
});

test("a new lock fetches only the tables an earlier materialization does not hold", async () => {
  const root = makeTmpRoot();
  const data = sampleDataset();
  const first = await materializeSite(mockSiteClient(data, 50).client, { root, writeLock: true });
  const lockFile = join(root, "convex-site.lock.json");
  const before = readFileSync(lockFile, "utf8");

  // The next dataset differs in one table; cut its lock in a second root.
  data.siteSimpleSummaries.push({ entityId: "new-entity", text: "added", sha256: "ss3" });
  const other = makeTmpRoot();
  const next = await materializeSite(mockSiteClient(data, 50).client, { root: other, writeLock: true });
  writeFileSync(lockFile, JSON.stringify(next.lock));
  expect(before).not.toBe(readFileSync(lockFile, "utf8"));

  const requested = new Set<unknown>();
  const inner = mockSiteClient(data, 50).client;
  const counting = Object.assign((async (op: string, args: Record<string, unknown>) => {
    requested.add(args.table);
    return inner(op, args);
  }) as RpcClient, { endpoint: inner.endpoint, site: inner.site });
  const second = await materializeSite(counting, { root });
  expect([...requested]).toEqual(["siteSimpleSummaries"]);
  expect(second.lock.manifestSha256).toBe(next.lock.manifestSha256);
  expect(second.dir).not.toBe(first.dir);
});

test("a lock written before an optional table existed still materializes and verifies without asking for it", async () => {
  const root = makeTmpRoot();
  const first = await materializeSite(mockSiteClient(sampleDataset(), 50).client, { root, writeLock: true });
  const lockFile = join(root, "convex-site.lock.json");
  const lock = JSON.parse(readFileSync(lockFile, "utf8"));
  const manifest = JSON.parse(readFileSync(join(first.dir, "manifest.json"), "utf8"));
  delete lock.tables.backfillSidecars; delete lock.tables.backfillProvenance;
  delete manifest.tables.backfillSidecars; delete manifest.tables.backfillProvenance;
  manifest.bytes -= 2 * "[]".length; lock.bytes = manifest.bytes;
  const text = canonical(manifest);
  lock.manifestSha256 = createHash("sha256").update(text).digest("hex");
  writeFileSync(lockFile, JSON.stringify(lock));
  rmSync(first.dir, { recursive: true, force: true });
  const older = mockSiteClient({ ...sampleDataset() }, 50);
  const again = await materializeSite(older.client, { root });
  expect(again.lock.manifestSha256).toBe(lock.manifestSha256);
  expect(existsSync(join(again.dir, "backfillSidecars.json"))).toBe(false);
  expect(verifySiteDir(again.dir, lock).ok).toBe(true);
});
