import { argumentGraph } from "../../src/data/reasoning";
import { siteEnrolmentEnvelopes } from "../../src/lib/convex-site";
import { cohortEligibility, cohortLineage, orderReports, paperLineage, REPORT_ORDER, trialLineage, type Report } from "./study-lineage";

// This repo's Vitest discovery includes scripts. Also support standalone bun test without @types/bun.
const runtime = process.versions.bun ? "bun:test" : "vitest";
const { test, expect }: typeof import("vitest") = await import(runtime);
const graphOnly = /"(?:supersedes|supersededBy|cohorts?|containedIn|contains|overlapsWith|envelope|reportedIn)":/;

const report = (pmid: string, extra: Partial<Report> = {}): Report => ({ pmid, id: "paper-" + pmid, year: 2020, results: 1, ...extra });

test("reports sort by cutoff, follow-up, year and role, each compared only where both state it", () => {
  const sorted = (rs: Report[]) => orderReports(rs).map(r => r.pmid);
  // A later cutoff wins over an earlier publication year: a secondary analysis of an old cut comes first.
  expect(sorted([report("2", { year: 2019, dataCutoff: "2018-06" }), report("1", { year: 2022, dataCutoff: "2017-08-15" })])).toEqual(["1", "2"]);
  expect(sorted([report("2", { medianFollowUpMonths: 40 }), report("1", { medianFollowUpMonths: 10.8 })])).toEqual(["1", "2"]);
  // One report without a cutoff falls back to the next criterion both state.
  expect(sorted([report("2", { year: 2024, dataCutoff: "2016-01" }), report("1", { year: 2021 })])).toEqual(["1", "2"]);
  expect(sorted([
    report("5", { studyRole: "pooled-analysis" }), report("3", { studyRole: "secondary-analysis" }),
    report("1", { studyRole: "primary-report" }), report("4", { studyRole: "biomarker-substudy" }),
    report("2", { studyRole: "updated-analysis" }), report("6"),
  ])).toEqual(["1", "2", "3", "4", "5", "6"]);
  expect(sorted([report("20"), report("10")])).toEqual(["10", "20"]);
  const mixed = [report("3", { year: 2018, dataCutoff: "2017-11" }), report("2", { year: 2019 }),
    report("1", { year: 2020, dataCutoff: "2016-07" })];
  expect(sorted(mixed)).toEqual(["1", "2", "3"]);
  expect(sorted(mixed.reverse())).toEqual(["1", "2", "3"]);
});

test("a trial's reports come from papers that name it, in order, with supersession only in the graph view", async () => {
  const entityView = await trialLineage("olympia", { graphLinks: false });
  const graphView = await trialLineage("olympia", { graphLinks: true });
  const pmids = (l: typeof entityView) => l!.trials[0].reports.map(r => r.pmid);
  expect(pmids(entityView)).toEqual(pmids(graphView));
  expect(pmids(entityView)).toEqual(expect.arrayContaining(["34081848", "36228963", "42636977"]));
  expect(entityView!.orderedBy).toBe(REPORT_ORDER);
  expect(JSON.stringify(entityView)).not.toMatch(graphOnly);
  const os2022 = graphView!.trials[0].reports.find(r => r.pmid === "36228963")!;
  expect(os2022).toMatchObject({ supersedes: ["34081848"], supersededBy: ["42636977"] });
  expect(graphView!.cohorts!.map(c => c.id)).toContain("olympia-itt");
  expect(await trialLineage("no-such-trial", { graphLinks: true })).toBeUndefined();
});

