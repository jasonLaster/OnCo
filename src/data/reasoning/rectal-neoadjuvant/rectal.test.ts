import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { evaluateDecision } from "@/lib/reasoning/decision";
import type { Situation } from "@/lib/reasoning/situation";
import { ADJUVANT, AFTER_CRT, COMPLETE, DMMR, EARLY, LOCAL, PRODIGE, PROSPECT, RAPIDO } from "./situations";

const graph = argumentGraph();
const model = decisionModels.find(m => m.id === "rectal-neoadjuvant-decision")!;
const options = (s: Situation) => evaluateDecision(graph, model, s).filter(o => o.applies).map(o => o.id);

describe("rectal treatment pathways", () => {
  it("resolves the three existing card inputs once each, including the after-CRT exclusion", () => {
    for (const card of ["rectal-stage3-capox", "rectal-after-chemoradiotherapy", "stage1-rectal"]) {
      const tool = "colorectal-adjuvant-chemotherapy";
      const inputs = graph.inputs.filter(i => i.use === tool + "#" + card);
      const consumers = graph.consumers.filter(c => c.tool === tool && c.card === card);
      expect(inputs).toHaveLength(1);
      expect(consumers).toHaveLength(1);
      expect(consumers[0].claims).toContain(inputs[0].claim);
      expect(graph.inputStanding(inputs[0]).verdict).toBe("traceable");
    }
    expect(options(ADJUVANT)).toEqual(["rectal-adjuvant"]);
    expect(options(AFTER_CRT)).toEqual(["rectal-after-crt"]);
    expect(options({ ...ADJUVANT, rectalStageIIIPreop: ["tnt"] })).toEqual([]);
    expect(options(EARLY)).toEqual(["rectal-early"]);
  });

  it("requires the relevant MRI, surgical, fitness or repair criteria before offering a restricted option", () => {
    expect(options(LOCAL)).toEqual(["rectal-standard", "rectal-opra-induction", "rectal-consolidation"]);
    expect(options({ ...LOCAL, primarySite: ["colon"] })).toEqual([]);
    expect(options(RAPIDO)).toContain("rectal-short-course");
    expect(options(PRODIGE)).toContain("rectal-induction");
    expect(options(PROSPECT)).toContain("rectal-selective");
    expect(options(DMMR)).toContain("rectal-dostarlimab");
    expect(options({ ...DMMR, mismatchRepair: ["proficient"] })).not.toContain("rectal-dostarlimab");
    expect(graph.validatePlan(model, LOCAL, ["rectal-consolidation", "rectal-opra-induction"]).valid).toBe(false);
  });

  it("limits the NICE deferral discussion to complete response, even though OPRA also observed near-complete responses", () => {
    expect(options(COMPLETE)).toEqual(["rectal-surveillance"]);
    expect(options({ ...COMPLETE, rectalResponse: ["near-complete"] })).toEqual([]);
    expect(options({ ...COMPLETE, rectalResponse: ["incomplete"] })).toEqual([]);
  });

  it("links data cuts within each endpoint and preserves the separate pelvic outcomes", () => {
    for (const [early, late] of [
      ["rapido-drtf-3y", "rapido-drtf-5y"], ["prodige23-dfs-3y", "prodige23-dfs-7y"],
      ["opra-tme-free-3y", "opra-tme-free-5y"], ["opra-dfs-3y", "opra-dfs-5y"],
      ["cercek-ccr-2022", "cercek-ccr-2025"], ["cercek-sustained-2022", "cercek-sustained-2025"],
    ]) {
      expect(graph.supersededBy(early)).toBe(late);
      expect(graph.shareCohort(early, late)).toBe(true);
      expect(graph.bindings.get(early)?.endpoint).toBe(graph.bindings.get(late)?.endpoint);
    }
    expect(graph.bindings.get("rapido-lrf")?.endpoint).not.toBe(graph.bindings.get("rapido-lrr")?.endpoint);
    expect(graph.standing("rectal-dmmr-response").independentCohorts).toBe(1);
  });
});
