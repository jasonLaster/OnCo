import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { ArgumentGraph, ChallengeSchema, ClaimSchema, ResultBindingSchema, type CitedResult, type Claim, type Defeater, type EvidenceLine } from "./argument";
import { DecisionModelSchema } from "./decision";
import { assertionOf, auditRefutations, challengeOf, CHALLENGE_STATUSES, directRefuters, readingOf } from "./refutation";
import type { Situation } from "./situation";

/**
 * One synthetic study: a hazard ratio of an experimental arm against control, bound to a population. Studies differ in
 * PMID and cohort unless `study` says two results come from the same one.
 */
type Study = {
  hr: number; ci?: [number, number]; p?: number;
  population?: Situation; endpoint?: NonNullable<Claim["outcome"]>["endpoint"]; measure?: string;
  intervention?: string[]; comparator?: string[]; comparatorKind?: "active" | "none";
  study?: string; inference?: EvidenceLine["inference"]; groupBasis?: string; subgroup?: boolean; analysis?: string;
  timeOrigin?: string; regimen?: string; supersedes?: string; test?: Record<string, unknown>;
};
const everyone: Situation = { cancer: "gastric" };
const search = { registry: "pubmed" as const, query: "drug one control overall survival randomized", url: "https://pubmed.ncbi.nlm.nih.gov/?term=x", on: "2026-12-21", found: 14, reading: "No second randomised comparison." };

/**
 * A graph of studies, each read by one effect claim of the same id that cites it as support. `edit` changes the claims
 * before the graph is built: add a disputing line, a challenge, a second supporting line.
 */
function corpus(studies: Record<string, Study>, opts: { defeaters?: Defeater[]; edit?: (claims: Record<string, Claim>) => void } = {}) {
  const results = new Map<string, CitedResult>();
  const claims: Record<string, Claim> = {};
  const bindings = Object.entries(studies).map(([id, s]) => {
    const endpoint = s.endpoint ?? "overall-survival";
    results.set(id, { pmid: s.study ?? id, result: {
      kind: "relative-effect", measure: s.measure ?? "hazard-ratio", estimate: s.hr, endpoint, cohort: s.study ?? id, group: "Treatment", referenceGroup: "Control",
      groupBasis: s.groupBasis ?? "assigned-treatment",
      ...(s.ci ? { confidenceInterval: { lower: s.ci[0], upper: s.ci[1] } } : {}), ...(s.p !== undefined || s.test ? { hypothesisTest: { ...(s.p !== undefined ? { pValue: s.p } : {}), ...s.test } } : {}),
      ...(s.subgroup ? { subgroup: { definition: "A subgroup", basis: "measured-characteristic" } } : {}),
      ...(s.analysis ? { analysis: s.analysis } : {}), ...(s.timeOrigin ? { timeOrigin: s.timeOrigin } : {}), ...(s.supersedes ? { supersedes: s.supersedes } : {}),
    } as unknown as CitedResult["result"] });
    const arms = { intervention: s.intervention ?? ["one"], comparator: s.comparator ?? ["control"] };
    claims[id] = ClaimSchema.parse({
      id, kind: "effect", statement: "Synthetic comparison", situation: s.population ?? everyone, outcome: { endpoint }, ...arms,
      evidence: [{ result: id, direction: "supports", inference: s.inference ?? "randomized-comparison" }],
    });
    return ResultBindingSchema.parse({ result: id, endpoint, population: s.population ?? everyone, ...arms,
      ...(s.comparatorKind ? { comparatorKind: s.comparatorKind } : {}), ...(s.regimen ? { regimen: s.regimen } : {}) });
  });
  opts.edit?.(claims);
  return new ArgumentGraph({ claims: Object.values(claims), bindings, defeaters: opts.defeaters ?? [], consumers: [], cohorts: [] }, results);
}

const benefit: Study = { hr: 0.7, ci: [0.55, 0.9] };
const harm: Study = { hr: 1.4, ci: [1.1, 1.8] };
const tierOf = (g: ArgumentGraph, id = "claim") => g.gradeClaim(id).tier;
const statusOf = (g: ArgumentGraph, id = "claim") => challengeOf(g, id)?.status;
const refuter = (g: ArgumentGraph, id = "claim") => challengeOf(g, id)!.refuters[0];
const contradictedKeys = (g: ArgumentGraph, id = "claim") => g.doubts(g.claims.get(id)!).filter(d => d.key.endsWith("/contradicted")).map(d => d.key);

