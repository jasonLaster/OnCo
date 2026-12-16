import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  evaluateFreshnessAlignment,
  formatFreshnessRatchetReport,
  runFreshnessRatchet,
} from "./check-freshness-ratchet";
import {
  checkRegistries,
  parseConflictMarkers,
  resolveRegistryFile,
  resolveRegistryText,
} from "./resolve-slice-merge";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

const tempDirs: string[] = [];
function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "onco-slice-merge-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe("resolve-slice-merge: --check on the live repository", () => {
  it("passes cleanly across all 5 shared registry files on HEAD", () => {
    const report = checkRegistries();
    expect(report.problems).toEqual([]);
    expect(report.ok).toBe(true);
    expect(report.summary.paperResultsBatches).toBe(report.summary.paperResultsOnDisk);
    expect(report.summary.paperResultsBatches).toBeGreaterThanOrEqual(34);
    expect(report.summary.reasoningSlices).toBe(report.summary.reasoningDirsOnDisk);
    expect(report.summary.reasoningSlices).toBeGreaterThanOrEqual(28);
    expect(report.summary.spikeFilesMapped).toBe(report.summary.spikeFilesOnDisk);
    expect(report.summary.endpoints).toBe(report.summary.endpointFamilies);
    expect(report.summary.endpoints).toBeGreaterThanOrEqual(68);
  });
});

describe("resolve-slice-merge: src/data/paper-results.ts conflicts", () => {
  it("unions JSON batch imports and single-line batches array entries in HEAD-first order", () => {
    const conflicted = [
      'import { z } from "zod";',
      'import reviewed from "./paper-results.json";',
      "<<<<<<< HEAD",
      'import hccTreatment from "./paper-results-hcc-2026-12.json";',
      "=======",
      'import gastricTreatment from "./paper-results-gastric-2026-12.json";',
      'import sharedBackfill from "./paper-results-wave9-shared.json";',
      ">>>>>>> wave-9-gastric",
      "",
      "<<<<<<< HEAD",
      "const batches: Record<string, unknown[]>[] = [reviewed, hccTreatment];",
      "=======",
      "const batches: Record<string, unknown[]>[] = [reviewed, gastricTreatment, sharedBackfill];",
      ">>>>>>> wave-9-gastric",
      "export const count = batches.length;",
      "",
    ].join("\n");

    const res = resolveRegistryText("src/data/paper-results.ts", conflicted);
    expect(res.kind).toBe("paper-results");
    expect(res.hunks).toBe(2);
    expect(res.resolved).toContain('import hccTreatment from "./paper-results-hcc-2026-12.json";');
    expect(res.resolved).toContain('import gastricTreatment from "./paper-results-gastric-2026-12.json";');
    expect(res.resolved).toContain('import sharedBackfill from "./paper-results-wave9-shared.json";');
    expect(res.resolved).toContain(
      "const batches: Record<string, unknown[]>[] = [reviewed, hccTreatment, gastricTreatment, sharedBackfill];",
    );
    expect(res.resolved).not.toContain("<<<<<<<");
  });

  it("deduplicates overlapping imports and batch entries added at different positions", () => {
    const conflicted = [
      'import shared from "./paper-results-shared.json";',
      'import reviewed from "./paper-results.json";',
      "<<<<<<< HEAD",
      'import sliceA from "./paper-results-a.json";',
      "=======",
      'import shared from "./paper-results-shared.json";',
      'import sliceB from "./paper-results-b.json";',
      ">>>>>>> branch-b",
      "",
      "<<<<<<< HEAD",
      "const batches: Record<string, unknown[]>[] = [reviewed, shared, sliceA];",
      "=======",
      "const batches: Record<string, unknown[]>[] = [reviewed, sliceB, shared];",
      ">>>>>>> branch-b",
      "",
    ].join("\n");

    const res = resolveRegistryText("src/data/paper-results.ts", conflicted);
    const importMatches = res.resolved.match(/paper-results-shared\.json/g) ?? [];
    expect(importMatches).toHaveLength(1);
    expect(res.resolved).toContain("const batches: Record<string, unknown[]>[] = [reviewed, shared, sliceA, sliceB];");
  });

  it("refuses conflicting default import bindings for the same JSON file or colliding variable names", () => {
    const sameFileDifferentAlias = [
      "<<<<<<< HEAD",
      'import hccA from "./paper-results-hcc.json";',
      "const batches: Record<string, unknown[]>[] = [hccA];",
      "=======",
      'import hccB from "./paper-results-hcc.json";',
      "const batches: Record<string, unknown[]>[] = [hccB];",
      ">>>>>>> other",
      "",
    ].join("\n");
    expect(() => resolveRegistryText("src/data/paper-results.ts", sameFileDifferentAlias)).toThrow(/Conflicting default import/);

    const sameVarDifferentFile = [
      "<<<<<<< HEAD",
      'import batch from "./paper-results-a.json";',
      "const batches: Record<string, unknown[]>[] = [batch];",
      "=======",
      'import batch from "./paper-results-b.json";',
      "const batches: Record<string, unknown[]>[] = [batch];",
      ">>>>>>> other",
      "",
    ].join("\n");
    expect(() => resolveRegistryText("src/data/paper-results.ts", sameVarDifferentFile)).toThrow(/Conflicting import binding/);
  });
});

