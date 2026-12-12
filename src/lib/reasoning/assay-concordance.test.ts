import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { evaluateDecision, optionSituations } from "./decision";
import { DIMENSIONS, type AtomicValues, type Dimension, type Situation } from "./situation";
import { compareOptionsForBoard } from "./tumor-board";

const g = argumentGraph();
const branches = decisionModels.flatMap(model => model.options.flatMap(option =>
  optionSituations(option).map(patient => ({ model: { ...model, options: [option] }, option, patient }))));

function example(dimension: Dimension, value?: string) {
  const found = branches.find(({ patient }) => patient[dimension]?.some(v => !value || v === value));
  if (!found) throw new Error(`No decision branch for ${dimension} ${value ?? ""}`);
  const { model, option, patient } = found;
  const evaluate = (atoms: AtomicValues, facts: Situation = patient) => evaluateDecision(g, model, facts, { atoms })[0];
  const board = (facts: Situation, atoms?: AtomicValues) =>
    compareOptionsForBoard(g, model, facts, { atoms, priorDrugs: option.requiresPrior });
  return { patient, evaluate, board };
}

describe("HER2 IHC 2+ awaiting ISH", () => {
  const pending = { her2Ihc: "2+", her2Ish: "untested" };
  it.each(["receptorStatus", "gastricHer2", "biliaryHer2", "ovarianHer2", "her2Status"] as const)(
    "holds a provisional %s call on either the reflex state or the measurements alone", d => {
      const { patient, evaluate, board } = example(d);
      const flagged: Situation = { ...patient, her2Reflex: ["ihc-2-pending-ish"] };
      expect(evaluate({}, flagged).missingDimensions).toContain(d);
      expect(evaluate(pending).missingDimensions).toContain(d);
      for (const result of [board(flagged), board(patient, pending)]) {
        const [row] = result.options;
        expect(row.eligibility).toBe("undetermined");
        expect(row.caveats.find(c => c.kind === "her2-reflex")?.detail).toMatch(/in situ hybridisation.*ISH/);
        expect(result.unreadFacts.some(f => f.dimension === "her2Reflex")).toBe(false);
        expect(result.strata.flat()).not.toContain(row.id);
      }
      expect(evaluate({}).situationEligibility).toBe("applies");
    },
  );

  it("sets aside conflicting provisional calls before bridging HER2-low, then accepts a resolved result", () => {
    const { patient, board } = example("her2LowStatus", "her2-low");
    const provisional: Situation = { ...patient, receptorStatus: ["her2-positive"], her2Expression: ["zero"] };
    const [row] = board(provisional, pending).options;
    expect(row.eligibility).toBe("undetermined");
    expect(row.missingDimensions).toContain("her2LowStatus");
    const [resolved] = board(patient, { her2Ihc: "2+", her2Ish: "negative" }).options;
    expect(resolved.caveats.some(c => c.kind === "her2-reflex")).toBe(false);
    expect(resolved.missingDimensions).not.toContain("her2LowStatus");
  });

  it("does not hold a decision independent of HER2", () => {
    const { patient, board } = example("driverAlteration", "egfr-sensitizing");
    const [row] = board(patient, pending).options;
    expect(row.eligibility).toBe(board(patient).options[0].eligibility);
    expect(row.caveats.some(c => c.kind === "her2-reflex")).toBe(false);
  });
});

describe("MMR and MSI", () => {
  const { evaluate } = example("mismatchRepair", "deficient");
  it.each([
    { msiPcr: "high", msiNgs: "stable" },
    { msiPcr: "stable", msiNgs: "high", mmrIhc: "deficient" },
    { msiPcr: "MSI-H", msiNgs: "MSS", mmrIhc: "proficient" },
    { mmrIhc: "deficient", msiPcr: "stable" },
    { mmrIhc: "deficient", msiNgs: "stable" },
    { mmrIhc: "deficient", msi: "stable", msiMethod: "PCR" },
  ])("holds discordant results %j", atoms => {
    expect(evaluate(atoms)).toMatchObject({ situationEligibility: "undetermined", missingDimensions: ["mismatchRepair"] });
  });

  it("retains matching results across methods and synonymous calls", () => {
    expect(evaluate({ mmrIhc: "deficient", msi: "high", msiMethod: "NGS" }).situationEligibility).toBe("applies");
    expect(evaluate({ mmrIhc: "deficient", msiPcr: "MSI-H", msiNgs: "high" }).situationEligibility).toBe("applies");
  });
});

describe("DNA and RNA fusion calls", () => {
  it.each([
    ["driverAlteration", "alk-rearranged"],
    ["fgfr2Alteration", "fusion-or-rearrangement"],
    ["kmt2aNpm1Status", "kmt2a-rearranged"],
  ] as const)("checks both methods for %s", (dimension, value) => {
    const { evaluate } = example(dimension, value);
    for (const [fusionDna, fusionRna] of [["positive", "negative"], ["negative", "positive"], ["positive", "untested"]]) {
      expect(evaluate({ fusionDna, fusionRna })).toMatchObject({
        situationEligibility: "undetermined", missingDimensions: [dimension],
      });
    }
    expect(evaluate({ fusionDna: "positive", fusionRna: "positive" }).situationEligibility).toBe("applies");
  });

  it("preserves a non-fusion driver on the same panel", () => {
    const { evaluate } = example("driverAlteration", "egfr-sensitizing");
    expect(evaluate({ fusionDna: "positive", fusionRna: "negative" }).situationEligibility).toBe("applies");
  });
});

describe("BRCA specimen source", () => {
  it.each(["germlineBrca", "tumourBrca"] as const)("does not infer a branch's %s from the other specimen", d => {
    const gated = branches.filter(({ patient }) => patient[d]);
    expect(gated.length).toBeGreaterThan(0);
    for (const { model, option, patient } of gated) {
      // Isolate the branch. A different branch may independently accept the other specimen.
      const isolated = { ...model, options: [{ ...option, appliesTo: patient }] };
      const partial = { ...patient };
      delete partial[d];
      const other = d === "germlineBrca" ? "tumourBrca" : "germlineBrca";
      for (const value of DIMENSIONS[other]) {
        const [row] = evaluateDecision(g, isolated, { ...partial, [other]: [value] });
        expect(row.situationEligibility, option.id).toBe("undetermined");
        expect(row.missingDimensions, option.id).toContain(d);
      }
    }
  });

  it("keeps both independent ovarian olaparib routes and the general breast conservation route", () => {
    const solo = branches.filter(({ option }) => option.id === "ovarian-olaparib");
    expect(solo).toHaveLength(2);
    for (const { model, patient } of solo) {
      expect(evaluateDecision(g, model, patient)[0].situationEligibility).toBe("applies");
    }
    const general = branches.find(({ option, patient }) => option.id === "conserve-rt" && !patient.germlineBrca)!;
    expect(evaluateDecision(g, general.model, { ...general.patient, tumourBrca: ["mutated"] })[0].situationEligibility).toBe("applies");
  });
});
