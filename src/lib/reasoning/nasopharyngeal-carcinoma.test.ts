import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { nasopharyngealCarcinoma } from "@/data/reasoning/nasopharyngeal-carcinoma";
import { graph } from "@/lib/graph";
import { evaluateDecision } from "./decision";
import { compareOptions } from "./reasoner";
import type { Situation } from "./situation";

const g = argumentGraph();
const model = decisionModels.find(m => m.id === "nasopharyngeal-carcinoma-decision")!;

const curative: Situation = { cancer: "nasopharyngeal", npcSetting: ["locoregionally-advanced-untreated"], npcRiskGroup: ["n2-3-or-t4n1"] };
const adjuvant: Situation = { ...curative, npcSetting: ["after-induction-chemoradiotherapy"] };
const firstLine: Situation = { cancer: "nasopharyngeal", npcSetting: ["recurrent-or-metastatic"], npcPriorSystemic: ["none"], npcPriorPd1: ["none"] };
const later: Situation = { ...firstLine, npcPriorSystemic: ["platinum"] };

const eligibility = (patient: Situation, id: string) => evaluateDecision(g, model, patient).find(o => o.id === "npc-" + id)?.eligibility;
const relation = (patient: Situation, a: string, b: string) => compareOptions(g, model, patient).pairs.find(p =>
  (p.a === "npc-" + a && p.b === "npc-" + b) || (p.a === "npc-" + b && p.b === "npc-" + a))?.relation;

describe("Nasopharyngeal carcinoma", () => {
  it("binds every result to a cohort of this slice and every current result to a claim or a defeater", () => {
    const cited = new Set([
      ...nasopharyngealCarcinoma.claims.flatMap(c => c.evidence?.flatMap(l => l.result ? [l.result] : []) ?? []),
      ...nasopharyngealCarcinoma.defeaters.flatMap(d => "result" in d.basis ? [d.basis.result] : []),
    ]);
    for (const { result } of nasopharyngealCarcinoma.bindings) {
      const found = g.results.get(result);
      expect(found, result).toBeDefined();
      expect(found?.result, result).toHaveProperty("cohort", expect.stringMatching(/^npc-/));
      if (!g.supersededBy(result)) expect(cited.has(result), result).toBe(true);
    }
  });

const NPC_PAPER_IDS = [
  "paper-gemcitabine-cisplatin-induction-final-survival-npc-jco-2022",
  "paper-dipper-adjuvant-camrelizumab-npc-jama-2025",
  "paper-gem20110714-final-survival-npc-jco-2021",
  "paper-captain-1st-five-year-survival-npc-jama-oncol-2026",
  "paper-rationale-309-tislelizumab-npc-cancer-cell-2023",
  "paper-rationale-309-three-year-npc-jama-oncol-2026",
  "paper-keynote-122-pembrolizumab-npc-ann-oncol-2023",
  "paper-polaris-02-toripalimab-npc-jco-2021",
] as const;

  it("links every new paper from a trial", () => {
    for (const id of NPC_PAPER_IDS) {
      const paper = graph().must(id);
      expect(paper.kind, id).toBe("paper");
      const linked = graph().kind("trial").some(t => t.keyPapers?.includes(paper.id));
      expect(linked, paper.id).toBe(true);
    }
  });

  it("replaces early figures with later ones", () => {
    expect(g.supersededBy("npc-gem2012-os-early-hr")).toBe("npc-gem2012-os-hr");
    expect(g.supersededBy("npc-jup-pfs-early-hr")).toBe("npc-jup-pfs-hr");
    expect(g.supersededBy("npc-jup-os-early-hr")).toBe("npc-jup-os-hr");
    expect(g.supersededBy("npc-r309-pfs-early-hr")).toBe("npc-r309-pfs-hr");
  });

  it("marks every single-arm claim with an open no-control defeater", () => {
    const open = new Set(nasopharyngealCarcinoma.defeaters.filter(d => d.status === "open").map(d => "claim" in d.target ? d.target.claim : ""));
    const single = nasopharyngealCarcinoma.claims.filter(c => c.evidence?.some(l => l.inference === "single-arm"));
    expect(single.length).toBe(3);
    for (const c of single) expect(open.has(c.id), c.id).toBe(true);
  });

  it("keeps survival and setting doubts open on the two curative antibody trials", () => {
    const options = evaluateDecision(g, model, curative).concat(evaluateDecision(g, model, adjuvant));
    for (const [option, doubts] of [["sintilimab-curative", ["cont-survival", "cont-setting"]], ["camrelizumab-adjuvant", ["dipper-survival", "dipper-setting"]]] as const) {
      const found = options.find(o => o.id === "npc-" + option)!;
      for (const d of doubts) expect(found.openDefeaters, option).toContain("npc-" + d);
    }
  });

  it("gives every option an explicit drug", () => {
    for (const o of model.options) expect(o.intervention.filter(x => typeof x === "string").length, o.id).toBeGreaterThan(0);
  });

  it("chooses options by the stage of care and earlier treatment", () => {
    expect(eligibility(curative, "gp-induction")).toBe("applies");
    expect(eligibility(curative, "sintilimab-curative")).toBe("applies");
    expect(eligibility(curative, "camrelizumab-adjuvant")).toBe("ineligible");
    expect(eligibility(adjuvant, "camrelizumab-adjuvant")).toBe("applies");
    expect(eligibility(firstLine, "toripalimab-gp")).toBe("applies");
    expect(eligibility(firstLine, "pembrolizumab-later")).toBe("ineligible");
    expect(eligibility(later, "pembrolizumab-later")).toBe("applies");
    expect(eligibility(later, "toripalimab-gp")).toBe("ineligible");
    expect(eligibility({ ...firstLine, npcPriorPd1: ["given"] }, "toripalimab-gp")).toBe("ineligible");
    expect(eligibility({ ...firstLine, npcPriorPd1: ["given"] }, "gp-first-line")).toBe("applies");
    expect(eligibility({ cancer: "nasopharyngeal" }, "toripalimab-gp")).toBe("undetermined");
  });

  it("does not rank antibodies or timings no trial compared", () => {
    expect(relation(firstLine, "toripalimab-gp", "camrelizumab-gp")).toBe("incomparable");
    expect(relation(firstLine, "toripalimab-gp", "tislelizumab-gp")).toBe("incomparable");
    expect(relation(firstLine, "camrelizumab-gp", "tislelizumab-gp")).toBe("incomparable");
    for (const id of ["npc-no-first-line-antibody-comparison", "npc-no-sintilimab-vs-adjuvant-camrelizumab"]) {
      expect(g.claims.get(id)?.kind, id).toBe("absence");
    }
  });
});