describe("resolve-slice-merge: src/data/reasoning/index.ts conflicts", () => {
  it("unions slice imports (preserving multi-line imports) and rawSlices/namedSlices tuples including nested objects", () => {
    const conflicted = [
      "import {",
      "  ArgumentGraph, ClaimSchema, type CitedResult,",
      '} from "@/lib/reasoning/argument";',
      'import { colonAdjuvant } from "./colon-adjuvant";',
      'import { rectalNeoadjuvant, resolveRectalCard } from "./rectal-neoadjuvant";',
      "<<<<<<< HEAD",
      'import { hccTreatment } from "./hcc-treatment";',
      "=======",
      'import { gastricTreatment } from "./gastric-treatment";',
      ">>>>>>> wave-9-gastric",
      "",
      "const rawSlices = [",
      '  ["colon-adjuvant", { ...colonAdjuvant, inputs: colonAdjuvant.inputs.map(resolveRectalCard) }],',
      '  ["rectal-neoadjuvant", rectalNeoadjuvant],',
      "<<<<<<< HEAD",
      '  ["hcc-treatment", hccTreatment],',
      "=======",
      '  ["gastric-treatment", gastricTreatment],',
      ">>>>>>> wave-9-gastric",
      "] as const;",
      "",
    ].join("\n");

    const res = resolveRegistryText("src/data/reasoning/index.ts", conflicted);
    expect(res.kind).toBe("reasoning-index");
    expect(res.added).toContain("gastric-treatment");
    expect(res.resolved).toContain("  ArgumentGraph, ClaimSchema, type CitedResult,\n} from");
    expect(res.resolved).toContain('  ["colon-adjuvant", { ...colonAdjuvant, inputs: colonAdjuvant.inputs.map(resolveRectalCard) }],');
    expect(res.resolved).toContain('  ["hcc-treatment", hccTreatment],\n  ["gastric-treatment", gastricTreatment],\n] as const;');
  });

  it("refuses conflicting expressions registered under the same slice id", () => {
    const conflicted = [
      'import { a, b } from "./hcc";',
      "export const namedSlices = [",
      "<<<<<<< HEAD",
      '  ["hcc-treatment", a],',
      "=======",
      '  ["hcc-treatment", b],',
      ">>>>>>> other",
      "] as const;",
      "",
    ].join("\n");

    expect(() => resolveRegistryText("src/data/reasoning/index.ts", conflicted)).toThrow(
      /Conflicting registration for slice "hcc-treatment"/,
    );
  });
});

describe("resolve-slice-merge: src/data/spikes/index.ts conflicts", () => {
  it("preserves two-block import layout, merges named exports from a shared spike file, and unions spikes array", () => {
    const conflicted = [
      'import type { Spike } from "@/lib/schema";',
      "",
      "export type SpikeSupplement = { id: string };",
      "",
      "// Register spikes here.",
      "<<<<<<< HEAD",
      'import lungCore, { nsclcCoreSpike } from "./lung-core";',
      'import hccPapers from "./hcc-papers";',
      "const spikes: Spike[] = [lungCore, nsclcCoreSpike, hccPapers];",
      "=======",
      'import lungCore, { sclcTaxonomySpike } from "./lung-core";',
      'import gastricPapers from "./gastric-papers";',
      "const spikes: Spike[] = [lungCore, sclcTaxonomySpike, gastricPapers];",
      ">>>>>>> other",
      "",
    ].join("\n");

    const res = resolveRegistryText("src/data/spikes/index.ts", conflicted);
    expect(res.kind).toBe("spikes-index");
    expect(res.resolved).toContain('import lungCore, { nsclcCoreSpike, sclcTaxonomySpike } from "./lung-core";');
    expect(res.resolved).toContain('import hccPapers from "./hcc-papers";');
    expect(res.resolved).toContain('import gastricPapers from "./gastric-papers";');
    expect(res.resolved).toContain(
      "const spikes: Spike[] = [lungCore, nsclcCoreSpike, hccPapers, sclcTaxonomySpike, gastricPapers];",
    );
  });
});

