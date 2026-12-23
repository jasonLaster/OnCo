import { expect, test } from "bun:test";
import type { PaperResultsV3 } from "../../../src/lib/paper-result-v3";
import { protocolSpecsPilot } from "../../../src/data/reasoning/protocol-specs-pilot";
import { canonical } from "../convex/lib/canonical.js";
import { PaperResultSchema } from "../../../src/lib/paper-result";
import { migratePaperV3 } from "../../../src/lib/paper-result-v3-migrate";
import type { ProtocolSpec } from "../../../src/lib/reasoning/protocol-spec";
import {
  protocolSummariesByTrial,
  resolveSpecTrial,
  resultFacets,
  summarizeProtocolSpec,
  trialLookup,
} from "./explorer-facets";
import { extractNctId } from "./explorer-sync";

// A minimal version 3 document: only the fields the facets read. The real migration is checked over the whole corpus
// by src/lib/paper-results-v3.test.ts. These cases pin how each field becomes a facet.
const doc = (over: Record<string, unknown>) =>
  ({ endpoints: {}, subgroupFamilies: {}, gaps: [], results: [], ...over }) as unknown as PaperResultsV3;

const family = {
  modifier: "Menopausal status",
  prespecified: true,
  timing: { at: "baseline", formedAt: "before-randomization", basis: "stated" },
  levels: [
    { key: "pre", definition: "Premenopausal" },
    { key: "post", definition: "Postmenopausal" },
  ],
};

test("an endpoint's id says who decided it, and a suggestion is never a decision", () => {
  const endpoints = {
    a: { label: "OS", code: "os", codeFrom: "review", family: "death" },
    b: { label: "PFS", code: "pfs", codeFrom: "label" },
    c: { label: "DFS rule", code: "os", codeFrom: "rule" },
    d: { label: "Reviewed none", suggestedCode: "pfs" },
    e: { label: "Nothing" },
  };
  const d = doc({ endpoints, results: ["a", "b", "c", "d", "e"].map(endpoint => ({ endpoint })) });
  const from = (i: number) => resultFacets(d, i)?.endpointCodeFrom;
  expect([0, 1, 2, 3, 4].map(from)).toEqual(["review", "label", "rule", "suggested", undefined]);
  expect(resultFacets(d, 0)).toMatchObject({ endpointCode: "os", endpointFamily: "death" });
  // The family of a label reading comes from the canonical table, not the row.
  expect(resultFacets(d, 1)?.endpointFamily).toBeString();
  expect(resultFacets(d, 3)).toMatchObject({ endpointCode: "pfs", endpointCodeFrom: "suggested" });
  expect(resultFacets(d, 4)).toBeUndefined();
});

test("a subgroup estimate reports its family, levels and when the family was formed", () => {
  const d = doc({
    subgroupFamilies: { menopause: family },
    gaps: [{ kind: "no-interaction-test", family: "menopause", inspected: ["Table 2"], note: "none printed" }],
    results: [{ strata: ["post"], statistic: "hazard-ratio" }],
  });
  expect(resultFacets(d, 0, true)).toEqual({
    hasSubgroup: true,
    subgroupFamily: "Menopausal status",
    subgroupPrespecified: true,
    subgroupFormedAt: "before-randomization",
    subgroupTimingAt: "baseline",
    subgroupStrata: ["Postmenopausal"],
    interactionTestGap: true,
    interactionTestGapKind: "no-interaction-test",
    subgroupConflict: true,
  });
  // No conflict flag and no recorded gap: neither is claimed.
  const clean = resultFacets(doc({ subgroupFamilies: { menopause: family }, results: [{ strata: ["pre"] }] }), 0);
  expect(clean?.interactionTestGap).toBeUndefined();
  expect(clean?.subgroupConflict).toBeUndefined();
});

