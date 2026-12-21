import { describe, expect, it } from "vitest";
import { paperResults } from "@/data/paper-results";
import { graph } from "@/lib/graph";
import type { Paper, Trial } from "@/lib/schema";
import { PaperResultSchema } from "@/lib/paper-result";
import { resultRegistries, type ResultRegistry } from "@/lib/ask-paper-results";
import { paperResultsV3Reader } from "@/lib/paper-results-v3";
import type { CanonicalCode } from "@/lib/canonical-endpoints";
import type { PaperResultsV3 } from "@/lib/paper-result-v3";
import { evaluateConsistency } from "./eval-corpus-consistency";

const getTrial = (id: string): Trial => {
  const e = graph().must(id);
  if (e.kind !== "trial") throw new Error(id);
  return e;
};
const getPaper = (id: string): Paper => {
  const e = graph().must(id);
  if (e.kind !== "paper") throw new Error(id);
  return e;
};

const pmid = "31011206";
const results = paperResults[pmid].map(r => PaperResultSchema.parse(r));
const trial = getTrial("i-predict");
const paper = { id: "report", name: "I-PREDICT", kind: "paper" as const, pmid, doi: trial.outcomes![0].source!.split("doi.org/")[1],
  trials: [trial.id], caveats: [] as string[], summary: "", tldr: "", reportedResults: results };
const card = () => ({ id: trial.id, outcomes: structuredClone(trial.outcomes!), keyPapers: [paper.id], links: [] });
const run = (t = card(), p = paper, rows = results) => evaluateConsistency([t], [p], { [pmid]: rows });

describe("corpus cross-surface consistency", () => {
  it("checks NALA's overall survival P even when the card explains the abstract conflict", () => {
    const id = "32678716";
    const rows = [PaperResultSchema.parse(paperResults[id].find(r => "id" in r && r.id === "b25-nala-os"))];
    const nala = getTrial("nala");
    const outcome = structuredClone(nala.outcomes!.find(o => o.endpoint === "Overall survival")!);
    const article = { ...paper, pmid: id, id: "nala-report", name: "NALA", trials: [nala.id],
      doi: outcome.source!.split("doi.org/")[1], reportedResults: rows };
    const evaluate = () => evaluateConsistency([{ id: nala.id, outcomes: [outcome], links: [], keyPapers: [] }], [article], { [id]: rows });
    expect(outcome.arms[0].note).toMatch(/abstract.*0\.2098/i);
    expect(evaluate().counts).toMatchObject({ fields: 4, differences: 0 });
    outcome.p = "0.2098";
    const report = evaluate();
    expect(report.differences).toMatchObject([{ field: "pValue", verified: 0.2086 }]);
    expect(report.belowFloor).toContain("New trial differences");
  });

  it("checks treatment uptake, DCR and PFS and accepts their distinct populations and rounded medians", () => {
    const report = run();
    expect(report.counts).toMatchObject({ compared: 3, fields: 12, differences: 0 });
    expect(report.stalePapers).toEqual([]);
    expect(report.unreferenced).toEqual([]);
  });

  it("catches the pre-fix I-PREDICT card even if the table lists the arms in another order", () => {
    const t = card(), dcr = t.outcomes.find(o => o.endpoint.startsWith("Disease control"))!;
    [dcr.arms[0].n, dcr.arms[1].n] = [28, 55];
    dcr.arms.reverse();
    const report = run(t);
    expect(report.differences).toHaveLength(2);
    expect(report.differences).toEqual(expect.arrayContaining([
      expect.objectContaining({ field: "n", card: 55, verified: 49 }),
      expect.objectContaining({ field: "n", card: 28, verified: 20 }),
    ]));
    expect(report.belowFloor).toContain("New trial differences");
  });

  it("checks a unique aligned estimate, interval and exact P but skips subgroups, bounds and unrelated reports", () => {
    const t = card(), o = t.outcomes.find(o => o.hr)!;
    const rows = results.filter(r => "id" in r && r.id?.endsWith("ms-pfs-multi-hr"));
    o.hr = 0.5;
    o.ci = [0.25, 0.8];
    o.p = "0.002";
    expect(run(t, paper, rows).differences.map(d => d.field)).toEqual(["hr", "ciLower", "ciUpper", "pValue"]);
    o.p = "<0.01";
    expect(run(t, paper, rows).differences).toHaveLength(3);
    expect(run(t, paper, rows.map(r => ({ ...r, subgroup: { definition: "Subset", basis: "measured-characteristic" as const,
      containedIn: "All" } }))).counts.fields).toBe(0);
    o.source = "https://example.org/unrelated";
    expect(run(t, paper, rows).counts.fields).toBe(0);
  });

  it("does not compare disease control defined at a different duration", () => {
    const t = card(), dcr = t.outcomes.find(o => o.endpoint.startsWith("Disease control"))!;
    dcr.endpoint = dcr.endpoint.replace("6 months", "3 months");
    dcr.arms[0].n = 28;
    expect(run(t).counts).toMatchObject({ compared: 2, differences: 0 });
  });

  it("checks an arm value but respects a different denominator explained in the note", () => {
    const t = card(), a = t.outcomes.find(o => o.endpoint.startsWith("Disease control"))!.arms;
    a[0].value = 60;
    a[1].n = 55;
    a[1].note = "Denominator includes all treated patients instead of those evaluable for response.";
    expect(run(t).differences.map(d => d.field)).toEqual(["value"]);
  });

  it.each([
    { caveats: ["OnCo read the abstract, not the full text."] },
    { caveats: ["The abstract does not say how cases were collected."] },
    { caveats: ["No follow-up of treated women is reported in the abstract."] },
    { limitations: ["The indexed abstract does not report follow-up."] },
    { summary: "The figures were transcribed from the abstract." },
    { summary: "Only the abstract was available." },
    { limitations: ["Full text was unavailable."] },
  ])("detects stale access statements only after body extraction in %o", patch => {
    const p = { ...paper, ...patch };
    const report = run(card(), p);
    expect(report.stalePapers).toHaveLength(1);
    expect(report.floors).toMatchObject({ stale: 0, unreferenced: 0 });
    expect(report.belowFloor).toContain("New stale caveats");
    const abstract = results.map(r => ({ ...r, source: { ...r.source, section: "abstract" as const } }));
    expect(run(card(), p, abstract).stalePapers).toHaveLength(0);
    expect(run(card(), { ...paper, caveats: ["From the full text, not only the abstract.", "The abstract reports a different estimate."] }).stalePapers).toHaveLength(0);
  });

  it("checks each conflict against the assembled paper, even if a different notice survives", () => {
    const conflict = results.find(r => "id" in r && r.id?.endsWith("ms-pfs-multi-hr"))!;
    const p = { ...paper, reportedResults: results.map(r => r === conflict ? { ...r, sourceConflict: undefined } : r) };
    const report = run(card(), p);
    expect(report.unreferenced).toEqual([{ pmid, row: "p414-31011206-t2-ms-pfs-multi-hr" }]);
    expect(report.belowFloor).toContain("Unreferenced conflicts");
    expect(report.counts.paperPmids).toBe(0);
    expect(evaluateConsistency([], [], { [pmid]: results }).unreferenced.length).toBe(report.counts.conflictRows);
  });
});

type Outcome = Trial["outcomes"][number];
const single = { groupBasis: "single-group", population: "All participants",
  source: { section: "full-text", text: "Synthetic result for the matching test" } };
const median = { ...single, kind: "median-time-to-event", endpoint: "Overall survival", unit: "months",
  groups: [{ group: "A", median: 8.2 }] };
