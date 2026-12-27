import { expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { evaluateDecision } from "@/lib/reasoning/decision";
import type { Situation } from "@/lib/reasoning/situation";

const graph = argumentGraph();
const model = decisionModels.find(m => m.id === "nsclc-early-local-decision")!;

it("covers stage II surgery and nonoperative routes without inferring suitability from lung function", () => {
  for (const stage of ["IIB", "II"] as const) {
    const base: Situation = { cancer: "nsclc", lungStage: [stage], resectability: ["resectable"] };
    const options = (facts: Partial<Situation>) => evaluateDecision(graph, model, { ...base, ...facts }).filter(o => o.applies).map(o => o.id);
    expect(options({ lungSurgeryStance: ["considering"] })).toContain("nsclc-stage-ii-surgery");
    expect(options({ lungSurgeryStance: ["decline"], nsclcCrt: ["suitable"] })).toContain("nsclc-early-radical-crt");
    expect(options({ lungSurgeryStance: ["decline"], nsclcCrt: ["radiotherapy-only"] })).toContain("nsclc-stage-ii-rt-review");
    expect(options({ lungSurgeryStance: ["decline"] })).not.toContain("nsclc-early-radical-crt");
  }
  for (const o of model.options.filter(o => /radiotherapy/i.test(o.label))) {
    expect(o.argumentsAgainst.some(a => a.claim === "nsclc-ild-pneumonitis"), o.id).toBe(true);
  }
});
