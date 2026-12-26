import { describe, expect, it } from "vitest";
import { assertEditionEvidence } from "./evidence-gates";
import { graph } from "@/lib/graph";
import type { Paper } from "@/lib/schema";
import { DECISION_TOOLS } from "@/lib/decision-tools";
import { argumentData, argumentGraph, decisionModels } from "@/data/reasoning";
import { openRandomizedDoubts, supersededSupport, unsourcedClaimNumbers } from "../../../scripts/reasoning/gate-diagnostics";
import { readLedger } from "../../../scripts/reasoning/ingestion-ledger";
import {
  ArgumentGraph, cancerParentsFrom, ClaimSchema, cohortParents, cutMisalignment, InterventionSchema, interventionDrugs, resultEstimateNumbers,
  statementNumbers, type ArgumentData, type CitedResult, type Claim, type InterventionItem, type ResultBinding,
} from "./argument";
import { DecisionOptionSchema, eligibilityOf, evaluateDecision, optionSituations, type DecisionModel } from "./decision";
import { auditPatterns, claimEndpoints, withLineDefaults } from "./patterns";
import { auditCrossover, GRADE_TIERS } from "./reasoner";
import { drugClassesOf, lineInClass, payloadClassOf, PriorLineSchema } from "./intervention";
import {
  classifyComposite, classifyNumeric, DIMENSION_META, DIMENSION_NAMES, dimensionLiveness, dimensionRelation, evaluateCompositeRequirement, jointCoverageGaps,
  normalizeSituation, NUMERIC_DIMENSIONS, numericBands, SituationOrUnionSchema, situationBranches, situationGaps, validateSituationScope, within, type Situation,
} from "./situation";

/**
 * The rules an argument graph is held to. Each is a property a reader cannot check by eye across a few hundred
 * claims, and each failure is a way a confident page can be wrong: a claim with nothing under it, a number with no
 * source, a trial population silently treated as the reader's, a superseded data cut still carrying a conclusion.
 */
it("checks crude proportions and comparative support across the edition", () => {
  assertEditionEvidence();
});

const corpus = graph();
const cancerParents = cancerParentsFrom(corpus.kind("cancer"));
const g = argumentGraph().setCancerParents(cancerParents);
const claims = [...g.claims.values()];
const DOUBT_NOTE_KEYS = new Set(["imprecise", "subgroup", "post-randomization", "analysis", "immature", "confounded", "superseded"]);

/** A new graph over an edited copy of the real graph's data and results, for tests that inject a fault. */
function mutate(edit: (d: ArgumentData, results: Map<string, CitedResult>) => void): ArgumentGraph {
  const d: ArgumentData = { claims: [...g.claims.values()], defeaters: [...g.defeaters], bindings: [...g.bindings.values()], cohorts: [...g.cohorts.values()], consumers: [...g.consumers], inputs: [...g.inputs] };
  const results = new Map(g.results);
  edit(d, results);
  return new ArgumentGraph(d, results, { cancerParents: g.cancerParents });
}

/**
 * Drug entries of an intervention list resolve to corpus drug records: bare strings and `kind: "drug"` items. A
 * procedure, radiotherapy, strategy or observation is not a corpus drug and is not checked as one.
 */
const unresolvedDrugs = (items: readonly InterventionItem[]) => interventionDrugs(items).filter(d => corpus.get(d)?.kind !== "drug");

describe("argument graph: identity and references", () => {
  it("gives every claim, defeater, binding and cohort a distinct id", () => {
    const dup = (xs: string[]) => xs.filter((x, i) => xs.indexOf(x) !== i);
    expect(dup([...argumentData.claims.map(c => c.id), ...argumentData.defeaters.map(d => d.id)])).toEqual([]);
    expect(dup(argumentData.bindings.map(b => b.result))).toEqual([]);
    expect(dup(argumentData.cohorts.map(c => c.id))).toEqual([]);
  });

  it("resolves every result a line, defeater or binding names", () => {
    const missing = [
      ...claims.flatMap(c => c.evidence.flatMap(l => (l.result && !g.results.has(l.result) ? [`${c.id} -> ${l.result}`] : []))),
      ...argumentData.bindings.filter(b => !g.results.has(b.result)).map(b => `binding ${b.result}`),
      ...argumentData.defeaters.flatMap(d => [d.target, d.basis, ...(d.resolution ? [d.resolution.basis] : [])]
        .flatMap(x => ("result" in x && !g.results.has(x.result) ? [`${d.id} -> ${x.result}`] : []))),
    ];
    expect(missing).toEqual([]);
  });

  it("types the population, endpoint and treatments of every result an argument cites", () => {
    const cited = new Set(claims.flatMap(c => c.evidence.flatMap(l => (l.result ? [l.result] : []))));
    expect([...cited].filter(r => !g.bindings.has(r))).toEqual([]);
  });

  it("registers the cohort of every cited result, and every cohort's parent", () => {
    const bad: string[] = [];
    for (const b of argumentData.bindings) {
      const r = g.results.get(b.result)?.result;
      const cohort = r && "cohort" in r ? r.cohort : undefined;
      if (!cohort) bad.push(`${b.result}: no cohort`);
      else if (!g.cohorts.has(cohort)) bad.push(`${b.result}: cohort ${cohort} not registered`);
    }
    for (const c of argumentData.cohorts) {
      for (const p of cohortParents(c)) if (!g.cohorts.has(p)) bad.push(`${c.id} inside unknown ${p}`);
      for (const o of c.overlapsWith ?? []) if (!g.cohorts.has(o)) bad.push(`${c.id} overlaps unknown ${o}`);
      if (g.cohortHasCycle(c.id)) bad.push(`${c.id} has a containedIn cycle`);
    }
    expect(bad).toEqual([]);
  });

  it("resolves premises, defeater targets and the corpus ids a situation or treatment names", () => {
    const bad: string[] = [];
    for (const c of claims) {
      for (const p of c.premises) if (!g.claims.has(p)) bad.push(`${c.id} premise ${p}`);
      if (!corpus.get(c.situation.cancer)) bad.push(`${c.id} cancer ${c.situation.cancer}`);
      for (const d of unresolvedDrugs([...c.intervention, ...c.comparator])) bad.push(`${c.id} drug ${d}`);
    }
    for (const b of argumentData.bindings) {
      for (const p of situationBranches(b.population)) if (!corpus.get(p.cancer)) bad.push(`${b.result} cancer ${p.cancer}`);
      for (const d of unresolvedDrugs([...b.intervention, ...b.comparator])) bad.push(`${b.result} drug ${d}`);
    }
    for (const d of argumentData.defeaters) {
      for (const x of [d.target, d.basis]) if ("claim" in x && !g.claims.has(x.claim)) bad.push(`${d.id} claim ${x.claim}`);
    }
    for (const c of argumentData.cohorts) if (c.trial && corpus.get(c.trial)?.kind !== "trial") bad.push(`cohort ${c.id} trial ${c.trial}`);
    for (const u of argumentData.consumers) {
      const tool = DECISION_TOOLS.find(t => t.id === u.tool);
      if (!tool?.cards.some(card => card.id === u.card)) bad.push(`consumer ${u.tool}#${u.card}`);
      for (const c of u.claims) if (!g.claims.has(c)) bad.push(`consumer ${u.tool}#${u.card} claim ${c}`);
    }
    expect(bad).toEqual([]);
  });

  it("names a real earlier result in every supersedes", () => {
    const bad = [...g.results].flatMap(([rid, { result }]) =>
      "supersedes" in result && result.supersedes && !g.results.has(result.supersedes) ? [`${rid} supersedes ${result.supersedes}`] : []);
    expect(bad).toEqual([]);
  });
});

describe("argument graph: typed transferability assumptions", () => {
  // docs/TRANSFERABILITY-ASSUMPTIONS.md. Each rule is assumptionAudit's; one test per rule so a failure names it.
  const audit = g.assumptionAudit();
  const issues = (...codes: string[]) => audit.filter(x => codes.includes(x.code)).map(x => x.detail);

  it("gives every typed assumption an id unique within its claim", () => {
    expect(issues("duplicate-id")).toEqual([]);
  });

  it("resolves every assumption's premises, warrants and untested record, and every defeater aimed at an assumption", () => {
    expect(issues("unknown-premise", "not-a-premise", "unknown-warrant", "self-warrant", "unknown-untested", "untested-not-absence", "unknown-target")).toEqual([]);
    const aimed = argumentData.defeaters.filter(d => "assumption" in d.target);
    expect(aimed.length).toBeGreaterThan(0);
    for (const d of aimed) expect(g.defeatersOn((d.target as { claim: string }).claim).map(x => x.id), d.id).toContain(d.id);
  });

  it("bridges every difference between a typed claim and a premise it carries from, and bridges nothing that does not differ", () => {
    expect(issues("unbridged-gap")).toEqual([]);
    expect(issues("stale-bridge")).toEqual([]);
  });

  it("carries no absolute figure across an assumption that carries a relative effect", () => {
    expect(issues("absolute-transported")).toEqual([]);
    expect(claims.flatMap(c => g.doubts(c).filter(d => d.key.endsWith("/absolute-transported")).map(d => d.key))).toEqual([]);
  });

  it("does not add a translation stated only as an untyped sentence (ratchet: 2 on 17 December 2026)", () => {
    // Claims that are translations, or held by an assumption, without typed assumptions. Type one and lower this.
    // The two left rest on a difference the graph does not record (docs/TRANSFERABILITY-ASSUMPTIONS.md, "What is
    // still untyped"). A claim that reads a subgroup, an interaction test or a sensitivity analysis from its own
    // lines carries nothing to another setting: it is an effect claim, not a translation.
    const legacy = claims.filter(c => (c.kind === "translation" || c.assumption !== undefined) && !c.assumptions?.length);
    expect(legacy.length).toBeLessThanOrEqual(2);
  });
});

describe("argument graph: structure", () => {
  it("has no cycle among premises", () => {
    const cyclic = claims.filter(c => g.premisesOf(c.id).includes(c.id)).map(c => c.id);
    expect(cyclic).toEqual([]);
  });

  it("rests every claim on evidence, a premise, a stated assumption, or the search that looked", () => {
    const bare = claims.filter(c => !c.evidence.length && !c.premises.length && !c.assumption && !c.assumptions?.length && !c.searches.length).map(c => c.id);
    expect(bare).toEqual([]);
  });

  it("does not let a claim rest only on superseded data cuts", () => {
    const stale = claims.filter(c => supersededSupport(g, c).length > 0).map(c => c.id);
    expect(stale).toEqual([]);
  });
});

describe("argument graph: numbers and applicability", () => {
  it("takes every number in a claim from a result it cites, a quote, a search or a premise", () => {
    const unsourced = claims.flatMap(c => unsourcedClaimNumbers(g, c).map(n => `${c.id}: ${n}`));
    expect(unsourced).toEqual([]);
  });

  it("states every way a cited result's people, treatments, endpoint or clock differ from the claim's", () => {
    // A narrower population that no other line covers is advisory: reported as a doubt, not yet owed a note.
    const silent = claims.flatMap(c => c.evidence.flatMap(l => g.lineGaps(c, l)
      .filter(gap => !gap.advisory && l.applicability[gap.key] === undefined)
      .map(gap => `${c.id} <- ${l.result}: ${gap.key} ${gap.detail}`)));
    expect(silent).toEqual([]);
  });

  it("keeps no applicability note for a gap that is not there", () => {
    const stale = claims.flatMap(c => c.evidence.flatMap(l => {
      const live = new Set(g.lineGaps(c, l).map(x => x.key));
      // Time-specific notes address a doubt on this evidence line. A second time can clear it.
      if ("time-specific" in l.applicability && g.doubts(c).some(d => d.key === `${c.id}/${l.result}/time-specific`)) {
        live.add("time-specific");
      }
      return Object.keys(l.applicability).filter(k => !live.has(k) && !DOUBT_NOTE_KEYS.has(k)).map(k => `${c.id} <- ${l.result ?? l.quote?.label}: ${k}`);
    }));
    expect(stale).toEqual([]);
  });

  it("answers the doubts a randomized line carries, or says it is accepting them", () => {
    const open = claims.flatMap(c => openRandomizedDoubts(g, c).map(d => d.key));
    expect(open).toEqual([]);
  });
});

