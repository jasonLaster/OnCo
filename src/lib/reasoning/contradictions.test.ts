import { testMeasurement } from "../../../scripts/evals/test-report";
import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { REGULATORY_RECORDS, type RegulatoryRecord } from "@/data/reasoning/regulatory";
import { graph } from "@/lib/graph";
import { parsePubMedNotices } from "../../../scripts/recheck/pubmed";
import { runFreshnessRatchet } from "../../../scripts/reasoning/check-freshness-ratchet";
import { ArgumentGraph, ClaimSchema, ResultBindingSchema, type Claim, type CitedResult, type Defeater } from "./argument";
import { auditContradictions, CATEGORIES, CLAIM_PAIR_CLASSES } from "./contradictions";
import { DecisionModelSchema, type DecisionModel } from "./decision";
import type { Situation } from "./situation";
import { auditTrialProseAlignment, type OutcomeCorpus } from "./trial-outcomes";

const empty: OutcomeCorpus = { get: () => undefined, kind: () => [] };
const population = { cancer: "gastric" };
const citation = (claim: string) => ({ claim, summary: "Example" });
function claim(id: string, situation: Situation = population) {
  return ClaimSchema.parse({
    id, kind: "effect", statement: "Synthetic comparison", situation, outcome: { endpoint: "overall-survival" },
    intervention: ["one", "two"], comparator: ["control"],
    evidence: [{ result: id, direction: "supports", inference: "randomized-comparison" }],
  });
}
function model(appliesTo: Situation | Situation[], pro: string[], con: string[] = []) {
  return DecisionModelSchema.parse({
    id: "model", title: "Example", situation: population,
    options: [{ id: "option", label: "Example", appliesTo, argumentsFor: pro.map(citation), argumentsAgainst: con.map(citation) }],
  });
}
function record(id: string, authority: RegulatoryRecord["authority"], summary = "Example indication"): RegulatoryRecord {
  return { id, identifier: id, status: "active-label", authority, summary, affectedClaims: [id], affectedToolCards: [],
    url: "https://example.org", checkedOn: "2000-01-01", note: "Synthetic" };
}
/** Per-claim overrides of its result: the PMID it is read from, an interval, a subgroup, an estimate. */
type Over = { pmid?: string; estimate?: number; confidenceInterval?: { lower: number; upper: number }; subgroup?: unknown };
function fixture(claims: Claim[], defeaters: Defeater[] = [], over: Record<string, Over> = {}) {
  const results = new Map<string, CitedResult>();
  const bindings = claims.map(c => {
    const { pmid = c.id, ...rest } = over[c.id] ?? {};
    const result = { kind: "relative-effect", measure: "hazard-ratio", estimate: c.id === "a" ? 0.7 : 1.2,
      endpoint: "Overall survival", cohort: c.id, group: "Treatment", referenceGroup: "Control", ...rest };
    results.set(c.id, { pmid, result: result as CitedResult["result"] });
    return ResultBindingSchema.parse({ result: c.id, endpoint: c.outcome!.endpoint, population: c.situation,
      intervention: c.intervention, comparator: c.comparator });
  });
  return new ArgumentGraph({ claims, bindings, defeaters, consumers: [], cohorts: [] }, results);
}

