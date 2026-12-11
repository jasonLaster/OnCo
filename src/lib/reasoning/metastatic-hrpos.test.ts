import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { dual, first, later, low, ultralow } from "@/data/reasoning/metastatic-hrpos/situations";
import type { Situation } from "./situation";

const model = decisionModels.find(m => m.id === "metastatic-hrpos-sequencing-decision")!;
const graph = argumentGraph();
const check = (situation: Situation, options: string[], prior: string[] = []) =>
  graph.validatePlan(model, situation, options.map(id => "mhrpos-" + id), prior);

describe("metastatic HR-positive sequencing pilot", () => {
  it("carries each first-line history forward without requiring all three inhibitors", () => {
    for (const drug of ["ribociclib", "abemaciclib", "palbociclib"]) {
      expect(check(first, ["first-" + drug]).valid).toBe(true);
      const prior = model.options.find(o => o.id === "mhrpos-first-" + drug)!.intervention.map(x => (typeof x === "string" ? x : x.id));
      const next = ["elacestrant-after-" + drug];
      expect(check(dual, next, prior).valid).toBe(true);
      expect(check(dual, next, ["letrozole"]).issues.some(i => i.kind === "requires-prior")).toBe(true);
      expect(check({ ...dual, phase: first.phase }, next, prior).valid).toBe(false);
    }
    expect(check(first, ["first-ribociclib", "first-palbociclib"]).issues.some(i => i.kind === "conflict")).toBe(true);
  });

  it("keeps co-mutation alternatives distinct and never infers a PIK3CA or ESR1 result", () => {
    const prior = ["palbociclib", "letrozole"];
    const options = ["elacestrant", "capivasertib", "alpelisib"].map(id => id + "-after-palbociclib");
    const applies = (s: Situation) =>
      options.map(id => {
        const r = check(s, [id], prior);
        return r.valid && !r.issues.some(i => i.kind === "eligibility-undetermined");
      });
    expect(applies(dual)).toEqual([true, true, true]);
    expect(applies({ ...later, pi3kAktPten: ["akt1-or-pten-without-pik3ca"] })).toEqual([false, true, false]);
    expect(check({ ...later, pi3kAktPten: ["akt1-or-pten-without-pik3ca"] }, ["elacestrant-after-palbociclib"], prior).issues.some(i => i.kind === "eligibility-undetermined")).toBe(true);
    expect(check({ ...later, pi3kAktPten: ["akt1-or-pten-without-pik3ca"] }, ["alpelisib-after-palbociclib"], prior).valid).toBe(false);
    expect(applies(later)).toEqual([false, false, false]);
    expect(check(later, ["postmonarch-after-palbociclib"], prior).valid).toBe(true);
    expect(check(dual, options, prior).issues.some(i => i.kind === "conflict")).toBe(true);
  });

  it("distinguishes HER2 staining categories and both chemotherapy histories", () => {
    const prior = ["ribociclib", "letrozole"];
    expect(check(ultralow, ["tdxd-ultralow"], prior).valid).toBe(true);
    expect(check(ultralow, ["tdxd-low"], prior).valid).toBe(false);
    expect(check({ ...later, her2LowStatus: ["her2-zero"] }, ["tdxd-ultralow"], prior).valid).toBe(false);
    expect(check(low, ["tdxd-after-chemo"], prior).valid).toBe(false);
    const one = [...prior, "paclitaxel"];
    expect(check(low, ["tdxd-after-chemo"], one).valid).toBe(true);
    const sg = "sg-after-ribociclib";
    expect(check(low, [sg], one).valid).toBe(false);
    const two = [...one, "capecitabine"];
    expect(check(low, ["tdxd-after-chemo", sg], two).issues.some(i => i.kind === "conflict")).toBe(true);
    const sequential = check(low, [sg], [...two, "trastuzumab-deruxtecan"]);
    expect(sequential.valid).toBe(true);
    expect(sequential.issues.some(i => i.kind === "uncertainty" && i.detail.includes("NCT06665178"))).toBe(true);
  });

  it("links follow-up cuts but preserves the independent review endpoint and the PALOMA sensitivity analysis", () => {
    expect(graph.supersededBy("mhrpos-db04-os-primary")).toBe("mhrpos-db04-os");
    expect(graph.supersededBy("mhrpos-db04-pfs")).toBeUndefined();
    expect(graph.supersededBy("mhrpos-post-pfs-primary")).toBe("mhrpos-post-pfs");
    expect(graph.standing("mhrpos-palbociclib-os").independentCohorts).toBe(1);
    expect(graph.shareCohort("mhrpos-db06-low-pfs", "mhrpos-db06-ultralow-pfs")).toBe(false);
  });
});