describe("situation arithmetic", () => {
  it("finds a population that differs, one that is broader, and one that matches", () => {
    const claim = { cancer: "breast-cancer", receptorStatus: ["triple-negative" as const], phase: ["post-neoadjuvant" as const], neoadjuvantImmunotherapy: ["given" as const] };
    expect(situationGaps(claim, { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["post-neoadjuvant"], neoadjuvantImmunotherapy: ["not-given"] })
      .map(x => `${x.dimension}:${x.kind}`)).toEqual(["neoadjuvantImmunotherapy:differs"]);
    expect(situationGaps(claim, { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["post-neoadjuvant"] }).map(x => `${x.dimension}:${x.kind}`))
      .toEqual(["neoadjuvantImmunotherapy:broader"]);
    expect(situationGaps(claim, { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["post-neoadjuvant"], neoadjuvantImmunotherapy: ["given"], germlineBrca: ["no-variant"] })).toEqual([]);
  });

  it("calls a result measured in only some of the claim's values narrower, and keeps it within the claim", () => {
    const claim: Situation = { cancer: "nsclc", lungStage: ["IB", "II", "IIIA"], pdl1TumourCells: ["below-1", "1-to-49", "50-or-more"] };
    const result: Situation = { cancer: "nsclc", lungStage: ["II", "IIIA"], pdl1TumourCells: ["50-or-more"] };
    expect(situationGaps(claim, result).map(x => `${x.dimension}:${x.kind}`)).toEqual(["pdl1TumourCells:narrower", "lungStage:narrower"]);
    expect(within(result, claim)).toBe(true);
    expect(within(claim, result)).toBe(false);
    // A value outside the claim is still broader or partial, never narrower.
    expect(situationGaps(claim, { cancer: "nsclc", lungStage: ["IIIA", "IIIB"] }).map(x => `${x.dimension}:${x.kind}`))
      .toEqual(["pdl1TumourCells:broader", "lungStage:partial"]);
  });

  it("reads cancer containment from the corpus hierarchy: broader, narrower or differs", () => {
    expect(situationGaps({ cancer: "colon-cancer" }, { cancer: "colorectal" }, cancerParents).map(x => x.kind)).toEqual(["broader"]);
    expect(situationGaps({ cancer: "colorectal" }, { cancer: "colon-cancer" }, cancerParents).map(x => x.kind)).toEqual(["narrower"]);
    expect(situationGaps({ cancer: "colon-cancer" }, { cancer: "rectal-cancer" }, cancerParents).map(x => x.kind)).toEqual(["differs"]);
    // Without the hierarchy the same pair is only "different".
    expect(situationGaps({ cancer: "colon-cancer" }, { cancer: "colorectal" }).map(x => x.kind)).toEqual(["differs"]);
  });

  it("compares a union population through its projection on each dimension", () => {
    const nodePositive: Situation = { cancer: "breast-cancer", receptorStatus: ["her2-positive"], residualNodes: ["ypn-positive"] };
    const union = SituationOrUnionSchema.parse([nodePositive, { cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["III"] }]);
    expect(situationBranches(union)).toHaveLength(2);
    // One branch leaves nodes open, so the union counts node-negative people the claim does not speak for.
    expect(situationGaps(nodePositive, union).map(x => `${x.dimension}:${x.kind}`)).toEqual(["residualNodes:broader"]);
    expect(within(union, { cancer: "breast-cancer", receptorStatus: ["her2-positive"] })).toBe(true);
    expect(within(union, nodePositive)).toBe(false);
  });
});

describe("argument graph: narrower lines, unions, regimens and estimates", () => {
  it("does not report a narrower gap when the claim's other supporting lines cover the rest", () => {
    const osi = g.claims.get("nsclc-osimertinib-dfs-by-stage")!;
    expect(osi.evidence.flatMap(l => g.lineGaps(osi, l)).filter(x => x.population?.kind === "narrower")).toEqual([]);
  });

  it("reports an uncovered narrower line as an advisory doubt, not an owed note", () => {
    // Widen the HER2 RCB claim (whose supporting Symmans lines are single-blockade only) to single+dual in memory.
    const G = mutate(d => {
      d.claims = d.claims.map(x =>
        x.id === "her2-rcb-separates-outcome-on-trastuzumab"
          ? { ...x, situation: { ...x.situation, neoadjuvantHer2Therapy: ["single", "dual"] } }
          : x,
      );
    });
    const c = G.claims.get("her2-rcb-separates-outcome-on-trastuzumab")!;
    const narrower = G.doubts(c).filter(d => d.key.endsWith("/gap-neoadjuvantHer2Therapy"));
    expect(narrower.length).toBeGreaterThan(0);
    expect(narrower.every(d => d.advisory === true)).toBe(true);
  });

  it("binds DESTINY-Breast05 as node-positive at surgery OR stage III, and the claim's node gap is unchanged", () => {
    const db05 = g.bindings.get("db05-idfs-hr-itt")!;
    expect(Array.isArray(db05.population)).toBe(true);
    const claim = claims.find(c => c.evidence.some(l => l.result === "db05-idfs-hr-itt" && l.applicability.residualNodes))!;
    const line = claim.evidence.find(l => l.result === "db05-idfs-hr-itt")!;
    expect(g.lineGaps(claim, line).find(x => x.key === "residualNodes")?.population?.kind).toBe("broader");
  });

  it("finds a regimen gap when the claim names a strategy the result did not compare", () => {
    const base = g.claims.get(claims.find(c => c.evidence.some(l => l.result === "idea-dfs-hr-mitt-2020"))!.id)!;
    const line = base.evidence.find(l => l.result === "idea-dfs-hr-mitt-2020")!;
    expect(g.bindings.get("idea-dfs-hr-mitt-2020")?.regimen).toBe("3-months-vs-6-months");
    const same = ClaimSchema.parse({ ...base, regimen: "3-months-vs-6-months" });
    const other = ClaimSchema.parse({ ...base, regimen: "ctdna-guided" });
    expect(g.lineGaps(same, line).some(x => x.key === "regimen")).toBe(false);
    expect(g.lineGaps(other, line).find(x => x.key === "regimen")?.detail).toBe("claim ctdna-guided, result 3-months-vs-6-months");
  });

  it("matches a result-targeted defeater on estimates, not on the landmark it is read at", () => {
    const scot = g.results.get("scot-dfs-3y-itt-2018")!.result;
    expect(resultEstimateNumbers(scot)).not.toContain(3);
    expect(resultEstimateNumbers(scot)).toContain(76.7);
    expect(g.inputStanding(g.inputs.find(i => i.id === "crc-card-stage2-duration-range")!).verdict).toBe("traceable");
    expect(g.inputStanding(g.inputs.find(i => i.id === "tnbc-card-capecitabine-os")!).open.some(o => o.includes("create-x-subgroup-rates-have-no-time-point"))).toBe(true);
  });
});

describe("graph rules", () => {
  it("reads figures in a statement and skips trial names, slash drug-class tokens and scale labels", () => {
    expect(statementNumbers("KEYNOTE-522 grade 3 or 4 events in 12.5% (95% CI 1,174 to 2.0), phase 1, I-SPY2")).toEqual([12.5, 95, 1174, 2.0]);
    expect(statementNumbers("CDK4/6 inhibitor in exon 19 cohort 2: 41/147 patients")).toEqual([41, 147]);
  });

  it("detects multi-parent cohort containment and declared partial overlap without conflating disjoint siblings", () => {
    // Multi-parent DAG: MOSAIC stage III lies inside both mosaic-itt and accent-mosaic-c07-stage3.
    expect(g.cohortChain("mosaic-stage3")).toContain("accent-mosaic-c07");
    expect(g.cohortChain("mosaic-stage3")).toContain("accent-oxaliplatin-trials");
    expect(g.shareCohort("mosaic-os-10y-stage3-2015", "accent-oxaliplatin-os-hr-stage3-2024")).toBe(true);
    // Declared partial overlap: SCOT overlaps IDEA, and Symmans MDACC overlaps Yau pooled RCB.
    expect(g.shareCohort("scot-dfs-5y-itt-2026", "idea-dfs-hr-mitt-2020")).toBe(true);
    expect(g.shareCohort("symmans-rfs-10y-by-rcb-class-her2-htfec", "yau-efs-hr-per-rcb-unit-hrpos-her2pos-targeted-adjusted")).toBe(true);
    // Disjoint sibling subgroups of one parent do not share patients.
    expect(g.shareCohort("katherine-idfs-hr-anthracycline-nact", "katherine-idfs-hr-non-anthracycline-nact")).toBe(false);
    // Connected-component independentCohorts counts overlapping Symmans + Yau as 1 shared cohort component.
    expect(g.standing("rcb-separates-outcome-without-io").independentCohorts).toBe(1);
  });

  it("does not fire an imprecise doubt on a disputing null randomized line, and does once it supports", () => {
    // The ids the claim actually cites: the v1 version of this test named results the claim does not cite and passed vacuously.
    const c = g.claims.get("hrpos-cdk46-class-idfs")!;
    for (const rid of ["pallas-idfs-hr-itt-2026", "penelope-b-idfs-hr-itt-2021"]) {
      expect(c.evidence.find(l => l.result === rid)?.direction, rid).toBe("disputes");
      expect(g.doubts(c).some(d => d.on.result === rid && d.key.endsWith("/imprecise")), rid).toBe(false);
      const flipped = mutate(d => { d.claims = d.claims.map(x => (x.id === c.id ? { ...x, evidence: x.evidence.map(l => (l.result === rid ? { ...l, direction: "supports" as const } : l)) } : x)); });
      expect(flipped.doubts(flipped.claims.get(c.id)!).some(d => d.on.result === rid && d.key.endsWith("/imprecise")), rid).toBe(true);
    }
  });

  it("reports affected inputs and corpus trials in impactOfResult", () => {
    const impact = g.impactOfResult("katherine-idfs-hr-itt-2025");
    expect(impact.direct).toContain("her2-tdm1-idfs-residual");
    expect(impact.inputs).toContain("her2-tdm1-idfs-hr");
    expect(impact.trials).toContain("katherine");
  });

  it("flags every earlier cut in a supersedes chain, not only the first", () => {
    expect(g.supersededBy("olympia-os-hr-itt-2021")).toBe("olympia-os-hr-itt-2022");
    expect(g.supersededBy("olympia-os-hr-itt-2022")).toBe("olympia-os-hr-itt-2026");
    expect(g.supersededBy("olympia-os-hr-itt-2026")).toBeUndefined();
  });

  it("calls a response subgroup post-randomization only when the trial randomized before the response", () => {
    const keys = (id: string) => g.doubts(g.claims.get(id)!).map(d => d.key.split("/").slice(1).join("/"));
    expect(keys("pembrolizumab-efs-rcb2")).toContain("keynote-522-efs-hr-rcb2/post-randomization");
    expect(keys("adjuvant-avelumab-residual-without-io").some(k => k.endsWith("/post-randomization"))).toBe(false);
  });
});