describe("resolve-slice-merge: scripts/spike-sources.ts single-line map & duplicate keys", () => {
  it("unions a pure single-line SPIKE_FILES map without creating duplicate keys", () => {
    const conflicted = [
      'import nsclc from "../src/data/spikes/nsclc";',
      "<<<<<<< HEAD",
      'import hccPapers from "../src/data/spikes/hcc-papers";',
      'export const SPIKE_FILES: Record<string, Spike> = { nsclc, "hcc-papers": hccPapers };',
      "=======",
      'import gastricPapers from "../src/data/spikes/gastric-papers";',
      'export const SPIKE_FILES: Record<string, Spike> = { nsclc, "gastric-papers": gastricPapers };',
      ">>>>>>> other",
      "",
    ].join("\n");

    const res = resolveRegistryText("scripts/spike-sources.ts", conflicted);
    expect(res.kind).toBe("spike-sources");
    expect(res.resolved).toContain(
      'export const SPIKE_FILES: Record<string, Spike> = { nsclc, "hcc-papers": hccPapers, "gastric-papers": gastricPapers };',
    );
  });

  it("unions the long multi-entry single-line row inside SPIKE_FILES and deduplicates shorthand vs quoted keys", () => {
    const conflicted = [
      'import nsclc from "../src/data/spikes/nsclc";',
      'import cll from "../src/data/spikes/cll";',
      'import dipgCore from "../src/data/spikes/dipg-core";',
      "<<<<<<< HEAD",
      'import mastectomyTypePapers from "../src/data/spikes/mastectomy-type-papers";',
      "=======",
      'import breastAxillaRtPapers from "../src/data/spikes/breast-axilla-rt-papers";',
      ">>>>>>> wave-axilla",
      "",
      "export const SPIKE_FILES: Record<string, Spike> = {",
      "  nsclc,",
      "<<<<<<< HEAD",
      '  cll, "dipg-core": dipgCore, "mastectomy-type-papers": mastectomyTypePapers,',
      "=======",
      '  "nsclc": nsclc, cll, "dipg-core": dipgCore, "breast-axilla-rt-papers": breastAxillaRtPapers,',
      ">>>>>>> wave-axilla",
      "};",
      "",
      "<<<<<<< HEAD",
      'export const NON_SPIKE_FILES = ["index", "helper-a"];',
      "=======",
      'export const NON_SPIKE_FILES = ["index", "helper-b"];',
      ">>>>>>> wave-axilla",
      "",
    ].join("\n");

    const res = resolveRegistryText("scripts/spike-sources.ts", conflicted);
    // "nsclc" appeared as shorthand on line 1 of HEAD and quoted `"nsclc": nsclc` on line 2 of OTHER: must appear once!
    const nsclcMentions = res.resolved.split("SPIKE_FILES")[1].split("NON_SPIKE_FILES")[0].match(/nsclc/g) ?? [];
    expect(nsclcMentions).toHaveLength(1);
    expect(res.resolved).toContain(
      '  cll, "dipg-core": dipgCore, "mastectomy-type-papers": mastectomyTypePapers, "breast-axilla-rt-papers": breastAxillaRtPapers,',
    );
    expect(res.resolved).toContain('export const NON_SPIKE_FILES = ["index", "helper-a", "helper-b"];');
  });

  it("heals duplicate identical keys while rejecting duplicate keys with conflicting values", () => {
    // Simulates a file where an earlier bad line-union duplicated `cll` and `"dipg-core": dipgCore`
    const duplicatedSameValue = [
      'import cll from "../src/data/spikes/cll";',
      'import dipgCore from "../src/data/spikes/dipg-core";',
      'import a from "../src/data/spikes/a";',
      'import b from "../src/data/spikes/b";',
      "export const SPIKE_FILES: Record<string, Spike> = {",
      '  cll, "dipg-core": dipgCore, a,',
      '  cll, "dipg-core": dipgCore, b,',
      "};",
      "",
    ].join("\n");

    const healed = resolveRegistryText("scripts/spike-sources.ts", duplicatedSameValue);
    const body = healed.resolved.split("{")[1].split("}")[0];
    expect(body.match(/\bcll\b/g)).toHaveLength(1);
    expect(body.match(/dipg-core/g)).toHaveLength(1);
    expect(body).toContain("a");
    expect(body).toContain("b");

    const conflictingKey = [
      'import fooA from "../src/data/spikes/foo-a";',
      'import fooB from "../src/data/spikes/foo-b";',
      "export const SPIKE_FILES: Record<string, Spike> = {",
      "<<<<<<< HEAD",
      '  "foo": fooA,',
      "=======",
      '  "foo": fooB,',
      ">>>>>>> other",
      "};",
      "",
    ].join("\n");
    expect(() => resolveRegistryText("scripts/spike-sources.ts", conflictingKey)).toThrow(
      /Conflicting value for key "foo" in SPIKE_FILES/,
    );
  });
});