test("timing and time origin say when a rule or a model filled them, and are left out when unknown", () => {
  const analyses = { a: { timeOrigin: "randomization" }, b: { timeOrigin: "not-stated" }, c: {} };
  const d = doc({
    analyses,
    subgroupFamilies: { menopause: family },
    results: [{ analysis: "a", strata: ["pre"] }, { analysis: "b" }, { analysis: "c" }],
  });
  const stated = resultFacets(d, 0);
  expect(stated).toMatchObject({ timeOrigin: "randomization", subgroupTimingAt: "baseline" });
  expect(stated?.timeOriginInferred).toBeUndefined();
  expect(stated?.subgroupTimingInferred).toBeUndefined();
  const filled = new Set(["a:timeOrigin", "menopause:timing.at", "menopause:timing.formedAt"]);
  expect(resultFacets(d, 0, false, filled)).toMatchObject({
    timeOriginInferred: true,
    subgroupTimingInferred: true,
    subgroupFormedAtInferred: true,
  });
  expect(resultFacets(d, 1)).toBeUndefined();
  expect(resultFacets(d, 2)).toBeUndefined();
  const inferred = { ...family, timing: { at: "surgery", formedAt: "unknown", basis: "inferred" } };
  const other = doc({ subgroupFamilies: { f: inferred }, results: [{ strata: ["pre"] }] });
  expect(resultFacets(other, 0)).toMatchObject({ subgroupTimingAt: "surgery", subgroupTimingInferred: true });
});

test("an interaction test names its family and the levels it tests", () => {
  const d = doc({ subgroupFamilies: { menopause: family }, results: [{ statistic: "interaction", family: "menopause", levels: ["pre", "post"] }] });
  expect(resultFacets(d, 0)).toMatchObject({
    hasInteractionTest: true,
    hasSubgroup: true,
    subgroupStrata: ["Premenopausal", "Postmenopausal"],
  });
});

test("an unknown formation time is left out, and the paper's own wording fills only what the registry lacks", () => {
  const unknown = { ...family, prespecified: null, timing: { at: "baseline", formedAt: "unknown", basis: "unknown" } };
  const d = doc({
    subgroupFamilies: { f: unknown },
    results: [{ strata: ["pre"], reportedSubgroup: { definition: "Pre", formedAt: "after-randomization", prespecified: false } }],
  });
  expect(resultFacets(d, 0)).toMatchObject({ subgroupFormedAt: "after-randomization", subgroupPrespecified: false });
  const none = doc({ subgroupFamilies: { f: unknown }, results: [{ strata: ["pre"] }] });
  expect(resultFacets(none, 0)?.subgroupFormedAt).toBeUndefined();
  expect(resultFacets(none, 0)?.subgroupPrespecified).toBeUndefined();
  // A row without a version 3 result gives nothing.
  expect(resultFacets(none, 5)).toBeUndefined();
});

test("a protocol spec summary states only what the spec states", () => {
  const spec = protocolSpecsPilot.find(s => s.specId === "pilot:acosog-z11102")!;
  const s = summarizeProtocolSpec(spec);
  expect(s).toMatchObject({
    specId: "pilot:acosog-z11102",
    origin: "authored",
    gateStrength: spec.gateStrength,
    authorityKind: spec.authorityKind,
    sourceCount: spec.sources.length,
    therapyRuleCount: spec.therapyRules?.length ?? 0,
    biomarkerGateCount: spec.biomarkerGates?.length ?? 0,
  });
  // Every phrase traces to a field that is present.
  if (spec.fitness?.ecogMax !== undefined) expect(s.eligibility).toContain(`ECOG ≤ ${spec.fitness.ecogMax}`);
  else expect(s.eligibility.some(e => e.startsWith("ECOG"))).toBeFalse();
  expect(s.therapyRules.length).toBeLessThanOrEqual(12);
  expect(JSON.parse(JSON.stringify(s))).toEqual(s);
});

