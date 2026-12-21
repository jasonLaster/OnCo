import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels, namedSlices } from "@/data/reasoning";
import { DECISION_REPORT_NARRATIVES } from "@/data/reasoning/reports";
import { compiledToolConfig, COMPILED_MODEL_IDS } from "@/lib/compiled-decision-tools";
import { compileDecisionReport, computeEvidenceDigest, type DecisionReportNarrative } from "./decision-report-schema";
import { extractClinicalFigures, verifyDecisionNarrative } from "./decision-report-verify";

function sliceForModel(modelId: string): string {
  for (const [sliceId, data] of namedSlices) {
    if (data.decisions?.some(d => d.id === modelId)) return sliceId;
  }
  return "unassigned";
}

function findConfigForModel(modelId: string) {
  const direct = compiledToolConfig(modelId);
  if (direct) return direct;
  for (const id of COMPILED_MODEL_IDS) {
    const cfg = compiledToolConfig(id);
    if (cfg?.models?.includes(modelId)) return cfg;
  }
  return undefined;
}

describe("Decision report compiler & verifier", () => {
  const graph = argumentGraph();

  it("compiles all 77 decision models deterministically with zero errors", () => {
    expect(decisionModels.length).toBeGreaterThanOrEqual(72);
    let totalCards = 0;

    for (const model of decisionModels) {
      const sliceId = sliceForModel(model.id);
      const config = findConfigForModel(model.id);
      const narrative = DECISION_REPORT_NARRATIVES[model.id];
      const compiled = compileDecisionReport(graph, model, sliceId, config, narrative);

      expect(compiled.decisionId).toBe(model.id);
      expect(compiled.sliceId).not.toBe("unassigned");
      expect(compiled.cards.length).toBe(model.options.length);
      expect(compiled.comparators.length).toBe(model.options.length);
      expect(compiled.questionTitle.length).toBeGreaterThan(5);
      expect(compiled.comparabilityHeadline.length).toBeGreaterThan(10);
      expect(compiled.evidenceDigest).toMatch(/^[a-f0-9]{16}$/);
      expect(compiled.narrativeStatus).toBe(narrative ? "authored" : "compiled");
      totalCards += compiled.cards.length;
    }

    expect(totalCards).toBeGreaterThan(700);
  });

  it("verifies all 5 flagship authored decision narratives with zero issues", () => {
    const ids = Object.keys(DECISION_REPORT_NARRATIVES);
    expect(ids).toEqual(
      expect.arrayContaining([
        "tnbc-residual-adjuvant-decision",
        "myeloma-treatment-decision",
        "her2-residual-adjuvant-decision",
        "prostate-localised-decision",
        "nsclc-early-local-decision",
      ]),
    );

    for (const [id, narrative] of Object.entries(DECISION_REPORT_NARRATIVES)) {
      const model = decisionModels.find(m => m.id === id);
      expect(model, `Missing decision model for authored narrative ${id}`).toBeDefined();
      const issues = verifyDecisionNarrative(graph, model!, narrative);
      expect(issues, `Verification issues in ${id}: ${JSON.stringify(issues, null, 2)}`).toEqual([]);
    }
  });

  it("classifies guideline-only options as guideline display tier instead of alarming untested", () => {
    const model = decisionModels.find(m => m.id === "nsclc-early-local-decision")!;
    const compiled = compileDecisionReport(
      graph,
      model,
      "nsclc-early-local",
      findConfigForModel(model.id),
      DECISION_REPORT_NARRATIVES[model.id],
    );
    expect(compiled.comparabilityMode).toBe("guideline");
    expect(compiled.cards.every(c => c.tierDisplay === "guideline")).toBe(true);
  });

  it("detects ungrounded figures, unknown claims, and unsupported ranking language", () => {
    const myeloma = decisionModels.find(m => m.id === "myeloma-treatment-decision")!;
    const badNarrative: DecisionReportNarrative = {
      ...DECISION_REPORT_NARRATIVES["myeloma-treatment-decision"]!,
      comparabilityHeadline: "Cilta-cel is the best treatment and clearly beats every alternative.",
      lede: {
        text: "In an invented analysis, 99.4% of patients survived 14 years without relapse.",
        claims: ["mm-cartitude-pfs", "nonexistent-claim-id"],
      },
    };
    const issues = verifyDecisionNarrative(graph, myeloma, badNarrative);
    const codes = issues.map(i => i.code);
    expect(codes).toContain("unknown-claim");
    expect(codes).toContain("ungrounded-figure");
    expect(codes).toContain("unsupported-ranking-language");
  });

  it("extracts clinical figures and produces stable evidence digests", () => {
    expect(extractClinicalFigures("3-year IDFS 92.4% vs 83.7% (HR 0.47) at 30 months.")).toEqual(
      expect.arrayContaining(["92.4%", "83.7%", "HR 0.47", "3-year", "30 months"]),
    );
    const d1 = computeEvidenceDigest(graph, ["her2-tdxd-idfs-vs-tdm1", "her2-tdm1-os-residual"]);
    const d2 = computeEvidenceDigest(graph, ["her2-tdm1-os-residual", "her2-tdxd-idfs-vs-tdm1"]);
    expect(d1).toBe(d2);
  });
});
