import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { evaluateDecision } from "./decision";
import { evaluateEligibilityLite } from "./eligibility";
import { runTumorBoardStandalone } from "./eval-v4-tumor-board";
import type { Situation } from "./situation";
import { compareOptionsForBoard, minimalMissingDimensions, rechallengeWarnings, situationConflicts, validateTrajectory } from "./tumor-board";

// The ten probes sweep every model several times over; under load from other worktrees this can run long.
const SLOW_MS = Number(process.env.SLOW_TEST_MS ?? 120_000);
const g = argumentGraph();
const model = (id: string) => decisionModels.find(m => m.id === id)!;
const P = (s: Record<string, unknown>) => s as Situation;

describe("tumor board (Eval v4 axis B)", () => {
  it("passes all ten axis B probes", () => {
    const checks = runTumorBoardStandalone(g, decisionModels);
    expect(checks.map(c => c.id)).toHaveLength(10);
    for (const c of checks) expect(c.passed, `${c.id}: ${c.detail}`).toBe(true);
  }, SLOW_MS);

  it("never ranks an option whose prerequisite is missing, and ranks it once the history has it", () => {
    const m = model("metastatic-her2-decision");
    const p = P({ cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["IV"], phase: ["metastatic-later-line"], cnsMetastasisStatus: ["active-progressing"] });
    const thp = compareOptionsForBoard(g, m, p, { priorDrugs: ["trastuzumab", "pertuzumab", "docetaxel"] });
    expect(thp.prerequisiteUnmet).toContain("mher2-after-tdxd");
    expect(thp.strata.flat()).not.toContain("mher2-after-tdxd");
    const after = compareOptionsForBoard(g, m, p, { priorDrugs: ["trastuzumab", "pertuzumab", "docetaxel", "trastuzumab-emtansine", "trastuzumab-deruxtecan"] });
    expect(after.strata.flat()).toContain("mher2-after-tdxd");
    // Incomparable options share a stratum; nothing orders them.
    expect(after.strata.find(s => s.includes("mher2-tdxd-active"))).toContain("mher2-tucatinib-progressing");
  });

  it("leaves everything pending when the decisive test is missing, and names that test first", () => {
    const b = compareOptionsForBoard(g, model("metastatic-nsclc-1l-decision"), P({ cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-first-line"], pdl1TumourCells: ["50-or-more"] }));
    expect(b.strata).toEqual([]);
    expect(b.coverage).toBe("partial");
    expect(b.nextTests[0].dimension).toBe("driverAlteration");
  });

  it("names the smallest set of tests, in the engine and in the browser mirror alike", () => {
    const m = model("metastatic-tnbc-sequencing-decision");
    const p = P({ cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["IV"], pdl1Cps: ["below-10"] });
    const sg = m.options.find(o => o.id === "mtnbc-first-sg")!;
    expect(evaluateDecision(g, m, p).find(o => o.id === sg.id)!.missingDimensions).toEqual(["phase"]);
    expect(minimalMissingDimensions(sg.appliesTo, p, g.cancerParents)).toEqual(["phase"]);
    expect(evaluateEligibilityLite(Array.isArray(sg.appliesTo) ? sg.appliesTo : [sg.appliesTo], p, g.cancerParents).missingDimensions).toEqual(["phase"]);
  });

  it("warns on rechallenge by drug and by class, says when the interval is unknown, and is silent otherwise", () => {
    const m = model("metastatic-hrpos-sequencing-decision");
    expect(rechallengeWarnings(g, m, "mhrpos-first-abemaciclib", ["abemaciclib"], [], "on-treatment").map(w => [w.relation, w.status])).toEqual([["same-drug", "warning"]]);
    expect(rechallengeWarnings(g, m, "mhrpos-first-ribociclib", ["abemaciclib"]).map(w => [w.relation, w.status])).toEqual([["same-class", "undetermined"]]);
    expect(rechallengeWarnings(g, m, "mhrpos-first-abemaciclib", ["capecitabine"], [], "on-treatment")).toEqual([]);
  });

  it("rejects an impossible patient and evaluates its possible neighbour", () => {
    const m = model("tnbc-residual-adjuvant-decision");
    const bad = P({ cancer: "breast-cancer", pathologicResponse: ["pcr"], residualNodes: ["ypn-positive"] });
    expect(situationConflicts(bad, g.cancerParents).map(c => c.rule)).toEqual(["pcr-is-node-negative"]);
    expect(compareOptionsForBoard(g, m, bad).rejected).toBe(true);
    expect(compareOptionsForBoard(g, m, P({ ...bad, residualNodes: ["ypn0", "ypn-positive"] })).rejected).toBe(false);
  });

  it("follows a patient across models and rejects a history that contradicts a later step", () => {
    const steps = [
      { model: model("prostate-localised-decision"), patient: P({ cancer: "prostate", prostateCpg: ["4"], radicalTreatment: ["considering"] }), option: "opt-prostate-ebrt-high", outcome: "relapsed" as const },
      { model: model("metastatic-prostate-decision"), patient: P({ cancer: "prostate", prostateDiseaseState: ["mhspc"] }), option: "mprost-adt-abiraterone", outcome: "progressed" as const },
      { model: model("metastatic-prostate-decision"), patient: P({ cancer: "prostate", prostateDiseaseState: ["mcrpc"], priorArpi: ["given"], priorTaxane: ["not-given"], psmaPet: ["positive"] }), option: "mprost-lu-psma-before-taxane" },
    ];
    expect(validateTrajectory(g, steps, []).valid).toBe(true);
    const contradicted = validateTrajectory(g, [steps[0], steps[1], { ...steps[2], patient: P({ ...steps[2].patient, priorArpi: ["not-given"] }) }], []);
    expect(contradicted.valid).toBe(false);
    expect(contradicted.issues.map(i => i.kind)).toContain("derived-contradiction");
  });
});
