import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { structureIssues } from "@/test-utils/html-structure";
import { poolHistory, rankedGaps, scoreboard } from "../../scripts/ops-snapshot";
import type { LedgerEvent } from "../../scripts/reasoning/ingestion-ledger";
import policy from "../../packages/convex-mirror/convex/opsPrivacy.json";
import { OpsDashboardView } from "@/components/OpsDashboard";
import { headline, isDashboard, loadOps, sortFeedback, tokensByModel, type FeedbackItem, type Loaded, type OpsDashboard } from "./ops-dashboard";

/**
 * /admin/ops/: the operations dashboard. It is a public page on a static export, so the snapshot it falls back to is
 * checked for anything that is not an aggregate, and the page is rendered from the snapshot, from the live envelope
 * and with every source failing, because the failure is the state nobody looks at until it happens.
 */

const SNAPSHOT = JSON.parse(readFileSync("public/ops-dashboard.json", "utf8")) as OpsDashboard;
const FIXTURE: OpsDashboard = {
  fixture: true,
  generatedAt: "2026-12-16T04:00:00.000Z",
  budget: { modalDailyUsd: 10 },
  modal: {
    days: [
      { day: "2026-12-11", estUsd: 86.74, billedUsd: 19.16, jobs: 414, failedJobs: 87, failedUsd: 12.1, cpuUtilPct: 24, memUtilPct: 16, interruptedRuns: 9 },
      { day: "2026-12-12", estUsd: 154.36, billedUsd: 186.83, jobs: 3136, failedJobs: 541, failedUsd: 45.2, cpuUtilPct: 23, memUtilPct: 15, interruptedRuns: 20 },
      { day: "2026-12-13", estUsd: 164.67, billedUsd: 187.91, jobs: 4862, failedJobs: 929, failedUsd: 45.21, cpuUtilPct: 22, memUtilPct: 16, interruptedRuns: 15 },
      { day: "2026-12-14", estUsd: 0, billedUsd: 75.84, jobs: 0, failedJobs: 0, failedUsd: 0, cpuUtilPct: 0, memUtilPct: 0, interruptedRuns: 0 },
      { day: "2026-12-15", estUsd: 0.01, billedUsd: null, jobs: 3, failedJobs: 0, failedUsd: 0, cpuUtilPct: 112, memUtilPct: 108, interruptedRuns: 0 },
    ],
    byKind: [
      { kind: "vitest", jobs: 1200, estUsd: 210.5, failedUsd: 62.1, cpuUtilPct: 24, memUtilPct: 18 },
      { kind: "validate", jobs: 800, estUsd: 45.0, failedUsd: 5.0, cpuUtilPct: 35, memUtilPct: 22 },
    ],
    byBranchClass: [
      { class: "worker", jobs: 7400, estUsd: 350.0 },
      { class: "coordinator", jobs: 1015, estUsd: 55.78 },
    ],
  },
  tokens: {
    days: [
      { day: "2026-12-13", provider: "codex", model: "gpt-6.3-astra", requests: 120, uncached: 500000, cacheRead: 12000000, output: 180000 },
      { day: "2026-12-14", provider: "antigravity", model: "claude-sonnet-5-5", requests: 80, uncached: 300000, cacheRead: 4000000, output: 90000 },
    ],
    byTaskKind: [
      { kind: "pool", tasks: 12, uncached: 800000, cacheRead: 16000000, output: 270000, resultsAdded: 120, verifiedResults: 115 },
    ],
  },
  yield: { costPerVerifiedResultUsd: 0.0058, tokensPerVerifiedResult: 148435 },
  feedback: {
    open: 1,
    byStatus: { open: 1, triaged: 0, in_progress: 0, done: 1, rejected: 0 },
    items: [
      {
        id: "fb-fixture-open",
        createdAt: "2026-12-15T12:00:00.000Z",
        area: "modal",
        severity: "high",
        title: "Worker gates rerun corpus checks per pool",
        status: "open",
        expectedSaving: "40% fewer jobs",
        evidenceRef: null,
        resolvedBy: null,
        measuredEffect: null,
      },
      {
        id: "fb-fixture-done",
        createdAt: "2026-12-14T12:00:00.000Z",
        area: "brief",
        severity: "medium",
        title: "Brief updated with local precheck",
        status: "done",
        expectedSaving: null,
        evidenceRef: null,
        resolvedBy: "abcdef1",
        measuredEffect: "No change: a median of 2 Modal runs per pool before and after",
      },
    ],
  },
};
const html = (state: Loaded) => renderToStaticMarkup(createElement(OpsDashboardView, { state }));
const text = (s: string) => s.replace(/<style>[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ").replace(/&#x27;|&apos;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ");

type Call = { url: string; init?: RequestInit };
/** A fetch that answers the Convex query and the snapshot as told, and records what was asked. */
function fakeFetch(live: (() => Response) | "throw", snapshot: (() => Response) | "throw") {
  const calls: Call[] = [];
  const f = async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    const h = url.endsWith("/api/query") ? live : snapshot;
    if (h === "throw") throw new TypeError("network down");
    return h();
  };
  return { f, calls };
}
const json = (v: unknown, status = 200) => () => new Response(JSON.stringify(v), { status, headers: { "content-type": "application/json" } });

