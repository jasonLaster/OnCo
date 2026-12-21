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
      const entry = { label: "Printed wording", code, codeFrom: "rule", slug, family, directionOfBenefit, isSurrogateFor };
      expect(EndpointV3Schema.parse(entry)).toEqual(entry);
    }
    const d = migratePaperV3("11", [PaperResultSchema.parse({ ...estimate, endpoint: "Progression-free survival" })]);
    const [entry] = Object.values(d.endpoints);
    expect(entry).toMatchObject({ label: "Progression-free survival", canonical: "pfs", idFrom: "label",
      code: "pfs", codeFrom: "label", slug: "progression-free-survival", family: "event", directionOfBenefit: "higher-is-better", isSurrogateFor: ["os"] });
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
    expect(endpoints.map(e => e.code)).toEqual([undefined, undefined, "ae-death", undefined, undefined]);
    expect(endpoints.map(e => e.codeFrom)).toEqual([undefined, undefined, "rule", undefined, undefined]);
    // A rule's match for a label reviewed as "none" is a suggestion. It carries no code, taxonomy or review provenance.
    expect(endpoints[0]).toEqual({ label: "Partial response", idFrom: "review", suggestedCode: "pr" });
    expect(endpoints[1].suggestedCode).toBeUndefined();
    // A Table 1 characteristic is routed to a baseline, never coded as an outcome.
    expect(endpoints[4]).toMatchObject({ baseline: "age" });
    expect(d.decisions).toEqual(review);
    verifyResults(rows, d, { review });
  });

  it("never reports a heuristic code as a reviewer's decision", () => {
    const labels = ["Partial response", "Time to response", "Time alive after randomisation"];
    const rows = labels.map((endpoint, i) => PaperResultSchema.parse({ ...estimate, endpoint, id: "estimate-" + i }));
    const review = { pmid: "11", reviewedBy: "fixture", endpoints: {
      "Partial response": { decision: "none" }, "Time to response": { decision: "none" },
      "Time alive after randomisation": { decision: "canonical", canonical: "os", evidence: "Death from any cause" },
    } } as const;
    const d = migratePaperV3("11", rows, { review });
    for (const e of Object.values(d.endpoints)) {
      if (e.idFrom === "review" && !e.canonical) expect(e.code, e.label).toBeUndefined();
      if (e.code) expect(e.codeFrom === "review", e.label).toBe(e.idFrom === "review" && e.canonical === e.code);
    }
    const byLabel = Object.fromEntries(Object.values(d.endpoints).map(e => [e.label, e]));
    expect(byLabel["Time to response"]).toEqual({ label: "Time to response", idFrom: "review", suggestedCode: "time-to-response" });
    expect(byLabel["Time alive after randomisation"]).toMatchObject({ code: "os", codeFrom: "review", idFrom: "review", canonical: "os" });
    // Relabelling the suggestion as a code, from a rule or from the review, fails validation.
    const key = Object.keys(d.endpoints).find(k => d.endpoints[k].label === "Partial response")!;
    const taxonomy = { slug: "partial-response", family: "response", directionOfBenefit: "higher-is-better" };
    for (const codeFrom of ["rule", "review", "label"]) {
      const forged = structuredClone(d);
      forged.endpoints[key] = { label: "Partial response", idFrom: "review", code: "pr", codeFrom, ...taxonomy } as never;
      expect(PaperResultsV3Schema.safeParse(forged).success, codeFrom).toBe(false);
    }
    // A rule code on an endpoint whose label a reviewer decided fails too, even without idFrom.
    const forged = structuredClone(d);
    forged.endpoints[key] = { label: "Partial response", code: "pr", codeFrom: "rule", ...taxonomy } as never;
    expect(PaperResultsV3Schema.safeParse(forged).success).toBe(false);
    verifyResults(rows, d, { review });
  });

  it("routes Table 1 rows to baselines before any outcome vocabulary", () => {
    const labels = ["Age at diagnosis", "Female sex", "Body mass index", "Overall survival"];
    const rows = labels.map((endpoint, i) => PaperResultSchema.parse({ ...estimate, endpoint, id: "estimate-" + i }));
    const d = migratePaperV3("11", rows);
    const byLabel = Object.fromEntries(Object.values(d.endpoints).map(e => [e.label, e]));
    expect(byLabel["Age at diagnosis"]).toEqual({ label: "Age at diagnosis", baseline: "age" });
    expect(byLabel["Female sex"]).toEqual({ label: "Female sex", baseline: "sex" });
    expect(byLabel["Body mass index"]).toEqual({ label: "Body mass index", baseline: "demographics-social" });
    expect(byLabel["Overall survival"]).toMatchObject({ code: "os", codeFrom: "label" });
    const forged = structuredClone(d);
    Object.assign(Object.values(forged.endpoints)[0], { code: "os", codeFrom: "rule", slug: "overall-survival", family: "death", directionOfBenefit: "higher-is-better" });
    expect(PaperResultsV3Schema.safeParse(forged).success).toBe(false);
    verifyResults(rows, d);
  });

  it("keeps a designed arm that the results name only as a subgroup", () => {
    const raw = PaperResultSchema.parse({ ...estimate,
      subgroup: { definition: "Long course", basis: "assigned-treatment", containedIn: "sample" } });
    const context = { arms: [{ record: "trial", name: "Long course" }, { record: "trial", name: "A" }, { record: "trial", name: "B" }] };
    const d = migratePaperV3("11", [raw], context);
    const key = Object.keys(d.groups).find(k => d.groups[k].label === "Long course")!;
    expect(d.groups[key].arm).toEqual({ record: "trial", name: "Long course", by: "name" });
    const [level] = Object.values(d.subgroupFamilies)[0].levels;
    expect(level.group).toBe(key);
    expect(verifyResults([raw], d, context)).toMatchObject({ armLinks: 3 });
    // Without the level's link the group is unused, and dropping it loses the arm.
    const unlinked = structuredClone(d);
    delete Object.values(unlinked.subgroupFamilies)[0].levels[0].group;
    expect(() => PaperResultsV3Schema.parse(unlinked)).toThrow(/Unused group/);
    const dropped = structuredClone(d);
    delete dropped.groups[key];
    delete Object.values(dropped.subgroupFamilies)[0].levels[0].group;
    expect(() => verifyResults([raw], dropped, context)).toThrow(/Lost registry link/);
  });

  it("requires every result in an analysis, every analysis used, and gaps that fit their analysis", () => {
    const p = publication();
    p.rows[1].status = "unreported";
    p.rows[1].inspected = ["table"];
    const d = migratePaperV3("11", [estimate, test], context, p);
    PaperResultsV3Schema.parse(d);
    const fails = (edit: (x: typeof d) => void, message: RegExp) => {
      const copy = structuredClone(d);
      edit(copy);
      expect(() => PaperResultsV3Schema.parse(copy)).toThrow(message);
    };
    fails(x => { delete x.results[0].analysis; }, /Result without analysis/);
    fails(x => { x.analyses.spare = { ...x.analyses.a }; }, /Unused analysis spare/);
    fails(x => { x.gaps[0].inspected = ["figure"]; }, /Uninspected gap region/);
    fails(x => { x.gaps.push({ ...x.gaps[0] }); }, /Duplicate gap/);
    fails(x => { x.gaps.push({ kind: "figure-only", inspected: ["table"], note: "Nothing named" }); }, /Gap names nothing/);
    fails(x => { x.gaps.push({ kind: "no-interaction-test", analysis: "a", inspected: ["table"], note: "No family" }); }, /names its family/);
    fails(x => { x.gaps[0].strata = ["pos"]; }, /A gap contradicts result estimate/);
    fails(x => {
      x.analyses.b = { ...x.analyses.a };
      x.inventory!.analyses.push("b");
      x.gaps[0].analysis = "b";
    }, /Invalid gap stratum neg/);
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
    classifiedFamilies: 0, expandedFamilies: 0, refinedOther: 0, unknownFamilies: 0, families: 0,
    codeFromReview: 0, codeFromLabel: 0, codeFromRule: 0, suggested: 0, baselineRouted: 0 };
  const report = await migrateCorpus(d => {
    for (const e of Object.values(d.endpoints)) {
      taxonomy.endpoints++;
      if (e.canonical) taxonomy.v2Canonical++;
      if (e.code) {
        taxonomy.matched++;
        codes.add(e.code);
        if (e.codeFrom === "review") taxonomy.codeFromReview++;
        else if (e.codeFrom === "label") taxonomy.codeFromLabel++;
        else taxonomy.codeFromRule++;
        // A heuristic code never sits on an endpoint a reviewer decided.
        if (e.codeFrom === "rule") expect(e.idFrom).toBeUndefined();
      }
      if (e.suggestedCode) taxonomy.suggested++;
      if (e.baseline) taxonomy.baselineRouted++;
      taxonomy.surrogateLinks += e.isSurrogateFor?.length ?? 0;
    }
    for (const r of d.results) {
      if (!r.endpoint) continue;
      taxonomy.rowsWithEndpoint++;
      if (d.endpoints[r.endpoint].code) taxonomy.rowsMatched++;
    }
    for (const f of Object.values(d.subgroupFamilies)) {
      taxonomy.families++;
      if (f.characteristic === "unknown") taxonomy.unknownFamilies++;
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
  // verifyResults throws on any lost arm, same-as or drug link or changed review question. These count what it checked
  // (20 December 2026: 3,115 arm links, 206 same-as links and 304 review questions, one arm previously lost).
  expect(report.armLinks).toBeGreaterThanOrEqual(3115);
  expect(report.sameAsLinks).toBeGreaterThanOrEqual(206);
  expect(report.reviewQuestions).toBeGreaterThanOrEqual(304);
  // Subgroup families left unknown: 8,357 of 24,002 before disease words stopped competing with a biomarker or subtype.
  expect(taxonomy.unknownFamilies / taxonomy.families).toBeLessThan(8357 / 24002);
  expect(report.results).toBeGreaterThan(85000);
  expect(report.papers).toBeGreaterThan(2900);
  expect(report.reviews).toBeGreaterThanOrEqual(2769);
  expect(report.joint).toBeGreaterThanOrEqual(2);
  expect(report.targets).toBeGreaterThan(0);
}, 600_000);
