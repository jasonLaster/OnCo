import { describe, expect, it } from "vitest";
import { graph } from "./graph";
import { PaperResultSchema, numericText, unsourcedNumbers, type PaperResult } from "./paper-result";
import { interactionSignificant } from "./reasoning/argument";
import { resultFigures } from "./reasoning/lineage";
import { PaperSchema, TrialSchema } from "./schema";
import { paperReadings } from "../data/paper-readings";
import { paperResults } from "../data/paper-results";
import { applyFulltextReview, lungReviews } from "../data/fulltext-reviews-lung";
import pool207Reviews from "../data/fulltext-reviews-pool207-2026-12.json";

const all = Object.entries(paperResults).flatMap(([pmid, results]) => results.map(r => ({ pmid, r })));
const pick = <K extends PaperResult["kind"]>(pmid: string, kind: K) =>
  paperResults[pmid].find((r): r is Extract<PaperResult, { kind: K }> => r.kind === kind)!;

describe("publication results", () => {
  it("counts Saudi registry entries as studies throughout the paper record", () => {
    const results = graph().kind("paper").find(p => p.pmid === "42152297")?.reportedResults ?? [];
    expect(results.length).toBeGreaterThan(0);
    for (const row of results) expect("analysisUnit" in row && row.analysisUnit).toBe("studies");
  });

  it("preserves each reviewed result in the graph", () => {
    const papers = graph().kind("paper");
    for (const [pmid, results] of Object.entries(paperResults)) {
      expect(papers.find(p => (p.pmid ?? p.pubmedIndex?.pmid) === pmid)?.reportedResults, pmid).toEqual(results);
    }
  });

  it("finds every recorded number in the sentence it was read from", () => {
    const missing = all.flatMap(({ pmid, r }) => unsourcedNumbers(r).map(n => `${pmid} ${r.kind}: ${n}`));
    expect(missing).toEqual([]);
  });

  it("accepts only a located full-text header as extra numeric evidence", () => {
    const row = {
      kind: "observed-proportion", groupBasis: "single-group", population: "Study", endpoint: "Response",
      assessment: "At follow-up", groups: [{ group: "A", numerator: 3, denominator: 12 }],
      source: { section: "full-text", text: "Response | 3", tableHeader: "A (n=12)" },
    };
    const contextHeader = { location: "Table 1", text: "A (n=12)" };
    expect(unsourcedNumbers(PaperResultSchema.parse(row))).toEqual([12]);
    for (const location of ["Table 1", "Table 7.", "Extended Data Table 1", "Extended Data Table 3"]) {
      const result = PaperResultSchema.parse({ ...row, contextHeader: { ...contextHeader, location } });
      expect(unsourcedNumbers(result)).toEqual([]);
    }
    for (const location of ["Extended Data", "Extended Data Table", "Supplementary Table S1", "Appendix Table 1"])
      expect(PaperResultSchema.safeParse({ ...row, contextHeader: { ...contextHeader, location } }).success).toBe(false);
    for (const invalid of [{ text: "A (n=12)" }, { ...contextHeader, location: "Methods" },
      { ...contextHeader, text: " | " }, { ...contextHeader, text: "x".repeat(701) }])
      expect(PaperResultSchema.safeParse({ ...row, contextHeader: invalid }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...row, contextHeader, source: { ...row.source, section: "abstract" } }).success).toBe(false);
  });

  it("accepts explicit zero counts in prose without inventing a denominator or an estimate", () => {
    const check = (text: string) => unsourcedNumbers(PaperResultSchema.parse({
      kind: "observed-proportion", groupBasis: "single-group", population: "Study", endpoint: "Events",
      assessment: "At follow-up", groups: [{ group: "All", numerator: 0, denominator: 55 }],
      source: { section: "full-text", text },
    }));
    for (const text of [
      "We recorded no cases of pseudoprogression",
      "We did not observe any recurring CPTAC-confirmed SNV-derived putative neoantigens.",
      "We did not detect any acquired mutations.",
      "no patients discontinued owing to drug-related adverse events",
      "No patient discontinued treatment.",
      "No grade 4 or 5 events",
      "No grade 3 toxicity was observed.",
      "No serious adverse events occurred.",
      "No treatment-related adverse events were reported.",
      "There were no post-procedure infectious complications and no major bleeding.",
      "No post-procedure infectious complications.",
      "No infectious complications were observed.",
      "No complications.",
      "No major bleeding was reported.",
    ]) expect(check(text), text).toEqual([55]);
    for (const text of [
      "No patient-reported data were available.", "No casework was available.", "No grade 4 toxicity data.",
      "We did not observe anything unusual.", "We did not detect anyone.", "Undid not observe any cases.",
      "We did not observe any interaction between time of presentation and survival.",
      "We did not detect any significant differences.", "We did not observe any events in more than 5% of patients.",
      "No treatment-related grade 3 adverse events occurred in more than 5% of patients.",
      "No complications data were collected.", "No major bleeding rates were available.",
      "No major bleeding occurred in more than 5% of patients.", "No complications-related data.",
    ]) expect(check(text), text).toContain(0);
  });

  it("recognises explicit genomic zero counts in PMC5720395", () => {
    const check = (text: string) => unsourcedNumbers(PaperResultSchema.parse({
      kind: "event-count", groupBasis: "single-group", population: "Study", endpoint: "Hits",
      groups: [{ group: "All", events: 0 }], source: { section: "full-text", text },
    }));
    for (const text of [
      "These tests did not find any gene under significant negative selection at false discovery rate\u00a0< 10%.",
      "but no group with evidence of negative selection.",
      "No gene ontology class was found to be under significant negative selection.",
      "yielding no significant hits after multiple testing correction.",
      "No gene was significant.",
    ]) expect(check(text), text).toEqual([]);
    for (const text of [
      "We did not find anything unusual.", "We did not find any significant differences.",
      "No grouping was reported.", "No general conclusion was possible.", "No significant hitsets.",
      "No group differences were observed.", "No gene expression data were available.",
    ]) expect(check(text), text).toEqual([0]);
  });

  it("uses explicit absence for event counts only, without supplying a percentage", () => {
    const common = { groupBasis: "single-group", population: "Study", endpoint: "Mutations",
      source: { section: "full-text", text: "We did not detect any acquired mutations." } };
    expect(unsourcedNumbers(PaperResultSchema.parse({ ...common, kind: "event-count",
      groups: [{ group: "All", events: 0 }] }))).toEqual([]);
    expect(unsourcedNumbers(PaperResultSchema.parse({ ...common, kind: "reported-percentage", assessment: "At follow-up",
      groups: [{ group: "All", percent: 0 }] }))).toEqual([0]);
  });

  it("recognises grouped JATS feature counts without joining cells, dates, lists or decimal fragments", () => {
    const check = (text: string, featuresTested = 13811) => unsourcedNumbers(PaperResultSchema.parse({
      kind: "differential-expression", assay: "rna-seq", comparison: "A versus B", population: "Study",
      groupBasis: "assigned-treatment", featuresTested, highlightedFeatures: [{ feature: "A", direction: "up" }],
      source: { section: "full-text", text },
    }));
    for (const n of ["13 811", "13\u2009811", "13\u00a0811"]) expect(check("We tested " + n + " probes.")).toEqual([]);
    expect(check("1 013 811 probes", 1013811)).toEqual([]);
    for (const text of ["13 | 811", "13 81", "13 8110", "0.13 811", "13 811.5", "13 811 42", "2019 13 811"])
      expect(check(text), text).toEqual([13811]);
    expect(numericText("10 200")).toBe("10 200");
    const events = (text: string) => unsourcedNumbers(PaperResultSchema.parse({
      kind: "observed-proportion", groupBasis: "single-group", population: "Study", endpoint: "Events",
      assessment: "At follow-up", groups: [{ group: "All", numerator: 10, denominator: 13811 }],
      source: { section: "full-text", text },
    }));
    expect(events("10 events among 13 811 patients")).toEqual([]);
    expect(events("10 | 13 811")).toEqual([13811]);
  });

  it("recognises a spaced four-digit cancer case count only with a count unit", () => {
    const check = (text: string) => unsourcedNumbers(PaperResultSchema.parse({
      kind: "event-count", endpoint: "Cancer cases", population: "Registry", groupBasis: "single-group",
      groups: [{ group: "All", events: 9403 }], source: { section: "full-text", text },
    }));
    expect(check("Between 2011–2017, 9 403 cancer cases were recorded.")).toEqual([]);
    for (const text of ["9 403", "2017 9 403 cancer cases", "9 403 12 cases", "9 | 403 cancer cases",
      "0.9 403 cancer cases", "9 403.5 cancer cases", "9 4030 cancer cases", "9 403 years"])
      expect(check(text), text).toEqual([9403]);
  });

  it("retains an optional named score model alongside its required type", () => {
    const row = { kind: "score-difference", endpoint: "Quality of life", population: "Study",
      groupBasis: "assigned-treatment", instrument: "FACT-O TOI", group: "A", referenceGroup: "B",
      difference: 2, source: { section: "full-text", text: "The adjusted difference was 2 points." } };
    const model = { type: "linear", name: "Mixed model for repeated measures" };
    expect(PaperResultSchema.parse({ ...row, model })).toMatchObject({ model });
    expect(PaperResultSchema.safeParse({ ...row, model: { name: model.name } }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...row, model: { ...model, name: "" } }).success).toBe(false);
  });

  it("rejects impossible counts, count fields on estimates and repeated group labels", () => {
    const pcr = pick("32966830", "observed-proportion");
    expect(PaperResultSchema.safeParse({ ...pcr, groups: [{ group: "Arm", numerator: 3, denominator: 2 }] }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...pcr, groups: [pcr.groups[0], pcr.groups[0]] }).success).toBe(false);
    const estimate = pick("32053137", "model-estimated-proportion");
    expect(PaperResultSchema.safeParse({
      ...estimate, groups: [{ ...estimate.groups[0], numerator: 3, denominator: 5 }],
    }).success).toBe(false);
  });

  it("requires an interval or a test before a ratio can be read", () => {
    const bare = { ...pick("41062831", "relative-effect"), confidenceInterval: undefined };
    expect(PaperResultSchema.safeParse(bare).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...bare, hypothesisTest: { pValue: 0.01 } }).success).toBe(true);
  });

  it("records DYNAMIC's distinct non-inferiority margins without inventing a p-value", () => {
    const rows = paperResults["35657320"];
    const survival = rows.filter(row => row.kind === "landmark-rate").find(row => row.analysis === "primary");
    const recurrence = rows.filter(row => row.kind === "continuous-summary")
      .find(row => row.endpoint === "Recurrence within 2 years, difference between groups");
    expect(survival?.hypothesisTest).toEqual({
      testType: "non-inferiority", margin: -8.5, marginScale: "percentage-points",
    });
    expect(recurrence?.hypothesisTest).toEqual({
      testType: "non-inferiority", margin: 5, marginScale: "percentage-points",
    });
    expect(PaperResultSchema.safeParse({ ...survival, difference: undefined }).success).toBe(false);
    expect(PaperResultSchema.safeParse({
      ...recurrence, difference: { ...recurrence?.difference, confidenceInterval: undefined },
    }).success).toBe(false);
    expect(PaperResultSchema.safeParse({
      ...recurrence, hypothesisTest: { ...recurrence?.hypothesisTest, marginScale: undefined },
    }).success).toBe(false);
    expect(PaperResultSchema.safeParse({
      ...pick("41062831", "relative-effect"),
      confidenceInterval: undefined,
      hypothesisTest: recurrence?.hypothesisTest,
    }).success).toBe(false);
  });

  it("keeps the National Polyp Study's expected deaths distinct from a comparator arm", () => {
    const ratios = paperResults["22356322"].filter(row => row.kind === "standardised-ratio");
    expect(ratios.map(row => [row.measure, row.estimate, row.nEvents, row.expectedEvents, row.personYears])).toEqual([
      ["mortality", 0.47, 12, 25.4, 37073],
      ["mortality", 0.44, 4, 9.1, 22903],
      ["mortality", 0.49, 8, 16.3, 14170],
      ["mortality", 0.85, 1246, undefined, 37073],
    ]);
    const overall = ratios[0];
    expect(overall.referencePopulation).toBe("SEER9 general population");
    expect(PaperResultSchema.safeParse({ ...overall, referenceGroup: "Expected deaths" }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...overall, expectedEvents: 0 }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...overall, nEvents: 12.5 }).success).toBe(false);
  });

  it("keeps the two co-primary significance decisions distinct", () => {
    const decisions = paperResults["32966830"].map(r => {
      const test = r.kind === "observed-proportion" ? r.hypothesisTest : undefined;
      return test?.prespecifiedAlpha === undefined || test.pValue === undefined ? undefined : test.pValue < test.prespecifiedAlpha;
    });
    expect(decisions).toEqual([true, false]);
  });

  it("separates a randomized treatment effect from a prognostic association", () => {
    // KEYNOTE-522 compares assigned arms; BRE12-158 compares patients by measured ctDNA status.
    expect(pick("35139274", "relative-effect").groupBasis).toBe("assigned-treatment");
    expect(pick("32644110", "relative-effect").groupBasis).toBe("measured-characteristic");
    // FUTURE-SUPER randomized patients to acting on a subtype, not to one drug.
    expect(pick("38211606", "relative-effect").groupBasis).toBe("assigned-strategy");
  });

  it("keeps medians that were not reached as a stated value rather than a number", () => {
    expect(pick("32644110", "median-time-to-event").groups.map(g => g.median)).toEqual([32.5, "not-reached"]);
  });

  it("reads numbers the way publications print them, without inventing any", () => {
    expect(numericText("six of 13; Twenty-seven; 1,047 specimens; P = 7.1 × 10^-3; r − 0.76")).toBe("6 of 13; 27; 1047 specimens; P = 7.1 0.0071; r -0.76");
    expect(numericText("one-sided")).not.toContain("2");
    expect(numericText("95% CI=0.1711,468.249")).toBe("95% CI=0.1711,468.249");
  });

  it("grounds a whole estimate at its recorded precision, including equivalent typography", () => {
    const hr = pick("35139274", "relative-effect");
    const missing = (estimate: number, text: string) => unsourcedNumbers({
      ...hr, estimate, context: undefined, source: { ...hr.source, text },
    }).includes(estimate);
    for (const text of ["0.72", "0.7", "10.65", "0.651", "0.065"]) expect(missing(0.65, text), text).toBe(true);
    expect(missing(0.7, "0.72")).toBe(true);
    expect(missing(65, "0.65")).toBe(true);
    for (const text of ["0.65", ".650", "0·65", "0.31–0.65.", "6.5 × 10^-1"]) expect(missing(0.65, text), text).toBe(false);
  });

  it.each([
    ["less-than", "<", 0.05, true],
    ["less-than-or-equal", "≤", 0.05, false],
    ["less-than-or-equal", "≤", 0.01, true],
    ["greater-than-or-equal", "≥", 0.01, false],
    ["greater-than", ">", 0.01, false],
    ["equal", "=", 0.05, false],
  ] as const)("preserves %s for an interaction reported as P%s%s", (relation, operator, pValue, significant) => {
    const row = {
      kind: "interaction-test", endpoint: "Response", population: "All participants",
      groupBasis: "assigned-treatment", contrast: "A versus B", modifier: "Age",
      hypothesisTest: { relation, pValue }, source: { section: "full-text", text: `P${operator}${pValue}` },
    };
    const result = PaperResultSchema.parse(row);
    expect(result).toMatchObject({ hypothesisTest: { relation, pValue } });
    expect(resultFigures(result)).toMatchObject({ pValue, pOperator: operator });
    expect(interactionSignificant(result)).toBe(significant);
    expect(PaperResultSchema.safeParse({ ...row, hypothesisTest: { relation, pValue: 1.1 } }).success).toBe(false);
  });

  it("keeps probability-to-percent conversion and rounded table thresholds specific to their fields", () => {
    const hr = pick("35139274", "relative-effect");
    const row = { ...hr, estimate: 65, context: undefined, source: { ...hr.source, text: "0.65 | <0.0012 |" } };
    const threshold = { ...row, hypothesisTest: { relation: "less-than" as const, pValue: 0.001 } };
    expect(unsourcedNumbers(threshold)).toContain(65);
    expect(unsourcedNumbers(threshold)).not.toContain(0.001);
    expect(unsourcedNumbers({ ...row, hypothesisTest: { relation: "equal", pValue: 0.001 } })).toContain(0.001);
  });

  it("reads decimal commas only for sources that specify them", () => {
    const result = PaperResultSchema.parse({
      kind: "continuous-summary",
      endpoint: "FACT-P total score",
      population: "AMPLITUDE high-risk BRCA1/2 subgroup",
      groupBasis: "assigned-treatment",
      measure: "Observed baseline FACT-P total score",
      groups: [{
        group: "Niraparib plus abiraterone and prednisone",
        n: 58,
        summary: { statistic: "mean", value: 117.88, spread: { type: "sd", value: 21.94 } },
      }],
      source: {
        section: "full-text", location: "German dossier, Table 4-57",
        text: "58 | 117,88 | 21,94", decimalSeparator: ",",
      },
    });
    expect(unsourcedNumbers(result)).toEqual([]);
    expect(unsourcedNumbers({ ...result, source: { ...result.source, decimalSeparator: undefined } }))
      .toEqual([117.88, 21.94]);
    expect(numericText("1.205.479,20 | 0,1798", ",")).toBe("1205479.20 | 0.1798");
    expect(numericText("1,205,479 | grades 1,2 and 12,34")).toBe("1205479 | grades 1,2 and 12,34");
  });

  it("reads decimal commas immediately before a percent sign while preserving thousands and lists", () => {
    const result = PaperResultSchema.parse({
      kind: "reported-percentage", groupBasis: "single-group", population: "Study", endpoint: "Response",
      assessment: "At follow-up", groups: [{ group: "All", percent: 5.8 }],
      source: { section: "full-text", text: "5,8% (5/86)" },
    });
    expect(unsourcedNumbers(result)).toEqual([]);
    expect(numericText("5,8% (5/86) | 12,4% | 3,25% | 1,048 | 1,000%")).toBe("5.8% (5/86) | 12.4% | 3.25% | 1048 | 1000%");
    expect(numericText("grades 1,2 | 5,8 % | 0.5,8%")).toBe("grades 1,2 | 5,8 % | 0.5,8%");
  });

  it("keeps a single group single, and a ratio either between groups or per unit", () => {
    const hr = pick("35139274", "relative-effect");
    expect(PaperResultSchema.safeParse({ ...hr, perUnit: "per 10 percentage points" }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...hr, group: undefined, referenceGroup: undefined, perUnit: "per 10 percentage points" }).success).toBe(true);
    const pcr = pick("32966830", "observed-proportion");
    expect(PaperResultSchema.safeParse({ ...pcr, groupBasis: "single-group" }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...pcr, groupBasis: "single-group", groups: [pcr.groups[0]] }).success).toBe(true);
  });

  it("holds what full texts report beyond counts and ratios", () => {
    const kinds = new Set(all.map(({ r }) => r.kind));
    for (const k of ["comparison-test", "interaction-test", "continuous-summary", "correlation", "diagnostic-accuracy", "adverse-event-table", "categorical-distribution", "dose-response"] as const) expect(kinds.has(k), k).toBe(true);
    // A randomized contrast inside a measured stratum says that the stratum itself was not randomized.
    expect(all.some(({ r }) => "groupBasis" in r && "subgroup" in r && r.groupBasis === "assigned-treatment" && r.subgroup?.basis === "measured-characteristic")).toBe(true);
  });

  it("keeps a safety table's counts inside its own groups", () => {
    const table = all.map(({ r }) => r).find((r): r is Extract<PaperResult, { kind: "adverse-event-table" }> => r.kind === "adverse-event-table")!;
    const stray = { ...table, events: [{ term: "Fatigue", counts: [{ group: "An arm the table does not have", n: 1 }] }] };
    expect(PaperResultSchema.safeParse(stray).success).toBe(false);
  });

  it("holds paired and serial measurements, bounds, ranges without a centre, and associations without a coefficient", () => {
    const src = { section: "full-text" as const, text: "illustrative" };
    const serial = {
      kind: "continuous-summary", endpoint: "CAR-positive T cells", measure: "CAR-positive T cells", measureUnit: "percent",
      population: "One culture", groupBasis: "repeated-measurement", analysisUnit: "cell-products", source: src,
      groups: [
        { group: "Day 5", summary: { statistic: "observed", value: 30, relation: "approximately" } },
        { group: "Day 14", summary: { statistic: "observed", value: 60, relation: "greater-than" } },
      ],
    };
    expect(PaperResultSchema.safeParse(serial).success).toBe(true);
    // A range printed with no central value, as in "1.6-fold to 6.4-fold".
    const rangeOnly = { ...serial, groups: [{ group: "On treatment versus baseline", n: 2, summary: { spread: { type: "range", lower: 1.6, upper: 6.4 } } }] };
    expect(PaperResultSchema.safeParse(rangeOnly).success).toBe(true);
    // A statistic needs its value, a bound needs a value, and a summary needs a value or a printed range.
    expect(PaperResultSchema.safeParse({ ...serial, groups: [{ group: "A", summary: { statistic: "median" } }] }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...serial, groups: [{ group: "A", summary: { relation: "greater-than", spread: { type: "range", lower: 1, upper: 2 } } }] }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...serial, groups: [{ group: "A", summary: { spread: { type: "sd", value: 2 } } }] }).success).toBe(false);

    const association = {
      kind: "correlation", variables: ["Baseline TILs", "Serum TNF-alpha"], population: "Patients with paired samples", coefficient: "not-stated",
      direction: "positive", hypothesisTest: { pValue: 0.0043 }, multiplicity: { adjusted: true }, source: src,
    };
    expect(PaperResultSchema.safeParse(association).success).toBe(true);
    expect(PaperResultSchema.safeParse({ ...association, hypothesisTest: undefined }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...association, coefficient: "spearman", value: -0.4 }).success).toBe(false);
    const cramers = { ...association, variables: ["TmS class", "TNBCType-4 subtype"], coefficient: "cramers-v", value: 0.21, direction: undefined };
    expect(PaperResultSchema.safeParse(cramers).success).toBe(true);
    expect(PaperResultSchema.safeParse({ ...cramers, value: -0.21 }).success).toBe(false);
    expect(numericText("fivefold")).toBe("5fold");
  });

  it("records how KEYNOTE-173 allocated patients, as its paper states it", () => {
    const k173 = graph().get("nct02622074") as { allocation?: { method: string } } | undefined;
    expect(k173?.allocation?.method).toBe("partly-randomized");
  });

  it("carries biomarker definition metadata, result compartments/readers and qualitative assay scales", () => {
    const basePaper = graph().kind("paper")[0];
    expect(PaperSchema.safeParse({
      ...basePaper,
      biomarkerDefinitions: [{
        name: "Ki-67 proliferation index",
        method: "Immunohistochemistry, central pathology review",
        biomarkerId: "ki-67-index",
        technologyId: "histopathology-ihc",
        panelSize: 26,
        specimen: "FFPE core biopsy",
        cohort: "Discovery cohort",
        reader: "central",
        compartments: ["tumour", "stroma"],
        sampling: "Pathologist-selected 1.5 mm TMA cores; does not guarantee proportional cell representation",
        cutoffBasis: "qualitative",
      }],
    }).success).toBe(true);

    const auroc = all.map(({ r }) => r).find((r): r is Extract<PaperResult, { kind: "model-discrimination" }> => r.kind === "model-discrimination")!;
    expect(PaperResultSchema.safeParse({ ...auroc, biomarker: "CD11c to CD3 ratio", compartment: "stroma", reader: "automated" }).success).toBe(true);
    expect(PaperResultSchema.safeParse({ ...auroc, compartment: "not-a-compartment" }).success).toBe(false);

    const qual = {
      kind: "qualitative-assay" as const,
      marker: "CD8+ T cells",
      assay: "Single-pathologist immunohistochemistry",
      scale: ["0", "+", "++", "+++"],
      population: "Paired pre- and post-infusion tumour biopsies",
      groupBasis: "repeated-measurement" as const,
      reader: "central" as const,
      observations: [
        { subject: "Subject 56", timepoint: "Preinfusion", value: "0" },
        { subject: "Subject 56", timepoint: "Postinfusion", value: "+" },
      ],
      source: { section: "full-text" as const, location: "Table 5", text: "CD8 0 +" },
    };
    expect(PaperResultSchema.safeParse(qual).success).toBe(true);
    expect(PaperResultSchema.safeParse({
      ...qual,
      observations: [{ subject: "Subject 56", timepoint: "Postinfusion", value: "++++" }],
    }).success).toBe(false);
  });

  it("supports non-inferiority tests, dose-escalation, comparison context, maturity and multiplicity", () => {
    const ni = {
      kind: "observed-proportion" as const,
      endpoint: "Diagnostic accuracy",
      population: "Core needle breast biopsies",
      analysisUnit: "lesions" as const,
      groupBasis: "assigned-treatment" as const,
      assessment: "histopathologic confirmation",
      groups: [
        { group: "16-gauge", numerator: 520, denominator: 530 },
        { group: "14-gauge", numerator: 525, denominator: 535 },
      ],
      hypothesisTest: {
        pValue: 0.0022,
        sidedness: "one-sided" as const,
        testType: "non-inferiority" as const,
        margin: -1.9,
        marginScale: "percentage-points" as const,
      },
      source: { section: "full-text" as const, text: "520 of 530 vs 525 of 535; one-sided noninferiority margin -1.9%, p = 0.0022" },
    };
    expect(PaperResultSchema.safeParse(ni).success).toBe(true);
    expect(unsourcedNumbers(ni)).toEqual([]);

    const dlt = {
      kind: "dose-escalation" as const,
      endpoint: "Dose-limiting toxicities and RP2D",
      population: "Phase 1 solid tumour patients",
      groupBasis: "single-group" as const,
      design: "mTPI-2",
      dltWindow: "28 days after prime and 28 days after boost",
      doseLevels: [
        { level: "DL 1", nEvaluable: 2, nWithDlt: 0 },
        { level: "DLs 2-4", nEvaluable: 17, nWithDlt: 2, dlts: ["grade 4 AST elevation", "grade 3 rhabdomyolysis"] },
      ],
      rp2d: "10^12 VPs ChAd68 and 30 ug samRNA",
      source: { section: "full-text" as const, text: "DL 1 (n = 2): 0 DLTs; DLs 2-4 (2 of 17): 2 DLTs; RP2D 10^12 VPs and 30 ug." },
    };
    expect(PaperResultSchema.safeParse(dlt).success).toBe(true);
    expect(PaperResultSchema.safeParse({ ...dlt, doseLevels: [{ level: "DL 1", nTreated: 2, nWithDlt: 0 }] }).success).toBe(true);
    expect(PaperResultSchema.safeParse({ ...dlt, doseLevels: [{ level: "DL 1", nWithDlt: 0 }] }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...dlt, doseLevels: [{ level: "DL 1", nEvaluable: 2, nWithDlt: 3 }] }).success).toBe(false);

    const confounded = {
      ...pick("35139274", "relative-effect"),
      nEvents: 13,
      maturity: { eventsObserved: 13, eventsPlanned: 50, final: false },
      comparisonContext: {
        comparatorKind: "mixed-era" as const,
        adjustment: { status: "matched" as const, method: "1:1 nearest-neighbor propensity score matching", covariates: ["age", "stage"], balance: "SMD < 0.1" },
        coInterventions: [{ phase: "adjuvant" as const, group: "Immunotherapy", treatment: "adjuvant systemic therapy", percent: 83.1 }],
        confounders: ["historical comparator era"],
        unmeasuredConfounders: ["germline BRCA status"],
        comparatorDrift: { variable: "capecitabine uptake", earlyPercent: 11.1, latePercent: 79.4 },
        clustering: { clusterUnit: "patients" as const, nClusters: 12 },
        robustness: [{ method: "leave-k-out" as const, iterations: 100 }],
      },
    };
    expect(PaperResultSchema.safeParse(confounded).success).toBe(true);
    expect(PaperResultSchema.safeParse({ ...confounded, comparisonContext: {} }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...confounded, maturity: {} }).success).toBe(false);

    const auroc = {
      kind: "model-discrimination" as const,
      model: "CD11c/CD3 ratio",
      predictionTask: "pCR",
      evaluationPopulation: "20 patients",
      evaluationUnit: "patients",
      auroc: 0.75,
      multiplicity: { tests: 75, reported: 6, adjusted: false, selectionRule: "95% CI did not cross 0.5" },
      source: { section: "full-text" as const, text: "6 of 75 pairs had AUROC 0.75 with 95% CI not crossing 0.5" },
    };
    expect(PaperResultSchema.safeParse(auroc).success).toBe(true);
    expect(unsourcedNumbers(auroc)).toEqual([]);
  });

  it("supports non-NCT registrations, paper-level studyDesign, eligibility, cohort overlap and follow-up spread", () => {
    const samplePaper = {
      id: "paper-test-design",
      kind: "paper" as const,
      name: "Test design paper",
      tldr: "A plain summary.",
      summary: "Technical summary.",
      asOf: "2026-12-10",
      journal: "Test Journal",
      year: 2025,
      authors: "Test A, et al.",
      paperType: "case-report" as const,
      whatItMeans: "Meaning.",
      analysisTiming: {
        method: "reverse-kaplan-meier" as const,
        population: "Matched cohort",
        additionalFollowUp: [{
          statistic: "minimum" as const, value: 21, unit: "months" as const, population: "Matched cohort",
          source: { location: "Results", text: "Minimum follow-up was 21 months." },
        }],
        arms: [
          { name: "Control", medianFollowUpMonths: 74.2, spread: { type: "iqr" as const, lower: 22.9, upper: 76.1 } },
          { name: "Immunotherapy", medianFollowUpMonths: 29.2, spread: { type: "iqr" as const, lower: 24.9, upper: 33.4 } },
        ],
      },
      registrations: [
        { registry: "ISRCTN", id: "ISRCTN4382138", relation: "primary-study" as const },
        { registry: "ClinicalTrials.gov", id: "NCT06347068", relation: "preclinical-basis" as const },
      ],
      cohorts: [
        { name: "Discovery", role: "study-cohort" as const, n: 31, period: "2015 to 2019", composition: "18 non-TNBC, 13 TNBC", subgroups: [{ label: "TNBC", n: 13 }] },
      ],
      studyDesign: {
        allocation: {
          method: "randomized" as const,
          ratio: "1:1:1",
          masking: "open-label" as const,
          designType: "factorial" as const,
          factors: [{ name: "Needle", levels: ["16G", "14G"] }],
          unitRandomized: "biopsies",
          sites: 51,
          country: "United Kingdom",
          window: { duration: "12 to 14 days", priorTo: "surgery" },
        },
        arms: [
          { name: "Tailored therapy", role: "experimental" as const, kind: "strategy" as const, description: "Molecularly guided therapy", crossover: { allowed: true, trigger: "progression" } },
        ],
        sampleSize: {
          target: 63,
          powerPercent: 80,
          alpha: 0.05,
          design: "optimal Simon two-stage",
          nullRatePercent: 30,
          alternativeRatePercent: 47,
          stages: [{ n: 21, minResponders: 7 }, { n: 63, minResponders: 30 }],
          margin: -1.9,
          marginScale: "percentage-points" as const,
        },
        eligibility: {
          scope: "tumor-agnostic" as const,
          ageRange: { min: 18 },
          inclusion: ["Advanced solid tumours"],
          exclusion: ["Prior anti-CD19 therapy"],
          relevantSubgroupReported: false,
          cancerMix: [{ cancer: "Breast cancer", n: 40 }],
        },
        unmeasuredConfounders: ["germline BRCA status"],
        protocolDeviations: [{ item: "Carboplatin every 3 weeks instead of weekly", sharePercent: 97 }],
      },
      riskSets: [{ endpoint: "Overall survival", location: "Figure 2B", timeUnit: "months", groups: [
        { name: "Comparator", observations: [{ time: 0, nAtRisk: 28 }, { time: 72, nAtRisk: 0 }] },
      ] }],
      cohortOverlap: [{ paper: "Musall et al.", nPatients: 45, percent: 17 }],
    };
    expect(PaperSchema.safeParse(samplePaper).success).toBe(true);
    expect(PaperSchema.safeParse({
      ...samplePaper,
      analysisTiming: { medianFollowUpMonths: 19.6, spread: { type: "range", lower: 27.4, upper: 4.0 } },
    }).success).toBe(false);

    const sampleTrial = {
      id: "trial-test-rio",
      kind: "trial" as const,
      name: "RIO trial",
      tldr: "Plain summary.",
      summary: "Summary.",
      asOf: "2026-12-10",
      phase: "2" as const,
      setting: "Primary TNBC window of opportunity",
      registrations: [{ registry: "EudraCT", id: "2014-003319-12" }],
      eligibility: { scope: "single-tumor-type" as const, diseaseDefinition: "Primary TNBC or BRCA1/2 mutant breast cancer" },
    };
    expect(TrialSchema.safeParse(sampleTrial).success).toBe(true);
  });

  it("supports time-not-stated rates, not-estimable strata, censored bounds, event counts, score differences and paper endpoint metadata", () => {
    expect(numericText("no dose-limiting toxicities")).toContain("0");
    expect(numericText("no evidence of benefit")).not.toContain("0");
    const src = { section: "full-text" as const, text: "96.8% vs 78.8%, n = 5, 64 events, >24 months, 2.7 points (-5.44 to 0.02; P = 0.02), MID 5.2 to 7.8, scale 0 to 4, 66.6% (n = 2), 10 years." };
    expect(PaperResultSchema.safeParse({
      kind: "landmark-rate",
      endpoint: "Disease-free survival",
      endpointType: "clinical",
      population: "Cohort",
      groupBasis: "measured-characteristic",
      landmark: "time-not-stated",
      followUp: { statistic: "maximum", value: 10, unit: "years" },
      groups: [
        { group: "Carrier", percent: 96.8 },
        { group: "Score 1", percent: "not-estimable", n: 5 },
      ],
      source: src,
    }).success).toBe(true);
    expect(PaperResultSchema.safeParse({
      kind: "landmark-rate",
      endpoint: "Disease-free survival",
      population: "Cohort",
      groupBasis: "single-group",
      landmark: "time-not-stated",
      groups: [{ group: "Score 1", percent: "not-estimable", confidenceInterval: { lower: 10, upper: 20 } }],
      source: src,
    }).success).toBe(false);

    expect(PaperResultSchema.safeParse({
      kind: "duration-bound",
      endpoint: "Duration of response",
      population: "Patients with CR",
      groupBasis: "single-group",
      unit: "months",
      value: 24, relation: "greater-than",
      source: src,
    }).success).toBe(true);
    expect(PaperResultSchema.safeParse({
      kind: "duration-bound",
      endpoint: "Duration of response",
      population: "Patients with CR",
      groupBasis: "single-group",
      unit: "months",
      value: "not-reached", relation: "greater-than",
      source: src,
    }).success).toBe(false);

    expect(PaperResultSchema.safeParse({
      kind: "reported-percentage",
      endpoint: "pCR",
      endpointType: "surrogate",
      population: "BRCA carriers",
      groupBasis: "measured-characteristic",
      assessment: "At surgery",
      groups: [{ group: "BL1", percent: 66.6, numerator: 2 }],
      source: src,
    }).success).toBe(true);
    expect(PaperResultSchema.safeParse({
      kind: "reported-percentage",
      endpoint: "pCR",
      population: "BRCA carriers",
      groupBasis: "single-group",
      assessment: "At surgery",
      groups: [{ group: "BL1", percent: 66.6, numerator: 5, denominator: 2 }],
      source: src,
    }).success).toBe(false);

    expect(PaperResultSchema.safeParse({
      kind: "score-difference",
      endpoint: "Health-related quality of life",
      endpointType: "patient-reported",
      population: "Patients evaluable for PROs",
      groupBasis: "assigned-treatment",
      instrument: "FACT-O TOI",
      measureUnit: "points",
      timepoint: "After 6 cycles",
      itemScale: { min: 0, max: 4, higherIsBetter: true },
      group: "Weekly paclitaxel",
      referenceGroup: "Every-3-week paclitaxel",
      difference: 2.7,
      direction: "decrease",
      confidenceInterval: { levelPercent: 97.5, lower: -5.44, upper: 0.02 },
      minimalImportantDifference: { lower: 5.2, upper: 7.8 },
      model: { type: "linear mixed-effects model", covariates: ["baseline score", "age"] },
      hypothesisTest: { pValue: 0.02, relation: "equal" },
      source: src,
    }).success).toBe(true);
    expect(PaperResultSchema.safeParse({
      kind: "score-difference",
      endpoint: "QoL",
      population: "Cohort",
      groupBasis: "single-group",
      instrument: "FACT-O TOI",
      group: "A",
      referenceGroup: "B",
      difference: 2.7,
      source: src,
    }).success).toBe(false);

    expect(PaperResultSchema.safeParse({
      kind: "event-count", endpoint: "Overall survival", population: "Variant carriers",
      groupBasis: "single-group", groups: [{ group: "Variant carriers", events: 6 }], source: src,
    }).success).toBe(true);

    const paper = graph().kind("paper")[0];
    expect(PaperSchema.safeParse({
      ...paper,
      endpoints: [
        { name: "pCR", role: "primary", endpointType: "surrogate", surrogateFor: "Event-free survival", definedBy: "prespecified", definition: "ypT0/is ypN0" },
        { name: "EFS", role: "not-assessed", rationale: "Not yet mature at this analysis" },
      ],
      analysisStatus: { interim: true, prespecified: false, amendedAfterEnrolment: true, note: "Non-prespecified interim readout" },
      safetyReporting: { status: "in-supplement", note: "Counts in Supplementary Table 1" },
    }).success).toBe(true);
  });

  it("holds regression model details on tests and longitudinal summaries, clustering, decision curves, feature importances and cohort settings", () => {
    const src = { section: "full-text" as const, text: "Adjusted p = 0.008; threshold probabilities exceeding 25%; PE reduction 0.286, ETS 0.233; 38,706 features from 14 patients; repeated 100 times." };

    const adjustedTest = {
      kind: "comparison-test" as const,
      endpoint: "Pathological complete response",
      population: "TNBC cohort",
      groupBasis: "measured-characteristic" as const,
      validation: "external" as const,
      groups: ["LAR", "BL1"],
      adjustment: "adjusted" as const,
      model: { type: "logistic" as const, covariates: ["tumor size", "nodal involvement"] },
      hypothesisTest: { pValue: 0.008, relation: "equal" as const },
      source: src,
    };
    expect(PaperResultSchema.safeParse(adjustedTest).success).toBe(true);

    const interaction = {
      kind: "interaction-test" as const,
      endpoint: "Pathological complete response",
      population: "TNBC cohort",
      groupBasis: "assigned-treatment" as const,
      contrast: "Bevacizumab versus no bevacizumab",
      modifier: "BRCA1/2 mutation status",
      model: { type: "logistic" as const, covariates: ["BRCA1/2 mutation status", "treatment arm"], interactionTerms: ["BRCA1/2 mutation status by treatment arm"] },
      hypothesisTest: { pValue: 0.008, relation: "equal" as const },
      source: src,
    };
    expect(PaperResultSchema.safeParse(interaction).success).toBe(true);

    const longitudinal = {
      kind: "continuous-summary" as const,
      endpoint: "QLQ-C30 global health status",
      population: "KEYNOTE-522 PRO set",
      groupBasis: "assigned-treatment" as const,
      measure: "LS mean change",
      model: { type: "longitudinal" as const, name: "constrained longitudinal data analysis", covariates: ["stratification stratum"], interactionTerms: ["treatment by time point"] },
      groups: [{ group: "Pembrolizumab", summary: { statistic: "mean" as const, value: 0.286 } }],
      source: src,
    };
    expect(PaperResultSchema.safeParse(longitudinal).success).toBe(true);

    const clusteredCorr = {
      kind: "correlation" as const,
      variables: ["ESTIMATE immune score", "ESTIMATE stromal score"] as [string, string],
      population: "Spatial features",
      analysisUnit: "features" as const,
      clustering: { within: "patients" as const, count: 14, accountedFor: false },
      coefficient: "not-stated" as const,
      value: 0.286,
      n: 38706,
      source: src,
    };
    expect(PaperResultSchema.safeParse(clusteredCorr).success).toBe(true);
    expect(unsourcedNumbers(clusteredCorr)).toEqual([]);

    const dcaModel = {
      kind: "model-discrimination" as const,
      model: "MRI nomogram",
      predictionTask: "pCR",
      evaluationPopulation: "External test set",
      evaluationUnit: "patient",
      auroc: 0.286,
      validation: "external" as const,
      development: { resamples: 100 },
      decisionCurve: { thresholdPercentMin: 25, minExclusive: true, outperforms: "treat-all and treat-none" },
      source: src,
    };
    expect(PaperResultSchema.safeParse(dcaModel).success).toBe(true);
    expect(PaperResultSchema.safeParse({ ...dcaModel, decisionCurve: { outperforms: "treat-all" } }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...dcaModel, decisionCurve: { thresholdPercentMin: 50, thresholdPercentMax: 25, outperforms: "treat-all" } }).success).toBe(false);

    expect(PaperResultSchema.safeParse({ ...dcaModel, decisionCurve: { minExclusive: true, thresholdPercentMax: 25, outperforms: "treat-all" } }).success).toBe(false);

    const shap = {
      kind: "feature-importance" as const,
      model: "MRI nomogram",
      predictionTask: "pCR",
      population: "Training set",
      method: "mean absolute SHAP value",
      featuresEvaluated: 14,
      features: [
        { feature: "PE reduction", value: 0.286 },
        { feature: "ETS", value: 0.233 },
      ],
      source: src,
    };
    expect(PaperResultSchema.safeParse(shap).success).toBe(true);
    expect(unsourcedNumbers(shap)).toEqual([]);
    expect(PaperResultSchema.safeParse({ ...shap, features: [{ feature: "PE reduction" }] }).success).toBe(false);

    const cohortShape = PaperSchema.shape.cohorts.safeParse([
      { name: "Discovery cohort", role: "discovery", n: 100, setting: "neoadjuvant" },
      { name: "METABRIC", role: "external-validation", from: "METABRIC", setting: "adjuvant" },
    ]);
    expect(cohortShape.success).toBe(true);
  });

  it("validates differential-expression and pathway-enrichment results, including double-hyphen scientific notation", () => {
    const de = {
      kind: "differential-expression" as const,
      assay: "rna-seq" as const,
      comparison: "Y641-F mutant EZH2 versus control 4T-1 cells",
      population: "4T-1 murine TNBC cell line",
      analysisUnit: "cell-lines" as const,
      groupBasis: "assigned-treatment" as const,
      featuresTested: 21044,
      totalSignificant: 2142,
      upregulated: 805,
      downregulated: 1337,
      thresholds: "Log2FC +1, -1",
      highlightedFeatures: [{ feature: "KRT14", direction: "up" as const, validated: true }],
      source: {
        section: "full-text" as const,
        text: "a total of 21044 common genes were mapped... Volcano plot analysis of the differentially expressed genes (DEGs) with (Log2FC +1, -1, and p > 0.05) criteria revealed 2142 significant DEGs... Out of 2142 DEGs, 805 genes were significantly upregulated, and 1337 genes were significantly downregulated",
      },
    };
    expect(PaperResultSchema.safeParse(de).success).toBe(true);
    expect(unsourcedNumbers(de)).toEqual([]);
    // Reject empty differential-expression (neither counts nor highlighted features)
    expect(PaperResultSchema.safeParse({
      ...de,
      featuresTested: undefined,
      totalSignificant: undefined,
      upregulated: undefined,
      downregulated: undefined,
      highlightedFeatures: undefined,
    }).success).toBe(false);
    // Reject significant count exceeding tested count
    expect(PaperResultSchema.safeParse({ ...de, featuresTested: 100, totalSignificant: 200 }).success).toBe(false);

    const pe = {
      kind: "pathway-enrichment" as const,
      assay: "AmpliSeq RNA-seq",
      comparison: "differential expression associated with pCR",
      population: "eTNBC patients with baseline transcriptome profiling in WSG-ADAPT-TN",
      groupBasis: "observed-outcome" as const,
      geneSetSize: 121,
      pathways: [
        { name: "immune system processes", direction: "enriched" as const, adjustedP: 2.74e-10, adjustedPRelation: "equal" as const },
        { name: "regulation of viral processes", direction: "enriched" as const, adjustedP: 3.09e-4, adjustedPRelation: "equal" as const },
      ],
      source: {
        section: "full-text" as const,
        text: "A gene network analysis on 121 genes whose differential expression was associated with pCR returned significant enrichment for immune system processes (adjusted p = 2.74 × 10^{--10}), regulation of viral processes (adjusted p = 3.09 × 10^{--4})",
      },
    };
    expect(PaperResultSchema.safeParse(pe).success).toBe(true);
    expect(unsourcedNumbers(pe)).toEqual([]);
    expect(numericText("adjusted p = 2.74 × 10^{--10}")).toContain("2.74e-10");
  });

  it("validates geneSignatures, molecularClassifications and reanalysis cohorts on PaperSchema", () => {
    const basePaper = {
      id: "paper-test-omics",
      kind: "paper" as const,
      name: "Test omics paper",
      tldr: "Short summary.",
      summary: "Technical summary.",
      asOf: "2026-12-10",
      journal: "Example journal",
      year: 2026,
      authors: "Author A, et al.",
      paperType: "translational" as const,
      whatItMeans: "Meaning for readers.",
      cohorts: [
        { name: "Primary cohort", role: "discovery" as const, n: 65, unit: "patients" as const },
        {
          name: "Public TNBC scRNA-seq cohort",
          role: "reanalysis" as const,
          from: "Zhang et al., Cancer Cell 2021",
          accession: "GSE169246",
          repository: "GEO",
          description: "Patients with TNBC undergoing anti-PD-L1 plus paclitaxel.",
        },
      ],
      geneSignatures: [{
        name: "PS:pCR",
        geneCount: 5,
        genes: ["APOBEC3C", "APOBEC3D", "LOC285972", "IL15", "UBN2"],
        purpose: "Predict pCR after de-escalated neoadjuvant chemotherapy in early TNBC",
        validatedIn: ["WSG-ADAPT-TN validation set (n = 68)"],
      }],
      molecularClassifications: [{
        name: "TNBC tumour archetypes",
        level: "tumour-subtype" as const,
        basis: "pseudo-bulk cancer-cell scRNA-seq",
        classCount: 4,
        classes: [{
          id: "ARC3",
          label: "Interferon responsive",
          markers: ["IFI27", "CXCL10", "HLA-DRA"],
          targetIds: ["cxcl10", "hla-dra"],
          mapsTo: "Lehmann immunomodulatory (IM)",
          clinicalAssociation: "Associated with higher pCR and longer overall survival in METABRIC",
        }],
        validatedIn: ["METABRIC", "BrighTNess", "I-SPY2"],
      }],
    };
    expect(PaperSchema.safeParse(basePaper).success).toBe(true);
    const externalDataset = basePaper.cohorts[1];
    expect(PaperSchema.safeParse({ ...basePaper, cohorts: [externalDataset] }).success).toBe(true);
    expect(PaperSchema.safeParse({ ...basePaper, cohorts: [basePaper.cohorts[0]] }).success).toBe(false);
    expect(PaperSchema.safeParse({
      ...basePaper,
      cohorts: [externalDataset, { name: "Training", role: "training" }],
    }).success).toBe(false);
    // Reject molecularClassification with neither classCount nor classes
    expect(PaperSchema.safeParse({
      ...basePaper,
      molecularClassifications: [{ name: "Empty", level: "other", basis: "scRNA-seq" }],
    }).success).toBe(false);
  });

  it("validates relative changes, pharmacokinetics, perturbations, tissue-area units and preclinical paper specifications", () => {
    const fold = {
      kind: "relative-change" as const,
      endpoint: "Granzyme B PET mean standardized uptake value",
      population: "4T1 orthotopic tumours in BALB/c mice",
      analysisUnit: "tumours" as const,
      groupBasis: "observed-outcome" as const,
      measure: "SUVmean",
      scale: "fold-change" as const,
      direction: "increase" as const,
      value: 3,
      group: "Responding tumours",
      comparator: "Non-responding tumours",
      timepoint: "Day 6",
      hypothesisTest: { pValue: 0.03, relation: "equal" as const },
      source: { section: "full-text" as const, text: "By day six, in 4T1 tumors, SUVmean was 3x higher (p = 0.03)" },
    };
    expect(PaperResultSchema.safeParse(fold).success).toBe(true);
    expect(unsourcedNumbers(fold)).toEqual([]);

    const pkRange = {
      kind: "pharmacokinetics" as const,
      agent: "CD276 mAb-MMAF/IMQ",
      parameter: "half-life" as const,
      population: "4T1 xenografted BALB/cJ mice",
      analysisUnit: "animals" as const,
      dose: "6.48 to 16.66 mg/kg",
      range: { lower: 1.21, upper: 2.99 },
      unit: "days",
      source: { section: "full-text" as const, text: "The calculated PK values include t1/2 = 1.21 to 2.99 days" },
    };
    expect(PaperResultSchema.safeParse(pkRange).success).toBe(true);
    expect(PaperResultSchema.safeParse({ ...pkRange, unit: undefined }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...pkRange, range: undefined }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...pkRange, range: { lower: 3, upper: 1 } }).success).toBe(false);

    const pkCourse = {
      kind: "pharmacokinetics" as const,
      agent: "cMET CAR T cells",
      parameter: "time-course" as const,
      measure: "cMET CAR mRNA to CD3 mRNA ratio x 100",
      population: "Treated trial patients",
      specimen: "peripheral blood",
      unit: "ratio x 100",
      timeCourse: [
        { timepoint: "Day 0 Pre", subject: "1", detected: false },
        { timepoint: "Day 0 1h Post", subject: "1", value: 0.06, detected: true },
        { timepoint: "Day 25", detectable: 0, evaluable: 4 },
      ],
      source: { section: "full-text" as const, location: "Table 4", text: "Subject 1: Pre ND, 1h Post 0.06; Day 25: 0 of 4 detectable" },
    };
    expect(PaperResultSchema.safeParse(pkCourse).success).toBe(true);
    expect(PaperResultSchema.safeParse({
      ...pkCourse, timeCourse: [{ timepoint: "Day 25", detectable: 5, evaluable: 4 }],
    }).success).toBe(false);

    const perturbed = {
      ...pick("32644110", "median-time-to-event"),
      perturbation: [{ group: "Depleted", target: "CD8+ T cells", method: "antibody-depletion" as const, role: "loss-of-function" as const }],
    };
    expect(PaperResultSchema.safeParse(perturbed).success).toBe(true);

    const tissueDist = {
      kind: "categorical-distribution" as const,
      endpoint: "ATP5A1 IHC staining",
      population: "MDA-MB-231 xenograft sections",
      analysisUnit: "tissue-area" as const,
      groupBasis: "assigned-treatment" as const,
      categories: ["High positive or positive", "Low positive or negative"],
      ordered: true,
      groups: [{ group: "DET", counts: [{ category: "High positive or positive", percent: 8.9 }, { category: "Low positive or negative", percent: 91.1 }] }],
      source: { section: "full-text" as const, text: "8.9% and 91.1% for DET" },
    };
    expect(PaperResultSchema.safeParse(tissueDist).success).toBe(true);

    const paperCheck = PaperSchema.safeParse({
      id: "paper-test-preclinical",
      kind: "paper",
      name: "Test preclinical paper",
      tldr: "Short summary.",
      summary: "Technical summary.",
      status: "established",
      asOf: "2026-12-10",
      journal: "Test Journal",
      year: 2025,
      authors: "Author A, et al.",
      paperType: "basic",
      whatItMeans: "Shows the schema accepts preclinical specifications.",
      productSpecifications: [{
        name: "Test CAR-T",
        modality: "car-t",
        targets: ["ROR1"],
        binder: "R12 rabbit scFv",
        domains: ["4-1BB", "CD3zeta"],
        vectorOrConjugation: "lentivirus",
        cellSource: "autologous 1:1 CD8:CD4 T cells",
        modifications: ["EGFRt"],
      }],
      mechanisticClaims: [{
        from: "Olaparib",
        to: "cGAS/STING pathway",
        relation: "activates",
        evidence: ["knockout", "pharmacological"],
        model: "K14 murine TNBC cells",
      }],
      preclinicalSafety: [{
        agent: "mCAR.SynNotch",
        model: "B-hTROP2 humanized mice",
        readouts: ["body weight", "lung histopathology"],
        outcome: "no-toxicity-observed",
        finding: "No weight loss or lung inflammation observed.",
        onTargetOffTumourAssessed: true,
      }],
    });
    expect(paperCheck.success).toBe(true);
  });

  it("holds paper-level provenance: sponsor roles, competing interests, data access, registrations, related trials, unshown claims and limitations", () => {
    const basePaper = {
      id: "paper-provenance-test",
      kind: "paper" as const,
      name: "Provenance test article",
      tldr: "Plain summary.",
      summary: "Technical summary.",
      asOf: "2026-12-10",
      journal: "Test Journal",
      year: 2025,
      authors: "Author A, et al.",
      paperType: "basic" as const,
      whatItMeans: "What it means.",
    };
    expect(PaperSchema.safeParse({
      ...basePaper,
      fundedBy: {
        sources: ["Sponsor Co"],
        industry: true,
        sponsorRole: { involved: true, roles: ["design", "analysis", "writing", "proprietary-platform"], note: "Sponsor employees designed and analysed the study." },
      },
      dataAvailability: "not-shared",
      dataAccess: { restrictionReason: "Industry alliance restricts sharing raw data.", materialsAvailability: "mta-required" },
      competingInterests: {
        status: "declared",
        items: [{ kind: "patent", party: "Sponsor Co", companyId: "gritstone", authors: "Author A", scope: "this-study", detail: "Pending patent on platform." }],
      },
      registrations: [
        { id: "NCT03060356", registry: "ClinicalTrials.gov", statedIn: "abstract", conflictsWith: "NCT01837602" },
        { id: "NCT01837602", registry: "ClinicalTrials.gov", statedIn: "methods", conflictsWith: "NCT03060356", note: "Abstract and Methods cite different NCT identifiers." },
      ],
      relatedTrials: [{ registration: "NCT06082557", relation: "warns", note: "Preclinical humanized-mouse model showed lethal lung toxicity." }],
      unshownClaims: [{ claim: "Anti-PD1 did not improve in vivo efficacy in a pilot experiment.", status: "data-not-shown", quote: "anti-PD1 blocking antibody in vivo did not enhance the efficacy (data not shown)." }],
      studyLimitations: [{ kind: "retrospective" }, { kind: "regimen-generalizability", detail: "Not tested with checkpoint-inhibitor chemoimmunotherapy." }],
    }).success).toBe(true);

    expect(PaperSchema.safeParse({ ...basePaper, dataAvailability: "in-article", competingInterests: { status: "none-declared" }, fundedBy: { sources: ["Public Grant"], industry: false, sponsorRole: { involved: false } } }).success).toBe(true);

    // Refinements reject inconsistent provenance states.
    expect(PaperSchema.safeParse({ ...basePaper, fundedBy: { sources: ["Public Grant"], industry: false, sponsorRole: { involved: false, roles: ["design"] } } }).success).toBe(false);
    expect(PaperSchema.safeParse({ ...basePaper, competingInterests: { status: "declared" } }).success).toBe(false);
    expect(PaperSchema.safeParse({ ...basePaper, competingInterests: { status: "none-declared", items: [{ kind: "patent" }] } }).success).toBe(false);
    expect(PaperSchema.safeParse({ ...basePaper, dataAccess: {} }).success).toBe(false);
    expect(PaperSchema.safeParse({ ...basePaper, relatedTrials: [{ relation: "warns", note: "Missing trial link." }] }).success).toBe(false);
  });

  it("supports schema-friction extensions for continuous summaries, comparison tests, diagnostic subgroups and cohort composition", () => {
    // 1. continuous-summary: unsigned change direction, per-group hypothesis tests and difference-only model summaries.
    const cs = pick("38211606", "continuous-summary") ?? all.map(({ r }) => r).find((r): r is Extract<PaperResult, { kind: "continuous-summary" }> => r.kind === "continuous-summary")!;
    expect(PaperResultSchema.safeParse({
      ...cs,
      groupBasis: "assigned-treatment",
      referenceGroup: "Control",
      groups: [
        { group: "Control", summary: { statistic: "mean", value: 100 } },
        { group: "Vaccine", summary: { statistic: "mean", value: 36, direction: "decrease" }, hypothesisTest: { pValue: 0.0001, relation: "less-than" } },
      ],
    }).success).toBe(true);
    expect(PaperResultSchema.safeParse({
      ...cs,
      groupBasis: "assigned-treatment",
      referenceGroup: "Missing group",
      groups: [{ group: "Control", summary: { statistic: "mean", value: 100 } }],
    }).success).toBe(false);
    expect(PaperResultSchema.safeParse({
      ...cs,
      groupBasis: "assigned-treatment",
      groups: undefined,
      difference: { value: 2.7, direction: "decrease", comparison: "Weekly versus every 3 weeks", confidenceInterval: { levelPercent: 97.5, lower: -5.44, upper: 0.02 } },
      hypothesisTest: { pValue: 0.02, relation: "equal" },
    }).success).toBe(true);
    expect(PaperResultSchema.safeParse({ ...cs, groups: undefined, difference: undefined }).success).toBe(false);

    // 2. comparison-test: referenceGroup and groupSizes must name compared groups.
    const ct = all.map(({ r }) => r).find((r): r is Extract<PaperResult, { kind: "comparison-test" }> => r.kind === "comparison-test")!;
    expect(PaperResultSchema.safeParse({
      ...ct,
      groups: ["Control", "Treated"],
      referenceGroup: "Control",
      groupSizes: [{ group: "Control", n: 6 }, { group: "Treated", n: 6 }],
    }).success).toBe(true);
    expect(PaperResultSchema.safeParse({ ...ct, groups: ["Control", "Treated"], referenceGroup: "Other" }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...ct, groups: ["Control", "Treated"], groupSizes: [{ group: "Other", n: 6 }] }).success).toBe(false);

    // 3. diagnostic-accuracy: optional subgroup with formation basis.
    const da = all.map(({ r }) => r).find((r): r is Extract<PaperResult, { kind: "diagnostic-accuracy" }> => r.kind === "diagnostic-accuracy")!;
    expect(PaperResultSchema.safeParse({
      ...da,
      subgroup: { definition: "Residual cancer burden category 3", basis: "observed-outcome" },
    }).success).toBe(true);

    // 4. PaperSchema: cohorts[].role "study" and populationComposition.
    const samplePaper = graph().kind("paper")[0];
    expect(PaperSchema.safeParse({
      ...samplePaper,
      cohorts: [
        { name: "Phase Ib trial cohort", role: "study-cohort", n: 29 },
        { name: "Contemporaneous ESBC cohort", role: "comparison", n: 29 },
      ],
      populationComposition: [
        { label: "ERBB2-positive invasive breast cancer", n: 29, percent: 58, cancerId: "breast-her2-positive" },
        { label: "Triple-negative invasive breast cancer", n: 21, percent: 42, cancerId: "tnbc" },
      ],
    }).success).toBe(true);
    expect(PaperSchema.safeParse({
      ...samplePaper,
      populationComposition: [{ label: "Only one group", n: 10 }],
    }).success).toBe(false);
  });

  it("holds effect-modification claims and stated comparisons without overstating them", () => {
    // Synthetic schema fixtures exercise combinations of fields.
    const claim = {
      kind: "effect-modification-claim",
      endpoint: "Pathological complete response",
      population: "Stage I to III triple-negative breast cancer",
      groupBasis: "received-treatment",
      contrast: "Carboplatin versus platinum-free neoadjuvant chemotherapy",
      modifier: "Deleterious germline BRCA1/2 mutation",
      modifierBasis: "measured-characteristic",
      strata: ["BRCA1/2 mutation", "No BRCA1/2 mutation"],
      claim: "differs",
      support: "separate-stratum-tests",
      subgroup: { definition: "Germline BRCA1/2 carriers", basis: "measured-characteristic", containedIn: "Stage I to III triple-negative breast cancer" },
      source: { section: "full-text", text: "Among patients with a deleterious germline BRCA1/2 mutation, 17 (65.4%) out of 26 patients who received carboplatin achieved pCR." },
    };
    expect(PaperResultSchema.safeParse(claim).success).toBe(true);
    expect(PaperResultSchema.safeParse({ ...claim, statedSignificance: "significant" }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...claim, groupBasis: "single-group" }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...claim, hypothesisTest: { pValue: 0.2 } }).success).toBe(false);

    const stated = {
      kind: "stated-comparison",
      endpoint: "Immune cluster area",
      population: "Spatial transcriptomics cohort",
      groupBasis: "measured-characteristic",
      groupAscertainment: "self-reported",
      groups: [{ group: "Caucasian samples", n: 7 }, { group: "African American samples", n: 7 }],
      direction: "Higher IC3 area in Caucasian samples",
      statedSignificance: "significant",
      numbersIn: "Figure 7B",
      testNamed: "Wilcoxon rank-sum test",
      source: { section: "full-text", text: "Furthermore, Caucasian samples contained significantly more IC3 by area, whereas AA samples contained more IC5 by area (Fig. 7B)." },
    };
    expect(PaperResultSchema.safeParse(stated).success).toBe(true);
    expect(PaperResultSchema.safeParse({ ...stated, groups: [stated.groups[0]] }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...stated, hypothesisTest: { pValue: 0.01 } }).success).toBe(false);
  });

  it("distinguishes biomarker roles, external comparators, unstated ratio directions, group sizes and percentage ranges", () => {
    const pcr = {
      kind: "reported-percentage",
      endpoint: "Pathologic complete response",
      population: "Evaluable patients",
      groupBasis: "single-group",
      assessment: "At surgery",
      groups: [{ group: "Chemoimmunotherapy", percent: 58 }],
      biomarkerRole: { supports: "single-regimen-association", describedAs: "predictive", limitStated: true },
      externalComparator: {
        description: "Historical chemotherapy control",
        basis: "assumed-in-design",
        value: 50,
        unit: "percent",
        targetDifference: 15,
        statedDifference: 8,
        authorsConclusion: "target-not-met",
      },
      source: { section: "full-text", text: "pCR was 58% versus 50% historical control; 8% improvement did not reach the 15% target." },
    } as const;
    expect(PaperResultSchema.safeParse(pcr).success).toBe(true);
    expect(unsourcedNumbers(PaperResultSchema.parse(pcr))).toEqual([]);
    expect(PaperResultSchema.safeParse({
      ...pcr, externalComparator: { ...pcr.externalComparator, range: { lower: 40, upper: 60 } },
    }).success).toBe(false);

    const rangePct = {
      kind: "reported-percentage",
      endpoint: "Tumor reduced to half size or less",
      population: "Xenografted tumors",
      groupBasis: "assigned-treatment",
      assessment: "Across two donor experiments",
      groups: [
        { group: "UCARTM1", percent: 40 },
        { group: "UCARTM1-delta-TGFBR2", percentRange: { lower: 60, upper: 75 } },
      ],
      source: { section: "full-text", text: "40% of tumors versus 60 to 75% of tumors." },
    };
    expect(PaperResultSchema.safeParse(rangePct).success).toBe(true);
    expect(PaperResultSchema.safeParse({ ...rangePct, groups: [{ group: "UCARTM1", percent: 40, percentRange: { lower: 40, upper: 50 } }] }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...rangePct, groups: [{ group: "UCARTM1", percentRange: { lower: 75, upper: 60 } }] }).success).toBe(false);

    const hr = {
      ...pick("35139274", "relative-effect"),
      group: "SUVmax > 2.3 versus <= 2.3 (reference not stated)",
      referenceGroup: "not-stated",
      direction: "Higher PFS with SUVmax > 2.3",
    };
    expect(PaperResultSchema.safeParse(hr).success).toBe(true);

    const cmp = {
      kind: "comparison-test",
      endpoint: "Alteration frequency",
      population: "Metastatic versus primary TNBC",
      groupBasis: "measured-characteristic",
      groups: ["Metastatic cfDNA", "Primary TNBC"],
      groupSizes: [{ group: "Metastatic cfDNA", n: 101 }, { group: "Primary TNBC", n: 433 }],
      hypothesisTest: { pValue: 0.05, relation: "less-than", test: "Fisher's exact test" },
      source: { section: "full-text", text: "101 metastatic versus 433 primary tumors, Fisher's exact P < 0.05." },
    };
    expect(PaperResultSchema.safeParse(cmp).success).toBe(true);
    expect(PaperResultSchema.safeParse({ ...cmp, groupSizes: [{ group: "Other", n: 10 }] }).success).toBe(false);

    const diag = {
      kind: "diagnostic-accuracy",
      test: "ddPCR ctDNA at T1",
      referenceStandard: "Relapse",
      population: "RCB 3 patients",
      subgroup: { definition: "RCB 3", basis: "measured-characteristic", containedIn: "All T1 patients" },
      measures: [{ measure: "sensitivity", percent: 100 }],
      source: { section: "full-text", text: "100% sensitivity in RCB 3." },
    };
    expect(PaperResultSchema.safeParse(diag).success).toBe(true);

    const corr = {
      kind: "correlation",
      variables: ["TmS", "Immune score"],
      population: "TCGA TNBC",
      subgroup: { definition: "European ancestry only", basis: "measured-characteristic", containedIn: "TCGA TNBC" },
      coefficient: "spearman",
      value: 0.5,
      source: { section: "full-text", text: "Spearman r = 0.50 in TCGA European ancestry." },
    };
    expect(PaperResultSchema.safeParse(corr).success).toBe(true);
  });
});

