import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { breastRadiotherapy } from "@/data/reasoning/breast-radiotherapy";
import { graph, outgoing } from "@/lib/graph";
import { evaluateDecision } from "./decision";
import type { Situation } from "./situation";

const g = argumentGraph();
const model = decisionModels.find(m => m.id === "breast-radiotherapy-decision")!;
const evaluate = (id: string, patient: Omit<Situation, "cancer">) =>
  evaluateDecision(g, model, { cancer: "breast-cancer", ...patient }).find(o => o.id === id)!;
const lowRisk: Situation = {
  cancer: "breast-cancer", breastProcedure: ["conservation"], phase: ["adjuvant-after-primary-surgery"],
  clinicalStage: ["I"], axillaryNodes: ["none"], histologicGrade: ["2"], receptorStatus: ["hr-positive-her2-negative"],
  breastRtOmission: ["meets-ng101"],
};

describe("postoperative breast radiotherapy", () => {
  it("resolves each publication once, including the five existing records", () => {
    const papers = graph().kind("paper");
    const pmids = new Set(breastRadiotherapy.bindings.map(b => g.results.get(b.result)!.pmid));
    expect(pmids.size).toBe(17);
    for (const paper of papers.filter(p => p.pmid && pmids.has(p.pmid))) {
      expect(new Set(outgoing(paper).map(([id]) => id)).size > 1 || graph().incoming(paper.id).size > 0, paper.id).toBe(true);
    }
    for (const pmid of pmids) expect(papers.filter(p => p.pmid === pmid), pmid).toHaveLength(1);
    expect(papers.filter(p => p.pmid && pmids.has(p.pmid)).map(p => p.id)).toEqual(expect.arrayContaining([
      "paper-haviland-lancet-oncol", "paper-murray-brunt-lancet", "paper-lumina-n-engl-j-med-2023",
      "paper-kunkler-n-engl-j-med", "paper-hughes-j-clin-oncol",
    ]));
  });

  it("keeps follow-up reports and the late effects subset from counting as independent trials", () => {
    expect(g.supersededBy("brt-boost-5y")).toBe("brt-boost-20y");
    expect(g.supersededBy("brt-fast-5y")).toBe("brt-fast-10y");
    expect(g.shareCohort("brt-fast-10y", "brt-fast-late")).toBe(true);
    expect(g.shareCohort("brt-boost-20y", "brt-fibrosis")).toBe(true);
    expect(g.shareCohort("brt-import", "brt-rtog")).toBe(false);
  });

  it("requires the complete omission criteria and excludes TNBC even with conflicting low-risk input", () => {
    expect(evaluate("omit-rt", lowRisk).eligibility).toBe("applies");
    expect(evaluate("omit-rt", { ...lowRisk, breastRtOmission: undefined, ageBand: ["70-or-older"] }).eligibility).toBe("undetermined");
    for (const change of [
      { receptorStatus: ["triple-negative"] }, { receptorStatus: ["her2-positive"] }, { histologicGrade: ["3"] },
      { breastRtOmission: ["outside-ng101"], ageBand: ["under-70"] }, { breastProcedure: ["mastectomy"] },
      { phase: ["post-neoadjuvant"] }, { clinicalStage: ["III"] },
    ] satisfies Partial<Situation>[]) {
      expect(evaluate("omit-rt", { ...lowRisk, ...change }).eligibility).toBe("ineligible");
    }
    expect(g.bindings.get("brt-prime-local")!.sourceInterval?.min).toBe(65);
    expect(g.bindings.get("brt-lumina")!.sourceInterval?.min).toBe(55);
    expect(g.claims.get("brt-calgb")!.situation.ageBand).toEqual(["70-or-older"]);
    expect(g.claims.get("brt-lumina")!.evidence[0].inference).toBe("single-arm");
    expect(g.gradeClaim("brt-lumina").basis).toBe("prognostic-cohort");
    expect(g.gradeClaim("brt-lumina").tier).not.toBe("high");
    expect(g.claims.get("brt-europa")!.outcome?.endpoint).toBe("quality-of-life");
  });

  it("separates five-fraction local treatment, integrated boost, nodes and reconstruction", () => {
    const whole: Situation = { ...lowRisk, breastRtField: ["whole-breast"], breastRtSchedule: ["ultra-hypofractionated-5f"] };
    expect(evaluate("wbi-5f", whole).applies).toBe(true);
    expect(evaluate("wbi-5f", { ...whole, breastRtField: ["regional-nodal"] }).eligibility).toBe("ineligible");
    expect(evaluate("wbi-5f", { ...whole, breastRtField: ["partial-breast"] }).eligibility).toBe("ineligible");
    expect(evaluate("integrated-boost", whole).eligibility).toBe("ineligible");
    const moderate: Situation = { ...whole, breastRtSchedule: ["moderate-hypofractionated-15f"] };
    expect(evaluate("integrated-boost", moderate).applies).toBe(true);
    expect(evaluate("nodal-15f", { ...moderate, breastRtField: ["regional-nodal"] }).applies).toBe(true);
    expect(evaluate("boost", { ...whole, breastRtSchedule: ["conventional-25f"] }).argumentsAgainst.map(a => a.claim))
      .toEqual(expect.arrayContaining(["brt-fibrosis", "brt-boost-os"]));
    expect(evaluate("pmrt-reconstruction", { ...lowRisk, breastProcedure: ["mastectomy"], breastRtField: ["chest-wall-pmrt"],
      breastReconstruction: ["implant"] }).applies).toBe(true);
    expect(evaluate("implant-15f", { ...moderate, breastProcedure: ["mastectomy"], breastRtField: ["chest-wall-pmrt"],
      breastReconstruction: ["autologous"] }).eligibility).toBe("ineligible");
    for (const id of ["brt-charm", "brt-fabrec"]) expect(g.bindings.get(id)!.regimen).toContain("16 fractions");
  });

  it("reuses two existing safety claims and reports the randomized timing gap for each drug", () => {
    for (const [drug, claim] of [
      ["capecitabine", "capecitabine-with-radiotherapy"], ["olaparib", "olaparib-with-radiotherapy-skin"],
      ["pembrolizumab", "brt-pembro"],
    ] as const) {
      const option = evaluate("concurrent-" + drug, { clinicalStage: ["III"], phase: ["post-neoadjuvant"],
        receptorStatus: ["triple-negative"], pathologicResponse: ["rcb-ii"], neoadjuvantImmunotherapy: ["given"],
        germlineBrca: ["pathogenic-variant"], concurrentSystemicRt: [drug] });
      expect(option.applies).toBe(true);
      expect(option.argumentsAgainst.map(a => a.claim)).toContain(claim);
      const timing = "brt-no-randomized-timing-" + drug;
      expect(option.uncertainties.map(u => u.claim)).toEqual([timing]);
      expect(g.claims.get("brt-" + drug + "-timing")).toMatchObject({ kind: "translation", premises: [timing, claim] });
      expect(g.gradeClaim(timing).tier).toBe("untested");
      expect(g.claims.get(timing)!.searches.map(s => s.registry))
        .toEqual(expect.arrayContaining(["clinicaltrials.gov", "pubmed"]));
      expect(evaluate(option.id, { concurrentSystemicRt: ["none"] }).eligibility).toBe("ineligible");
    }
    expect(g.gradeClaim("brt-pembro").start).toBe("low");
  });
});
