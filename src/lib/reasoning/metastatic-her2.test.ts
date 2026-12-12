import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { active, firstClear, laterInactive, stable, untreated } from "@/data/reasoning/metastatic-her2/situations";
import { evaluateDecision } from "./decision";
import type { Situation } from "./situation";

const graph = argumentGraph();
const model = decisionModels.find(m => m.id === "metastatic-her2-decision")!;
const eligible = (s: Situation) => evaluateDecision(graph, model, s).filter(o => o.applies).map(o => o.id);

describe("metastatic HER2 sequencing", () => {
  it("keeps baseline CNS status and treatment line separate", () => {
    expect(eligible(firstClear)).toEqual(["mher2-thp", "mher2-tdxd-pertuzumab"]);
    expect(eligible({ ...firstClear, cnsMetastasisStatus: ["active-untreated"] })).toEqual([]);
    expect(eligible(stable)).toContain("mher2-tucatinib-stable");
    expect(eligible(stable)).not.toContain("mher2-tdxd-active");
    expect(eligible(untreated)).toContain("mher2-tucatinib-untreated");
    const progressing = eligible({ ...active, cnsMetastasisStatus: ["active-progressing"] });
    expect(progressing).toContain("mher2-tucatinib-progressing");
    expect(progressing).not.toContain("mher2-tucatinib-untreated");
    expect(progressing).not.toContain("mher2-tdxd-after-docetaxel");
  });

  it("checks actual prior drugs and distinguishes the post-T-DXd observational path", () => {
    const option = ["mher2-tdxd-after-docetaxel"];
    expect(graph.validatePlan(model, laterInactive, option, ["trastuzumab"]).valid).toBe(false);
    expect(graph.validatePlan(model, laterInactive, option, ["trastuzumab", "docetaxel"]).valid).toBe(true);
    const climb = ["mher2-tucatinib-untreated"];
    expect(graph.validatePlan(model, untreated, climb, ["trastuzumab-deruxtecan"]).valid).toBe(false);
    expect(graph.validatePlan(model, untreated, climb, ["trastuzumab", "pertuzumab", "trastuzumab-emtansine"]).valid).toBe(true);
    const post = graph.validatePlan(model, untreated, ["mher2-after-tdxd"], ["trastuzumab-deruxtecan"]);
    expect(post.valid).toBe(true);
    expect(post.issues.some(i => i.kind === "uncertainty")).toBe(true);
    expect(graph.validatePlan(model, firstClear, ["mher2-thp", "mher2-tdxd-pertuzumab"]).valid).toBe(false);
  });

  it("keeps the uncontrolled brain cohort separate from randomised evidence", () => {
    expect(graph.gradeClaim("mher2-db12-brain").tier).toBe("low");
    expect(graph.inputStanding(graph.inputs.find(i => i.id === "mher2-db12-brain")!)).toMatchObject({
      verdict: "contested", unsourcedValues: [], open: ["mher2-db12-brain: defeater mher2-db12-no-control"],
    });
  });

  it("updates like endpoints and preserves nesting and inference", () => {
    expect(graph.supersededBy("mher2-cleo-os-2013")).toBe("mher2-cleo-os-2020");
    expect(graph.supersededBy("mher2-db03-os-2022")).toBe("mher2-db03-os-2023");
    expect(graph.supersededBy("mher2-db03-os-2023")).toBe("mher2-db03-os-2024");
    expect(graph.supersededBy("mher2-db03-pfs-2022")).toBe("mher2-db03-pfs-2023");
    expect(graph.supersededBy("mher2-climb-pfs-primary")).toBeUndefined();
    expect(graph.shareCohort("mher2-climb-active-os", "mher2-climb-untreated-cns")).toBe(true);
    expect(graph.shareCohort("mher2-climb-active-os", "mher2-climb-stable-os")).toBe(false);
    expect(graph.standing("mher2-db12-active").byInference).toEqual({ "single-arm": 2 });
    expect(graph.standing("mher2-active-cns").byInference).toEqual({ "randomized-subgroup": 1 });
    expect(graph.standing("mher2-db12-active").independentCohorts).toBe(1);
  });
});
