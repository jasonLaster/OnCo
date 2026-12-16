import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import type { Assign, LedgerEvent, Run } from "./ingestion-ledger";
import { formatReview, readTraces, waveReview } from "./wave-review";

const assign = (pool: string, wave: string): Assign => ({
  event: "assign", pool, wave, pmids: ["11", "12"], at: "2026-12-15T00:00:00Z",
});
function run(pool: string, settings = ["gemini-4-neon/high"], changes: Partial<Run> = {}): Run {
  return { event: "run", pool, at: "2026-12-15T00:01:00Z", branch: "pool-" + pool, commit: pool, base: "base",
    pmids: ["11", "12"], resultsAdded: 5, resultsChanged: 1, filesChanged: 3,
    verification: { byPmid: { "11": 2, "12": 3 }, checked: 6 },
    firstBatchPassed: true, modalRuns: 1, modalSeconds: 40, sinks: { "read file": 40, search: 25 },
    usage: { input: 1000, cached: 600, output: 100, minutes: 3, commands: 1, sessions: 1, peakContext: 500, toolCalls: 1, failedCommands: 0 },
    trajectory: { settings, complete: true, afterGate: null,
      total: { requests: Number(pool), uncached: 400, read: 600, output: 100, reasoning: null } }, ...changes };
}

it("prices each revision once, includes retries, and uses verified results after drops as the denominator", () => {
  const events: LedgerEvent[] = [assign("1", "w1"), assign("2", "w1"),
    run("1", undefined, { verification: undefined }), run("1", undefined, { modalRuns: 2 }),
    run("2", undefined, { firstBatchPassed: undefined }),
    { event: "merge", pool: "1", commit: "m", at: "", dropped: ["12"] }];
  const traces = [{ branch: "pool-1", est_usd: 0.2, jobs: [{ job: "tests", exit: 1, est_usd: 0.2 }] },
    { branch: "pool-1", est_usd: 0.1, jobs: [{ job: "tests", exit: 0, est_usd: 0.1 }] },
    { branch: "pool-2", est_usd: 0.4, jobs: [{ job: "val", exit: 0, est_usd: 0.4 }] }];
  const review = waveReview(events, {}, traces);
  expect(review.bySetting).toEqual([expect.objectContaining({
    pools: 2, results: 12, verifiedResults: 7, assessed: 1, firstBatchPct: 100, medianRequests: 1.5,
    uncachedPerVerified: 114, cachedPerVerified: 171, outputPerVerified: 29, modalUsdPerVerified: 0.1, wallMinutes: 6,
  })]);
  expect(review.jobs[1]).toMatchObject({ job: "vitest", jobs: 2, failed: 1, estimatedUsd: 0.3 });
  expect(review.feedback).toContainEqual(expect.objectContaining({ kind: "repeat-batch", pool: "1" }));
  expect(review.feedback).not.toContainEqual(expect.objectContaining({ sink: "search" }));
  expect(formatReview(review)).toContain("vitest $0.3");
  expect(waveReview(events, {}, traces.slice(1))).toMatchObject({ pricedPools: 1, modalUsdPerVerified: null });
});

it("uses assignment order and the preceding wave even for a single selection, ignoring missing profiles", () => {
  const events = [assign("1", "2026-12-w9"), assign("2", "2026-12-w10"), assign("3", "2026-12-w10"),
    run("2", undefined, { firstBatchPassed: false, sinks: { "read file": 65 } }),
    run("3", undefined, { sinks: undefined }), run("1")];
  const review = waveReview(events, { last: 1 });
  expect(review).toEqual(waveReview(events, { wave: "10" }));
  expect(review.waves[0]).toMatchObject({ wave: "2026-12-w10", sinkPools: 1, firstBatchPct: 50 });
  expect(review.waves[0].sinks).toMatchObject([{ sink: "read file", pct: 65, deltaPp: 25 }, { sink: "search", pct: 0, deltaPp: -25 }]);
  expect(review.feedback).toContainEqual(expect.objectContaining({ kind: "pass-drop", deltaPp: -50 }));
  expect(() => waveReview(events, { last: 0 })).toThrow();
  expect(() => waveReview(events, { last: 1, wave: "10" })).toThrow();
  expect(() => waveReview(events, { wave: "missing" })).toThrow();
});

it("compares observed effort only within model, retains zero yields, and separates unreconciled traces", () => {
  const events: LedgerEvent[] = ["1", "2", "3", "4", "5"].map(pool => assign(pool, "w1"));
  events.push(run("1"), run("2", ["gemini-4-neon/medium"], { verification: { checked: 6, byPmid: { "11": 1 } } }),
    run("3", ["gpt-6.3-astra/high"]), run("4", ["gpt-6.3-astra/low"], { usage: undefined }),
    run("5", undefined, { verification: { checked: 6, byPmid: {} } }));
  const review = waveReview(events);
  expect(review.bySetting[0]).toMatchObject({ pools: 2, verifiedResults: 5, uncachedPerVerified: 160 });
  expect(review.bySetting.at(-1)).toMatchObject({ setting: "unknown", medianRequests: null });
  expect(review.feedback.filter(f => f.kind === "effort-delta")).toMatchObject([
    { from: "gemini-4-neon/high", to: "gemini-4-neon/medium", deltas: { verifiedPerPool: -1.5, uncachedPerVerified: 240 } },
  ]);
  expect(review.modalUsdPerVerified).toBeNull();
});

it("uses replayed settings, excludes rescues, and does not treat unchecked results as verified", () => {
  const events: LedgerEvent[] = [assign("1", "w1"), assign("2", "w1"), run("2"), run("2", undefined, { kind: "coordinator" }),
    run("1", undefined, { trajectory: undefined, verification: undefined }),
    { event: "trajectory", pool: "1", commit: "1", trajectory: run("1", ["claude-sonnet-5-5/medium"]).trajectory! }];
  expect(waveReview(events)).toMatchObject({ pools: 1, excludedPools: ["2"], verifiedResults: null,
    bySetting: [{ setting: "claude-sonnet-5-5/medium", outputPerVerified: null }] });
});

it("ignores local, refused and incomplete trace summaries and never prints commands or paths", () => {
  const root = mkdtempSync(join(tmpdir(), "onco-trace-"));
  try {
    const base = { where: "modal", est_usd: 0.1, branch: "pool-1", jobs: [{ job: "private", cmd: "private", est_usd: 0.1, exit: 0 }] };
    for (const [i, value] of [base, { ...base, where: "local" }, { ...base, refused: true }, null].entries()) {
      const dir = join(root, String(i));
      mkdirSync(dir);
      writeFileSync(join(dir, "summary.json"), value ? JSON.stringify(value) : "{");
    }
    const traces = readTraces(root);
    expect(traces).toHaveLength(1);
    const review = waveReview([assign("1", "w1"), run("1")], {}, traces);
    expect(JSON.stringify(review)).not.toContain("private");
    expect(review.estimatedUsd).toBe(0.1);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
