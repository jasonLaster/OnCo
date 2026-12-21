import { cohortProtocols } from "../../src/data/reasoning/enrolment-envelopes-pool-closure-2026-12";
import { enrolmentEnvelopesWave15 } from "../../src/data/reasoning/enrolment-envelopes-wave15";
import { protocolSpecsPilot } from "../../src/data/reasoning/protocol-specs-pilot";
import { PRIOR_THERAPY_EXCLUSIONS } from "../../src/lib/reasoning/enrolment-envelope";
import { graph } from "../../src/lib/graph";
import { argumentGraph } from "../../src/data/reasoning";
import { enrolmentEnvelopesWave16 } from "../../src/data/reasoning/enrolment-envelopes-wave16";
import { cohortEligibility, cohortLineage, orderReports, paperLineage, protocolSummary, REPORT_ORDER, trialLineage, type Report } from "./study-lineage";

// This repo's Vitest discovery includes scripts. Also support standalone bun test without @types/bun.
const runtime = process.versions.bun ? "bun:test" : "vitest";
const { test, expect }: typeof import("vitest") = await import(runtime);
const graphOnly = /"(?:supersedes|supersededBy|cohorts?|cohortIds?|protocolSpecs?|containedIn|contains|overlapsWith|envelope|reportedIn)":/;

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
  const row = enrolmentEnvelopesWave16.find(r => r.qtcFMaxMs)!;
  const withQt = (await cohortEligibility(row.cohortId))!;
  expect(withQt.protocols).toContainEqual(expect.objectContaining({ nctId: row.nctId, qtcFMaxMs: row.qtcFMaxMs }));
  for (const s of row.sources) expect(withQt.sources).toContain(s.url);
  expect(await cohortEligibility("no-such-cohort")).toBeUndefined();
});

test("every pilot retains its structured fields, caveats and source URLs only in the opted-in graph lineage", async () => {
  expect(protocolSpecsPilot).toHaveLength(10);
  for (const spec of protocolSpecsPilot) {
    const trial = graph().kind("trial").find(t => t.nct === spec.nctId);
    const read = (graphLinks: boolean, protocols = true) => spec.pmid ? paperLineage(spec.pmid, { graphLinks, protocols })
      : trialLineage(trial!.id, { graphLinks, protocols });
    const rows = (await read(true))?.protocolSpecs ?? [];
    const got = rows.find(r => r.specId === spec.specId);
    expect(got, spec.specId).toBeDefined();
    for (const [key, value] of Object.entries(spec)) {
      if (key !== "summary" && key !== "sources" && key !== "therapyRules") expect(got).toHaveProperty(key, value);
    }
    expect(got?.therapyRules).toEqual(spec.therapyRules);
    expect(got?.sources).toEqual([...new Set(spec.sources.map(s => s.url))]);
    expect(got).not.toHaveProperty("summary");
    expect(got).not.toHaveProperty("crossover");
    expect((await read(false))?.protocolSpecs).toBeUndefined();
    // Without the study-notes flag the graph arm's lineage carries no authored spec at all, so every other condition
    // (core-24, briefs, plans, evidence, the reversal bank) reads the same lineage on every run.
    const plain = (await read(true, false))?.protocolSpecs ?? [];
    expect(plain.filter(r => r.origin === "authored"), spec.specId).toEqual([]);
    for (const id of spec.cohortIds ?? []) {
      expect(((await cohortLineage(id))?.protocolSpecs ?? []).filter(r => r.origin === "authored"), id).toEqual([]);
      expect((await cohortLineage(id, { protocols: true }))?.protocolSpecs, id).toContainEqual(expect.objectContaining({ specId: spec.specId }));
    }
  }
  const amended = await paperLineage("36977292", { graphLinks: true, protocols: true });
  expect(amended?.protocolSpecs?.[0].amendments?.map(a => a.label)).toEqual(["MRI optional", "Separation on imaging"]);
  const radiation = await paperLineage("40466065", { graphLinks: true, protocols: true });
  expect(radiation?.protocolSpecs?.[0].arms?.[0].schedules).toMatchObject([
    { fractions: 25, calendarDuration: { value: 5, unit: "weeks" } },
    { calendarDuration: { value: 1.5, unit: "weeks" } },
  ]);
  // No pilot reports crossover. Exercise both explicit policies without assigning one to a real study.
  for (const crossover of [{ allowed: false, actualControlRatePercent: 0 }, { allowed: true, trigger: "progression" }]) {
    expect(protocolSummary({ specId: "fixture", origin: "authored", authorityKind: "randomized-protocol",
      gateStrength: "trial-eligibility", sources: [], crossover }).crossover).toEqual(crossover);
  }
});

test("every wave and cohort capture is reachable, including overlaps and the exact prior-therapy host", async () => {
  const expected = new Map<string, string[]>();
  const add = (id: string, key: string) => expected.set(id, [...expected.get(id) ?? [], key]);
  for (const r of enrolmentEnvelopesWave15) add(r.cohortId, "wave15:" + r.cohortId);
  for (const r of enrolmentEnvelopesWave16) add(r.cohortId, "wave16:" + r.cohortId);
  for (const r of cohortProtocols) for (const id of r.cohorts) add(id, "cohort-protocol:" + r.trial + ":" + r.cohorts.join("+"));
  expect(new Set([...expected.values()].flat().filter(k => !k.startsWith("cohort-envelope:"))).size).toBeGreaterThanOrEqual(728);
  // Cohorts whose slice declares the envelope inline (not through a cohort-protocol row) have a spec of their own.
  for (const c of argumentGraph().cohorts.values()) {
    if (c.envelope && !cohortProtocols.some(r => r.cohorts.includes(c.id))) add(c.id, "cohort-envelope:" + c.id);
  }
  expect([...expected.values()].flat().filter(k => k.startsWith("cohort-envelope:")).length).toBeGreaterThan(0);
  for (const [id, keys] of expected) {
    const rows = (await cohortLineage(id))?.protocolSpecs ?? [];
    const ids = rows.map(r => r.specId);
    expect(ids, id).toEqual(expect.arrayContaining(keys));
    expect(new Set(ids).size).toBe(ids.length);
  }
  for (const bar of PRIOR_THERAPY_EXCLUSIONS) {
    const rows = (await cohortLineage(bar.cohortId))!.protocolSpecs!;
    const hosts = rows.filter(r => r.therapyRules?.some(t => t.historyAtom?.atom === bar.atom));
    expect(hosts).toMatchObject([{ cohortIds: [bar.cohortId], nctId: bar.nctId,
      therapyRules: expect.arrayContaining([expect.objectContaining({ phase: "prior", rule: "excluded",
        historyAtom: expect.objectContaining({ bound: bar.bound, outside: bar.outside }),
        sources: expect.arrayContaining(bar.sources.map(s => s.url)) })]) }]);
  }
});
