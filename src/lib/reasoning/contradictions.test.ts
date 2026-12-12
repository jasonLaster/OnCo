import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { REGULATORY_RECORDS, type RegulatoryRecord } from "@/data/reasoning/regulatory";
import { graph } from "@/lib/graph";
import { parsePubMedNotices } from "../../../scripts/recheck/pubmed";
import { runFreshnessRatchet } from "../../../scripts/reasoning/check-freshness-ratchet";
import { ArgumentGraph, ClaimSchema, ResultBindingSchema, type Claim, type CitedResult, type Defeater } from "./argument";
import { auditContradictions, CATEGORIES } from "./contradictions";
import { DecisionModelSchema } from "./decision";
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
function fixture(claims: Claim[], defeaters: Defeater[] = []) {
  const results = new Map<string, CitedResult>();
  const bindings = claims.map(c => {
    const result = { kind: "relative-effect", measure: "hazard-ratio", estimate: c.id === "a" ? 0.7 : 1.2,
      endpoint: "Overall survival", cohort: c.id, group: "Treatment", referenceGroup: "Control" };
    results.set(c.id, { pmid: c.id, result: result as CitedResult["result"] });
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
    records[0].status = "superseded";
    expect(run(["eu"])).toEqual([]);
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

  it("audits grades from the graph itself, respecting open and residual method concerns on the result", () => {
    const c = claim("a");
    c.kind = "rate";
    c.evidence[0].inference = "single-arm";
    const run = (ds: Defeater[]) => auditContradictions(fixture([c], ds), [], [], empty).findings;
    expect(run([])).toMatchObject([{ category: "single-arm-overgrading", claim: "a" }]);
    for (const status of ["open", "residual"] as const) {
      expect(run([{ id: "method", kind: "undermining", status, target: { result: "a" },
        basis: { result: "a" }, statement: "Method concern" }])).toEqual([]);
    }
    c.kind = "effect";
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

describe("corpus invariants", () => {
  const g = argumentGraph();
  const audit = auditContradictions(g, decisionModels, REGULATORY_RECORDS, graph());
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
