import { describe, expect, it } from "vitest";
import { breastSurgeryChoiceTool } from "@/data/decision-tools/breast-surgery-choice";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { breastSurgery } from "@/data/reasoning/breast-surgery";
import { evaluateDecision } from "./decision";
import type { Situation } from "./situation";

const graph = argumentGraph();
const model = decisionModels.find(m => m.id === "breast-surgery-decision")!;
const options = (s: Omit<Situation, "cancer">) =>
  evaluateDecision(graph, model, { cancer: "breast-cancer", ...s }).filter(o => o.applies).map(o => o.id);

describe("breast surgery choice", () => {
  it("maps every card once and keeps every numerical claim on its own card", () => {
    expect(breastSurgery.consumers.map(c => c.card).sort()).toEqual(breastSurgeryChoiceTool.cards.map(c => c.id).sort());
    for (const input of breastSurgery.inputs.filter(i => i.claim)) {
      const consumer = breastSurgery.consumers.find(c => input.use === `${c.tool}#${c.card}`);
      expect(consumer?.claims).toContain(input.claim);
    }
  });

  it("counts B-06 once and keeps Milan I distinct from Milan III", () => {
    expect(graph.shareCohort("bsurg-ebct-first", "bsurg-b06-ipsilateral")).toBe(true);
    expect(graph.shareCohort("bsurg-ebct-first", "bsurg-milan-all")).toBe(false);
    expect(graph.standing("bsurg-rt-recurrence").independentCohorts).toBe(1);
  });

  it("keeps preoperative biopsy apart from sentinel positivity and requires the planned treatments for omission", () => {
    const needle = options({ breastProcedure: ["planning"], axillaryFinding: ["needle-positive"] });
    expect(needle).toContain("clearance");
    expect(needle).not.toContain("axillary-rt");
    expect(needle).not.toContain("no-further-axilla");
    const limited: Situation = { cancer: "breast-cancer", breastProcedure: ["conservation"], phase: ["adjuvant-after-primary-surgery"],
      axillaryFinding: ["sentinel-1-2-macro"], wholeBreastRtWithSystemic: ["planned"] };
    expect(options(limited)).toContain("no-further-axilla");
    expect(options({ ...limited, breastProcedure: ["mastectomy"] })).not.toContain("no-further-axilla");
    expect(options({ ...limited, wholeBreastRtWithSystemic: ["not-planned"] })).not.toContain("no-further-axilla");
    expect(options({ ...limited, axillaryFinding: ["sentinel-more-macro"] })).not.toContain("no-further-axilla");
  });

  it("keeps radiation omission conditional on the operation and the full risk definition", () => {
    const bcs: Situation = { cancer: "breast-cancer", breastProcedure: ["conservation"], axillaryNodes: ["none"],
      histologicGrade: ["1"], receptorStatus: ["hr-positive-her2-negative"] };
    expect(options(bcs)).not.toContain("omit-breast");
    expect(options({ ...bcs, breastRtOmission: ["meets-ng101"] })).toContain("omit-breast");
    const mastectomy: Situation = { cancer: "breast-cancer", breastProcedure: ["mastectomy"], phase: ["adjuvant-after-primary-surgery"] };
    expect(options(mastectomy)).not.toContain("omit-pmrt");
    expect(options({ ...mastectomy, postMastectomyRisk: ["low"] })).toEqual(["omit-pmrt"]);
    expect(options({ ...mastectomy, postMastectomyRisk: ["macro-or-involved-margin"] })).toEqual(["pmrt"]);
  });

  it("surfaces the 2 mm DCIS margin guideline caveat and NICE re-excision claims for a 1 mm DCIS margin (chart-skin)", () => {
    const dcisBcs: Situation = { cancer: "ductal-carcinoma-in-situ", breastProcedure: ["conservation"], breastRtField: ["whole-breast"] };
    const closeMarginFacts = {
      facts: { [JSON.stringify(["marginClearanceMm", "mm"])]: { min: 1, max: 1 } },
      factQuotes: { [JSON.stringify(["marginClearanceMm", "mm"])]: "Anterior clearance 1 mm, no ink on DCIS." },
    };
    const wbi = evaluateDecision(graph, model, dcisBcs, { patientFacts: closeMarginFacts }).find(o => o.id === "whole-breast")!;
    expect(wbi.eligibility).toBe("applies");
    expect(wbi.trialCaveats.map(c => c.ruleId)).toEqual(["sso-astro-asco-dcis-margin-2mm"]);
    expect(wbi.trialCaveats[0]!.chartQuotes).toEqual(["Anterior clearance 1 mm, no ink on DCIS."]);
    expect(wbi.argumentsAgainst.map(a => a.claim)).toEqual(expect.arrayContaining(["bsurg-margin", "bsurg-margin-change", "bsurg-share"]));

    // Invasive breast cancer with a 1 mm margin does NOT trigger the DCIS 2 mm caveat.
    const invasiveBcs: Situation = { cancer: "breast-cancer", breastProcedure: ["conservation"], breastRtField: ["whole-breast"] };
    const invWbi = evaluateDecision(graph, model, invasiveBcs, { patientFacts: closeMarginFacts }).find(o => o.id === "whole-breast")!;
    expect(invWbi.trialCaveats).toEqual([]);
    expect(invWbi.argumentsAgainst.map(a => a.claim)).not.toContain("bsurg-margin");

    // DCIS with "<2 mm" upper-bound-only margin triggers the caveat, and mastectomy does NOT fire the conservation DCIS caveat.
    const underTwoFacts = {
      facts: { [JSON.stringify(["marginClearanceMm", "mm"])]: { max: 2 } },
      factQuotes: { [JSON.stringify(["marginClearanceMm", "mm"])]: "Radial margin <2 mm." },
    };
    const underTwoWbi = evaluateDecision(graph, model, dcisBcs, { patientFacts: underTwoFacts }).find(o => o.id === "whole-breast")!;
    expect(underTwoWbi.trialCaveats.map(c => c.ruleId)).toEqual(["sso-astro-asco-dcis-margin-2mm"]);
    expect(underTwoWbi.trialCaveats[0]!.reason).toContain("under 2 mm");

    const dcisMastectomy: Situation = { cancer: "ductal-carcinoma-in-situ", breastProcedure: ["mastectomy"], breastRtField: ["whole-breast"] };
    const mastWbi = evaluateDecision(graph, model, dcisMastectomy, { patientFacts: closeMarginFacts }).find(o => o.id === "whole-breast")!;
    expect(mastWbi.trialCaveats).toEqual([]);
  });
});