describe("shapes added by the lung full-text reviews", () => {
  const find = (pmid: string, match: (r: PaperResult) => boolean) => {
    const found = paperResults[pmid].find(match);
    expect(found, pmid).toBeDefined();
    return found!;
  };

  it("says whether a landmark rate is event-free or a cumulative incidence", () => {
    // RTOG 0617 reports local failure and distant metastasis as incidences, where higher is worse.
    const failure = find("25601342", r => r.kind === "landmark-rate" && r.estimand === "cumulative-incidence");
    expect(PaperResultSchema.safeParse({ ...failure, estimand: "survival" }).success).toBe(false);
  });

  it("marks a risk by attained age apart from a risk by time since entry", () => {
    const risk = {
      kind: "landmark-rate", endpoint: "Colorectal cancer", population: "Synthetic carriers", groupBasis: "single-group",
      landmark: { value: 75, unit: "years" }, timeScale: "attained-age", estimand: "cumulative-incidence",
      groups: [{ group: "Carriers", percent: 40 }], source: { section: "full-text", text: "40% by age 75" },
    };
    expect(PaperResultSchema.safeParse(risk).success).toBe(true);
    expect(PaperResultSchema.safeParse({ ...risk, landmark: { value: 900, unit: "months" } }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...risk, landmark: "time-not-stated" }).success).toBe(false);
  });

  it("preserves the age-zero risk window and the sequencing date as distinct analysis origins", () => {
    const risks = paperResults["40151163"].filter(r => r.kind === "landmark-rate");
    expect(risks).toHaveLength(173);
    for (const risk of risks) {
      expect(risk).toMatchObject({ timeOrigin: "birth", timeScale: "attained-age",
        landmark: { value: 75, unit: "years" }, estimand: "cumulative-incidence" });
    }
    const survival = paperResults["34667026"].filter(r => r.kind === "relative-effect" && r.measure === "hazard-ratio");
    expect(survival).toHaveLength(3);
    for (const result of survival) expect(result).toMatchObject({ timeOrigin: "sequencing" });
  });

  it("holds a model's estimate per 1,000 people without converting it to a percentage", () => {
    const harms = {
      kind: "continuous-summary", endpoint: "Adverse event", population: "Synthetic adults", groupBasis: "single-group",
      measure: "Standardised 30-day risk", measureUnit: "events per 1,000 people",
      groups: [{ group: "Screened", summary: { statistic: "model-estimate", value: 15.4, spread: { type: "confidence-interval", lower: 14.2, upper: 16.7 } } }],
      source: { section: "full-text", text: "15.4 (14.2-16.7) per 1,000" },
    };
    expect(PaperResultSchema.safeParse(harms).success).toBe(true);
  });

  it("preserves restricted mean survival and the randomized arm sizes in KEYNOTE-671", () => {
    const result = find("37272513", r => r.kind === "restricted-mean-time");
    expect(result).toMatchObject({
      restriction: { value: 48, unit: "months" },
      groups: [{ mean: 39.7, n: 397 }, { mean: 36.6, n: 400 }],
      difference: { value: 3.1 },
    });
    if (result.kind !== "restricted-mean-time") throw new Error("Expected a restricted mean");
    expect(PaperResultSchema.safeParse({
      ...result,
      groups: [{ ...result.groups[0], mean: 49 }, result.groups[1]],
    }).success).toBe(false);
  });

  it("uses the reference arm printed in RTOG 0617 for cetuximab failure comparisons", () => {
    const failures = paperResults["25601342"].filter(r => r.kind === "relative-effect" &&
      r.referenceGroup === "Cetuximab" && ["Local failure", "Distant metastasis"].includes(r.endpoint));
    expect(failures).toMatchObject([
      { group: "No cetuximab", estimate: 0.82, endpoint: "Local failure" },
      { group: "No cetuximab", estimate: 0.80, endpoint: "Distant metastasis" },
    ]);
  });

  it("names Fleiss kappa and Kendall's W apart from their two-rater and rank namesakes", () => {
    // Rimm and colleagues scored PD-L1 agreement across 13 pathologists.
    find("28278348", r => r.kind === "correlation" && r.coefficient === "fleiss-kappa");
    find("28278348", r => r.kind === "correlation" && r.coefficient === "kendall-w");
  });

  it("keeps agreement with another assay apart from sensitivity and specificity", () => {
    const agreement = find("35995953", r => r.kind === "diagnostic-accuracy" && r.measures.some(m => m.measure === "positive-percent-agreement"));
    const measures = agreement.kind === "diagnostic-accuracy" ? agreement.measures.map(m => m.measure) : [];
    expect(measures).toContain("negative-percent-agreement");
    expect(measures).not.toContain("sensitivity");
  });

  it("records a printed risk ratio as a risk ratio", () => {
    find("31228622", r => r.kind === "relative-effect" && r.measure === "risk-ratio");
  });

  it("keeps follow-up printed in years without converting it to months", () => {
    const timing = graph().kind("paper").find(p => p.pmid === "37055640")!.analysisTiming;
    expect(timing).toMatchObject({ additionalFollowUp: [{ statistic: "median", value: 4.6, unit: "years" }] });
    expect(timing).not.toHaveProperty("medianFollowUpMonths");
    expect(PaperSchema.shape.analysisTiming.safeParse(timing).success).toBe(true);
    expect(PaperSchema.shape.analysisTiming.safeParse({}).success).toBe(false);
  });
});

