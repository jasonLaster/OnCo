import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, test, vi } from "vitest";
import * as paths from "./convex-root";
import { backfillSidecar } from "./paper-results-v3";
import {
  decodeConvexSafe,
  loadSiteTable,
  readSiteLock,
  resetSiteCache,
  SITE_FORMAT,
  SITE_TABLES,
  siteAuxArray,
  siteAuxData,
  siteAuxFilesByPrefix,
  siteAuxObject,
  siteBackfillSidecars,
  siteContentCategory,
  siteContentData,
  siteContentRow,
  siteEnrolmentEnvelopes,
  sitePaperResultReviews,
  siteRareDossiers,
  siteRegulatoryRecords,
  siteReviewedTranslations,
  siteSimpleSummaries,
  siteTargetEnrichments,
  siteTranslations,
  siteTranslationsByLang,
  siteTrialSites,
  type SiteLock,
  type SiteTableMeta,
  type SiteTableName,
} from "./convex-site";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const dirs: string[] = [];

function createFixture(overrides: Partial<Record<SiteTableName, unknown[]>> = {}) {
  const root = mkdtempSync(join(tmpdir(), "onco-site-reader-"));
  dirs.push(root);

  const tableData: Record<SiteTableName, unknown[]> = {
    paperResultReviews: [
      { pmid: "111", decisionCount: 2, sha256: "h1", payloadJson: JSON.stringify({ groups: { g1: "ok" } }) },
    ],
    enrolmentEnvelopes: [
      { key: "w1:NCT1", wave: "w1", trial: "NCT1", sha256: "h2", payloadJson: JSON.stringify({ arms: 2 }) },
    ],
    regulatoryRecords: [
      {
        recordId: "fda-1",
        agency: "FDA",
        drug: "olaparib",
        cancer: "breast",
        sha256: "h3",
        payloadJson: JSON.stringify({ status: "approved" }),
      },
    ],
    rareDossiers: [
      {
        slug: "chordoma",
        name: "Chordoma",
        sourceKind: "hand",
        orpha: "ORPHA:178",
        hub: "sarcoma",
        hasSignoff: true,
        surveillanceCount: 4,
        searchText: "chordoma",
        sha256: "h4",
        payloadJson: JSON.stringify({ slug: "chordoma", sections: 5 }),
      },
    ],
    siteTranslations: [
      { entityId: "tnbc", lang: "es", text: "CMTN", reviewed: true, sha256: "h5a" },
      { entityId: "nsclc", lang: "es", text: "CPCNP", sha256: "h5b" },
      { entityId: "tnbc", lang: "fr", text: "CSTN", sha256: "h5c" },
    ],
    siteSimpleSummaries: [
      { entityId: "tnbc", text: "Triple-negative breast cancer in plain English.", sha256: "h6" },
    ],
    trialSites: [
      {
        trialId: "NCT1",
        countries: ["US"],
        siteCount: 3,
        sha256: "h7",
        payloadJson: JSON.stringify({ countries: { US: [["Boston", 3]] } }),
      },
    ],
    targetEnrichments: [
      {
        targetId: "her2",
        wikidataId: "Q419",
        sha256: "h8",
        payloadJson: JSON.stringify({ wikidataId: "Q419", assays: "IHC" }),
      },
    ],
    siteContent: [
      {
        slug: "country/_codes",
        category: "country",
        itemCount: 2,
        sha256: "h9a",
        payloadJson: JSON.stringify({
          CTGOV_COUNTRY: {
            _entries: [
              ["Côte d’Ivoire", "CI"],
              ["Turkey (Türkiye)", "TR"],
            ],
          },
          nested: [{ _entries: [["$special", { ok: true }]] }],
        }),
      },
      {
        slug: "country/gb",
        category: "country",
        itemCount: 1,
        sha256: "h9b",
        payloadJson: JSON.stringify({ iso2: "GB" }),
      },
      {
        slug: "catalog/deals",
        category: "catalog",
        itemCount: 1,
        sha256: "h9c",
        payloadJson: JSON.stringify({ deals: ["d1"] }),
      },
    ],
    backfillSidecars: [],
    backfillProvenance: [],
    ...overrides,
  };

  const tables = {} as Record<SiteTableName, SiteTableMeta>;
  const serialized = {} as Record<SiteTableName, string>;
  let rows = 0;
  let bytes = 0;
  for (const table of SITE_TABLES) {
    const text = JSON.stringify(tableData[table]);
    const byteLen = Buffer.byteLength(text, "utf8");
    serialized[table] = text;
    tables[table] = { rows: tableData[table].length, bytes: byteLen, sha256: sha(text) };
    rows += tableData[table].length;
    bytes += byteLen;
  }

  const manifestText = JSON.stringify({ format: SITE_FORMAT, rows, bytes, tables });
  const manifestSha256 = sha(manifestText);
  const cacheDir = join(root, ".convex-edition", "site", manifestSha256);
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(join(cacheDir, "manifest.json"), manifestText);
  for (const table of SITE_TABLES) {
    writeFileSync(join(cacheDir, `${table}.json`), serialized[table]);
  }

  const lock: SiteLock = {
    format: SITE_FORMAT,
    manifestSha256,
    rows,
    bytes,
    tables,
    cutAt: new Date(0).toISOString(),
  };
  writeFileSync(join(root, "convex-site.lock.json"), JSON.stringify(lock, null, 2));
  return { root, cacheDir, lock };
}

