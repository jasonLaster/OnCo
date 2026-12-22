import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { OverviewData } from "./api";
import type { IngestSummary } from "./Ingest";
import { OpsView, periods, type Data } from "./Ops";
import { OpsComputePage } from "./ops/OpsComputePage";
import { OpsConvexPanel } from "./ops/OpsConvexPanel";
import { OpsCoveragePage } from "./ops/OpsCoveragePage";
import { OpsFeedbackPage } from "./ops/OpsFeedbackPage";
import {
  corpusIntegritySummary,
  filterFeedback,
  modalHeadline,
  parseWindowDays,
  resolveOpsSection,
  tokensByDay,
  tokensByModel,
  tokenTotals,
  type SummaryData,
} from "./ops/opsModel";
import { OpsOverviewPage } from "./ops/OpsOverviewPage";
import { OpsQualityPage } from "./ops/OpsQualityPage";
import { OpsSchemaPage } from "./ops/OpsSchemaPage";
import { OpsShell } from "./ops/OpsShell";
import { OpsTokensPage } from "./ops/OpsTokensPage";

const point = { start: "2026-12-18T07:00:00.000Z", estUsd: 1, usdPerJob: 0.01, failedUsdPct: 0, failedUsd: 0, cpuUtilPct: 75,
  memOverPct: 10, meanWallS: 12, tokensPerVerified: null, fullSuiteRuns: 0 };
const data: Data = {
  generatedAt: "2026-12-18T08:12:00Z", budget: {modalDailyUsd: 10},
  check: [
    {key: "estUsd", median24: 1, samples: 1, status: "insufficient"},
    {key: "usdPerJob", median24: 0.01, samples: 4, status: "regressed"},
  ],
  hours: [point, {...point, start: "2026-12-18T08:00:00.000Z", estUsd: 9}],
  days: [{...point, start: "2026-12-18", estUsd: 9}],
  feedback: {open: 1, items: [{id: "a", area: "gate", severity: "low", title: "Check job timing"}]},
};

const summaryData: SummaryData = {
  generatedAt: "2026-12-20T23:50:00.000Z",
  budget: { modalDailyUsd: 10 },
  modal: {
    days: [
      { day: "2026-12-19", estUsd: 12.5, billedUsd: 14.2, jobs: 240, failedJobs: 18, failedUsd: 1.5, cpuUtilPct: 82, memUtilPct: 48, interruptedRuns: 1 },
      { day: "2026-12-20", estUsd: 4.5, billedUsd: null, jobs: 110, failedJobs: 5, failedUsd: 0.5, cpuUtilPct: 91, memUtilPct: 52, interruptedRuns: 0 },
    ],
    byKind: [
      { kind: "vitest", jobs: 210, estUsd: 11.2, failedUsd: 1.7, cpuUtilPct: 88, memUtilPct: 51 },
      { kind: "validate", jobs: 140, estUsd: 5.8, failedUsd: 0.3, cpuUtilPct: 76, memUtilPct: 42 },
    ],
    byBranchClass: [
      { class: "worker", jobs: 310, estUsd: 14.5 },
      { class: "coordinator", jobs: 40, estUsd: 2.5 },
    ],
  },
  tokens: {
    days: [
      { day: "2026-12-19", provider: "codex", model: "gpt-6.3-astra", requests: 120, uncached: 400_000, cacheRead: 9_600_000, output: 150_000 },
      { day: "2026-12-20", provider: "antigravity", model: "gemini-4-neon", requests: 80, uncached: 200_000, cacheRead: 4_800_000, output: 100_000 },
    ],
    byTaskKind: [
      { kind: "pool", tasks: 12, uncached: 600_000, cacheRead: 14_400_000, output: 250_000, resultsAdded: 500, verifiedResults: 450 },
    ],
  },
  yield: { costPerVerifiedResultUsd: 0.0084, tokensPerVerifiedResult: 33_888 },
  feedback: {
    open: 1,
    byStatus: { open: 1, triaged: 0, in_progress: 1, done: 2, rejected: 0 },
    items: [
      {
        id: "fb-1",
        createdAt: "2026-12-20T10:00:00.000Z",
        area: "modal",
        severity: "high",
        title: "Shard vitest failures early",
        status: "open",
        expectedSaving: "20% fewer failed jobs",
        evidenceRef: "Wave 80 traces",
        resolvedBy: null,
        measuredEffect: null,
      },
      {
        id: "fb-2",
        createdAt: "2026-12-19T08:00:00.000Z",
        area: "tokens",
        severity: "medium",
        title: "Compact pool brief headers",
        status: "done",
        expectedSaving: "15% fewer uncached tokens",
        evidenceRef: null,
        resolvedBy: "abcdef123",
        measuredEffect: "Cut uncached tokens per verified result from 1800 to 1300",
      },
    ],
  },
};

