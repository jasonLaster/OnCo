import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { evaluateEligibilityLite } from "@/lib/reasoning/eligibility";
import { evaluateDecision, optionSituations } from "@/lib/reasoning/decision";
import { contraindicationAlertsFor, optionDrugs } from "@/lib/reasoning/patient-safety";
import { compareOptions } from "@/lib/reasoning/reasoner";
import type { Situation } from "@/lib/reasoning/situation";
const id = (key: string) => "anal-scc-" + key;

const graph = argumentGraph();
const model = decisionModels.find(m => m.id === "anal-scc-decision")!;
const local: Situation = { cancer: "localised-anal-cancer", clinicalStage: ["II"] };
const first: Situation = {
  cancer: "metastatic-anal-cancer", analExtent: ["metastatic"], phase: ["metastatic-first-line"],
  analPriorPd1: ["none"], performanceStatus: ["0-1"],
};

describe("Anal squamous cell carcinoma", () => {
  it("distinguishes the preferred comparisons from the trial with induction chemotherapy", () => {
    const pairs = (patient: Situation) => compareOptions(graph, model, patient).pairs;
    const localPairs = pairs(local);
    const advancedPairs = pairs(first);
    for (const [list, a, b] of [
      [localPairs, "mitomycin-crt", "cisplatin-crt"], [localPairs, "mitomycin-crt", "rt-alone"],
      [advancedPairs, "retifanlimab-cp", "carboplatin-paclitaxel"], [advancedPairs, "carboplatin-paclitaxel", "cisplatin-fu"],
    ] as const) {
      const pair = list.find(p => [p.a, p.b].includes(id(a)) && [p.a, p.b].includes(id(b)))!;
      expect(pair.favours).toEqual([id(a)]);
      expect(pair.claims).not.toContain(id("rtog-os"));
    }
  });

  it("rejects metastatic extent on a localised diagnosis without requiring extent for a localised case", () => {
    const patient: Situation = { ...local, analExtent: ["metastatic"] };
    const options = evaluateDecision(graph, model, local).filter(o => o.applies);
    expect(options.map(o => o.id)).toEqual(["mitomycin-crt", "cisplatin-crt", "rt-alone"].map(id));
    const contradictory = evaluateDecision(graph, model, patient);
    for (const option of options) {
      const branches = optionSituations(model.options.find(o => o.id === option.id)!);
      expect(evaluateEligibilityLite(branches, local, graph.cancerParents).eligibility).toBe("applies");
      expect(evaluateEligibilityLite(branches, patient, graph.cancerParents).eligibility).toBe("ineligible");
      expect(contradictory.find(o => o.id === option.id)).toMatchObject({
        eligibility: "ineligible", eligibilityGaps: [{ dimension: "analExtent", kind: "differs" }],
      });
    }
  });

  it("exposes every active drug to the safety gates", () => {
    const drugs = (key: string) => optionDrugs(model.options.find(o => o.id === id(key))!);
    expect(drugs("mitomycin-crt")).toEqual(["mitomycin", "fluorouracil"]);
    expect(drugs("cisplatin-crt")).toEqual(["cisplatin", "fluorouracil"]);
    expect(drugs("cisplatin-fu")).toEqual(["cisplatin", "fluorouracil"]);
    expect(drugs("retifanlimab-cp")).toEqual(["retifanlimab", "carboplatin", "paclitaxel"]);
    expect(drugs("carboplatin-paclitaxel")).toEqual(["carboplatin", "paclitaxel"]);
    expect(drugs("treat-hsil")).toEqual([]);
    const alerts = (patient: Situation, gate: string) => contraindicationAlertsFor(graph, model, patient)
      .filter(a => a.gate === gate).map(a => a.option).sort();
    expect(alerts({ ...local, dpydStatus: ["poor-metaboliser"] }, "dpyd-deficiency")).toEqual([id("cisplatin-crt"), id("mitomycin-crt")]);
    expect(alerts({ ...first, renalFunction: ["crcl-under-30"] }, "cisplatin-renal")).toEqual([id("cisplatin-fu")]);
    const hearing = evaluateDecision(graph, model, local, { atoms: { hearingLossGrade: 2 } });
    expect(hearing.find(o => o.id === id("cisplatin-crt"))?.eligibility).toBe("ineligible");
    expect(alerts({ ...first, immuneHistory: ["solid-organ-transplant"] }, "transplant-autoimmune")).toEqual([id("retifanlimab-cp")]);
    expect(alerts({ ...first, phase: ["metastatic-later-line"], immuneHistory: ["active-autoimmune-disease"] },
      "transplant-autoimmune")).toEqual([id("nivolumab"), id("pembrolizumab")]);
  });

  it("never routes a precursor to invasive treatment, even with contradictory stage or line data", () => {
    for (const patient of [local, first, { ...first, phase: ["metastatic-later-line"] } as Situation]) {
      const options = evaluateDecision(graph, model, { ...patient, cancer: "anal-hsil-precursor", analHsilPopulation: ["hiv-age-35-plus-biopsy-confirmed"] });
      expect(options.filter(o => o.eligibility !== "ineligible").map(o => o.id)).toEqual([id("treat-hsil")]);
    }
  });
});
