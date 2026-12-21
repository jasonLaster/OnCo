import { describe, expect, it } from "vitest";
import { ADDED_GROUP_CHARACTERISTICS, CANONICAL_ENDPOINT_TABLE } from "../src/lib/canonical-endpoints";
import { PaperResultSchema } from "../src/lib/paper-result";
import { BaselineV3Schema, EndpointV3Schema, PaperResultsV3Schema } from "../src/lib/paper-result-v3";
import { migratePaperV3, publicationFromV3 } from "../src/lib/paper-result-v3-migrate";
import type { Publication } from "../src/lib/reasoning/cohort-depth";
import { migrateCorpus, verifyResults } from "./migrate-paper-results-v3";

// Synthetic fixtures. No graph or corpus imports until the final test.
const common = {
  endpoint: "Outcome", population: "Sample", cohort: "sample", groupBasis: "assigned-treatment",
  source: { section: "abstract", text: "Marker positive, category X. A 1/3, B 2/4." },
};
const estimate = PaperResultSchema.parse({
  ...common, id: "estimate", kind: "observed-proportion", assessment: "End", analysis: "secondary",
  groups: [{ group: "A", numerator: 1, denominator: 3 }, { group: "B", numerator: 2, denominator: 4 }],
  subgroup: { definition: "Marker positive", basis: "measured-characteristic", containedIn: "sample", formedAt: "before-randomization" },
});
const contrast = { ...common, modifier: "Marker", contrast: "A versus B", strata: ["positive", "negative"] };
const test = PaperResultSchema.parse({ ...contrast, id: "test", kind: "interaction-test", hypothesisTest: { pValue: 0.2 } });
const claim = PaperResultSchema.parse({ ...contrast, id: "claim", kind: "effect-modification-claim", claim: "consistent", support: "statement-only" });
const context = { biomarkerDefinitions: [{ name: "Marker" }] };

function publication(): Publication {
  return {
    pmid: "11", scope: "Fixture", inspected: ["table"],
    analyses: [{ id: "a", cohort: "sample", endpoint: common.endpoint, arms: ["A", "B"], selection: "other", model: "model", scale: "response" }],
    families: [{ id: "marker", analysis: "a", modifier: "Marker", prespecified: null, structure: "exclusive", unclassified: null,
      timing: { at: "unknown", basis: "unknown", evidence: "table" },
      levels: [{ id: "pos", definition: "Positive", sourceLabel: "Marker positive" }, { id: "neg", definition: "Negative" }] }],
    baselines: [],
    rows: [
      { id: "positive", analysis: "a", kind: "estimate", status: "verified", result: "estimate", levels: ["pos"], regions: ["table"] },
      { id: "negative", analysis: "a", kind: "estimate", status: "pending", levels: ["neg"], regions: ["table"] },
      { id: "interaction", analysis: "a", kind: "test", status: "verified", result: "test", family: "marker",
        levels: ["pos","neg"], appliesTo: ["positive","negative"], regions: ["table"], model: "model", scale: "response", contrast: contrast.contrast },
    ],
  };
}

