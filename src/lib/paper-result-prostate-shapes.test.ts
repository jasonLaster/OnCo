import { describe, expect, it } from "vitest";
import { numericText, PaperResultSchema, unsourcedNumbers } from "./paper-result";

/** The shapes the prostate full texts asked for, each with what it refuses. Synthetic fixtures. */
const source = { section: "full-text" as const, text: "illustrative" };
const clinical = { endpoint: "Endpoint", population: "Population", groupBasis: "assigned-treatment" as const, source };
const ok = (r: unknown) => PaperResultSchema.safeParse(r).success;

describe("patient-reported, restricted-mean, one-sided and reader-range results", () => {
  it("preserves a lower bound on a reported interaction p-value", () => {
    const result = {
      ...clinical,
      kind: "interaction-test",
      contrast: "MRI versus CT guidance",
      modifier: "Baseline prostate volume",
      hypothesisTest: { pValue: 0.1, relation: "greater-than" },
    };
    expect(PaperResultSchema.parse(result)).toMatchObject({ hypothesisTest: { pValue: 0.1, relation: "greater-than" } });
    expect(ok({ ...result, hypothesisTest: { pValue: 1.1, relation: "greater-than" } })).toBe(false);
  });

  it("names the questionnaire and the change it counted", () => {
    const r = {
      ...clinical, kind: "median-time-to-event", unit: "months", groups: [{ group: "A", median: 5.7 }, { group: "B", median: 2.2 }],
      patientReported: { instrument: "FACT-P", higherIsBetter: true, meaningfulChange: { points: 10, direction: "deterioration" } },
    };
    expect(ok(r)).toBe(true);
    expect(ok({ ...r, patientReported: { domain: "pain" } })).toBe(false);
    expect(ok({ ...r, patientReported: { instrument: "FACT-P", meaningfulChange: { points: 0, direction: "deterioration" } } })).toBe(false);
  });

  it("keeps a restricted mean inside its horizon", () => {
    const r = { ...clinical, kind: "restricted-mean-time", restriction: { value: 59, unit: "months" }, groups: [{ group: "A", mean: 21.4 }, { group: "B", mean: 26.2 }] };
    expect(ok(r)).toBe(true);
    expect(ok({ ...r, restriction: { value: 24, unit: "months" } })).toBe(false);
  });

  it("holds one bound of a one-sided interval, never beside a two-sided one", () => {
    const r = {
      ...clinical, kind: "observed-proportion", assessment: "Biopsy",
      groups: [{ group: "A", numerator: 67, denominator: 226 }, { group: "B", numerator: 79, denominator: 227 }],
      difference: { percentagePoints: 5.2, confidenceBound: { direction: "lower", value: -3.4, levelPercent: 97.5 } },
    };
    expect(ok(r)).toBe(true);
    expect(ok({ ...r, difference: { ...r.difference, confidenceInterval: { lower: -3.4, upper: 13.8 } } })).toBe(false);
  });

  it("takes a range across readers in place of one figure, not beside it", () => {
    const r = { kind: "diagnostic-accuracy", test: "PET", referenceStandard: "Histology", population: "P", source, measures: [{ measure: "specificity", percentRange: { lower: 96.3, upper: 98.9 } }] };
    expect(ok(r)).toBe(true);
    expect(ok({ ...r, measures: [{ measure: "specificity", percent: 97.9, percentRange: { lower: 96.3, upper: 98.9 } }] })).toBe(false);
  });

  it("keeps a proportion-scale confidence interval alongside a percentage estimate", () => {
    const measure = { measure: "sensitivity", percent: 60, confidenceIntervalProportion: { lower: 0.44, upper: 0.76 } };
    const result = { kind: "diagnostic-accuracy", test: "PET", referenceStandard: "Histology", population: "P", source, measures: [measure] };
    expect(PaperResultSchema.parse(result)).toMatchObject({ measures: [measure] });
    expect(ok({ ...result, measures: [{ ...measure, confidenceInterval: { lower: 44, upper: 76 } }] })).toBe(false);
    expect(ok({ ...result, measures: [{ ...measure, confidenceIntervalProportion: { lower: 0.44, upper: 1.1 } }] })).toBe(false);
    expect(ok({ ...result, measures: [{ ...measure, percent: undefined, proportion: 0.6 }] })).toBe(false);
  });

  it("checks that regular diagnostic confidence bounds use the point estimate's scale", () => {
    const result = { kind: "diagnostic-accuracy", test: "PET", referenceStandard: "Histology", population: "P", source };
    const percentBounds = { measure: "sensitivity", percent: 60, confidenceInterval: { lower: 44, upper: 76 } };
    const proportionBounds = { measure: "sensitivity", proportion: 0.6, confidenceInterval: { lower: 0.44, upper: 0.76 } };
    expect(ok({ ...result, measures: [percentBounds] })).toBe(true);
    expect(ok({ ...result, measures: [proportionBounds] })).toBe(true);
    expect(ok({ ...result, measures: [{ ...percentBounds, confidenceInterval: proportionBounds.confidenceInterval }] })).toBe(false);
    expect(ok({ ...result, measures: [{ ...proportionBounds, confidenceInterval: percentBounds.confidenceInterval }] })).toBe(false);
    expect(ok({ ...result, measures: [{ ...percentBounds, percent: 0.6, confidenceInterval: proportionBounds.confidenceInterval }] })).toBe(true);
  });

  it("reads a figure dash and a dot operator as the minus sign and decimal point they stand for", () => {
    expect(numericText("‒6.3 and p=0∙0018")).toBe("-6.3 and p=0.0018");
    const r = PaperResultSchema.parse({ ...clinical, kind: "score-difference", instrument: "Q", group: "A", referenceGroup: "B", difference: -6.3, source: { ...source, text: "‒6.3 points" } });
    expect(unsourcedNumbers(r)).toEqual([]);
  });

  it("normalizes a split decimal in a mean and SD table cell without joining prose", () => {
    expect(numericText("Mental health score | 53. 4 (8.2) | 54.5 (6.3)")).toBe("Mental health score | 53.4 (8.2) | 54.5 (6.3)");
    expect(numericText("The score was 53. 4 patients were excluded.")).toBe("The score was 53. 4 patients were excluded.");
  });
});
