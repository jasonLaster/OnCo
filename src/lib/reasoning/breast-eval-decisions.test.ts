import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { evaluateDecision, optionSituations, type DecisionModel } from "./decision";
import type { Situation } from "./situation";

const g = argumentGraph();
const model = (id: string) => decisionModels.find(m => m.id === id)!;
const option = (m: DecisionModel, id: string) => m.options.find(o => o.id === id)!;
const row = (m: DecisionModel, id: string, patient: Situation) =>
  evaluateDecision(g, m, patient).find(o => o.id === id)!;
const adjuvant = model("tnbc-residual-adjuvant-decision");
const axilla = model("breast-axilla-nodal-rt-decision");
const followUp = model("breast-survivorship-decision");
const neo: Situation = { cancer: "breast-cancer", phase: ["neoadjuvant"], receptorStatus: ["triple-negative"], clinicalStage: ["II"] };
const rd: Situation = { ...neo, phase: ["post-neoadjuvant"], pathologicResponse: ["rcb-ii"], neoadjuvantImmunotherapy: ["given"] };
const carrier: Situation = { ...rd, germlineBrca: ["pathogenic-variant"] };
const positive: Situation = { ...rd, baselineNodalStatus: ["cN1"], postNeoadjuvantClinicalNodes: ["ycN0"],
  breastProcedure: ["mastectomy"], axillaryStagingMethod: ["targeted-axillary-dissection"],
  postNeoadjuvantPathNodes: ["ypN-macro"], residualNodes: ["ypn-positive"] };

