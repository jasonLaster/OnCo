import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { sclcTreatment } from "@/data/reasoning/sclc-treatment";
import { consolidation, first, limitedMri, maintenance, mriPci, secondFit, thoracic } from "@/data/reasoning/sclc-treatment/situations";
import { sclcPapers } from "@/data/sclc-papers";
import { graph } from "@/lib/graph";
import { evaluateDecision } from "./decision";
import { compareOptions } from "./reasoner";
import type { Situation } from "./situation";

const g = argumentGraph();
const model = decisionModels.find(m => m.id === "sclc-treatment-decision")!;

function option(patient: Situation, id: string) {
  return evaluateDecision(g, model, patient).find(o => o.id === "sclc-" + id);
}

describe("Small-cell lung cancer treatment", () => {
  it("binds every cited result to a cohort and links every new paper from its trial", () => {
    const referenced = new Set(sclcTreatment.claims.flatMap(c => c.evidence?.flatMap(l => l.result ? [l.result] : []) ?? []));
    for (const { result } of sclcTreatment.bindings) {
      const cited = g.results.get(result);
      expect(cited, result).toBeDefined();
      expect(cited?.result, result).toHaveProperty("cohort", expect.stringMatching(/^sclc-/));
      expect(referenced.has(result), result).toBe(true);
    }
    for (const paper of sclcPapers) {
      for (const trial of paper.trials ?? []) {
        expect(graph().get(trial), trial).toHaveProperty("keyPapers", expect.arrayContaining([paper.id]));
      }
    }
  });

  it("keeps concurrent radiotherapy distinct from post-chemoradiotherapy consolidation", () => {
    expect(option(thoracic, "thoracic-twice-daily")?.eligibility).toBe("applies");
    expect(option(thoracic, "durvalumab-consolidation")?.eligibility).toBe("ineligible");
    expect(option(consolidation, "durvalumab-consolidation")?.eligibility).toBe("applies");
    expect(option({ ...consolidation, platinumResponse: ["progressed"] }, "durvalumab-consolidation")?.eligibility).toBe("ineligible");
    expect(g.defeatersOn("sclc-convert-os").map(d => d.id)).toContain("sclc-convert-equivalence");
    expect(g.claims.get("sclc-adriatic-pneumonitis")?.kind).toBe("safety");
  });

  it("declines to rank the first-line regimens and confines IMforte to its maintenance population", () => {
    const { pairs } = compareOptions(g, model, first);
    expect(pairs).toContainEqual({ a: "sclc-atezolizumab-induction", b: "sclc-durvalumab-induction", relation: "incomparable", claims: [] });
    expect(option(first, "atezolizumab-induction")?.uncertainties).toEqual(
      expect.arrayContaining([expect.objectContaining({ claim: "sclc-no-head-to-head" })]));
    expect(option(maintenance, "lurbinectedin-maintenance")?.eligibility).toBe("applies");
    expect(option({ ...maintenance, sclcTreatmentPoint: undefined }, "lurbinectedin-maintenance")?.eligibility).toBe("undetermined");
    expect(option(first, "lurbinectedin-maintenance")?.eligibility).toBe("ineligible");
    expect(g.supersededBy("sclc-caspian-os")).toBe("sclc-caspian-intermediate-os");
    expect(g.supersededBy("sclc-impower-os")).toBe("sclc-impower-update-os");
  });

  it("distinguishes the historical PCI control from scheduled MRI and records the limited-stage survival gap", () => {
    expect(option(mriPci, "extensive-mri")?.eligibility).toBe("applies");
    expect(option({ ...mriPci, cnsMetastasisStatus: ["active-untreated"] }, "extensive-mri")?.eligibility).toBe("ineligible");
    expect(option(limitedMri, "limited-mri")?.uncertainties.map(u => u.claim)).toEqual(["sclc-limited-pci-survival-gap"]);
    expect(g.bindings.get("sclc-slotman-os")?.comparator).toEqual([]);
    expect(g.bindings.get("sclc-takahashi-os")?.comparator).toEqual([{ kind: "observation", id: "scheduled-brain-mri" }]);
  });

  it("separates randomised second-line survival from uncontrolled response and toxicity", () => {
    expect(option(secondFit, "tarlatamab")?.eligibility).toBe("applies");
    expect(option({ ...secondFit, sclcPriorLines: ["two-or-more"] }, "tarlatamab")?.eligibility).toBe("ineligible");
    expect(compareOptions(g, model, secondFit).pairs).toContainEqual(expect.objectContaining({
      a: "sclc-tarlatamab", b: "sclc-investigator-choice-chemotherapy", relation: "head-to-head",
      claims: expect.arrayContaining(["sclc-dellphi304-os"]),
    }));
    expect(g.claims.get("sclc-dellphi301-response")?.evidence[0].inference).toBe("single-arm");
    expect(g.claims.get("sclc-dellphi301-icans")?.kind).toBe("safety");
    expect(g.supersededBy("sclc-dellphi304-os-median")).toBe("sclc-dellphi304-update-os-median");
    expect(g.claims.get("sclc-basket-response")?.comparator).toEqual([]);
    expect(g.claims.get("sclc-atlantis-os")?.intervention).toEqual(["lurbinectedin", "doxorubicin"]);
  });
});