describe("v3 fixtures", () => {
  it("validates each code and its metadata together, retaining the original endpoint fields", () => {
    for (const { code, slug, family, directionOfBenefit, isSurrogateFor } of CANONICAL_ENDPOINT_TABLE) {
      const entry = { label: "Printed wording", code, slug, family, directionOfBenefit, isSurrogateFor };
      expect(EndpointV3Schema.parse(entry)).toEqual(entry);
    }
    const d = migratePaperV3("11", [PaperResultSchema.parse({ ...estimate, endpoint: "Progression-free survival" })]);
    const [entry] = Object.values(d.endpoints);
    expect(entry).toMatchObject({ label: "Progression-free survival", canonical: "pfs", idFrom: "label",
      code: "pfs", slug: "progression-free-survival", family: "event", directionOfBenefit: "higher-is-better", isSurrogateFor: ["os"] });
    expect(EndpointV3Schema.safeParse({ ...entry, slug: "overall-survival" }).success).toBe(false);
    expect(EndpointV3Schema.safeParse({ ...entry, isSurrogateFor: [] }).success).toBe(false);
    expect(EndpointV3Schema.safeParse({ ...entry, directionOfBenefit: "neutral" }).success).toBe(false);
  });

  it("keeps review provenance separate from new label matches and preserves unmatched wording", () => {
    const labels = ["Partial response", "Stable disease", "adverse-event-death", "Unmapped outcome", "Baseline age"];
    const rows = labels.map((endpoint, i) => PaperResultSchema.parse({ ...estimate, endpoint, id: "estimate-" + i }));
    const review = { pmid: "11", reviewedBy: "fixture", endpoints: {
      "Partial response": { decision: "none" }, "Stable disease": { decision: "unsure", note: "Ambiguous" },
    } } as const;
    const d = migratePaperV3("11", rows, { review });
    const endpoints = d.results.map(r => d.endpoints[r.endpoint!]);
    expect(endpoints.map(e => e.label)).toEqual(labels);
    expect(endpoints.map(e => e.code)).toEqual(["pr", undefined, "ae-death", undefined, undefined]);
    expect(endpoints[0]).toMatchObject({ slug: "partial-response", idFrom: "review" });
    expect(endpoints[0].canonical).toBeUndefined();
    expect(d.decisions).toEqual(review);
    verifyResults(rows, d, { review });
  });

  it("refines other without replacing specific decisions or guessing between multiple matches", () => {
    const labels = ["Rural", "Urban", "Female, 2017", "Unspecified"];
    const rows = labels.map((definition, i) => PaperResultSchema.parse({ ...estimate, id: "estimate-" + i,
      subgroup: { definition, basis: "measured-characteristic" } }));
    const review = { pmid: "11", reviewedBy: "fixture", groups: {
      Rural: { decision: "characteristic", characteristic: "other", evidence: "Fixture" },
      Urban: { decision: "characteristic", characteristic: "stage", evidence: "Fixture" },
    } } as const;
    const d = migratePaperV3("11", rows, { review });
    expect(Object.values(d.subgroupFamilies).map(f => [f.characteristic, f.v2Characteristic])).toEqual([
      ["geography-region", "other"], ["stage", undefined], ["unknown", undefined], ["unknown", undefined],
    ]);
    expect(d.decisions).toEqual(review);
    verifyResults(rows, d, { review });
  });

  it("classifies subgroup-only markers without treating parents or levels as arms", () => {
    const d = migratePaperV3("11", [estimate, test, claim], context);
    expect(Object.keys(d.groups)).toEqual(["a", "b"]);
    const [r, t, c] = d.results;
    expect(r.analysisRole).toBe("secondary");
    expect(d.analyses[r.analysis!].arms).toEqual(["a", "b"]);
    const f = Object.values(d.subgroupFamilies).find(f => f.levels[0].key === r.strata![0])!;
    expect(f).toMatchObject({ characteristic: "biomarker", biomarker: "marker", prespecified: null, structure: null,
      timing: { at: "unknown", formedAt: "before-randomization" } });
    expect(f.levels[0].parentCohort).toBe("sample");
    for (const row of [t, c]) {
      expect(row.appliesTo).toEqual([]);
      expect(row.levels).toEqual(d.subgroupFamilies[row.family!].levels.map(l => l.key));
      const invalid = structuredClone(d);
      delete invalid.results.find(x => x.id === row.id)!.appliesTo;
      expect(PaperResultsV3Schema.safeParse(invalid).success).toBe(false);
    }
    verifyResults([estimate, test, claim], d);
  });

  it("keeps population wording and review evidence even when the label leaves groups", () => {
    const raw = PaperResultSchema.parse({ ...estimate, subgroup: { definition: "Markerless", basis: "measured-characteristic", containedIn: "All participants" } });
    const review = { pmid: "11", reviewedBy: "fixture", groups: { Markerless: {
      decision: "characteristic", characteristic: "stage", evidence: "Fixture only",
    } } } as const;
    const d = migratePaperV3("11", [raw], { ...context, review });
    const [f] = Object.values(d.subgroupFamilies);
    expect(f.characteristic).toBe("stage");
    expect(f.biomarker).toBeUndefined();
    expect(d.decisions).toEqual(review);
    expect(d.populations[f.levels[0].parentPopulation!].label).toBe("All participants");
    expect(Object.keys(d.groups)).toEqual(["a","b"]);
  });

  it("retains an unresolved id without inventing a cohort or a population", () => {
    const raw = PaperResultSchema.parse({ ...estimate, subgroup: { definition: "X", basis: "measured-characteristic", containedIn: "unknown-parent" } });
    const d = migratePaperV3("11", [raw]);
    expect(d.results[0].reportedSubgroup?.parent).toEqual({ kind: "unresolved", label: "unknown-parent" });
    expect(d.groups["unknown-parent"]).toBeUndefined();
    verifyResults([raw], d);
  });

  it("rejects a missing parent level and detects a changed source quote", () => {
    const d = migratePaperV3("11", [estimate]);
    const [r] = d.results;
    const f = Object.values(d.subgroupFamilies)[0];
    f.levels[0].parentLevel = "absent";
    expect(() => PaperResultsV3Schema.parse(d)).toThrow(/parent level/);
    r.source.text = "Changed";
    expect(() => verifyResults([estimate], d)).toThrow(/missing/);
  });

  it("keeps pending inventory targets out of result links and rejects mismatched links", () => {
    const p = publication();
    const d = migratePaperV3("11", [estimate, test], context, p);
    expect(d.results[1].appliesTo).toEqual(["estimate"]);
    expect(publicationFromV3(d)).toEqual(p);
    d.results[1].appliesTo = ["negative"];
    expect(() => PaperResultsV3Schema.parse(d)).toThrow(/target/);
    p.analyses[0].arms.reverse();
    expect(() => migratePaperV3("11", [estimate, test], context, p)).toThrow(/orientation/);
  });

  it("requires one direct span for a joint estimate and distinct families", () => {
    const p = publication();
    p.rows = [{ id: "joint", analysis: "a", kind: "estimate", status: "verified", result: "estimate",
      levels: ["pos","x"], regions: ["table"], jointRegion: "table" }];
    p.families.push({ ...p.families[0], id: "category", modifier: "Category", levels: [{ id: "x", definition: "X", sourceLabel: "category X" }] });
    const d = migratePaperV3("11", [estimate], context, p);
    const [r] = d.results;
    expect(r.jointSource).toEqual(r.source);
    r.strata = ["pos","neg"];
    expect(() => PaperResultsV3Schema.parse(d)).toThrow(/Invalid stratum/);
    r.strata = ["pos","x"];
    delete r.jointSource;
    expect(() => PaperResultsV3Schema.parse(d)).toThrow(/joint source/);
    p.families[1].levels[0].sourceLabel = "category Y";
    expect(() => migratePaperV3("11", [estimate], context, p)).toThrow(/source label/);
  });

  it("validates gaps and nested ancestry without inferring absence from a missing test", () => {
    const p = publication();
    p.rows.pop();
    p.rows[1].status = "unreported";
    p.rows[1].inspected = ["table"];
    const d = migratePaperV3("11", [estimate], context, p);
    expect(d.gaps.map(g => g.kind)).toEqual(["unreported"]);
    d.gaps[0].inspected = [];
    expect(PaperResultsV3Schema.safeParse(d).success).toBe(false);
    d.gaps[0].inspected = ["table"];
    const f = d.subgroupFamilies.marker;
    f.structure = "nested";
    f.levels[0].parentLevel = "neg";
    PaperResultsV3Schema.parse(d);
    f.levels[1].parentLevel = "pos";
    expect(() => PaperResultsV3Schema.parse(d)).toThrow(/parent level/);
  });

  it("checks printed precision, partitions and conflicts separately", () => {
    const b = { variable: "Marker", unit: "people", eligible: 4, measured: 3, missing: 1, partition: "exclusive-complete",
      levels: [{ id: "pos", n: 1, percent: 33.3, decimals: 1 }, { id: "neg", n: 2 }], source: { type: "prose", text: "Fixture" } };
    expect(BaselineV3Schema.parse(b)).toEqual(b);
    expect(() => BaselineV3Schema.parse({ ...b, missing: 0 })).toThrow(/measured/);
    b.levels[0].percent = 33.4;
    expect(() => BaselineV3Schema.parse(b)).toThrow(/percentage/);
    expect(BaselineV3Schema.parse({ ...b, conflict: "Printed values disagree" }).levels[0].percent).toBe(33.4);
  });

  it("detects a value reassigned to another arm even if the multiset stays the same", () => {
    const d = migratePaperV3("11", [estimate]);
    const [r] = d.results;
    if (r.kind !== "estimate") throw Error("Expected estimate");
    const [a,b] = r.estimates!;
    [a.count,b.count] = [b.count,a.count];
    expect(() => verifyResults([estimate], d)).toThrow(/misplaced/);
  });
});

