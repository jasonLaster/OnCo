import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { evaluateDecision, optionSituations } from "@/lib/reasoning/decision";
import { evaluateEligibilityLite } from "@/lib/reasoning/eligibility";
import type { Situation } from "@/lib/reasoning/situation";
const cancer = "gestational-trophoblastic";

const graph = argumentGraph();
const model = decisionModels.find(m => m.id === "gtn-treatment-decision")!;
const first: Situation = { cancer, gtnCourse: ["untreated"], gtnSetting: ["low"] };
const applying = (patient: Situation) => evaluateDecision(graph, model, patient).filter(row => row.applies).map(row => row.id);

describe("conventional GTN stage and risk classification", () => {
  it("preserves all four routine options for low-risk stages I–III or an omitted stage", () => {
    const options = ["gtn-mtx-folinic", "gtn-weekly-mtx", "gtn-dactinomycin", "gtn-schedule-comparison"];
    expect(applying(first)).toEqual(options);
    for (const stage of ["I", "II", "III"] as const) expect(applying({ ...first, clinicalStage: [stage] })).toEqual(options);
  });

  it("rejects stage IV with any low-risk score group across treatment histories", () => {
    for (const setting of ["low", "upper-low", "adverse"] as const) {
      for (const course of ["untreated", "switch-from-mtx", "switch-from-act", "primary-mtx", "escalate", "after-ema-co", "after-platinum"] as const) {
        const patient: Situation = { cancer, clinicalStage: ["IV"], gtnSetting: [setting], gtnCourse: [course] };
        const rows = evaluateDecision(graph, model, patient);
        expect(rows.filter(row => row.eligibility !== "ineligible")).toEqual([]);
        for (const option of model.options) {
          expect(evaluateEligibilityLite(optionSituations(option), patient, graph.cancerParents).eligibility).toBe("ineligible");
        }
      }
    }
  });

  it("keeps high-risk conventional GTN and spread of PSTT or ETT separate", () => {
    expect(applying({ ...first, clinicalStage: ["IV"], gtnSetting: ["high"] })).toEqual(["gtn-ema-co"]);
    expect(applying({ ...first, clinicalStage: ["IV"], gtnSetting: ["pstt-spread"] })).toEqual(["gtn-advanced-pstt"]);
  });
});
