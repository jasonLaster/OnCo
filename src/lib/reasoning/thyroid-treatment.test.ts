import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { thyroidTreatment } from "@/data/reasoning/thyroid-treatment";
import { graph } from "@/lib/graph";
import { evaluateDecision } from "./decision";
import { compareOptions } from "./reasoner";
import type { Situation } from "./situation";

const g = argumentGraph();
const model = decisionModels.find(m => m.id === "thyroid-treatment-decision")!;

const lowRisk: Situation = {
  cancer: "papillary-thyroid-cancer", thyroidSurgery: ["total-thyroidectomy"], phase: ["adjuvant-after-primary-surgery"],
  dtcPathT: ["t1b"], dtcNodes: ["n0-or-nx"],
};
const refractory: Situation = {
  cancer: "follicular-thyroid-cancer", raiRefractory: ["refractory"], thyroidDiseaseCourse: ["progressive-or-symptomatic"],
  thyroidPriorTki: ["none"],
};
const medullary: Situation = { cancer: "medullary-thyroid-cancer", thyroidDiseaseCourse: ["progressive-or-symptomatic"] };
const retMutant: Situation = { ...medullary, mtcRetStatus: ["ret-mutant"], thyroidPriorTki: ["none"] };

function option(patient: Situation, id: string) {
  return evaluateDecision(g, model, patient).find(o => o.id === "thy-" + id);
}

function pair(patient: Situation, a: string, b: string) {
  return compareOptions(g, model, patient).pairs.find(p =>
    (p.a === "thy-" + a && p.b === "thy-" + b) || (p.a === "thy-" + b && p.b === "thy-" + a));
}

