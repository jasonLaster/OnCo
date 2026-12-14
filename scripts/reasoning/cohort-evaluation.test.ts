import { expect, it } from "vitest";
import { inventory, compareFigure } from "./region-inventory";
import { embeddedMeasures, evaluate, interactionWarnings, pilotBounds, preflightReports } from "./cohort-evaluation";
import holdout from "../../docs/ingestion/cohort-holdout.json";

it("locates multi-level headers, notes, assets and cited PMIDs in the exact document", () => {
  const xml = '<article><body><sec><title>Analysis</title><p>Text</p><table-wrap><table><thead><tr><th rowspan="2">Group</th><th colspan="2">Arm</th></tr><tr><th>N</th><th>Rate</th></tr></thead><tbody><tr><td>A</td><td>4</td><td>25%</td></tr></tbody></table><table-wrap-foot>Note</table-wrap-foot></table-wrap><fig><graphic href="panel.png"/></fig></sec></body><back><ref><pub-id pub-id-type="pmid">123</pub-id></ref></back></article>';
  const inv = inventory(xml, undefined, "t1.r3");
  expect(inv.regions[0].cells?.[1].headers).toEqual(["Arm","N"]);
  expect(inv.regions[0].notes).toEqual(["Note"]);
  expect(inv.citations).toEqual(["123"]);
  expect(inventory(xml, undefined, "f1").regions[0].assets).toEqual(["panel.png"]);
  expect(inventory(xml.replace("25%", "50%")).sha256).not.toBe(inv.sha256);
  expect(() => inventory(xml, undefined, "t9")).toThrow();
});

it("keeps independent matching image reads as leads and quarantines conflicts", () => {
  const a = { sha256: "a".repeat(64), page: 1, panel: "a", crop: [0,0,20,20], reader: "one", rows: [["A","4"]] };
  expect(() => compareFigure(a,a)).toThrow();
  const b = { ...a, reader: "two" };
  expect(compareFigure(a,b)).toMatchObject({ state: "lead", verified: false });
  expect(compareFigure(a,{ ...b, rows: [["A","5"]] })).toMatchObject({ state: "conflicting", rows: [] });
  expect(() => compareFigure(a,{ ...b, page: 2 })).toThrow();
});

it("requires adjudication, exact one-to-one matching and zero safety errors", () => {
  const sample = { kind: "estimate", location: "row", analysis: "a", endpoint: "e", contrast: null, measure: "count", level: "b",
    time: null, model: null, value: "2", interval: null, denominator: "5" };
  const reports = holdout.map(({ pmid }) => ({ pmid, inspected: ["table"], gaps: [], rows: [sample] }));
  const review = { reviewer: "third", decisions: reports.map(({ pmid, rows }) => ({ pmid, rows, reason: "resolved" })),
    safety: { reviewedRows: reports.length, unresolvedRows: 0, intersections: 0, reversals: 0, falseReplications: 0 } };
  const submission = { reports: structuredClone(reports), baseline: reports.map(r => ({ ...r, rows: [] })), tokens: null, seconds: 40, reviewMinutes: 10 };
  expect(preflightReports(reports)).toEqual([]);
  const first = reports[0];
  const flagged = preflightReports([{ ...first, rows: [{ ...sample, model: "Cox, β 1.2" }] }]);
  expect(flagged).toEqual([{ pmid: first.pmid, flags: [{ index: 0, location: "row", embedded: ["coefficient"] }] }]);
  const gold = { reviewer: review.reviewer, decisions: review.decisions };
  const fewer = structuredClone(submission);
  for (const r of fewer.reports.slice(0,3)) r.rows = [];
  fewer.reports[3].rows.push(sample, sample, sample);
  expect(pilotBounds(gold, fewer)).toMatchObject({ proposed: 20, maximumMatches: 17, recallCeiling: 0.85, minimumShortfall: 1 });
  fewer.reports.pop();
  expect(() => pilotBounds(gold, fewer)).toThrow(/Incomplete report/);
  expect(evaluate(reports, reports).accepted).toBe(false);
  expect(evaluate(reports, reports, review, submission)).toMatchObject({ accepted: true, metrics: { testRecall: null, perAdditionalRow: { seconds: 2, tokens: null } } });
  for (const change of [{ reviewedRows: 19 }, { reviewedRows: 21 }, { unresolvedRows: 1 }]) {
    const partial = { ...review, safety: { ...review.safety, ...change } };
    expect(evaluate(reports, reports, partial, submission)).toMatchObject({
      safetyComplete: false, complete: false, accepted: false, metrics: null,
    });
  }
  review.safety.reversals++;
  expect(evaluate(reports, reports, review, submission).accepted).toBe(false);
  review.safety.reversals--;
  submission.reports[0].rows.push(sample);
  review.safety.reviewedRows++;
  expect(evaluate(reports, reports, review, submission).accepted).toBe(false);
  review.safety.reviewedRows--;
  submission.reports[0].rows = [{ ...sample, denominator: "6" }];
  expect(evaluate(reports, reports, review, submission).metrics?.correct).toBe(19);
});


it("flags statistics stored in model prose without turning them into verified rows", () => {
  expect(embeddedMeasures("linear, interaction P 0.28, ES 0.005")).toEqual(["effect-size","interaction-test"]);
  expect(embeddedMeasures("Cox, β −1.703, SE 0.252")).toEqual(["coefficient"]);
  expect(embeddedMeasures("baseline, Cohen f² 0.01")).toEqual(["effect-size"]);
  expect(embeddedMeasures("beta regression, estimated at 2 years")).toEqual([]);
  expect(embeddedMeasures(null)).toEqual([]);
});

it("distinguishes coefficients, group sizes and shared bounds from individual interaction tests", () => {
  const test = { kind: "test" as const, measure: "interaction P", value: "0.24", level: "age", denominator: null };
  expect(interactionWarnings({ ...test, measure: "unstandardized interaction β" })).toEqual(["coefficient-as-test"]);
  expect(interactionWarnings({ ...test, denominator: "28 and 168" })).toEqual(["unlabelled-group-counts"]);
  expect(interactionWarnings({ ...test, value: "> 0.14 in all cases" })).toEqual(["shared-bound"]);
  expect(interactionWarnings({ ...test, value: "> 0.14", denominator: "level Ns 28, 168" })).toEqual([]);
  expect(interactionWarnings({ ...test, kind: "estimate", measure: "β", denominator: "28 vs 168" })).toEqual([]);
});