describe("full-text reviews", () => {
  it("uses each review's date and preserves later updates to the record", () => {
    for (const [id, review] of Object.entries(pool207Reviews)) {
      const paper = graph().must(id);
      expect(paper.asOf >= review.replace.asOf, id).toBe(true);
      for (const asOf of ["2026-09-22", "2026-12-14"]) {
        const updated = applyFulltextReview({ ...paper, asOf });
        expect(updated.asOf).toBe(asOf > review.replace.asOf ? asOf : review.replace.asOf);
      }
    }
  });

  it("reaches every record it names", () => {
    const g = graph();
    for (const [id, review] of Object.entries({ ...lungReviews.papers, ...lungReviews.trials })) {
      const record = g.must(id) as unknown as Record<string, unknown>;
      for (const [key, value] of Object.entries(review.facts ?? {})) expect(record[key], `${id} ${key}`).toEqual(value);
      for (const [key, ids] of Object.entries(review.add ?? {})) expect(record[key], `${id} ${key}`).toEqual(expect.arrayContaining(ids));
    }
  });

  it("finds every trial fact's numbers in the spans it was read from", () => {
    const numbers = (v: unknown): number[] => typeof v === "number" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(numbers) : [];
    for (const [id, review] of Object.entries(lungReviews.trials)) {
      const text = numericText((review.sourceTexts ?? []).join(" "));
      const missing = numbers(review.facts ?? {}).filter(n => ![String(n), n.toFixed(1), n.toFixed(2)].some(s => text.includes(s)));
      expect(missing, id).toEqual([]);
    }
  });

  it("does not claim QUARTZ showed non-inferiority", () => {
    const g = graph();
    for (const id of ["paper-quartz-lancet-2016", "quartz"]) {
      const record = g.must(id) as { tldr: string; summary: string };
      expect(`${record.tldr} ${record.summary}`, id).not.toMatch(/\bis non-inferior\b|\bwas non-inferior\b|showed non-inferiority/i);
    }
  });
});