describe("resolve-slice-merge: src/lib/reasoning/argument-schema.ts conflicts", () => {
  it("unions ENDPOINTS (with comments & deduplication) and ENDPOINT_FAMILY (grouped by family)", () => {
    const conflicted = [
      "export const ENDPOINTS = [",
      '  "overall-survival", "progression-free-survival",',
      '  "adverse-event",',
      "<<<<<<< HEAD",
      "  // Breast survivorship outcomes.",
      '  "premature-ovarian-insufficiency", "quality-of-life",',
      "=======",
      "  // Hepatocellular decompensation and shared QoL outcomes.",
      '  "quality-of-life", "hepatic-decompensation", "portal-vein-invasion-detection",',
      ">>>>>>> wave-hcc",
      "] as const;",
      "export type Endpoint = (typeof ENDPOINTS)[number];",
      "",
      "export function keepEngineCodeUntouched(): number { return 42; }",
      "",
      "export const ENDPOINT_FAMILY: Record<Endpoint, string> = {",
      '  "overall-survival": "death",',
      '  "progression-free-survival": "event",',
      "<<<<<<< HEAD",
      '  "adverse-event": "harm", "premature-ovarian-insufficiency": "harm",',
      '  "quality-of-life": "function",',
      "=======",
      '  "adverse-event": "harm", "hepatic-decompensation": "harm",',
      '  "quality-of-life": "function",',
      '  "portal-vein-invasion-detection": "detection",',
      ">>>>>>> wave-hcc",
      "};",
      "",
    ].join("\n");

    const res = resolveRegistryText("src/lib/reasoning/argument-schema.ts", conflicted);
    expect(res.kind).toBe("argument");
    // "quality-of-life" was added by BOTH branches: must appear once in ENDPOINTS and once in ENDPOINT_FAMILY!
    const epSection = res.resolved.split("export type Endpoint")[0];
    const famSection = res.resolved.split("ENDPOINT_FAMILY")[1];
    expect(epSection.match(/"quality-of-life"/g)).toHaveLength(1);
    expect(famSection.match(/"quality-of-life"/g)).toHaveLength(1);
    expect(epSection).toContain("// Breast survivorship outcomes.");
    expect(epSection).toContain("// Hepatocellular decompensation and shared QoL outcomes.");
    expect(epSection).toContain('"hepatic-decompensation", "portal-vein-invasion-detection"');
    expect(famSection).toContain('"hepatic-decompensation": "harm"');
    expect(famSection).toContain('"portal-vein-invasion-detection": "detection"');
    expect(res.resolved).toContain("export function keepEngineCodeUntouched(): number { return 42; }");
  });

  it("refuses conflicting ENDPOINT_FAMILY mappings, missing ENDPOINT_FAMILY keys, or non-registry engine conflicts", () => {
    const conflictingFamily = [
      'export const ENDPOINTS = ["overall-survival", "ambiguous-endpoint"] as const;',
      "export const ENDPOINT_FAMILY: Record<Endpoint, string> = {",
      '  "overall-survival": "death",',
      "<<<<<<< HEAD",
      '  "ambiguous-endpoint": "harm",',
      "=======",
      '  "ambiguous-endpoint": "function",',
      ">>>>>>> other",
      "};",
      "",
    ].join("\n");
    expect(() => resolveRegistryText("src/lib/reasoning/argument-schema.ts", conflictingFamily)).toThrow(
      /Conflicting value for key "ambiguous-endpoint" in ENDPOINT_FAMILY/,
    );

    const missingFamily = [
      "export const ENDPOINTS = [",
      "<<<<<<< HEAD",
      '  "overall-survival",',
      "=======",
      '  "overall-survival", "forgot-family",',
      ">>>>>>> other",
      "] as const;",
      'export const ENDPOINT_FAMILY: Record<Endpoint, string> = { "overall-survival": "death" };',
      "",
    ].join("\n");
    expect(() => resolveRegistryText("src/lib/reasoning/argument-schema.ts", missingFamily)).toThrow(
      /Merged ENDPOINTS missing from ENDPOINT_FAMILY: forgot-family/,
    );

    const engineConflict = [
      'export const ENDPOINTS = ["overall-survival"] as const;',
      "<<<<<<< HEAD",
      "export const CROSSOVER_IMBALANCE_PP = 15;",
      "=======",
      "export const CROSSOVER_IMBALANCE_PP = 20;",
      ">>>>>>> other",
      'export const ENDPOINT_FAMILY: Record<Endpoint, string> = { "overall-survival": "death" };',
      "",
    ].join("\n");
    expect(() => resolveRegistryText("src/lib/reasoning/argument-schema.ts", engineConflict)).toThrow(
      /outside additive registry regions/,
    );
  });
});

