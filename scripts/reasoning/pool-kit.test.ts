import { execFileSync, spawnSync } from "node:child_process";
import { expect, it } from "vitest";
import { definePool, type PoolDesign, type SliceAdditions } from "../../src/data/reasoning/ingestion-pool";
import { namedSlices, type SliceAdditions as PublicAdditions } from "../../src/data/reasoning";
import { PaperResultSchema } from "../../src/lib/paper-result";
import { EvidenceLineSchema } from "../../src/lib/reasoning/argument";
import { DefeaterSchema, ENDPOINTS, GAP_KEYS } from "../../src/lib/reasoning/argument-schema";
import { SituationSchema, type Situation } from "../../src/lib/reasoning/situation";
import { resultProblems } from "./result-problems";
import { describeKind, describeSlice, exampleRows, kit, probePool, sliceGuide } from "./pool-kit";

it("accepts const tuples in the pool kit without weakening the situation schema", () => {
  const population = { cancer: "nsclc", clinicalStage: ["IV"] } as const satisfies Situation;
  const designs = { arm: {
    slice: "metastatic-nsclc", population, intervention: ["dabrafenib", "trametinib"], comparator: [], comparatorKind: "none",
  } } as const satisfies Record<string, PoolDesign>;
  const additions = {
    "metastatic-nsclc": { cohorts: [], bindings: [], claims: [], defeaters: [] },
  } as const satisfies SliceAdditions;
  const spec = {
    pool: 1, results: { "123": [] }, designs, additions,
    readings: [["example", "arm", "overall-survival", "Example limitation", "Example reading"]],
  } as const;
  const pool = definePool(spec);
  const slice: PublicAdditions[string] = { cohorts: [], bindings: [], claims: [], defeaters: [] };
  const row = PaperResultSchema.parse({ ...exampleRows().find(r => r.endpointType), id: "example" });
  pool.append("metastatic-nsclc", slice, { "123": [row] });
  expect(slice.bindings).toMatchObject([{ population, intervention: ["dabrafenib", "trametinib"], comparator: [] }]);
  expect(additions["metastatic-nsclc"].bindings).toEqual([]);
  expect(SituationSchema.parse(population)).toEqual(population);
  for (const clinicalStage of [[], ["unknown-stage"]]) expect(SituationSchema.safeParse({ ...population, clinicalStage }).success).toBe(false);
});

it("includes the allowed values used by the slice and by later pools", async () => {
  const sheet = (name: string) => sliceGuide(name, namedSlices.find(([key]) => key === name)![1] as Parameters<typeof sliceGuide>[1]);
  // The anal, melanoma and salivary situations.ts preset modules were removed at the Convex cutover, so only the
  // values the edition's own claims and bindings use can be listed. Preset listing is covered on urothelial below.
  const anal = await sheet("anal-scc");
  expect(anal).toContain("analExtent: inoperable-local-recurrence|metastatic|operable-local-recurrence");
  expect(anal).toContain("analPriorPd1: none|given");
  expect(anal).toMatch(/^phase: .*metastatic-first-line\|metastatic-later-line/m);
  const melanoma = await sheet("melanoma-io");
  expect(melanoma).toContain("cnsMetastasisStatus: none|stable-treated|active-untreated|active-progressing|leptomeningeal");
  const salivary = await sheet("salivary-gland");
  expect(salivary).toContain("salivaryNtrk: fusion|absent");
  expect(salivary).toContain("disease: breast-cancer|melanoma|solid-tumours");
  for (const output of [anal, melanoma, salivary]) expect(Buffer.byteLength(output)).toBeLessThan(6000);
});

it("prints the same usage for --help and -h", () => {
  const help = (flag: string) => execFileSync(process.execPath,
    ["--import", "tsx", "scripts/reasoning/pool-kit.ts", flag], { encoding: "utf8" });
  const usage = help("--help");
  expect(help("-h")).toBe(usage);
  for (const option of ["Usage:", "--probe", "--kind", "--field", "--slice", "--slices", "--match"]) expect(usage).toContain(option);
});

