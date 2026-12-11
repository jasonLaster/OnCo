import { describe, expect, it } from "vitest";
import { graph } from "@/lib/graph";
import { DECISION_TOOLS } from "@/lib/decision-tools";
import { argumentData, argumentGraph, decisionModels } from "@/data/reasoning";
import { allowedNumbers, cohortParents, statementNumbers, type Claim } from "./argument";
import { evaluateDecision, optionSituations } from "./decision";
import { auditPatterns, withLineDefaults } from "./patterns";
import { situationGaps } from "./situation";

/**
 * The rules an argument graph is held to. Each is a property a reader cannot check by eye across a few hundred
 * claims, and each failure is a way a confident page can be wrong: a claim with nothing under it, a number with no
 * source, a trial population silently treated as the reader's, a superseded data cut still carrying a conclusion.
 */
const g = argumentGraph();
const claims = [...g.claims.values()];
const corpus = graph();
const DOUBT_NOTE_KEYS = new Set(["imprecise", "subgroup", "post-randomization", "analysis", "immature", "confounded", "superseded"]);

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
      for (const d of [...c.intervention, ...c.comparator]) if (corpus.get(d)?.kind !== "drug") bad.push(`${c.id} drug ${d}`);
    }
    for (const b of argumentData.bindings) {
      if (!corpus.get(b.population.cancer)) bad.push(`${b.result} cancer ${b.population.cancer}`);
      for (const d of [...b.intervention, ...b.comparator]) if (corpus.get(d)?.kind !== "drug") bad.push(`${b.result} drug ${d}`);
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

describe("argument graph: structure", () => {
  it("has no cycle among premises", () => {
    const cyclic = claims.filter(c => g.premisesOf(c.id).includes(c.id)).map(c => c.id);
    expect(cyclic).toEqual([]);
  });

  it("rests every claim on evidence, a premise, a stated assumption, or the search that looked", () => {
    const bare = claims.filter(c => !c.evidence.length && !c.premises.length && !c.assumption && !c.searches.length).map(c => c.id);
    expect(bare).toEqual([]);
  });

  it("does not let a claim rest only on superseded data cuts", () => {
    const stale = claims.filter(c => {
      const results = c.evidence.filter(l => l.result && l.direction === "supports").map(l => l.result!);
      return results.length > 0 && results.every(r => g.supersededBy(r));
    }).map(c => c.id);
    expect(stale).toEqual([]);
  });
});

describe("argument graph: numbers and applicability", () => {
  it("takes every number in a claim from a result it cites, a quote, a search or a premise", () => {
    const unsourced = claims.flatMap(c => {
      const ok = allowedNumbers(g, c);
      return statementNumbers(c.statement).filter(n => ![String(n), n.toFixed(1), n.toFixed(2)].some(f => ok.has(f))).map(n => `${c.id}: ${n}`);
    });
    expect(unsourced).toEqual([]);
  });

  it("states every way a cited result's people, treatments, endpoint or clock differ from the claim's", () => {
    const silent = claims.flatMap(c => c.evidence.flatMap(l => g.lineGaps(c, l)
      .filter(gap => l.applicability[gap.key] === undefined)
      .map(gap => `${c.id} <- ${l.result}: ${gap.key} ${gap.detail}`)));
    expect(silent).toEqual([]);
  });

  it("keeps no applicability note for a gap that is not there", () => {
    const stale = claims.flatMap(c => c.evidence.flatMap(l => {
      const live = new Set(g.lineGaps(c, l).map(x => x.key));
      return Object.keys(l.applicability).filter(k => !live.has(k) && !DOUBT_NOTE_KEYS.has(k)).map(k => `${c.id} <- ${l.result ?? l.quote?.label}: ${k}`);
    }));
    expect(stale).toEqual([]);
  });

  it("answers the doubts a randomized line carries, or says it is accepting them", () => {
    const open = claims.flatMap((c: Claim) => g.doubts(c)
      .filter(d => d.status === "open" && c.evidence.find(l => l.result === d.on.result)?.inference.startsWith("randomized"))
      .map(d => d.key));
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

  it("does not fire an imprecise doubt on a disputing null randomized line", () => {
    const doubts = g.doubts(g.claims.get("hrpos-cdk46-class-idfs")!);
    expect(doubts.some(d => d.key.endsWith("/imprecise") && (d.on.result === "pallas-idfs-hr-5y-2026" || d.on.result === "penelope-b-idfs-hr-final-2025"))).toBe(false);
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
    expect(g.inputs.filter(i => tools.has(i.use.split("#")[0]) && !cards.has(i.use)).map(i => i.id)).toEqual([]);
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
        for (const d of [...o.intervention, ...o.requiresPrior]) if (corpus.get(d)?.kind !== "drug") bad.push(`${m.id}/${o.id} drug ${d}`);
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
