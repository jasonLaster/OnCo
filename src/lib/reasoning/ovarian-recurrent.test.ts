import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { ovarianRecurrent } from "@/data/reasoning/ovarian-recurrent";
import { afterBev, frHigh, parpNaive, rechallenge, resistant, sensitive } from "@/data/reasoning/ovarian-recurrent/situations";
import { compiledToolConfig } from "@/lib/compiled-decision-tools";
import { toolById } from "@/lib/decision-tools";
import { graph } from "@/lib/graph";
import { evaluateDecision } from "./decision";
import { compileDecisionModelToTool, situationFor } from "./decision-compiler";
import { compareOptions } from "./reasoner";
import type { Situation } from "./situation";

const g = argumentGraph();
const model = decisionModels.find(m => m.id === "ovarian-recurrent-decision")!;

function option(patient: Situation, id: string) {
  return evaluateDecision(g, model, patient).find(o => o.id === "ovrec-" + id);
}

describe("Recurrent and platinum-resistant ovarian cancer", () => {
  it("binds every result to a cohort of this slice and every cited result to a claim or a defeater", () => {
    const cited = new Set([
      ...ovarianRecurrent.claims.flatMap(c => c.evidence?.flatMap(l => l.result ? [l.result] : []) ?? []),
      ...ovarianRecurrent.defeaters.flatMap(d => "result" in d.basis ? [d.basis.result] : []),
    ]);
    for (const { result } of ovarianRecurrent.bindings) {
      const found = g.results.get(result);
      expect(found, result).toBeDefined();
      expect(found?.result, result).toHaveProperty("cohort", expect.stringMatching(/^ovrec-/));
      // An earlier data cut is kept so the later one can supersede it, and is cited by no head claim.
      if (!g.supersededBy(result)) expect(cited.has(result), result).toBe(true);
    }
  });

const OVARIAN_RECURRENT_PAPER_IDS = [
  "paper-oceans-bevacizumab-jco-2012", "paper-oceans-final-os-gynecol-oncol-2015",
  "paper-gog0213-bevacizumab-lancet-oncol-2017", "paper-gog0213-secondary-cytoreduction-nejm-2019",
  "paper-solo2-olaparib-tablets-lancet-oncol-2017", "paper-solo2-final-os-lancet-oncol-2021",
  "paper-ariel3-rucaparib-lancet-2017", "paper-nova-survival-gynecol-oncol-2025",
  "paper-oreo-olaparib-rechallenge-ann-oncol-2023", "paper-ariel4-rucaparib-chemotherapy-lancet-oncol-2022",
  "paper-ariel4-final-os-lancet-oncol-2025", "paper-rosella-final-os-lancet-2026",
  "paper-destiny-pantumor02-gynecologic-jgo-2026",
] as const;

  it("links every new paper from a trial or from the platinum-sensitive cancer page", () => {
    for (const id of OVARIAN_RECURRENT_PAPER_IDS) {
      const paper = graph().must(id);
      expect(paper.kind, id).toBe("paper");
      if (paper.kind !== "paper") continue;
      const linked = [...(paper.trials ?? []), "platinum-sensitive-ovarian-cancer"]
        .some(targetId => (graph().get(targetId) as { keyPapers?: string[] } | undefined)?.keyPapers?.includes(paper.id));
      expect(linked, paper.id).toBe(true);
    }
  });

  it("applies mirvetuximab only to folate receptor alpha-high disease and relacorilant only after bevacizumab", () => {
    expect(option(frHigh, "mirvetuximab-soravtansine")?.eligibility).toBe("applies");
    expect(option({ ...frHigh, folateReceptorAlpha: ["not-high"] }, "mirvetuximab-soravtansine")?.eligibility).toBe("ineligible");
    expect(option({ ...resistant, ovarianGrade: ["high-grade"] }, "mirvetuximab-soravtansine")?.eligibility).toBe("undetermined");
    expect(option(afterBev, "relacorilant-nab-paclitaxel")?.eligibility).toBe("applies");
    expect(option({ ...resistant, priorBevacizumab: ["not-given"] }, "relacorilant-nab-paclitaxel")?.eligibility).toBe("ineligible");
    expect(option(sensitive, "mirvetuximab-soravtansine")?.eligibility).toBe("ineligible");
  });

  it("declines to rank mirvetuximab against relacorilant and records the missing comparison", () => {
    const { pairs } = compareOptions(g, model, { ...afterBev, ovarianGrade: ["high-grade"], folateReceptorAlpha: ["high"] });
    expect(pairs).toContainEqual(expect.objectContaining({
      a: "ovrec-mirvetuximab-soravtansine", b: "ovrec-relacorilant-nab-paclitaxel", relation: "incomparable",
    }));
    expect(option(frHigh, "mirvetuximab-soravtansine")?.uncertainties.map(u => u.claim))
      .toEqual(expect.arrayContaining(["ovrec-no-mirv-vs-relacorilant"]));
    expect(g.claims.get("ovrec-no-mirv-vs-relacorilant")?.kind).toBe("absence");
  });

  it("cites only the final ROSELLA survival cut and keeps the interim cut as superseded", () => {
    expect(g.supersededBy("ovrec-rosella-os-interim-hr")).toBe("ovrec-rosella-os-final-hr");
    expect(g.supersededBy("ovrec-rosella-os-interim-median")).toBe("ovrec-rosella-os-final-median");
    const lines = ovarianRecurrent.claims.find(c => c.id === "ovrec-rosella-os")?.evidence?.map(l => l.result);
    expect(lines).not.toContain("ovrec-rosella-os-interim-hr");
  });

  it("states the surgery conflict from both sides and does not rank the two trials", () => {
    expect(g.defeatersOn("ovrec-desktop3-os").map(d => d.id)).toContain("ovrec-desktop3-selection");
    expect(g.defeatersOn("ovrec-gog213-surgery-os").map(d => d.id)).toContain("ovrec-gog213-surgery-selection");
    expect(g.claims.get("ovrec-surgery-conflict")?.kind).toBe("translation");
  });

  it("separates PARP inhibitor retreatment from first maintenance and records the missing survival result", () => {
    const firstMaintenance: Situation = { ...parpNaive, platinumResponse: ["complete-or-partial"], tumourBrca: ["mutated"] };
    expect(option(firstMaintenance, "parp-maintenance")?.eligibility).toBe("applies");
    expect(option(firstMaintenance, "olaparib-retreatment")?.eligibility).toBe("ineligible");
    expect(option(rechallenge, "olaparib-retreatment")?.eligibility).toBe("applies");
    expect(option(rechallenge, "parp-maintenance")?.eligibility).toBe("ineligible");
    expect(option(rechallenge, "olaparib-retreatment")?.uncertainties.map(u => u.claim)).toEqual(["ovrec-no-parp-rechallenge-os"]);
  });

  it("asks platinum response on the ovarian-recurrent aid and supports BRCA-split maintenance gates", () => {
    const config = compiledToolConfig("ovarian-recurrent-decision")!;
    const responseQ = config.questions.find(q => q.id === "response");
    expect(responseQ).toBeDefined();
    expect(responseQ!.options.map(o => o.value)).toEqual(["response", "clear", "stable", "progressed", "unknown"]);

    const baseAnswers = {
      platinum: "sensitive",
      response: "response",
      grade: "high-grade",
      folr1: "unknown",
      bev: "not-given",
      parp: "naive",
      brca: "mutated",
      her2: "unknown",
    };
    expect(situationFor(model, config.questions, baseAnswers)).toMatchObject({
      cancer: "platinum-sensitive-ovarian-cancer",
      platinumResponse: ["complete-or-partial"],
      priorParpInhibitor: ["naive"],
      tumourBrca: ["mutated"],
    });
    expect(situationFor(model, config.questions, { ...baseAnswers, response: "progressed" })).toMatchObject({
      platinumResponse: ["progressed"],
    });
    expect(situationFor(model, config.questions, { ...baseAnswers, response: "unknown" })).not.toHaveProperty("platinumResponse");

    // Current Edition 79 aid compiles and evaluates cleanly with the new question.
    const liveTool = toolById("ovarian-recurrent-decision")!;
    expect(liveTool.decide(baseAnswers)).toContain("ovrec-parp-maintenance");

    // Synthetic Edition 80 model: BRCA-mutated + BRCA-wild-type PARP maintenance gated on platinumResponse.
    const parpOpt = model.options.find(o => o.id === "ovrec-parp-maintenance")!;
    const ed80Model = {
      ...model,
      options: [
        ...model.options.filter(o => o.id !== "ovrec-parp-maintenance"),
        {
          ...parpOpt,
          appliesTo: {
            cancer: "platinum-sensitive-ovarian-cancer",
            priorParpInhibitor: ["naive" as const],
            platinumResponse: ["complete-or-partial" as const],
            tumourBrca: ["mutated" as const],
          },
        },
        {
          ...parpOpt,
          id: "ovrec-parp-maintenance-brca-wild-type",
          label: "PARP inhibitor maintenance after platinum response, no BRCA mutation, no earlier PARP inhibitor",
          appliesTo: {
            cancer: "platinum-sensitive-ovarian-cancer",
            priorParpInhibitor: ["naive" as const],
            platinumResponse: ["complete-or-partial" as const],
            tumourBrca: ["wild-type" as const],
          },
        },
      ],
    };
    const ed80Tool = compileDecisionModelToTool(g, ed80Model, config);
    expect(ed80Tool.decide(baseAnswers)).toContain("ovrec-parp-maintenance");
    expect(ed80Tool.decide(baseAnswers)).not.toContain("ovrec-parp-maintenance-brca-wild-type");
    expect(ed80Tool.compiled!.status(baseAnswers)["ovrec-parp-maintenance"]?.eligibility).toBe("applies");
    expect(ed80Tool.compiled!.status(baseAnswers)["ovrec-parp-maintenance-brca-wild-type"]).toBeUndefined();
    const wt = { ...baseAnswers, brca: "wild-type" };
    expect(ed80Tool.decide(wt)).toContain("ovrec-parp-maintenance-brca-wild-type");
    expect(ed80Tool.decide(wt)).not.toContain("ovrec-parp-maintenance");
    expect(ed80Tool.compiled!.status(wt)["ovrec-parp-maintenance-brca-wild-type"]?.eligibility).toBe("applies");
    expect(ed80Tool.compiled!.status(wt)["ovrec-parp-maintenance"]).toBeUndefined();
    const progressed = { ...baseAnswers, response: "progressed" };
    expect(ed80Tool.decide(progressed)).not.toContain("ovrec-parp-maintenance");
    expect(ed80Tool.decide(progressed)).not.toContain("ovrec-parp-maintenance-brca-wild-type");
    const unknownResponse = { ...baseAnswers, response: "unknown" };
    expect(ed80Tool.compiled!.status(unknownResponse)["ovrec-parp-maintenance"]).toMatchObject({
      eligibility: "undetermined",
      dependsOn: ["Response to platinum chemotherapy"],
    });
  });

  it("keeps single-arm evidence for the two antibody-drug conjugates marked as uncontrolled", () => {
    for (const id of ["ovrec-soraya-orr", "ovrec-dpt02-ovarian-orr", "ovrec-dpt02-ovarian-ihc3-orr"]) {
      expect(g.claims.get(id)?.evidence[0].inference, id).toBe("single-arm");
      expect(g.claims.get(id)?.comparator, id).toEqual([]);
    }
    expect(g.claims.get("ovrec-mirasol-ocular")?.kind).toBe("safety");
  });
});