const ingestSummary: IngestSummary = {
  queue: {
    total: 26_484,
    byStatus: { pending: 24_288, extracted: 1_790, verified: 406 },
    byBucket: { "trial-result": 20_115, extracted: 2_196, "research-library": 2_181, "corpus-backlog": 1_579, "trial-report": 413 },
    fullTextReady: 1_057,
    pdfStored: 945,
    pendingFullText: 0,
    updatedAt: Date.UTC(2026, 11, 20, 12, 0),
    commit: "0aa23ed36",
  },
  feedback: { open: 1, byStatus: { open: 1, done: 2 } },
  ledger: {
    events: 50,
    kinds: { run: 16, merge: 16, assign: 15, disposition: 3 },
    lastAt: "2026-12-18T04:10:32.682Z",
    waves: [{ wave: "2026-12-w80", pools: 4, lastAt: "2026-12-18T04:10:32.682Z" }],
  },
};

const overviewData: OverviewData = {
  tip: { seq: 33, inFlight: null, published: 33 },
  editions: [
    { seq: 33, manifestSha256: "e8b2375d", contentSha256: "134f9599", rows: 193_597, bytes: 98_000_000, parentSeq: 32 },
  ],
  stats: {
    commit: "0aa23ed36fc12f231d9adf7e78e01de7c80e23c3",
    syncedAt: "2026-12-19T13:38:33.556Z",
    editionSeq: 33,
    editionManifestSha256: "e8b2375d6f217fa1c99e9c3e4ee08e2953f1b3e83d4ddfe8f15fe99fde866e84",
    editionContentSha256: "134f9599f19084149fbdc3d7fd7aed24409c5281ba1779f88cd359675bf23427",
    totalEntities: 27_274,
    totalEdges: 399_259,
    totalEvidenceRows: 193_597,
    totalPaperResults: 82_861,
    totalClaims: 34_021,
    totalDefeaters: 33_367,
    totalOpenDefeaters: 14_582,
    totalBindings: 33_704,
    totalCohorts: 8_399,
    totalDecisionModels: 77,
    totalSlices: 72,
    totalConflicts: 3_044,
    conflictPapers: 748,
    fullTextPapers: 1_877,
    entityCounts: [
      { kind: "trial", count: 7_139 },
      { kind: "paper", count: 4_680 },
      { kind: "drug", count: 1_770 },
    ],
    evidenceCounts: [
      { kind: "paper-result", count: 82_861 },
      { kind: "claim", count: 34_021 },
      { kind: "defeater", count: 33_367 },
    ],
    slices: [
      {
        id: "metastatic-nsclc",
        title: "Stage IV NSCLC",
        claims: 2_542,
        defeaters: 2_722,
        openDefeaters: 1_156,
        bindings: 2_581,
        cohorts: 794,
        decisions: 1,
        inputs: 23,
        consumers: 2,
      },
      {
        id: "rare-sarcoma",
        title: "Soft-tissue sarcoma",
        claims: 120,
        defeaters: 40,
        openDefeaters: 0,
        bindings: 110,
        cohorts: 25,
        decisions: 0,
        inputs: 0,
        consumers: 0,
      },
    ],
    claimFacets: {
      cancers: [{ value: "breast-cancer", label: "Breast cancer", count: 5_744 }],
      subtypes: [],
      settings: [{ value: "metastatic", label: "Metastatic", count: 4_100 }],
      stages: [],
      rcb: [],
      drugs: [],
      targets: [],
      payloads: [],
      endpoints: [{ value: "os", label: "Overall survival", count: 3_200 }],
      claimKinds: [{ value: "safety", label: "Safety", count: 12_522 }],
    },
  },
};