afterEach(() => {
  resetSiteCache();
  vi.restoreAllMocks();
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

test("decodeConvexSafe recursively decodes { _entries } objects while preserving arrays and normal objects", () => {
  const decoded = decodeConvexSafe<{
    codes: Record<string, string>;
    arr: Array<Record<string, number>>;
    normal: { _entries: string; extra: number };
    primitive: number;
  }>({
    codes: {
      _entries: [
        ["Côte d’Ivoire", "CI"],
        ["$key", "val"],
      ],
    },
    arr: [{ _entries: [["é", 1]] }, { plain: 2 }],
    normal: { _entries: "not-an-encoded-map", extra: 3 },
    primitive: 42,
  });

  expect(decoded.codes).toEqual({ "Côte d’Ivoire": "CI", $key: "val" });
  expect(decoded.arr).toEqual([{ é: 1 }, { plain: 2 }]);
  expect(decoded.normal).toEqual({ _entries: "not-an-encoded-map", extra: 3 });
  expect(decoded.primitive).toBe(42);
});

test("typed lazy accessors read and decode all 9 site tables", () => {
  const { root } = createFixture();
  vi.spyOn(paths, "convexRoot").mockReturnValue(root);

  expect(siteContentRow("country/gb")?.category).toBe("country");
  expect(siteContentRow("missing/slug")).toBeUndefined();
  expect(() => siteContentData("missing/slug")).toThrow(/Missing siteContent row/);

  const codes = siteContentData<{ CTGOV_COUNTRY: Record<string, string>; nested: Array<Record<string, { ok: boolean }>> }>(
    "country/_codes",
  );
  expect(codes.CTGOV_COUNTRY["Côte d’Ivoire"]).toBe("CI");
  expect(codes.CTGOV_COUNTRY["Turkey (Türkiye)"]).toBe("TR");
  expect(codes.nested[0].$special).toEqual({ ok: true });

  const countries = siteContentCategory("country");
  expect(countries.map(c => c.slug)).toEqual(["country/_codes", "country/gb"]);

  expect(sitePaperResultReviews()).toEqual([{ pmid: "111", decisionCount: 2, payload: { groups: { g1: "ok" } } }]);
  expect(siteEnrolmentEnvelopes()).toEqual([{ key: "w1:NCT1", wave: "w1", trial: "NCT1", payload: { arms: 2 } }]);
  expect(siteRegulatoryRecords()).toEqual([
    { recordId: "fda-1", agency: "FDA", drug: "olaparib", cancer: "breast", payload: { status: "approved" } },
  ]);
  expect(siteRareDossiers()).toEqual([
    {
      slug: "chordoma",
      name: "Chordoma",
      sourceKind: "hand",
      orpha: "ORPHA:178",
      hub: "sarcoma",
      hasSignoff: true,
      surveillanceCount: 4,
      payload: { slug: "chordoma", sections: 5 },
    },
  ]);
  expect(siteTranslations()).toEqual([
    { entityId: "tnbc", lang: "es", text: "CMTN", reviewed: true },
    { entityId: "nsclc", lang: "es", text: "CPCNP" },
    { entityId: "tnbc", lang: "fr", text: "CSTN" },
  ]);
  expect(siteTranslationsByLang("es")).toEqual({ tnbc: "CMTN", nsclc: "CPCNP" });
  expect(siteTranslationsByLang("ja")).toEqual({});
  expect(siteReviewedTranslations()).toEqual({ tnbc: { es: "CMTN" } });
  expect(siteSimpleSummaries()).toEqual({ tnbc: "Triple-negative breast cancer in plain English." });
  expect(siteTrialSites()).toEqual({ NCT1: { countries: { US: [["Boston", 3]] } } });
  expect(siteTargetEnrichments()).toEqual({ her2: { wikidataId: "Q419", assays: "IHC" } });
});

test("lazy loading one table never reads or fails on unrelated tables", () => {
  const { root, cacheDir } = createFixture();
  // Remove unrelated large table `siteTranslations.json`
  rmSync(join(cacheDir, "siteTranslations.json"));
  vi.spyOn(paths, "convexRoot").mockReturnValue(root);

  // Reading `siteSimpleSummaries` succeeds without touching `siteTranslations.json`
  expect(siteSimpleSummaries()).toEqual({ tnbc: "Triple-negative breast cancer in plain English." });

  // Accessing `siteTranslations` itself fails with actionable message
  expect(() => siteTranslations()).toThrow(/bun run convex:materialize/);
});

test("rejects missing cache directory, tampered manifest, and tampered table files", () => {
  const { root, cacheDir, lock } = createFixture();

  // Missing cache directory produces actionable materialize instruction
  rmSync(cacheDir, { recursive: true, force: true });
  vi.spyOn(paths, "convexRoot").mockReturnValue(root);
  expect(() => siteSimpleSummaries()).toThrow(/Missing Convex site cache.*bun run convex:materialize/);

  // Tampered table file is rejected by SHA-256 / byte check
  const f2 = createFixture();
  writeFileSync(join(f2.cacheDir, "trialSites.json"), "[]");
  expect(() => loadSiteTable(f2.cacheDir, readSiteLock(f2.root), "trialSites")).toThrow(/byte length|SHA-256/);

  // Tampered manifest is rejected
  const f3 = createFixture();
  writeFileSync(join(f3.cacheDir, "manifest.json"), "{}");
  expect(() => loadSiteTable(f3.cacheDir, f3.lock, "siteContent")).toThrow(/SHA-256/);

  // Mismatched lock metadata is rejected
  const f4 = createFixture();
  expect(() => loadSiteTable(f4.cacheDir, { ...lock, rows: 999 }, "siteContent")).toThrow(/manifest/);
});

test("aux helpers read single rows, chunked objects/arrays in slug order, and prefix-listed files", () => {
  const { root } = createFixture({
    siteContent: [
      {
        slug: "aux/single-meta",
        category: "aux-cache",
        itemCount: 1,
        sha256: "a1",
        payloadJson: JSON.stringify({ readOn: "2026-12-09", count: 3 }),
      },
      {
        slug: "aux/single-obj",
        category: "aux-cache",
        itemCount: 1,
        sha256: "a2",
        payloadJson: JSON.stringify({ _entries: [["é", 1]] }),
      },
      {
        slug: "aux/chunked-obj/part-001",
        category: "aux-cache",
        itemCount: 1,
        sha256: "a3b",
        payloadJson: JSON.stringify({ b: 2, shared: "part-1" }),
      },
      {
        slug: "aux/chunked-obj/part-000",
        category: "aux-cache",
        itemCount: 2,
        sha256: "a3a",
        payloadJson: JSON.stringify({ a: 1, shared: "part-0" }),
      },
      {
        slug: "aux/single-arr",
        category: "aux-cache",
        itemCount: 2,
        sha256: "a4",
        payloadJson: JSON.stringify(["x", "y"]),
      },
      {
        slug: "aux/chunked-arr/part-001",
        category: "aux-cache",
        itemCount: 2,
        sha256: "a5b",
        payloadJson: JSON.stringify([3, 4]),
      },
      {
        slug: "aux/chunked-arr/part-000",
        category: "aux-cache",
        itemCount: 2,
        sha256: "a5a",
        payloadJson: JSON.stringify([1, 2]),
      },
      {
        slug: "aux/universe-lists/zeta",
        category: "aux-cache",
        itemCount: 1,
        sha256: "a6b",
        payloadJson: JSON.stringify({ total: 2 }),
      },
      {
        slug: "aux/universe-lists/alpha",
        category: "aux-cache",
        itemCount: 1,
        sha256: "a6a",
        payloadJson: JSON.stringify({ total: 1 }),
      },
    ],
  });
  vi.spyOn(paths, "convexRoot").mockReturnValue(root);

  expect(siteAuxData<{ readOn: string; count: number }>("single-meta")).toEqual({ readOn: "2026-12-09", count: 3 });
  expect(siteAuxObject<Record<string, number>>("single-obj")).toEqual({ é: 1 });
  expect(siteAuxObject<Record<string, unknown>>("chunked-obj")).toEqual({ a: 1, b: 2, shared: "part-1" });
  expect(() => siteAuxObject("missing-obj")).toThrow(/Missing siteContent aux object/);

  expect(siteAuxArray<string>("single-arr")).toEqual(["x", "y"]);
  expect(siteAuxArray<number>("chunked-arr")).toEqual([1, 2, 3, 4]);
  expect(() => siteAuxArray("missing-arr")).toThrow(/Missing siteContent aux array/);

  expect(siteAuxFilesByPrefix<{ total: number }>("universe-lists")).toEqual([
    { name: "alpha", data: { total: 1 } },
    { name: "zeta", data: { total: 2 } },
  ]);
  expect(siteAuxFilesByPrefix("nonexistent")).toEqual([]);
});

test("backfillSidecar prefers a newer Git file over a stale Convex row and never swallows tampered optional tables", () => {
  const staleSidecar = {
    pmid: "28564564",
    pmcid: "PMC5500001",
    model: "mistral/mistral-5-flash",
    effort: "low",
    entries: [
      {
        target: "analysis",
        id: "a1",
        field: "timeOrigin",
        value: "surgery",
        basis: "quoted",
        quote: "stale convex value",
      },
    ],
  };
  const fallbackOnlySidecar = {
    pmid: "99999999",
    pmcid: "PMC9999999",
    model: "mistral/mistral-5-flash",
    effort: "low",
    entries: [],
  };
  const { root, cacheDir } = createFixture({
    backfillSidecars: [
      {
        pmid: staleSidecar.pmid,
        pmcid: staleSidecar.pmcid,
        model: staleSidecar.model,
        effort: staleSidecar.effort,
        entryCount: 1,
        quotedCount: 1,
        sha256: "b1",
        payloadJson: JSON.stringify(staleSidecar),
      },
      {
        pmid: fallbackOnlySidecar.pmid,
        pmcid: fallbackOnlySidecar.pmcid,
        model: fallbackOnlySidecar.model,
        effort: fallbackOnlySidecar.effort,
        entryCount: 0,
        quotedCount: 0,
        sha256: "b2",
        payloadJson: JSON.stringify(fallbackOnlySidecar),
      },
    ],
  });
  vi.spyOn(paths, "convexRoot").mockReturnValue(root);

  // Newer Git file (e.g. a correction removing a wrong entry) overrides the stale Convex row.
  const gitDir = join(root, "src/data/v3-backfill");
  mkdirSync(gitDir, { recursive: true });
  writeFileSync(
    join(gitDir, "28564564.json"),
    JSON.stringify({ ...staleSidecar, entries: [] }),
  );
  expect(backfillSidecar("28564564")?.entries).toEqual([]);

  // A deleted Git file stays deleted while Git holds sidecars.
  expect(backfillSidecar("99999999")).toBeUndefined();
  rmSync(gitDir, { recursive: true });
  expect(backfillSidecar("99999999")?.pmcid).toBe("PMC9999999");

  // Tampered optional table throws rather than silently returning [].
  resetSiteCache();
  writeFileSync(join(cacheDir, "backfillSidecars.json"), "corrupted");
  expect(() => siteBackfillSidecars()).toThrow(/mismatch/i);
});
