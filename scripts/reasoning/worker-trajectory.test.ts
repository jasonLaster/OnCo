import { createHash } from "node:crypto";
import { expect, it } from "vitest";
import { trajectory } from "./worker-trajectory";
import { compareWorkers } from "./compare-workers";
import { report, type Run } from "./ingestion-ledger";

const time = (n: number) => new Date(n * 1000).toISOString();
const context = JSON.stringify({ type: "turn_context", payload: { model: "m", effort: "high" } });
const tokens = (n: number) => JSON.stringify({ type: "event_msg", timestamp: time(n), payload: {
  type: "token_count", info: { total_token_usage: { input_tokens: 100 * n, cached_input_tokens: 80 * n,
    output_tokens: 10 * n, reasoning_output_tokens: 2 * n } } } });

it("splits cumulative usage at validation and rejects counter resets", () => {
  const t = trajectory([[context, tokens(1), tokens(1), tokens(3)]], 2000);
  expect(t.total).toEqual({ requests: 2, uncached: 60, read: 240, output: 30, reasoning: 6 });
  expect(t.afterGate).toEqual({ requests: 1, uncached: 40, read: 160, output: 20, reasoning: 4 });
  expect(trajectory([[context, tokens(3), tokens(1)]]).complete).toBe(false);
  expect(trajectory([[tokens(3)]]).afterGate).toBeNull();
});

it("counts Claude blocks once, preserves mixed effort and keeps unknown reasoning distinct from zero", () => {
  const line = (n: number) => JSON.stringify({ type: "assistant", timestamp: time(n), effort: "high",
    perTurnEffort: n === 1 ? "medium" : "high", message: { model: "m", id: "id" + n, content: ["PRIVATE"],
      usage: { input_tokens: 2, cache_creation_input_tokens: 4, cache_read_input_tokens: 12, output_tokens: 7 } } });
  const t = trajectory([[line(1), line(1), line(2)]], 1500);
  expect(t.settings).toEqual(["m/high","m/medium"]);
  expect(t.total).toEqual({ requests: 2, uncached: 12, read: 24, output: 14, reasoning: null });
  expect(JSON.stringify(t)).not.toContain("PRIVATE");
});

it("only attributes the recorded revision and matching usage, and flags a requested setting mismatch", () => {
  const t = trajectory([[context, tokens(1)]]);
  const run: Run = { event: "run", pool: "p", at: "", base: "a", commit: "b", branch: "x", filesChanged: 1,
    modalRuns: 1, modalSeconds: 2, pmids: ["1"], resultsAdded: 1, resultsChanged: 0,
    usage: { input: 100, cached: 80, output: 10, peakContext: 100, sessions: 1, minutes: 1, commands: 1, failedCommands: 0, toolCalls: 1 } };
  const row = (commit: string) => report([{ event: "assign", pool: "p", wave: "1", at: "", pmids: ["1"],
    requested: { model: "m", effort: "medium" } }, run, { event: "trajectory", pool: "p", commit, trajectory: t }]).rows[0];
  expect(row("b")).toMatchObject({ matchedRequest: false, setting: "m/high" });
  expect(row("a").setting).toBe("unknown");
  t.total.read++;
  expect(row("b").setting).toBe("unknown");
});

it("requires identical packets, a complete pair and independent review, and exposes lost interactions", () => {
  const briefHash = "a".repeat(64), packetHash = "b".repeat(64), family = "study";
  const bytes = Buffer.from(JSON.stringify({ job: "extract", briefHash, control: "m/medium", candidate: "m/low",
    families: [{ family, packetHash }] }));
  const a = { family, briefHash, packetHash, referenceHash: "c".repeat(64), setting: "m/medium",
    eligible: 100, submitted: 100, matched: 100, tests: 1, matchedTests: 1, reviewed: 100, unresolved: 0, criticalMisses: 0,
    safetyErrors: 0, read: 100, uncached: 12, output: 9, reviewMinutes: 2, seconds: 60 };
  const b = { ...a, setting: "m/low", matched: 99, matchedTests: 0, output: 8 };
  const run = (...scores: unknown[]) => compareWorkers(bytes, { planHash: createHash("sha256").update(bytes).digest("hex"), scores });
  expect(run(a,b)).toMatchObject({ enoughFamilies: false, regressions: ["study"], candidate: { meetsFloors: true, testRecall: 0 } });
  for (const change of [{ unresolved: 1 }, { packetHash: briefHash }, { eligible: 101 }, { matchedTests: 2 }, { reviewed: 0 }])
    expect(() => run(a,{ ...b, ...change })).toThrow();
  expect(() => run(a,a)).toThrow();
  expect(() => run(a)).toThrow();
  expect(run(a,{ ...b, reviewMinutes: 3 })).toMatchObject({ reviewIncreased: true, passes: false });
  expect(run(a,{ ...b, submitted: 0, matched: 0, reviewed: 0, output: 0 })).toMatchObject({
    zeroOutput: ["study"], passes: false, candidate: { recall: 0, precision: null } });
  expect(run(a,{ ...b, safetyErrors: 1 }).candidate.meetsFloors).toBe(false);
});

it("uses the midpoint for even sample medians and excludes nonpool investigations", () => {
  const runs = [1, 10, 100].map((n, i): Run => ({ event: "run", pool: String(i), at: "", base: "a", commit: "b",
    kind: i === 2 ? "research" : "pool", branch: "x", filesChanged: 1, modalRuns: n, modalSeconds: 2,
    pmids: ["1"], resultsAdded: 1, resultsChanged: 0 }));
  expect(report(runs).medians.modalRuns).toBe(5.5);
});