describe("cross-graph review candidates", () => {
  it("pairs overlapping populations and canonical arms once, ignoring unrelated rebuttals", () => {
    const a = claim("a"), b = claim("b", { ...population, clinicalStage: ["IV"] });
    b.intervention = ["two", { kind: "drug", id: "one" }];
    const d: Defeater = { id: "rebuttal", target: { claim: "a" }, kind: "rebutting", status: "open",
      statement: "Example", basis: { claim: "third" } };
    const run = () => auditContradictions(fixture([a, b], [d]), [], [], empty).findings;
    expect(run()).toMatchObject([{ category: "claim-vs-claim", left: { estimate: 0.7 }, right: { estimate: 1.2 } }]);
    d.basis = { result: "b" };
    expect(run()).toEqual([]);
    d.basis = { claim: "b" };
    expect(run()).toEqual([]);
    d.kind = "undercutting";
    b.evidence.push({ ...a.evidence[0], direction: "disputes" });
    expect(run()).toEqual([]);
  });

  it("excludes disjoint settings, other comparators, different endpoints and same-direction results", () => {
    const a = claim("a", { ...population, clinicalStage: ["I"] });
    const b = claim("b", { ...population, clinicalStage: ["IV"] });
    const run = () => auditContradictions(fixture([a, b]), [], [], empty).findings;
    expect(run()).toEqual([]);
    b.situation = population;
    b.comparator = [];
    expect(run()).toEqual([]);
    b.comparator = a.comparator;
    b.outcome = { endpoint: "progression-free-survival" };
    expect(run()).toEqual([]);
    expect(auditContradictions(fixture([claim("b"), claim("c")]), [], [], empty).findings).toEqual([]);
  });

  it("compares each branch against current scopes, separating splits from unannotated gaps", () => {
    const wide: Situation = { ...population, gastricCps: ["1-to-4", "5-to-9", "10-or-more"] };
    const narrow: Situation = { ...population, gastricCps: ["5-to-9", "10-or-more"] };
    const g = fixture([claim("us", wide), claim("eu", narrow)]);
    const records = [record("eu", "EMA"), record("us", "FDA")];
    const run = (ids: string[]) => auditContradictions(g, [model([narrow, wide], ids)], records, empty).findings;
    expect(run(["us", "eu"])).toMatchObject([{ category: "regulatory-scope-gap", classification: "cross-jurisdiction",
      authority: "EMA", branch: 1, dimensions: [{ dimension: "gastricCps" }] }]);
    expect(run(["eu"])).toMatchObject([{ classification: "unannotated" }]);
    // A guideline in force limits the option as a label does (NICE NG122 and the like).
    records[0].status = "guidance";
    expect(run(["eu"])).toMatchObject([{ classification: "unannotated", authority: "EMA" }]);
    records[0].status = "superseded";
    expect(run(["eu"])).toEqual([]);
  });

  it("keeps a supporting scope note specific to its record, branch and exact gap", () => {
    const g = fixture([claim("eu", { ...population, clinicalStage: ["III"] })]);
    const m = model([population, population], ["eu"]);
    const a = m.options[0].argumentsFor[0];
    a.summary = "This guidance applies only to stage III disease.";
    a.scopeNote = { record: "eu", branch: 0, dimension: "clinicalStage", option: "any", detected: ["III"] };
    const r = record("eu", "EMA");
    const run = () => auditContradictions(g, [m], [r], empty).findings;
    expect(run()).toMatchObject([{ classification: "annotated", summary: a.summary }, { classification: "unannotated" }]);
    r.id = "new-record";
    expect(run()[0]).toMatchObject({ classification: "unannotated" });
    r.id = "eu";
    r.summary = "Only for CPS ≥5";
    expect(run()[0]).toMatchObject({ classification: "unannotated" });
    r.summary = "Example indication";
    a.scopeNote.detected = ["II"];
    expect(run()[0]).toMatchObject({ classification: "unannotated" });
  });

  it("reads explicit label limits when the claim describes the whole study", () => {
    const g = fixture([claim("eu")]);
    const rows = auditContradictions(g, [model(population, ["eu"])], [record("eu", "EMA", "Only for stage IV with CPS ≥5")], empty);
    expect(rows.findings).toMatchObject([{ dimensions: [{ dimension: "clinicalStage" }, { dimension: "gastricCps" }] }]);
  });

  it("reports a dual-side id once even if it occurs twice on one side", () => {
    const g = fixture([claim("a")]);
    expect(auditContradictions(g, [model(population, ["a", "a"], ["a"])], [], empty).findings)
      .toEqual([{ category: "dual-side-claim", claim: "a", option: "option", model: "model" }]);
    expect(auditContradictions(g, [model(population, ["a", "a"])], [], empty).findings).toEqual([]);
  });

  it("requires a design objection even when a different concern already lowers the grade", () => {
    const c = claim("a");
    c.kind = "rate";
    c.evidence[0].inference = "single-arm";
    const run = (ds: Defeater[]) => auditContradictions(fixture([c], ds), [model(population, ["a"])], [], empty).findings;
    expect(run([])).toMatchObject([{ category: "single-arm-overgrading", claim: "a" }]);
    for (const status of ["open", "residual"] as const) {
      const method: Defeater = { id: "method", kind: "undermining", status, target: { result: "a" },
        basis: { result: "a" }, statement: "Survival is immature." };
      expect(run([method])).toMatchObject([{ category: "single-arm-overgrading", claim: "a" }]);
      const design = { ...method, id: "design", statement: "There was no concurrent comparison." };
      expect(run([method, design])).toEqual([]);
      expect(run([method, { ...design, status: "resolved" }])).toMatchObject([{ category: "single-arm-overgrading" }]);
    }
    c.kind = "effect";
    expect(run([])).toMatchObject([{ category: "single-arm-overgrading", tier: "low" }]);
    c.evidence[0].inference = "observational-comparison";
    expect(run([])).toEqual([]);
  });

  it("recognizes a conflicting latest HR without assigning an unrelated endpoint to an old cut", () => {
    const corpus: OutcomeCorpus = { kind: () => [], get: id => {
      if (id === "neo-aegis") return { kind: "trial", result: "Latest OS HR 0.75" };
      // SEQUOIA has multiple PFS populations. Do not assign an unqualified HR to one of them.
      if (id === "sequoia") return { kind: "trial", result: "Latest PFS HR 1.25", summary: "OS HR 0.42" };
    } };
    expect(auditContradictions(argumentGraph(), [], [], corpus).findings.filter(f => f.category === "prose-vs-graph"))
      .toMatchObject([{ trial: "neo-aegis", field: "result", status: "head-mismatch", conflicts: [{ figure: 0.75, expected: 1.03 }] }]);
  });

  it("reports prose by field and keeps the default ratchet compatible", () => {
    const corpus: OutcomeCorpus = { kind: () => [], get: id => id === "sequoia"
      ? { kind: "trial", result: "HR 0.29", tldr: "HR 0.42" } : undefined };
    const g = argumentGraph();
    expect(auditContradictions(g, [], [], corpus).findings.filter(f => f.category === "prose-vs-graph"))
      .toMatchObject([{ trial: "sequoia", field: "tldr", status: "stale" }]);
    expect(runFreshnessRatchet(g, corpus)).toMatchObject({ ok: true, expanded: { ok: false, stale: 1 } });
    expect(runFreshnessRatchet(g, corpus, true)).toMatchObject({ ok: false, stale: 1 });
  });
});