describe("what a claim asserts", () => {
  it("reads the side and whether the claim's own evidence establishes it", () => {
    const g = corpus({ claim: benefit, flat: { hr: 0.95, ci: [0.8, 1.13] }, worse: harm });
    expect(assertionOf(g, g.claims.get("claim")!)).toMatchObject({ asserts: "difference", side: -1, strength: 0, witnesses: [{ result: "claim", establishes: -1 }] });
    expect(assertionOf(g, g.claims.get("flat")!)).toMatchObject({ asserts: "no-difference", side: 0 });
    expect(assertionOf(g, g.claims.get("worse")!)).toMatchObject({ asserts: "difference", side: 1 });
  });

  it("takes a two-sided test below 0.05 for a side only when no interval is printed", () => {
    const g = corpus({ tested: { hr: 0.7, p: 0.01 }, untested: { hr: 0.7, p: 0.2 }, both: { hr: 0.7, ci: [0.4, 1.2], p: 0.01 } });
    expect(readingOf(g, "tested")?.establishes).toBe(-1);
    expect(readingOf(g, "untested")?.establishes).toBe(0);
    expect(readingOf(g, "both")?.establishes).toBe(0);
  });

  it.each<[string, Partial<Study>]>([
    ["no test", {}],
    ["a one-sided test (RATIFY, SEQUOIA)", { p: 0.009, test: { relation: "equal", sidedness: "one-sided" } }],
    ["a one-sided bound (PALOMA-2)", { p: 0.0001, test: { relation: "less-than", sidedness: "one-sided" } }],
    ["a one-sided superiority test (TRIANGLE)", { p: 0.0026, test: { sidedness: "one-sided", testType: "superiority" } }],
    ["a non-inferiority test", { p: 0.5, test: { testType: "non-inferiority" } }],
    ["a test with no p value", { test: { sidedness: "two-sided" } }],
    ["a bound above 0.05", { p: 0.1, test: { relation: "less-than" } }],
    ["a lower bound below 0.05", { p: 0.01, test: { relation: "greater-than" } }],
  ])("does not read a ratio with no interval and %s as no difference", (_name, over) => {
    const g = corpus({ claim: { hr: 0.7, ...over }, other: benefit });
    expect(assertionOf(g, g.claims.get("claim")!)).toEqual({ claim: "claim", unassertable: "direction-unknown" });
    expect(challengeOf(g, "claim")).toBeUndefined();
  });

  it("still reads no difference from a two-sided test not below 0.05 when no interval is printed", () => {
    const g = corpus({ claim: { hr: 0.95, p: 0.2 }, stated: { hr: 0.95, p: 0.05, test: { relation: "greater-than", sidedness: "two-sided" } } });
    for (const id of ["claim", "stated"]) expect(assertionOf(g, g.claims.get(id)!)).toMatchObject({ asserts: "no-difference", side: 0 });
  });

  it("needs every witness to show it before reading no difference", () => {
    const g = corpus({ claim: { hr: 0.95, ci: [0.8, 1.13] }, bare: { hr: 0.7 }, shown: benefit },
      { edit: c => { c.claim.evidence.push({ ...c.bare.evidence[0] }); c.shown.evidence.push({ ...c.bare.evidence[0] }); } });
    expect(assertionOf(g, g.claims.get("claim")!)).toEqual({ claim: "claim", unassertable: "direction-unknown" });
    // A side that another witness establishes is still asserted.
    expect(assertionOf(g, g.claims.get("shown")!)).toMatchObject({ asserts: "difference", side: -1 });
  });

  // The five claims that state a benefit and were read as "no difference". Either answer stays right if a later
  // reading adds an interval or a two-sided test to their results.
  it.each(["aml-ratify-os", "aml-ratify-efs", "iml-triangle-ai-a", "cll-sequoia-pfs", "mhrpos-palbociclib-pfs"])("does not read %s as no difference", id => {
    const g = argumentGraph();
    const read = assertionOf(g, g.claims.get(id)!);
    // All five favour the intervention, so a side that is asserted must lie below 1.
    expect("unassertable" in read ? read.unassertable : `${read.asserts} ${read.side}`).toMatch(/^(direction-unknown|difference -1)$/);
  });

  it("reads a result with the arms swapped the other way round", () => {
    const g = corpus({ claim: benefit, swapped: { hr: 2, ci: [1.25, 3.2], intervention: ["control"], comparator: ["one"] } });
    // Control against the drug at 2.0 is the drug against control at 0.5: the same side as the claim.
    expect(challengeOf(g, "claim")).toMatchObject({ status: "corroborated", corroborations: ["swapped"] });
    expect(readingOf(g, "swapped", true)).toMatchObject({ estimate: 0.5, interval: { lower: 0.3125, upper: 0.8 }, establishes: -1 });
  });

  it("says why a claim asserts nothing a result could contradict", () => {
    const g = corpus({ harm: { ...benefit, endpoint: "adverse-event" }, split: benefit, other: harm, alone: { ...benefit, comparatorKind: "none" } },
      { edit: c => { c.split.evidence.push({ ...c.other.evidence[0] }); c.rate = { ...c.split, id: "rate", kind: "rate" }; } });
    const why = (id: string) => (assertionOf(g, g.claims.get(id)!) as { unassertable?: string }).unassertable;
    // One endpoint id covers every adverse event: two results on it need not be about the same event.
    expect(why("harm")).toBe("endpoint-not-comparable");
    expect(why("split")).toBe("mixed-sides");
    expect(why("rate")).toBe("not-comparative");
    expect(why("alone")).toBe("no-oriented-estimate");
    expect(challengeOf(g, "harm")).toBeUndefined();
  });
});