test("a paper's lineage links each superseded result to the later report and marks the paper itself", async () => {
  const g = argumentGraph();
  const lineage = (await paperLineage("36228963", { graphLinks: true }))!;
  expect(lineage.trials[0].reports.filter(r => r.current).map(r => r.pmid)).toEqual(["36228963"]);
  for (const side of [lineage.supersedes!, lineage.supersededBy!]) {
    for (const link of side) for (const r of link.results) {
      const other = (r.earlier ?? r.later)!;
      expect(g.results.get(r.result)?.pmid).toBe("36228963");
      expect(g.results.get(other)?.pmid).toBe(link.pmid);
    }
  }
  for (const r of lineage.supersededBy!.flatMap(l => l.results)) {
    expect(g.supersededBy(r.result)).toBe(r.later);
    expect(r.sameEstimand).toBe(g.supersededForEstimand(r.result));
  }
  expect(lineage.supersedes!.flatMap(l => l.results)).toContainEqual(expect.objectContaining({ earlier: expect.any(String) }));
  const first = await paperLineage("34081848", { graphLinks: true });
  expect(first!.supersededBy!.flatMap(l => l.results)).toContainEqual(expect.objectContaining({
    result: "olympia-os-hr-itt-2021", later: "olympia-os-hr-itt-2022",
    continuation: [{ result: "olympia-os-hr-itt-2026", pmid: "42636977" }],
  }));
  const last = await paperLineage("42636977", { graphLinks: true });
  expect(last!.supersedes!.flatMap(l => l.results)).toContainEqual(expect.objectContaining({
    result: "olympia-os-hr-itt-2026", earlier: "olympia-os-hr-itt-2022",
    continuation: [{ result: "olympia-os-hr-itt-2021", pmid: "34081848" }],
  }));
  const plain = await paperLineage("36228963", { graphLinks: false });
  expect(JSON.stringify(plain)).not.toMatch(graphOnly);
  // A paper with no trial, no supersession and no graph cohort has no lineage to show.
  expect(await paperLineage("31246959", { graphLinks: false })).toBeUndefined();
});

test("cohort lineage walks every parent, lists children, overlaps and the papers that report each", async () => {
  const g = argumentGraph();
  const idea = (await cohortLineage("idea-stage3-mitt"))!;
  expect(idea.ancestors).toContain("accent-idea-oxaliplatin-stage3");
  expect(idea.relatives.map(r => r.id)).toEqual(expect.arrayContaining(["accent-idea-oxaliplatin-stage3", "scot-itt"]));
  // Only IDEA declares this overlap. A lookup from SCOT must still warn about shared patients.
  expect((await cohortLineage("scot-itt"))!.overlapsWith).toContain("idea-stage3-mitt");
  for (const child of idea.contains ?? []) expect(JSON.stringify(g.cohorts.get(child)?.containedIn)).toContain("idea-stage3-mitt");
  for (const pmid of idea.reportedIn) {
    expect([...g.results.values()].some(r => r.pmid === pmid && "cohort" in r.result && r.result.cohort === "idea-stage3-mitt")).toBe(true);
  }
  expect(await cohortLineage("no-such-cohort")).toBeUndefined();
});

test("merged eligibility resolves inherited bounds and keeps every registry row's notes and sources", async () => {
  const inherited = (await cohortEligibility("olympia-neoadjuvant"))!;
  expect(inherited).toMatchObject({ ecogMax: 1, from: "olympia-itt", sources: [expect.stringContaining("NCT02032823")] });
  expect(inherited).not.toHaveProperty("text");
  const own = (await cohortEligibility("keynote-024-itt"))!;
  expect(own).toMatchObject({ ecogMax: 1, cns: "treated-stable-only" });
  expect(own).not.toHaveProperty("from");
  // Wave rows carry fields the board never reads (QTcF limits, unverified bounds); they are kept verbatim.
  type WaveRow = { cohortId: string; nctId: string; qtcFMaxMs?: unknown; sources: Array<{ url: string }> };
  const row = siteEnrolmentEnvelopes()
    .map(e => e.payload as Partial<WaveRow>)
    .find((r): r is WaveRow => typeof r.cohortId === "string" && typeof r.nctId === "string" && Boolean(r.qtcFMaxMs) && Array.isArray(r.sources))!;
  const withQt = (await cohortEligibility(row.cohortId))!;
  expect(withQt.protocols).toContainEqual(expect.objectContaining({ nctId: row.nctId, qtcFMaxMs: row.qtcFMaxMs }));
  for (const s of row.sources) expect(withQt.sources).toContain(s.url);
  expect(await cohortEligibility("no-such-cohort")).toBeUndefined();
});
