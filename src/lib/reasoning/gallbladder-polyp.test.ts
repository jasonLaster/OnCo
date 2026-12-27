import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { evaluateDecision } from "./decision";
import type { Situation } from "./situation";

const g = argumentGraph();
const model = decisionModels.find(m => m.id === "gallbladder-polyp-decision")!;
const options = (s: Partial<Situation>) => evaluateDecision(g, model, {
  cancer: "gallbladder", polypGrowth: ["first"], polypSymptoms: ["absent-or-explained"], polypSurgery: ["fit-and-accepts"], ...s,
}).filter(o => o.applies && o.id !== "ultrasound").map(o => o.id);

describe("joint European gallbladder polyp pathway", () => {  it("keeps the two surveillance populations distinct from surgery and discharge", () => {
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
