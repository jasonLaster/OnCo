import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { ovarianMaintenance } from "@/data/reasoning/ovarian-maintenance";
import { afterBev, response, withHrd, withoutHrd } from "@/data/reasoning/ovarian-maintenance/situations";
import { evaluateDecision } from "./decision";
import type { Situation } from "./situation";

const g = argumentGraph();
const model = decisionModels.find(m => m.id === "ovarian-maintenance-decision")!;
const eligible = (s: Situation) => evaluateDecision(g, model, s).filter(o => o.applies).map(o => o.id);

describe("first-line ovarian maintenance", () => {
  it("replaces only matching endpoints and cohorts, preserving the primary central PRIMA analysis", () => {
    for (const { result } of ovarianMaintenance.bindings) {
      const next = g.supersededBy(result);
      if (!next) continue;
      const earlier = g.results.get(result)!.result;
      const later = g.results.get(next)!.result;
      expect(earlier).toHaveProperty("cohort");
      expect(later).toMatchObject({ cohort: "cohort" in earlier && earlier.cohort, kind: earlier.kind });
      expect(g.bindings.get(next)!.endpoint).toBe(g.bindings.get(result)!.endpoint);
    }
    expect(g.supersededBy("solo1-pfs-2018")).toBe("solo1-pfs-2021");
    expect(g.supersededBy("solo1-pfs-2021")).toBeUndefined();
    expect(g.supersededBy("paola-pfs-hrd-2019")).toBe("paola-pfs-hrd-2023");
    expect(g.supersededBy("paola-marrow-2019")).toBe("paola-marrow-2020");
    expect(g.supersededBy("paola-marrow-2020")).toBe("paola-marrow-2022");
    expect(g.supersededBy("prima-os-interim")).toBe("prima-os-final");
    expect(g.supersededBy("prima-pfs-itt-central")).toBeUndefined();
    expect(g.standing("ovarian-prima-pfs").independentCohorts).toBe(1);
    expect(g.standing("ovarian-bev-os").independentCohorts).toBe(2);
    expect(g.impactOfResult("prima-os-final").transitive).toContain("ovarian-prima-pfs-without-os");
  });

  it("does not infer HRD from missing results or wild-type tumour BRCA from a negative germline test", () => {
    expect(eligible(afterBev)).toEqual(["ovarian-bevacizumab"]);
    expect(eligible(withoutHrd(afterBev))).toEqual(["ovarian-bevacizumab"]);
    expect(eligible(withHrd(afterBev))).toContain("ovarian-combination");
    const s: Situation = { ...response, clinicalStage: ["III"], firstLineBevacizumab: ["not-given"], germlineBrca: ["no-variant"] };
    expect(eligible(s)).not.toContain("ovarian-olaparib");
    expect(eligible({ ...s, tumourBrca: ["mutated"] })).toContain("ovarian-olaparib");
    expect(eligible({ ...s, germlineBrca: ["pathogenic-variant"] })).toContain("ovarian-olaparib");
    expect(eligible({ ...withHrd(s), ovarianSurgery: ["upfront-complete"] })).not.toContain("ovarian-niraparib");
    expect(eligible({ ...withHrd(s), ovarianSurgery: ["interval"] })).toContain("ovarian-niraparib");
    expect(eligible({ ...withHrd(s), clinicalStage: ["IV"] })).toContain("ovarian-niraparib");
  });

  it("requires prior bevacizumab and distinguishes ongoing questions from indirect comparisons", () => {
    const s = withHrd(afterBev);
    expect(g.validatePlan(model, s, ["ovarian-combination"]).valid).toBe(false);
    expect(g.validatePlan(model, s, ["ovarian-combination"], ["bevacizumab"]).valid).toBe(true);
    expect(g.validatePlan(model, s, ["ovarian-combination", "ovarian-bevacizumab"], ["bevacizumab"]).valid).toBe(false);
    const option = evaluateDecision(g, model, s).find(o => o.id === "ovarian-combination")!;
    expect(option.uncertainties.find(u => u.claim === "ovarian-no-add-bev-to-ola")!.ongoingTrials).toEqual([]);
    expect(option.uncertainties.find(u => u.claim === "ovarian-no-shorter-ola")!.ongoingTrials).toContain("NCT06580314");
  });
});