describe("the snapshot in public/ops-dashboard.json", () => {
  it("has the shape the page reads and is a real ops.py snapshot", () => {
    expect(isDashboard(SNAPSHOT)).toBe(true);
    expect(SNAPSHOT.budget.modalDailyUsd).toBe(10);
    expect(SNAPSHOT.fixture).toBe(false);
    expect(SNAPSHOT.modal.days.length).toBeGreaterThan(0);
    expect(SNAPSHOT.feedback.items.length).toBeGreaterThan(0);
  });

  it("holds aggregates only: no paths, addresses, hosts, branches or machine ids", () => {
    const raw = readFileSync("public/ops-dashboard.json", "utf8");
    const forbidden: [string, RegExp][] = [
      ["a local path", /\/(Users|home|private|tmp|var)\/|~\/|[A-Z]:\\/],
      ["an email address", /[\w.+-]+@[\w-]+\.[\w.]+/],
      ["a URL or host", /https?:\/\/|\b[\w-]+\.(local|internal|lan|convex\.cloud|modal\.run)\b/i],
      ["an IP address", /\b\d{1,3}(\.\d{1,3}){3}\b/],
      ["a branch name", /\bt3\/|\bproduct\/|\brefs\/heads\//],
      ["a Modal or sandbox id", /\b(sb|ap|fc|ta|in)-[A-Za-z0-9]{10,}\b/],
    ];
    for (const [what, re] of forbidden) expect(re.exec(raw)?.[0], `the snapshot contains ${what}`).toBeUndefined();
  });

  it("renders the real snapshot cleanly and obeys house style", () => {
    const rendered = text(html({ data: SNAPSHOT, source: "snapshot", reason: "the live source is not connected yet" }));
    expect(rendered).toContain("Snapshot. This is the snapshot written");
    expect(rendered).not.toContain("Illustrative.");
    expect(rendered).not.toMatch(/[—–]/);
    expect(rendered).not.toMatch(/\bas of\b/i);
    expect(rendered).not.toMatch(/\bspikes?\b/i);
    expect(rendered).not.toMatch(/\b(relentless|dismal|bleak|grim|devastating|hopeless|doomed)\b/i);
  });

  it("totals the fixture figures Modal billed and the runner traced", () => {
    const h = headline(FIXTURE);
    // Modal's report gives $469.73 for 11 to 14 December; its four daily figures sum to a cent more, from rounding.
    expect(Math.abs((h.billedTotal ?? 0) - 469.73)).toBeLessThanOrEqual(0.011);
    expect(h.estTotal).toBeCloseTo(405.78, 2);
    expect(h.interrupted).toBe(44);
    expect(h.daysOver).toBe(4);
    expect(h.untracedBilledDays).toBe(1);
  });
});

describe("continual improvement", () => {
  it("exports only public strings and allowlisted models", () => {
    const privateText = new RegExp(policy.private.join("|"), "i");
    const check = (value: unknown) => {
      if (typeof value === "string") expect(value).not.toMatch(privateText);
      else if (value && typeof value === "object") Object.values(value).forEach(check);
    };
    check([SNAPSHOT.effortBreakdown, SNAPSHOT.sinkTrends, SNAPSHOT.evalScoreboard]);
    for (const row of SNAPSHOT.effortBreakdown!) expect(policy.model).toContain(row.model);
  });

  it("preserves denominators, pass rates, coverage and missing prices in the real snapshot", () => {
    const settings = SNAPSHOT.effortBreakdown!;
    expect(settings.length).toBeGreaterThan(0);
    for (const r of settings) {
      expect(r.pools).toBeGreaterThan(0);
      expect(r.verifiedPools).toBeLessThanOrEqual(r.pools);
      expect(r.assessed).toBeLessThanOrEqual(r.pools);
      expect(r.passed).toBeLessThanOrEqual(r.assessed);
      expect(r.firstBatchPct).toEqual(r.assessed ? Number((100 * r.passed / r.assessed).toFixed(1)) : null);
      if (r.verifiedPools === r.pools) expect(r.verifiedPerPool).toBeCloseTo(r.verifiedResults! / r.pools, 2);
      else expect(r.verifiedPerPool).toBeNull();
      for (const value of [r.outputPerVerified, r.cachedPerVerified, r.uncachedPerVerified]) {
        if (!r.verifiedResults || r.verifiedPools < r.pools) expect(value).toBeNull();
        if (value !== null) expect(value).toBeGreaterThanOrEqual(0);
      }
    }
    const waves = SNAPSHOT.sinkTrends!;
    expect(waves.length).toBeGreaterThan(0);
    expect(new Set(waves.map(r => r.wave)).size).toBe(waves.length);
    for (const r of waves) {
      expect(r.sinkPools).toBeLessThanOrEqual(r.pools);
      if (!r.sinkPools) expect(r.shares).toBeNull();
      if (r.shares) {
        const shares = Object.values(r.shares);
        expect(shares.every(n => n >= 0 && n <= 100)).toBe(true);
        expect(shares.reduce((a, b) => a + b, 0)).toBeCloseTo(100);
      }
    }
    for (const r of [...settings, ...waves]) {
      expect(r.pricedPools).toBeLessThanOrEqual(r.pools);
      if (r.pricedPools < r.pools || !r.verifiedResults) expect(r.modalUsdPerVerified).toBeNull();
      if (r.modalUsdPerVerified !== null) expect(r.modalUsdPerVerified).toBeGreaterThanOrEqual(0);
    }
  });

  it("uses the ledger even without local traces and never infers a profile or private setting", () => {
    expect(poolHistory([], [])).toEqual({ effortBreakdown: [], sinkTrends: [] });
    const events: LedgerEvent[] = [
      { event: "assign", at: "", pool: "1", wave: "w1", pmids: ["1"] },
      { event: "run", at: "", pool: "1", branch: "private", commit: "abc", base: "", pmids: ["1"],
        resultsAdded: 4, resultsChanged: 0, filesChanged: 1, modalRuns: 1, modalSeconds: 1,
        verification: { byPmid: { "1": 4 }, checked: 4 },
        usage: { input: 120, cached: 80, output: 16, peakContext: 120, toolCalls: 1, commands: 1, failedCommands: 0, minutes: 1, sessions: 1 },
        trajectory: { complete: true, settings: ["private/--flag"], afterGate: null,
          total: { requests: 1, uncached: 40, read: 80, output: 16, reasoning: null } } },
    ];
    const history = poolHistory(events, []);
    expect(history.effortBreakdown[0]).toMatchObject({ model: "unknown", reasoningEffort: "unknown",
      uncachedPerVerified: 10, cachedPerVerified: 20, outputPerVerified: 4, firstBatchPct: null, modalUsdPerVerified: null });
    expect(history.sinkTrends[0]).toMatchObject({ shares: null, sinkPools: 0 });
    expect(JSON.stringify(history)).not.toMatch(/private|--flag/);
    expect(poolHistory(events, [{ branch: "private", est_usd: 0.04 }]).effortBreakdown[0].modalUsdPerVerified).toBe(0.01);
    const rendered = text(html({ source: "live", data: { ...FIXTURE, ...history } }));
    expect(rendered).toContain("unavailable");
    expect(rendered).not.toMatch(/NaN|undefined|Infinity/);
  });

  it("counts ranked rows only, distinguishes pinned floors from scores and never passes missing evals", () => {
    const board = SNAPSHOT.evalScoreboard!;
    expect(board.gapCount).toBeGreaterThan(0);
    expect(board.gapCount).toBe(rankedGaps(readFileSync("docs/evals/EVAL-COVERAGE-MAP.md", "utf8")));
    expect(rankedGaps("## Unrelated table\n| 1 | row |")).toBeNull();
    const gold = JSON.parse(readFileSync("scripts/reasoning/gold-extraction-cases.json", "utf8"));
    const ask = JSON.parse(readFileSync("scripts/reasoning/observational-ask-probes.json", "utf8"));
    expect(board.suites.find(s => s.suite === "Extraction gold")?.floor).toContain(String(gold.floors.composite));
    expect(board.suites.find(s => s.suite === "Observational Ask")?.floor).toBe(`${ask.floors.passed} of ${ask.probes.length} questions`);
    expect(board.suites.filter(s => s.status === "ratcheted").length).toBeGreaterThan(0);
    for (const s of board.suites) {
      if (s.status === "ratcheted") expect(s.measured).toBeNull();
      if (s.status === "passing") expect(s.measured).toBeTruthy();
    }
    const missing = scoreboard([], null, null);
    expect(missing.suites.some(s => s.status === "passing")).toBe(false);
    expect(missing.suites.filter(s => s.status === "unavailable")).toHaveLength(6);
    const failing = scoreboard([], null, { floors: { passed: 1 }, summary: {
      probes: 1, passed: 0, retrieved: 1, figuresStated: 0, caveatsRequired: 0, caveatsStated: 0,
      figuresInRecord: 1, figuresInRows: 1, gaps: { "composition-gap": 1 },
    } });
    expect(failing.suites.find(s => s.suite === "Observational Ask")?.status).toBe("baseline gap");
  });

  it("renders each bar with an accessible description and matching table cells", () => {
    const markup = html({ source: "snapshot", data: SNAPSHOT });
    expect(structureIssues(markup)).toEqual([]);
    expect(markup).toContain('aria-labelledby="ops-evals"');
    expect(markup).toContain('aria-labelledby="ops-effort"');
    for (const row of SNAPSHOT.sinkTrends!) {
      if (!row.shares) continue;
      expect(markup).toContain(`role="img" aria-label="${row.wave} context residency. Read file ${row.shares.readFile}%`);
      for (const value of Object.values(row.shares)) expect(markup).toContain(`>${value}%</td>`);
    }
    const empty = text(html({ source: "live", data: FIXTURE }));
    expect(empty).toContain("No pool measurements are available");
    expect(empty).toContain("No wave measurements are available");
    expect(empty).toContain("No eval results are available");
  });
});

describe("loading", () => {
  it("reads the snapshot and says the live source is not connected when no Convex URL is set", async () => {
    const { f, calls } = fakeFetch("throw", json(SNAPSHOT));
    const r = await loadOps(undefined, f);
    expect(r.source).toBe("snapshot");
    expect(r.reason).toMatch(/not connected/);
    expect(calls.map((c) => c.url)).toEqual(["/ops-dashboard.json"]);
  });

  it("posts the ops:dashboard query to Convex's HTTP API and reads its success envelope", async () => {
    const live = { ...SNAPSHOT, fixture: undefined, generatedAt: "2026-12-16T09:00:00.000Z" };
    const { f, calls } = fakeFetch(json({ status: "success", value: live, logLines: [] }), "throw");
    const r = await loadOps("https://example.convex.cloud/", f);
    expect(r.source).toBe("live");
    expect(r.data?.generatedAt).toBe("2026-12-16T09:00:00.000Z");
    expect(calls[0].url).toBe("https://example.convex.cloud/api/query");
    expect(calls[0].init?.method).toBe("POST");
    expect(JSON.parse(String(calls[0].init?.body))).toEqual({ path: "ops:dashboard", args: { days: 14 }, format: "json" });
  });

  it("fills missing sections without overwriting live feedback, time or an empty live table", async () => {
    const live = { ...FIXTURE, fixture: false, effortBreakdown: [] };
    const { f, calls } = fakeFetch(json({ status: "success", value: live }), json(SNAPSHOT));
    const state = await loadOps("https://example.convex.cloud", f);
    expect(calls).toHaveLength(2);
    expect(state.source).toBe("live");
    expect(state.data).toEqual({ ...live, sinkTrends: SNAPSHOT.sinkTrends, evalScoreboard: SNAPSHOT.evalScoreboard });
    expect(state.supplement).toEqual({ generatedAt: SNAPSHOT.generatedAt, sections: ["sinkTrends", "evalScoreboard"] });
    expect(text(html(state))).toContain("supplies worker context, eval coverage");
  });

  it("keeps live figures if a supplement fails or is illustrative and skips it when live is complete", async () => {
    const live = { ...FIXTURE, fixture: false };
    for (const snapshot of ["throw" as const, json({ ...SNAPSHOT, fixture: true })]) {
      const { f } = fakeFetch(json({ status: "success", value: live }), snapshot);
      expect(await loadOps("https://example.convex.cloud", f)).toEqual({ source: "live", data: live });
    }
    const { f, calls } = fakeFetch(json({ status: "success", value: SNAPSHOT }), "throw");
    expect((await loadOps("https://example.convex.cloud", f)).data).toEqual(SNAPSHOT);
    expect(calls).toHaveLength(1);
  });

  it("falls back to the snapshot when the query errors, the network fails or the value is the wrong shape", async () => {
    for (const live of [json({ status: "error", errorMessage: "Server Error" }, 560), "throw" as const, json({ status: "success", value: { nope: 1 } })]) {
      const r = await loadOps("https://example.convex.cloud", fakeFetch(live, json(SNAPSHOT)).f);
      expect(r.source).toBe("snapshot");
      expect(r.reason).toMatch(/could not be reached/);
    }
  });

  it("reports a failure, with no data, when the snapshot cannot be read either", async () => {
    const r = await loadOps("https://example.convex.cloud", fakeFetch("throw", json({}, 404)).f);
    expect(r).toEqual({ data: null, source: "failed", reason: "the live source could not be reached" });
  });
});

describe("the rendered page", () => {
  const fixture = html({ data: FIXTURE, source: "snapshot", reason: "the live source is not connected yet" });
  const t = text(fixture);

  it("leads with the latest day against the budget and labels the fixture as illustrative", () => {
    expect(t).toContain("Illustrative.");
    expect(t).toMatch(/15 Dec: \$0\.01 estimated from traced jobs against the \$10 daily budget \(0\.1%\)/);
    expect(t).toContain("4 of the last 5 days went over it.");
    expect(t.indexOf("Modal compute")).toBeLessThan(t.indexOf("Model tokens"));
    expect(t.indexOf("Model tokens")).toBeLessThan(t.indexOf("Improvements"));
  });

  it("draws the chart with a text alternative and the same figures in a table", () => {
    expect(fixture).toMatch(/<svg[^>]*role="img"[^>]*aria-label="Modal spend per day against a \$10 budget\. 11 Dec: estimated \$86\.74, billed \$19\.16/);
    expect(t).toContain("The same figures as a table");
    expect(t).toMatch(/14 Dec \(over\) no traces \$75\.84/);
    expect(t).toContain("billed with no traced jobs");
  });

  it("shows the failed-job share, tokens by model, yield, and done items with their measured effect", () => {
    expect(t).toMatch(/Spent on failed jobs 25% \$102\.51 on 1,557 jobs/);
    expect(t).toContain("claude-sonnet-5-5");
    expect(t).toMatch(/Modal spend per verified result \$0\.0058/);
    expect(t).toContain("Measured No change: a median of 2 Modal runs per pool before and after");
  });

  it("follows the house style: no em or en dashes, no date stamps, no fatalistic words", () => {
    expect(t).not.toMatch(/[—–]/);
    expect(t).not.toMatch(/\bas of\b/i);
    expect(t).not.toMatch(/\bspikes?\b/i);
    expect(t).not.toMatch(/\b(relentless|dismal|bleak|grim|devastating|hopeless|doomed)\b/i);
  });

  it("labels a real snapshot with the time it was written", () => {
    const s = text(html({ data: { ...FIXTURE, fixture: undefined }, source: "snapshot", reason: "the live source could not be reached" }));
    expect(s).toContain("Snapshot. This is the snapshot written 16 Dec 2026");
    expect(s).toContain("shown because the live source could not be reached");
    expect(s).not.toContain("Illustrative");
  });

  it("says plainly that nothing could be loaded rather than showing a stale or empty figure", () => {
    const s = text(html({ data: null, source: "failed", reason: "the live source could not be reached" }));
    expect(s).toContain("The figures could not be loaded");
    expect(s).not.toMatch(/\$\d/);
  });

  it("shows a reading line, and no figures, before the first answer arrives", () => {
    expect(text(html({ data: null, source: "loading" }))).toContain("Reading the latest figures");
  });
});

describe("ordering", () => {
  const item = (id: string, status: FeedbackItem["status"], createdAt: string): FeedbackItem =>
    ({ id, status, createdAt, area: "ingestion", severity: "high", title: id, expectedSaving: null, evidenceRef: null, resolvedBy: null, measuredEffect: null });

  it("puts open feedback first and the newest first within a status", () => {
    const sorted = sortFeedback([
      item("done-old", "done", "2026-12-01T00:00:00Z"), item("open-old", "open", "2026-12-02T00:00:00Z"),
      item("done-new", "done", "2026-12-10T00:00:00Z"), item("open-new", "open", "2026-12-09T00:00:00Z"), item("wip", "in_progress", "2026-12-12T00:00:00Z"),
    ]);
    expect(sorted.map((x) => x.id)).toEqual(["open-new", "open-old", "wip", "done-new", "done-old"]);
  });

  it("totals tokens per model, heaviest first", () => {
    const m = tokensByModel(FIXTURE);
    expect(m[0].provider).toBe("codex");
    const sum = (k: "uncached" | "cacheRead" | "output") => FIXTURE.tokens.days.reduce((a, d) => a + d[k], 0);
    expect(m.reduce((a, x) => a + x.cacheRead, 0)).toBe(sum("cacheRead"));
  });
});

describe("the page", () => {
  it("passes no data to the client component, so the figures are not shipped twice in the hydration payload", () => {
    const src = readFileSync("src/app/admin/ops/page.tsx", "utf8");
    expect(src).toMatch(/<OpsDashboard \/>/);
    expect(src).not.toMatch(/readFileSync|ops-dashboard\.json/);
  });

  it("is linked from /admin/", () => {
    expect(readFileSync("src/app/admin/page.tsx", "utf8")).toContain('href="/admin/ops/"');
  });
});