describe("shapes the colorectal full texts needed", () => {
  const find = <K extends PaperResult["kind"]>(pmid: string, kind: K, match: (r: Extract<PaperResult, { kind: K }>) => boolean) =>
    paperResults[pmid].find((r): r is Extract<PaperResult, { kind: K }> => r.kind === kind && match(r as Extract<PaperResult, { kind: K }>))!;

  it("can count duration of response from first response", () => {
    const row = find("41154373", "median-time-to-event", r => r.endpoint === "Duration of response");
    expect(PaperResultSchema.parse({ ...row, timeOrigin: "first-response" })).toMatchObject({ timeOrigin: "first-response" });
    expect(PaperResultSchema.safeParse({ ...row, timeOrigin: "response" }).success).toBe(false);
  });

  it("names the events that compete with a cumulative incidence", () => {
    // RAPIDO: disease-related treatment failure.
    const rate = find("36661037", "landmark-rate", r => r.estimand === "cumulative-incidence" && r.competingRisks !== undefined);
    expect(PaperResultSchema.safeParse({ ...rate, estimand: "event-free" }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...rate, competingRisks: undefined }).success).toBe(true);
  });

  it("holds a one-sided bound on a ratio without inventing the other side", () => {
    const ratio = find("35263150", "relative-effect", r => r.confidenceBound !== undefined);
    expect(ratio.confidenceBound).toEqual({ direction: "upper", value: 1.11, levelPercent: 95 });
    expect(ratio.confidenceInterval).toBeUndefined();
    expect(PaperResultSchema.safeParse({ ...ratio, confidenceInterval: { lower: 0.5, upper: 1.11 } }).success).toBe(false);
  });

  it("reads toxicity grades printed as Roman numerals", () => {
    expect(numericText("grade III-V adverse events")).toContain("3-5");
    expect(numericText("phase III trial")).not.toContain("3");
  });

  it("separates treatment-related events, any-cause events and what the events led to", () => {
    const tables = paperResults["40163688"].filter((r): r is Extract<PaperResult, { kind: "adverse-event-table" }> => r.kind === "adverse-event-table");
    expect(new Set(tables.map(t => t.attribution))).toEqual(new Set(["treatment-related", "any-cause"]));
    expect(new Set(tables.flatMap(t => t.leadingTo ?? []))).toEqual(new Set(["dose-reduction", "dose-interruption", "discontinuation", "death"]));
    // Eight and three deaths followed an event of any cause; one of them was put down to treatment.
    expect(tables.filter(t => t.leadingTo === "death").map(t => [t.attribution, t.events[0].counts.map(c => c.n)])).toEqual([["any-cause", [8, 3]], ["treatment-related", [1, 0]]]);
    expect(PaperResultSchema.safeParse({ ...tables[0], attribution: "unrelated" }).success).toBe(false);
  });

  it("keeps follow-up printed in years in the unit and for the patients the article names", () => {
    const timing = graph().kind("paper").find(p => p.pmid === "37883738")!.analysisTiming;
    expect(timing).toMatchObject({ additionalFollowUp: [{ value: 5.1, unit: "years", method: "survivors-only" }] });
    expect(timing).not.toHaveProperty("medianFollowUpMonths");
  });

  it("asserts no direction where the publication contradicts itself", () => {
    // ReTrITA says escalation prolonged progression-free survival in one section and shortened it in the next.
    expect(paperResults["41154373"].filter(r => r.kind === "relative-effect" && r.endpoint === "Progression-free survival")).toEqual([]);
    expect(find("41154373", "median-time-to-event", r => r.endpoint === "Progression-free survival").sourceConflict?.note).toBeTruthy();
    expect(find("41154373", "median-time-to-event", r => r.endpoint === "Duration of response").population).toContain("complete or partial response");
  });

  it("keeps a rate per person-years apart from a proportion, and reads its spaced thousands", () => {
    const source = { section: "full-text" as const, text: "All cause | 26 409 | 1483 (1465–1501) per 100 000 person-years" };
    const rate = { kind: "incidence-rate", endpoint: "All-cause mortality", population: "P", groupBasis: "single-group", perPersonYears: 100000, groups: [{ group: "A", rate: 1483, events: 26409, confidenceInterval: { lower: 1465, upper: 1501 } }], source };
    expect(unsourcedNumbers(PaperResultSchema.parse(rate))).toEqual([]);
    expect(PaperResultSchema.safeParse({ ...rate, perPersonYears: 0 }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...rate, groups: [{ group: "A", events: 26409 }] }).success).toBe(false);
    // A plain space still separates two numbers.
    expect(numericText("26 409")).toBe("26 409");
    expect(PaperResultSchema.safeParse({ kind: "relative-effect", measure: "rate-ratio", endpoint: "E", population: "P", groupBasis: "assigned-treatment", group: "A", referenceGroup: "B", estimate: 1.08, confidenceInterval: { lower: 0.91, upper: 1.28 }, source }).success).toBe(true);
  });

  it("keeps an area under the precision-recall curve out of the AUROC field", () => {
    const source = { section: "full-text" as const, text: "AUPRC: 0.85 (0.829–0.90)" };
    const pr = { kind: "model-discrimination", model: "M", predictionTask: "T", evaluationPopulation: "P", evaluationUnit: "patient", metric: "auprc", auprc: 0.85, confidenceInterval: { lower: 0.829, upper: 0.9 }, source };
    expect(unsourcedNumbers(PaperResultSchema.parse(pr))).toEqual([]);
    expect(unsourcedNumbers(PaperResultSchema.parse({ ...pr, auprc: 0.12 }))).toEqual([0.12]);
    const { auprc, ...bare } = pr;
    expect(PaperResultSchema.safeParse(bare).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...bare, auroc: auprc }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...pr, auroc: 0.96 }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...pr, metric: "auroc" }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...pr, confidenceInterval: { lower: 82.9, upper: 90 } }).success).toBe(false);
  });

  it("keeps a yearly difference whose arms were not printed apart from a rate", () => {
    const early = find("33271092", "continuous-summary", r => r.endpoint === "Disease-free survival" && r.timepoint === "3 years");
    expect(early.groups).toBeUndefined();
    expect(early.difference).toMatchObject({ value: -0.9, comparison: "3 months minus 6 months" });
  });
});

