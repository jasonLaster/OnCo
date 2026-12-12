import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { ArgumentGraph } from "./argument";

describe("surrogate closure", () => {
  const g = argumentGraph();
  const first = decisionModels.find(m => m.id === "ovarian-maintenance-decision")!;
  const recurrent = decisionModels.find(m => m.id === "ovarian-recurrent-decision")!;

  it("keeps first maintenance, relapse and retreatment separate, but still requires each trial's own survival result", () => {
    expect(g.surrogateClosure([first, recurrent])).toEqual([]);
    const omitted = [first, recurrent].map(m => ({
      ...m,
      options: m.options.map(o => ({
        ...o,
        argumentsFor: o.argumentsFor.filter(a => a.claim !== "ovarian-solo-os"),
        argumentsAgainst: o.argumentsAgainst.filter(a => a.claim !== "ovrec-solo2-os"),
      })),
    }));
    expect(g.surrogateClosure(omitted).map(x => [x.claim, x.survivalClaims])).toEqual([
      ["ovarian-solo-pfs", ["ovarian-solo-os"]],
      ["ovrec-solo2-pfs", ["ovrec-solo2-os"]],
    ]);
  });

  it("requires both endpoints to overlap the same eligibility branch", () => {
    const option = first.options.find(o => o.id === "ovarian-olaparib")!;
    const os = g.claims.get("ovarian-solo-os")!;
    const copy = new ArgumentGraph({
      claims: [g.claims.get("ovarian-solo-pfs")!, { ...os, situation: { cancer: "ovarian", clinicalStage: ["IV"] } }],
      bindings: [], cohorts: [], consumers: [], defeaters: [],
    }, g.results);
    // The surrogate includes stages III and IV but excludes prior bevacizumab.
    const restricted = {
      ...option, argumentsFor: option.argumentsFor.filter(a => a.claim !== os.id),
      appliesTo: [{ cancer: "ovarian", clinicalStage: ["III"] }, { cancer: "ovarian", firstLineBevacizumab: ["given"] }],
    } satisfies typeof option;
    expect(copy.surrogateClosure([{ ...first, options: [restricted] }])).toEqual([]);
    expect(copy.surrogateClosure([{ ...first, options: [{ ...restricted, appliesTo: option.appliesTo }] }]))
      .toMatchObject([{ survivalClaims: [os.id] }]);
  });
});

it("distinguishes an unanswered survival comparison from a direct result and a single-arm estimate", () => {
  const g = argumentGraph();
  const limit = (id: string) => g.defeatersOn(id).find(d => d.id === `${id}-survival-limit`);
  expect(limit("ovrec-oreo-pfs-brca")).toMatchObject({ status: "open", basis: { result: "ovrec-oreo-pfs-brca-hr" } });
  expect(limit("ovrec-ariel4-pfs")).toMatchObject({ status: "resolved", resolution: { basis: { claim: "ovrec-ariel4-os" } } });
  expect(limit("colon-stage2-dynamic-rfs-os")?.resolution?.basis).toEqual({ result: "dynamic-os-hr-itt-2025" });
  expect(limit("mher2-db12-active")?.resolution?.statement).toContain("without a comparison group");
  expect(limit("nsclc-alectinib-dfs-alk")?.resolution?.statement).toContain("immature");
  expect(limit("dlbcl-epcoritamab-single-arm")).toMatchObject({ status: "open", statement: expect.stringContaining("Without a comparison group") });
});