describe("resolve-slice-merge: diff3 markers, malformed markers, in-place file resolution, and --check fault detection", () => {
  it("supports diff3 (|||||||) additive conflicts and rejects diff3 deletions", () => {
    const additiveDiff3 = [
      'import a from "./a.json";',
      "<<<<<<< HEAD",
      'import b from "./b.json";',
      "const batches = [a, b];",
      "||||||| base",
      "const batches = [a];",
      "=======",
      'import c from "./c.json";',
      "const batches = [a, c];",
      ">>>>>>> branch-c",
      "",
    ].join("\n");
    const ok = resolveRegistryText("src/data/paper-results.ts", additiveDiff3);
    expect(ok.resolved).toContain("const batches = [a, b, c];");

    const deletionDiff3 = [
      'import a from "./a.json";',
      'import b from "./b.json";',
      "<<<<<<< HEAD",
      "const batches = [b];",
      "||||||| base",
      "const batches = [a, b];",
      "=======",
      'import c from "./c.json";',
      "const batches = [a, b, c];",
      ">>>>>>> branch-c",
      "",
    ].join("\n");
    expect(() => resolveRegistryText("src/data/paper-results.ts", deletionDiff3)).toThrow(/Non-additive conflict/);
  });

  it("rejects unclosed or stray conflict markers", () => {
    expect(() => parseConflictMarkers("<<<<<<< HEAD\nconst x = 1;\n=======\nconst x = 2;\n")).toThrow(/Unclosed conflict marker/);
    expect(() => parseConflictMarkers("const x = 1;\n=======\nconst x = 2;\n")).toThrow(/Unexpected conflict marker/);
  });

  it("resolves files in-place and --check catches unregistered batches, duplicate keys, and missing ENDPOINT_FAMILY entries", () => {
    const root = makeTempDir();
    mkdirSync(join(root, "src/data/reasoning/slice-a"), { recursive: true });
    mkdirSync(join(root, "src/data/reasoning/slice-unregistered"), { recursive: true });
    mkdirSync(join(root, "src/data/spikes"), { recursive: true });
    mkdirSync(join(root, "src/lib/reasoning"), { recursive: true });
    mkdirSync(join(root, "scripts"), { recursive: true });

    writeFileSync(join(root, "src/data/paper-results.json"), "{}");
    writeFileSync(join(root, "src/data/paper-results-unregistered.json"), "{}");
    writeFileSync(join(root, "src/data/reasoning/slice-a/index.ts"), "export const sliceA = {};");
    writeFileSync(join(root, "src/data/reasoning/slice-unregistered/index.ts"), "export const sliceU = {};");
    writeFileSync(join(root, "src/data/spikes/nsclc.ts"), "export default {};");
    writeFileSync(join(root, "src/data/spikes/missing-spike.ts"), "export default {};");

    const paperResultsPath = join(root, "src/data/paper-results.ts");
    writeFileSync(
      paperResultsPath,
      [
        'import reviewed from "./paper-results.json";',
        "<<<<<<< HEAD",
        "const batches = [reviewed];",
        "=======",
        "const batches = [reviewed];",
        ">>>>>>> other",
        "",
      ].join("\n"),
    );

    // Resolve in-place first
    const resolved = resolveRegistryFile(paperResultsPath);
    expect(resolved.hunks).toBe(1);
    expect(readFileSync(paperResultsPath, "utf8")).not.toContain("<<<<<<<");

    writeFileSync(
      join(root, "src/data/reasoning/index.ts"),
      'import { sliceA } from "./slice-a";\nconst rawSlices = [\n  ["slice-a", sliceA],\n] as const;\n',
    );
    writeFileSync(
      join(root, "src/data/spikes/index.ts"),
      'import nsclc from "./nsclc";\nconst spikes: Spike[] = [nsclc, nsclc];\n',
    );
    writeFileSync(
      join(root, "scripts/spike-sources.ts"),
      [
        'import nsclc from "../src/data/spikes/nsclc";',
        'export const SPIKE_FILES: Record<string, Spike> = { nsclc, "nsclc": nsclc };',
        'export const NON_SPIKE_FILES = ["index"];',
        "",
      ].join("\n"),
    );
    writeFileSync(
      join(root, "src/lib/reasoning/argument-schema.ts"),
      [
        'export const ENDPOINTS = ["overall-survival", "missing-family-ep"] as const;',
        'export const ENDPOINT_FAMILY: Record<Endpoint, string> = { "overall-survival": "death" };',
        "",
      ].join("\n"),
    );

    const check = checkRegistries(root);
    expect(check.ok).toBe(false);
    expect(check.problems).toEqual(
      expect.arrayContaining([
        expect.stringContaining("unregistered paper-results batch on disk: src/data/paper-results-unregistered.json"),
        expect.stringContaining('slice folder "src/data/reasoning/slice-unregistered" is not registered'),
        expect.stringContaining('duplicate entry "nsclc" in spikes array'),
        expect.stringContaining('duplicate key "nsclc" in SPIKE_FILES'),
        expect.stringContaining('spike file "src/data/spikes/missing-spike.ts" missing from SPIKE_FILES'),
        expect.stringContaining('endpoint "missing-family-ep" in ENDPOINTS has no ENDPOINT_FAMILY entry'),
      ]),
    );
  });
});

