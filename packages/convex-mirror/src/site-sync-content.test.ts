import { describe, expect, test } from "bun:test";
import type { RpcClient } from "./client";
import {
  buildRowsWithSharding,
  collectSiteContent,
  computeItemCount,
  CONTENT_CATEGORIES,
  extractModuleExports,
  HARD_MAX_PAYLOAD_BYTES,
  makeRow,
  parseCategories,
  sanitizeForJson,
  syncSiteContent,
  validateCollectedRows,
  type ContentCategory,
  type SiteContentRow,
} from "./site-sync-content";

type StoredDoc = {
  slug: string;
  category: string;
  itemCount: number;
  sha256: string;
  payloadJson: string;
};

function createMockMirrorRpc(initial: StoredDoc[] = []) {
  const docs = new Map<string, StoredDoc>();
  for (const d of initial) docs.set(d.slug, { ...d });

  const calls: Array<{ op: string; args: Record<string, unknown> }> = [];

  const rpc = (async <T = unknown>(op: string, args: Record<string, unknown> = {}): Promise<T> => {
    calls.push({ op, args });
    if (op === "siteHashes") {
      if (args.table !== "siteContent") throw new Error("Unexpected table: " + String(args.table));
      if (typeof args.category !== "string" || !args.category) {
        throw new Error("siteHashes MUST pass category for siteContent");
      }
      const matching = [...docs.values()]
        .filter(d => d.category === args.category)
        .sort((a, b) => a.slug.localeCompare(b.slug));
      const start = args.cursor ? Number(args.cursor) : 0;
      const limit = Number(args.numItems ?? 500);
      const slice = matching.slice(start, start + limit);
      const next = start + slice.length;
      const isDone = next >= matching.length;
      return {
        rows: slice.map(d => ({ key: d.slug, sha256: d.sha256 })),
        isDone,
        continueCursor: isDone ? "" : String(next),
      } as T;
    }
    if (op === "siteUpsertBatch") {
      const rows = args.rows as StoredDoc[];
      let inserted = 0;
      let updated = 0;
      let unchanged = 0;
      for (const row of rows) {
        const existing = docs.get(row.slug);
        if (!existing) {
          docs.set(row.slug, { ...row });
          inserted++;
        } else if (existing.sha256 === row.sha256) {
          unchanged++;
        } else {
          docs.set(row.slug, { ...row });
          updated++;
        }
      }
      return { inserted, updated, unchanged } as T;
    }
    if (op === "sitePrune") {
      const keys = args.keys as string[];
      let deleted = 0;
      for (const key of keys) {
        if (docs.delete(key)) deleted++;
      }
      return { deleted } as T;
    }
    throw new Error("Unexpected op: " + op);
  }) as RpcClient;

  rpc.endpoint = "/mirror";
  rpc.site = "http://127.0.0.1:3211";
  return { rpc, docs, calls };
}

describe("sanitizeForJson and extractModuleExports", () => {
  test("converts Sets and Maps deterministically and strips functions/symbols/hollow function registries", () => {
    const input = {
      keepStr: "ok",
      keepNum: 42,
      badNum: Number.NaN,
      fn: () => 123,
      sym: Symbol("x"),
      emptyObj: {},
      emptyArr: [],
      fnRegistry: { a: () => 1, b: () => 2 },
      nestedWithFn: { id: "breast", build: () => ({ points: [] }), tags: new Set(["z", "a", "m"]) },
      mapField: new Map([
        ["b", 2],
        ["a", 1],
      ]),
    };

    const clean = sanitizeForJson(input) as Record<string, unknown>;
    expect(clean.keepStr).toBe("ok");
    expect(clean.keepNum).toBe(42);
    expect(clean.badNum).toBeNull();
    expect("fn" in clean).toBe(false);
    expect("sym" in clean).toBe(false);
    expect("fnRegistry" in clean).toBe(false);
    expect(clean.emptyObj).toEqual({});
    expect(clean.emptyArr).toEqual([]);
    expect(clean.nestedWithFn).toEqual({ id: "breast", tags: ["a", "m", "z"] });
    expect(clean.mapField).toEqual({ a: 1, b: 2 });
  });

  test("extractModuleExports sorts keys, skips default & helper functions, and reports skipped exports", () => {
    const mod = {
      default: { entitySpike: true },
      zeta: [1, 2],
      alpha: { a: 1 },
      helperFn: () => "hi",
      ALL_ANIMATED: { adc: () => ({}) },
    };
    const { data, skippedExports } = extractModuleExports(mod);
    expect(Object.keys(data)).toEqual(["alpha", "zeta"]);
    expect(skippedExports).toEqual(["ALL_ANIMATED", "helperFn"]);
  });

  test("throws on true circular references", () => {
    const a: Record<string, unknown> = { x: 1 };
    a.self = a;
    expect(() => sanitizeForJson(a)).toThrow(/Circular/);
  });

  test("encodes objects with non-ASCII or $-prefixed keys losslessly as { _entries } for Convex compatibility", () => {
    const clean = sanitizeForJson({
      "Côte d’Ivoire": "CI",
      "Turkey (Türkiye)": "TR",
      France: "FR",
    }) as { _entries: Array<[string, string]> };
    expect(clean._entries).toEqual([
      ["Côte d’Ivoire", "CI"],
      ["Turkey (Türkiye)", "TR"],
      ["France", "FR"],
    ]);

    const dollarClean = sanitizeForJson({ $special: 1, normal: 2 }) as { _entries: Array<[string, number]> };
    expect(dollarClean._entries).toEqual([
      ["$special", 1],
      ["normal", 2],
    ]);
  });
});