const survival = { endpoint: "Median OS", unit: "months", arms: [{ name: "A", value: 8.2 }] };
const response = { ...single, kind: "observed-proportion", endpoint: "Objective response", assessment: "Best on study",
  groups: [{ group: "A", numerator: 3, denominator: 8 }] };
const rate = { endpoint: "ORR", unit: "%", arms: [{ name: "A", n: 8, value: 37.5, note: "3 of 8" }] };
const compare = (outcome: Outcome, raw: unknown[], metadata: Partial<Parameters<typeof evaluateConsistency>[1][number]> = {}) => {
  const rows = raw.map(r => PaperResultSchema.parse(r));
  return evaluateConsistency([{ id: "test", outcomes: [outcome], keyPapers: [paper.id], links: [] }],
    [{ ...paper, trials: ["test"], reportedResults: rows, ...metadata }], { [pmid]: rows });
};

describe("Check D: reader-facing paper prose", () => {
  const nala = paperResults["32678716"].find(r => "id" in r && r.id === "b25-nala-os")!;
  const cr = paperResults["28379796"].find(r => "id" in r && r.id === "p08-heme-ifm2009-cr")!;
  const testPaper = (metadata: Partial<Parameters<typeof evaluateConsistency>[1][number]>, raw: unknown[] = [nala]) => {
    const rows = raw.map(r => PaperResultSchema.parse(r));
    const article = { ...paper, pmid: "32678716", reportedResults: rows, ...metadata };
    return evaluateConsistency([], [article], { [article.pmid]: rows });
  };

  it("fails the exact formerly exempt NALA abstract until its caveat is supplied", () => {
    const live = getPaper("paper-nala-j-clin-oncol-2020");
    const { id, summary, caveats } = live;
    const report = testPaper({ id, summary });
    expect(report.floors).toMatchObject({ differences: 0, paperDifferences: 0, stale: 0, unreferenced: 0 });
    expect(report.counts).toMatchObject({ paperDifferences: 1, newPaperDifferences: 1 });
    expect(report.belowFloor).toContain("New paper differences");
    expect(testPaper({ id, summary, caveats }).paperDifferences).toEqual([]);
  });

  it("detects a repeated abstract P, including broken decimal spacing", () => {
    const id = "paper-nala-j-clin-oncol-2020";
    const summary = "The OS HR was 0.88 (95% CI, 0.72 to 1.07; P =. 2098).";
    const report = testPaper({ id, summary });
    const nalaId = "id" in nala ? nala.id : undefined;
    expect(report.newPaperDifferences).toMatchObject([{ field: "summary", row: nalaId, statistic: "P", reported: "0.2098", verified: "0.2086" }]);
    expect(report.belowFloor).toContain("New paper differences");
    expect(testPaper({ summary, caveats: ["The abstract gives P = .2098 but the Results give P = .2086."] }).paperDifferences).toEqual([]);
    expect(testPaper({ summary, findings: ["Overall survival P = 0.2086 in the paper."] }).paperDifferences).toEqual([]);
    expect(testPaper({ summary, caveats: ["The summary reproduces the abstract."] }).newPaperDifferences).toHaveLength(1);
  });

  it("binds the P to the response endpoint and accepts disclosure anywhere in the paper", () => {
    const findings = ["Complete response was more frequent (P = 0.03)."];
    expect(testPaper({ findings }, [cr]).paperDifferences).toMatchObject([{ field: "findings", reported: "0.03", verified: "0.006" }]);
    expect(testPaper({ findings, caveats: ["The abstract and Table 2 disagree on complete response."] }, [cr]).paperDifferences).toEqual([]);
    expect(testPaper({ findings: ["Complete response P = 0.03 in the abstract, 0.006 in Table 2."] }, [cr]).paperDifferences).toEqual([]);
  });

  it.each(["Progression-free survival P = .2098.", "OS P < 0.2098.", "OS HR 0.2098.", "OS P = 0.20981.",
    "OS was similar. PFS P = 0.2098.", "OS in the subgroup P = 0.2098.", "OS was unchanged but PFS P = 0.2098."])(
    "ignores bounds, different endpoints, statistics, and subgroups: %s", tldr => {
      expect(testPaper({ tldr }).paperDifferences).toEqual([]);
    });

  it("requires a unique analysis and independently verified body text", () => {
    const tldr = "Overall survival P = 0.2098.";
    expect(testPaper({ tldr }, [nala, { ...nala, id: "other", source: single.source }]).paperDifferences).toEqual([]);
    expect(testPaper({ tldr }, [{ ...nala, source: { ...nala.source, section: "abstract" } }, response]).paperDifferences).toEqual([]);
    expect(testPaper({ tldr }, [{ ...nala, hypothesisTest: { pValue: 0.2086, relation: "less-than" } }]).paperDifferences).toEqual([]);
  });

  it("requires the matching statistic for a ratio and compares a confidence interval as a pair", () => {
    const row = { ...nala, sourceConflict: { location: "Abstract", text: "OS HR 0.82, 95% CI 0.71 to 1.07.", note: "Different HR and interval." } };
    expect(testPaper({ tldr: "Overall survival hazard ratio 0.82 (95% CI 0.71–1.07)." }, [row]).paperDifferences
      .map(d => d.statistic)).toEqual(["HR", "95% CI"]);
    expect(testPaper({ tldr: "Overall survival odds ratio 0.82 (95% CI 0.71–1.17)." }, [row]).paperDifferences).toEqual([]);
    const odds = { ...row, measure: "odds-ratio", sourceConflict: { ...row.sourceConflict, text: "OS odds ratio 0.82." } };
    expect(testPaper({ tldr: "Overall survival OR 0.82." }, [odds]).paperDifferences).toMatchObject([{ statistic: "OR" }]);
  });

  it("checks the conflicting percentage without confusing the two biopsy populations", () => {
    const row = paperResults["31408474"].find(r => "id" in r && r.id === "31408474-t2-biopsy-cin2plus")!;
    const summary = "CIN2+ prevalence in HPV-positive women was 6.8% for Groups II/III.";
    expect(testPaper({ summary }, [row]).paperDifferences).toMatchObject([{ statistic: "%", reported: "6.8", verified: "7.3" }]);
    expect(testPaper({ summary, caveats: ["Table 2 shows 7.3% of biopsied women."] }, [row]).paperDifferences).toEqual([]);
    expect(testPaper({ summary: "CIN2+ prevalence in Group I was 6.8%." }, [row]).paperDifferences).toEqual([]);
  });

  it("checks gross participant errors only against one explicit patient total", () => {
    expect(testPaper({ participants: 80 }, [response]).newPaperDifferences).toMatchObject([{ field: "participants", verified: "8" }]);
    expect(testPaper({ participants: 80 }, [{ ...median, nAnalysed: 8 }]).counts.participantChecks).toBe(1);
    expect(testPaper({ participants: 9 }, [response]).paperDifferences).toEqual([]);
    for (const patch of [{ analysisUnit: "lesions" }, { population: "Patients evaluable at week 2" }, { analysisSet: "safety" },
      { subgroup: { definition: "Responders", basis: "measured-characteristic" } }]) {
      expect(testPaper({ participants: 80 }, [{ ...response, ...patch }]).counts.participantChecks).toBe(0);
    }
    expect(testPaper({ participants: 80 }, [{ ...response, cohort: "one" }, { ...response, cohort: "two" }]).counts.participantChecks).toBe(0);
    expect(testPaper({ participants: 80 }, [{ ...response, nAnalysed: 10 }]).counts.participantChecks).toBe(0);
  });
});

