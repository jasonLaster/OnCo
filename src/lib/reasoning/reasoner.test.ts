import { describe, expect, it } from "vitest";
import { argumentData, argumentGraph, decisionModels } from "@/data/reasoning";
import { graph } from "@/lib/graph";
import { ArgumentGraph, type Claim } from "./argument";
import type { DecisionModel } from "./decision";
import { compareOptions, dominates } from "./reasoner";
import type { Situation } from "./situation";
import { tumorBoard } from "./tumor-board";
import { trialsOfResult } from "./trial-outcomes";

/**
 * Dominance between head-to-head options (Wave 22D). ASPEN compared zanubrutinib with ibrutinib in MYD88 L265P
 * Waldenström macroglobulinaemia: its only comparative effect claim (deep response) is argued against both options,
 * and its safety claims cut both ways (less atrial fibrillation with zanubrutinib, less neutropenia with ibrutinib).
 * Ibrutinib's one argument for, the neutropenia safety claim, must not let it outrank zanubrutinib.
 */
const g = argumentGraph();
const model = (id: string): DecisionModel => {
  const m = decisionModels.find(x => x.id === id);
  if (!m) throw new Error(`no model ${id}`);
  return m;
};
const WM = model("waldenstrom-treatment-decision");
const ZANU = "wm-zanubrutinib", IBR = "wm-ibrutinib";
const patients: [string, Situation][] = [
  ["first-line", { cancer: "waldenstrom", wmSetting: ["symptomatic-first-line"], wmMyd88: ["l265p"] } as Situation],
  ["relapsed before a covalent BTK inhibitor", { cancer: "waldenstrom", wmSetting: ["relapsed-before-covalent-btk"], wmMyd88: ["l265p"] } as Situation],
];
const SLOW_MS = Number(process.env.SLOW_TEST_MS ?? 120_000);

describe("single-arm certainty", () => {
  const response = g.claims.get("rectal-dmmr-response")!;
  const comparison = g.claims.get("her2-tdm1-idfs-residual")!;
  const gradeWithoutObjections = (claim: Claim) => new ArgumentGraph({
    ...argumentData, claims: [claim, comparison], defeaters: [],
  }, g.results).gradeClaim(claim.id);

  it("caps even a complete response in every completer, with or without a stated objection", () => {
    const grade = gradeWithoutObjections(response);
    expect(grade).toMatchObject({ tier: "low", basis: "prognostic-cohort" });
    // The reported cohort includes stage I as well as II–III. That gap already costs one step.
    expect(grade.ledger.filter(e => e.steps > 0)).toMatchObject([
      { domain: "indirectness", steps: 1, keys: ["rectal-dmmr-response/cercek-ccr-2025/gap-clinicalStage"] },
      { domain: "design", steps: 1, keys: ["rectal-dmmr-response/cercek-ccr-2025/single-arm"] },
    ]);
    expect(g.gradeClaim(response.id).tier).toBe("low");
    expect(g.gradeClaim("mher2-db12-ild").tier).toBe("very-low");
  });

  it("cannot turn one group into a randomized effect by changing its inference or borrowing a premise", () => {
    const evidence = response.evidence.map(l => ({ ...l, inference: "randomized-comparison" as const }));
    expect(gradeWithoutObjections({ ...response, evidence, kind: "effect" })).toMatchObject({ start: "low", tier: "very-low", basis: "observational" });
    expect(gradeWithoutObjections({ ...response, kind: "translation", premises: [comparison.id] }).tier).toBe("low");
  });

  it("grades a real comparison independently of a single-arm line", () => {
    const mixed = g.gradeClaim("olaparib-with-radiotherapy-skin");
    expect(mixed).toMatchObject({ basis: "randomized", tier: "moderate", primaryLines: ["s1706-grade-3-radiation-dermatitis"] });
  });

  it("keeps within-arm response associations prognostic and subject to the design ceiling", () => {
    const c = g.claims.get("p88-cnp-reactome")!;
    expect(c.kind).toBe("prognosis");
    expect(c.evidence[0].inference).toBe("single-arm");
    expect(c.evidence[0].applicability.confounded).toBeTruthy();
    expect(["low", "very-low"]).toContain(g.gradeClaim(c.id).tier);
  });

  it("finds no above-low claim supported only by single-arm results or trials across the corpus", () => {
    const corpus = graph();
    const papers = new Map(corpus.kind("paper").map(p => [p.pmid, p.studyDesign]));
    const overgraded: string[] = [];
    for (const c of g.claims.values()) {
      const support = c.evidence.filter(l => l.direction === "supports" && l.result);
      if (!support.length || !support.every(l => {
        const { result, pmid } = g.results.get(l.result!)!;
        if (l.inference === "single-arm" || ("groupBasis" in result && result.groupBasis === "single-group")) return true;
        const paper = papers.get(pmid);
        if (paper?.allocation?.designType === "single-arm" || paper?.arms?.some(a => a.role === "single-arm")) return true;
        return trialsOfResult(g, l.result!).some(id => {
          const t = corpus.get(id);
          return t?.kind === "trial" && (t.allocation?.designType === "single-arm" || t.arms?.some(a => a.role === "single-arm"));
        });
      })) continue;
      if (["high", "moderate"].includes(g.gradeClaim(c.id).tier)) overgraded.push(c.id);
    }
    expect(overgraded).toEqual([]);
  });
});