describe("Ops", () => {
  it("shows job freshness in PT and keeps readings beyond the 30-minute threshold", () => {
    const render = (generatedAt: string) => renderToStaticMarkup(<OpsView data={{
      ...data, generatedAt, latestJobAt: "2026-12-18T20:16:00Z",
    }}/>);
    const fresh = render("2026-12-18T20:46:00Z");
    expect(fresh).toContain("Data as of 12:16 PM PT");
    expect(fresh).not.toContain("Stale");
    const stale = render("2026-12-18T20:46:01Z");
    expect(stale).toContain("Stale");
    expect(stale).toContain("$9.00");
    expect(renderToStaticMarkup(<OpsView data={data}/>)).toContain("Latest job time unavailable");
  });
  it("shows a partial hour separately from the preceding 24 with midnight Pacific boundaries", () => {
    const { hours, days } = periods(data);
    expect(hours).toHaveLength(25);
    expect(hours.at(-2)?.label).toBe("Thu 17 Dec 11:00 PM PT");
    expect(hours.at(-1)?.label).toBe("Fri 18 Dec 12:00 AM PT");
    expect(days).toHaveLength(14);
    expect(days.at(-1)?.point?.estUsd).toBe(9);
  });
  it("renders both series, the configured budget and public feedback without raw timestamps", () => {
    const html = renderToStaticMarkup(<OpsView data={data}/>);
    expect(html).toContain("Check job timing");
    expect(html).toContain("$9.00");
    expect(html).toContain("$10.00");
    expect(html).toContain("No readings");
    expect(html).not.toMatch(/NaN|T08:|UTC/);
    expect(html.match(/<svg/g)).toHaveLength(16);
    expect(html).toContain("Median, active hours in prior 24");
    expect(html).toContain("Failed share of Modal spend");
    expect(html).toContain("Modal $ per job");
    expect(html).toContain("regressed");
    expect(html).toContain("4 active hours");
    expect(html).toContain("prior 24</span>—<div class=\"meta\">1 active hour</div>");
  });
});

describe("opsModel helpers", () => {
  it("resolves /ops and /admin sub-page aliases cleanly", () => {
    expect(resolveOpsSection("")).toBe("overview");
    expect(resolveOpsSection("ops")).toBe("overview");
    expect(resolveOpsSection("modal")).toBe("compute");
    expect(resolveOpsSection("ops/compute")).toBe("compute");
    expect(resolveOpsSection("token-usage")).toBe("tokens");
    expect(resolveOpsSection("improvements")).toBe("feedback");
    expect(resolveOpsSection("pipeline")).toBe("ingest");
    expect(resolveOpsSection("schema")).toBe("schema");
    expect(resolveOpsSection("data-quality")).toBe("quality");
    expect(resolveOpsSection("completeness")).toBe("coverage");
    expect(resolveOpsSection("unknown-slug")).toBe("overview");
    expect(parseWindowDays("30")).toBe(30);
    expect(parseWindowDays("15")).toBe(14);
    expect(parseWindowDays(null)).toBe(14);
  });

  it("aggregates modal spend, tokens, feedback filters, and corpus integrity", () => {
    const h = modalHeadline(summaryData);
    expect(h.estTotal).toBeCloseTo(17.0, 2);
    expect(h.billedTotal).toBeCloseTo(14.2, 2);
    expect(h.daysOver).toBe(1);
    expect(h.jobs).toBe(350);
    expect(h.failedJobs).toBe(23);

    const models = tokensByModel(summaryData);
    expect(models).toHaveLength(2);
    expect(models[0]!.model).toBe("gpt-6.3-astra");
    expect(models[0]!.cacheHitShare).toBeCloseTo(0.96, 2);
    expect(tokensByDay(summaryData)).toHaveLength(2);
    const totals = tokenTotals(summaryData);
    expect(totals.verifiedResults).toBe(450);
    expect(totals.verifyShare).toBeCloseTo(0.9, 2);

    expect(filterFeedback(summaryData.feedback.items, { status: "open", area: "all", severity: "all", q: "" })).toHaveLength(1);
    expect(filterFeedback(summaryData.feedback.items, { status: "all", area: "tokens", severity: "all", q: "brief" })).toHaveLength(1);
    expect(filterFeedback(summaryData.feedback.items, { status: "all", area: "all", severity: "high", q: "missing" })).toHaveLength(0);

    const corpus = corpusIntegritySummary(overviewData)!;
    expect(corpus.editionMatchesPublished).toBe(true);
    expect(corpus.fullTextPct).toBeCloseTo(1877 / 4680, 4);
    expect(corpus.slicesWithDecisions).toBe(1);
  });
});