describe("matching a named analysis independently of its numbers", () => {
  it.each([
    ["ORR", "Overall response rate"], ["ORR", "Objective response"], ["CR", "Complete response rate"],
    ["DCR", "Disease control rate"], ["pCR", "Pathological complete response"], ["pCR", "Pathologic complete response"],
  ])("checks %s counts and rounded percentage against %s", (endpoint, label) => {
    const rows = [{ ...response, endpoint: label }];
    const o = { ...rate, endpoint };
    expect(compare(o, rows).counts).toMatchObject({ compared: 1, fields: 3, differences: 0 });
    const broken = { ...o, arms: [{ name: "A", n: 9, value: 40, note: "4/9" }] };
    expect(compare(broken, rows).differences.map(d => d.field)).toEqual(["n", "value", "numerator"]);
    const noCount = { ...o, arms: [{ name: "A", note: "3 of 9" }] };
    expect(compare(noCount, rows).differences).toMatchObject([{ field: "n", card: 9, verified: 8 }]);
  });

  it.each([
    ["OS", "Overall survival"], ["PFS", "Progression-free survival"], ["EFS", "Event-free survival"],
    ["DFS", "Disease-free survival"], ["iDFS", "Invasive disease-free survival"], ["RFS", "Recurrence-free survival"],
    ["MFS", "Metastasis-free survival"], ["DoR", "Duration of response"], ["rPFS", "Imaging-based progression-free survival"],
  ])("checks single-arm median %s against %s", (endpoint, label) => {
    const o = { ...survival, endpoint: "Median " + endpoint };
    const row = { ...median, endpoint: label };
    expect(compare(o, [row]).counts).toMatchObject({ fields: 1, differences: 0 });
    expect(compare(o, [{ ...row, groups: [{ group: "A", median: 9 }] }]).differences)
      .toMatchObject([{ field: "value", card: 8.2, verified: 9 }]);
  });

  it("checks printed single-arm percentages and 95% bounds without inventing counts", () => {
    const row = { ...response, kind: "reported-percentage", groups: [{ group: "A", percent: 37.5,
      confidenceInterval: { levelPercent: 95, lower: 10, upper: 70 } }] };
    const o: Outcome = { ...rate, ci: [10, 70] };
    expect(compare(o, [row]).counts).toMatchObject({ fields: 3, differences: 0 });
    o.ci = [12, 68];
    expect(compare(o, [row]).differences.map(d => d.field)).toEqual(["ciLower", "ciUpper"]);
    expect(compare(o, [{ ...row, groups: [{ group: "A", percent: 37.5,
      confidenceInterval: { levelPercent: 90, lower: 10, upper: 70 } }] }]).counts.fields).toBe(1);
  });

  it("requires arm identity, direction and one reader for a median and its HR, interval and exact P", () => {
    const o: Outcome = { endpoint: "PFS (BICR)", unit: "months", hr: 0.67, ci: [0.5, 0.9], p: "P = .017",
      arms: [{ name: "A + B", value: 11, note: "95% CI 9 to 14" }, { name: "C", value: 7 }] };
    const base = { ...single, endpoint: "Progression-free survival by blinded independent central review",
      groupBasis: "assigned-treatment", reader: "central" };
    const med = { ...base, kind: "median-time-to-event", unit: "months", groups: [{ group: "C", median: 7 },
      { group: "A plus B", median: 11, confidenceInterval: { levelPercent: 95, lower: 9, upper: 14 } }] };
    const effect = { ...base, kind: "relative-effect", measure: "hazard-ratio", group: "A with B", referenceGroup: "C",
      estimate: 0.67, confidenceInterval: { levelPercent: 95, lower: 0.5, upper: 0.9 }, hypothesisTest: { pValue: 0.017 } };
    expect(compare(o, [med, effect]).counts).toMatchObject({ fields: 8, differences: 0 });
    o.hr = 0.45;
    o.ci = [0.3, 0.6];
    o.p = ".071";
    o.arms[0].value = 12;
    o.arms[0].note = "95% CI 10 to 15";
    expect(compare(o, [med, effect]).differences.map(d => d.field))
      .toEqual(["value", "ciLower", "ciUpper", "hr", "ciLower", "ciUpper", "pValue"]);
    for (const patch of [{ group: "C", referenceGroup: "A + B" }, { group: "A" }, { group: "AB" }, { reader: "local" },
      { measure: "odds-ratio" }, { analysisMethod: "ipcw" }]) {
      expect(compare(o, [{ ...effect, ...patch }]).counts.fields).toBe(0);
    }
    expect(compare(o, [effect, effect]).counts.fields).toBe(0);
    for (const relation of ["less-than", "less-than-or-equal", "greater-than", "greater-than-or-equal"]) {
      expect(compare(o, [{ ...effect, hypothesisTest: { pValue: 0.017, relation } }]).counts.fields).toBe(3);
    }
  });

  it("compares only the same landmark, including calendar conversions and day-first labels", () => {
    const row = { ...single, kind: "landmark-rate", endpoint: "Overall survival", landmark: { unit: "years", value: 1 },
      groups: [{ group: "A", percent: 75 }] };
    const o = { endpoint: "OS at 12 months", unit: "%", arms: [{ name: "A", value: 75 }] };
    expect(compare(o, [row]).counts).toMatchObject({ fields: 1, differences: 0 });
    expect(compare({ ...o, endpoint: "OS at day 100" }, [{ ...row, landmark: { unit: "days", value: 100 },
      groups: [{ group: "A", percent: 70 }] }]).differences).toMatchObject([{ field: "value" }]);
    for (const endpoint of ["24-month OS", "OS at 12 weeks", "OS", "OS at 12 and 24 months", "OS at 1 year and 2 years"]) {
      expect(compare({ ...o, endpoint }, [row]).counts.fields).toBe(0);
    }
    expect(compare(o, [{ ...row, estimand: "cumulative-incidence" }]).counts.fields).toBe(0);
    expect(compare(o, [{ ...row, endpoint: "OS at 24 months" }]).counts.fields).toBe(0);
    expect(compare({ ...rate, endpoint: "ORR at week 24" }, [{ ...response, endpoint: "Objective response at week 24",
      assessment: "Week 12" }]).counts.fields).toBe(0);
  });

  it("selects the explicit ITT row even when another set is first and agrees with the card", () => {
    const other = { ...median, analysisSet: "modified-intention-to-treat" };
    const itt = { ...median, analysisSet: "intention-to-treat", groups: [{ group: "A", median: 11 }] };
    const o = { ...survival, endpoint: "OS (ITT)" };
    expect(compare(survival, [other, itt]).skipped.ambiguous).toBe(1);
    expect(compare(o, [other, itt]).differences).toMatchObject([{ field: "value", verified: 11 }]);
    expect(compare({ ...o, endpoint: "OS (modified intention to treat)" }, [itt, other]).counts)
      .toMatchObject({ fields: 1, differences: 0 });
    expect(compare(o, [{ ...itt, population: "response-evaluable subgroup" }]).counts.fields).toBe(0);
    expect(compare(o, [{ ...itt, analysisSet: "evaluable" }]).counts.fields).toBe(0);
    expect(compare({ ...rate, analysis: { label: "Response-evaluable", n: 8 } },
      [{ ...response, analysisSet: "safety" }]).counts.fields).toBe(0);
  });

  it("requires a unique primary in the same population and skips competing cuts or cohorts", () => {
    const o = { ...survival, primary: true };
    const primary = { ...median, analysis: "primary", groups: [{ group: "A", median: 11 }] };
    const secondary = { ...median, analysis: "secondary" };
    expect(compare(o, [secondary, primary]).differences).toMatchObject([{ verified: 11 }]);
    for (const patch of [{ analysis: "co-primary" }, { analysis: "interim" }, { population: "Other population" },
      { followUp: { value: 12, unit: "months", statistic: "median" } }]) {
      expect(compare(o, [primary, { ...secondary, ...patch }]).skipped.ambiguous).toBe(1);
    }
    expect(compare(o, [primary], { trials: ["test", "other"] }).skipped.trialOrAnalysis).toBe(1);
    expect(compare(o, [primary], { trials: ["other"] }).counts.fields).toBe(0);
  });

  it("rejects mismatched cutoff, follow-up and interim versus final analyses", () => {
    const o = { ...survival, dataCutoff: "2023-01-31", medianFollowUpMonths: 24 };
    const row = { ...median, followUp: { value: 24, unit: "months", statistic: "median" } };
    const metadata = { analysisTiming: { dataCutoff: o.dataCutoff } };
    expect(compare(o, [row], metadata).counts.fields).toBe(1);
    expect(compare(o, [row]).counts.fields).toBe(0);
    expect(compare({ ...o, dataCutoff: "2024-01-31" }, [row], metadata).counts.fields).toBe(0);
    expect(compare({ ...o, medianFollowUpMonths: 12 }, [row], metadata).counts.fields).toBe(0);
    expect(compare({ ...survival, endpoint: "OS (final)" }, [{ ...row, maturity: { final: false } }]).counts.fields).toBe(0);
    expect(compare({ ...survival, endpoint: "OS (interim analysis)" }, [{ ...row, maturity: { final: true } }]).counts.fields).toBe(0);
  });

  it("leaves unsupported measurements, non-numeric values and isolated arms unscored", () => {
    expect(compare(survival, [{ ...median, groups: [{ group: "A", median: "not-reached" }] }]).skipped.noComparableField).toBe(1);
    expect(compare(survival, [{ ...median, unit: "days" }]).skipped.measureOrTime).toBe(1);
    expect(compare(survival, [{ ...median, groupBasis: "assigned-treatment" }]).skipped.arms).toBe(1);
    expect(compare(survival, [{ ...median, groupBasis: "assigned-treatment",
      groups: [...median.groups, { group: "B", median: 6 }] }]).counts.fields).toBe(0);
    for (const endpoint of ["PFS2", "Invasive disease-free survival", "Distant disease-free survival", "Disease-specific survival"]) {
      expect(compare({ ...survival, endpoint: "DFS" }, [{ ...median, endpoint }]).counts.fields).toBe(0);
    }
  });
});