describe("model inputs", () => {
  it("gives every input a distinct id and points claim inputs at claims that exist", () => {
    const ids = g.inputs.map(i => i.id);
    expect(ids.filter((x, i) => ids.indexOf(x) !== i)).toEqual([]);
    expect(g.inputs.filter(i => g.inputStanding(i).verdict === "missing-claim").map(i => i.id)).toEqual([]);
  });

  it("names a decision card only where the tool and card exist", () => {
    const cards = new Set(DECISION_TOOLS.flatMap(t => t.cards.map(c => `${t.id}#${c.id}`)));
    const tools = new Set(DECISION_TOOLS.map(t => t.id));
    // A use written `tool#card` names a card. A bare id names a whole model or plan, not a card: a compiled aid takes
    // its decision model's id, so an input whose use is that model's id is about the model and is not checked here.
    expect(g.inputs.filter(i => i.use.includes("#") && tools.has(i.use.split("#")[0]) && !cards.has(i.use)).map(i => i.id)).toEqual([]);
  });

  it("lets an open defeater on a result reach an input in the same provenance family, not across unrelated slices", () => {
    const tnbc = g.inputStanding(g.inputs.find(i => i.id === "tnbc-card-capecitabine-os")!);
    expect(tnbc.verdict).toBe("contested");
    expect(tnbc.open.some(o => o.includes("create-x-subgroup-rates-have-no-time-point"))).toBe(true);
    // Breast A-BRAVE's 3-year landmark defeater must not leak onto lung or colon inputs that happen to contain 3.
    const lungWeeks = g.inputStanding(g.inputs.find(i => i.id === "lung-card-perioperative-trimodality-weeks")!);
    expect(lungWeeks.verdict).toBe("traceable");
    const colonFollowup = g.inputStanding(g.inputs.find(i => i.id === "crc-card-followup-years")!);
    expect(colonFollowup.verdict).toBe("traceable");
  });
});