describe("a number needed to screen, invite, treat or diagnose", () => {
  // ERSPC, PMID 41160819, Table 2, the 23-year row.
  const source = { section: "full-text" as const, location: "Table 2", text: "23 yr 0.87 (0.80–0.95) 13 0.22 (0.11–0.33) 456 (306–943) 12 (8–26)" };
  const invite = {
    kind: "number-needed", action: "invite", endpoint: "Prostate cancer mortality", population: "P", groupBasis: "assigned-treatment",
    group: "Invited to screening", referenceGroup: "Not invited", estimate: 456,
    confidenceInterval: { levelPercent: 95, lower: 306, upper: 943 }, horizon: { value: 23, unit: "years" }, source,
  };

  it("holds the printed figure, its interval and its period", () => {
    expect(unsourcedNumbers(PaperResultSchema.parse(invite))).toEqual([]);
  });

  it("takes an interval as optional and a median follow-up in place of a fixed period", () => {
    const { confidenceInterval, horizon, ...bare } = invite;
    expect(confidenceInterval && horizon).toBeTruthy();
    expect(PaperResultSchema.safeParse({ ...bare, horizon }).success).toBe(true);
    expect(PaperResultSchema.safeParse({ ...bare, followUp: { statistic: "median", value: 23, unit: "years" } }).success).toBe(true);
    expect(PaperResultSchema.safeParse(bare).success).toBe(false);
  });

  it("rejects a figure the source does not print, one group alone and a bound at or below nothing", () => {
    // The inverse of the printed risk difference, 100 / 0.22, is not the printed 456.
    expect(unsourcedNumbers(PaperResultSchema.parse({ ...invite, estimate: 455 }))).toEqual([455]);
    expect(PaperResultSchema.safeParse({ ...invite, groupBasis: "single-group" }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...invite, confidenceInterval: { lower: 0, upper: 943 } }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...invite, action: "harm" }).success).toBe(false);
  });

  it("checks the counts printed behind the figure too", () => {
    const screen = { ...invite, action: "screen", eventsPrevented: 415, denominators: [{ group: "Screened", n: 40621 }] };
    expect(unsourcedNumbers(PaperResultSchema.parse(screen)).sort()).toEqual([40621, 415].sort());
  });
});