describe("resolve-slice-merge: --check counts every way paper-results.ts registers a batch", () => {
  function writePoolFixture(root: string, registryLines: string[]): void {
    mkdirSync(join(root, "src/data/reasoning"), { recursive: true });
    for (const f of ["paper-results.json", "paper-results-pushed.json", "paper-results-wrapped.json",
      "paper-results-direct.json", "paper-results-fulltext-pool1.json", "paper-results-fulltext-pool2.json"]) {
      writeFileSync(join(root, "src/data", f), "{}");
    }
    writeFileSync(
      join(root, "src/data/paper-results.ts"),
      [
        'import reviewed from "./paper-results.json";',
        "const batches: Record<string, unknown[]>[] = [",
        "  reviewed,",
        "];",
        'import pushed from "./paper-results-pushed.json"; batches.push(pushed);',
        'import { wrappedResults } from "./reasoning/wrapped"; batches.push(wrappedResults());',
        'import { ingestionPools } from "./reasoning/ingestion-pools"; for (const pool of ingestionPools) batches.push(pool.results);',
        "const byPmid: Record<string, unknown[]> = {};",
        'import direct from "./paper-results-direct.json"; import { registerDirect } from "./reasoning/direct"; registerDirect(byPmid, direct);',
        "",
      ].join("\n"),
    );
    writeFileSync(join(root, "src/data/reasoning/wrapped.ts"), 'import batch from "../paper-results-wrapped.json";\nexport const wrappedResults = () => batch;\n');
    writeFileSync(join(root, "src/data/reasoning/direct.ts"), "export function registerDirect() {}\n");
    for (const n of [1, 2]) {
      writeFileSync(
        join(root, `src/data/reasoning/pool${n}.ts`),
        `import batch from "../paper-results-fulltext-pool${n}.json";\nexport const pool${n} = definePool({ pool: ${n}, results: batch, readings: [] });\n`,
      );
    }
    writeFileSync(
      join(root, "src/data/reasoning/ingestion-pools.ts"),
      ["export const ingestionPools: IngestionPool[] = [];", ...registryLines, ""].join("\n"),
    );
  }
  const paperResultsProblems = (root: string) =>
    checkRegistries(root).problems.filter((p) => p.startsWith("src/data/paper-results.ts") || p.startsWith("src/data/reasoning/ingestion-pools.ts"));

  it("accepts the literal, push lines, wrapper calls, direct byPmid merges and registry pools", () => {
    const root = makeTempDir();
    writePoolFixture(root, [
      'import { pool1 } from "./pool1"; ingestionPools.push(pool1);',
      'import { pool2 } from "./pool2"; ingestionPools.push(pool2);',
    ]);
    expect(paperResultsProblems(root)).toEqual([]);
    expect(checkRegistries(root).summary.paperResultsBatches).toBe(6);
  });

  it("still fails a JSON batch on disk that nothing registers, and a registry pool that is imported but never pushed", () => {
    const root = makeTempDir();
    writePoolFixture(root, ['import { pool1 } from "./pool1"; ingestionPools.push(pool1);', 'import { pool2 } from "./pool2";']);
    writeFileSync(join(root, "src/data/paper-results-fulltext-stray.json"), "{}");
    expect(paperResultsProblems(root).sort()).toEqual([
      "src/data/paper-results.ts: unregistered paper-results batch on disk: src/data/paper-results-fulltext-pool2.json",
      "src/data/paper-results.ts: unregistered paper-results batch on disk: src/data/paper-results-fulltext-stray.json",
      'src/data/reasoning/ingestion-pools.ts: pool "pool2" is imported but never pushed',
    ]);
  });
});

