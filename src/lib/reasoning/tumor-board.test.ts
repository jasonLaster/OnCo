import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import type { Situation } from "./situation";
import { compareOptionsForBoard, situationConflicts } from "./tumor-board";

const g = argumentGraph();
const net = decisionModels.find(m => m.situation.cancer === "neuroendocrine")!;
const P = (s: Record<string, unknown>) => s as Situation;
const rules = (s: Record<string, unknown>) => situationConflicts(P(s), g.cancerParents).map(c => c.rule);

describe("neuroendocrine grade and Ki-67 (WHO 2019)", () => {
  it("rejects a grade the Ki-67 index contradicts", () => {
    expect(rules({ cancer: "neuroendocrine", netGrade: ["grade-1"], netKi67: ["above-20-through-55"] })).toContain("net-grade-1-has-ki67-below-3");
    expect(rules({ cancer: "pancreatic-net", netGrade: ["grade-1"], netKi67: ["10-through-20"] })).toContain("net-grade-1-has-ki67-below-3");
    expect(rules({ cancer: "neuroendocrine", netGrade: ["grade-2"], netKi67: ["above-55"] })).toContain("net-grade-2-has-ki67-at-most-20");
    const b = compareOptionsForBoard(g, net, P({ cancer: "neuroendocrine", netGrade: ["grade-1"], netKi67: ["above-20-through-55"] }));
    expect(b.rejected).toBe(true);
    expect(b.strata).toEqual([]);
    expect(b.requiredScreens).toEqual([]);
  });

  it("accepts every grade the index allows, a grade 3 graded by mitoses, and an open choice", () => {
    expect(rules({ cancer: "neuroendocrine", netGrade: ["grade-1"], netKi67: ["below-10"] })).toEqual([]);
    expect(rules({ cancer: "neuroendocrine", netGrade: ["grade-2"], netKi67: ["10-through-20"] })).toEqual([]);
    expect(rules({ cancer: "neuroendocrine", netGrade: ["grade-3"], netKi67: ["10-through-20"] })).toEqual([]);
    expect(rules({ cancer: "neuroendocrine", netGrade: ["grade-1", "grade-2"], netKi67: ["10-through-20"] })).toEqual([]);
    expect(rules({ cancer: "neuroendocrine", netGrade: ["grade-2"], netKi67: ["10-through-20", "above-20-through-55"] })).toEqual([]);
  });

  it("rejects a well-differentiated grade for a neuroendocrine carcinoma, and a lower grade for a grade 3 tumour", () => {
    for (const grade of ["grade-1", "grade-2", "grade-3", "lung-carcinoid"]) {
      const [c] = situationConflicts(P({ cancer: "extrapulmonary-nec", netGrade: [grade] }), g.cancerParents);
      expect(c?.rule, grade).toBe("nec-is-poorly-differentiated");
      expect(c?.dimensions, grade).toEqual(["netGrade"]);
    }
    expect(rules({ cancer: "extrapulmonary-nec", netGrade: ["poorly-differentiated"] })).toEqual([]);
    expect(rules({ cancer: "extrapulmonary-nec" })).toEqual([]);
    expect(rules({ cancer: "grade-3-net", netGrade: ["grade-2"] })).toContain("grade-3-net-is-grade-3");
    expect(rules({ cancer: "grade-3-net", netGrade: ["grade-3"] })).toEqual([]);
    // The cancer-scoped rules never reach a cancer outside their scope.
    expect(rules({ cancer: "neuroendocrine", netGrade: ["grade-1"] })).toEqual([]);
  });
});
