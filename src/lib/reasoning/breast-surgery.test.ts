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
});