describe("the rubric", () => {
  it("calls a second study on the claim's own terms direct, and contradicts the claim", () => {
    const g = corpus({ claim: benefit, against: harm });
    expect(refuter(g)).toMatchObject({ result: "against", tier: "direct", relation: "opposes", gaps: [], independent: true, randomized: true });
    expect(statusOf(g)).toBe("contradicted");
    // The contradiction runs both ways.
    expect(statusOf(g, "against")).toBe("contradicted");
  });

  it("calls a precise null direct when it lies wholly apart from the claim's interval, and insufficient when it overlaps", () => {
    const apart = corpus({ claim: benefit, flat: { hr: 1.05, ci: [0.93, 1.19] } });
    expect(refuter(apart)).toMatchObject({ tier: "direct", relation: "excludes" });
    const overlapping = corpus({ claim: benefit, flat: { hr: 0.95, ci: [0.7, 1.29] } });
    expect(challengeOf(overlapping, "claim")).toMatchObject({ status: "unconfirmed", refuters: [], insufficient: 1, strongest: "insufficient", examined: 1 });
  });

  it("does not let an effect a null claim's own interval holds contradict that claim", () => {
    const wide = corpus({ claim: { hr: 0.92, ci: [0.33, 2.52] }, positive: benefit });
    expect(challengeOf(wide, "claim")).toMatchObject({ status: "unconfirmed", refuters: [], insufficient: 1 });
    const tight = corpus({ claim: { hr: 1.02, ci: [0.94, 1.11] }, positive: benefit });
    expect(refuter(tight)).toMatchObject({ tier: "direct", relation: "opposes" });
  });

  const scoped: [string, Partial<Study>, Partial<Study>, string][] = [
    ["a population the claim is narrower than", { population: { ...everyone, clinicalStage: ["IV"] } }, {}, "population"],
    ["a subgroup on a dimension the claim leaves open", {}, { population: { ...everyone, clinicalStage: ["IV"] } }, "population"],
    ["a population that only overlaps the claim's", { population: { ...everyone, clinicalStage: ["III", "IV"] } }, { population: { ...everyone, clinicalStage: ["II", "III"] } }, "population"],
    ["the same study's own people", { study: "one-trial" }, { study: "one-trial" }, "same-study"],
    ["a subgroup analysis against a whole-population claim", {}, { subgroup: true }, "analysis"],
    ["a post hoc analysis against a prespecified one", {}, { analysis: "post-hoc" }, "analysis"],
    ["an observational comparison against a randomized claim", {}, { inference: "observational-comparison", groupBasis: "received-treatment" }, "design"],
    ["another endpoint of the same family", { endpoint: "progression-free-survival" }, { endpoint: "objective-response" }, "none"],
    ["another regimen of the same drugs", { regimen: "weekly" }, { regimen: "three-weekly" }, "comparison"],
    ["another clock", { timeOrigin: "randomization" }, { timeOrigin: "surgery" }, "clock"],
  ];
  it.each(scoped)("calls a contradiction from %s scoped, names the gap and leaves the grade alone", (_name, claimOver, againstOver, gap) => {
    const g = corpus({ claim: { ...benefit, ...claimOver }, against: { ...harm, ...againstOver } });
    const alone = corpus({ claim: { ...benefit, ...claimOver } });
    if (gap === "none") {
      // A response is not an event: another family is no refuter of this claim at all.
      expect(challengeOf(g, "claim")?.refuters).toEqual([]);
    } else {
      expect(refuter(g)).toMatchObject({ result: "against", tier: "scoped", relation: "opposes" });
      expect(refuter(g).gaps.map(x => x.kind)).toContain(gap);
      expect(statusOf(g)).toBe("qualified");
    }
    expect(contradictedKeys(g)).toEqual([]);
    expect(tierOf(g)).toBe(tierOf(alone));
  });

  it("calls a different endpoint of the same family scoped by its endpoint", () => {
    const g = corpus({ claim: { ...benefit, endpoint: "progression-free-survival" }, against: { ...harm, endpoint: "progression-free-survival" } });
    expect(refuter(g).tier).toBe("direct");
  });

  it("lets a subgroup contradict a claim that itself rests on a subgroup", () => {
    const stage: Situation = { ...everyone, clinicalStage: ["IV"] };
    const g = corpus({ claim: { ...benefit, population: stage, subgroup: true, inference: "randomized-subgroup" }, against: { ...harm, population: stage, subgroup: true, inference: "randomized-subgroup" } });
    expect(assertionOf(g, g.claims.get("claim")!)).toMatchObject({ strength: 1 });
    expect(refuter(g).tier).toBe("direct");
  });

  it("calls the opposite finding on a harder endpoint indirect, and a softer or null one nothing", () => {
    const g = corpus({ claim: { ...benefit, endpoint: "progression-free-survival" }, death: harm, "null-death": { hr: 1.0, ci: [0.8, 1.25] } });
    expect(challengeOf(g, "claim")).toMatchObject({ status: "qualified", strongest: "indirect", refuters: [{ result: "death", tier: "indirect", relation: "opposes" }] });
    expect(contradictedKeys(g)).toEqual([]);
    // Progression does not refute a claim about death.
    expect(challengeOf(g, "death")?.refuters).toEqual([]);
  });

  const clearance: Study = { ...harm, endpoint: "ctdna-clearance", measure: "risk-ratio" };
  const mortality: Study = { ...benefit, endpoint: "all-cause-mortality", measure: "risk-ratio" };

  it("compares clearance and mortality by benefit, including reversed arms", () => {
    expect(challengeOf(corpus({ claim: clearance, mortality }), "claim")).toMatchObject({ status: "unchallenged", refuters: [] });
    const discordant = corpus({ claim: clearance, mortality: { ...mortality, ...harm } });
    expect(challengeOf(discordant, "claim")).toMatchObject({ status: "qualified", refuters: [{ tier: "indirect", relation: "opposes" }] });
    const reversed = corpus({ claim: clearance, mortality: { ...mortality, intervention: ["control"], comparator: ["one"] } });
    expect(refuter(reversed)).toMatchObject({ tier: "indirect", reading: { establishes: 1 } });
  });

  it("reads death hazards against clearance odds but skips ambiguous ratios", () => {
    const claim = { ...clearance, measure: "odds-ratio" };
    expect(refuter(corpus({ claim, death: harm }))).toMatchObject({ tier: "indirect" });
    expect(refuter(corpus({ claim, death: benefit }))).toBeUndefined();
    expect(refuter(corpus({ claim, death: { ...benefit, measure: "risk-ratio" } }))).toBeUndefined();
    expect(refuter(corpus({ claim: { ...claim, measure: "hazard-ratio" }, mortality }))).toBeUndefined();
  });

  it.each(["best-overall-response", "partial-response", "time-to-response", "treatment-duration", "relative-dose-intensity"] as const)(
    "makes no directional inference from %s", endpoint => {
      const g = corpus({ claim: { ...clearance, endpoint }, mortality });
      if (endpoint === "treatment-duration" || endpoint === "relative-dose-intensity") {
        expect(assertionOf(g, g.claims.get("claim")!)).toMatchObject({ unassertable: "endpoint-not-comparable" });
      } else expect(challengeOf(g, "claim")).toMatchObject({ status: "unchallenged", refuters: [] });
    },
  );

  it("reads no people the claim does not speak for", () => {
    const g = corpus({ claim: { ...benefit, population: { ...everyone, clinicalStage: ["I"] } }, against: { ...harm, population: { ...everyone, clinicalStage: ["IV"] } }, elsewhere: { ...harm, population: { cancer: "nsclc" } } });
    expect(challengeOf(g, "claim")).toMatchObject({ status: "unchallenged", examined: 0, refuters: [] });
  });

  it("reads the latest cut of a study and not the one it replaced", () => {
    const g = corpus({ claim: benefit, early: { ...harm, study: "other" }, late: { hr: 0.75, ci: [0.6, 0.94], study: "other", supersedes: "early" } });
    expect(challengeOf(g, "claim")).toMatchObject({ status: "corroborated", corroborations: ["late"], refuters: [] });
  });

  it("counts a second study on the claim's side as corroboration, and the same study's own analyses as none", () => {
    expect(challengeOf(corpus({ claim: benefit, again: { hr: 0.8, ci: [0.66, 0.97] } }), "claim")).toMatchObject({ status: "corroborated", corroborations: ["again"], examined: 1 });
    expect(challengeOf(corpus({ claim: { ...benefit, study: "t" }, again: { hr: 0.8, ci: [0.66, 0.97], study: "t" } }), "claim")).toMatchObject({ status: "unchallenged", corroborations: [], examined: 0 });
  });
});

