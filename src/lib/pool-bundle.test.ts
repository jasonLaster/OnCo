import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as paths from "./convex-root";
import { convexEdition, convexEditionBase, encodeArtifact, resetEditionCache, type Edition } from "./convex-edition";
import {
  applyPoolBundles, applyReviewBundles, bundleProblems, loadPoolBundles, poolOverlayPaths, resultSha256, validatePoolBundle,
  type PoolBundle,
} from "./pool-bundle";

const sha = (text: string | Buffer) => createHash("sha256").update(text).digest("hex");
const asEntity = (e: object) => e as unknown as Edition["entities"][number];
const asResult = (r: object) => r as unknown as Edition["paperResults"][string][number];

function edition(): Edition {
  return {
    entities: [asEntity({ id: "paper-a", kind: "paper", pmid: "100", title: "A", reportedResults: [asResult({ id: "100-old", v: 1 })] }),
      asEntity({ id: "drug-x", kind: "drug", name: "X" })],
    paperResults: { "100": [asResult({ id: "100-old", v: 1 })] },
    graph: { slices: [["slice-one", { claims: [{ id: "c1", statement: "one" }], bindings: [{ result: "100-old", cohort: "k" }] }]], cohortProtocols: [] },
  };
}
const bundle = (extra: Partial<PoolBundle> = {}): PoolBundle => ({ format: "onco-pool-bundle-v1", pool: "901", wave: "w90", ...extra });

describe("bundle validation", () => {
  it("accepts a minimal bundle and lists every problem in a bad one", () => {
    expect(bundleProblems(bundle())).toEqual([]);
    const problems = bundleProblems({ format: "x", pool: "", extra: 1, entities: [{ id: "a" }], paperResults: { abc: [{ id: "r" }, { id: "r" }] },
      graphSlices: { s: { claims: [{}], nope: [] } }, paperResultReviews: { "1": { pmid: "2" } } });
    expect(problems.join("\n")).toMatch(/format.*expected/);
    for (const part of ["pool", "wave", "extra: unknown field", "entities[0]", "key is not a PMID", "duplicate id r", "graphSlices.s.claims[0]", "unknown collection", "matches its key"])
      expect(problems.join("\n")).toContain(part);
    expect(() => validatePoolBundle({})).toThrow("Invalid onco-pool-bundle-v1");
  });

  it("refuses embedded results on an entity", () => {
    expect(bundleProblems(bundle({ entities: [asEntity({ id: "p", kind: "paper", reportedResults: [] })] })).join()).toContain("reportedResults");
  });

  it("validates paperResultUpdates and retireEntities", () => {
    const hash = "a".repeat(64);
    expect(bundleProblems(bundle({
      retireEntities: ["drug-x"],
      paperResultUpdates: { "100": [{ matchSha256: hash, result: asResult({ kind: "correlation", value: 0.5 }) }] },
    }))).toEqual([]);
    const problems = bundleProblems(bundle({
      entities: [asEntity({ id: "dup", kind: "trial" })],
      retireEntities: ["dup", "dup", ""],
      paperResultUpdates: {
        bad: [{ matchSha256: "not-hex", result: asResult({ id: "named" }), extra: 1 } as never, { matchSha256: hash, result: asResult({ v: 1 }) }, { matchSha256: hash, result: asResult({ v: 2 }) }],
      },
    }));
    const joined = problems.join("\n");
    for (const part of [
      "id dup is both upserted and retired",
      "duplicate id dup",
      "needs a non-empty string id",
      "key is not a PMID",
      "unknown field",
      "64-char lowercase hex SHA-256",
      "rows with an id belong in paperResults",
      `duplicate matchSha256 ${hash}`,
    ]) expect(joined).toContain(part);
  });
});