test("without a lookup, only a spec's own trial id places it", () => {
  const withTrial = protocolSpecsPilot.filter(s => s.trialId);
  const grouped = protocolSummariesByTrial(protocolSpecsPilot);
  expect([...grouped.values()].reduce((n, l) => n + l.length, 0)).toBe(withTrial.length);
  for (const [trial, list] of grouped) expect(list.every(x => x.trialId === trial)).toBeTrue();
  expect(protocolSummariesByTrial([])).toEqual(new Map());
});

test("facets are plain JSON, so they can be hashed into the index signature", () => {
  // `prespecified: null` and an unknown formation time used to leave undefined-valued keys behind.
  const unknown = { ...family, prespecified: null, timing: { at: "baseline", formedAt: "unknown", basis: "unknown" } };
  const d = doc({
    endpoints: { a: { label: "Odd", code: "no-such-code", codeFrom: "review" } },
    subgroupFamilies: { f: unknown },
    results: [{ endpoint: "a", strata: ["pre"] }],
  });
  const facets = resultFacets(d, 0)!;
  expect(Object.values(facets).includes(undefined)).toBeFalse();
  expect(() => canonical(facets)).not.toThrow();
});

// ---- A gap as the real v3 migration writes it ----------------------------------------------------------------------

test("a family whose interaction test the review marks unreported carries the gap through the real migration", () => {
  const common = {
    endpoint: "Outcome", population: "Sample", cohort: "sample", groupBasis: "assigned-treatment",
    source: { section: "abstract", text: "Marker positive. A 1/3, B 2/4." },
  };
  const estimate = PaperResultSchema.parse({
    ...common, id: "estimate", kind: "observed-proportion", assessment: "End", analysis: "secondary",
    groups: [{ group: "A", numerator: 1, denominator: 3 }, { group: "B", numerator: 2, denominator: 4 }],
    subgroup: { definition: "Marker positive", basis: "measured-characteristic", containedIn: "sample", formedAt: "before-randomization" },
  });
  const publication = (testStatus: "unreported" | "inaccessible" | "none") => ({
    pmid: "11", scope: "Fixture", inspected: ["table"],
    analyses: [{ id: "a", cohort: "sample", endpoint: common.endpoint, arms: ["A", "B"], selection: "other", model: "model", scale: "response" }],
    families: [{
      id: "marker", analysis: "a", modifier: "Marker", prespecified: null, structure: "exclusive", unclassified: null,
      timing: { at: "unknown", basis: "unknown", evidence: "table" },
      levels: [{ id: "pos", definition: "Positive", sourceLabel: "Marker positive" }, { id: "neg", definition: "Negative" }],
    }],
    baselines: [],
    rows: [
      { id: "positive", analysis: "a", kind: "estimate", status: "verified", result: "estimate", levels: ["pos"], regions: ["table"] },
      { id: "negative", analysis: "a", kind: "estimate", status: "pending", levels: ["neg"], regions: ["table"] },
      ...(testStatus === "none" ? [] : [{
        id: "interaction", analysis: "a", kind: "test", status: testStatus, family: "marker", levels: ["pos", "neg"],
        appliesTo: ["positive", "negative"], regions: ["table"], model: "model", scale: "response", contrast: "A versus B",
        inspected: ["table"],
      }]),
    ],
  });
  const migrate = (status: "unreported" | "inaccessible") =>
    migratePaperV3("11", [estimate], { biomarkerDefinitions: [{ name: "Marker" }] } as never, publication(status) as never);
  for (const status of ["unreported", "inaccessible"] as const) {
    const d = migrate(status);
    // The migration records the gap with the row's status as its kind and the family it names, and no strata.
    expect(d.gaps).toHaveLength(1);
    expect(d.gaps[0]).toMatchObject({ kind: status, family: "marker" });
    expect(d.gaps[0].strata).toBeUndefined();
    // The kind is kept: unavailable evidence is not a confirmed absence.
    expect(resultFacets(d, 0)).toMatchObject({
      hasSubgroup: true, subgroupFamily: "Marker", subgroupStrata: ["Positive"], interactionTestGap: true, interactionTestGapKind: status,
    });
  }
  // Several gaps for one family: the weakest claim wins, so the facet never says more than the evidence does.
  const both = migrate("unreported");
  both.gaps.push({ ...both.gaps[0], kind: "inaccessible", note: "second look" } as never);
  expect(resultFacets(both, 0)?.interactionTestGapKind).toBe("inaccessible");
  both.gaps.reverse();
  expect(resultFacets(both, 0)?.interactionTestGapKind).toBe("inaccessible");
  // A gap for a missing estimate names strata, not a family, and says nothing about the interaction test.
  const other = migrate("unreported");
  other.gaps[0] = { ...other.gaps[0], family: undefined, strata: ["neg"] } as never;
  expect(resultFacets(other, 0)?.interactionTestGap).toBeUndefined();
  expect(resultFacets(other, 0)?.interactionTestGapKind).toBeUndefined();
  // With no recorded gap, a missing test is not inferred.
  const none = migratePaperV3("11", [estimate], { biomarkerDefinitions: [{ name: "Marker" }] } as never, publication("none") as never);
  expect(none.gaps).toEqual([]);
  expect(resultFacets(none, 0)?.interactionTestGap).toBeUndefined();
});