describe("the veto", () => {
  const option = DecisionModelSchema.parse({ id: "model", title: "Example", situation: everyone,
    options: [{ id: "option", label: "Example", appliesTo: everyone, argumentsFor: [{ claim: "claim", summary: "Example" }] }] });
  const verdict = (g: ArgumentGraph) => g.compareOptions(option, everyone).options[0].verdict;

  it("lowers a contradicted claim one tier for inconsistency, names the result and keeps the option from being supported", () => {
    const alone = corpus({ claim: benefit });
    const g = corpus({ claim: benefit, against: harm });
    expect([tierOf(alone), verdict(alone)]).toEqual(["high", "supported"]);
    expect(contradictedKeys(g)).toEqual(["claim/against/contradicted"]);
    expect(g.doubts(g.claims.get("claim")!).find(d => d.key.endsWith("/contradicted"))).toMatchObject({ kind: "rebutting", status: "open", on: { claim: "claim" } });
    expect(g.gradeClaim("claim")).toMatchObject({ tier: "moderate", start: "high" });
    expect(g.gradeClaim("claim").ledger.filter(e => e.steps)).toMatchObject([{ domain: "inconsistency", steps: 1, status: "open", basis: ["against"], keys: ["claim/against/contradicted"] }]);
    expect(g.standing("claim").own.open).toBe(1);
    // Moderate would still be supported: it is the unanswered contradiction that stops it.
    expect(verdict(g)).toBe("uncertain");
  });

  it("reads an edited copy by its own results, though copies share one index of the bindings", () => {
    const g = corpus({ claim: benefit, against: harm });
    const data = { claims: [...g.claims.values()], bindings: [...g.bindings.values()], defeaters: [], consumers: [], cohorts: [] };
    const copy = (edit: (results: Map<string, CitedResult>) => void) => { const results = new Map(g.results); edit(results); return new ArgumentGraph(data, results); };
    expect(contradictedKeys(g)).toEqual(["claim/against/contradicted"]);
    // The same bindings over a result that now overlaps the claim: nothing is contradicted in the copy, and the
    // original still is.
    const softened = copy(results => results.set("against", { ...results.get("against")!, result: { ...results.get("against")!.result, estimate: 0.9, confidenceInterval: { lower: 0.6, upper: 1.35 } } as CitedResult["result"] }));
    expect([contradictedKeys(softened), tierOf(softened)]).toEqual([[], "high"]);
    expect(contradictedKeys(copy(() => {}))).toEqual(["claim/against/contradicted"]);
    // A later cut of the refuter replaces it: the copy reads the later one.
    const later = new ArgumentGraph({ ...data, bindings: [...data.bindings, { ...g.bindings.get("against")!, result: "against-later" }] },
      new Map([...g.results, ["against-later", { pmid: "against", result: { ...g.results.get("against")!.result, id: "against-later", estimate: 0.92, confidenceInterval: { lower: 0.7, upper: 1.2 }, supersedes: "against" } as CitedResult["result"] }]]));
    expect(contradictedKeys(later)).toEqual([]);
    expect(contradictedKeys(g)).toEqual(["claim/against/contradicted"]);
  });

  it("does not hold an option back for a contradicted argument against it", () => {
    const g = corpus({ claim: benefit, other: { hr: 0.6, ci: [0.4, 0.9], intervention: ["two"] }, "other-against": { hr: 1.5, ci: [1.1, 2.0], intervention: ["two"] } });
    const model = DecisionModelSchema.parse({ id: "model", title: "Example", situation: everyone, options: [{ id: "option", label: "Example", appliesTo: everyone,
      argumentsFor: [{ claim: "claim", summary: "Example" }], argumentsAgainst: [{ claim: "other-against", summary: "Example" }] }] });
    // The argument against is itself contradicted and lowered, so it no longer matches the argument for.
    expect(contradictedKeys(g, "other-against")).toEqual(["other-against/other/contradicted"]);
    expect([tierOf(g), tierOf(g, "other-against")]).toEqual(["high", "moderate"]);
    expect(g.compareOptions(model, everyone).options[0].verdict).toBe("supported");
  });

  it("is reversible: without the refuter the claim stands as it did", () => {
    const g = corpus({ claim: benefit, against: harm });
    const without = g.derive({ claims: [g.claims.get("claim")!], bindings: [g.bindings.get("claim")!], defeaters: [], consumers: [], cohorts: [] });
    expect([tierOf(g), tierOf(without)]).toEqual(["moderate", "high"]);
    expect(directRefuters(without, without.claims.get("claim")!)).toEqual([]);
  });

  it("is answered by a disputing line, which the grade then weighs once", () => {
    const g = corpus({ claim: benefit, against: harm }, { edit: c => { c.claim.evidence.push({ ...c.against.evidence[0], direction: "disputes" }); } });
    expect(refuter(g)).toMatchObject({ tier: "direct", answeredBy: { line: true } });
    expect(statusOf(g)).toBe("answered");
    expect(contradictedKeys(g)).toEqual([]);
    expect(g.gradeClaim("claim").ledger.filter(e => e.steps)).toMatchObject([{ domain: "inconsistency", steps: 1, status: "residual", keys: ["claim/against/disputes"] }]);
    expect(verdict(g)).toBe("supported");
  });

  it("is answered by a defeater resting on the result or on a claim it supports", () => {
    const d = (basis: Defeater["basis"], status: Defeater["status"] = "residual"): Defeater => ({ id: "named", target: { claim: "claim" }, kind: "rebutting", statement: "A second trial found the opposite.", basis, status,
      ...(status === "resolved" ? { resolution: { statement: "It selected patients by another rule, which the vocabulary does not record.", basis } } : {}) });
    for (const basis of [{ result: "against" }, { claim: "against" }]) {
      const g = corpus({ claim: benefit, against: harm }, { defeaters: [d(basis)] });
      expect(refuter(g).answeredBy).toEqual({ defeater: "named" });
      expect([statusOf(g), contradictedKeys(g), tierOf(g)]).toEqual(["answered", [], "moderate"]);
    }
    // An author who shows the gap the typed records cannot express resolves it, and the claim is not lowered.
    const resolved = corpus({ claim: benefit, against: harm }, { defeaters: [d({ result: "against" }, "resolved")] });
    expect([statusOf(resolved), tierOf(resolved), verdict(resolved)]).toEqual(["answered", "high", "supported"]);
    // A defeater about something else answers nothing.
    const unrelated = corpus({ claim: benefit, against: harm, third: benefit }, { defeaters: [d({ result: "third" })] });
    expect(statusOf(unrelated)).toBe("contradicted");
  });

  it("does not lower the domain twice when a cited disputing line already did", () => {
    const g = corpus({ claim: benefit, against: harm, second: { ...harm, hr: 1.5 } }, { edit: c => { c.claim.evidence.push({ ...c.against.evidence[0], direction: "disputes" }); } });
    expect(contradictedKeys(g)).toEqual(["claim/second/contradicted"]);
    expect(g.gradeClaim("claim").tier).toBe("moderate");
    expect(g.gradeClaim("claim").ledger.filter(e => e.domain === "inconsistency").map(e => e.steps)).toEqual([1, 0]);
  });

  it("reaches an option through a premise", () => {
    const g = corpus({ claim: benefit, premise: { ...benefit, hr: 0.72 }, against: harm },
      { edit: c => { c.claim = { ...c.claim, intervention: ["two"], premises: ["premise"] }; } });
    expect(contradictedKeys(g, "premise")).toEqual(["premise/against/contradicted"]);
    expect(verdict(g)).not.toBe("supported");
  });
});