describe("overlay merge", () => {
  it("upserts entities, results, slice members and reviews without changing the base", () => {
    const base = edition();
    const before = JSON.stringify(base);
    const merged = applyPoolBundles(base, [bundle({
      entities: [asEntity({ id: "paper-b", kind: "paper", pmid: "200", title: "B" }), asEntity({ id: "drug-x", kind: "drug", name: "X2" })],
      paperResults: { "100": [asResult({ id: "100-old", v: 2 }), asResult({ id: "100-new", v: 3 })], "200": [asResult({ id: "200-a" })] },
      graphSlices: { "slice-one": { claims: [{ id: "c1", statement: "changed" }, { id: "c2", statement: "two" }], modelInputs: [{ id: "m1" }] },
        "slice-new": { consumers: [{ tool: "t", card: "c" }] } },
    })]);
    expect(JSON.stringify(base)).toBe(before);
    expect(merged.entities.map(e => e.id)).toEqual(["paper-a", "drug-x", "paper-b"]);
    expect((merged.entities[1] as { name?: string }).name).toBe("X2");
    expect(merged.paperResults["100"].map(r => (r as { id: string }).id)).toEqual(["100-old", "100-new"]);
    expect((merged.paperResults["100"][0] as { v?: number }).v).toBe(2);
    // Papers carry their results as loadEdition attaches them.
    expect((merged.entities[0] as { reportedResults?: unknown[] }).reportedResults).toHaveLength(2);
    expect((merged.entities[2] as { reportedResults?: unknown[] }).reportedResults).toHaveLength(1);
    const [[, one], [name, fresh]] = merged.graph.slices;
    expect(one.claims).toEqual([{ id: "c1", statement: "changed" }, { id: "c2", statement: "two" }]);
    expect(one.bindings).toHaveLength(1);
    expect(one.inputs).toEqual([{ id: "m1" }]);
    expect(name).toBe("slice-new");
    expect(fresh.consumers).toHaveLength(1);
  });

  it("updates id-less results by content hash, fails on missing or ambiguous hash, and retires entities", () => {
    const r1 = asResult({ kind: "model-discrimination", model: "A", auroc: 0.59, sourceConflict: { note: "1986–1992" } });
    const r2 = asResult({ kind: "model-discrimination", model: "B", auroc: 0.61, sourceConflict: { note: "1986–1992" } });
    const base: Edition = {
      entities: [
        asEntity({ id: "paper-a", kind: "paper", pmid: "100", title: "A", reportedResults: [r1, r2] }),
        asEntity({ id: "trial-old", kind: "trial", name: "Old" }),
        asEntity({ id: "trial-keep", kind: "trial", name: "Keep" }),
      ],
      paperResults: { "100": [r1, r2] },
      graph: { slices: [], cohortProtocols: [] },
    };
    const r2Fixed = asResult({ kind: "model-discrimination", model: "B", auroc: 0.61, sourceConflict: { note: "1986 to 1992" } });
    const merged = applyPoolBundles(base, [bundle({
      retireEntities: ["trial-old"],
      paperResultUpdates: { "100": [{ matchSha256: resultSha256(r2), result: r2Fixed }] },
    })]);
    expect(merged.entities.map(e => e.id)).toEqual(["paper-a", "trial-keep"]);
    expect(merged.paperResults["100"]).toEqual([r1, r2Fixed]);
    expect((merged.entities[0] as { reportedResults?: unknown[] }).reportedResults).toEqual([r1, r2Fixed]);

    // Missing hash fails loudly.
    expect(() => applyPoolBundles(base, [bundle({
      paperResultUpdates: { "100": [{ matchSha256: "0".repeat(64), result: r2Fixed }] },
    })])).toThrow("no row matches sha256");

    // Ambiguous hash (two identical rows) fails loudly.
    const dupBase: Edition = { ...base, paperResults: { "100": [r1, structuredClone(r1)] } };
    expect(() => applyPoolBundles(dupBase, [bundle({
      paperResultUpdates: { "100": [{ matchSha256: resultSha256(r1), result: r2Fixed }] },
    })])).toThrow("ambiguous sha256");

    // Retiring a missing entity fails loudly.
    expect(() => applyPoolBundles(base, [bundle({ retireEntities: ["nope"] })])).toThrow("does not exist");
  });

  it("merges reviews by PMID and counts their decisions", () => {
    const rows = applyReviewBundles([{ pmid: "1", decisionCount: 1, payload: { pmid: "1" } }], [bundle({
      paperResultReviews: { "1": { pmid: "1", groups: { a: {}, b: {} }, endpoints: { c: {} } }, "2": { pmid: "2" } } })]);
    expect(rows).toEqual([{ pmid: "1", decisionCount: 3, payload: expect.anything() }, { pmid: "2", decisionCount: 0, payload: { pmid: "2" } }]);
  });
});

