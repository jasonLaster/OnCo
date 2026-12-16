import { describe, expect, it } from "vitest";
import { platformTrials } from "@/data/platform-trials-wave";
import pool from "@/data/paper-results-fulltext-pool414-w65-2026-12.json";
import breast from "@/data/paper-results-fulltext-wave25-breast-2026-12.json";
import { trialsSubtypesWave } from "@/data/trials-subtypes-wave";
import { paediatricFronts } from "@/data/paediatric-fronts";
import { trialsSocWave } from "@/data/trials-soc-wave";
import aml from "@/data/paper-results-fulltext-pool05-heme-2026-12.json";
import firefly from "@/data/paper-results-fulltext-pool28-cns-rare-2026-12.json";
import ifm from "@/data/paper-results-fulltext-pool08-heme-2026-12.json";
import type { Trial } from "@/lib/schema";
import { PaperResultSchema } from "@/lib/paper-result";
import { evaluateConsistency } from "./eval-corpus-consistency";

const pmid = "31011206";
const results = pool[pmid].map(r => PaperResultSchema.parse(r));
const trial = platformTrials.find(t => t.id === "i-predict")!;
const paper = { id: "report", name: "I-PREDICT", kind: "paper" as const, pmid, doi: trial.outcomes![0].source!.split("doi.org/")[1],
  trials: [trial.id], caveats: [] as string[], summary: "", tldr: "", reportedResults: results };
const card = () => ({ id: trial.id, outcomes: structuredClone(trial.outcomes!), keyPapers: [paper.id], links: [] });
const run = (t = card(), p = paper, rows = results) => evaluateConsistency([t], [p], { [pmid]: rows });

describe("corpus cross-surface consistency", () => {
  it("checks NALA's overall survival P even when the card explains the abstract conflict", () => {
    const id = "32678716";
    const rows = [PaperResultSchema.parse(breast[id].find(r => r.id === "b25-nala-os"))];
    const nala = trialsSubtypesWave.find(t => t.id === "nala")!;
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

  it("checks both DCR and PFS and accepts their distinct populations and rounded medians", () => {
    const report = run();
    expect(report.counts).toMatchObject({ compared: 2, fields: 11, differences: 0 });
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
    expect(run(t).counts).toMatchObject({ compared: 1, differences: 0 });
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
    ["aaml1031", "32029509", aml["32029509"], [0, 1], 4],
    ["firefly-1", "37978284", firefly["37978284"], [0, 1], 2],
    ["ifm-2009", "28379796", ifm["28379796"], [1], 1],
  ] as const)("checks %s and rejects every former baseline discrepancy", (id, pmid, raw, selected, expected) => {
    const t = [...trialsSocWave, ...trialsSubtypesWave, ...paediatricFronts].find(t => t.id === id)!;
    if (t.kind !== "trial") throw new Error(id);
    const outcomes = structuredClone(selected.map(i => t.outcomes![i]));
    const rows = raw.map(r => PaperResultSchema.parse(r));
    const article = { ...paper, pmid, trials: [id], doi: outcomes[0].source!.split("doi.org/")[1], reportedResults: rows };
    const evaluate = () => evaluateConsistency([{ id, outcomes, keyPapers: [], links: [] }], [article], { [pmid]: rows });
    const report = evaluate();
    expect(report.counts).toMatchObject({ compared: selected.length, differences: 0, stale: 0, unreferenced: 0 });
    expect(report.floors).toMatchObject({ compared: 184, fields: 613, differences: 0, stale: 0, unreferenced: 0 });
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
