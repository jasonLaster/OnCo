import { describe, expect, it } from "vitest";
import { check, efficiencyReport, poolMetrics, summarize, waveIndex } from "./eval-efficiency";
import { readLedger, type LedgerEvent } from "./ingestion-ledger";

type Spec = { pool: string; wave: string; setting?: string; input?: number; cached?: number; output?: number; results?: number;
  firstBatchPassed?: boolean; modalRuns?: number; commands?: number; failed?: number; readFile?: number; kind?: string };

/** One assigned and recorded pool, shaped the way ingestion-ledger.ts records it, with a trajectory that matches its usage. */
function pool(s: Spec): LedgerEvent[] {
  const input = s.input ?? 2_000_000, cached = s.cached ?? 1_900_000, output = s.output ?? 30_000;
  const setting = s.setting ?? "gemini-4-neon/high";
  const at = `2026-12-${String(10 + waveIndex(s.wave) % 20).padStart(2, "0")}T00:00:00.000Z`;
  return [
    { event: "assign", at, wave: s.wave, pool: s.pool, pmids: ["1" + s.pool] },
    { event: "run", at, pool: s.pool, branch: `b${s.pool}`, commit: `c${s.pool}`, base: "base", pmids: ["1" + s.pool],
      resultsAdded: s.results ?? 100, resultsChanged: 0, filesChanged: 2, kind: s.kind,
      verification: { byPmid: { ["1" + s.pool]: s.results ?? 100 }, checked: s.results ?? 100 },
      firstBatchPassed: s.firstBatchPassed ?? true, modalRuns: s.modalRuns ?? 1, modalSeconds: 120,
      usage: { input, cached, output, peakContext: 150_000, toolCalls: 40, commands: s.commands ?? 40, failedCommands: s.failed ?? 0,
        minutes: 15, sessions: 1, models: [setting.split("/")[0]] },
      trajectory: { settings: [setting], total: { requests: 20, uncached: input - cached, read: cached, output, reasoning: null },
        afterGate: { requests: 4, uncached: 10_000, read: 500_000, output: 4_000, reasoning: null }, complete: true },
      sinks: { "read file": s.readFile ?? 30, "digest (paper text)": 35, "pool kit": 15 } } as LedgerEvent,
  ];
}
const steady = (wave: string, from: number, extra: Partial<Spec> = {}) =>
  [0, 1, 2, 3].flatMap(i => pool({ pool: String(from + i), wave, ...extra }));
const history = [...steady("2026-12-w53", 100), ...steady("2026-12-w54", 110), ...steady("2026-12-w55", 120)];

describe("efficiency metrics", () => {
  it("derives per-pool cost per verified result from the ledger report", () => {
    const [m] = poolMetrics(pool({ pool: "1", wave: "2026-12-w56", input: 3_000_000, cached: 2_800_000, output: 60_000, results: 120 }));
    expect(m.setting).toBe("gemini-4-neon/high");
    expect(m.tokensPerVerifiedResult).toBe(25_000);
    expect(m.uncachedPerVerifiedResult).toBe(Math.round(200_000 / 120));
    expect(m.outputPerVerifiedResult).toBe(500);
    expect(m.sinks?.["read file"]).toBe(30);
  });

  it("credits a run whose trajectory does not match its usage to no setting", () => {
    const events = pool({ pool: "1", wave: "2026-12-w56" });
    const run = events[1] as Extract<LedgerEvent, { event: "run" }>;
    run.trajectory = { ...run.trajectory!, total: { ...run.trajectory!.total, output: 1 } };
    expect(poolMetrics(events)[0].setting).toBe("unknown");
  });

  it("keeps non-pool work out", () => {
    expect(poolMetrics([...pool({ pool: "1", wave: "2026-12-w56" }), ...pool({ pool: "2", wave: "2026-12-w56", kind: "research" })]).map(m => m.pool)).toEqual(["1"]);
  });

  it("summarises pass rate, failed-command rate and sink shares", () => {
    const rows = poolMetrics([...pool({ pool: "1", wave: "w", firstBatchPassed: false, commands: 50, failed: 5, readFile: 60 }),
      ...pool({ pool: "2", wave: "w", commands: 50, failed: 0, readFile: 20 })]);
    const s = summarize(rows);
    expect(s.firstBatchPassRate).toBe(0.5);
    expect(s.failedCommandRate).toBe(0.05);
    expect(s.sinkShares["read file"]).toBe(40);
  });

  it("orders waves by number, not by string", () => {
    expect(["2026-12-w9", "2026-12-w56", "2026-12-w10"].sort((a, b) => waveIndex(a) - waveIndex(b))).toEqual(["2026-12-w9", "2026-12-w10", "2026-12-w56"]);
  });
});