describe("figures printed with thousands commas", () => {
  it("joins every group of a figure over a million and leaves a list of small numbers alone", () => {
    expect(numericText("2,842 | 1,576,329 | 180 (174-187)")).toBe("2842 | 1576329 | 180 (174-187)");
    expect(numericText("grades 1,2 and 12,34")).toBe("grades 1,2 and 12,34");
  });
});

describe("bare flattened powers of ten and multiplicative words", () => {
  it("reads double-operator p and q thresholds with or without spacing", () => {
    for (const text of ["q=<10−6", "p=<10-6", "p = < 10−6"]) {
      expect(Number(numericText(text).split(" ").at(-1))).toBe(1e-6);
    }
    expect(numericText("age = < 10-12 years")).toBe("age = < 10-12 years");
  });

  it("recognises negative powers immediately after comparison signs without requiring a standalone p or q", () => {
    for (const sign of ["<", "≤", "=", ">", "≥"]) {
      expect(numericText("p-value" + sign + "10−16")).toContain("1e-16");
    }
    expect(numericText("P<10-8")).toContain("1e-8");
    expect(numericText("10-12 months, age ≥ 10-12 years, x=10-8.5")).toBe("10-12 months, age ≥ 10-12 years, x=10-8.5");
  });

  it("expands bare p/q powers of ten and explicit carets without touching hyphenated ranges", () => {
    expect(numericText("P < 10−3, p=10-8, q<10-16, and 10^-6")).toContain("0.001");
    expect(numericText("P < 10−3, p=10-8, q<10-16, and 10^-6")).toContain("1e-8");
    expect(numericText("P < 10−3, p=10-8, q<10-16, and 10^-6")).toContain("1e-16");
    expect(numericText("P < 10−3, p=10-8, q<10-16, and 10^-6")).toContain("0.000001");
    expect(numericText("p = 4*10−4 and 3.7*10−8")).toContain("0.0004");
    expect(numericText("p = 4*10−4 and 3.7*10−8")).toContain("3.7e-8");
    expect(numericText("follow-up was 10-12 months")).toBe("follow-up was 10-12 months");
  });

  it("accepts doubled as a relative-effect estimate of 2 without leaking 2 into counts", () => {
    const ratio = PaperResultSchema.parse({
      kind: "relative-effect",
      measure: "rate-ratio",
      endpoint: "Driver mutation burden",
      population: "Current vs never smokers",
      groupBasis: "measured-characteristic",
      group: "Current smokers",
      referenceGroup: "Never smokers",
      estimate: 2,
      hypothesisTest: { pValue: 0.0003 },
      source: { section: "full-text", location: "Results", text: "Driver mutation burden doubled in current smokers (p = 0.0003)." },
    });
    expect(unsourcedNumbers(ratio)).toEqual([]);

    const count = PaperResultSchema.parse({
      kind: "observed-proportion",
      endpoint: "Mutations",
      assessment: "investigator-assessed",
      population: "Cohort",
      groupBasis: "single-group",
      groups: [{ group: "All", numerator: 2, denominator: 10 }],
      source: { section: "full-text", location: "Results", text: "Burden doubled across 10 patients." },
    });
    expect(unsourcedNumbers(count)).toEqual([2]);
  });
});

