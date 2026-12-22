import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { cutaneousSccMerkel } from "@/data/reasoning/cutaneous-scc-merkel";
import { graph } from "@/lib/graph";
import { evaluateDecision, optionSituations } from "./decision";
import { evaluateEligibilityLite } from "./eligibility";
import { contraindicationAlertsFor } from "./patient-safety";
import { compareOptions } from "./reasoner";
import type { Situation } from "./situation";

const g = argumentGraph();
const cscc = decisionModels.find(m => m.id === "cutaneous-scc-decision")!;
const merkel = decisionModels.find(m => m.id === "merkel-cell-decision")!;

const adjuvant: Situation = { cancer: "cutaneous-scc", csccSetting: ["high-risk-resected-irradiated"] };
const advanced: Situation = { cancer: "cutaneous-scc", csccSetting: ["recurrent-or-metastatic"] };
const firstLine: Situation = { cancer: "merkel-cell-carcinoma", mccSetting: ["metastatic"], mccPriorSystemic: ["none"] };
const afterChemo: Situation = { ...firstLine, mccPriorSystemic: ["chemotherapy"] };
const resected: Situation = { cancer: "merkel-cell-carcinoma", mccSetting: ["completely-resected"] };

function eligibility(model: typeof cscc, patient: Situation, id: string) {
  return evaluateDecision(g, model, patient).find(o => o.id === "csccm-" + id)?.eligibility;
}

function relation(model: typeof cscc, patient: Situation, a: string, b: string) {
  return compareOptions(g, model, patient).pairs.find(p =>
    (p.a === "csccm-" + a && p.b === "csccm-" + b) || (p.a === "csccm-" + b && p.b === "csccm-" + a))?.relation;
}