describe("reviewed report vocabulary and baseline", () => {
  it.each([
    ["aaml1031", "32029509", paperResults["32029509"], [0, 1], 4],
    ["firefly-1", "37978284", paperResults["37978284"], [0, 1], 2],
    ["ifm-2009", "28379796", paperResults["28379796"], [1], 1],
  ] as const)("checks %s and rejects every former baseline discrepancy", (id, pmid, raw, selected, expected) => {
    const t = getTrial(id);
    const outcomes = structuredClone(selected.map(i => t.outcomes![i]));
    const rows = raw.map(r => PaperResultSchema.parse(r));
    const article = { ...paper, pmid, trials: [id], doi: outcomes[0].source!.split("doi.org/")[1], reportedResults: rows };
    const evaluate = () => evaluateConsistency([{ id, outcomes, keyPapers: [], links: [] }], [article], { [pmid]: rows });
    const report = evaluate();
    expect(report.counts).toMatchObject({ compared: selected.length, differences: 0, stale: 0, unreferenced: 0 });
    expect(report.floors).toMatchObject({ compared: 451, fields: 1483, differences: 0, stale: 0, unreferenced: 0 });
    expect(report.belowFloor).not.toContain("New trial differences");

    if (id === "aaml1031") {
      for (const { arms } of outcomes) [arms[0].value, arms[1].value] = [arms[1].value, arms[0].value];
    } else if (id === "firefly-1") {
      for (const { arms } of outcomes) arms[0].n = 77;
    } else {
      expect(outcomes[0].arms[0].note).toMatch(/indexed abstract.*0\.03.*Table 2.*0\.006/);
      expect(report.counts.conflictRows).toBe(1);
      outcomes[0].p = "0.03";
    }
    const regression = evaluate();
    expect(regression.counts).toMatchObject({ compared: selected.length, fields: report.counts.fields, differences: expected });
    expect(regression.belowFloor).toContain("New trial differences");
  });
});

describe("expanded trial-card comparisons", () => {
  it.each([
    ["MPR", "Major pathological response", "Pathological complete response"],
    ["MPR", "Pathologic major response", "Major pathological response among resected patients"],
    ["CBR", "Clinical benefit rate", "Clinical benefit at 24 weeks"],
    ["MRD negativity (10⁻⁵)", "Minimal residual disease negative (10^-5)", "MRD negativity (10^-6)"],
    ["MRD negativity", "Measurable residual disease negativity", "MRD-negative complete response"],
  ])("checks %s without discarding the definition", (endpoint, match, other) => {
    const o = { ...rate, endpoint };
    expect(compare(o, [{ ...response, endpoint: match }]).counts).toMatchObject({ fields: 3, differences: 0 });
    expect(compare(o, [{ ...response, endpoint: other }]).counts.fields).toBe(0);
  });

  it.each([
    ["2-yr EFS", "Event-free survival", 24], ["three-year DFS", "Disease-free survival", 36],
    ["iDFS at 60 mo", "Invasive disease-free survival", 60], ["RFS at five years", "Recurrence-free survival", 60],
  ])("keeps %s distinct from another landmark, age or cumulative incidence", (endpoint, label, months) => {
    const o = { ...rate, endpoint };
    const row = { ...single, kind: "landmark-rate", endpoint: label, landmark: { value: months, unit: "months" },
      groups: [{ group: "A", percent: 37.5, n: 8 }] };
    expect(compare(o, [row]).counts).toMatchObject({ fields: 2, differences: 0 });
    for (const patch of [{ landmark: { value: 12, unit: "months" } }, { timeScale: "attained-age", landmark: { value: months / 12, unit: "years" } },
      { estimand: "cumulative-incidence" }, { endpoint: label + " at 1 year" }])
      expect(compare(o, [{ ...row, ...patch }]).counts.fields).toBe(0);
    expect(compare(o, [{ ...response, endpoint: label, assessment: "Cumulative events through " + months + " months" }]).counts.fields).toBe(0);
  });

  it("checks safety rates by arm, preserving severity and attribution", () => {
    const o = { endpoint: "Grade 3–4 treatment-related adverse events", unit: "%",
      arms: [{ name: "A", value: 12 }, { name: "B", value: 25 }] };
    const row = { ...response, kind: "reported-percentage", groupBasis: "assigned-treatment", endpointType: "safety",
      endpoint: "Grade 3 or 4 treatment-related adverse event", analysisSet: "safety", population: "Safety population",
      adverseEventGrade: { minimum: 3, maximum: 4 }, groups: [{ group: "B", percent: 25 }, { group: "A", percent: 12 }] };
    expect(compare(o, [row]).counts).toMatchObject({ fields: 2, differences: 0 });
    for (const patch of [{ endpoint: "Grade 3 or higher treatment-related adverse events" },
      { endpoint: "Grade 3-4 treatment-emergent adverse events" }, { adverseEventGrade: { minimum: 3 } },
      { analysisSet: "intention-to-treat" }, { groups: [{ group: "A + B", percent: 25 }, { group: "A", percent: 12 }] }])
      expect(compare(o, [{ ...row, ...patch }]).counts.fields).toBe(0);
    const toxicity = { ...response, endpointType: "safety", analysisSet: "safety",
      endpoint: "Grade ≥3 neutropenia", adverseEventGrade: { minimum: 3 } };
    expect(compare({ ...rate, endpoint: "Grade 3 or worse neutropenia" }, [toxicity]).counts.fields).toBe(3);
  });

  it("uses counts for finer precision only when consistent with the printed rate", () => {
    const o = { ...rate, arms: [{ name: "A", n: 17, value: 52.9, note: "9 of 17; 95% CI 29.2 to 76.7" }] };
    const g = { group: "A", numerator: 9, denominator: 17, percent: 53,
      confidenceInterval: { levelPercent: 95, lower: 29.2, upper: 76.7 } };
    const row = { ...response, kind: "reported-percentage", groups: [g] };
    expect(compare(o, [row]).counts).toMatchObject({ differences: 0, fields: 5 });
    expect(compare(o, [{ ...row, groups: [{ ...g, percent: 55 }] }]).differences).toMatchObject([{ field: "value", verified: 55 }]);
  });

  it("requires the median, its unit and an unbounded group summary for median follow-up", () => {
    const o = { ...survival, endpoint: "Median follow-up" };
    const row = { ...single, kind: "continuous-summary", measure: "Follow-up", measureUnit: "months", endpoint: "Follow-up",
      groups: [{ group: "A", summary: { statistic: "median", value: 8.2 } }] };
    expect(compare(o, [row]).counts).toMatchObject({ fields: 1, differences: 0 });
    for (const summary of [{ statistic: "mean", value: 8.2 }, { statistic: "median", value: 8.2, relation: "less-than" }])
      expect(compare(o, [{ ...row, groups: [{ group: "A", summary }] }]).counts.fields).toBe(0);
    expect(compare(o, [{ ...row, measureUnit: "years" }]).counts.fields).toBe(0);
  });

  it("does not infer a stratification choice from an unlabelled card P", () => {
    const o = { ...rate, p: "0.42" };
    const row = { ...response, source: { section: "full-text", text: "Log-rank test p=0.36; stratified p=0.42" },
      hypothesisTest: { pValue: 0.36, test: "Log-rank" } };
    expect(compare(o, [row]).counts).toMatchObject({ fields: 3, differences: 0 });
  });
});