describe("Breast decision evidence and clinical boundaries", () => {
  it.each([
    ["capecitabine", "capecitabine-with-radiotherapy"],
    ["olaparib", "olaparib-with-radiotherapy-skin"],
    ["pembrolizumab", "brt-pembro"],
  ])("binds the same postoperative radiotherapy to the option and every %s safety result", (drug, id) => {
    const rt = option(adjuvant, "opt-tnbc-adjuvant-radiotherapy");
    expect(rt.intervention).toEqual([{ kind: "radiotherapy", id: "postoperative-breast-radiotherapy" }]);
    expect(row(adjuvant, rt.id, carrier).applies).toBe(true);
    const claim = g.claims.get(id)!;
    expect(claim.kind).toBe("safety");
    expect(claim.intervention).toEqual([drug, ...rt.intervention]);
    expect(claim.situation.concurrentSystemicRt).toBeUndefined();
    expect(claim.evidence.length).toBeGreaterThan(0);
    for (const line of claim.evidence) expect(g.bindings.get(line.result!)?.intervention).toEqual(claim.intervention);
  });

  it("keeps NeoPACT separate from the anthracycline regimen and exposes the unresolved comparison", () => {
    const m = model("tnbc-neoadjuvant-backbone-decision");
    const [standard, sparing] = m.options;
    expect(evaluateDecision(g, m, neo).every(o => o.applies)).toBe(true);
    expect(standard.intervention).toEqual(expect.arrayContaining(["carboplatin", "doxorubicin"]));
    expect(sparing.intervention).toEqual(["pembrolizumab", "docetaxel", "carboplatin"]);
    expect(g.validatePlan(m, neo, [standard.id, sparing.id]).valid).toBe(false);
    const alternative = row(m, sparing.id, neo);
    expect(alternative.openDefeaters).toContain("neopact-survival-comparison");
    expect(alternative.uncertainties[0].ongoingTrials).toContain("NCT05929768");
    expect(row(m, sparing.id, rd).applies).toBe(false);
  });

  it("requires detection and keeps endocrine switch trials out of the TNBC evidence gap", () => {
    const id = "opt-tnbc-ctdna-detected";
    const detected: Situation = { ...rd, ctdna: ["detected"] };
    expect(row(adjuvant, id, rd).missingDimensions).toEqual(["ctdna"]);
    expect(row(adjuvant, id, { ...rd, ctdna: ["not-detected"] }).eligibility).toBe("ineligible");
    const tnbc = row(adjuvant, id, detected);
    expect(tnbc.applies).toBe(true);
    expect(tnbc.uncertainties[0].ongoingTrials.sort()).toEqual(["NCT04434040", "NCT04915755"]);
    const endocrine = g.claims.get("wave10h-hr-positive-ctdna-relapse-search")!;
    expect(endocrine.situation.receptorStatus).toEqual(["hr-positive-her2-negative"]);
    expect(endocrine.searches.flatMap(s => s.ongoingTrials ?? []).sort()).toEqual(["NCT04567420", "NCT04985266"]);
  });

  it("retains residual response, nodal and subtype strata without requiring subtype testing", () => {
    const cape = option(adjuvant, "opt-tnbc-adjuvant-capecitabine");
    const branches = optionSituations(cape);
    for (const [dim, values] of [
      ["pathologicResponse", ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"]],
      ["intrinsicSubtype", ["basal", "non-basal"]], ["residualNodes", ["ypn0", "ypn-positive"]],
    ] as const) {
      for (const v of values) expect(branches.some(s => s[dim]?.length === 1 && s[dim]?.[0] === v)).toBe(true);
    }
    expect(row(adjuvant, cape.id, rd).applies).toBe(true);
    expect(row(adjuvant, cape.id, { ...rd, pathologicResponse: ["rcb-ii", "rcb-iii"] }).applies).toBe(true);
    expect(row(adjuvant, cape.id, { ...rd, pathologicResponse: ["pcr"] }).applies).toBe(false);
  });

  it("separates residual nodal radiation from omission after a documented nodal response", () => {
    const cleared: Situation = { ...positive, postNeoadjuvantPathNodes: ["ypN0"], residualNodes: ["ypn0"], breastB51Criteria: ["meets"] };
    expect(row(axilla, "omit-pmrt", cleared).applies).toBe(true);
    expect(row(axilla, "omit-pmrt", { ...cleared, breastB51Criteria: undefined }).applies).toBe(false);
    expect(row(axilla, "omit-pmrt", positive).applies).toBe(false);
    expect(row(axilla, "high-risk-pmrt", positive).applies).toBe(true);
    expect(row(axilla, "high-risk-pmrt", cleared).applies).toBe(false);
  });

  it("distinguishes targeted staging from completion dissection and excludes isolated cells", () => {
    const staging: Situation = { ...rd, breastProcedure: ["planning"], baselineNodalStatus: ["cN1"], postNeoadjuvantClinicalNodes: ["ycN0"] };
    expect(row(axilla, "stage-response", staging).applies).toBe(true);
    expect(option(axilla, "stage-response").intervention).toEqual([{ kind: "procedure", id: "targeted-axillary-dissection" }]);
    expect(row(axilla, "alnd", positive).applies).toBe(true);
    expect(row(axilla, "alnd", { ...positive, postNeoadjuvantPathNodes: ["ypN-itc"], residualNodes: undefined }).applies).toBe(false);
  });

  it("argues against routine intensive scans only in asymptomatic follow-up", () => {
    const scans = option(followUp, "bsurv-intensive");
    expect(scans.argumentsFor).toEqual([]);
    expect(scans.argumentsAgainst.map(a => a.claim)).toEqual(expect.arrayContaining(["bsurv-givio", "bsurv-italian"]));
    expect(row(followUp, scans.id, { ...rd, surveillanceContext: ["asymptomatic-curative-follow-up"] }).applies).toBe(true);
    expect(row(followUp, scans.id, { ...rd, surveillanceContext: ["new-symptoms-or-suspicion"] }).applies).toBe(false);
  });

  it("does not transfer the complete-response stopping trial to residual disease", () => {
    const stop = "opt-tnbc-residual-stop-pembrolizumab";
    expect(row(adjuvant, stop, { ...rd, pathologicResponse: ["pcr"] }).applies).toBe(false);
    expect(row(adjuvant, stop, rd).uncertainties[0].ongoingTrials).toEqual(["NCT07486687"]);
    expect(g.validatePlan(adjuvant, rd, [stop, "opt-tnbc-adjuvant-pembrolizumab"]).valid).toBe(false);
  });

  it("requires feasible conservation with radiation for carriers too", () => {
    const m = model("breast-surgery-decision");
    const plan: Situation = { cancer: "breast-cancer", breastProcedure: ["planning"], germlineBrca: ["pathogenic-variant"] };
    expect(optionSituations(option(m, "conserve-rt")).some(s => s.germlineBrca?.[0] === "pathogenic-variant")).toBe(true);
    expect(row(m, "conserve-rt", plan).missingDimensions).toEqual(["conservationWithRt"]);
    expect(row(m, "conserve-rt", { ...plan, conservationWithRt: ["feasible"] }).applies).toBe(true);
  });
});
