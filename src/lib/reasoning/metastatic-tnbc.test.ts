import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { first, low } from "@/data/reasoning/metastatic-tnbc/situations";
import { evaluateDecision } from "./decision";
import type { Situation } from "./situation";

const graph = argumentGraph();
const model = decisionModels.find(m => m.id === "metastatic-tnbc-sequencing-decision")!;
const eligible = (s: Situation) => evaluateDecision(graph, model, s).filter(o => o.applies).map(o => o.id);

describe("metastatic triple-negative sequencing", () => {
  it("separates CPS, checkpoint eligibility and an inherited BRCA variant", () => {
    expect(eligible({ ...first, pdl1TumourCells: ["50-or-more"], checkpointEligibility: ["eligible"] })).toEqual([]);
    const high: Situation = { ...first, pdl1Cps: ["10-or-more"] };
    expect(eligible({ ...high, checkpointEligibility: ["eligible"] })).toEqual(["mtnbc-pembro-chemo", "mtnbc-pembro-sg"]);
    const monotherapy = ["mtnbc-first-sg", "mtnbc-first-dato"];
    expect(eligible({ ...high, checkpointEligibility: ["ineligible"] })).toEqual(monotherapy);
    expect(eligible({ ...first, pdl1Cps: ["below-10"] })).toEqual(monotherapy);
    expect(eligible({ ...high, germlineBrca: ["pathogenic-variant"] })).toEqual(["mtnbc-olaparib", "mtnbc-talazoparib"]);
  });

  it("distinguishes a switch from ordinary later-line evidence and carries the unresolved order", () => {
    const forward = "mtnbc-sg-to-tdxd";
    const reverse = "mtnbc-tdxd-to-sg";
    expect(eligible({ ...low, her2Expression: ["zero"] })).toEqual(["mtnbc-later-sg"]);
    expect(graph.validatePlan(model, low, [forward]).issues.map(i => i.kind)).toContain("requires-prior");
    const plan = graph.validatePlan(model, low, [forward], ["sacituzumab-govitecan"]);
    expect(plan.valid).toBe(true);
    expect(plan.issues.some(i => i.detail.includes("NCT07368543"))).toBe(true);
    expect(graph.validatePlan(model, low, [reverse], ["trastuzumab-deruxtecan"]).valid).toBe(true);
    expect(graph.validatePlan(model, low, [forward, reverse], ["sacituzumab-govitecan"]).issues.map(i => i.kind)).toContain("conflict");
    expect(graph.shareCohort("mtnbc-adc-low-pfs", "mtnbc-adc-low-tnbc-sg-first-pfs")).toBe(true);
  });
});