// ---- Eligibility detail --------------------------------------------------------------------------------------------

const baseSpec = (over: Record<string, unknown>) =>
  ({ specId: "t:1", origin: "authored", gateStrength: "trial-eligibility", sources: [], ...over }) as unknown as ProtocolSpec;

test("the eligibility summary keeps the female renal floor, the serum creatinine route, QTcF limits and the protocol's caveats", () => {
  const s = summarizeProtocolSpec(baseSpec({
    cohortIds: ["c-1", "c-2"],
    nctId: "NCT00000001",
    renal: { minCrCl: 60, exclusive: true, female: 45, serumCrAlt: "serum creatinine ≤ 1.5 × ULN" },
    cardiac: { lvefMin: 50, qtcFMaxMs: { male: 450, female: 470, exclusive: true } },
    hepatic: { childPugh: "A", note: "bilirubin ≤ 1.5 × ULN" },
    pulmonary: { priorIldPneumonitis: "excluded", radiationFibrosisAllowed: false, note: "no home oxygen" },
    organNotes: "adequate organ function",
    notes: { renal: "local lab value" },
    unverified: { ageMax: "upper age limit not printed" },
  }));
  expect(s.eligibility).toEqual([
    "CrCl > 60 mL/min",
    "Women: CrCl floor 45 mL/min",
    "Or serum creatinine: serum creatinine ≤ 1.5 × ULN",
    "LVEF ≥ 50%",
    "QTcF < 450 ms (men), 470 ms (women)",
    "Child-Pugh A or better",
    "Prior ILD/pneumonitis: excluded",
    "Radiation fibrosis not allowed",
  ]);
  expect(s.caveats).toEqual([
    "Hepatic: bilirubin ≤ 1.5 × ULN",
    "Pulmonary: no home oxygen",
    "Organ function: adequate organ function",
    "renal: local lab value",
    "Not verified (ageMax): upper age limit not printed",
  ]);
  // The cohorts the bounds were captured for travel with the summary.
  expect(s).toMatchObject({ cohortIds: ["c-1", "c-2"], nctId: "NCT00000001" });
  expect(JSON.parse(JSON.stringify(s))).toEqual(s);
  // No operator is invented for a female floor whose exclusivity is not recorded, and absent bounds stay absent.
  expect(summarizeProtocolSpec(baseSpec({ renal: { female: 45 } })).eligibility).toEqual(["Women: CrCl floor 45 mL/min"]);
  expect(summarizeProtocolSpec(baseSpec({})).caveats).toEqual([]);
});