describe("a recorded search", () => {
  it("separates a claim someone searched for a refuter of from one nobody did", () => {
    const challenge = { negation: "A randomised trial in which drug one did not lengthen survival against control.", searches: [search] };
    const g = corpus({ claim: benefit, other: { ...benefit, intervention: ["two"] } }, { edit: c => { c.claim = ClaimSchema.parse({ ...c.claim, challenge }); } });
    expect(challengeOf(g, "claim")).toMatchObject({ status: "searched", examined: 0, searched: { on: "2026-12-21", searches: 1, setAside: 0 } });
    expect(statusOf(g, "other")).toBe("unchallenged");
    // A search is not evidence for the claim: the grade is the one its trial gives it.
    expect(tierOf(g)).toBe("high");
  });

  it("gives way to what the corpus holds", () => {
    const challenge = { negation: "A trial against.", searches: [search] };
    const g = corpus({ claim: benefit, against: harm }, { edit: c => { c.claim = ClaimSchema.parse({ ...c.claim, challenge }); } });
    expect(statusOf(g)).toBe("contradicted");
  });

  it("records what was read and set aside with its gap, and never a direct refuter", () => {
    const setAside = (tier: string) => ChallengeSchema.safeParse({ negation: "A trial against.", searches: [search], setAside: [{ pmid: "31722153", tier, gap: "Selected by another rule." }] }).success;
    expect(["scoped", "indirect", "insufficient"].map(setAside)).toEqual([true, true, true]);
    // A paper that contradicts the claim on its own terms is ingested as a result, and the kernel grades it.
    expect(setAside("direct")).toBe(false);
    expect(ChallengeSchema.safeParse({ negation: "A trial against.", searches: [] }).success).toBe(false);
    // A claim without one parses exactly as before the field existed.
    expect("challenge" in ClaimSchema.parse({ id: "x", statement: "S", kind: "effect", situation: everyone })).toBe(false);
  });
});