describe("dedicated Admin & Ops pages", () => {
  it("renders editorial OpsShell with unified OnCo nav, section subbar, and attention badges", () => {
    const html = renderToStaticMarkup(
      <OpsShell section="feedback" curves={data} openFeedback={3} regressedCount={1} standalone>
        <div>body</div>
      </OpsShell>,
    );
    expect(html).toContain('href="/claims"');
    expect(html).toContain('href="/entities"');
    expect(html).toContain('href="/evals"');
    expect(html).toContain('href="/ops" aria-current="page"');
    for (const label of ["Briefing", "Compute", "Tokens", "Feedback", "Ingest", "Schema", "Quality", "Coverage"])
      expect(html).toContain(label);
    expect(html).toContain('href="/ops/feedback" aria-current="page"');
    expect(html).toContain(">3<");
    expect(html).toContain(">1<");
  });

  it("renders the Briefing overview with an opinionated attention queue and progressive disclosures", () => {
    const html = renderToStaticMarkup(
      <OpsOverviewPage curves={data} summary={summaryData} ingestSummary={ingestSummary} overview={overviewData} />,
    );
    expect(html).toContain("Needs attention now");
    expect(html).toContain("Modal $ per job regressed this hour");
    expect(html).toContain("Shard vitest failures early");
    expect(html).toContain('href="/ops/compute"');
    expect(html).toContain('href="/ops/tokens"');
    expect(html).toContain('href="/ops/feedback"');
    expect(html).toContain('href="/ops/ingest"');
    expect(html).toContain('href="/ops/schema"');
    expect(html).toContain('href="/ops/quality"');
    expect(html).toContain('href="/ops/coverage"');
    expect(html).toContain("<details class=\"ops-disclosure\">");
    expect(html).toContain("https://onco.cc/schema/");
    expect(html).toContain("https://onco.cc/audit/");
    expect(html).toContain("https://onco.cc/completeness/");
  });

  it("renders Modal & Compute promoting regressed signals and disclosing secondary tables", () => {
    const html = renderToStaticMarkup(<OpsComputePage curves={data} summary={summaryData} days={14} />);
    expect(html).toContain("Key hourly &amp; 14-day signals");
    expect(html).toContain("Show remaining 3 hourly compute metrics");
    expect(html).toContain("Daily Modal spend (2 UTC days)");
    expect(html).toContain("Daily UTC breakdown table");
    expect(html).toContain("Top cost drivers");
    expect(html).toContain("vitest");
    expect(html).toContain("worker");
    expect(html).toContain("over cap");
  });

  it("renders Token Usage leading with provider/model volume and disclosing task breakdown", () => {
    const html = renderToStaticMarkup(<OpsTokensPage curves={data} summary={summaryData} days={14} />);
    expect(html).toContain("Tokens / verified result");
    expect(html).toContain("Daily token volume (2 active days)");
    expect(html).toContain("gpt-6.3-astra");
    expect(html).toContain("gemini-4-neon");
    expect(html).toContain("Breakdown by task kind");
  });

  it("renders Feedback defaulting to the active queue and letting users switch to done", () => {
    const activeHtml = renderToStaticMarkup(<OpsFeedbackPage summary={summaryData} />);
    expect(activeHtml).toContain("Active queue (1)");
    expect(activeHtml).toContain("Shard vitest failures early");
    expect(activeHtml).not.toContain("Compact pool brief headers");

    const doneHtml = renderToStaticMarkup(
      <OpsFeedbackPage summary={summaryData} params={new URLSearchParams("status=done")} />,
    );
    expect(doneHtml).toContain("Done (1)");
    expect(doneHtml).toContain("Compact pool brief headers");
    expect(doneHtml).toContain("Cut uncached tokens per verified result from 1800 to 1300");
    expect(doneHtml).toContain("abcdef123");
    expect(doneHtml).not.toContain("Shard vitest failures early");
  });

  it("renders Schema with entity and evidence kinds and edition digests in a disclosure", () => {
    const html = renderToStaticMarkup(<OpsSchemaPage overview={overviewData} />);
    expect(html).toContain("Catalogue entity kinds (3)");
    expect(html).toContain("Evidence &amp; argument-graph kinds (3)");
    expect(html).toContain("Edition SHA-256 digests &amp; Zod data dictionary");
    expect(html).toContain("134f9599f19084149fbdc3d7fd7aed24409c5281ba1779f88cd359675bf23427");
    expect(html).toContain("https://onco.cc/schema/#trial");
    expect(html).toContain("https://onco.cc/api/v1/schema.json");
  });

  it("renders Data Quality with conflicts, open defeaters, compact health row, and audit disclosure", () => {
    const html = renderToStaticMarkup(
      <OpsQualityPage curves={data} summary={summaryData} ingestSummary={ingestSummary} overview={overviewData} />,
    );
    expect(html).toContain("3,044");
    expect(html).toContain("14,582");
    expect(html).toContain("Highest-friction clinical slices");
    expect(html).toContain("Stage IV NSCLC");
    expect(html).toContain("in sync");
    expect(html).toContain("https://onco.cc/audit/");
    expect(html).toContain("https://onco.cc/freshness/");
    expect(html).toContain("https://onco.cc/status/");
  });

  it("renders Coverage highlighting slices without decision models first alongside claim facets", () => {
    const html = renderToStaticMarkup(<OpsCoveragePage ingestSummary={ingestSummary} overview={overviewData} />);
    expect(html).toContain("40.1%");
    expect(html).toContain("Breast cancer");
    expect(html).toContain("5,744");
    expect(html).toContain("Needs decision model (1)");
    expect(html).toContain("Soft-tissue sarcoma");
    expect(html).not.toContain("Stage IV NSCLC");
    expect(html).toContain("https://onco.cc/completeness/");
    expect(html).toContain("https://onco.cc/gaps/");
  });
});