it("lists exactly the registered slice IDs in sorted order", () => {
  const output = execFileSync(process.execPath, ["--import", "tsx", "scripts/reasoning/pool-kit.ts", "--slices"], { encoding: "utf8" });
  expect(output).toBe(namedSlices.map(([name]) => name).sort().join("\n") + "\n");
});

it("keeps cohorts and interventions visible alongside long preset lists and expands a named preset", async () => {
  const name = "urothelial-treatment";
  const slice = namedSlices.find(([key]) => key === name)![1] as Parameters<typeof sliceGuide>[1];
  const sheet = await sliceGuide(name, slice);
  expect(Buffer.byteLength(sheet)).toBeLessThan(6000);
  expect(sheet).toMatch(/Use --match NAME to expand: .*highRisk/);
  expect(sheet).toMatch(/cohort IDs \([1-9]/);
  expect(sheet).toMatch(/intervention\/comparator \([1-9]/);
  expect(await sliceGuide(name, slice, "highRisk")).toMatch(/^highRisk: urothelial; .* OR .*urothelialNac=none/m);
});

it("warns about stale situation keys on one line even in a filtered slice", () => {
  const guide = describeSlice("example", { cohorts: [], claims: [], bindings: [] }, "absent");
  expect(guide).toMatch(/^Warning: .*applicability only if binding\.population differs from claim\.situation on that key\..*defeater text.*stale keys.*gates\.test\.ts\.$/m);
});

it("reports unfiltered cohort and unique intervention counts when a filter matches nothing", () => {
  const slice = {
    cohorts: [{ id: "group", description: "Example" }], bindings: [],
    claims: [{ id: "example", statement: "Example", kind: "effect" as const, situation: { cancer: "breast" },
      intervention: ["a", "b"], comparator: ["a"] }],
  };
  const sheet = describeSlice("example", slice, "absent");
  expect(sheet).toContain("cohort IDs (0 matching of 1 total)");
  expect(sheet).toContain("intervention/comparator (0 matching of 2 total)");
  expect(describeSlice("example", { ...slice, claims: [] }, "absent")).toContain("intervention/comparator (0/0)");
});

it("prints compact sheets for wired slices, including earlier pools and live note keys", () => {
  // Reuse Vitest's loaded corpus instead of starting a second graph in a child process.
  const sheets = ["metastatic-colorectal", "metastatic-nsclc"].map(name => {
    const [, slice] = namedSlices.find(([key]) => key === name)!;
    return describeSlice(name, slice as Parameters<typeof describeSlice>[1]) + "\n";
  });
  for (const sheet of sheets) {
    expect(Buffer.byteLength(sheet)).toBeLessThan(4000);
    expect(sheet).toContain(GAP_KEYS.join(" "));
    expect(sheet).toContain(ENDPOINTS.join(" "));
    expect(sheet).toContain("PaperResult.endpoint is free-form");
    expect(sheet).toContain("observation for comparatorKind");
    expect(sheet).toContain(DefeaterSchema.shape.kind.options.join(" "));
    expect(sheet).toMatch(/applicability .*\bconfounded\b/);
    expect(sheet).not.toMatch(/\b(confounding|interaction-untested)\b/);
    expect(sheet).toContain("--match");
    SituationSchema.parse(JSON.parse(/^example: (.+)$/m.exec(sheet)![1]));
  }
  expect(sheets[0]).toMatch(/^slice metastatic-colorectal\n/);
  for (const token of ["mcrc-kn", "chronos-molecular", "rasStatus", "folfox"]) expect(sheets[0]).toContain(token);
  // The slice has outgrown the sheet's budget, so a token beyond it is reached with --match, whole.
  const [, colorectal] = namedSlices.find(([key]) => key === "metastatic-colorectal")!;
  expect(describeSlice("metastatic-colorectal", colorectal as Parameters<typeof describeSlice>[1], "egfr-antibody"))
    .toContain("strategy:chemotherapy-plus-egfr-antibody");
  expect(sheets[1]).toMatch(/^slice metastatic-nsclc\n/);
  for (const token of ["flaura-itt", "driverAlteration", "osimertinib", "gefitinib"]) expect(sheets[1]).toContain(token);
});

it("finds cohorts beyond the byte limit by ID, trial or description without cutting a token", () => {
  const cohorts = Array.from({ length: 500 }, (_, i) => ({ id: "cohort-" + i, description: "Example" }));
  const slice = { claims: [], bindings: [], cohorts: [...cohorts, { id: "last", trial: "trial-name", description: "Extension" }] };
  const sheet = describeSlice("example", slice);
  expect(Buffer.byteLength(sheet + "\n")).toBeLessThan(4000);
  expect(sheet).not.toContain("last");
  expect(sheet).toMatch(/^cohort IDs \(\d+\/501\): (cohort-\d+ ?)+$/m);
  for (const term of ["last", "trial-name", "EXTENSION"])
    expect(describeSlice("example", slice, term)).toContain("cohort IDs (1/1): last");
});

it("distinguishes required schema fields and stricter batch checks", () => {
  const ratio = describeKind("relative-effect");
  expect(ratio).toContain("measure hazard-ratio|odds-ratio|risk-ratio|rate-ratio");
  expect(ratio).toContain("effectTime?");
  expect(ratio).toContain("Supply id and cohort");
  expect(describeKind("correlation")).not.toContain("Supply id");
});

it("returns only the requested input shape and refuses invented fields", () => {
  expect(describeKind("relative-effect", "effectTime")).toContain('"until"');
  expect(() => describeKind("correlation", "id")).toThrow("no field");
  expect(() => describeKind("correlation", "constructor")).toThrow("no field");
  expect(() => describeKind("continuous-summary", ["unknown", "groups"])).toThrow("no field unknown");
  expect(() => describeKind("survival")).toThrow("Choose a kind");
});

it("prints each repeated --field in order with the same JSON as a single request", () => {
  const kind = "continuous-summary";
  const run = (...args: string[]) => execFileSync(process.execPath,
    ["--import", "tsx", "scripts/reasoning/pool-kit.ts", "--kind", kind, ...args], { encoding: "utf8" });
  const fields = ["groups", "difference", "hypothesisTest"];
  expect(run("--field", "groups")).toBe(describeKind(kind, "groups") + "\n");
  expect(run("--field", "groups", "--field=difference", "--field", "hypothesisTest"))
    .toBe(fields.map(field => describeKind(kind, field) + "\n").join(""));
});

it("prints kinds in request order and applies every requested field to each kind", () => {
  const run = (...args: string[]) => execFileSync(process.execPath,
    ["--import", "tsx", "scripts/reasoning/pool-kit.ts", ...args], { encoding: "utf8" });
  const kinds = ["relative-effect", "observed-proportion"];
  const args = ["--kind", kinds[0], "--kind=" + kinds[1]];
  expect(run("--kind", kinds[0])).toBe(describeKind(kinds[0]) + "\n");
  expect(run(...args)).toBe(kinds.map(k => describeKind(k) + "\n").join(""));
  expect(run("--kind", kinds.join(","))).toBe(kinds.map(k => describeKind(k) + "\n").join(""));
  expect(run("--kind", kinds.join(", "), "--kind", "correlation", "--field", "kind"))
    .toBe([...kinds, "correlation"].map(k => describeKind(k, "kind") + "\n").join(""));
  expect(run(...args, "--field", "kind", "--field", "source"))
    .toBe(kinds.map(k => describeKind(k, ["kind", "source"]) + "\n").join(""));
});

it("prints live enums, the lineage rule and both table shapes within eight examples", () => {
  const output = kit();
  expect(output).toContain('import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";');
  expect(output).toContain("as const satisfies Situation");
  expect(output).toContain("as const satisfies Record<string, PoolDesign>");
  expect(output).toContain("as const satisfies SliceAdditions");
  expect(output).toContain("analysis (if stated): " + JSON.parse(describeKind("relative-effect", "analysis")).enum.join("|"));
  expect(output).toContain("inference: " + EvidenceLineSchema.shape.inference.options.join("|"));
  expect(output).toContain("crosses no effect");
  expect(output).toContain('contextHeader: { location: "Table 1", text:');
  expect(output).toContain("No matching oncology slice? Keep results unbound with additions: {}, readings: [].");
  const rows = output.split("\n").filter(line => line.startsWith("- {")).map(line => PaperResultSchema.parse(JSON.parse(line.slice(2))));
  expect(rows).toHaveLength(8);
  for (const row of rows) expect(resultProblems(row)).toEqual([]);
  expect(rows.slice(0, 2).map(r => r.kind)).toEqual(["reported-percentage", "observed-proportion"]);
  for (const row of rows.slice(0, 2)) {
    expect(row.source.location).toMatch(/^table\s*\d/i);
    expect(row.source.text).toContain("|");
  }
});

const survival = {
  id: "duration", cohort: "study", kind: "median-time-to-event", groupBasis: "single-group",
  population: "Participants", endpoint: "Survival", endpointType: "clinical", timeOrigin: "not-stated",
  unit: "months", groups: [{ group: "All", median: 6 }],
  source: { section: "full-text", text: "Median survival was 6 months." },
  context: { text: "Twelve participants entered the study." },
};
const population = { cancer: "nsclc" };
const reading = (statement: string, result = "duration") => definePool({
  pool: 999, results: { "123": [survival, { ...survival, id: "other", source: { ...survival.source, text: "6 months for 37 patients." } }] },
  additions: { "metastatic-nsclc": { claims: [], bindings: [], cohorts: [], defeaters: [] } },
  readings: [[result, { slice: "metastatic-nsclc", population }, "overall-survival", "Only one group.", statement]],
});

it("grounds numbers only in cited evidence, including context, and leaves TTE gaps advisory", () => {
  const ok = probePool(reading("Median survival was 6 months among 12 participants."));
  expect(ok).toMatchObject({ total: 2, timed: 2, bindings: 1, claims: 1, problems: [] });
  expect(ok.warnings[0]).toContain("123[0] duration: TTE missing structured n, timeOrigin, nEvents");
  expect(probePool(reading("Median survival was 6 months among 37 participants.")).problems)
    .toEqual(["duration-claim: ungrounded statement number 37"]);
  expect(probePool(reading("Survival.", "absent")).problems).toEqual(["Missing Pool 999 result absent"]);
});

it("flags missing and duplicate bindings without requiring a claim for every paper result", () => {
  const pool = definePool({
    pool: 999, results: { "123": [survival] }, readings: [],
    additions: { "metastatic-nsclc": {
      cohorts: [], defeaters: [],
      bindings: Array(2).fill({ result: "unknown", population, endpoint: "overall-survival" }),
      claims: [{ id: "summary", kind: "rate", situation: population, statement: "Median survival was 6 months.",
        evidence: [{ result: "duration", inference: "rate-description", direction: "supports" }] }],
    } },
  });
  expect(probePool(pool).problems).toEqual(expect.arrayContaining([
    "unknown: duplicate binding", "unknown: binding has no pool result", "summary <- duration: missing binding",
  ]));
});

it("refuses to probe a pool with no module and rejects invalid selectors", () => {
  const probe = (id: string) => spawnSync(process.execPath,
    ["--import", "tsx", "scripts/reasoning/pool-kit.ts", "--probe", id], { encoding: "utf8" });
  // The numbered pool modules left with the Convex cutover. Pools now arrive as bundles (see bundleSection).
  const gone = probe("441");
  expect(gone.status).not.toBe(0);
  expect(gone.stderr).toContain("Expected one module for pool 441, found 0");
  expect(probe("../441").stderr).toContain("expects a pool number");
});