describe("resolve-slice-merge: round-trip conflict simulation on all 5 real repository files", () => {
  it("resolves synthetic two-branch conflicts injected into the live 5 registry files", () => {
    // 1. Live src/data/paper-results.ts
    const livePaperResults = readFileSync(join(REPO_ROOT, "src/data/paper-results.ts"), "utf8");
    const prConflicted = livePaperResults
      .replace(
        /^import /m,
        '<<<<<<< HEAD\nimport syntheticA from "./paper-results-synthetic-a.json";\n=======\nimport syntheticB from "./paper-results-synthetic-b.json";\n>>>>>>> wave-b\nimport ',
      )
      // The `batches` literal now spans many lines (one entry per line at its end), so the two branches each append
      // an entry before its closing bracket, which is where a parallel round adds one.
      .replace(
        /(const batches[^\n]*\n[\s\S]*?)\n\];/,
        "$1\n<<<<<<< HEAD\n  syntheticA,\n=======\n  syntheticB,\n>>>>>>> wave-b\n];",
      );
    expect(prConflicted).toContain("  syntheticA,\n=======");
    const prResolved = resolveRegistryText("src/data/paper-results.ts", prConflicted);
    expect(prResolved.resolved).toContain("  syntheticA,\n  syntheticB,\n];");
    expect(prResolved.resolved).not.toContain("<<<<<<<");

    // 2. Live src/data/reasoning/index.ts
    const liveReasoning = readFileSync(join(REPO_ROOT, "src/data/reasoning/index.ts"), "utf8");
    const riConflicted = liveReasoning
      .replace(
        /^import /m,
        '<<<<<<< HEAD\nimport { syntheticSliceA } from "./synthetic-a";\n=======\nimport { syntheticSliceB } from "./synthetic-b";\n>>>>>>> wave-b\nimport ',
      )
      .replace(
        /\n\] as const;/,
        '\n<<<<<<< HEAD\n  ["synthetic-a", syntheticSliceA],\n=======\n  ["synthetic-b", syntheticSliceB],\n>>>>>>> wave-b\n] as const;',
      );
    const riResolved = resolveRegistryText("src/data/reasoning/index.ts", riConflicted);
    expect(riResolved.resolved).toContain('["synthetic-a", syntheticSliceA],\n  ["synthetic-b", syntheticSliceB],\n] as const;');

    // 3. Live src/data/spikes/index.ts
    const liveSpikes = readFileSync(join(REPO_ROOT, "src/data/spikes/index.ts"), "utf8");
    // The `spikes` literal spans many lines too, so each branch adds an import and an entry before its closing bracket.
    const siConflicted = liveSpikes
      .replace(
        /^import /m,
        '<<<<<<< HEAD\nimport synSpikeA from "./syn-a";\n=======\nimport synSpikeB from "./syn-b";\n>>>>>>> wave-b\nimport ',
      )
      .replace(
        /(const spikes:\s*Spike\[\]\s*=\s*\[[^\n]*\n[\s\S]*?)\n\];/,
        "$1\n<<<<<<< HEAD\n  synSpikeA,\n=======\n  synSpikeB,\n>>>>>>> wave-b\n];",
      );
    expect(siConflicted).toContain("  synSpikeA,\n=======");
    const siResolved = resolveRegistryText("src/data/spikes/index.ts", siConflicted);
    expect(siResolved.resolved).toContain("  synSpikeA,\n  synSpikeB,\n];");
    expect(siResolved.resolved).toContain('import synSpikeA from "./syn-a";');
    expect(siResolved.resolved).toContain('import synSpikeB from "./syn-b";');

    // 4. Live scripts/spike-sources.ts
    const liveSpikeSources = readFileSync(join(REPO_ROOT, "scripts/spike-sources.ts"), "utf8");
    const ssConflicted = liveSpikeSources
      .replace(
        /(import [^\n]+;\n)(\n\/\*\* File stem)/,
        '$1<<<<<<< HEAD\nimport synSpikeA from "../src/data/spikes/syn-a";\n=======\nimport synSpikeB from "../src/data/spikes/syn-b";\n>>>>>>> wave-b\n$2',
      )
      .replace(
        /(export const SPIKE_FILES:\s*Record<string,\s*Spike>\s*=\s*\{[\s\S]*?)\n\};/,
        '$1\n<<<<<<< HEAD\n  "syn-a": synSpikeA,\n=======\n  "syn-b": synSpikeB,\n>>>>>>> wave-b\n};',
      );
    const ssResolved = resolveRegistryText("scripts/spike-sources.ts", ssConflicted);
    expect(ssResolved.resolved).toContain('"syn-a": synSpikeA,');
    expect(ssResolved.resolved).toContain('"syn-b": synSpikeB,');

    // 5. Live src/lib/reasoning/argument-schema.ts
    const liveArgument = readFileSync(join(REPO_ROOT, "src/lib/reasoning/argument-schema.ts"), "utf8");
    const argConflicted = liveArgument
      .replace(
        /(export const ENDPOINTS = \[[\s\S]*?)\n\] as const;/,
        '$1\n<<<<<<< HEAD\n  "synthetic-ep-a",\n=======\n  "synthetic-ep-b",\n>>>>>>> wave-b\n] as const;',
      )
      .replace(
        /(export const ENDPOINT_FAMILY:\s*Record<Endpoint,\s*string>\s*=\s*\{[\s\S]*?)\n\};/,
        '$1\n<<<<<<< HEAD\n  "synthetic-ep-a": "event",\n=======\n  "synthetic-ep-b": "harm",\n>>>>>>> wave-b\n};',
      );
    const argResolved = resolveRegistryText("src/lib/reasoning/argument-schema.ts", argConflicted);
    expect(argResolved.resolved).toContain('"synthetic-ep-a"');
    expect(argResolved.resolved).toContain('"synthetic-ep-b"');
    expect(argResolved.resolved).toContain('"synthetic-ep-a": "event"');
    expect(argResolved.resolved).toContain('"synthetic-ep-b": "harm"');
  });
});

