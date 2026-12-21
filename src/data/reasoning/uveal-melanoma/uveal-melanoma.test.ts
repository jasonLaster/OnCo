import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { evaluateDecision, undeclaredBackbones } from "@/lib/reasoning/decision";
import { compareOptions } from "@/lib/reasoning/reasoner";
import { compareOptionsForBoard } from "@/lib/reasoning/tumor-board";
import type { Situation } from "@/lib/reasoning/situation";
const id = (key: string) => "um-" + key;

const graph = argumentGraph();
const model = decisionModels.find(m => m.id === "uveal-melanoma-decision")!;
const metastatic: Situation = {
  cancer: "uveal-melanoma", umSetting: ["metastatic"], umPriorTherapy: ["untreated"], performanceStatus: ["0-1"],
  umLiverSpread: ["liver-only"], umLiverInvolvement: ["half-or-less"],
};
const open = (patient: Situation) => evaluateDecision(graph, model, patient).filter(o => o.eligibility === "applies").map(o => o.id).sort();

describe("Uveal melanoma", () => {
  it("keeps the FOCUS response denominator separate from safety and both arms of the discontinuation comparison", () => {
    expect(graph.cohorts.get(id("focus"))?.n).toBe(91);
    expect(graph.cohorts.get(id("focus-safety"))?.n).toBeUndefined();
    for (const key of ["focus-thrombocytopenia", "focus-neutropenia"]) {
      expect(graph.results.get(id(key))?.result).toMatchObject({ cohort: id("focus-safety") });
    }
    expect(graph.results.get(id("202-stopped"))?.result).toMatchObject({ groups: [{ percent: 2 }, { percent: 5 }] });
    expect(graph.bindings.get(id("202-stopped"))?.comparatorKind).toBe("active");
    expect(graph.claims.get(id("chopin-safety"))?.statement).toContain("triple M syndrome");
  });

  it("keeps tebentafusp to HLA-A*02:01-positive disease and asks for the test when it is unknown", () => {
    expect(open({ ...metastatic, umHlaA0201: ["positive"] })).toContain(id("tebentafusp"));
    expect(open({ ...metastatic, umHlaA0201: ["negative"] })).toEqual(
      ["isolated-perfusion", "nivolumab-ipilimumab", "perfusion-alone", "perfusion-ipilimumab-nivolumab"].map(id));
    const unknown = evaluateDecision(graph, model, metastatic).find(o => o.id === id("tebentafusp"))!;
    expect(unknown.eligibility).toBe("undetermined");
    expect(unknown.missingDimensions).toEqual(["umHlaA0201"]);
  });

  it("never calls an option supported on a study without a comparison group alone", () => {
    const patients: Situation[] = [
      { ...metastatic, umHlaA0201: ["negative"] },
      { ...metastatic, umHlaA0201: ["negative"], umPriorTherapy: ["previously-treated"] },
    ];
    const uncontrolled = new Set(["nivolumab-ipilimumab", "perfusion-after-treatment"].map(id));
    for (const patient of patients) {
      const rows = compareOptionsForBoard(graph, model, patient).options.filter(o => uncontrolled.has(o.id));
      for (const row of rows) if (row.verdict === "supported") expect(row.openDefeaters.join(" ")).toContain("no-control");
    }
  });

  it("compares the plaque with eye removal and tebentafusp with investigator's choice directly", () => {
    const cases: [Situation, string, string, string][] = [
      [{ cancer: "uveal-melanoma", umSetting: ["primary-localised"], umTumourSize: ["medium"] }, "plaque-brachytherapy", "enucleation", "coms-5y-os"],
      [{ ...metastatic, umHlaA0201: ["positive"] }, "tebentafusp", "investigators-choice", "202-os"],
    ];
    for (const [patient, a, b, claim] of cases) {
      const pair = compareOptions(graph, model, patient).pairs.find(p => [p.a, p.b].includes(id(a)) && [p.a, p.b].includes(id(b)))!;
      expect(pair.claims).toContain(id(claim));
    }
    expect(undeclaredBackbones([model])).toEqual([]);
  });
});