describe("parseCategories", () => {
  test("defaults to all 7 disjoint categories and rejects out-of-scope categories", () => {
    expect(parseCategories(undefined)).toEqual([...CONTENT_CATEGORIES]);
    expect(parseCategories(["country,guideline", "catalog"])).toEqual(["country", "guideline", "catalog"]);
    expect(() => parseCategories(["decision-tool"])).toThrow(/out-of-scope/i);
    expect(() => parseCategories(["compiled-tool"])).toThrow(/out-of-scope/i);
    expect(() => parseCategories(["paper-inconsistencies"])).toThrow(/out-of-scope/i);
    expect(() => parseCategories(["rare-meta"])).toThrow(/out-of-scope/i);
  });
});

describe("buildRowsWithSharding", () => {
  test("keeps rows under soft limit unsharded", () => {
    const built = buildRowsWithSharding("catalog/small", "catalog", { items: [1, 2, 3] }, { softMaxBytes: 5_000 });
    expect(built.rows).toHaveLength(1);
    expect(built.rows[0]!.slug).toBe("catalog/small");
    expect(built.sharded).toBeUndefined();
  });

  test("shards large arrays cleanly into <slug>/part-1..N", () => {
    const bigArray = Array.from({ length: 60 }, (_, i) => ({
      id: `item-${i}`,
      text: "x".repeat(80),
    }));
    const built = buildRowsWithSharding("catalog/big-arr", "catalog", bigArray, {
      softMaxBytes: 2_000,
      hardMaxBytes: 3_000,
    });
    expect(built.rows.length).toBeGreaterThan(2);
    expect(built.sharded?.baseSlug).toBe("catalog/big-arr");
    expect(built.rows.map(r => r.slug)).toEqual(
      Array.from({ length: built.rows.length }, (_, i) => `catalog/big-arr/part-${i + 1}`),
    );
    const reassembled: unknown[] = [];
    for (const row of built.rows) {
      expect(Buffer.byteLength(row.payloadJson, "utf8")).toBeLessThan(3_000);
      const parsed = JSON.parse(row.payloadJson) as { _shard: { totalParts: number }; items: unknown[] };
      expect(parsed._shard.totalParts).toBe(built.rows.length);
      reassembled.push(...parsed.items);
    }
    expect(reassembled).toEqual(bigArray);
  });

  test("shards multi-export object with large array field cleanly while preserving sibling metadata on part-1", () => {
    const payload = {
      META: { version: "1.0" },
      rows: Array.from({ length: 50 }, (_, i) => ({ id: i, body: "y".repeat(90) })),
    };
    const built = buildRowsWithSharding("guideline/big-mod", "guideline", payload, {
      softMaxBytes: 2_200,
      hardMaxBytes: 3_000,
    });
    expect(built.rows.length).toBeGreaterThan(2);
    const p1 = JSON.parse(built.rows[0]!.payloadJson) as Record<string, unknown>;
    expect(p1.META).toEqual({ version: "1.0" });
    const allRows = built.rows.flatMap(r => (JSON.parse(r.payloadJson) as { rows: unknown[] }).rows);
    expect(allRows).toEqual(payload.rows);
  });

  test("shards large dictionary object cleanly across parts", () => {
    const dict: Record<string, { val: string }> = {};
    for (let i = 0; i < 40; i++) dict[`k-${String(i).padStart(2, "0")}`] = { val: "z".repeat(90) };
    const built = buildRowsWithSharding("catalog/big-dict", "catalog", { bigMap: dict }, {
      softMaxBytes: 2_200,
      hardMaxBytes: 3_000,
    });
    expect(built.rows.length).toBeGreaterThan(1);
    const merged: Record<string, unknown> = {};
    for (const r of built.rows) {
      Object.assign(merged, (JSON.parse(r.payloadJson) as { bigMap: Record<string, unknown> }).bigMap);
    }
    expect(merged).toEqual(dict);
  });
});