it("proves every live result, review and pilot survives serialized v3 conversion", async () => {
  const added = new Set<string>(ADDED_GROUP_CHARACTERISTICS);
  const codes = new Set<string>();
  const taxonomy = { endpoints: 0, matched: 0, v2Canonical: 0, surrogateLinks: 0, rowsWithEndpoint: 0, rowsMatched: 0,
    classifiedFamilies: 0, expandedFamilies: 0, refinedOther: 0 };
  const report = await migrateCorpus(d => {
    for (const e of Object.values(d.endpoints)) {
      taxonomy.endpoints++;
      if (e.canonical) taxonomy.v2Canonical++;
      if (e.code) {
        taxonomy.matched++;
        codes.add(e.code);
      }
      taxonomy.surrogateLinks += e.isSurrogateFor?.length ?? 0;
    }
    for (const r of d.results) {
      if (!r.endpoint) continue;
      taxonomy.rowsWithEndpoint++;
      if (d.endpoints[r.endpoint].code) taxonomy.rowsMatched++;
    }
    for (const f of Object.values(d.subgroupFamilies)) {
      if (f.characteristic !== "unknown" && f.characteristic !== "other") taxonomy.classifiedFamilies++;
      if (added.has(f.characteristic)) taxonomy.expandedFamilies++;
      if (f.v2Characteristic === "other") taxonomy.refinedOther++;
    }
  });
  console.log(JSON.stringify({ ...report, taxonomy: { ...taxonomy, distinctCodes: codes.size } }));
  expect(taxonomy.matched).toBeGreaterThan(taxonomy.v2Canonical);
  expect(taxonomy.expandedFamilies).toBeGreaterThan(0);
  expect(taxonomy.refinedOther).toBeGreaterThan(0);
  expect(report).toMatchObject({ pilots: 9, changedRows: 0, droppedRecords: 0, uncoveredValues: 0, misplacedNumbers: 0 });
  expect(report.results).toBeGreaterThan(85000);
  expect(report.papers).toBeGreaterThan(2900);
  expect(report.reviews).toBeGreaterThanOrEqual(2769);
  expect(report.joint).toBeGreaterThanOrEqual(2);
  expect(report.targets).toBeGreaterThan(0);
}, 600_000);