describe("JATS trial-card corrections", () => {
  it("distinguishes residual nodal disease from all patients with at least two nodes removed", () => {
    const id = "24101169", trial = getTrial("acosog-z1071");
    const outcomes = structuredClone(trial.outcomes!);
    const rows = paperResults[id].map(r => PaperResultSchema.parse(r));
    const article = { ...paper, pmid: id, trials: [trial.id], doi: outcomes[0].source!.split("doi.org/")[1], reportedResults: rows };
    const evaluate = () => evaluateConsistency([{ id: trial.id, outcomes, links: [], keyPapers: [] }], [article], { [id]: rows });
    expect(outcomes.map(o => o.arms[0].n)).toEqual([310, 525]);
    expect(evaluate().counts).toMatchObject({ compared: 2, differences: 0 });
    outcomes[0].arms[0].n = 525;
    expect(evaluate().differences).toMatchObject([{ field: "n", card: 525, verified: 310 }]);
    expect(evaluate().belowFloor).toContain("New trial differences");
  });

  it("rejects both randomised arm sizes as three-month cognitive denominators", () => {
    const id = "27458945", trial = getTrial("alliance-n0574");
    const outcomes = structuredClone(trial.outcomes!);
    const rows = paperResults[id].map(r => PaperResultSchema.parse(r));
    const article = { ...paper, pmid: id, trials: [trial.id], reportedResults: rows };
    const run = (copy = outcomes) => evaluateConsistency([{ id: trial.id, outcomes: copy, links: [], keyPapers: [] }],
      [article], { [id]: rows });
    expect(run().counts).toMatchObject({ fields: 4, differences: 0, newDifferences: 0 });
    [outcomes[0].arms[0].n, outcomes[0].arms[1].n] = [111, 102];
    expect(run().newDifferences).toMatchObject([{ field: "n", card: 111, verified: 63 }, { field: "n", card: 102, verified: 48 }]);
    expect(run().belowFloor).toContain("New trial differences");
    [outcomes[0].arms[0].n, outcomes[0].arms[1].n] = [63, 48];
    expect(run().differences).toEqual([]);
    outcomes[0].endpoint = "Cognitive deterioration at 6 months";
    expect(run().counts.fields).toBe(0);
  });

  it("checks the published abstract conflict once and confines CURB to the named subgroup and cut", () => {
    const id = "38104577", trial = getTrial("curb-oligoprogression");
    const o = structuredClone(trial.outcomes!.find(o => o.endpoint.includes("breast subgroup"))!);
    const rows = paperResults[id].map(r => PaperResultSchema.parse(r));
    const run = (records = rows) => evaluateConsistency([{ id: trial.id, outcomes: [o], links: [], keyPapers: [] }],
      [{ ...paper, pmid: id, trials: [trial.id], reportedResults: records }], { [id]: records });
    expect(o.arms[0].note).toMatch(/published abstract.*0\.43/i);
    expect(run().counts).toMatchObject({ fields: 6, differences: 0, newDifferences: 0 });
    o.p = "0.43";
    expect(run().differences).toMatchObject([{ field: "pValue", card: 0.43, verified: 0.20 }]);
    expect(run().belowFloor).toContain("New trial differences");
    o.p = "0.20";
    expect(run().differences).toEqual([]);
    for (const patch of [{ cohort: "p100-curb-lung" }, { maturity: { final: true } }, { analysis: "interim" },
      { subgroup: undefined }, { reader: "local" }, { analysisSet: "as-treated" }]) {
      const changed = rows.filter(r => "cohort" in r && r.cohort === "p100-curb-breast")
        .map(r => PaperResultSchema.parse({ ...r, ...patch }));
      expect(run(changed).counts.fields).toBe(0);
    }
  });
});