describe("syncSiteContent disjointness, pruning, and idempotency", () => {
  test("never queries, modifies, or prunes sibling T7/T8 categories, prunes stale rows in own categories, and is idempotent", async () => {
    const t7Decision = makeRow("decision-tool/breast-adjuvant", "guideline", { keep: true });
    const foreignDocs: StoredDoc[] = [
      { ...t7Decision, category: "decision-tool" },
      { slug: "compiled-tool/breast", category: "compiled-tool", itemCount: 1, sha256: "h-comp", payloadJson: "{}" },
      { slug: "paper-inconsistencies/all", category: "paper-inconsistencies", itemCount: 1, sha256: "h-inc", payloadJson: "{}" },
      { slug: "rare-meta/index", category: "rare-meta", itemCount: 1, sha256: "h-rare", payloadJson: "{}" },
      // Stale row inside OUR category that SHOULD be pruned:
      { slug: "guideline/stale-old", category: "guideline", itemCount: 1, sha256: "h-old", payloadJson: "{}" },
    ];

    const { rpc, docs, calls } = createMockMirrorRpc(foreignDocs);
    const rowA = makeRow("guideline/calendar", "guideline", { calendar: [{ id: 1 }] });
    const rowB = makeRow("catalog/funding", "catalog", { funding: [{ id: 2 }, { id: 3 }] });

    const collected = { rows: [rowA, rowB], skipped: [], sharded: [] };
    const selectedCats: ContentCategory[] = ["guideline", "catalog"];

    const first = await syncSiteContent(rpc, collected, { categories: selectedCats, workers: 2 });
    expect(first.inserted).toBe(2);
    expect(first.updated).toBe(0);
    expect(first.pruned).toBe(1);

    // Verify every siteHashes call passed an explicit category inside our 7 categories.
    const hashCalls = calls.filter(c => c.op === "siteHashes");
    expect(hashCalls.map(c => c.args.category)).toEqual(["guideline", "catalog"]);

    // Foreign T7 & T8 rows remain 100% untouched!
    expect(docs.has("decision-tool/breast-adjuvant")).toBe(true);
    expect(docs.has("compiled-tool/breast")).toBe(true);
    expect(docs.has("paper-inconsistencies/all")).toBe(true);
    expect(docs.has("rare-meta/index")).toBe(true);
    // Stale row inside guideline was pruned.
    expect(docs.has("guideline/stale-old")).toBe(false);
    // New rows exist.
    expect(docs.get("guideline/calendar")?.sha256).toBe(rowA.sha256);
    expect(docs.get("catalog/funding")?.sha256).toBe(rowB.sha256);

    // Second pass is 100% idempotent (zero upserts, zero prunes).
    calls.length = 0;
    const second = await syncSiteContent(rpc, collected, { categories: selectedCats, workers: 2 });
    expect(second.inserted).toBe(0);
    expect(second.updated).toBe(0);
    expect(second.pruned).toBe(0);
    expect(second.unchanged).toBe(2);
    expect(calls.filter(c => c.op !== "siteHashes")).toHaveLength(0);

    // Status mode reports zero pending changes and makes zero write calls.
    calls.length = 0;
    const status = await syncSiteContent(rpc, collected, { categories: selectedCats, statusOnly: true });
    expect(status.inserted).toBe(0);
    expect(status.updated).toBe(0);
    expect(status.pruned).toBe(0);
    expect(status.unchanged).toBe(2);
    expect(calls.every(c => c.op === "siteHashes")).toBe(true);
  });

  test("validateCollectedRows rejects duplicate slugs and oversized payloads", () => {
    const r1 = makeRow("catalog/dup", "catalog", { a: 1 });
    expect(() => validateCollectedRows([r1, { ...r1 }])).toThrow(/Duplicate slug/);

    const huge: SiteContentRow = {
      slug: "catalog/too-big",
      category: "catalog",
      itemCount: 1,
      sha256: "abc",
      payloadJson: JSON.stringify({ s: "x".repeat(HARD_MAX_PAYLOAD_BYTES) }),
    };
    expect(() => validateCollectedRows([huge])).toThrow(/limit/);
  });
});