describe("overlay loading and isolation", () => {
  const dirs: string[] = [];
  const cwd = process.cwd();
  const saved = process.env.ONCO_POOL_OVERLAY;
  afterEach(() => {
    vi.restoreAllMocks();
    process.chdir(cwd);
    if (saved === undefined) delete process.env.ONCO_POOL_OVERLAY; else process.env.ONCO_POOL_OVERLAY = saved;
    resetEditionCache();
    for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
  });

  /** A real, SHA-256-pinned edition in a scratch checkout, so the facade runs unchanged. */
  function checkout() {
    const root = mkdtempSync(join(tmpdir(), "pool-overlay-"));
    dirs.push(root);
    const e = edition();
    const entities = e.entities.map(entity => {
      const copy: Record<string, unknown> = { ...entity };
      delete copy.reportedResults;
      return copy;
    });
    const files: Record<string, string> = {
      "entities.json": encodeArtifact(entities), "paper-results.json": encodeArtifact(e.paperResults), "graph.json": encodeArtifact(e.graph),
    };
    const kinds = { entity: 2, "paper-result": 1, slice: 1, "cohort-protocol": 0 };
    const manifest = JSON.stringify({ format: "onco-edition-v1", seq: 1, contentSha256: "a".repeat(64),
      files: Object.entries(kinds).map(([kind, rows]) => ({ kind, rows, bytes: 1, sha256: "b".repeat(64) })) });
    const manifestSha256 = sha(manifest);
    const dir = join(root, ".convex-edition", manifestSha256);
    mkdirSync(dir, { recursive: true });
    for (const [f, text] of Object.entries(files)) writeFileSync(join(dir, f), text);
    writeFileSync(join(dir, "manifest.json"), manifest);
    writeFileSync(join(root, "convex-edition.lock.json"), JSON.stringify({ format: "onco-edition-v1", seq: 1, manifestSha256,
      contentSha256: "a".repeat(64), rows: 4, bytes: 4, kinds, cutAt: "", sourceCommit: "",
      artifacts: Object.fromEntries(Object.entries(files).map(([f, t]) => [f, sha(t)])) }));
    vi.spyOn(paths, "convexRoot").mockReturnValue(root);
    process.chdir(root);
    resetEditionCache();
    return root;
  }

  it("treats an unset or blank ONCO_POOL_OVERLAY as no overlay and returns the verified edition itself", () => {
    expect(poolOverlayPaths(undefined)).toEqual([]);
    expect(poolOverlayPaths(" , ")).toEqual([]);
    expect(poolOverlayPaths("a.json, dir")).toEqual(["a.json", "dir"]);
    checkout();
    for (const value of [undefined, "", "  "]) {
      if (value === undefined) delete process.env.ONCO_POOL_OVERLAY; else process.env.ONCO_POOL_OVERLAY = value;
      expect(convexEdition()).toBe(convexEditionBase());
    }
    expect(convexEdition()!.entities).toHaveLength(2);
  });

  it("applies files and directories of bundles in memory, and drops them when the variable is unset", () => {
    const root = checkout();
    mkdirSync(join(root, "pool-bundles"));
    writeFileSync(join(root, "pool-bundles", "pool-901.json"), JSON.stringify(bundle({ entities: [asEntity({ id: "paper-c", kind: "paper", pmid: "300" })], paperResults: { "300": [asResult({ id: "300-a" })] } })));
    writeFileSync(join(root, "pool-902.json"), JSON.stringify(bundle({ pool: "902", paperResults: { "100": [asResult({ id: "100-z" })] } })));
    process.env.ONCO_POOL_OVERLAY = "pool-bundles, pool-902.json";
    const overlaid = convexEdition()!;
    expect(overlaid.entities.map(e => e.id)).toEqual(["paper-a", "drug-x", "paper-c"]);
    expect(overlaid.paperResults["100"]).toHaveLength(2);
    expect(convexEdition()).toBe(overlaid);
    expect(convexEditionBase()!.entities).toHaveLength(2);
    delete process.env.ONCO_POOL_OVERLAY;
    expect(convexEdition()!.entities).toHaveLength(2);
    expect(Object.keys(convexEdition()!.paperResults)).toEqual(["100"]);
  });

  it("fails loudly on a bad bundle or a missing path", () => {
    const root = checkout();
    writeFileSync(join(root, "bad.json"), JSON.stringify({ format: "nope" }));
    expect(() => loadPoolBundles([join(root, "bad.json")])).toThrow("Invalid onco-pool-bundle-v1");
    expect(() => loadPoolBundles([join(root, "missing.json")])).toThrow("not found");
  });
});