describe("decisions as data and argument patterns", () => {
  it("resolves every claim, drug, cancer and conflict reference in every decision model", () => {
    const bad: string[] = [];
    const modelIds = decisionModels.map(m => m.id);
    expect(modelIds.filter((x, i) => modelIds.indexOf(x) !== i)).toEqual([]);
    for (const m of decisionModels) {
      if (!corpus.get(m.situation.cancer)) bad.push(`${m.id} cancer ${m.situation.cancer}`);
      const optIds = new Set(m.options.map(o => o.id));
      for (const o of m.options) {
        for (const s of optionSituations(o)) if (!corpus.get(s.cancer)) bad.push(`${m.id}/${o.id} cancer ${s.cancer}`);
        for (const d of unresolvedDrugs([...o.intervention, ...o.requiresPrior])) bad.push(`${m.id}/${o.id} drug ${d}`);
        for (const c of [...o.argumentsFor, ...o.argumentsAgainst]) if (!g.claims.has(c.claim)) bad.push(`${m.id}/${o.id} claim ${c.claim}`);
        for (const u of o.uncertainties) {
          if (g.claims.get(u)?.kind !== "absence") bad.push(`${m.id}/${o.id} uncertainty ${u} not an absence claim`);
        }
        for (const conflict of o.conflictsWith) if (!optIds.has(conflict)) bad.push(`${m.id}/${o.id} unknown conflict ${conflict}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it("evaluates disjunctive eligibility (ypN+ OR stage III) on the HER2 decision model", () => {
    const her2 = decisionModels.find(m => m.id === "her2-residual-adjuvant-decision")!;
    const base = { cancer: "breast-cancer", receptorStatus: ["her2-positive" as const], phase: ["post-neoadjuvant" as const], pathologicResponse: ["rcb-ii" as const], neoadjuvantHer2Therapy: ["dual" as const] };
    const ypNPos = evaluateDecision(g, her2, { ...base, residualNodes: ["ypn-positive"] });
    const stageIII = evaluateDecision(g, her2, { ...base, clinicalStage: ["III"], residualNodes: ["ypn0"] });
    const lowRiskYpN0 = evaluateDecision(g, her2, { ...base, clinicalStage: ["II"], residualNodes: ["ypn0"] });
    expect(ypNPos.find(o => o.id === "opt-her2-tdxd")?.applies).toBe(true);
    expect(stageIII.find(o => o.id === "opt-her2-tdxd")?.applies).toBe(true);
    expect(lowRiskYpN0.find(o => o.id === "opt-her2-tdxd")?.applies).toBe(false);
    expect(lowRiskYpN0.find(o => o.id === "opt-her2-tdm1")?.applies).toBe(true);
  });

  it("reads a claim's endpoints from its outcome and from the results it cites", () => {
    const c = claims.find(x => x.outcome && x.evidence.some(l => l.result && g.bindings.get(l.result)?.endpoint !== x.outcome!.endpoint))!;
    const eps = claimEndpoints(g, c);
    expect(eps.has(c.outcome!.endpoint)).toBe(true);
    expect(eps.size).toBeGreaterThan(1);
  });

  it("audits argument patterns and merges trial-level line defaults cleanly", () => {
    const audit = auditPatterns(g);
    expect(audit.drugsAudited).toBeGreaterThan(10);
    expect(audit.absencesAudited).toBeGreaterThan(10);
    expect(audit.cardsAudited).toBeGreaterThan(10);
    const merged = withLineDefaults(
      { applicability: { cancer: "shared note", endpoint: "default endpoint" }, overlapNote: "same trial" },
      [{ result: "r1", applicability: { endpoint: "override" } }],
    );
    expect(merged[0].applicability).toEqual({ cancer: "shared note", endpoint: "override" });
    expect(merged[0].overlapNote).toBe("same trial");
  });
});

describe("semi-formal reasoner", () => {
  const her2 = decisionModels.find(m => m.id === "her2-residual-adjuvant-decision")!;
  const tnbc = decisionModels.find(m => m.id === "tnbc-residual-adjuvant-decision")!;
  const her2Patient: Situation = { cancer: "breast-cancer", receptorStatus: ["her2-positive"], phase: ["post-neoadjuvant"], pathologicResponse: ["rcb-ii"], neoadjuvantHer2Therapy: ["dual"], residualNodes: ["ypn-positive"] };

  it("grades every claim to a tier whose ledger accounts for every step from where it started", () => {
    for (const c of claims) {
      const gr = g.gradeClaim(c.id);
      expect(gr.ledger.length).toBeGreaterThan(0);
      if (gr.tier === "untested") { expect(gr.start).toBe("untested"); continue; }
      const start = GRADE_TIERS.indexOf(gr.start as (typeof GRADE_TIERS)[number]);
      const steps = gr.ledger.reduce((n, e) => n + e.steps, 0);
      expect(GRADE_TIERS.indexOf(gr.tier as (typeof GRADE_TIERS)[number]), c.id).toBe(Math.min(GRADE_TIERS.length - 1, start + steps));
      expect(gr.ledger.every(e => e.steps >= 0 && Number.isInteger(e.steps))).toBe(true);
    }
  });

  it("leaves a claim that measured nothing untested, and starts randomized evidence high", () => {
    const absence = claims.find(c => c.kind === "absence")!;
    expect(g.gradeClaim(absence.id).tier).toBe("untested");
    const katherine = g.gradeClaim("her2-tdm1-idfs-residual");
    expect(katherine.basis).toBe("randomized");
    expect(katherine.start).toBe("high");
  });

  it("downgrades a claim whose randomized lines are post-hoc subgroups disputed by another trial", () => {
    const cap = g.gradeClaim("capecitabine-os-residual-tnbc-without-io");
    expect(cap.ledger.map(e => e.domain)).toEqual(expect.arrayContaining(["risk-of-bias", "inconsistency"]));
    expect(GRADE_TIERS.indexOf(cap.tier as (typeof GRADE_TIERS)[number])).toBeGreaterThanOrEqual(2);
  });

  it("compares options side by side and ranks only eligible ones ahead of ineligible ones", () => {
    const cmp = g.compareOptions(her2, her2Patient);
    expect(cmp.options.find(o => o.id === "opt-her2-tdxd")?.applies).toBe(true);
    const lowRisk = g.compareOptions(her2, { ...her2Patient, clinicalStage: ["II"], residualNodes: ["ypn0"] });
    const tdxd = lowRisk.options.find(o => o.id === "opt-her2-tdxd")!;
    expect(tdxd.verdict).toBe("ineligible");
    expect(tdxd.eligibilityGaps.length).toBeGreaterThan(0);
    const ineligible = new Set(lowRisk.options.filter(o => !o.applies).map(o => o.id));
    const firstIneligible = lowRisk.ranking.findIndex(id => ineligible.has(id));
    expect(lowRisk.ranking.slice(firstIneligible).every(id => ineligible.has(id))).toBe(true);
    for (const o of lowRisk.options) for (const d of o.dominatedBy) expect(ineligible.has(d)).toBe(false);
  });

  it("validates a plan's eligibility, prerequisites and exclusions", () => {
    expect(g.validatePlan(her2, her2Patient, ["opt-her2-tdxd"]).valid).toBe(true);
    const both = g.validatePlan(her2, her2Patient, ["opt-her2-tdxd", "opt-her2-tdm1"]);
    expect(both.valid).toBe(false);
    expect(both.issues.some(i => i.kind === "conflict")).toBe(true);
    const neratinib = optionSituations(her2.options.find(o => o.id === "opt-her2-neratinib")!)[0];
    expect(g.validatePlan(her2, neratinib, ["opt-her2-neratinib"]).issues.some(i => i.kind === "requires-prior")).toBe(true);
    expect(g.validatePlan(her2, neratinib, ["opt-her2-neratinib"], ["trastuzumab"]).issues.some(i => i.kind === "requires-prior")).toBe(false);
    expect(g.validatePlan(her2, her2Patient, ["opt-unknown"]).issues[0].kind).toBe("unknown-option");
  });

  it("flags RCB, LVI and treatment-delay estimates that cannot be multiplied together", () => {
    const { overlaps } = g.covariateOverlaps(["rcb-separates-outcome-without-io", "residual-lvi-prognosis", "delay-to-adjuvant-chemotherapy"]);
    const doubles = overlaps.filter(o => o.kind === "double-count").map(o => `${o.claims.join("+")}:${o.concepts.join(",")}`);
    expect(doubles).toContain("rcb-separates-outcome-without-io+residual-lvi-prognosis:rcb");
    expect(doubles).toContain("residual-lvi-prognosis+delay-to-adjuvant-chemotherapy:lvi");
    expect(overlaps.some(o => o.kind === "shared-adjustment")).toBe(true);
  });

  it("ranks open defeaters and ongoing trials by what an answer would move", () => {
    const ranked = g.whatIfResolved(tnbc, tnbc.situation);
    expect(ranked.length).toBeGreaterThan(0);
    for (const t of ranked) expect(t.options.length).toBeGreaterThan(0);
    for (let i = 1; i < ranked.length; i++) expect(ranked[i - 1].unblocksOptions.length).toBeGreaterThanOrEqual(ranked[i].unblocksOptions.length);
  });

  it("finds corpus trial records that print a superseded cut or do not list the latest cut's paper", () => {
    const earlier = new Map([
      ["monarche", "iDFS HR 0.68."],
      ["natalee", "iDFS HR 0.75."],
      ["scot", "Disease-free survival HR 1.006."],
      ["mosaic", "Disease-free survival HR 0.77."],
    ]);
    const behind = g.auditTrialFreshness({
      kind: (kind) => corpus.kind(kind),
      get: (id) => earlier.has(id) ? { ...corpus.must(id), result: earlier.get(id) } : corpus.get(id),
    });
    const trials = new Set(behind.filter(r => r.status === "stale-figures").map(r => r.trial));
    for (const t of earlier.keys()) expect(trials.has(t), t).toBe(true);
    expect(g.auditTrialFreshness(corpus).filter(r => earlier.has(r.trial))).toEqual([]);
    // IDEA and DYNAMIC list the latest cut's paper and print no superseded figure. The figure-silence rule that used
    // to report them is gone: a record that prints no figure points to its papers, and is not stale for that alone.
    for (const t of ["idea-collaboration", "dynamic"]) expect(behind.some(r => r.trial === t), t).toBe(false);
    for (const r of behind) {
      expect(g.supersededBy(r.latest)).toBeUndefined();
      expect(r.earlier.length).toBeGreaterThan(0);
    }
  });

  it("reads trial freshness from content, never from the year a record was reported", () => {
    const head = "dynamic-rfs-hr-itt-2025";
    const record = corpus.get("dynamic") as unknown as Record<string, unknown>;
    const earlier = g.results.get(head)!.result as { supersedes?: string };
    const over = (edit: Record<string, unknown>) => ({ get: (id: string) => (id === "dynamic" ? { ...record, ...edit } : corpus.get(id)), kind: (k: "paper") => corpus.kind(k) });
    const rows = (edit: Record<string, unknown>) => g.auditTrialFreshness(over(edit)).filter(r => r.trial === "dynamic");
    expect(rows({ yearReported: 1990 })).toEqual([]);
    expect(rows({ result: "Reported; see the papers." })).toEqual([]);
    expect(rows({ keyPapers: (record.keyPapers as string[]).filter(p => p !== "paper-dynamic-nat-med-2025-update") }).map(r => r.status)).toContain("missing-head-paper");
    expect(earlier.supersedes).toBeDefined();
  });

  it("audits every supersedes edge: no cycle, no branch, one cohort, every cited earlier cut noted", () => {
    const audit = g.auditSupersession();
    expect(audit.edges).toBeGreaterThan(50);
    expect(audit.cycles).toEqual([]);
    expect(audit.branches).toEqual([]);
    expect(audit.cohortMismatches).toEqual([]);
    expect(audit.unnotedCitations).toEqual([]);
    const faulty = mutate((d, results) => {
      const copy = (rid: string, id: string, edits: Record<string, unknown>) => results.set(id, { ...g.results.get(rid)!, result: { ...g.results.get(rid)!.result, id, ...edits } as CitedResult["result"] });
      copy("olympia-os-hr-itt-2021", "t-branch", { supersedes: "olympia-os-hr-itt-2021" });
      copy("olympia-os-hr-itt-2026", "t-cycle-a", { supersedes: "t-cycle-b" });
      copy("olympia-os-hr-itt-2026", "t-cycle-b", { supersedes: "t-cycle-a" });
    }).auditSupersession();
    expect(faulty.branches.map(b => b.earlier)).toContain("olympia-os-hr-itt-2021");
    expect(faulty.cycles.some(c => c.includes("t-cycle-a"))).toBe(true);
  });

  it("finds a claim that weighs one trial's earlier cut against another trial's latest", () => {
    for (const r of g.auditCrossTrialFreshness()) {
      expect(g.supersededBy(r.result)).toBeDefined();
      expect(r.trials.length).toBeGreaterThanOrEqual(2);
    }
    const base = g.claims.get("hrpos-cdk46-class-idfs")!;
    const line = base.evidence[0];
    const G = mutate(d => { d.claims = [...d.claims, { ...base, id: "t-cross", evidence: [{ ...line, result: "olympia-os-hr-itt-2021" }, { ...line, result: "monarche-idfs-hr-itt-2026" }] }]; });
    expect(G.auditCrossTrialFreshness().find(r => r.claim === "t-cross")).toMatchObject({ result: "olympia-os-hr-itt-2021", head: "olympia-os-hr-itt-2026" });
  });
});

describe("wave 2 engine", () => {
  const her2 = decisionModels.find(m => m.id === "her2-residual-adjuvant-decision")!;
  const tnbc = decisionModels.find(m => m.id === "tnbc-residual-adjuvant-decision")!;
  const post: Situation = { cancer: "breast-cancer", receptorStatus: ["her2-positive"], phase: ["post-neoadjuvant"], pathologicResponse: ["rcb-ii"], neoadjuvantHer2Therapy: ["dual"], residualNodes: ["ypn-positive"], hormoneReceptor: ["positive"] };
  const extended = (prior: Situation["adjuvantHer2Therapy"]): Situation => ({ cancer: "breast-cancer", receptorStatus: ["her2-positive"], phase: ["extended-adjuvant"], pathologicResponse: ["rcb-ii"], neoadjuvantHer2Therapy: ["dual"], hormoneReceptor: ["positive"], adjuvantHer2Therapy: prior });

  it("reads the cancer hierarchy without being told", () => {
    expect(argumentGraph().cancerParents.size).toBeGreaterThan(0);
    expect(situationGaps({ cancer: "colon-cancer" }, { cancer: "colorectal" }, argumentGraph().cancerParents).map(x => x.kind)).toEqual(["broader"]);
  });

  it("relates two situations dimension by dimension, dually, and agrees with within()", () => {
    const a: Situation = { cancer: "nsclc", lungStage: ["IB", "II"], pdl1TumourCells: ["below-1", "1-to-49", "50-or-more"] };
    const b: Situation = { cancer: "nsclc", lungStage: ["II"], driverAlteration: ["no-egfr-alk"] };
    expect(dimensionRelation(a, b, "lungStage")).toBe("narrower");
    expect(dimensionRelation(b, a, "lungStage")).toBe("broader");
    // Open is above a restriction listing every value: people never classified on it are counted too.
    expect(dimensionRelation(a, b, "pdl1TumourCells")).toBe("broader");
    expect(dimensionRelation(b, a, "pdl1TumourCells")).toBe("narrower");
    expect(dimensionRelation(a, b, "germlineBrca")).toBe("match");
    expect(dimensionRelation(a, { cancer: "nsclc", lungStage: ["II", "IIIA"] }, "lungStage")).toBe("partial");
    expect(dimensionRelation(a, { cancer: "nsclc", lungStage: ["IIIB"] }, "lungStage")).toBe("differs");
    for (const [x, y] of [[a, b], [b, a]] as const) {
      expect(within(x, y)).toBe(DIMENSION_NAMES.every(d => ["match", "narrower"].includes(dimensionRelation(y, x, d))));
    }
  });

  it("evaluates disjunctive eligibility in three values and names what is missing", () => {
    const base: Situation = { cancer: "breast-cancer", receptorStatus: ["her2-positive"], phase: ["post-neoadjuvant"], pathologicResponse: ["rcb-ii"], neoadjuvantHer2Therapy: ["dual"] };
    const tdxd = (p: Situation) => evaluateDecision(g, her2, p).find(o => o.id === "opt-her2-tdxd")!;
    expect(tdxd({ ...base, residualNodes: ["ypn-positive"], clinicalStage: ["II"] }).eligibility).toBe("applies");
    expect(tdxd({ ...base, residualNodes: ["ypn0"], clinicalStage: ["III"] }).eligibility).toBe("applies");
    expect(tdxd({ ...base, residualNodes: ["ypn0"], clinicalStage: ["II"] }).eligibility).toBe("ineligible");
    const unknown = tdxd({ ...base, clinicalStage: ["II"] });
    expect(unknown).toMatchObject({ eligibility: "undetermined", applies: false, missingDimensions: ["residualNodes"] });
    // A patient stating several possible values is not yet placed either.
    expect(eligibilityOf({ ...base, residualNodes: ["ypn0", "ypn-positive"], clinicalStage: ["II"] }, optionSituations(her2.options.find(o => o.id === "opt-her2-tdxd")!)).eligibility).toBe("undetermined");
    // The comparison ranks an undetermined option after the eligible ones and before the ineligible.
    const cmp = g.compareOptions(her2, { ...base, clinicalStage: ["II"] });
    expect(cmp.options.find(o => o.id === "opt-her2-tdxd")?.verdict).toBe("undetermined");
  });

  it("accepts typed non-drug interventions and compares them by kind, id and qualifier", () => {
    const rt = { kind: "radiotherapy" as const, id: "whole-breast-irradiation" };
    expect(InterventionSchema.parse(["capecitabine", rt, { kind: "procedure", id: "mastectomy", qualifier: "skin-sparing" }])).toHaveLength(3);
    expect(InterventionSchema.safeParse([{ kind: "surgery", id: "x" }]).success).toBe(false);
    expect(DecisionOptionSchema.safeParse({ ...decisionModels.find(m => m.id === "breast-surgery-decision")!.options[0], intervention: [{ kind: "procedure", id: "breast-conserving-surgery" }] }).success).toBe(true);
    const effect = claims.find(c => c.kind === "effect" && c.evidence.some(l => l.result && l.direction === "supports"))!;
    const rid = effect.evidence.find(l => l.result && l.direction === "supports")!.result!;
    const gap = (claimItems: InterventionItem[], bindingItems: InterventionItem[]) => {
      const G = mutate(d => {
        d.bindings = d.bindings.map(b => (b.result === rid ? { ...b, intervention: bindingItems } : b));
        d.claims = d.claims.map(c => (c.id === effect.id ? { ...c, intervention: claimItems } : c));
      });
      const c = G.claims.get(effect.id)!;
      return G.lineGaps(c, c.evidence.find(l => l.result === rid)!).some(x => x.key === "intervention");
    };
    expect(gap([rt], [rt])).toBe(false);
    expect(gap([rt], [{ ...rt, qualifier: "hypofractionated" }])).toBe(true);
    expect(gap([rt], ["whole-breast-irradiation"])).toBe(true);
    expect(gap(["capecitabine"], [{ kind: "drug", id: "capecitabine" }])).toBe(false);
    expect(unresolvedDrugs([rt, { kind: "observation", id: "active-surveillance" }])).toEqual([]);
    expect(unresolvedDrugs([{ kind: "drug", id: "not-a-drug" }])).toEqual(["not-a-drug"]);
  });

  it("finds an empty cell of a claim's people that each dimension alone hides", () => {
    const claim: Situation = { cancer: "nsclc", lungStage: ["IB", "II", "IIIA"], pdl1TumourCells: ["below-1", "50-or-more"] };
    const lines: Situation[] = [{ cancer: "nsclc", lungStage: ["IB"], pdl1TumourCells: ["below-1"] }, { cancer: "nsclc", lungStage: ["II", "IIIA"], pdl1TumourCells: ["50-or-more"] }];
    expect(jointCoverageGaps(claim, lines)).toEqual([
      { pdl1TumourCells: "below-1", lungStage: "II" },
      { pdl1TumourCells: "below-1", lungStage: "IIIA" },
      { pdl1TumourCells: "50-or-more", lungStage: "IB" },
    ]);
    expect(jointCoverageGaps(claim, [{ cancer: "nsclc" }])).toEqual([]);
    // Widen her2-rcb-separates-outcome-on-trastuzumab to claim single+dual when its Symmans lines only measured single.
    const G = mutate(d => {
      d.claims = d.claims.map(x =>
        x.id === "her2-rcb-separates-outcome-on-trastuzumab"
          ? { ...x, situation: { ...x.situation, neoadjuvantHer2Therapy: ["single", "dual"] } }
          : x,
      );
    });
    const her2Rcb = G.claims.get("her2-rcb-separates-outcome-on-trastuzumab")!;
    expect(G.coverageGaps(her2Rcb)).toEqual([{ neoadjuvantHer2Therapy: "dual" }]);
    const doubt = G.doubts(her2Rcb).find(d => d.key.endsWith("/coverage"))!;
    expect(doubt.advisory).toBe(true);
  });

  it("names the cause of every downgrade, leaves absence untested, and holds every claim under its weakest premise", () => {
    for (const c of claims) {
      const gr = g.gradeClaim(c.id);
      const keys = new Set([...g.doubts(c).map(d => d.key), ...g.defeatersOn(c.id).map(d => d.id), ...c.premises, `${c.id}/assumption`,
        ...(c.assumptions ?? []).map(a => `${c.id}/assumption/${a.id}`), ...c.evidence.map(l => `${c.id}/${l.result}/disputes`)]);
      // A design ceiling must trace directly to a supporting single-arm line or a one-group result.
      const designKeys = new Set(c.evidence.flatMap(l => {
        if (!l.result || l.direction !== "supports") return [];
        const r = g.results.get(l.result)!.result;
        return l.inference === "single-arm" || ("groupBasis" in r && r.groupBasis === "single-group") ? [`${c.id}/${l.result}/single-arm`] : [];
      }));
      for (const e of gr.ledger.filter(x => x.steps > 0)) {
        expect(e.keys.length, `${c.id} ${e.domain}`).toBeGreaterThan(0);
        for (const k of e.keys) expect((e.domain === "design" ? designKeys : keys).has(k), `${c.id} ${e.domain} ${k}`).toBe(true);
      }
      if (c.kind === "absence") expect(gr.tier).toBe("untested");
      for (const p of c.premises) {
        const pt = g.gradeClaim(p).tier;
        if (gr.tier !== "untested" && pt !== "untested") expect(GRADE_TIERS.indexOf(gr.tier), `${c.id} above ${p}`).toBeGreaterThanOrEqual(GRADE_TIERS.indexOf(pt));
      }
    }
    // An absence claim given a graded premise is still untested.
    const high = claims.find(c => g.gradeClaim(c.id).tier === "high" && !c.premises.length)!;
    const absence = claims.find(c => c.kind === "absence")!;
    const G = mutate(d => { d.claims = d.claims.map(c => (c.id === absence.id ? { ...c, premises: [high.id] } : c)); });
    expect(G.gradeClaim(absence.id).tier).toBe("untested");
  });

  it("never lowers a claim for an independent supporting line of another design", () => {
    const donor = claims.flatMap(c => c.evidence.filter(l => l.result && l.inference === "randomized-comparison").map(l => l))[0];
    const withDonor = mutate((d, results) => {
      results.set("t-indep", { pmid: "t-indep", result: { ...g.results.get(donor.result!)!.result, id: "t-indep", cohort: "t-indep-cohort", supersedes: undefined } as CitedResult["result"] });
      d.bindings = [...d.bindings, { ...g.bindings.get(donor.result!)!, result: "t-indep" }];
      d.cohorts = [...d.cohorts, { id: "t-indep-cohort", description: "test" }];
    });
    // Grading reads the edited claim and its unchanged transitive premises. Give each edit its own
    // graph (and grade cache), sharing only the fixed result indexes instead of rebuilding them per claim.
    class Variant extends ArgumentGraph {
      override readonly bindings = withDonor.bindings;
      override readonly cohorts = withDonor.cohorts;
      override supersededBy = withDonor.supersededBy.bind(withDonor);
      override interactionTestsFor = withDonor.interactionTestsFor.bind(withDonor);
      override crossoverFor = withDonor.crossoverFor.bind(withDonor);
      override defeatersOn(target: string | Claim) {
        return withDonor.defeatersOn(typeof target === "string" ? this.claims.get(target) ?? target : target);
      }

      constructor(c: Claim) {
        super({
          claims: [c, ...withDonor.premisesOf(c.id).map(id => withDonor.claims.get(id)!)],
          bindings: [], cohorts: [], defeaters: withDonor.defeaters, consumers: withDonor.consumers, inputs: withDonor.inputs,
        }, withDonor.results, { cancerParents: withDonor.cancerParents });
      }
    }
    let checked = 0;
    for (const c of claims) {
      if (g.gradeClaim(c.id).tier === "untested" || !c.evidence.some(l => l.result && l.direction === "supports")) continue;
      const G = new Variant({ ...c, evidence: [...c.evidence, { ...donor, direction: "supports", result: "t-indep", applicability: {} }] });
      expect(GRADE_TIERS.indexOf(G.gradeClaim(c.id).tier as (typeof GRADE_TIERS)[number]), c.id).toBeLessThanOrEqual(GRADE_TIERS.indexOf(g.gradeClaim(c.id).tier as (typeof GRADE_TIERS)[number]));
      checked++;
    }
    expect(checked).toBeGreaterThan(100);
  });

  it("calls two options incomparable when no claim compares them head to head", () => {
    const single: Situation = { ...post, neoadjuvantHer2Therapy: ["single"] };
    const between = (m: DecisionModel, p: Situation, a: string, b: string) => g.compareOptions(m, p).pairs.find(x => [x.a, x.b].includes(a) && [x.a, x.b].includes(b))!;
    const pair = (m: DecisionModel, p: Situation) => between(m, p, "opt-her2-tdxd", "opt-her2-tdm1");
    expect(pair(her2, single).relation).toBe("head-to-head");
    const without: DecisionModel = { ...her2, options: her2.options.map(o => ({ ...o, argumentsFor: o.argumentsFor.filter(a => a.claim !== "her2-tdxd-idfs-vs-tdm1") })) };
    expect(pair(without, single).relation).toBe("incomparable");
    // After dual blockade DESTINY-Breast05's own subgroup claim still compares them.
    expect(pair(without, post)).toMatchObject({ relation: "head-to-head", claims: ["her2-tdxd-after-dual-blockade"] });
    // T-DM1 against continued trastuzumab with pertuzumab: no trial, so no ordering.
    expect(between(her2, post, "opt-her2-tdm1", "opt-her2-hp-continuation").relation).toBe("incomparable");
  });

  it("gives each plan step the same evaluation as the full decision for that patient and history", () => {
    const patient = extended(["trastuzumab-emtansine"]);
    const context = { priorLines: [{ drug: "trastuzumab-emtansine", outcome: "ongoing" as const }] };
    const full = evaluateDecision(g, her2, patient, context);
    expect(full.length).toBeGreaterThan(1);
    for (const [i, option] of her2.options.entries()) {
      expect(evaluateDecision(g, her2, patient, context, [option])).toEqual([full[i]]);
    }
  });

  it("validates a sequenced plan step by step, satisfying a prerequisite by a drug that carries it", () => {
    const seq = g.validatePlan(her2, [post, extended(["trastuzumab-emtansine"])], ["opt-her2-tdm1", "opt-her2-neratinib"]);
    expect(seq.valid).toBe(true);
    expect(seq.issues.find(i => i.kind === "requires-prior-class")).toMatchObject({ option: "opt-her2-neratinib", severity: "warning" });
    expect(seq.issues.some(i => i.kind === "uncertainty" && i.detail.startsWith("her2-no-rct-neratinib-after-adc"))).toBe(true);
    expect(seq.combinationWarnings.map(w => w.claims)).toContainEqual(["her2-no-rct-neratinib-after-adc"]);
    const reversed = g.validatePlan(her2, [extended(["trastuzumab-emtansine"]), post], ["opt-her2-neratinib", "opt-her2-tdm1"]);
    expect(reversed.issues.some(i => i.kind === "requires-prior" && i.severity === "error")).toBe(true);
    // An option whose eligibility is not yet known is a warning, not an error.
    const unknown = g.validatePlan(her2, { ...post, residualNodes: undefined, clinicalStage: ["II"] }, ["opt-her2-tdxd"]);
    expect(unknown.issues.find(i => i.kind === "eligibility-undetermined")?.detail).toContain("residualNodes");
  });

  it("checks two options with no declared conflict against the graph's absence and safety claims", () => {
    const plan = g.validatePlan(tnbc, tnbc.situation, ["opt-tnbc-adjuvant-pembrolizumab", "opt-tnbc-adjuvant-capecitabine"]);
    expect(plan.combinationWarnings.map(w => `${w.kind}:${w.claims.join(",")}`).sort()).toEqual([
      "combination-safety-evidence:capecitabine-plus-pembrolizumab-toxicity",
      "untested-combination:no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab",
    ]);
    expect(plan.valid).toBe(true);
    // A comparison of two drugs is not a combination of them: NALIRIFOX against FOLFIRINOX names no untested pairing.
    const panc = decisionModels.find(m => m.id === "pancreatic-first-decision")!;
    expect(g.validatePlan(panc, panc.situation, ["panc-perioperative", "panc-met-nal"]).combinationWarnings).toEqual([]);
    expect(g.validatePlan(panc, panc.situation, ["panc-local-device", "panc-local-single"]).combinationWarnings).toEqual([]);
  });

  it("never counts one model's coefficients against each other, and finds a double count inside one claim", () => {
    const doubles = (G: ArgumentGraph, ids: string[]) => G.covariateOverlaps(ids).overlaps.filter(o => o.kind === "double-count");
    const ispy = g.claims.get("rcb-still-prognostic-after-io")!;
    const split = mutate(d => { d.claims = d.claims.flatMap(c => (c.id === ispy.id ? [{ ...c, id: "t-ispy-a", evidence: [c.evidence[0]] }, { ...c, id: "t-ispy-b", evidence: [c.evidence[1]] }] : [c])); });
    expect(doubles(split, ["t-ispy-a", "t-ispy-b"])).toEqual([]);
    expect(doubles(g, [ispy.id])).toEqual([]);
    const together = mutate(d => {
      const rcb = d.claims.find(c => c.id === "rcb-separates-outcome-without-io")!, lvi = d.claims.find(c => c.id === "residual-lvi-prognosis")!;
      d.claims = [...d.claims, { ...lvi, id: "t-rcb-lvi", evidence: [rcb.evidence.find(l => l.result === "yau-efs-hr-per-rcb-unit-tnbc-adjusted")!, lvi.evidence.find(l => l.result === "lee-dfs-hr-lvi-residual-tnbc-adjusted")!] }];
    });
    expect(doubles(together, ["t-rcb-lvi"]).map(o => o.concepts)).toContainEqual(["rcb"]);
  });

  it("finds uncited null strata under a positive effect claim", () => {
    const rows = g.citeClosure();
    // Reviewed in docs/REASONING-CLOSURE.md. The join also finds sibling populations,
    // other endpoints and duplicate estimates. Never cite them just to lower this bound.
    const ids = rows.map(r => `${r.claim}/${r.cited}/${r.stratum}`).sort();
    const message = "All uncited null strata (claim/supporting result/stratum). Compare with main or run pool-precheck.ts --pmids <a,b,c>.";
    expect(rows.length, [message, ...ids].join("\n")).toBeLessThanOrEqual(169);
    const decisionClaims = new Set(decisionModels.flatMap(m => m.options.flatMap(o =>
      [...o.argumentsFor, ...o.argumentsAgainst].map(a => a.claim),
    )));
    const decisions = rows.filter(r => decisionClaims.has(r.claim));
    expect(decisions.length, decisions.map(r => `${r.claim}/${r.stratum}`).join(", ")).toBeLessThanOrEqual(4);
    expect(g.claims.get("report-keynote-522-efs-hr-itt-2022")!.evidence).toContainEqual(expect.objectContaining({
      result: "keynote-522-efs-hr-rcb3", direction: "disputes", inference: "randomized-subgroup",
      applicability: expect.objectContaining({ "post-randomization": expect.any(String) }),
    }));
    // Drop the L858R null stratum from ADAURA OS in memory so the check stays non-vacuous once the real claim cites it.
    const dropped = mutate(d => {
      d.claims = d.claims.map(c =>
        c.id === "nsclc-osimertinib-os-egfr"
          ? { ...c, evidence: c.evidence.filter(l => l.result !== "adaura-os-hr-l858r-2026") }
          : c,
      );
    });
    expect(dropped.citeClosure().some(r => r.claim === "nsclc-osimertinib-os-egfr" && r.stratum === "adaura-os-hr-l858r-2026")).toBe(true);
    for (const r of rows) {
      const c = g.claims.get(r.claim)!;
      expect(c.evidence.some(l => l.result === r.stratum)).toBe(false);
      expect(r.interval.lower < 1 && r.interval.upper > 1).toBe(true);
    }
  });

  it("keeps the KEYNOTE-426 regional estimate under the whole trial and outside the RNA subgroup claims", () => {
    const regional = g.bindings.get("39815637-os")!.population;
    expect(within(regional, g.bindings.get("kn426-os-hr-itt-2025")!.population)).toBe(true);
    for (const id of ["rcc-1l-pembrolizumab-axitinib-os-trend", "followup-kn426-os-hr-itt-2025"]) {
      expect(g.claims.get(id)!.evidence).toContainEqual(expect.objectContaining({ result: "39815637-os", direction: "disputes" }));
    }
    for (const result of ["p04-gu-kn426-gep-os", "p04-gu-kn426-angio-low-os"]) {
      const claim = g.claims.get(result + "-claim")!;
      expect(g.bindings.get(result)!.population).toEqual(claim.situation);
      expect(within(regional, claim.situation)).toBe(false);
      expect(claim.evidence.some(l => l.result === "39815637-os")).toBe(false);
    }
  });

  it("shows the first-line kidney cancer options without asking for tumour RNA results", () => {
    const tool = DECISION_TOOLS.find(t => t.id === "rcc-treatment-decision")!;
    expect(tool.inputs.map(input => input.id)).toEqual(["point", "histology"]);
    const shown = tool.decide({ point: "advanced-first", histology: "clear-cell" });
    expect(shown).toHaveLength(4);
    expect(shown).toContain("opt-rcc-1l-pembrolizumab-axitinib");
  });

  it("keeps subgroup-only readings descriptive and marker associations prognostic", () => {
    for (const result of ["39668137-os-two", "39673779-qol-global", "39772884-os-visceral", "39775763-s5a-m1",
      "39815637-os", "39820749-pfs-liver", "39838118-pcr-positive", "39854662-os-prior", "39903903-ttr-duration", "39952901-pain-bone-c36"]) {
      expect(g.claims.get(result + "-claim"), result).toMatchObject({
        kind: "rate", evidence: [{ result, inference: "randomized-subgroup" }],
      });
    }
    for (const result of ["39903903-ttr-ctdna-adjusted", "39903903-ttr-is-low-adjusted", "39903903-ttr-is-mid-adjusted"]) {
      expect(g.claims.get(result + "-claim"), result).toMatchObject({
        kind: "prognosis", evidence: [{ result, inference: "prognostic-association" }],
      });
    }
    expect(g.claims.get("39853273-next-line-claim")?.kind).toBe("rate");
    expect(g.results.get("39874903-hcc-pps")?.result).toMatchObject({ timeOrigin: "first-progression", maturity: { final: false } });
  });

  it("pairs decision surrogates with available survival evidence from the same comparison", () => {
    expect(g.surrogateClosure(decisionModels)).toEqual([]);
  });

  it("reports applicability notes that name neither a live gap nor a live doubt", () => {
    const stale = g.staleNotes();
    // 15, all p88-cnp single-arm biopsy associations. It was 96 for a day on 18 December 2026, when pools 442, 447,
    // 463 and 468 landed and newly resolved planning labels answered 69 subgroup notes; those 81 are cleared. A
    // new stale note is removed, or its substance moved to the statement or a defeater. Never raise the count.
    expect(stale.length, JSON.stringify(stale.slice(0, 5))).toBeLessThanOrEqual(15);
    for (const r of stale) {
      const c = g.claims.get(r.claim)!;
      const l = c.evidence.find(x => (x.result ?? x.quote?.label) === r.line)!;
      // The single-arm biopsy associations retain an explicit design warning (reasoner.test.ts).
      expect([c.id, c.kind, l.inference, r.key]).toEqual([
        expect.stringMatching(/^p88-cnp-/), "prognosis", "single-arm", "confounded",
      ]);
      expect(g.lineGaps(c, l).some(x => x.key === r.key)).toBe(false);
    }
  });

  it("asks a decision card for a model input only when the card prints a figure", () => {
    const text = (use: string) => {
      const [tool, card] = use.split("#");
      const c = DECISION_TOOLS.find(t => t.id === tool)?.cards.find(x => x.id === card);
      return c ? [c.title, c.meaning, ...c.quotes.map(q => q.text), ...(c.questions ?? [])].join(" ") : undefined;
    };
    const withText = auditPatterns(g, { cardText: text }).gaps.filter(x => x.slot === "model-inputs");
    for (const gap of withText) expect(statementNumbers(text(gap.subject) ?? "").length, gap.subject).toBeGreaterThan(0);
    expect(withText.length).toBeLessThan(auditPatterns(g).gaps.filter(x => x.slot === "model-inputs").length);
  });
});

describe("dimension scope, liveness and implication", () => {
  const every = () => [
    ...claims.map(c => c.situation),
    ...[...g.bindings.values()].map(b => b.population),
    ...decisionModels.flatMap(m => [m.situation, ...m.options.flatMap(o => optionSituations(o))]),
  ];

  it("declares a cancer scope for every dimension and accepts every situation the graph writes", () => {
    for (const d of DIMENSION_NAMES) expect(DIMENSION_META[d], d).toBeDefined();
    const violations = every().flatMap(s => validateSituationScope(s, cancerParents));
    expect(violations).toEqual([]);
  });

  it("rejects a breast dimension written on a lung situation", () => {
    const v = validateSituationScope({ cancer: "lung-cancer", receptorStatus: ["triple-negative"] } as Situation, cancerParents);
    expect(v.map(x => x.dimension)).toEqual(["receptorStatus"]);
  });

  it("keeps no unreserved dimension that nothing in the graph writes", () => {
    expect(dimensionLiveness(every()).dead.filter(d => !DIMENSION_META[d].reservedReason)).toEqual([]);
  });

  it("reads pancreatic metastatic disease as stage IV, and the reverse, but implies nothing for another cancer", () => {
    const met = normalizeSituation({ cancer: "pancreatic", resectability: ["metastatic"] } as Situation, cancerParents);
    expect(met.clinicalStage).toEqual(["IV"]);
    const iv = normalizeSituation({ cancer: "pancreatic", clinicalStage: ["IV"] } as Situation, cancerParents);
    expect(iv.resectability).toEqual(["metastatic"]);
    expect(normalizeSituation({ cancer: "lung-cancer", clinicalStage: ["IV"] } as Situation, cancerParents).resectability).toBeUndefined();
  });

  it("drops a restriction to every value of an exhaustive band, so it matches an open situation", () => {
    const all = normalizeSituation({ cancer: "gallbladder", polypSizeBand: [...NUMERIC_DIMENSIONS.polypSizeBand.bands] } as Situation, cancerParents);
    expect(all.polypSizeBand).toBeUndefined();
  });

  it("does not ask for a dimension a branch only implies", () => {
    const panc = decisionModels.find(m => m.id === "pancreatic-first-decision")!;
    for (const e of evaluateDecision(g, panc, panc.situation)) expect(e.missingDimensions, e.id).not.toContain("clinicalStage");
  });
});

describe("numeric bands, composites and prior lines", () => {
  it("partitions every numeric dimension at its documented cuts", () => {
    for (const [name, def] of Object.entries(NUMERIC_DIMENSIONS)) {
      const bands = numericBands(name);
      expect(bands.map(b => b.value)).toEqual([...def.bands]);
      def.cuts.forEach((c, i) => {
        expect(classifyNumeric(name, c - 0.01), `${name} below ${c}`).toBe(def.bands[i]);
        expect(classifyNumeric(name, c + 0.01), `${name} above ${c}`).toBe(def.bands[i + 1]);
        expect(classifyNumeric(name, c), `${name} at ${c}`).toBe(bands[i].maxInclusive ? def.bands[i] : def.bands[i + 1]);
      });
    }
    expect(classifyNumeric("psa", 20)).toBe("10-to-20");
    expect(classifyNumeric("psa", 40)).toBe("above-20-to-40");
    expect(classifyNumeric("polypSizeBand", 6)).toBe("6to9");
    expect(classifyNumeric("polypSizeBand", -1)).toBeUndefined();
  });

  it("assigns NICE CPG from atoms, and leaves it open when a missing atom would decide", () => {
    expect(classifyComposite("prostateCpg", { gleasonGradeGroup: 1, psa: 5, tStage: "T1" })).toBe("1");
    expect(classifyComposite("prostateCpg", { gleasonGradeGroup: 2, psa: 15, tStage: "T2" })).toBe("3");
    expect(classifyComposite("prostateCpg", { gleasonGradeGroup: 3, psa: 25, tStage: "T2" })).toBe("4");
    expect(classifyComposite("prostateCpg", { gleasonGradeGroup: 4, psa: 25, tStage: "T2" })).toBe("5");
    expect(classifyComposite("prostateCpg", { gleasonGradeGroup: 1, tStage: "T1" })).toBeUndefined();
  });

  it("evaluates any-of, all-of and at-least in three values", () => {
    const above40 = { criterion: { quantity: "psa", min: 40, minInclusive: false } };
    const req = { anyOf: [{ criterion: { quantity: "tStage", values: ["T3", "T4"] } }, above40] };
    expect(evaluateCompositeRequirement(req, { tStage: "T3" }).eligibility).toBe("applies");
    expect(evaluateCompositeRequirement(req, { tStage: "T2", psa: 25 }).eligibility).toBe("ineligible");
    expect(evaluateCompositeRequirement(req, { tStage: "T2", psa: 45 }).eligibility).toBe("applies");
    expect(evaluateCompositeRequirement(req, { tStage: "T2" })).toEqual({ eligibility: "undetermined", missing: ["psa"] });
    expect(evaluateCompositeRequirement({ atLeast: 2, of: [above40, { criterion: { quantity: "gleasonGradeGroup", values: [4] } }] }, { psa: 50, gleasonGradeGroup: 3 }).eligibility).toBe("ineligible");
  });

  it("requires a prior line to name a drug or a class, and places a drug in its classes", () => {
    expect(PriorLineSchema.safeParse({ outcome: "progressed" }).success).toBe(false);
    expect(PriorLineSchema.safeParse({ drug: "palbociclib", outcome: "progressed" }).success).toBe(true);
    expect(lineInClass({ drug: "palbociclib", outcome: "progressed" }, "cdk46-inhibitor")).toBe(true);
    expect(lineInClass({ drug: "carboplatin", outcome: "progressed" }, "cdk46-inhibitor")).toBe(false);
    expect(drugClassesOf("trastuzumab-deruxtecan")).toEqual(["her2-adc", "top1i-adc"]);
    expect(drugClassesOf("palbociclib")).toEqual(["cdk46-inhibitor"]);
  });

  it("gives antibody-drug conjugates the payload class that predicts shared resistance", () => {
    expect(payloadClassOf("sacituzumab-govitecan")).toBe(payloadClassOf("trastuzumab-deruxtecan"));
    expect(payloadClassOf("trastuzumab-emtansine")).not.toBe(payloadClassOf("trastuzumab-deruxtecan"));
    expect(payloadClassOf("capecitabine")).toBeUndefined();
  });
});

describe("cuts, provenance, grading and crossover", () => {
  it("reports a source interval whose cut is not the bound band's", () => {
    const b = (max: number, maxInclusive: boolean): ResultBinding => ({ ...[...g.bindings.values()][0], population: { cancer: "gallbladder", polypSizeBand: ["le5"] } as Situation, sourceInterval: { dimension: "polypSizeBand", max, maxInclusive, unit: "mm" } });
    expect(cutMisalignment(b(6, false))).toBeUndefined();
    expect(cutMisalignment(b(7, false))?.dimension).toBe("polypSizeBand");
    expect(cutMisalignment(b(6, true))?.dimension).toBe("polypSizeBand");
  });

  it("grades no claim high when every randomized line under it is a subgroup", () => {
    for (const c of claims) {
      const randomized = c.evidence.filter(l => l.direction === "supports" && l.inference.startsWith("randomized"));
      if (!randomized.length || !randomized.every(l => g.isSubgroupLine(l))) continue;
      expect(g.gradeClaim(c.id).tier, c.id).not.toBe("high");
    }
  });

  it("finds the PALLAS subsequent CDK4/6 imbalance and that its OS claim states it", () => {
    const rows = auditCrossover(g);
    const pallas = rows.find(r => r.result === "pallas-subsequent-cdk46-after-recurrence-2026");
    expect(pallas?.imbalancePp).toBeGreaterThanOrEqual(15);
    expect(pallas?.claims).toContain("hrpos-palbociclib-os-pallas");
    expect(pallas?.stated).toContain("hrpos-palbociclib-os-pallas");
  });

  it("reports every supersedes edge that changes landmark, and still answers an input it warns on", () => {
    expect(g.auditSupersession().landmarkMismatches.some(x => x.earlier === "opra-dfs-3y" && x.later === "opra-dfs-5y")).toBe(true);
    for (const i of g.inputs) expect(Array.isArray(g.inputStanding(i).warnings), i.id).toBe(true);
  });
});

describe("composed estimates say only what the engine supports", () => {
  const composed = g.inputs.filter(i => i.composition);
  const estimates = composed.map(i => ({ input: i, est: g.composeEstimate(i) }));
  const one = (n: number) => n.toFixed(1);

  it("composes every stored composition, and leaves no ratio without a hazard-shape assumption", () => {
    expect(estimates.filter(x => !x.est.valid).map(x => [x.input.id, x.est.errors.map(e => e.code)])).toEqual([]);
    // One ratio used as an exponent assumes its hazards kept one proportion across follow-up. Where the publication
    // does not say so, a typed `hazard-shape` assumption has to. Five ratios lacked one on 17 December 2026; never raise.
    const unstated = estimates.flatMap(x => x.est.evaluation.caps.filter(c => c.code === "hazard-shape-unstated").map(c => `${x.input.id}: ${c.component}`));
    expect(unstated).toEqual([]);
  });

  it("prints no confidence interval, and no percentage, that composeEstimate did not produce", () => {
    // The engine gives a composed rate as a central figure and named scenarios. It produces no confidence interval for
    // the composed rate itself: a ratio's own interval moves one operand and leaves the baseline's sampling error out.
    // Two derivations called that span a "95% CI" on 17 December 2026; never raise.
    const claimsInterval = composed.filter(i => /\d(?:\.\d+)?%\s+(?:CI|confidence interval)\b/i.test(i.derivation ?? "")).map(i => i.id);
    expect(claimsInterval).toEqual([]);
    const strays = estimates.flatMap(({ input, est }) => {
      const produced = new Set<string>();
      const add = (n: number | undefined) => { if (typeof n === "number") produced.add(one(n)); };
      add(est.baseline);
      add(est.central);
      if (est.evaluation.status === "estimated" || est.evaluation.status === "scenarios-only") {
        for (const s of est.evaluation.scenarios) {
          add((s as { value?: number }).value);
          for (const n of (s as { range?: [number, number] }).range ?? []) add(n);
        }
      }
      return [...(input.derivation ?? "").matchAll(/(\d+\.\d)%/g)].map(m => m[1]!).filter(n => !produced.has(n)).map(n => `${input.id}: ${n}%`);
    });
    expect(strays).toEqual([]);
  });

  it("pins the cross-trial inputs that have neither a checked composition nor a checked refusal", () => {
    // docs/proposals/10x-composition-algebra.md, section 2.1: the eight judgment and six unsourced inputs that compare
    // or carry figures across trials. Each leaves this count when it gains a composition the engine checks or, from
    // Phase 2, a typed refusal. Fourteen on 17 December 2026; never raise, and never drop an id to lower it.
    const CROSS_TRIAL = [
      "mel-relatlimab-vs-ipi-nivo", "rcc-input-checkpoint-tki-versus-checkpoint-pair", "mel-adjuvant-dt-vs-pd1", "hrpos-input-head-to-head-abemaciclib-vs-ribociclib",
      "mel-dreamseq-os-hr", "mel-s1801-efs-hr",
      "mel-neoadjuvant-ipi-nivo-vs-pembro", "mel-sequence-after-adjuvant-pd1", "mhrpos-input-dual", "mhrpos-input-adc-order", "mher2-active-comparison",
      "mher2-next-line-effect", "dlbcl-input-car-t-versus-bispecific",
      "plan-adjuvant-phase-after-neoadjuvant-io",
    ];
    const byId = new Map(g.inputs.map(i => [i.id, i]));
    expect(CROSS_TRIAL.filter(id => !byId.has(id))).toEqual([]);
    const open = CROSS_TRIAL.filter(id => { const i = byId.get(id)!; return i.basis !== "claim" && !i.composition; });
    expect(open.length, `open: ${open.join(", ")}`).toBeLessThanOrEqual(14);
    expect(CROSS_TRIAL.filter(id => byId.get(id)!.basis === "judgment")).toHaveLength(8);
  });
});

describe("statement completeness, sample-size and design ratchets", () => {
  const trialNames = new Set<string>();
  for (const t of corpus.kind("trial")) {
    const short = t.name.split(/\s*[:(\[]/)[0].trim();
    if (short.length >= 3) trialNames.add(short);
    if ("aliases" in t && Array.isArray(t.aliases)) {
      for (const a of t.aliases) if (typeof a === "string" && a.length >= 3) trialNames.add(a.trim());
    }
  }
  const trialNamesArr = [...trialNames];
  const paperByPmid = new Map<string, Paper>();
  for (const p of corpus.kind("paper")) {
    const pmid = p.pmid ?? p.pubmedIndex?.pmid;
    if (pmid) paperByPmid.set(pmid, p);
  }

  const STUDY_ACRONYM_RE = /\b(?:[A-Z]{2,}[A-Za-z]*[-– ]?\d+[A-Za-z0-9-]*|[A-Z][a-z]+[A-Z][A-Za-z0-9-]*|[A-Z]{4,}(?:-[A-Z0-9]+)?|EORTC|RTOG|SWOG|ECOG|CALGB|NSABP|ACOSOG|NRG|GOG|ENGOT|JCOG|COG|IFM|BFM|EBCTCG|ACCENT|SEER|NCDB|NICE|ESMO|ASCO|NCCN|FDA|EMA|WHO|IARC|USPSTF|Cochrane|CIBMTR|EBMT)\b/g;
  const NON_STUDY_TOKEN = /^(?:NSCLC|SCLC|TNBC|HRD|MMR|MSI|MSS|TMB|CPS|TPS|PFS|OS|DFS|EFS|RFS|DMFS|IDFS|ORR|CR|PR|SD|PD|DOR|HR|CI|OR|RR|AE|SAE|TRAE|QOL|HRQL|OHQL|ECOG|RECIST|CTCAE|TNM|AJCC|FIGO|IHC|FISH|NGS|PCR|PCRS|CTDNA|MRD|EGFR|ALK|ROS1|RET|MET|KRAS|BRAF|NTRK|HER2|ERBB2|BRCA1|BRCA2|PALB2|PIK3CA|TP53|CDK4|CDK6|FGFR2|FGFR3|IDH1|IDH2|CLDN18|TROP2|PD-L1|PD-1|CTLA-4|BCMA|CD19|CD20|CD30|CD38|FLT3|NPM1|BCR-ABL1|T315I|L858R|C797S|G12C|V600E|MGMT|HPV|EBV|HIV|HBV|HCV|CNS|CSF|PET|MRI|CT|RT|CRT|SBRT|IMRT|WBRT|SRS|ADT|ARPI|TKI|ADC|ICI|CAR-T|HSCT|ASCT|RVD|VRD|FOLFOX|FOLFIRI|FOLFIRINOX|NALIRIFOX|CAPOX|XELOX|ABVD|R-CHOP|CHOP|BEACOPP|AC-T|TC|FEC|CMF|T-DM1|T-DXd|5-FU|S-1|IIIA|IIIB|IIIC|IVA|IVB|22C3|SP263|SP142|QLQ-C30|EQ-5D|BPI-SF|IPSS|FACT-P|RANO|RAPNO|UICC|N0M0|N1M0|M1A|M1B|M1C|IVM1C|CLL|AML|ALL|CML|MDS|MPN|DLBCL|FL|MCL|MZL|HL|MM|RCC|HCC|BTC|GIST|GTN|PCNSL|HNSCC|NPC|CSCC|BCC|SCC|ACC|STS|NSGCT|PMBCL|ATLL|ALCL|PTCL|ENKTL|SLL|WM|MALT|CUP|NEC|NET|GEP|GEJ|EGJ|CRC|MBC|EBC|CRPC|HSPC|MHSPC|MCRPC|NMCRPC|NMIBC|MIBC|UTUC|OC|EOC|HGSOC|OCCC|EC|CC|VC|UM|CM|GBM|LGG|HGG|DIPG|DMG|ATRT|PNET|NB|RMS|ES|OSCC|OPSCC|LSCC|SGC|TC|ATC|MTC|DTC|PTC|FTC|ER|AR|PRL|PSA|ALP|ALT|AST|LDH|ULN|LLN|ITT|MITT|PP|FAS|SAS|BICR|INV|IRF|IRC|DMC|IDMC|DSMB|PFS2|TTDM|TTR|TTNT|TTF|DOC|CBR|DCR|MPR|RCB|ALND|SLNB|BCS|NSM|SSM|IMN|PMRT|APBI|WBI|PBI|IORT|LCT|ORD|TVEC|T-VEC|PARP|VEGF|MTOR|PI3K|AKT|MEK|ERK|RAF|BTK|BCL2|XPO1|EZH2|MENIN|SHP2|G12D|G12V|EXON|GRADE|STAGE|PHASE)$/i;

  function hasStudyOrTrialToken(c: Claim): boolean {
    const s = c.statement;
    const sl = s.toLowerCase();
    for (const l of c.evidence) {
      if (!l.result) continue;
      const cited = g.results.get(l.result);
      const res = cited?.result;
      if (res && "cohort" in res && res.cohort) {
        const cohort = g.cohorts.get(res.cohort);
        if (cohort?.trial) {
          const short = corpus.get(cohort.trial)?.name.split(/\s*[:(\[]/)[0].trim();
          if (short && short.length >= 3 && sl.includes(short.toLowerCase())) return true;
        }
      }
      if (cited?.pmid) {
        const paper = paperByPmid.get(cited.pmid);
        for (const tid of paper?.trials ?? []) {
          const short = corpus.get(tid)?.name.split(/\s*[:(\[]/)[0].trim();
          if (short && short.length >= 3 && sl.includes(short.toLowerCase())) return true;
        }
        const first = paper?.authors?.split(/[,;]/)[0]?.trim().split(/\s+/)[0];
        if (first && first.length >= 3 && new RegExp(`\\b${first.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(s)) return true;
      }
    }
    for (const name of trialNamesArr) {
      if (name.length >= 4 && sl.includes(name.toLowerCase())) return true;
    }
    if (/\b[A-Z][a-z]{2,}\s+(?:and colleagues|et al\.)/.test(s)) return true;
    for (const m of s.match(STUDY_ACRONYM_RE) ?? []) {
      if (!NON_STUDY_TOKEN.test(m)) return true;
    }
    return false;
  }

  it("ratchets decision-cited numeric claim statements against omitting figures or trial/study names", () => {
    // Upper-bound ratchets pinned at the irreducible floor (2 stated-comparison claims whose trials and
    // source abstracts print no numeric estimate: acc-firmact-sae, gist-imadgist-os; 0 study-nameless).
    const decisionClaimIds = new Set<string>();
    for (const m of decisionModels) {
      for (const o of m.options) {
        for (const a of [...o.argumentsFor, ...o.argumentsAgainst]) decisionClaimIds.add(a.claim);
      }
    }
    const decisionNumeric = [...decisionClaimIds]
      .map(id => g.claims.get(id)!)
      .filter(c => c && c.kind !== "absence" && c.kind !== "practice" && c.evidence.some(l => l.result));
    const zeroDigits = decisionNumeric.filter(c => !/\d/.test(c.statement));
    const missingStudy = decisionNumeric.filter(c => !hasStudyOrTrialToken(c));
    expect(zeroDigits.length, `zero-digit decision-cited claims grew: ${zeroDigits.slice(0, 5).map(c => c.id).join(", ")}`).toBeLessThanOrEqual(2);
    expect(missingStudy.length, `study-nameless decision-cited claims grew: ${missingStudy.slice(0, 5).map(c => c.id).join(", ")}`).toBeLessThanOrEqual(0);
  });

  // Screen for the named event in either verbatim span. An assignment quote can name
  // randomization while the endpoint definition is elsewhere in the pinned abstract.
  // The adjective "randomized" in a trial description alone is insufficient.
  const clockWords = {
    randomization: /\b(?:randomi[sz]ation|random(?:ly)? (?:assign(?:ed|ment)|allocat(?:ed|ion)))\b/i,
    registration: /\b(?:registration|registered|enroll?ment|enrolled)\b/i,
    surgery: /\b(?:surgery|operation|resection|postoperative)\b/i,
    "start-of-neoadjuvant-therapy": /\bneo-?adjuvant\b/i,
    "end-of-neoadjuvant-therapy": /\bneo-?adjuvant\b/i,
    "start-of-adjuvant-therapy": /\badjuvant\b/i,
    diagnosis: /\b(?:diagnosis|diagnosed)\b/i,
    "sample-collection": /\b(?:collection|sampling|blood draw|biopsy)\b/i,
    "start-of-treatment": /\b(?:initiation|start(?:ed)?|first (?:dose|cycle|infusion|administration))\b/i,
    "post-treatment": /\b(?:post[- ]?treatment|end of treatment|completion|last dose)\b/i,
    "first-response": /\b(?:first|initial|documented|confirmed) (?:\w+ ){0,3}response\b/i,
    "first-progression": /\bfirst (?:occurrence of )?(?:disease )?progression\b/i,
    "index-ultrasound": /\bultrasound\b/i,
    "treatment-consent": /treatment consent/i,
    "pet-after-two-cycles": /\bPET(?:[- ]?2|(?: scan)? after (?:two|2) cycles)\b/i,
    birth: /\bbirth\b/i,
    sequencing: /\bsequencing\b/i,
  };

  it("distinguishes clock events from a trial design or a follow-up duration", () => {
    expect(clockWords.randomization.test("Time from randomisation to progression")).toBe(true);
    expect(clockWords.randomization.test("A randomized trial with 12 months of follow-up")).toBe(false);
    expect(clockWords["start-of-treatment"].test("PFS from rucaparib initiation")).toBe(true);
    expect(clockWords["first-progression"].test("Survival from the first occurrence of disease progression")).toBe(true);
    expect(clockWords["first-progression"].test("Progression-free survival")).toBe(false);
    expect(clockWords.diagnosis.test("Median survival was 15 months from surgery")).toBe(false);
    expect(clockWords["pet-after-two-cycles"].test("Landmark Cox models starting at PET-2")).toBe(true);
    expect(clockWords["pet-after-two-cycles"].test("Baseline PET scan before two cycles")).toBe(false);
  });

  it("ratchets structured sample size (n), event counts and timeOrigin completeness on time-to-event results", () => {
    // Full-text pools also quote abstracts. Only a pinned abstract assignment can move a PMID
    // out of the original population, regardless of batch name or caveat wording. Any full-text
    // result (even a non-TTE one) puts the whole paper back after an upgrade.
    const abstractOnly = new Set<string>();
    for (const event of readLedger()) {
      if (event.event !== "assign") continue;
      for (const pmid of event.pmids) {
        if (event.sources?.[pmid]?.section === "abstract") abstractOnly.add(pmid);
      }
    }
    for (const { pmid, result } of g.results.values()) {
      if (result.source.section === "full-text") abstractOnly.delete(pmid);
    }

    const full = { total: 0, withN: 0, withClock: 0 };
    const primary = { total: 0, withClock: 0 };
    const secondary = { total: 0, withClock: 0, roles: new Set<Paper["studyRole"]>() };
    const abstract = { withN: 0, withClock: 0 };
    const unquotedClocks: string[] = [];
    let withBoth = 0;
    let withEvents = 0;
    for (const [id, { pmid, result: r }] of g.results) {
      const isAbstract = abstractOnly.has(pmid);
      const origin = "timeOrigin" in r ? r.timeOrigin : undefined;
      const hasClock = typeof origin === "string" && origin !== "not-stated";
      if (isAbstract && hasClock) {
        const words = clockWords[origin];
        const context = "context" in r ? r.context?.text : undefined;
        if (!words.test(r.source.text) && !words.test(context ?? "")) {
          unquotedClocks.push(`${pmid} ${id}: ${origin}`);
        }
      }
      const isTte = r.kind === "median-time-to-event" || r.kind === "landmark-rate" || r.kind === "restricted-mean-time"
        || (r.kind === "relative-effect" && r.measure === "hazard-ratio");
      if (!isTte) continue;
      const group = isAbstract ? abstract : full;
      if (!isAbstract) {
        full.total++;
        // Only an explicit publication role earns the count floor. Updates, pooled
        // reports and missing roles keep the primary ratio, even for post hoc endpoints.
        const role = paperByPmid.get(pmid)?.studyRole;
        const clocks = role === "secondary-analysis" || role === "biomarker-substudy" ? secondary : primary;
        if (clocks === secondary) secondary.roles.add(role);
        clocks.total++;
        if (hasClock) clocks.withClock++;
      }
      const hasN = ("nAnalysed" in r && typeof r.nAnalysed === "number")
        || ("groups" in r && Array.isArray(r.groups) && r.groups.some(gr => ("n" in gr && typeof gr.n === "number") || ("denominator" in gr && typeof gr.denominator === "number")));
      const hasEvents = "nEvents" in r && typeof r.nEvents === "number";
      if (hasN) group.withN++;
      if (hasClock) group.withClock++;
      if (hasN && hasClock) withBoth++;
      if (hasEvents) withEvents++;
    }
    // Keep the post-Next-#4 absolute floors across all results.
    expect(full.withN + abstract.withN).toBeGreaterThanOrEqual(1665);
    expect(full.withClock + abstract.withClock).toBeGreaterThanOrEqual(8015);
    expect(withBoth).toBeGreaterThanOrEqual(1128);
    expect(withEvents).toBeGreaterThanOrEqual(361);

    expect(full.withN / full.total, `full-text n: ${full.withN}/${full.total}`).toBeGreaterThanOrEqual(1665 / 10730);

    // Owner decision, 18 Dec 2026: “Split the measure”. Secondary, biomarker and
    // quality-of-life reports often omit the time origin. Adding them diluted the
    // ratio pinned on primary reports (8015/10730). Ratchet their clock count only.
    const coverage = `full-text timeOrigin by studyRole: primary/default ${primary.withClock}/${primary.total}, secondary ${secondary.withClock}/${secondary.total}`;
    // Guard both the roles admitted to the count floor and the size of the ratio denominator.
    // Re-measured on the integrated stack (including pools 519–521 already on main) under the owner's 18 Dec 2026 decision.
    expect(secondary.roles, coverage).toEqual(new Set(["secondary-analysis", "biomarker-substudy"]));
    expect(primary.total, coverage).toBeGreaterThanOrEqual(11933);
    // Owner decision 18 Dec 2026 (evening PT): keep primary/default reports at the existing 74.70% floor (8015 / 10730) rather than re-pinning upward on later integrations.
    expect(primary.withClock / primary.total, coverage).toBeGreaterThanOrEqual(8015 / 10730);
    // Owner decision 18 Dec 2026: audit W90g removed 8 unsupported clocks (40590325); the floor had been pinned on them.
    expect(secondary.withClock, coverage).toBeGreaterThanOrEqual(1075);

    // Abstract-only completeness is bounded by what each abstract prints. Ratchet counts
    // only (7f9681276, 207 TTE rows), raising them as pools land. abstract-source.ts
    // --check-batch verifies quotes against the pinned text. The post-wave audit checks
    // individual rows for a stated n or clock that extraction missed.
    expect(abstract.withN, "abstract-only n").toBeGreaterThanOrEqual(139);
    expect(abstract.withClock, "abstract-only timeOrigin").toBeGreaterThanOrEqual(13);
    expect(unquotedClocks, "abstract-only timeOrigin missing from source and context").toEqual([]);
  });

  it("forbids open uncontrolled or no-control defeaters on randomized-comparison or randomized-subgroup claims", () => {
    const NO_CONTROL_RE = /\bno\s+(?:separate\s+)?control\s+group\b|\buncontrolled\b/i;
    const bad = claims.filter(c =>
      c.evidence.some(l => l.inference === "randomized-comparison" || l.inference === "randomized-subgroup")
      && g.defeatersOn(c.id).some(d => d.status === "open" && (/(?:^|-)no-(?:control|comparator)$/.test(d.id) || NO_CONTROL_RE.test(d.statement))),
    ).map(c => c.id);
    expect(bad).toEqual([]);
    // Regression check for BOOSTER (randomized phase II trial): procedure-arm ablation safety rate must not carry an open no-control defeater.
    expect(g.defeatersOn("p16-tg-boost-effusion-claim").filter(d => d.status === "open" && /(?:^|-)no-control$/.test(d.id))).toEqual([]);
  });
});


describe("subsequent-therapy shares speak for the people they were counted in", () => {
  const shares = (result: string) => g.crossoverFor(result).map(x => x.result);

  it("does not give a whole trial a share counted only in one country", () => {
    expect(shares("hcc-reflect-os")).not.toContain("31720835-subsequent-0");
  });

  it("keeps the doubt a whole-trial share raises, on the trial and on its parts", () => {
    expect(shares("paola-os-itt")).toContain("37211045-subseq-parp");
    expect(shares("paola-os-hrd")).toContain("37211045-subseq-parp");
    expect(shares("mcrc-kn-os")).toEqual(expect.arrayContaining(["35427471-subseq-any", "35427471-subseq-pd1"]));
  });

  it("does not read a response rate on a later treatment as the share given it", () => {
    expect(g.subsequentTherapyImbalances().map(x => x.result)).not.toContain("38299578-subseq-dara-orr");
  });
});