describe("check-freshness-ratchet: trial prose alignment ratchet", () => {
  it("passes cleanly on the live corpus (0 stale, 0 mixed)", () => {
    const report = runFreshnessRatchet();
    expect(report.ok).toBe(true);
    expect(report.stale).toBe(0);
    expect(report.mixed).toBe(0);
    expect(report.aligned).toBeGreaterThanOrEqual(124);
    expect(formatFreshnessRatchetReport(report)).toContain("0 stale, 0 mixed");
  });

  it("fails with exact trial IDs and stale figures when any trial prose is stale or mixed", () => {
    const report = evaluateFreshnessAlignment([
      {
        trial: "keynote-522",
        status: "aligned",
        prose: "EFS HR 0.63.",
        heads: [{ resultId: "kn522-efs", endpoint: "Event-free survival", figure: "HR 0.63" }],
        staleFigures: [],
        detail: "prints no figure that a later cut replaced",
      },
      {
        trial: "adaura",
        status: "stale",
        prose: "OS HR 0.49.",
        heads: [{ resultId: "adaura-os-hr-itt-2026", endpoint: "Overall survival", figure: "HR 0.52 (95% CI 0.39 to 0.71)", year: 2026 }],
        staleFigures: [{ figure: 0.49, resultId: "adaura-os-hr-itt-2023", year: 2023, head: "adaura-os-hr-itt-2026" }],
        detail: "prints 0.49 from adaura-os-hr-itt-2023 (2023)",
      },
      {
        trial: "katherine",
        status: "mixed",
        prose: "iDFS HR 0.50 and OS HR 0.66.",
        heads: [{ resultId: "katherine-idfs-hr-itt-2025", endpoint: "Invasive disease-free survival", figure: "HR 0.54 (95% CI 0.44 to 0.66)", year: 2025 }],
        staleFigures: [{ figure: 0.5, resultId: "katherine-idfs-hr-itt-2019", year: 2019, head: "katherine-idfs-hr-itt-2025" }],
        detail: "prints 0.5 from katherine-idfs-hr-itt-2019 (2019)",
      },
    ]);

    expect(report.ok).toBe(false);
    expect(report.stale).toBe(1);
    expect(report.mixed).toBe(1);
    const formatted = formatFreshnessRatchetReport(report);
    expect(formatted).toContain("FAILED: 1/3 aligned, 1 stale, 1 mixed");
    expect(formatted).toContain("[STALE] adaura: 0.49 from adaura-os-hr-itt-2023 (2023) -> latest adaura-os-hr-itt-2026 [HR 0.52 (95% CI 0.39 to 0.71)]");
    expect(formatted).toContain("[MIXED] katherine: 0.5 from katherine-idfs-hr-itt-2019 (2019) -> latest katherine-idfs-hr-itt-2025 [HR 0.54 (95% CI 0.44 to 0.66)]");
  });
});
