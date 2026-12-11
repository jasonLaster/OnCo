import { describe, expect, it } from "vitest";
import { gallbladderPolypTool as tool } from "@/data/decision-tools/gallbladder-polyp";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { evaluateDecision } from "./decision";
import { statementNumbers } from "./argument";
import type { Situation } from "./situation";

const g = argumentGraph();
const model = decisionModels.find(m => m.id === "gallbladder-polyp-decision")!;
const options = (s: Partial<Situation>) => evaluateDecision(g, model, {
  cancer: "gallbladder", polypGrowth: ["first"], polypSymptoms: ["absent-or-explained"], polypSurgery: ["fit-and-accepts"], ...s,
}).filter(o => o.applies && o.id !== "ultrasound").map(o => o.id);

describe("joint European gallbladder polyp pathway", () => {
  it("traces every card and its printed numbers, including agreement and questions", () => {
    const consumers = g.consumers.filter(c => c.tool === tool.id);
    expect(consumers.map(c => c.card).sort()).toEqual(tool.cards.map(c => c.id).sort());
    for (const card of tool.cards) {
      const inputs = g.inputs.filter(i => i.use === `${tool.id}#${card.id}`);
      const consumer = consumers.find(c => c.card === card.id)!;
      for (const input of inputs) expect(consumer.claims).toContain(input.claim);
      const printed = [card.title, card.meaning, ...(card.questions ?? []), ...card.quotes.flatMap(q => [q.text, q.grade])].join(" ");
      expect(inputs.flatMap(i => i.values), card.id).toEqual(expect.arrayContaining(statementNumbers(printed)));
    }
  });

  it("keeps the two surveillance populations distinct from surgery and discharge", () => {
    expect(options({ polypSizeBand: ["le5"], polypRiskFactors: ["none"] })).toEqual(["discharge"]);
    expect(options({ polypSizeBand: ["le5"], polypRiskFactors: ["one-or-more"] })).toEqual(["surveillance"]);
    expect(options({ polypSizeBand: ["6to9"], polypRiskFactors: ["none"] })).toEqual(["surveillance"]);
    expect(options({ polypSizeBand: ["6to9"], polypRiskFactors: ["one-or-more"] })).toEqual(["cholecystectomy"]);
    expect(options({ polypSizeBand: ["ge10"] })).toEqual(["cholecystectomy"]);
    expect(options({ polypSizeBand: ["le5"], polypRiskFactors: ["uncertain"] })).toEqual([]);
  });

  it("distinguishes a new threshold crossing, stability, qualifying growth and disappearance", () => {
    expect(options({ polypSizeBand: ["ge10"], polypGrowth: ["stable-before-two-years"] })).toEqual(["cholecystectomy"]);
    expect(options({ polypSizeBand: ["ge10"], polypGrowth: ["reached-10"] })).toContain("reached");
    expect(options({ polypSizeBand: ["6to9"], polypRiskFactors: ["none"], polypGrowth: ["stable-at-two-years"] })).toEqual(["discharge"]);
    expect(options({ polypSizeBand: ["le5"], polypRiskFactors: ["none"], polypGrowth: ["grew-2mm-in-two-years"] })).toEqual(["review-growth"]);
    expect(options({ polypSizeBand: ["ge10"], polypGrowth: ["gone"] })).toEqual(["discharge"]);
  });

  it("preserves surgery conditions and the independent symptom indication", () => {
    expect(options({ polypSizeBand: ["ge10"], polypSurgery: ["unsuitable-or-declined"] })).toEqual([]);
    expect(options({ polypSizeBand: ["le5"], polypRiskFactors: ["none"], polypSymptoms: ["unexplained-biliary"] })).toEqual(["cholecystectomy"]);
  });
});