describe("efficiency regression check", () => {
  it("passes a wave in line with its rolling baseline", () => {
    const c = check(poolMetrics([...history, ...steady("2026-12-w56", 130)]));
    expect(c.wave).toBe("2026-12-w56");
    expect(c.baselines["gemini-4-neon/high"]).toEqual(["2026-12-w53", "2026-12-w54", "2026-12-w55"]);
    expect(c.regressions).toEqual([]);
    expect(c.findings.length).toBeGreaterThan(0);
  });

  it("fails a wave whose tokens per verified result jumped", () => {
    const c = check(poolMetrics([...history, ...steady("2026-12-w56", 130, { input: 4_000_000, cached: 3_500_000, output: 90_000 })]));
    expect(c.regressions.map(f => f.metric).sort()).toEqual(["outputPerVerifiedResult", "tokensPerVerifiedResult", "uncachedPerVerifiedResult"]);
  });

  it("fails a wave whose first batches stopped passing, whose commands fail or that reads raw files again", () => {
    const c = check(poolMetrics([...history, ...steady("2026-12-w56", 130, { firstBatchPassed: false, failed: 10, readFile: 70, modalRuns: 4 })]));
    expect(c.regressions.map(f => f.metric).sort()).toEqual(["failedCommandRate", "firstBatchPassRate", "modalRunsPerPool", "readFileShare"]);
  });

  it("does not compare a setting with no baseline, and compares each setting only with itself", () => {
    const c = check(poolMetrics([...history, ...steady("2026-12-w56", 130, { setting: "gemini-4-neon/medium", input: 9_000_000, cached: 8_000_000 })]));
    expect(c.baselines["gemini-4-neon/medium"]).toEqual([]);
    expect(c.findings.filter(f => f.source === "rolling")).toEqual([]);
    expect(c.regressions).toEqual([]);
  });

  it("applies configured absolute thresholds, per setting or for every setting", () => {
    const rows = poolMetrics([...history, ...steady("2026-12-w56", 130)]);
    const c = check(rows, { thresholds: { "*": { maxTokensPerVerifiedResult: 10_000 }, "gemini-4-neon/high": { minFirstBatchPassRate: 1 } } });
    expect(c.regressions.map(f => `${f.source}:${f.metric}`)).toEqual(["threshold:tokensPerVerifiedResult"]);
  });

  it("checks a named earlier wave against the waves before it", () => {
    const c = check(poolMetrics([...history, ...steady("2026-12-w56", 130, { input: 9_000_000, cached: 8_000_000 })]), { wave: "2026-12-w55", window: 2 });
    expect(c.baselines["gemini-4-neon/high"]).toEqual(["2026-12-w53", "2026-12-w54"]);
    expect(c.regressions).toEqual([]);
  });
});

describe("efficiency report on the real ledger", () => {
  it("accounts for every pool run and groups them by wave and setting", () => {
    const out = efficiencyReport(readLedger());
    expect(out.pools).toBeGreaterThan(100);
    expect(Object.values(out.bySetting).reduce((n, s) => n + s.pools, 0)).toBe(out.pools);
    expect(Object.values(out.byWave).reduce((n, s) => n + s.pools, 0)).toBe(out.pools);
    expect(out.check.wave).not.toBeNull();
  });
});
