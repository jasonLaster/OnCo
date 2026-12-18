import { describe, expect, it } from "vitest";
import { formatResult } from "./ask-paper-results";
import { PaperResultSchema, reviewResultNumbers } from "./paper-result";

/**
 * Where the printed scale of an interval lives (docs/proposals/paper-result-schema-v2-reconciled.md, "Interval
 * scale"): on the interval, as `scale`, only when its bounds are printed on a different scale from the estimate.
 */
const ok = (r: unknown) => PaperResultSchema.safeParse(r).success;
const base = { endpoint: "Pathological complete response", population: "Patients", groupBasis: "single-group" };

describe("interval scale", () => {
  const percentWithProportionBounds = {
    kind: "reported-percentage", ...base, assessment: "At surgery",
    groups: [{ group: "All patients", percent: 45.9, confidenceInterval: { levelPercent: 95, lower: 0.38, upper: 0.54, scale: "proportion" } }],
    source: { section: "abstract", text: "The pCR rate was 45.9% (95% CI 0.38 to 0.54)." },
  };

  it("holds bounds as printed beside an estimate on another scale", () => {
    expect(ok(percentWithProportionBounds)).toBe(true);
    const parsed = PaperResultSchema.parse(percentWithProportionBounds);
    expect(reviewResultNumbers(parsed).missing).toEqual([]);
  });

  it("refuses a scale that repeats the estimate's, or bounds outside it", () => {
    const repeat = structuredClone(percentWithProportionBounds);
    repeat.groups[0].confidenceInterval = { levelPercent: 95, lower: 38, upper: 54, scale: "percent" };
    expect(ok(repeat)).toBe(false);
    const outside = structuredClone(percentWithProportionBounds);
    outside.groups[0].confidenceInterval.upper = 54;
    expect(ok(outside)).toBe(false);
  });

  it("gives interval bounds no percent-for-proportion allowance in the number check", () => {
    // Bounds converted to percents: the printed text holds 0.38 and 0.54, not 38 and 54.
    const converted = {
      kind: "landmark-rate", ...base, endpoint: "Overall survival", landmark: { value: 3, unit: "years" },
      groups: [{ group: "All patients", percent: 45.9, confidenceInterval: { lower: 38, upper: 54 } }],
      source: { section: "abstract", text: "Three-year overall survival was 45.9% (95% CI 0.38 to 0.54)." },
    };
    // Converted bounds fail: the interval audit restored the printed digits everywhere, so none is left to allow.
    expect(reviewResultNumbers(PaperResultSchema.parse(converted)).missing).toEqual([38, 54]);
    // A rate printed as a proportion is held in `proportion`, never as a converted percent.
    const convertedRate = {
      ...converted, groups: [{ group: "All patients", percent: 45.9 }],
      source: { section: "abstract", text: "Three-year overall survival was 0.459." },
    };
    expect(reviewResultNumbers(PaperResultSchema.parse(convertedRate)).missing).toEqual([45.9]);
    // Marked as printed in percent, the same bounds must be printed as percents, and here they are not.
    const claimed = {
      ...converted,
      groups: [{ group: "All patients", proportion: 0.459, confidenceInterval: { lower: 38, upper: 54, scale: "percent" } }],
      source: { section: "abstract", text: "Three-year overall survival was 0.459 (95% CI 0.38 to 0.54)." },
    };
    expect(reviewResultNumbers(PaperResultSchema.parse(claimed)).missing).toEqual([38, 54]);
  });

  it("lets a proportion carry percent-scale bounds", () => {
    const landmark = {
      kind: "landmark-rate", ...base, endpoint: "Overall survival", landmark: { value: 3, unit: "years" },
      groups: [{ group: "All patients", proportion: 0.459, confidenceInterval: { lower: 38, upper: 54, scale: "percent" } }],
      source: { section: "abstract", text: "Three-year overall survival was 0.459 (95% CI 38% to 54%)." },
    };
    expect(ok(landmark)).toBe(true);
    const unmarked = structuredClone(landmark);
    delete (unmarked.groups[0].confidenceInterval as { scale?: string }).scale;
    expect(ok(unmarked)).toBe(false);
  });

  it("says so where Ask prints the interval", () => {
    const text = formatResult(PaperResultSchema.parse(percentWithProportionBounds));
    expect(text).toContain("95% CI on the proportion scale 0.38 to 0.54");
  });
});
