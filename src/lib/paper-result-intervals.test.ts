import { describe, expect, it } from "vitest";
import { paperResults } from "../data/paper-results";
import { printedIntervalInconsistencies } from "../data/paper-result-printed-inconsistencies";
import { PaperResultSchema } from "./paper-result";
import { intervalProblems, storedIntervals } from "./paper-result-intervals";

/**
 * Every stored interval contains its estimate, and bounds printed on another scale from their estimate say so.
 * The corpus cases fail on a new transcription slip or silent conversion; the listed exceptions are intervals the
 * publication itself prints inconsistently (src/data/paper-result-printed-inconsistencies.ts).
 */
const base = { endpoint: "Overall survival", population: "Patients", groupBasis: "single-group" };
const median = (value: number, lower: number, upper: number, text: string) => PaperResultSchema.parse({
  kind: "median-time-to-event", ...base, unit: "months",
  groups: [{ group: "All patients", median: value, confidenceInterval: { levelPercent: 95, lower, upper } }],
  source: { section: "full-text", text },
});
const rate = (ci: Record<string, unknown>, text: string) => PaperResultSchema.parse({
  kind: "reported-percentage", ...base, endpoint: "Pathological complete response", assessment: "At surgery",
  groups: [{ group: "All patients", percent: 45.9, confidenceInterval: ci }],
  source: { section: "abstract", text },
});
const problems = (r: Parameters<typeof intervalProblems>[0]) => intervalProblems(r).map(p => p.problem);

describe("an interval beside its estimate", () => {
  it("passes when the bounds contain the estimate", () => {
    expect(problems(median(11.2, 9.8, 13.1, "Median 11.2 months (95% CI 9.8 to 13.1)."))).toEqual([]);
  });

  it("reports bounds that do not contain it", () => {
    expect(problems(median(5, 5.7, 8.8, "Median 5 months (95% CI 5.7 to 8.8)."))).toEqual(["does-not-bracket"]);
  });

  it("allows for rounding at the printed precision and for nothing more", () => {
    // 11 may be 11.4 and 11.3 may be 11.25: consistent. 8 is below 8.5 and 9 is 8.5 or more: not consistent.
    expect(problems(median(11, 11.3, 14.2, "Median 11 months (95% CI 11.3 to 14.2)."))).toEqual([]);
    expect(problems(median(8, 9, 12.3, "Median 8 months (95% CI 9 to 12.3)."))).toEqual(["does-not-bracket"]);
    const ratio = PaperResultSchema.parse({
      kind: "relative-effect", ...base, groupBasis: "measured-characteristic", measure: "hazard-ratio",
      group: "Older", referenceGroup: "Younger", adjustment: "unadjusted",
      estimate: 1.03, confidenceInterval: { lower: 1, upper: 1 },
      source: { section: "full-text", text: "HR:1.03, CI:1.0–1.0" },
    });
    expect(problems(ratio)).toEqual([]);
  });

  it("reports bounds on another scale from the estimate unless the interval records it", () => {
    const text = "The pCR rate was 45.9% (95% CI 0.38 to 0.54).";
    const unmarked = rate({ levelPercent: 95, lower: 0.38, upper: 0.54 }, text);
    expect(intervalProblems(unmarked)).toEqual([expect.objectContaining({ path: "groups[0].confidenceInterval", problem: "scale-differs" })]);
    expect(problems(rate({ levelPercent: 95, lower: 0.38, upper: 0.54, scale: "proportion" }, text))).toEqual([]);
    // A recorded scale is checked too: these proportions do not contain 45.9%.
    expect(problems(rate({ levelPercent: 95, lower: 0.48, upper: 0.54, scale: "proportion" }, "The pCR rate was 45.9% (95% CI 0.48 to 0.54)."))).toEqual(["does-not-bracket"]);
  });

  it("reads a proportion printed with percentage bounds the same way", () => {
    const auroc = (ci: Record<string, unknown>) => PaperResultSchema.parse({
      kind: "model-discrimination", model: "PSA alone", predictionTask: "High-grade cancer on biopsy",
      evaluationPopulation: "Validation cohort", evaluationUnit: "patient", metric: "auroc", auroc: 0.6, confidenceInterval: ci,
      source: { section: "full-text", text: "The AUC was 0.60 (95% CI, 54.7-64.6) for PSA alone." },
    });
    expect(problems(auroc({ levelPercent: 95, lower: 54.7, upper: 64.6 }))).toEqual(["scale-differs"]);
    expect(problems(auroc({ levelPercent: 95, lower: 54.7, upper: 64.6, scale: "percent" }))).toEqual([]);
  });

  it("reads the older proportion-interval field as a recorded scale", () => {
    const accuracy = PaperResultSchema.parse({
      kind: "diagnostic-accuracy", test: "Assay", referenceStandard: "Histology", population: "Patients",
      measures: [{ measure: "sensitivity", percent: 96.88, confidenceIntervalProportion: { lower: 0.83, upper: 0.99 } }],
      source: { section: "full-text", text: "Sensitivity | 96.88% (31/32) | 0.83-0.99" },
    });
    expect(storedIntervals(accuracy)).toEqual([expect.objectContaining({ estimate: 96.88, printedScale: "proportion" })]);
    expect(problems(accuracy)).toEqual([]);
  });

  it("names a reversed sign", () => {
    const corr = PaperResultSchema.parse({
      kind: "correlation", population: "Patients", variables: ["Abundance", "Stage"], coefficient: "pearson",
      value: 0.0012, confidenceInterval: { lower: -0.0031, upper: 0.0005 },
      source: { section: "full-text", text: "Bacteroides 0.0012 0.0827 -0.0031 to 0.0005" },
    });
    expect(problems(corr)).toEqual(["sign-differs"]);
  });
});

describe("intervals across every paper result", () => {
  const found = Object.entries(paperResults).flatMap(([pmid, results]) => results.flatMap(result => {
    const quote = result.source.text + ("context" in result && result.context ? ` ${result.context.text}` : "");
    return intervalProblems(result).map(p => ({ pmid, quote, ...p }));
  }));
  const listed = (f: typeof found[number]) => printedIntervalInconsistencies.filter(e =>
    e.pmid === f.pmid && e.path === f.path && f.quote.includes(e.printed));

  it("stores no bounds on another scale from their estimate without recording the printed scale", () => {
    expect(found.filter(f => f.problem === "scale-differs").map(f => `${f.pmid} ${f.path}: ${f.detail}`)).toEqual([]);
  });

  it("stores no interval that leaves out its own estimate, unless the publication prints it so", () => {
    const unexplained = found.filter(f => f.problem !== "scale-differs" && listed(f).length === 0);
    expect(unexplained.map(f => `${f.pmid} ${f.path}: ${f.detail}`)).toEqual([]);
  });

  it("lists a printed inconsistency only while a result still stores it", () => {
    const used = new Set(found.filter(f => f.problem !== "scale-differs").flatMap(listed));
    expect(printedIntervalInconsistencies.filter(e => !used.has(e)).map(e => `${e.pmid} ${e.path}: ${e.printed}`)).toEqual([]);
  });
});