describe("ASPEN: ibrutinib never dominates zanubrutinib in MYD88 L265P Waldenström", () => {
  it.each(patients)("%s: the pair is head to head on response, with conflicting safety trade-offs, and neither dominates", (_, patient) => {
    const cmp = compareOptions(g, WM, patient);
    const pair = cmp.pairs.find(p => [p.a, p.b].includes(ZANU) && [p.a, p.b].includes(IBR))!;
    expect(pair).toMatchObject({ relation: "head-to-head", claims: ["wm-aspen-primary"] });
    expect(pair.favours).toBeUndefined();
    expect(pair.safetyFavours).toEqual([IBR, ZANU]);
    const zanu = cmp.options.find(o => o.id === ZANU)!, ibr = cmp.options.find(o => o.id === IBR)!;
    expect(zanu.applies && ibr.applies).toBe(true);
    expect(zanu.dominatedBy).not.toContain(IBR);
    expect(ibr.dominatedBy).not.toContain(ZANU);
  }, SLOW_MS);

  it.each(patients)("%s: the tumour board ranks neither BTK inhibitor below the other", (_, patient) => {
    const board = tumorBoard(g, WM, patient);
    const stratum = (id: string) => board.strata.findIndex(s => s.includes(id));
    expect(stratum(ZANU)).toBeGreaterThanOrEqual(0);
    expect(stratum(ZANU)).toBe(stratum(IBR));
    expect(board.options.find(o => o.id === ZANU)!.dominatedBy).not.toContain(IBR);
    expect(board.comparable.some(c => c.winner === IBR && c.loser === ZANU)).toBe(false);
  }, SLOW_MS);
});

describe("a head-to-head safety claim is a trade-off, not a ranking", () => {
  const strong = { id: "a", strongestFor: "low" as const, strongestAgainst: "very-low" as const, openDefeaters: [], uncertainties: [] };
  const weak = { id: "b", strongestFor: "very-low" as const, strongestAgainst: "very-low" as const, openDefeaters: [], uncertainties: [] };

  it("protects the option it favours unless an effect claim favours the rival", () => {
    expect(dominates(strong, weak, {})).toBe(true);
    expect(dominates(strong, weak, { safetyFavours: ["b"] })).toBe(false);
    expect(dominates(strong, weak, { safetyFavours: ["a", "b"] })).toBe(false);
    expect(dominates(strong, weak, { safetyFavours: ["a"] })).toBe(true);
    expect(dominates(strong, weak, { favours: ["a"], safetyFavours: ["b"] })).toBe(true);
    expect(dominates(strong, weak, { favours: ["b"] })).toBe(false);
  });

  it("never makes a pair head to head, and never enters a pair's claims, in any decision model", () => {
    const bad: string[] = [];
    for (const m of decisionModels) {
      for (const p of compareOptions(g, m, m.situation).pairs) {
        if (p.safetyFavours && p.relation !== "head-to-head") bad.push(`${m.id}: ${p.a} / ${p.b} is ${p.relation}`);
        for (const id of p.claims) if (g.claims.get(id)?.kind !== "effect") bad.push(`${m.id}: ${p.a} / ${p.b} cites ${id}`);
      }
    }
    expect(bad).toEqual([]);
  }, SLOW_MS);
});