test("a therapy rule keeps its calendar window and the protocol's own qualification", () => {
  const pilot = (id: string) => summarizeProtocolSpec(protocolSpecsPilot.find(s => s.specId === id)!);
  const olympia = pilot("pilot:olympia");
  const local = olympia.therapyRules.find(r => r.timing)!;
  expect(local).toMatchObject({
    rule: "required",
    timing: "completed 2–12 weeks before trial entry",
    timeWindow: { min: 2, max: 12, unit: "weeks", measures: "completion", direction: "before", relativeTo: "trial entry" },
  });
  expect(local.note).toContain("at least 2 weeks and not more than 12 weeks");
  const aspria = pilot("pilot:aspria");
  const window = aspria.therapyRules.find(r => r.timing)!;
  expect(window.timing).toBe("completed at most 4 months before registration");
  expect(window.note).toBe("Registration must be within 4 months of completion.");
  // A rule with no window states none, and a rule with only a note keeps the note.
  const plain = olympia.therapyRules.find(r => !r.timing && r.note)!;
  expect(plain).not.toHaveProperty("timeWindow");
  expect(plain.note).toBeString();
  const s = summarizeProtocolSpec(baseSpec({
    therapyRules: [
      { agentOrClass: "Drug", phase: "prior", rule: "excluded", timeWindow: { min: 4, unit: "weeks", measures: "last-dose", direction: "before", relativeTo: "trial entry" } },
    ],
  }));
  expect(s.therapyRules[0].timing).toBe("last dose at least 4 weeks before trial entry");
  expect(JSON.parse(JSON.stringify(s))).toEqual(s);
});

// ---- Placing specs on corpus trials --------------------------------------------------------------------------------

const lookup = trialLookup({
  trials: [
    { id: "nsabp-b51", nct: "nct01872975" },
    { id: "olympia", nct: "NCT02032823" },
    { id: "twin-a", nct: "NCT00000009" },
    { id: "twin-b", nct: "NCT00000009" },
    { id: "create-x" },
  ],
  papers: [
    { pmid: "40466065", trials: ["nsabp-b51"] },
    { pmid: "34081848", trials: ["olympia"] },
    { pmid: "1", trials: ["twin-a", "twin-b"] },
  ],
  cohorts: [{ id: "create-x-itt", trial: "create-x" }, { id: "olympia-itt", trial: "olympia" }, { id: "loose" }],
});

test("a spec is placed on the one corpus trial that its own links verify", () => {
  const at = (over: Record<string, unknown>) => resolveSpecTrial(baseSpec(over), lookup);
  expect(at({ trialId: "olympia" })).toBe("olympia");
  expect(at({ trialId: "no-such-trial" })).toBeUndefined();
  // A registry id matches case-insensitively and must be unique.
  expect(at({ nctId: "NCT01872975" })).toBe("nsabp-b51");
  expect(at({ nctId: "NCT00000009" })).toBeUndefined();
  expect(at({ nctId: "NCT99999999" })).toBeUndefined();
  // A paper that reports exactly one trial.
  expect(at({ pmid: "34081848" })).toBe("olympia");
  expect(at({ pmid: "1" })).toBeUndefined();
  // Cohorts that all belong to one trial; a cohort without a trial says nothing.
  expect(at({ cohortIds: ["create-x-itt"] })).toBe("create-x");
  expect(at({ cohortIds: ["create-x-itt", "loose"] })).toBe("create-x");
  expect(at({ cohortIds: ["create-x-itt", "olympia-itt"] })).toBeUndefined();
  expect(at({ cohortIds: ["loose"] })).toBeUndefined();
  // Agreeing links are one trial. Links that disagree attach nothing: the wrong trial page would be misled.
  expect(at({ nctId: "NCT02032823", pmid: "34081848", cohortIds: ["olympia-itt"] })).toBe("olympia");
  expect(at({ nctId: "NCT02032823", pmid: "40466065" })).toBeUndefined();
});

