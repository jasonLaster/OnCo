import { describe, expect, it } from "vitest";
import { estimateParts, formatPaperResultEstimate as format, percentOf } from "./format";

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
  it("observed-proportion labels the endpoint and computes a percent beside the reported counts", () => {
    expect(
      format({
        kind: "observed-proportion",
        endpoint: "ORR",
        groups: [
          { group: "A", numerator: 0, denominator: 12 },
          { group: "B", numerator: 3, denominator: 14 },
        ],
      }),
    ).toBe("ORR · A 0/12 (0%) · B 3/14 (21.4%)");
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
  it("says when an interval is printed on another scale from its estimate", () => {
    expect(
      format({
        kind: "reported-percentage",
        groups: [
          {
            group: "A",
            percent: 45.9,
            confidenceInterval: { levelPercent: 95, lower: 0.38, upper: 0.54, scale: "proportion" },
          },
        ],
      }),
    ).toBe("A 45.9% 95% CI on the proportion scale 0.38–0.54");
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
    ).toBe("CR · A 2–4% · B 0%");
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
    ).toBe("Event grade ≥3 A 0/10 (0%) · B 3/12 (25%)");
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

describe("labelled estimate blocks (Fable audit)", () => {
  it("labels every block with endpoint, time point and analysis, then n, events and follow-up", () => {
    const parts = estimateParts({
      kind: "landmark-rate",
      endpoint: "Overall survival",
      analysis: "post-hoc",
      analysisSet: "intention-to-treat",
      landmark: { value: 8, unit: "years" },
      nAnalysed: 682,
      nEvents: 1,
      followUp: { statistic: "median", value: 92, unit: "months", spread: { type: "iqr", lower: 80, upper: 101 } },
      groups: [
        { group: "Osimertinib", percent: 74 },
        { group: "Placebo", percent: 58 },
      ],
      source: { text: "the median follow-up was 92.0 versus 68.5 months" },
    });
    expect(parts.label).toEqual(["Overall survival", "At 8 years", "Post hoc analysis", "ITT"]);
    expect(parts.value).toBe("Osimertinib 74% · Placebo 58%");
    expect(parts.details).toEqual(["n = 682", "1 event", "median follow-up 92.0 months (IQR 80–101)"]);
  });
  it("tells two adverse-event blocks apart by endpoint instead of printing bare counts", () => {
    const anaemia = format({
      kind: "reported-percentage",
      endpoint: "Anaemia, grade 3 or higher",
      groups: [{ group: "Ripretinib", numerator: 10, denominator: 179, percent: 6 }],
    });
    const other = format({
      kind: "reported-percentage",
      endpoint: "Hypertension, grade 3 or higher",
      groups: [{ group: "Ripretinib", numerator: 1, denominator: 179, percent: 1 }],
    });
    expect(anaemia).toBe("Anaemia, grade 3 or higher · Ripretinib 10/179 (6%)");
    expect(other).toBe("Hypertension, grade 3 or higher · Ripretinib 1/179 (1%)");
  });
  it("never prints a bare p-value beside a non-inferiority result", () => {
    const value = format({
      kind: "relative-effect",
      measure: "hazard-ratio",
      estimate: 1.14,
      confidenceInterval: { levelPercent: 90, lower: 0.95, upper: 1.37 },
      hypothesisTest: { testType: "non-inferiority", margin: 1.33, marginScale: "hazard-ratio", pValue: 0.001 },
    });
    expect(value).toBe("HR 1.14 · 90% CI 0.95–1.37 · non-inferiority margin 1.33, p = 0.001");
    expect(value).not.toMatch(/· p = /);
    expect(
      format({
        kind: "landmark-rate",
        landmark: { value: 3, unit: "years" },
        groups: [{ group: "A", percent: 86 }],
        hypothesisTest: { testType: "non-inferiority", margin: -8.5, marginScale: "percentage-points" },
      }),
    ).toBe("At 3 years · A 86% · non-inferiority margin -8.5 percentage points");
    expect(
      format({
        kind: "relative-effect",
        measure: "hazard-ratio",
        estimate: 0.8,
        hypothesisTest: { testType: "equivalence", sidedness: "one-sided", pValue: 0.02, relation: "equal" },
      }),
    ).toBe("HR 0.8 · equivalence test, one-sided p = 0.02");
  });
  it("computes a percentage beside observed counts, including a single patient", () => {
    expect(
      format({
        kind: "observed-proportion",
        groups: [
          { group: "A", numerator: 58, denominator: 297 },
          { group: "B", numerator: 51, denominator: 297 },
        ],
      }),
    ).toBe("A 58/297 (19.5%) · B 51/297 (17.2%)");
    expect(format({ kind: "observed-proportion", groups: [{ group: "Case", numerator: 1, denominator: 1 }] })).toBe(
      "Case 1/1 (100%)",
    );
    expect(percentOf(1, 5000)).toBe("<0.1%");
  });
  it("says 1 event, and n = or of N rather than 'denominator N'", () => {
    expect(format({ kind: "event-count", groups: [{ group: "A", events: 1 }] })).toBe("A 1 event");
    expect(format({ kind: "event-count", groups: [{ group: "A", events: 3 }] })).toBe("A 3 events");
    expect(format({ kind: "reported-percentage", groups: [{ group: "A", denominator: 408, percent: 45 }] })).toBe(
      "A 45% of 408",
    );
    expect(format({ kind: "reported-percentage", groups: [{ group: "A", numerator: 2, percent: 66.6 }] })).toBe(
      "A 66.6% (n = 2)",
    );
    expect(format({ kind: "x", groups: [{ group: "A", denominator: 408 }] })).not.toContain("denominator");
  });
  it("keeps printed precision rather than stripping trailing zeros", () => {
    expect(
      format({
        kind: "relative-effect",
        measure: "hazard-ratio",
        estimate: 0.5,
        confidenceInterval: { levelPercent: 95, lower: 0.3, upper: 0.8 },
        source: { text: "HR 0.50 (95% CI, 0.30 to 0.80)" },
      }),
    ).toBe("HR 0.50 · 95% CI 0.30–0.80");
  });
  it("gives p-only and difference-only results an informative block", () => {
    expect(
      format({
        kind: "comparison-test",
        endpoint: "Ki-67",
        groups: ["Responders", "Non-responders"],
        hypothesisTest: { pValue: 0.03 },
      }),
    ).toBe("Ki-67 · Responders vs Non-responders · p = 0.03");
    expect(
      format({
        kind: "observed-proportion",
        endpoint: "pCR",
        groups: [{ group: "A", numerator: 3, denominator: 4 }],
        difference: { percentagePoints: 13.6, confidenceInterval: { levelPercent: 95, lower: 5.4, upper: 21.8 } },
      }),
    ).toBe("pCR · difference 13.6 percentage points 95% CI 5.4–21.8 · A 3/4 (75%)");
    expect(
      format({ kind: "stated-comparison", endpoint: "TILs", direction: "higher in responders", statedSignificance: "significant" }),
    ).toBe("TILs · higher in responders · authors state significant (no p-value given)");
  });
  it("humanises the estimand and keeps cumulative incidence in the label", () => {
    expect(estimateParts({ kind: "landmark-rate", estimand: "cumulative-incidence", groups: [] }).label).toEqual([
      "Cumulative incidence",
    ]);
  });
});
it("does not repeat a time point the endpoint already names, and keeps planned events beside observed", () => {
  const parts = estimateParts({
    kind: "landmark-rate",
    endpoint: "Recurrence-free survival at 5 years",
    estimand: "event-free",
    landmark: { value: 5, unit: "years" },
    nEvents: 227,
    maturity: { eventsObserved: 227, eventsPlanned: 210 },
    groups: [{ group: "A", percent: 97.9 }],
  });
  expect(parts.label).toEqual(["Recurrence-free survival at 5 years"]);
  expect(parts.details).toEqual(["227 events (210 planned)"]);
  expect(estimateParts({ kind: "x", endpoint: "5-year OS", landmark: { value: 5, unit: "years" } }).label).toEqual([
    "5-year OS",
  ]);
});
