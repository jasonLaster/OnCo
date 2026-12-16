import { describe, expect, it } from "vitest";
import { formatPaperResultEstimate as format } from "./format";

describe("paper result estimates", () => {
  it("renders a reported HR with group order, interval and bounded test", () => {
    expect(
      format({
        kind: "relative-effect",
        measure: "hazard-ratio",
        group: "A",
        referenceGroup: "B",
        estimate: 0.75,
        confidenceInterval: { levelPercent: 95, lower: 0.5, upper: 0.98 },
        hypothesisTest: { relation: "less-than", pValue: 0.04 },
      }),
    ).toBe("A vs B · HR 0.75 · 95% CI 0.5–0.98 · p < 0.04");
  });
  it.each([
    ["odds-ratio", "OR"],
    ["risk-ratio", "RR"],
    ["rate-ratio", "Rate ratio"],
  ])("keeps %s and zero", (measure, abbr) => {
    expect(format({ kind: "relative-effect", measure: measure!, estimate: 0 })).toBe(abbr + " 0");
  });
  it("does not invent CI levels or confuse credible intervals", () => {
    expect(
      format({
        confidenceInterval: { lower: 0, upper: 2 },
        credibleInterval: { lower: 0.1, upper: 1.5, levelPercent: 90 },
      }),
    ).toBe("CI 0–2 · 90% credible interval 0.1–1.5");
  });
  it("observed-proportion keeps only reported counts for ORR", () => {
    expect(
      format({
        kind: "observed-proportion",
        endpoint: "ORR",
        groups: [
          { group: "A", numerator: 0, denominator: 12 },
          { group: "B", numerator: 3, denominator: 14 },
        ],
      }),
    ).toBe("A 0/12 · B 3/14");
  });
  it("median survival preserves unit and not reached", () => {
    expect(
      format({
        kind: "median-time-to-event",
        unit: "months",
        groups: [
          {
            group: "A",
            median: 8.2,
            confidenceInterval: { levelPercent: 95, lower: 6, upper: "not-reached" },
          },
          { group: "B", median: "not-reached" },
        ],
      }),
    ).toBe("A median 8.2 months 95% CI 6–not reached · B median not reached");
  });
  it("reported-percentage preserves a range and a zero CR without inventing counts", () => {
    expect(
      format({
        kind: "reported-percentage",
        endpoint: "CR",
        groups: [
          { group: "A", percentRange: { lower: 2, upper: 4 } },
          { group: "B", percent: 0 },
        ],
      }),
    ).toBe("A 2–4% · B 0%");
  });
  it("adverse-event-table matches denominators by group and preserves grade", () => {
    expect(
      format({
        kind: "adverse-event-table",
        groups: [
          { group: "B", denominator: 12 },
          { group: "A", denominator: 10 },
        ],
        events: [
          {
            term: "Event",
            adverseEventGrade: { minimum: 3 },
            counts: [
              { group: "A", n: 0 },
              { group: "B", n: 3, percent: 25 },
            ],
          },
        ],
      }),
    ).toBe("Event grade ≥3 A 0/10 · B 3/12 25%");
  });
  it("keeps a sourceConflict separate from the retained estimate", () => {
    expect(
      format({
        kind: "reported-percentage",
        groups: [{ group: "A", percent: 25 }],
        source: { text: "25%" },
        sourceConflict: { text: "32%", location: "Abstract", note: "Disagreement" },
      }),
    ).toBe("A 25%");
  });
  it("keeps the time point and decimal scale of a landmark rate", () => {
    expect(
      format({
        kind: "landmark-rate",
        landmark: { value: 2, unit: "years" },
        groups: [{ group: "A", proportion: 0.59 }],
      }),
    ).toBe("At 2 years · A 0.59");
  });
  it("keeps the person-time denominator", () => {
    expect(format({ kind: "incidence-rate", perPersonYears: 100, groups: [{ group: "A", rate: 2 }] })).toBe(
      "A 2 per 100 person-years",
    );
  });
  it("renders mean-difference point estimates with instrument and confidence interval", () => {
    expect(
      format({
        kind: "mean-difference",
        group: "Pembrolizumab plus chemotherapy",
        referenceGroup: "Placebo plus chemotherapy",
        instrument: "EORTC QLQ-C30",
        scale: "GHS/QoL",
        difference: -1.04,
        unit: "points",
        confidenceInterval: { levelPercent: 95, lower: -3.46, upper: 1.38 },
      }),
    ).toBe(
      "Pembrolizumab plus chemotherapy vs Placebo plus chemotherapy · EORTC QLQ-C30 · GHS/QoL · mean difference -1.04 points · 95% CI -3.46 to 1.38",
    );
  });
  it("surfaces an explicit time-not-stated landmark warning", () => {
    expect(
      format({
        kind: "landmark-rate",
        landmark: "time-not-stated",
        groups: [
          { group: "Capecitabine", percent: 78.8 },
          { group: "Control", percent: 70.3 },
        ],
      }),
    ).toBe("Time point not stated · Capecitabine 78.8% · Control 70.3%");
  });
  it("retains one-sided bounds and inclusive tests", () => {
    expect(
      format({
        confidenceBound: { levelPercent: 97.5, direction: "upper", value: 1.4 },
        hypothesisTest: { relation: "greater-than-or-equal", pValue: 0.05 },
      }),
    ).toBe("97.5% upper confidence bound 1.4 · p ≥ 0.05");
  });
  it("returns no fabricated estimate for an unquantified record", () =>
    expect(format({ kind: "stated-comparison" })).toBe(""));
});
it("keeps time-varying hazard ratios tied to the reported window", () => {
  expect(
    format({
      kind: "relative-effect",
      measure: "hazard-ratio",
      estimate: 1.1,
      effectTime: { from: { value: 6, unit: "months" }, until: { value: 12, unit: "months" } },
    }),
  ).toBe("HR 1.1 from 6 months until 12 months");
});