test("the authored pilot specs reach their verified corpus trials, and consensus or guideline specs reach none", () => {
  const corpusLookup = trialLookup({
    trials: [
      { id: "nsabp-b51", nct: "NCT01872975" }, { id: "olympia", nct: "NCT02032823" }, { id: "ea1131", nct: "NCT02445391" },
      { id: "nct04434040", nct: "NCT04434040" }, { id: "ascent-05", nct: "NCT05633654" }, { id: "create-x" },
    ],
    papers: [
      { pmid: "40466065", trials: ["nsabp-b51"] }, { pmid: "34081848", trials: ["olympia"] }, { pmid: "34092112", trials: ["ea1131"] },
      { pmid: "28564564", trials: [] },
    ],
    cohorts: [{ id: "create-x-itt", trial: "create-x" }],
  });
  const grouped = protocolSummariesByTrial(protocolSpecsPilot, corpusLookup);
  const placed = Object.fromEntries([...grouped].map(([trial, list]) => [trial, list.map(x => x.specId)]));
  expect(placed).toEqual({
    "nsabp-b51": ["pilot:nsabp-b51"],
    olympia: ["pilot:olympia"],
    ea1131: ["pilot:ea1131"],
    nct04434040: ["pilot:aspria"],
    "ascent-05": ["pilot:ascent-05"],
    "create-x": ["pilot:create-x"],
  });
  // The summary names the trial it was placed on, though the authored spec never did.
  expect(grouped.get("olympia")![0].trialId).toBe("olympia");
  // z11102 (no trial in the corpus), and the opbc, wu-tnd and sso-astro-asco consensus and observational specs stay off.
  expect([...grouped.values()].flat().map(x => x.specId)).not.toContain("pilot:acosog-z11102");
  expect(grouped.size).toBe(6);
});

test("against the corpus graph, the pilot specs and the extracted registry ids land on real trials", async () => {
  const { graph } = await import("../../../src/lib/graph");
  const { argumentGraph } = await import("../../../src/data/reasoning/index");
  const g = graph();
  const real = trialLookup({
    trials: g.entities.flatMap(e => (e.kind === "trial" ? [{ id: e.id, nct: extractNctId(e as never) }] : [])),
    papers: g.entities.flatMap(e => (e.kind === "paper" ? [{ pmid: e.pmid ? String(e.pmid) : undefined, trials: (e as { trials?: string[] }).trials }] : [])),
    cohorts: argumentGraph().cohorts.values(),
  });
  const placed = Object.fromEntries(
    [...protocolSummariesByTrial(protocolSpecsPilot, real)].flatMap(([trial, list]) => list.map(x => [x.specId, trial])),
  );
  expect(placed).toMatchObject({
    "pilot:nsabp-b51": "nsabp-b51",
    "pilot:olympia": "olympia",
    "pilot:ea1131": "ea1131",
    "pilot:aspria": "nct04434040",
    "pilot:ascent-05": "ascent-05",
  });
  // Every placement is a trial the corpus holds.
  for (const trial of Object.values(placed)) expect(real.trials.has(trial)).toBeTrue();
}, 60_000);

test("a conditional age rule is printed beside the age bound", () => {
  const s = summarizeProtocolSpec({
    specId: "wave16:t",
    origin: "wave16-envelope",
    gateStrength: "trial-eligibility",
    fitness: { ageMin: 18, ageConditional: { max: 75, maxExclusive: true, condition: "with a comorbidity" } },
    sources: [{ label: "Criteria", url: "https://example.org/p", text: "18 to 74 with a comorbidity, or 75", checkedOn: "2026-12-22" }],
  });
  expect(s.eligibility).toEqual(["Age ≥ 18", "Ages under 75: admitted only with a comorbidity"]);
});
