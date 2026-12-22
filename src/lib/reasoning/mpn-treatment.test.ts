import { describe, expect, it } from "vitest";
import correction from "@/data/corrections/mpn-platelet-units.bundle.json";
import { ArgumentGraph, ClaimSchema } from "./argument";
import { argumentData, argumentGraph, decisionModels } from "@/data/reasoning";
import { mpnTreatment } from "@/data/reasoning/mpn-treatment";
import { graph } from "@/lib/graph";
import { DecisionModelSchema, evaluateDecision } from "./decision";
import { compareOptions } from "./reasoner";
import type { Situation } from "./situation";

const g = argumentGraph();
const model = decisionModels.find(m => m.id === "mpn-treatment-decision")!;

const naive: Situation = { cancer: "primary-myelofibrosis", mfRisk: ["intermediate-2"], mfPlatelets: ["100-or-more"], mfAnaemia: ["not-anaemic"], mfPriorJak: ["naive"] };
const anaemicExposed: Situation = { ...naive, mfAnaemia: ["anaemic"], mfPriorJak: ["exposed"] };
const lowPlatelets: Situation = { ...anaemicExposed, mfPlatelets: ["below-50"] };
const afterHydroxyurea: Situation = { cancer: "polycythaemia-vera", pvHydroxyurea: ["resistant-or-intolerant"], pvSpleen: ["enlarged"], pvPhlebotomy: ["dependent"] };

function option(patient: Situation, id: string) {
  return evaluateDecision(g, model, patient).find(o => o.id === "mpn-" + id);
}

function pair(patient: Situation, a: string, b: string) {
  return compareOptions(g, model, patient).pairs.find(p =>
    (p.a === "mpn-" + a && p.b === "mpn-" + b) || (p.a === "mpn-" + b && p.b === "mpn-" + a));
}

