import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { M, MAINTENANCE, OLDER, U } from "@/data/reasoning/glioblastoma-mgmt/situations";
import { evaluateDecision } from "./decision";
import type { Situation } from "./situation";

const g = argumentGraph();
const model = decisionModels.find(m => m.id === "glioblastoma-1l-decision")!;
const options = (s: Situation) => evaluateDecision(g, model, s).filter(o => o.applies);
const eligible = (s: Situation) => options(s).map(o => o.id);

describe("first-line glioblastoma", () => {
  it("updates the survival ratio without replacing the median or counting the tissue study as independent", () => {
    expect(g.supersededBy("gbm-stupp-early")).toBe("gbm-stupp-final");
    expect(g.supersededBy("gbm-stupp-median")).toBeUndefined();
    expect(g.standing("gbm-stupp").independentCohorts).toBe(1);
    expect(g.shareCohort("gbm-stupp-final", "gbm-hegi-m")).toBe(true);
    expect(g.shareCohort("gbm-hegi-m", "gbm-hegi-u")).toBe(false);
    expect(g.results.get("gbm-hegi-interaction")?.result.kind).toBe("interaction-test");
    expect(g.results.get("gbm-perry-interaction")?.result.kind).toBe("interaction-test");
  });

  it("keeps age, fitness and MGMT separate when considering a single treatment", () => {
    const s: Situation = { ...OLDER, treatmentFitness: ["less-fit"], performanceStatus: ["2"] };
    expect(eligible(s)).toEqual(["short", "supportive"]);
    expect(eligible({ ...s, mgmtMethylation: ["indeterminate"] })).toEqual(eligible(s));
    expect(eligible({ ...s, ...M })).toEqual(["short", "tmz-alone", "supportive"]);
    expect(eligible({ ...s, ...U })).toEqual(["short", "rt-alone", "supportive"]);
    expect(eligible({ ...s, ...M, treatmentFitness: ["not-fit"] })).toEqual(["supportive"]);
    expect(eligible({ ...s, treatmentFitness: ["fit"] })).not.toContain("short");
    expect(eligible({ ...s, gbmAgeGroup: ["under-65"] })).not.toContain("short");
  });

  it("requires prior temozolomide and the maintenance setting for the device", () => {
    const s: Situation = { ...MAINTENANCE, treatmentFitness: ["fit"] };
    expect(eligible(s)).toEqual(["fields"]);
    expect(g.validatePlan(model, s, ["fields"]).valid).toBe(false);
    expect(g.validatePlan(model, s, ["fields"], ["temozolomide"]).valid).toBe(true);
    expect(g.validatePlan(model, { ...s, ...M }, ["fields"], ["temozolomide"]).valid).toBe(false);
    const binding = g.bindings.get("gbm-ef-os")!;
    expect(binding.intervention).toEqual([{ kind: "procedure", id: "tumour-treating-fields" }, "temozolomide"]);
    expect(binding.comparator).toEqual(["temozolomide"]);
    expect(binding.regimen).toContain("TTFields");
  });

  it("routes open trials by marker and keeps progression distinct from death", () => {
    const pending = (s: Situation) => options({ ...s, treatmentFitness: ["fit"] }).flatMap(o => o.uncertainties.flatMap(u => u.ongoingTrials));
    expect(pending(M)).toEqual(["NCT05095376", "NCT06419946"]);
    expect(pending(U)).toEqual(["NCT06388733"]);
    expect(g.standing("gbm-bev-os").independentCohorts).toBe(2);
    expect(g.results.get("gbm-rtog-pfs")?.result).toMatchObject({
      hypothesisTest: { pValue: 0.007, prespecifiedAlpha: 0.004 },
    });
    expect(g.claims.get("gbm-bev-os")!.evidence.map(l => g.bindings.get(l.result!)!.endpoint)).toEqual(["overall-survival", "overall-survival"]);
  });
});