describe("contradiction engine P4 (Wave 14A)", () => {
  const ci = (lower: number, upper: number) => ({ confidenceInterval: { lower, upper } });
  const pairs = (g: ArgumentGraph) => auditContradictions(g, [], [], empty).findings.filter(f => f.category === "claim-vs-claim");

  it("counts an undercutting defeater resting on the other claim or result as acknowledgment", () => {
    const [a, b] = [claim("a"), claim("b")];
    expect(pairs(fixture([a, b]))).toHaveLength(1);
    for (const basis of [{ claim: "b" }, { result: "b" }]) {
      const d: Defeater = { id: "other-regimen", target: { claim: "a" }, kind: "undercutting", status: "residual", statement: "Example", basis };
      expect(pairs(fixture([a, b], [d])), JSON.stringify(basis)).toEqual([]);
    }
    // An undermining defeater (a method concern) does not answer the other claim.
    const m: Defeater = { id: "method", target: { claim: "a" }, kind: "undermining", status: "open", statement: "Example", basis: { claim: "b" } };
    expect(pairs(fixture([a, b], [m]))).toHaveLength(1);
  });

  it("separates a subgroup of one trial, and two null intervals, from an opposition", () => {
    const [a, b] = [claim("a"), claim("b", { ...population, clinicalStage: ["IV"] })];
    expect(pairs(fixture([a, b]))).toMatchObject([{ classification: "opposed" }]);
    // One trial's people: the overall result and a stage IV subgroup of it.
    expect(pairs(fixture([a, b], [], { b: { pmid: "a" } }))).toMatchObject([{ classification: "subgroup-of-parent" }]);
    expect(pairs(fixture([a, claim("b")], [], { b: { pmid: "a", subgroup: { basis: "baseline", prespecified: true } } })))
      .toMatchObject([{ classification: "subgroup-of-parent" }]);
    // Two intervals that each hold no effect: the points disagree on nothing either trial showed.
    expect(pairs(fixture([a, b], [], { a: ci(0.4, 1.3), b: ci(0.9, 1.6) }))).toMatchObject([{ classification: "both-null", left: { spansNull: true }, right: { spansNull: true } }]);
    // One interval that excludes it is an opposition.
    expect(pairs(fixture([a, b], [], { a: ci(0.55, 0.9), b: ci(0.9, 1.6) }))).toMatchObject([{ classification: "opposed" }]);
    const audit = auditContradictions(fixture([a, b], [], { a: ci(0.4, 1.3), b: ci(0.9, 1.6) }), [], [], empty);
    expect(audit.pairs).toEqual({ opposed: 0, "subgroup-of-parent": 0, "both-null": 1 });
  });

  it("reads a guideline's recommendations, quoted one subgroup at a time, as covering the branch together", () => {
    const low: Situation = { ...population, gastricCps: ["1-to-4"] };
    const high: Situation = { ...population, gastricCps: ["5-to-9", "10-or-more"] };
    const wide: Situation = { ...population, gastricCps: ["1-to-4", "5-to-9", "10-or-more"] };
    const g = fixture([claim("low", low), claim("high", high)]);
    const guideline = (status: RegulatoryRecord["status"]): RegulatoryRecord => ({ ...record("ng", "NICE", "Indicated by group"), status, affectedClaims: ["low", "high"] });
    const gaps = (cited: string[], status: RegulatoryRecord["status"]) => auditContradictions(g, [model(wide, cited)], [guideline(status)], empty)
      .findings.filter(f => f.category === "regulatory-scope-gap").map(f => f.category === "regulatory-scope-gap" && f.claim);
    expect(gaps(["low", "high"], "guidance")).toEqual([]);
    // One part alone leaves the rest of the branch uncovered.
    expect(gaps(["low"], "guidance")).toEqual(["low"]);
    // A label is one indication, not parts of one: each cited claim is read on its own.
    expect(gaps(["low", "high"], "active-label")).toEqual(["low", "high"]);
  });

  it("flags a single-arm claim only where an option argues for it", () => {
    const c = claim("a");
    c.kind = "rate";
    c.evidence[0].inference = "single-arm";
    const g = fixture([c]);
    const single = (models: DecisionModel[]) => auditContradictions(g, models, [], empty).findings.filter(f => f.category === "single-arm-overgrading");
    expect(single([model(population, ["a"])])).toMatchObject([{ claim: "a" }]);
    expect(single([model(population, [], ["a"])])).toEqual([]);
    expect(single([DecisionModelSchema.parse({ id: "model", title: "Example", situation: population,
      options: [{ id: "option", label: "Example", appliesTo: population, argumentsFor: [], argumentsAgainst: [], uncertainties: ["a"] }] })])).toEqual([]);
    expect(single([])).toEqual([]);
  });

  it("accepts a no-control defeater already stated on a sibling from the same trial", () => {
    const [a, b] = [claim("a"), claim("b")];
    for (const c of [a, b]) { c.kind = "rate"; c.evidence[0].inference = "single-arm"; }
    const sibling = (statement: string): Defeater => ({ id: "broader-cohort", target: { claim: "b" }, kind: "undercutting", status: "residual",
      statement, basis: { result: "b" } });
    const single = (d: Defeater, over: Record<string, Over>) => auditContradictions(fixture([a, b], [d], over), [model(population, ["a", "b"])], [], empty)
      .findings.filter(f => f.category === "single-arm-overgrading").map(f => f.claim);
    const noControl = sibling("The broader response cohort includes this subgroup and provides no independent control.");
    expect(single(noControl, { b: { pmid: "a" } })).toEqual([]);
    // Another trial's caveat, or a caveat about something else, does not speak for this claim.
    expect(single(noControl, {})).toEqual(["a"]);
    expect(single(sibling("The cohort was small."), { b: { pmid: "a" } })).toEqual(["a", "b"]);
  });

  it("ties a no-control counterargument to the objection's basis on every option using the claim", () => {
    const a = claim("a"), b = claim("b");
    a.kind = "rate";
    a.evidence[0].inference = "single-arm";
    const d: Defeater = { id: "subset", target: { claim: a.id }, kind: "undercutting", status: "residual",
      statement: "This subgroup is part of the broader cohort.", basis: { result: b.id } };
    const m = model(population, ["a"], ["b"]);
    m.options[0].argumentsAgainst[0].summary = "The broader cohort provides no independent control.";
    const single = (...models: DecisionModel[]) => auditContradictions(fixture([a, b], [d]), models, [], empty)
      .findings.filter(f => f.category === "single-arm-overgrading");
    expect(single(m)).toEqual([]);
    expect(single(m, model(population, ["a"]))).toMatchObject([{ claim: "a" }]);
    d.basis = { result: "other" };
    expect(single(m)).toMatchObject([{ claim: "a" }]);
  });
});