describe("publication results read from the article's own text", () => {
  const counted = {
    kind: "observed-proportion", endpoint: "Pathological complete response", population: "Arm A", groupBasis: "single-group",
    assessment: "At surgery",
    source: { section: "full-text" as const, text: "A pCR was obtained in 34 of 63 patients (54%)." },
  };

  it("keeps the percentage a publication prints beside its counts, and never one it does not print", () => {
    const printed = PaperResultSchema.parse({ ...counted, groups: [{ group: "Arm A", numerator: 34, denominator: 63, percent: 54 }] });
    expect(unsourcedNumbers(printed)).toEqual([]);
    // 34 of 63 is 53.97%: a computed figure the article does not print is not sourced.
    const computed = PaperResultSchema.parse({ ...counted, groups: [{ group: "Arm A", numerator: 34, denominator: 63, percent: 53.97 }] });
    expect(unsourcedNumbers(computed)).toEqual([53.97]);
    const kept = all.filter(({ r }) => r.kind === "observed-proportion" && r.groups.some(g => g.percent !== undefined));
    expect(kept.length).toBeGreaterThan(100);
  });

  it("links a result to a biomarker definition its paper holds, and says which text was read when known", () => {
    const FULLTEXT_BIOMARKER_PMIDS = [
      "34173924", "41411609", "32423906", "38254917", "36405725", "42291245", "36283023", "35377948", "40833744",
      "40421023", "32471999", "35086949", "33633150", "41707645", "32949350", "40069763", "37578666", "31717320",
      "39308141", "29378733", "36627285", "33242536", "39213364", "29791287", "26863315", "31069589", "29228315",
      "31162838", "33963012", "41708895", "34580291", "29980239", "39948122", "39298718", "32071339", "39266535",
      "34638323", "39466024", "40833777", "28270498", "36056374", "40140821", "40152443", "40736162", "32592435",
      "39762422", "38238616", "41889691", "33599688", "26931369", "34193879", "41481418", "38345692", "39478493",
      "35970920", "31137681", "31015319", "36831368", "36230495", "34911956", "40590696", "38538867", "40009381",
      "41662447", "41708868", "32278621", "34910554", "37377890", "37991778", "39514406", "39389969", "41530404",
      "29298117", "40425233", "36318382", "40903191", "31796517", "42545411", "29310602", "36446780", "37674077",
      "37882661", "32373345", "34253579", "42129561", "38111587", "39186778", "35403824", "40675986",
    ] as const;
    const papersByPmid = new Map(graph().kind("paper").map(p => [p.pmid ?? p.pubmedIndex?.pmid, p]));
    for (const pmid of FULLTEXT_BIOMARKER_PMIDS) {
      const paper = papersByPmid.get(pmid);
      expect(paper?.biomarkerDefinitions?.length, pmid).toBeGreaterThan(0);
      const names = new Set(paper!.biomarkerDefinitions!.map(b => b.name));
      for (const row of paperResults[pmid] ?? []) {
        const biomarker = "biomarker" in row ? row.biomarker : undefined;
        if (biomarker) expect(names.has(biomarker), `${paper!.id}: ${biomarker}`).toBe(true);
      }
    }
    // PMID 42291245 was first read as a bioRxiv preprint whose figures differ from the published article.
    expect(graph().kind("paper").find(p => p.pmid === "42291245")?.reading?.version).toBe("published");
  });

  it("says which version was read where a paper was taken from an author manuscript or a preprint", () => {
    const all = graph().kind("paper");
    const byPmid = new Map<string, typeof all>();
    for (const p of all) {
      const pmid = p.pmid ?? p.pubmedIndex?.pmid;
      if (pmid) byPmid.set(pmid, [...(byPmid.get(pmid) ?? []), p]);
    }
    const version = (pmid: string) => byPmid.get(pmid)?.find(p => p.reading)?.reading?.version;
    // The copies read for these three were an author manuscript and two journal pre-proofs.
    for (const pmid of ["31796517", "33242536", "38369015"]) expect(version(pmid), pmid).toBe("accepted-manuscript");
    // Read as the bioRxiv preprint. The published article is in PubMed Central.
    expect(version("40675986")).toBe("preprint");
    for (const [pmid, reading] of Object.entries(paperReadings)) {
      const papers = (byPmid.get(pmid) ?? []).filter(p => p.reportedResults?.length);
      expect(papers.length, pmid).toBeGreaterThan(0);
      // A keyed reading reaches the paper unchanged. A record that states its own reading is not keyed here.
      for (const p of papers) expect(p.reading, pmid).toEqual(reading);
      if (reading.source === "PubMed Central") expect(reading.pmcid, pmid).toMatch(/^PMC\d+$/);
    }
  });
});