describe("Convex spend panel", () => {
  const data = {
    today: "2026-12-22", limitUsd: 70, usdPerGb: 0.32, todayUsd: 6.4, todayBytes: 2e10, monthUsd: 90, projectedUsd: 120,
    dailyRateUsd: 3.2, rateDays: 3, overPace: true, days: [{ day: "2026-12-22", source: "publish", downloads: 2, bytes: 2e10 }],
    collectedAt: "2026-12-22T18:00:00.000Z", stale: true, readBytes: 2000, billed: null,
    snapshot: { ci: false, recent: { from: "2026-12-22T17:00:00.000Z", bytes: 1e9 }, window: { from: "2026-12-22T17:55:00.000Z", to: "2026-12-22T18:00:00.000Z", executions: 1000 },
      functions: [{ name: "publicExport:page", calls: 197, cached: 0, ioBytes: 1.7e8, returnBytes: 5.4e7 }],
      insights: [{ name: "explorer:entityHashes", kind: "bytesReadLimit", count: 51 }] },
  };

  it("labels estimate, billed, staleness and what is not counted", () => {
    const html = renderToStaticMarkup(<OpsConvexPanel data={data} />);
    for (const text of ["stale", "estimate, not the bill", "Billed: not recorded", "Over pace", "publicExport:page",
      "explorer:entityHashes", "not totalled", "Not counted", "CI could not be read", "170.0 MB", "Recent pace, from", "$7.68"]) expect(html).toContain(text);
    expect(html).toContain("is-rust");
  });

  it("marks old data stale even when the cached query says it is fresh", () => {
    const html = renderToStaticMarkup(<OpsConvexPanel data={{ ...data, stale: false, collectedAt: "2026-01-01T00:00:00.000Z" }} />);
    expect(html).toContain(">stale<");
  });

  it("shows a recorded billed figure and stays short on the briefing", () => {
    const html = renderToStaticMarkup(<OpsConvexPanel compact data={{ ...data, stale: false, overPace: false, collectedAt: new Date().toISOString(),
      billed: { collectedAt: "2026-12-22T18:00:00.000Z", usd: 12.5 } }} />);
    expect(html).toContain("$12.50");
    expect(html).not.toContain("publicExport:page");
    expect(html).not.toContain("is-rust");
  });
});