describe("corpus invariants", () => {
  const g = argumentGraph();
  const record = testMeasurement("audit-contradictions");
  const audit = auditContradictions(g, decisionModels, REGULATORY_RECORDS, graph());
  record(audit);
  it("counts all categories, is repeatable and agrees with the field-level audit", () => {
    expect(Object.keys(audit.counts)).toEqual(CATEGORIES);
    expect(Object.values(audit.counts).reduce((a, b) => a + b, 0)).toBe(audit.findings.length);
    expect(audit).toEqual(auditContradictions(g, decisionModels, REGULATORY_RECORDS, graph()));
    expect(audit.findings.filter(f => f.category === "prose-vs-graph" && f.status !== "head-mismatch").length).toBe(auditTrialProseAlignment(g, graph()).filter(r => r.staleFigures.length).length);
    expect(audit.findings).toContainEqual(expect.objectContaining({ category: "regulatory-scope-gap",
      classification: "cross-jurisdiction", option: "gge-nivolumab", authority: "EMA" }));
    for (const f of audit.findings) {
      if (f.category === "single-arm-overgrading") expect(g.gradeClaim(f.claim).tier).toBe(f.tier);
      if (f.category === "regulatory-scope-gap") expect(REGULATORY_RECORDS.find(r => r.id === f.record)?.affectedClaims).toContain(f.claim);
    }
  });

  it("has zero decision options using one claim on both sides", () => {
    expect(audit.findings.filter(f => f.category === "dual-side-claim")).toEqual([]);
  });

  it("classifies every claim pair, and flags single-arm grades only on claims argued for", () => {
    const pairs = audit.findings.filter(f => f.category === "claim-vs-claim");
    expect(Object.keys(audit.pairs)).toEqual([...CLAIM_PAIR_CLASSES]);
    expect(Object.values(audit.pairs).reduce((a, b) => a + b, 0)).toBe(pairs.length);
    for (const f of pairs) if (f.classification === "subgroup-of-parent") expect(g.sameProvenance(f.left.result, f.right.result)).toBe(true);
    const argued = new Set(decisionModels.flatMap(m => m.options.flatMap(o => o.argumentsFor.map(a => a.claim))));
    for (const f of audit.findings) if (f.category === "single-arm-overgrading") expect(argued.has(f.claim), f.claim).toBe(true);
    // A guideline in force is read: NICE guidance records reach the scope audit.
    expect(REGULATORY_RECORDS.some(r => r.status === "guidance")).toBe(true);
  });
});