describe("body-reviewed comparisons", () => {
  function check(id: string, pmid: string, outcome: Outcome, raw: unknown[]) {
    const rows = raw.map(r => PaperResultSchema.parse(r));
    return evaluateConsistency([{ id, outcomes: [{ ...outcome, source: undefined }], keyPapers: [paper.id], links: [] }],
      [{ ...paper, pmid, trials: [id], reportedResults: rows }], { [pmid]: rows });
  }

  it("binds the rate ratio to its direction and exact screening horizon", () => {
    const o = structuredClone(getTrial("erspc").outcomes!.find(o => o.endpoint.endsWith(", 16 years"))!);
    const row = paperResults["30824296"].find(r => "id" in r && r.id === "30824296-mortality-rate-ratio-16")!;
    if (row.kind !== "relative-effect") throw new Error("Expected relative-effect");
    const run = (patch = {}) => check("erspc", "30824296", o, [{ ...row, ...patch }]);
    expect(run().counts).toMatchObject({ fields: 3, differences: 0 });
    o.arms[0].value = 0.6;
    expect(run().differences).toMatchObject([{ field: "value", verified: 0.8 }]);
    expect(run({ group: row.referenceGroup, referenceGroup: row.group }).counts.compared).toBe(0);
    expect(run({ measure: "risk-ratio" }).counts.compared).toBe(0);
    expect(run({ endpoint: "Prostate cancer mortality at 13 years" }).counts.compared).toBe(0);
  });

  it("checks the sensitivity denominator from the note and excludes the abstract and imputed populations", () => {
    const trial = getTrial("preempt-crc");
    const [crc, specificity, lesions] = structuredClone(trial.outcomes!);
    const run = (o: Outcome) => check(trial.id, "40455622", o, paperResults["40455622"]);
    expect(run(crc).counts).toMatchObject({ fields: 5, differences: 0 });
    expect(run(specificity).counts.compared).toBe(0);
    expect(run(lesions).counts).toMatchObject({ fields: 5, differences: 0 });
    lesions.arms[0].note = "321 of 27,010; 95% CI 11.3 to 13.8";
    expect(run(lesions).differences).toMatchObject([{ field: "n", card: 27010, verified: 2567 }]);
  });

  it("takes extrema over all three rounds only, independent of order", () => {
    const raw = paperResults["42773209"].filter(r => "id" in r && r.id?.startsWith("p67-p-specificity-")).reverse();
    const o = structuredClone(getTrial("nhs-galleri").outcomes!.find(o => o.endpoint.startsWith("Specificity, range"))!);
    const run = (rows: unknown[] = raw) => check("nhs-galleri", "42773209", o, rows);
    expect(run().counts).toMatchObject({ fields: 2, differences: 0 });
    o.arms.reverse();
    o.arms[0].value = 98;
    expect(run().differences).toMatchObject([{ arm: "Highest round", verified: 99.6 }]);
    expect(run(raw.filter(r => !("id" in r) || r.id !== "p67-p-specificity-first")).counts.fields).toBe(0);
    expect(run([...raw, raw.find(r => "id" in r && r.id === "p67-p-specificity-third")]).counts.fields).toBe(0);
  });

  it("keeps cases per person-time, counts and percentages separate", () => {
    const trial = getTrial("anchor");
    const o = structuredClone(trial.outcomes![0]);
    const rate = paperResults["35704479"].find(r => "id" in r && r.id === "p99-an-rate")!;
    const run = (row: unknown = rate) => check("anchor", "35704479", o, [row]);
    expect(run().counts).toMatchObject({ fields: 9, differences: 0 });
    expect(run({ ...rate, perPersonYears: 10000 }).counts.fields).toBe(0);
    o.arms.reverse();
    o.arms[0].note = "20 cases; 95% CI 262 to 616";
    expect(run().newDifferences).toMatchObject([{ arm: "Active monitoring", field: "numerator", card: 20, verified: 21 }]);
    o.unit = "%";
    expect(run().counts.fields).toBe(0);

    const count: Outcome = { endpoint: "Overall survival, abiraterone comparison", unit: "deaths",
      arms: [{ name: "Androgen deprivation alone", value: 262 },
        { name: "Androgen deprivation with abiraterone and prednisolone", value: 184 }] };
    const evaluate = () => check("stampede", "28578639", count, paperResults["28578639"]);
    expect(evaluate().counts).toMatchObject({ fields: 2, differences: 0 });
    count.unit = "months";
    expect(evaluate().counts.fields).toBe(0);
  });

  it("requires all three distinct screening rounds even if an earlier arm disagrees", () => {
    const o = structuredClone(getTrial("nhs-galleri").outcomes!.find(o => o.endpoint.startsWith("Positive test results"))!);
    const rows = paperResults["42773209"].filter(r => "id" in r && /^p67-p-signal-(first|second|third)$/.test(r.id ?? "")).reverse();
    const run = (selected = rows) => check("nhs-galleri", "42773209", o, selected);
    expect(run().counts).toMatchObject({ fields: 6, differences: 0 });
    o.arms.reverse();
    o.arms[2].n = 64498;
    expect(run().newDifferences).toMatchObject([{ arm: "Round 1", field: "n", verified: 70325 }]);
    for (const incomplete of [rows.slice(1), [...rows, rows[0]], [{ ...rows[0], cohort: "p67-g-r2" }, ...rows.slice(1)]]) {
      expect(run(incomplete).counts).toMatchObject({ compared: 0, differences: 0 });
    }
  });

  it("requires an unchanged body-corroborated subgroup row and a full-text report", () => {
    const trial = getTrial("duo-e");
    const o = structuredClone(trial.outcomes!.find(o => o.endpoint.includes("(dMMR, durvalumab)"))!);
    const abstract = paperResults["37864337"].find(r => "id" in r && r.id === "gyn-duo-d-pfs")!;
    const body = paperResults["37864337"].filter(r => r !== abstract);
    const run = (raw: unknown[]) => check("duo-e", "37864337", o, raw);
    expect(run([abstract]).counts.compared).toBe(0);
    expect(run([abstract, ...body]).counts).toMatchObject({ fields: 3, jatsCorroborated: 1, differences: 0 });
    for (const patch of [{ estimate: 0.41 }, { reader: "local" }, { subgroup: undefined }, { cohort: "gyn-duo-p" }])
      expect(run([...body, { ...abstract, ...patch }]).counts.fields).toBe(0);
    o.hr = 0.41;
    expect(run([...body, abstract]).newDifferences).toMatchObject([{ field: "hr", card: 0.41, verified: 0.42 }]);
    o.arms.reverse();
    expect(run([...body, abstract]).counts.fields).toBe(0);
  });

  it("rejects the former Z0011 and ARASENS survival denominators", () => {
    const z = getTrial("acosog-z0011");
    expect(z.outcomes!.map(o => o.arms.map(a => a.n))).toEqual([[436, 420], [436, 420]]);
    const os = structuredClone(z.outcomes![0]);
    const zRun = () => check(z.id, "28898379", os, paperResults["28898379"]);
    expect(zRun().counts).toMatchObject({ compared: 1, differences: 0 });
    [os.arms[0].n, os.arms[1].n] = [446, 445];
    expect(zRun().newDifferences).toMatchObject([{ field: "n", verified: 436 }, { field: "n", verified: 420 }]);
    expect(zRun().belowFloor).toContain("New trial differences");

    const arasens = structuredClone(getTrial("arasens").outcomes![0]);
    const aRun = () => check("arasens", "35179323", arasens, paperResults["35179323"]);
    expect(aRun().counts).toMatchObject({ compared: 1, differences: 0 });
    arasens.arms[1].n = 655;
    expect(aRun().newDifferences).toMatchObject([{ field: "n", verified: 654 }]);
    expect(aRun().belowFloor).toContain("New trial differences");
  });

  it.each(["anaemia", "thrombocytopenia"])("uses the treated population for MANIFEST-2 grade 3 or higher %s", event => {
    const id = "manifest-2", pmid = "40065169";
    const o = structuredClone(getTrial(id).outcomes!.find(o => o.endpoint.endsWith(event))!);
    const run = () => check(id, pmid, o, paperResults[pmid]);
    expect(run().counts).toMatchObject({ fields: 4, differences: 0 });
    [o.arms[0].n, o.arms[1].n] = [214, 216];
    expect(run().newDifferences).toMatchObject([{ field: "n", verified: 212 }, { field: "n", verified: 214 }]);
    [o.arms[0].n, o.arms[1].n] = [212, 214];
    o.arms.reverse();
    expect(run().differences).toEqual([]);
    o.endpoint = "Any grade " + event;
    expect(run().counts.fields).toBe(0);
  });

  it("checks EURAMOS-1 group sizes only in the reviewed hazard-ratio direction", () => {
    const id = "euramos-1", pmid = "27569442";
    const trial = getTrial(id);
    const o = structuredClone(trial.outcomes![0]);
    const run = () => check(id, pmid, o, paperResults[pmid]);
    expect(run().counts).toMatchObject({ fields: 3, differences: 0 });
    [o.arms[0].n, o.arms[1].n] = [310, 308];
    expect(run().newDifferences).toMatchObject([{ arm: "MAPIE", verified: 308 }, { arm: "MAP", verified: 310 }]);
    [o.arms[0].n, o.arms[1].n] = [308, 310];
    expect(run().differences).toEqual([]);
    o.arms.reverse();
    expect(run().counts.fields).toBe(0);
  });

  it("allows only the named omitted dose group and rejects other IMPORT LOW discrepancies", () => {
    const o = structuredClone(getTrial("import-low").outcomes![0]);
    const row = paperResults["28779963"].find(r => "groups" in r && Array.isArray(r.groups) && r.groups.some(g => typeof g === "object" && g !== null && "group" in g && typeof g.group === "string" && g.group.startsWith("Reduced")))!;
    const run = (raw: unknown = row) => check("import-low", "28779963", o, [raw]);
    expect(run().counts).toMatchObject({ fields: 4, differences: 0 });
    const groups = "groups" in row && Array.isArray(row.groups) ? row.groups : [];
    expect(run({ ...row, groups: groups.map(g => typeof g === "object" && g !== null && "group" in g && typeof g.group === "string" && g.group.startsWith("Reduced") ? { ...g, group: "Another dose" } : g) }).counts.fields).toBe(0);
    o.arms[0].n = 674;
    expect(run().newDifferences).toMatchObject([{ field: "n", card: 674, verified: 669 }]);
    o.arms[0].n = 669;
    expect(run().differences).toEqual([]);
  });

  it("checks the two evaluable denominators in NETTER-1 Table 2 independently", () => {
    const o = structuredClone(getTrial("netter-1").outcomes!.find(o => o.endpoint === "Objective response rate")!);
    const run = () => check("netter-1", "28076709", o, paperResults["28076709"]);
    expect(run().counts).toMatchObject({ fields: 4, differences: 0 });
    [o.arms[0].n, o.arms[1].n] = [116, 113];
    expect(run().newDifferences).toMatchObject([{ field: "n", verified: 101 }, { field: "n", verified: 100 }]);
    o.arms[0].n = 101;
    expect(run().newDifferences).toMatchObject([{ arm: "High-dose octreotide LAR", field: "n", verified: 100 }]);
  });

  it("distinguishes the Results 90% interval from the abstract without recomputing its printed rate", () => {
    const id = "cemiplimab-kidney-transplant-cscc";
    const o = structuredClone(getTrial(id).outcomes!.find(o => o.endpoint === "Objective response")!);
    const run = () => check(id, "38252908", o, paperResults["38252908"]);
    expect(run().counts).toMatchObject({ fields: 5, differences: 0, conflictRows: 1, unreferenced: 0 });
    expect(o.arms[0].note).toContain("22 to 73% in the abstract");
    const row = paperResults["38252908"].find(r => "id" in r && r.id === "csccm-ktr-orr")!;
    expect(row.source.text).toContain("90% CI, 22 to 73");
    expect(row).toMatchObject({ sourceConflict: { text: expect.stringContaining("90% CI, 20 to 73") } });
    o.arms[0].note = "5 of 11 evaluable patients; 90 per cent confidence interval 22 to 73";
    expect(run().newDifferences).toMatchObject([{ field: "ciLower", card: 22, verified: 20 }]);
    o.arms[0].note = "5 of 11 evaluable patients; 90 per cent confidence interval 20 to 73";
    expect(run().differences).toEqual([]);
    o.arms[0].note = "5 of 11 evaluable patients; 95 per cent confidence interval 22 to 73";
    expect(run().counts).toMatchObject({ fields: 3, differences: 0 });
  });
});

