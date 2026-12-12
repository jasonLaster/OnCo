import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { evaluateDecision } from "./decision";
import type { Situation } from "./situation";

const graph = argumentGraph();
const model = decisionModels.find(m => m.id === "metastatic-nsclc-1l-decision")!;
const first: Situation = { cancer: "nsclc", phase: ["metastatic-first-line"], clinicalStage: ["IV"] };
const eligible = (s: Situation) => evaluateDecision(graph, model, s).filter(o => o.applies).map(o => o.id).sort();
const neither: Situation = { ...first, driverAlteration: ["no-egfr-alk"] };

describe("metastatic NSCLC evidence", () => {
  it("requires non-squamous ALK disease and progression on lorlatinib for the later-line guideline option", () => {
    const later: Situation = { ...first, phase: ["metastatic-later-line"], driverAlteration: ["alk-rearranged"], nsclcHistology: ["non-squamous"] };
    const progressed: Situation = { ...later, lorlatinibProgression: ["progressed"] };
    const id = "opt-mnsclc-platinum-after-lorlatinib";
    expect(eligible(progressed)).toEqual([id]);
    expect(eligible(later)).toEqual([]);
    expect(eligible({ ...later, lorlatinibProgression: ["no-progression"] })).toEqual([]);
    expect(eligible({ ...progressed, nsclcHistology: ["squamous"] })).toEqual([]);
    expect(eligible({ ...progressed, driverAlteration: ["egfr-sensitizing"] })).toEqual([]);
    expect(graph.validatePlan(model, progressed, [id], ["lorlatinib"]).valid).toBe(true);
    expect(graph.validatePlan(model, progressed, [id], ["alectinib"]).valid).toBe(false);
    expect(graph.claims.get("mnsclc-platinum-after-lorlatinib")?.evidence[0].inference).toBe("guideline");
  });

  it("requires a driver result even when PD-L1 is high and keeps the targeted comparisons separate", () => {
    const high: Situation = { ...first, pdl1TumourCells: ["50-or-more"], nsclcHistology: ["non-squamous"] };
    expect(eligible(high)).toEqual([]);
    expect(eligible({ ...high, driverAlteration: ["egfr-sensitizing"] })).toEqual([
      "opt-mnsclc-flaura2", "opt-mnsclc-mariposa", "opt-mnsclc-osimertinib",
    ]);
    const alk: Situation = { ...high, driverAlteration: ["alk-rearranged"] };
    expect(eligible(alk)).toEqual(["opt-mnsclc-alectinib", "opt-mnsclc-lorlatinib"]);
    expect(graph.validatePlan(model, alk, eligible(alk)).issues.some(i => i.kind === "conflict")).toBe(true);
    expect(eligible({ ...alk, clinicalStage: ["III"] })).toEqual([]);
    expect(eligible({ ...alk, phase: ["metastatic-later-line"] })).toEqual([]);
  });

  it("switches the chemotherapy backbone by histology and the antibody evidence by PD-L1", () => {
    expect(eligible({ ...neither, nsclcHistology: ["squamous"], pdl1TumourCells: ["below-1"] })).toEqual([
      "opt-mnsclc-227-negative", "opt-mnsclc-9la", "opt-mnsclc-keynote-407",
    ]);
    expect(eligible({ ...neither, nsclcHistology: ["non-squamous"], pdl1TumourCells: ["1-to-49"] })).toEqual([
      "opt-mnsclc-227-positive", "opt-mnsclc-9la", "opt-mnsclc-keynote-189",
    ]);
    expect(eligible({ ...neither, pdl1TumourCells: ["50-or-more"] })).toContain("opt-mnsclc-pembrolizumab");
    expect(eligible(neither)).toEqual(["opt-mnsclc-9la"]);
  });

  it("preserves the assessment change and counts serial cuts once", () => {
    expect(graph.supersededBy("crown-pfs-hr-primary")).toBe("crown-pfs-hr-5y");
    expect(graph.supersededBy("crown-pfs-hr-5y")).toBe("crown-pfs-hr-7y");
    expect(graph.standing("mnsclc-crown-pfs").independentCohorts).toBe(1);
    expect(graph.supersededBy("keynote-024-pfs-hr-primary")).toBe("keynote-024-pfs-hr-5y");
    expect(graph.shareCohort("keynote-024-os-hr-5y", "keynote-189-os-hr-5y")).toBe(false);
    for (const trial of ["keynote-024", "keynote-189", "keynote-407"]) {
      expect(graph.supersededBy(trial + "-os-hr-initial")).toBe(trial + "-os-hr-5y");
      expect(graph.standing("mnsclc-" + trial + "-os").independentCohorts).toBe(1);
    }
  });

  it("distinguishes shared controls from a direct randomized comparison", () => {
    for (const driver of ["alk", "egfr"]) {
      const claim = graph.claims.get("mnsclc-" + driver + "-comparison")!;
      expect(claim.evidence.map(l => l.inference)).toEqual(["cross-trial", "cross-trial"]);
      expect(claim.evidence.every(l => l.applicability.comparator)).toBe(true);
      expect(graph.gradeClaim(claim.id).basis).not.toBe("randomized");
    }
    expect(graph.gradeClaim("mnsclc-persee-pfs").basis).toBe("randomized");
    expect(graph.doubts(graph.claims.get("mnsclc-persee-os")!).some(d => d.key.endsWith("/imprecise"))).toBe(true);
  });
});