describe("PubMed E-utilities (offline)", () => {
  it("preserves link direction, deduplicates matching notices and ignores ordinary citations", () => {
    const summary = { result: { uids: ["1"], "1": { pubtype: ["Retracted Publication"], references: [
      { reftype: "Comment in", pmid: 2 }, { reftype: "Comment on", pmid: 3 }, { reftype: "Erratum in", pmid: 0 },
      { reftype: "Retraction in", pmid: 4 },
    ] } } };
    const links = { linksets: [{ ids: ["1"], linksetdbs: [
      { linkname: "pubmed_pubmed_commentin", links: ["2"] }, { linkname: "pubmed_pubmed_updatein", links: ["5"] },
      { linkname: "pubmed_pubmed_citedin", links: ["6"] },
    ] }] };
    expect(parsePubMedNotices(summary, links)).toEqual([
      { pmid: "1", relation: "RetractedPublication" }, { pmid: "1", relation: "CommentIn", linkedPmid: "2" },
      { pmid: "1", relation: "ErratumIn" }, { pmid: "1", relation: "RetractionIn", linkedPmid: "4" },
      { pmid: "1", relation: "UpdateIn", linkedPmid: "5" },
    ]);
  });
  it("does not silently pass API errors or assign pooled links to an individual paper", () => {
    expect(() => parsePubMedNotices({ error: "rate limit" })).toThrow("rate limit");
    expect(parsePubMedNotices({}, { linksets: [{ ids: ["1", "2"], linksetdbs: [{ linkname: "pubmed_pubmed_updatein", links: ["3"] }] }] })).toEqual([]);
  });
});