describe("Myelofibrosis and polycythaemia vera", () => {
  it("limits the starting-dose argument to its platelet band without narrowing the treatment", () => {
    // Test the staged rows even before the next edition incorporates them.
    const slice = correction.graphSlices["mpn-treatment"];
    const dose = ClaimSchema.parse(slice.claims.find(c => c.id === "mpn-rux-label-dose"));
    expect(dose.situation.mfPlatelets).toEqual(["50-to-99"]);
    const candidate = DecisionModelSchema.parse(slice.decisions.find(d => d.id === model.id));
    const staged = new ArgumentGraph({
      ...argumentData, claims: argumentData.claims.map(c => c.id === dose.id ? dose : c),
    }, g.results, { cancerParents: g.cancerParents });
    for (const band of ["below-50", "50-to-99", "100-or-more", undefined] as const) {
      const patient = { ...naive, mfPlatelets: band ? [band] : undefined };
      const card = evaluateDecision(staged, candidate, patient).find(o => o.id === "mpn-ruxolitinib-myelofibrosis")!;
      expect(card.eligibility, band).toBe(!band ? "undetermined" : band === "below-50" ? "ineligible" : "applies");
      const summary = card.argumentsFor.find(a => a.claim === dose.id)?.summary;
      if (band === "50-to-99") {
        expect(summary).toContain("≥50 and <100 × 10^9/L");
        expect(summary).toContain("starting dose of 5 mg twice daily for immediate-release ruxolitinib");
      } else expect(summary, band).toBeUndefined();
    }
  });

  it("binds every result to a cohort of this slice and every current result to a claim or a defeater", () => {
    const cited = new Set([
      ...mpnTreatment.claims.flatMap(c => c.evidence?.flatMap(l => l.result ? [l.result] : []) ?? []),
      ...mpnTreatment.defeaters.flatMap(d => "result" in d.basis ? [d.basis.result] : []),
    ]);
    for (const { result } of mpnTreatment.bindings) {
      const found = g.results.get(result);
      expect(found, result).toBeDefined();
      expect(found?.result, result).toHaveProperty("cohort", expect.stringMatching(/^mpn-/));
      if (!g.supersededBy(result)) expect(cited.has(result), result).toBe(true);
    }
  });

const MPN_PAPER_IDS = [
  "paper-comfort-1-five-year-jhematol-oncol-2017", "paper-comfort-2-five-year-leukemia-2016",
  "paper-comfort-pooled-survival-jhematol-oncol-2017", "paper-manifest-2-pelabresib-ruxolitinib-nat-med-2025",
  "paper-momentum-week-48-lancet-haematol-2023", "paper-simplify-1-momelotinib-ruxolitinib-jco-2017",
  "paper-persist-2-pacritinib-jama-oncol-2018", "paper-jakarta-fedratinib-jama-oncol-2015",
  "paper-jakarta2-updated-am-j-hematol-2020", "paper-cyto-pv-haematocrit-target-nejm-2013",
  "paper-proud-pv-five-year-leukemia-2022", "paper-response-ruxolitinib-polycythaemia-vera-nejm-2015",
  "paper-response-five-year-lancet-haematol-2020", "paper-response-2-ruxolitinib-lancet-oncol-2017",
  "paper-response-2-five-year-lancet-haematol-2022", "paper-verify-rusfertide-jco-2026",
] as const;

  it("links every new paper from its trial", () => {
    for (const id of MPN_PAPER_IDS) {
      const paper = graph().must(id);
      expect(paper.kind, id).toBe("paper");
      if (paper.kind !== "paper") continue;
      const linked = (paper.trials ?? []).some(trialId => (graph().get(trialId) as { keyPapers?: string[] } | undefined)?.keyPapers?.includes(paper.id));
      expect(linked, paper.id).toBe(true);
    }
  });

  it("replaces the first COMFORT-I survival figure with the five-year one", () => {
    expect(g.supersededBy("mpn-comfort1-os-primary")).toBe("mpn-comfort1-os-5y");
  });

  it("never lists one claim both for and against the same option", () => {
    for (const o of model.options) {
      const against = new Set(o.argumentsAgainst.map(a => a.claim));
      expect(o.argumentsFor.filter(a => against.has(a.claim)), o.id).toEqual([]);
      expect(o.argumentsFor.length + o.argumentsAgainst.length, o.id).toBeGreaterThan(0);
    }
  });

  it("chooses myelofibrosis options by platelets, anaemia and earlier JAK inhibitor", () => {
    expect(option(naive, "ruxolitinib-myelofibrosis")?.eligibility).toBe("applies");
    expect(option(naive, "momelotinib")?.eligibility).toBe("ineligible");
    expect(option(anaemicExposed, "momelotinib")?.eligibility).toBe("applies");
    expect(option(anaemicExposed, "ruxolitinib-myelofibrosis")?.eligibility).toBe("ineligible");
    expect(option(lowPlatelets, "pacritinib")?.eligibility).toBe("applies");
    expect(option(lowPlatelets, "fedratinib")?.eligibility).toBe("ineligible");
    expect(option({ cancer: "primary-myelofibrosis", mfRisk: ["high"] }, "pacritinib")?.eligibility).toBe("undetermined");
    expect(option(afterHydroxyurea, "pacritinib")?.eligibility).toBe("ineligible");
  });

  it("compares only what the trials compared", () => {
    expect(pair(naive, "pelabresib-ruxolitinib", "ruxolitinib-myelofibrosis")?.relation).toBe("head-to-head");
    expect(pair(anaemicExposed, "momelotinib", "danazol")?.relation).toBe("head-to-head");
    expect(pair(lowPlatelets, "momelotinib", "pacritinib")?.relation).toBe("incomparable");
    expect(option(lowPlatelets, "pacritinib")?.uncertainties.map(u => u.claim)).toContain("mpn-no-momelotinib-vs-pacritinib");
    expect(g.claims.get("mpn-no-momelotinib-vs-pacritinib")?.kind).toBe("absence");
  });

  it("keeps ropeginterferon and hydroxyurea away from disease hydroxyurea has failed", () => {
    expect(option(afterHydroxyurea, "ropeginterferon")?.eligibility).toBe("ineligible");
    expect(option(afterHydroxyurea, "hydroxyurea")?.eligibility).toBe("ineligible");
    expect(option(afterHydroxyurea, "ruxolitinib-polycythaemia")?.eligibility).toBe("applies");
    expect(pair(afterHydroxyurea, "ruxolitinib-polycythaemia", "best-available-after-hydroxyurea")?.relation).toBe("head-to-head");
    expect(option(afterHydroxyurea, "haematocrit-below-45")?.eligibility).toBe("applies");
  });

  it("keeps randomised first-line fedratinib apart from the single-group study after ruxolitinib", () => {
    expect(option(naive, "fedratinib-first-line")?.eligibility).toBe("applies");
    expect(option(naive, "fedratinib")?.eligibility).toBe("ineligible");
    expect(option(anaemicExposed, "fedratinib")?.eligibility).toBe("applies");
    expect(option(anaemicExposed, "fedratinib-first-line")?.eligibility).toBe("ineligible");
    const claimsOf = (id: string) => {
      const o = model.options.find(x => x.id === "mpn-" + id)!;
      return [...o.argumentsFor, ...o.argumentsAgainst].map(a => a.claim);
    };
    expect(claimsOf("fedratinib-first-line").filter(c => c.startsWith("mpn-jakarta2-"))).toEqual([]);
    expect(claimsOf("fedratinib").filter(c => c.startsWith("mpn-jakarta-"))).toEqual([]);
    for (const id of ["mpn-d-jakarta2-single-arm", "mpn-d-jakarta2-single-arm-symptoms"]) {
      expect(mpnTreatment.defeaters.find(d => d.id === id)?.status, id).toBe("open");
    }
  });

  it("compares momelotinib with ruxolitinib as a first JAK inhibitor, with the symptom result against momelotinib", () => {
    const anaemicNaive: Situation = { ...naive, mfAnaemia: ["anaemic"] };
    expect(pair(anaemicNaive, "momelotinib", "ruxolitinib-myelofibrosis")?.relation).toBe("head-to-head");
    const momelotinib = model.options.find(o => o.id === "mpn-momelotinib")!;
    expect(momelotinib.argumentsAgainst.map(a => a.claim)).toContain("mpn-simplify1-symptoms");
    expect(momelotinib.argumentsFor.map(a => a.claim)).toContain("mpn-simplify1-transfusion");
  });

  it("carries the infection and skin warnings on myelofibrosis ruxolitinib, and the low-risk limit on PV medicines", () => {
    const against = (id: string) => model.options.find(o => o.id === "mpn-" + id)!.argumentsAgainst.map(a => a.claim);
    expect(against("ruxolitinib-myelofibrosis")).toEqual(expect.arrayContaining(["mpn-comfort1-zoster", "mpn-rux-skin-cancer"]));
    for (const id of ["ropeginterferon", "hydroxyurea"]) expect(against(id), id).toContain("mpn-eln-low-risk");
  });
});