describe("Differentiated and medullary thyroid cancer", () => {
  it("binds every result to a cohort of this slice and every current result to a claim or a defeater", () => {
    const cited = new Set([
      ...thyroidTreatment.claims.flatMap(c => c.evidence?.flatMap(l => l.result ? [l.result] : []) ?? []),
      ...thyroidTreatment.defeaters.flatMap(d => "result" in d.basis ? [d.basis.result] : []),
    ]);
    for (const { result } of thyroidTreatment.bindings) {
      const found = g.results.get(result);
      expect(found, result).toBeDefined();
      expect(found?.result, result).toHaveProperty("cohort", expect.stringMatching(/^thy-/));
      if (!g.supersededBy(result)) expect(cited.has(result), result).toBe(true);
    }
  });

const THYROID_PAPER_IDS = [
  "paper-estimabl2-five-year-lancet-diabetes-endocrinol-2025",
  "paper-hilo-nejm-2012",
  "paper-hilo-long-term-lancet-diabetes-endocrinol-2019",
  "paper-ion-lancet-2025",
  "paper-cosmic-311-lancet-oncol-2021",
  "paper-cosmic-311-updated-cancer-2022",
  "paper-exam-final-os-ann-oncol-2017",
  "paper-select-age-subgroup-jco-2017",
  "paper-libretto-531-tolerability-thyroid-2025",
] as const;

  it("links every new paper from its trial", () => {
    for (const id of THYROID_PAPER_IDS) {
      const paper = graph().must(id);
      expect(paper.kind, id).toBe("paper");
      if (paper.kind !== "paper") continue;
      const linked = (paper.trials ?? []).some(trialId => (graph().get(trialId) as { keyPapers?: string[] } | undefined)?.keyPapers?.includes(paper.id));
      expect(linked, paper.id).toBe(true);
    }
  });

  it("cites the extended COSMIC-311 data cut and keeps the interim one as superseded", () => {
    expect(g.supersededBy("thy-cosmic-pfs-interim-hr")).toBe("thy-cosmic-pfs-hr");
    expect(g.supersededBy("thy-cosmic-pfs-interim-median")).toBe("thy-cosmic-pfs-median");
    expect(g.supersededBy("thy-cosmic-grade34-interim")).toBe("thy-cosmic-grade34");
    const lines = thyroidTreatment.claims.find(c => c.id === "thy-cosmic-pfs")?.evidence?.map(l => l.result);
    expect(lines).toEqual(["thy-cosmic-pfs-hr", "thy-cosmic-pfs-median"]);
  });

  it("compares no radioiodine with ablation head to head only for low-risk disease", () => {
    expect(option(lowRisk, "no-radioiodine")?.eligibility).toBe("applies");
    expect(pair(lowRisk, "no-radioiodine", "low-activity-radioiodine")?.relation).toBe("head-to-head");
    expect(option({ ...lowRisk, dtcPathT: ["t3"] }, "no-radioiodine")?.eligibility).toBe("ineligible");
    expect(option({ ...lowRisk, dtcNodes: ["n1a"] }, "no-radioiodine")?.eligibility).toBe("ineligible");
    expect(option({ ...lowRisk, thyroidSurgery: ["lobectomy"] }, "no-radioiodine")?.eligibility).toBe("ineligible");
    expect(option({ cancer: "medullary-thyroid-cancer" }, "no-radioiodine")?.eligibility).toBe("ineligible");
  });

  it("declines to rank lenvatinib against sorafenib and records the missing comparison", () => {
    expect(pair(refractory, "lenvatinib", "sorafenib")?.relation).toBe("incomparable");
    expect(option(refractory, "lenvatinib")?.uncertainties.map(u => u.claim)).toContain("thy-no-lenvatinib-vs-sorafenib");
    expect(g.claims.get("thy-no-lenvatinib-vs-sorafenib")?.kind).toBe("absence");
    expect(option(refractory, "cabozantinib-after-vegfr")?.eligibility).toBe("ineligible");
    expect(option({ ...refractory, thyroidPriorTki: ["given"] }, "cabozantinib-after-vegfr")?.eligibility).toBe("applies");
    expect(option({ ...refractory, thyroidPriorTki: ["given"] }, "sorafenib")?.eligibility).toBe("ineligible");
  });

  it("requires a RET result for selpercatinib and compares it head to head with the multikinase inhibitors", () => {
    expect(option(medullary, "selpercatinib")?.eligibility).toBe("undetermined");
    expect(option(medullary, "selpercatinib")?.missingDimensions).toEqual(["mtcRetStatus"]);
    expect(option(medullary, "cabozantinib-or-vandetanib")?.eligibility).toBe("applies");
    expect(option({ ...medullary, mtcRetStatus: ["no-ret-mutation"] }, "selpercatinib")?.eligibility).toBe("ineligible");
    const head = pair(retMutant, "selpercatinib", "cabozantinib-or-vandetanib");
    expect(head?.relation).toBe("head-to-head");
    expect(head?.favours).toEqual(["thy-selpercatinib"]);
    expect(option(retMutant, "selpercatinib")?.uncertainties.map(u => u.claim)).toContain("thy-no-after-selpercatinib");
  });

  it("keeps uncontrolled estimates, attribution and the broader ZETA population explicit", () => {
    for (const name of ["orr-naive", "pfs-pretreated", "hypertension", "qt"]) {
      const id = "thy-l001-" + name;
      expect(g.defeatersOn(id), id).toContainEqual(expect.objectContaining({
        status: "open", id: id + "-no-control", basis: { result: id },
      }));
    }
    expect(g.defeatersOn("thy-select-drug-deaths")).toContainEqual(expect.objectContaining({ id: "thy-select-death-attribution" }));
    expect(g.defeatersOn("thy-zeta-pfs")).toContainEqual(expect.objectContaining({ id: "thy-zeta-progression-not-required" }));
  });

  it("keeps the anaplastic label separate from differentiated and medullary options", () => {
    const patient = { cancer: "anaplastic-thyroid-cancer" };
    expect(evaluateDecision(g, model, patient).every(o => o.eligibility === "ineligible")).toBe(true);
    expect(g.claims.get("thy-anaplastic-braf-v600e")).toMatchObject({
      situation: patient, intervention: ["dabrafenib", "trametinib"],
      evidence: [{ inference: "regulatory", quote: { text: expect.stringContaining("BRAF V600E") } }],
    });
  });

  it("keeps single-arm and label-only evidence marked as such", () => {
    for (const id of ["thy-l001-orr-naive", "thy-l001-orr-pretreated", "thy-l001-pfs-pretreated"]) {
      expect(g.claims.get(id)?.evidence[0].inference, id).toBe("single-arm");
      expect(g.claims.get(id)?.comparator, id).toEqual([]);
    }
    expect(g.claims.get("thy-vandetanib-boxed-qt")?.evidence[0].inference).toBe("regulatory");
  });
});