describe("version 3 registry retry: canonical endpoints, linked arms, subgroups and safety attribution", () => {
  const text = { section: "full-text" as const, location: "Table 2", text: "Synthetic table for the registry retry" };
  const toxicity = {
    kind: "observed-proportion", endpoint: "Any RTOG grade 3 or higher adverse event", endpointType: "safety", analysisSet: "safety",
    adverseEventGrade: { minimum: 3 }, assessment: "During follow-up", population: "Safety population", groupBasis: "assigned-treatment",
    groups: [{ group: "Long course", numerator: 43, denominator: 200 }, { group: "Short course", numerator: 36, denominator: 200 }], source: text,
  };
  const toxicityCard = (endpoint = "Grade 3 or higher toxicity", long = 21.5): Outcome => ({ endpoint, unit: "%",
    arms: [{ name: "Long course", n: 200, value: long }, { name: "Short course", n: 200, value: 18 }] });
  const pfs = (cohort: string, definition?: string, medians = [9.1, 6.2]) => ({
    kind: "median-time-to-event", endpoint: "Progression-free survival", unit: "months", cohort, population: "Randomised patients",
    groupBasis: "assigned-treatment", analysisSet: "intention-to-treat", source: text,
    subgroup: definition ? { definition, basis: "measured-characteristic" } : undefined,
    groups: [{ group: "Drug", median: medians[0] }, { group: "Docetaxel", median: medians[1] }],
  });
  const pfsCard = (endpoint: string, drug = 9.1): Outcome => ({ endpoint, unit: "months",
    arms: [{ name: "Drug", value: drug }, { name: "Docetaxel", value: 6.2 }] });
  const os = {
    kind: "median-time-to-event", endpoint: "Overall survival", unit: "months", cohort: "quartz-itt", population: "Randomised patients",
    groupBasis: "assigned-treatment", analysisSet: "intention-to-treat", source: text,
    groups: [{ group: "Supportive care plus whole-brain radiotherapy", median: 8.5 }, { group: "Supportive care alone", median: 8.2 }],
  };
  const osCard: Outcome = { endpoint: "Overall survival", unit: "months",
    arms: [{ name: "Optimal supportive care plus WBRT", value: 8.5 }, { name: "Optimal supportive care alone", value: 8.2 }] };
  const doc = (endpoint: object, groups: Record<string, object> = {}) => ({
    pmid, groups, endpoints: { e: endpoint }, subgroupFamilies: {}, results: [{ kind: "estimate", endpoint: "e" }],
  }) as unknown as PaperResultsV3;
  const run = (outcome: Outcome, raw: unknown[], views?: (ResultRegistry | undefined)[]) => {
    const rows = raw.map(r => PaperResultSchema.parse(r));
    return evaluateConsistency([{ id: "test", outcomes: [outcome], keyPapers: [paper.id], links: [] }],
      [{ ...paper, trials: ["test"], reportedResults: rows }], { [pmid]: rows }, views && (() => views));
  };
  const reviewed = (label: string, code: CanonicalCode): ResultRegistry => ({ endpoint: { label, code, codeFrom: "review" } });

  it("compares a card named by a reviewed canonical id and catches a wrong figure through it", () => {
    const view = [reviewed(toxicity.endpoint, "adverse-events")];
    expect(run(toxicityCard(), [toxicity]).skipped).toMatchObject({ endpoint: 1 });
    const report = run(toxicityCard(), [toxicity], view);
    expect(report.counts).toMatchObject({ compared: 1, registryCompared: 1, differences: 0 });
    expect(report.counts.fields).toBeGreaterThanOrEqual(4);
    expect(report.linkedOutcomes).toMatchObject([{ trial: "test", skipped: "endpoint" }]);
    expect(run(toxicityCard("Grade 3 or higher toxicity", 25), [toxicity], view).differences)
      .toMatchObject([{ field: "value", card: 25, verified: 21.5 }]);
  });

  it("never matches through a version 3 label rule, a suggestion or a registry of other rows", () => {
    const rule = resultRegistries(doc({ label: toxicity.endpoint, code: "adverse-events", codeFrom: "rule" }));
    expect(rule[0].endpoint?.code).toBeUndefined();
    expect(run(toxicityCard(), [toxicity], rule).counts.compared).toBe(0);
    const suggested = resultRegistries(doc({ label: toxicity.endpoint, idFrom: "review", suggestedCode: "adverse-events" }));
    expect(run(toxicityCard(), [toxicity], suggested).counts.compared).toBe(0);
    expect(run(toxicityCard(), [toxicity], [reviewed("Another label", "adverse-events")]).counts.compared).toBe(0);
    expect(run(toxicityCard(), [toxicity], []).counts.compared).toBe(0);
  });

  it("keeps attribution and grade apart: a treatment-related or grade 4 card is not an any-cause grade 3 row", () => {
    const view = [reviewed(toxicity.endpoint, "adverse-events")];
    expect(run(toxicityCard("Treatment-related grade 3 or higher toxicity"), [toxicity], view).counts.compared).toBe(0);
    expect(run(toxicityCard("Grade 4 toxicity"), [toxicity], view).counts.compared).toBe(0);
    const decided = { endpoint: { label: toxicity.endpoint, code: "adverse-events" as const, codeFrom: "label" as const, modifiers: ["serious"] } };
    expect(run(toxicityCard(), [toxicity], [decided]).counts.compared).toBe(0);
  });

  it("reads a card's slice only as the row's own subgroup, and only when one cohort fits", () => {
    const label = { endpoint: { label: "Progression-free survival", code: "pfs" as const, codeFrom: "label" as const } };
    const itt = pfs("trial-itt"), nsq = pfs("trial-nsq", "Non-squamous histology", [10.4, 6.9]);
    const card = pfsCard("Progression-free survival, non-squamous", 10.4);
    card.arms[1].value = 6.9;
    expect(run(card, [itt, nsq]).skipped).toMatchObject({ endpoint: 1 });
    const report = run(card, [itt, nsq], [label, label]);
    expect(report.counts).toMatchObject({ compared: 1, registryCompared: 1, differences: 0 });
    // A v3 stratum definition can name the level when the stored label does not.
    const coded = pfs("trial-nsq", "Stratum B", [10.4, 6.9]);
    expect(run(card, [itt, coded], [label, { ...label, strata: ["Non-squamous histology"] }]).counts.compared).toBe(1);
    expect(run(card, [itt, coded], [label, label]).counts.compared).toBe(0);
    // A nested subset also contains the words, but it is a narrower stratum, never this card's.
    const aga = pfs("trial-aga", "Nonsquamous tumours with actionable genomic alterations", [12.6, 5.1]);
    const both = run(card, [itt, nsq, aga], [label, label, label]);
    expect(both.counts).toMatchObject({ compared: 1, differences: 0 });
    expect(run(card, [itt, aga], [label, label]).skipped).toMatchObject({ endpoint: 1 });
    // A slice the row's subgroup does not name stays skipped, and the whole-population row is never used for it.
    expect(run(pfsCard("Progression-free survival, squamous"), [itt, nsq], [label, label]).counts.compared).toBe(0);
  });

  it("states the card's reader only against a row that states the same one", () => {
    const central = { endpoint: { label: "Progression-free survival", code: "pfs" as const, codeFrom: "label" as const, modifiers: ["centrally-assessed"] } };
    const local = { endpoint: { ...central.endpoint, modifiers: ["investigator-assessed"] } };
    const card = pfsCard("Progression-free survival (independent central RECIST)");
    expect(run(card, [pfs("trial-itt")], [central]).counts.compared).toBe(1);
    expect(run(card, [pfs("trial-itt")], [local]).counts.compared).toBe(0);
    expect(run(card, [pfs("trial-itt")], [{ endpoint: { ...central.endpoint, modifiers: undefined } }]).counts.compared).toBe(0);
    // A structured reader counts like a label or modifier, and the two sides must agree.
    const plain = { endpoint: { ...central.endpoint, modifiers: undefined } };
    expect(run(card, [{ ...pfs("trial-itt"), reader: "central" }], [plain]).counts.compared).toBe(1);
    expect(run(card, [{ ...pfs("trial-itt"), reader: "local" }], [plain]).counts.compared).toBe(0);
    // Contradictory evidence within the row stops the comparison.
    expect(run(card, [{ ...pfs("trial-itt"), reader: "local" }], [central]).counts.compared).toBe(0);
    // An unlabelled card is not a central-only row, and investigator assessment is not independent central RECIST.
    const unlabelled = pfsCard("Progression-free survival, non-squamous");
    expect(run(unlabelled, [pfs("trial-nsq", "Non-squamous histology")], [central]).counts.compared).toBe(0);
    expect(run(pfsCard("Investigator-assessed progression-free survival"), [pfs("trial-itt")], [central]).counts.compared).toBe(0);
    expect(run(pfsCard("Investigator-assessed progression-free survival"), [{ ...pfs("trial-itt"), reader: "local" }], [plain]).counts.compared).toBe(1);
  });

  it("aligns arms through a reviewed arm link or same-as decision, never through a near name", () => {
    expect(run(osCard, [os]).skipped).toMatchObject({ arms: 1 });
    const groups = {
      "Supportive care plus whole-brain radiotherapy": { arm: { record: "article", name: "Optimal supportive care plus WBRT", by: "review" as const } },
      "Supportive care alone": { sameAs: ["Optimal supportive care alone"] },
    };
    const report = run(osCard, [os], [{ groups }]);
    expect(report.counts).toMatchObject({ compared: 1, registryCompared: 1, differences: 0 });
    expect(report.linkedOutcomes).toMatchObject([{ skipped: "arms" }]);
    // One label linked to both card arms is no alignment.
    const both = { ...groups, "Supportive care alone": { arm: { record: "article", name: "Optimal supportive care plus WBRT", by: "review" as const } } };
    expect(run(osCard, [os], [{ groups: both }]).counts.compared).toBe(0);
    // An arm link keeps its owner: an arm of another trial is never this card's arm.
    const linkTo = (record: string) => ({ ...groups,
      "Supportive care plus whole-brain radiotherapy": { arm: { record, name: "Optimal supportive care plus WBRT", by: "review" as const } } });
    expect(run(osCard, [os], [{ groups: linkTo("other-trial") }]).counts.compared).toBe(0);
    expect(run(osCard, [os], [{ groups: linkTo("test") }]).counts.compared).toBe(1);
  });

  // Real corpus rows with the registry views the v3 migration builds for them, pinned. Without the registry the
  // I-PREDICT outcomes compare 3 rows and 12 fields (above); with it they must compare exactly the same.
  const v3 = (id: string) => resultRegistries(paperResultsV3Reader(new Set<string>()).get(id)!);
  it("leaves real outcomes the labels already settle exactly as they were", () => {
    const views = v3(pmid);
    expect(views).toHaveLength(results.length);
    const report = evaluateConsistency([card()], [paper], { [pmid]: results }, () => views);
    expect(report.counts).toMatchObject({ compared: 3, fields: 12, differences: 0, registryCompared: 0 });
  });

  it("compares the RADICALS-HD toxicity card through its reviewed id on the migrated registry", () => {
    const id = "38763153";
    const rows = paperResults[id].map(r => PaperResultSchema.parse(r));
    const views = v3(id);
    const row = rows.findIndex(r => "endpoint" in r && r.endpoint === "Any RTOG grade 3 or higher adverse event");
    expect(views[row].endpoint).toMatchObject({ code: "adverse-events", codeFrom: "review" });
    const outcome = structuredClone(getTrial("radicals-hd").outcomes!.find(o => o.endpoint === "Grade 3 or higher toxicity")!);
    const article = graph().kind("paper").find(p => p.pmid === id)!;
    const evaluate = (o: Outcome, list?: typeof views) => evaluateConsistency([{ id: "radicals-hd", outcomes: [o], keyPapers: [article.id], links: [] }],
      [{ ...article, reportedResults: rows }], { [id]: rows }, list && (() => list));
    expect(evaluate(outcome).skipped).toMatchObject({ endpoint: 1 });
    expect(evaluate(outcome, views).counts).toMatchObject({ compared: 1, registryCompared: 1, registryFields: 5, differences: 0 });
    const wrong = structuredClone(outcome);
    wrong.arms[0].value = (wrong.arms[0].value ?? 0) + 5;
    expect(evaluate(wrong, views).differences).toMatchObject([{ field: "value", card: wrong.arms[0].value }]);
  });
});
