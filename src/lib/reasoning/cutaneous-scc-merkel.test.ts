import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { cutaneousSccMerkel } from "@/data/reasoning/cutaneous-scc-merkel";
import skinPapers from "@/data/spikes/cutaneous-scc-merkel-papers";
import { graph } from "@/lib/graph";
import { evaluateDecision } from "./decision";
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

  it("links every new paper from a trial", () => {
    for (const paper of skinPapers.entities) {
      const linked = (skinPapers.supplements ?? []).some(s =>
        (s.keyPapers as string[]).includes(paper.id!) && (graph().get(s.id) as { keyPapers?: string[] } | undefined)?.keyPapers?.includes(paper.id!));
      expect(linked, paper.id).toBe(true);
    }
  });

  it("replaces early figures with later ones", () => {
    expect(g.supersededBy("csccm-kn629-rm-orr-interim")).toBe("csccm-kn629-rm-orr");
    expect(g.supersededBy("csccm-neo-efs-12m")).toBe("csccm-neo-efs-54m");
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