describe("the corpus", () => {
  const g = argumentGraph();
  const ledger = auditRefutations(g, decisionModels);

  it("names every result that directly contradicts a claim: cited as a disputing line, or the basis of a defeater", () => {
    const open = ledger.targets.filter(t => t.status === "contradicted").map(t => `${t.claim}: ${t.refuters.filter(r => r.tier === "direct" && !r.answeredBy).map(r => r.result).join(", ")}`);
    expect(open).toEqual([]);
    expect(ledger.unansweredDirect).toBe(0);
    expect([...g.claims.values()].flatMap(c => g.doubts(c)).filter(d => d.key.endsWith("/contradicted"))).toEqual([]);
  });

  it("finds the two secondary-cytoreduction trials contradicting each other, each answered", () => {
    expect(g.challenge("ovrec-desktop3-os")).toMatchObject({ status: "answered",
      refuters: [{ result: "ovrec-gog213-surgery-os-hr", tier: "direct", relation: "excludes", gaps: [], answeredBy: { defeater: "ovrec-desktop3-selection" } }] });
    expect(g.challenge("ovrec-gog213-surgery-os")).toMatchObject({ status: "answered",
      refuters: [{ result: "ovrec-desktop3-os-hr", tier: "direct", relation: "opposes", answeredBy: { defeater: "ovrec-gog213-surgery-selection" } }] });
  });

  it("accounts for every effect claim once", () => {
    const sum = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);
    expect(sum(ledger.status)).toBe(ledger.assertable);
    expect(ledger.assertable + sum(ledger.unassertable)).toBe(ledger.effectClaims);
    expect(sum(ledger.argued.status)).toBe(ledger.argued.assertable);
    expect(Object.keys(ledger.status)).toEqual([...CHALLENGE_STATUSES]);
    expect(ledger.targets.every(t => t.refuters.length > 0)).toBe(true);
    // A scoped refuter always says why it is not direct.
    expect(ledger.targets.flatMap(t => t.refuters).filter(r => r.tier === "scoped" && !r.gaps.length)).toEqual([]);
    expect(ledger.queue.every(q => g.challenge(q.claim)?.status === "unchallenged")).toBe(true);
  });
});