describe("Cutaneous squamous cell and Merkel cell carcinoma", () => {
  it("binds every result to a cohort of this slice and every current result to a claim or a defeater", () => {
    const cited = new Set([
      ...cutaneousSccMerkel.claims.flatMap(c => c.evidence?.flatMap(l => l.result ? [l.result] : []) ?? []),
      ...cutaneousSccMerkel.defeaters.flatMap(d => "result" in d.basis ? [d.basis.result] : []),
    ]);
    for (const { result } of cutaneousSccMerkel.bindings) {
      const found = g.results.get(result);
      expect(found, result).toBeDefined();
      expect(found?.result, result).toHaveProperty("cohort", expect.stringMatching(/^csccm-/));
      if (!g.supersededBy(result)) expect(cited.has(result), result).toBe(true);
    }
  });

const CSCCM_PAPER_TRIAL_IDS = [
  "keynote-629", "neoadjuvant-cemiplimab-cscc", "javelin-merkel-200", "keynote-017",
  "pod1um-201", "admec-o", "cemiplimab-kidney-transplant-cscc",
] as const;
const CSCCM_PAPER_IDS = [
  "paper-keynote-629-cscc-hughes-ann-oncol-2021",
  "paper-neoadjuvant-cemiplimab-cscc-follow-up-lancet-oncol-2023",
  "paper-neoadjuvant-cemiplimab-cscc-final-jco-2026",
  "paper-javelin-merkel-200-part-a-five-year-esmo-open-2021",
  "paper-javelin-merkel-200-part-b-first-line-jitc-2021",
  "paper-javelin-merkel-200-part-b-four-year-esmo-open-2024",
  "paper-keynote-017-merkel-two-year-jco-2019",
  "paper-pod1um-201-retifanlimab-merkel-jitc-2025",
  "paper-admec-o-adjuvant-nivolumab-merkel-lancet-2023",
  "paper-cemiplimab-kidney-transplant-cscc-hanna-jco-2024",
  "paper-ici-solid-organ-transplant-ipd-meta-analysis-jama-oncol-2025",
] as const;

  it("links every new paper from a trial", () => {
    for (const id of CSCCM_PAPER_IDS) {
      const paper = graph().must(id);
      expect(paper.kind, id).toBe("paper");
      const linked = CSCCM_PAPER_TRIAL_IDS.some(trialId =>
        (graph().get(trialId) as { keyPapers?: string[] } | undefined)?.keyPapers?.includes(paper.id));
      expect(linked, paper.id).toBe(true);
    }
  });

  it("replaces early figures with later ones", () => {
    expect(g.supersededBy("csccm-kn629-rm-orr-interim")).toBe("csccm-kn629-rm-orr");
    expect(g.supersededBy("csccm-neo-efs-12m")).toBe("csccm-neo-efs-54m");
    const trial = graph().get("keynote-017");
    if (trial?.kind !== "trial") throw new Error("Missing KEYNOTE-017");
    expect(trial.outcomes.map(o => o.arms[0].value)).toEqual([58, 16.8, 59.4]);
    expect(trial.outcomes[0].ci).toEqual([43.2, 71.8]);
    expect(trial.summary).toContain("31.8 months");
    expect(trial.summary).toContain("one treatment-related death");
  });

  it("carries each reported treatment-related death into the claim and the option's harms", () => {
    for (const [model, option, claim] of [
      [cscc, "csccm-cemiplimab-advanced", "csccm-emp-la-ae"],
      [merkel, "csccm-pembrolizumab-first-line", "csccm-kn17-ae"],
    ] as const) {
      const harm = model.options.find(o => o.id === option)?.argumentsAgainst.find(a => a.claim === claim);
      // Claims can print the count as a digit while the option spells it out.
      // Match exactly one, including the singular noun, on both surfaces.
      const oneDeath = /(?<![\w.,])(?:one|1) treatment-related death\b/;
      expect(g.claims.get(claim)?.statement, claim).toMatch(oneDeath);
      expect(harm?.summary, option).toMatch(oneDeath);
    }
  });

  it("excludes Bowen's disease from invasive cSCC options in both engines even with a matching setting", () => {
    expect(g.cancerParents.get("bowens-disease")).toBe("cutaneous-scc");
    for (const option of cscc.options) {
      const branches = optionSituations(option);
      for (const patient of [{ cancer: "bowens-disease" }, ...branches.map(b => ({ ...b, cancer: "bowens-disease" }))]) {
        const full = evaluateDecision(g, cscc, patient).find(o => o.id === option.id)!;
        const lite = evaluateEligibilityLite(branches, patient, g.cancerParents);
        expect(full.eligibility, option.id).toBe("ineligible");
        expect(lite, option.id).toEqual({ eligibility: full.eligibility, missingDimensions: [] });
      }
    }
    const invasive = { ...advanced, cancer: "advanced-cutaneous-scc" };
    const cem = cscc.options.find(o => o.id === "csccm-cemiplimab-advanced")!;
    expect(eligibility(cscc, invasive, "cemiplimab-advanced")).toBe("applies");
    expect(evaluateEligibilityLite(optionSituations(cem), invasive, g.cancerParents).eligibility).toBe("applies");
  });

  it("marks every single-arm efficacy claim with an open no-control defeater", () => {
    const open = new Set(cutaneousSccMerkel.defeaters.filter(d => d.status === "open").map(d => "claim" in d.target ? d.target.claim : ""));
    const single = cutaneousSccMerkel.claims.filter(c => c.evidence?.some(l => l.inference === "single-arm"));
    expect(single.length).toBeGreaterThan(0);
    for (const c of single) expect(open.has(c.id), c.id).toBe(true);
  });

  it("never lists one claim both for and against the same option", () => {
    for (const o of [...cscc.options, ...merkel.options]) {
      const against = new Set(o.argumentsAgainst.map(a => a.claim));
      expect(o.argumentsFor.filter(a => against.has(a.claim)), o.id).toEqual([]);
      expect(o.argumentsFor.length + o.argumentsAgainst.length, o.id).toBeGreaterThan(0);
    }
  });

  it("chooses options by the stage of care and earlier treatment", () => {
    expect(eligibility(cscc, adjuvant, "adjuvant-cemiplimab")).toBe("applies");
    expect(eligibility(cscc, adjuvant, "pembrolizumab-advanced")).toBe("ineligible");
    expect(eligibility(cscc, advanced, "cemiplimab-advanced")).toBe("applies");
    expect(eligibility(cscc, { cancer: "cutaneous-scc" }, "adjuvant-cemiplimab")).toBe("undetermined");
    expect(eligibility(merkel, firstLine, "retifanlimab-first-line")).toBe("applies");
    expect(eligibility(merkel, firstLine, "avelumab-after-chemotherapy")).toBe("ineligible");
    expect(eligibility(merkel, afterChemo, "avelumab-after-chemotherapy")).toBe("applies");
    expect(eligibility(merkel, resected, "adjuvant-nivolumab-merkel")).toBe("applies");
    expect(eligibility(merkel, resected, "avelumab-first-line")).toBe("ineligible");
    expect(eligibility(merkel, { cancer: "merkel-cell-carcinoma" }, "avelumab-first-line")).toBe("undetermined");
  });

  it("does not rank antibodies no trial compared", () => {
    expect(relation(cscc, advanced, "cemiplimab-advanced", "pembrolizumab-advanced")).toBe("incomparable");
    expect(relation(merkel, firstLine, "avelumab-first-line", "pembrolizumab-first-line")).toBe("incomparable");
    for (const id of ["csccm-no-cemiplimab-vs-pembrolizumab", "csccm-no-avelumab-vs-pembrolizumab", "csccm-adjuvant-merkel-pending"]) {
      expect(g.claims.get(id)?.kind, id).toBe("absence");
    }
    expect(g.claims.get("csccm-adjuvant-merkel-pending")?.searches.flatMap(s => s.ongoingTrials ?? [])).toContain("NCT03712605");
  });

  it("holds every option for a person with a solid-organ transplant or active autoimmune disease", () => {
    for (const history of ["solid-organ-transplant", "active-autoimmune-disease"]) {
      for (const [model, patient] of [[cscc, adjuvant], [cscc, advanced], [merkel, firstLine], [merkel, resected], [merkel, afterChemo]] as const) {
        const stated = { ...patient, immuneHistory: [history] } as Situation;
        const alerts = contraindicationAlertsFor(g, model, stated).filter(a => a.gate === "transplant-autoimmune");
        const applying = evaluateDecision(g, model, patient).filter(o => o.applies).map(o => o.id);
        expect(applying.length, model.id).toBeGreaterThan(0);
        for (const id of applying) expect(alerts.map(a => a.option), `${id} ${history}`).toContain(id);
      }
    }
  });
});