describe("real src/data collection integrity across all 7 categories", () => {
  test("collects all 7 categories cleanly with zero duplicate slugs and all payloads < 750 KB", async () => {
    const collected = await collectSiteContent();
    expect(collected.rows.length).toBeGreaterThanOrEqual(250);

    const byCat = new Map<ContentCategory, SiteContentRow[]>();
    for (const c of CONTENT_CATEGORIES) byCat.set(c, []);
    for (const r of collected.rows) byCat.get(r.category)!.push(r);

    // Country: 182 country-XX + _extras + _codes + _china-facts = 185
    expect(byCat.get("country")!.length).toBe(185);
    expect(byCat.get("country")!.some(r => r.slug === "country/us")).toBe(true);
    expect(byCat.get("country")!.some(r => r.slug === "country/ae")).toBe(true);
    expect(byCat.get("country")!.some(r => r.slug === "country/_extras")).toBe(true);
    expect(byCat.get("country")!.some(r => r.slug === "country/_codes")).toBe(true);
    expect(byCat.get("country")!.some(r => r.slug === "country/_china-facts")).toBe(true);

    // UK pathways: exact 9
    expect(byCat.get("uk-pathway")!.length).toBe(9);
    expect(byCat.get("uk-pathway")!.some(r => r.slug === "uk-pathway/lung-cancer")).toBe(true);

    // Cancer geographies: 2 registered geographies + _site-rates = 3
    expect(byCat.get("cancer-geography")!.length).toBe(3);
    expect(byCat.get("cancer-geography")!.some(r => r.slug === "cancer-geography/gallbladder")).toBe(true);
    expect(byCat.get("cancer-geography")!.some(r => r.slug === "cancer-geography/non-hodgkin-lymphoma")).toBe(true);
    expect(byCat.get("cancer-geography")!.some(r => r.slug === "cancer-geography/_site-rates")).toBe(true);

    // Guidelines: 11
    expect(byCat.get("guideline")!.length).toBe(11);
    // Clinical guides: 17
    expect(byCat.get("clinical-guide")!.length).toBe(17);
    // Matrices: 13
    expect(byCat.get("matrix")!.length).toBe(13);
    // Catalog: 28 modules + schematic-aliases + organ-schematics + mechanics + person-trial-links = 32
    expect(byCat.get("catalog")!.length).toBe(32);

    // Verify Set serialization and Convex-safe Unicode dictionary encoding preserved real data
    const codesRow = collected.rows.find(r => r.slug === "country/_codes")!;
    const codesPayload = JSON.parse(codesRow.payloadJson) as {
      EU_MEMBERS: string[];
      CTGOV_COUNTRY: { _entries: Array<[string, string]> };
    };
    expect(Array.isArray(codesPayload.EU_MEMBERS)).toBe(true);
    expect(codesPayload.EU_MEMBERS.length).toBe(27);
    expect(codesPayload.CTGOV_COUNTRY._entries.some(([k, v]) => k === "Côte d’Ivoire" && v === "CI")).toBe(true);
    expect(codesPayload.CTGOV_COUNTRY._entries.some(([k, v]) => k === "Turkey (Türkiye)" && v === "TR")).toBe(true);

    const cpRow = collected.rows.find(r => r.slug === "matrix/checkpoint-map")!;
    const cpPayload = JSON.parse(cpRow.payloadJson) as { IMMUNE_CHECKPOINT_TARGET_IDS: string[] };
    expect(Array.isArray(cpPayload.IMMUNE_CHECKPOINT_TARGET_IDS)).toBe(true);
    expect(cpPayload.IMMUNE_CHECKPOINT_TARGET_IDS.length).toBe(46);

    // Verify schematic metadata tables are populated and JSON-clean
    const aliasRow = collected.rows.find(r => r.slug === "catalog/schematic-aliases")!;
    const aliasPayload = JSON.parse(aliasRow.payloadJson) as {
      SCHEMATIC_ALIAS: Record<string, string>;
      SPECIFIC_IDS: string[];
      ANIMATED_IDS: string[];
    };
    expect(Object.keys(aliasPayload.SCHEMATIC_ALIAS).length).toBeGreaterThan(500);
    expect(aliasPayload.SPECIFIC_IDS.length).toBeGreaterThan(100);
    expect(aliasPayload.ANIMATED_IDS.length).toBeGreaterThan(300);

    const organRow = collected.rows.find(r => r.slug === "catalog/organ-schematics")!;
    const organPayload = JSON.parse(organRow.payloadJson) as { ORGAN_SCHEMATICS: Array<Record<string, unknown>> };
    expect(organPayload.ORGAN_SCHEMATICS.length).toBe(16);
    expect(organPayload.ORGAN_SCHEMATICS.every(o => !("build" in o))).toBe(true);

    const mechRow = collected.rows.find(r => r.slug === "catalog/mechanics")!;
    const mechPayload = JSON.parse(mechRow.payloadJson) as { MECHANICS: unknown[]; MECHANICS_STAGE_COUNT: number };
    expect(mechPayload.MECHANICS.length).toBe(9);
    expect(mechPayload.MECHANICS_STAGE_COUNT).toBe(56);

    // Verify every single row stays strictly under 750 KB and has positive itemCount where populated
    for (const row of collected.rows) {
      expect(Buffer.byteLength(row.payloadJson, "utf8")).toBeLessThan(HARD_MAX_PAYLOAD_BYTES);
      expect(row.itemCount).toBeGreaterThan(0);
      expect(computeItemCount(JSON.parse(row.payloadJson))).toBeGreaterThanOrEqual(0);
    }
  });
});
