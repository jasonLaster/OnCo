import { describe, expect, it } from "vitest";
import { lungEarlyStageTool as aid } from "@/data/decision-tools/lung-early-stage";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { enumerateAnswers } from "@/lib/decision-tool-core";
import { evaluateDecision } from "@/lib/reasoning/decision";
import { SituationSchema, type Situation } from "@/lib/reasoning/situation";

const graph = argumentGraph();
const model = decisionModels.find(m => m.id === "nsclc-early-local-decision")!;
const stages: Record<string, Situation> = {
  "stage1-2a": { cancer: "nsclc", lungStage: ["IA", "IB", "IIA"], resectability: ["resectable"] },
  "stage2b-3-operable": { cancer: "nsclc", lungStage: ["IIB", "IIIA", "IIIB"], resectability: ["resectable"] },
  "stage3-unresectable": { cancer: "nsclc", lungStage: ["IIIA", "IIIB"], resectability: ["locally-advanced"] },
};

describe("Early lung cancer aid and local treatment model", () => {
  it("traces every card quotation to a consumer claim in the same NICE chapter", () => {
    expect(aid.cards).toHaveLength(14);
    for (const card of aid.cards) {
      const claims = graph.consumers.filter(u => u.tool === aid.id && u.card === card.id).flatMap(u => u.claims);
      const lines = claims.flatMap(id => graph.claims.get(id)!.evidence.map(e => e.quote));
      for (const q of card.quotes) {
        // The staging chapter prints nonbreaking hyphens. The existing threshold claim separates
        // the HTML subscript in VO<sub>2</sub> with a space. Pin just these typography differences.
        const text = q.text.replace("PET-CT", "PET‑CT").replace("(VO2 max)", "(VO 2 max)");
        expect(lines.some(l => l?.text === text && l.url === q.source.url), card.id + " / " + text).toBe(true);
      }
    }
  });

  it("keeps assessment open for every answer set and never infers combined treatment fitness from spirometry", () => {
    const answers = enumerateAnswers(aid);
    expect(answers).toHaveLength(18);
    for (const a of answers) {
      const patient = SituationSchema.parse({
        ...stages[a.stage!], lungSurgeryStance: [a.surgery], lungFunctionAssessment: [a.lung],
      });
      const rows = evaluateDecision(graph, model, patient);
      const cards = aid.decide(a);
      const paths = [
        ["lobectomy-offer", "nsclc-early-lobectomy"],
        ["sublobar-or-sabr", "nsclc-early-sublobar-or-sabr"],
        ["sabr-if-declining-surgery", "nsclc-early-sabr-declining-surgery"],
        ["lung-function-tests", "nsclc-early-lung-function-tests"],
      ] as const;
      const expected = paths.filter(([card]) => cards.includes(card)).map(([, option]) => option);
      expect(expected).toContain("nsclc-early-lung-function-tests");
      expect(rows.filter(o => o.applies).map(o => o.id), JSON.stringify(a)).toEqual(expected);
    }
  });
});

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
