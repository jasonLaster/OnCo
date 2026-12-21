import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { breastAxillaNodalRt } from "@/data/reasoning/breast-axilla-nodal-rt";
import { paperResults } from "@/data/paper-results";
import { graph } from "@/lib/graph";
import { evaluateDecision } from "./decision";
import type { Situation } from "./situation";

const g = argumentGraph();
const model = decisionModels.find(m => m.id === "breast-axilla-nodal-rt-decision")!;
const response: Situation = {
  cancer: "breast-cancer", phase: ["post-neoadjuvant"], clinicalStage: ["III"], breastProcedure: ["mastectomy"],
  baselineNodalStatus: ["cN1"], postNeoadjuvantClinicalNodes: ["ycN0"], postNeoadjuvantPathNodes: ["ypN0"],
  axillaryStagingMethod: ["targeted-axillary-dissection"], breastB51Criteria: ["meets"],
};
const options = (change: Partial<Situation>) => evaluateDecision(g, model, { ...response, ...change });
const applies = (change: Partial<Situation>) => options(change).filter(o => o.applies).map(o => o.id);

describe("Axillary surgery and regional radiotherapy", () => {
  it("resolves each report once with an incoming link and binds every extracted result", () => {
    const AXRT_BATCH_PMIDS = [
      "23683750", "24101169", "24656685", "26200977", "26200978", "26598752", "26811528", "34617979", "35952707",
      "37733364", "37931633", "38598571", "38662396", "39509672", "39665649", "40466065", "41191939",
    ] as const;
    const papers = graph().kind("paper");
    expect(AXRT_BATCH_PMIDS).toHaveLength(17);
    for (const pmid of AXRT_BATCH_PMIDS) {
      const matches = papers.filter(p => p.pmid === pmid);
      expect(matches, pmid).toHaveLength(1);
      expect(graph().incoming(matches[0].id).size, pmid).toBeGreaterThan(0);
    }
    const batchIds = AXRT_BATCH_PMIDS
      .flatMap(pmid => (paperResults[pmid] ?? []).flatMap(r => ("id" in r && r.id?.startsWith("axrt-") ? [r.id] : [])))
      .sort();
    expect(batchIds).toHaveLength(21);
    expect(breastAxillaNodalRt.bindings.map(b => b.result).sort()).toEqual(batchIds);
  });

  it("separates clinical response, adequate negative sampling and treatment of the breast", () => {
    expect(applies({ breastProcedure: ["planning"], postNeoadjuvantPathNodes: undefined, axillaryStagingMethod: undefined })).toEqual(["stage-response"]);
    expect(applies({})).toEqual(["omit-alnd", "omit-pmrt"]);
    expect(applies({ breastProcedure: ["conservation"], axillaryStagingMethod: ["slnb-3plus-dual-tracer"] }))
      .toEqual(["omit-alnd", "omit-rni"]);
    expect(applies({ axillaryStagingMethod: ["slnb-standard"] })).not.toContain("omit-alnd");
    expect(applies({ postNeoadjuvantClinicalNodes: ["ycN-positive"], breastProcedure: ["planning"] })).toEqual(["persistent-alnd"]);
    expect(applies({ postNeoadjuvantPathNodes: undefined })).toEqual([]);
    expect(options({ postNeoadjuvantPathNodes: undefined }).find(o => o.id === "omit-alnd")?.missingDimensions).toContain("postNeoadjuvantPathNodes");
    expect(options({}).find(o => o.id === "omit-alnd")?.uncertainties[0].ongoingTrials.sort()).toEqual(["NCT04109079", "NCT04373655"]);
  });

  it.each(["ypN-micro", "ypN-macro"] as const)("retains dissection and labels the radiation alternative as investigational for %s", value => {
    const change: Partial<Situation> = { postNeoadjuvantPathNodes: [value] };
    expect(applies(change)).toEqual(["alnd", "axillary-rt", "high-risk-pmrt"]);
    expect(applies({ ...change, breastProcedure: ["conservation"] })).toContain("residual-rni");
    expect(applies({ ...change, axillaryStagingMethod: ["alnd"] })).toEqual(["high-risk-pmrt"]);
    const rt = options(change).find(o => o.id === "axillary-rt")!;
    expect(rt.argumentsFor).toEqual([]);
    expect(rt.uncertainties[0].ongoingTrials.sort()).toEqual(["NCT01901094", "NCT03513614"]);
    expect(g.gradeClaim(rt.uncertainties[0].claim).tier).toBe("untested");
  });

  it("keeps isolated cells distinct and requires verified B-51 criteria even in stage III", () => {
    expect(applies({ postNeoadjuvantPathNodes: ["ypN-itc"] })).toEqual(["review-itc"]);
    expect(applies({ baselineNodalStatus: ["cN2-3"] })).toEqual(["high-risk-pmrt"]);
    expect(applies({ baselineNodalStatus: ["cN2-3"], breastProcedure: ["conservation"] })).toEqual(["advanced-rni"]);
    expect(applies({ breastB51Criteria: ["outside"] })).not.toContain("omit-pmrt");
    expect(options({ breastB51Criteria: undefined }).find(o => o.id === "omit-pmrt")?.eligibility).toBe("undetermined");
    expect(applies({ clinicalStage: ["IV"] })).toEqual([]);
    expect(applies({ pathologicResponse: ["rcb-ii"], receptorStatus: ["triple-negative"] })).toContain("omit-pmrt");
  });

  it("requires intermediate-risk primary mastectomy for SUPREMO and additional pathology for the EBCTCG subgroup", () => {
    const surgery: Partial<Situation> = { phase: ["adjuvant-after-primary-surgery"], breastSupremoRisk: ["intermediate"] };
    expect(applies(surgery)).toEqual(["intermediate-pmrt"]);
    expect(applies({ ...surgery, axillaryNodes: ["1-3"], axillaryStagingMethod: ["alnd"] })).toContain("primary-node-positive-pmrt");
    expect(applies({ ...surgery, breastSupremoRisk: ["outside"] })).toEqual([]);
    expect(applies({ ...surgery, breastProcedure: ["conservation"] })).toEqual([]);
  });

  it("keeps false negatives, nonrandomised follow-up and upfront trials out of causal post-treatment comparisons", () => {
    for (const id of ["z1071", "sentina", "clip", "tad"]) expect(g.bindings.get("axrt-" + id)?.endpoint).toBe("false-negative-rate");
    for (const id of ["oma", "icaro", "barrio", "rapchem", "dbcg"]) {
      const grade = g.gradeClaim("axrt-" + id);
      expect(grade.basis).not.toBe("randomized");
      expect(grade.tier).not.toBe("high");
    }
    for (const id of ["senomac", "insema", "sound", "bsurg-z0011"]) {
      const c = g.claims.get(id.startsWith("bsurg") ? id : "axrt-" + id)!;
      expect(c.situation.phase).toEqual(["adjuvant-after-primary-surgery"]);
      expect(model.options.flatMap(o => o.argumentsFor.map(a => a.claim))).not.toContain(c.id);
    }
    expect(g.gradeClaim("axrt-b51").ledger.some(entry => entry.domain === "imprecision")).toBe(true);
    expect(g.gradeClaim("axrt-b51").tier).toBe("moderate");
    expect(g.gradeClaim("axrt-b51-application").tier).toBe("low");
    expect(g.defeatersOn("axrt-b51-application").map(d => d.id).sort()).toEqual([
      "axrt-limit-cells", "axrt-limit-stage", "axrt-limit-subtype-transfer",
    ]);
    for (const id of ["omit-rni", "omit-pmrt"]) {
      expect(model.options.find(o => o.id === id)?.argumentsAgainst.map(a => a.claim)).toContain("axrt-b51-application");
    }
    for (const id of ["ma20", "eortc", "dbcg"]) expect(g.shareCohort("axrt-nodes", "axrt-" + id)).toBe(true);
    expect(g.shareCohort("axrt-b51", "axrt-b51-tnbc")).toBe(true);
    expect(g.gradeClaim("axrt-b51-tnbc").tier).not.toBe("high");
    expect(g.shareCohort("axrt-supremo", "axrt-supremo-local")).toBe(true);
    expect(g.shareCohort("axrt-clip", "axrt-tad")).toBe(true);
  });
});
