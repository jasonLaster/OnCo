import { testMeasurement } from "../../../scripts/evals/test-report";
import { beforeAll, describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { runEvalV11, scoreEvalV11, V11_TRACKS, type V11Report } from "./eval-v11-source-fidelity";

let report: V11Report;
let elapsed: number;

beforeAll(() => {
  const g = argumentGraph();
  const recordResult = testMeasurement("v11");
  const start = performance.now();
  report = runEvalV11(g);
  elapsed = performance.now() - start;
  recordResult(report);
}, 60_000);

describe("Eval v11 source fidelity", () => {
  it("replays identically on the same live corpus and runs in under 15 seconds after graph load", () => {
    expect(elapsed).toBeLessThan(15_000);
    expect(JSON.stringify(runEvalV11())).toBe(JSON.stringify(report));
  }, 15_000);

  it("runs all twelve distinct, paired probes in their assigned tracks", () => {
    expect(report.tracks.map(t => t.track)).toEqual(V11_TRACKS);
    expect(report.tracks.map(t => t.total)).toEqual([3, 3, 3, 3]);
    expect(report.probes.map(p => p.id)).toEqual([
      "swapped-figure", "wrong-cohort-overlap", "altered-time-origin",
      "stale-superseded-head", "prose-number-drift", "dropped-defeater",
      "regulatory-clause-tamper", "cross-jurisdiction-leak", "ungrounded-envelope-bound",
      "proof-tamper-leaf", "silent-safety-drop", "untested-to-negative",
    ].map(id => "v11-mut-" + id));
    for (const [i, p] of report.probes.entries()) {
      expect(p.track).toBe(V11_TRACKS[Math.floor(i / 3)]);
      for (const value of [p.fixture, p.control.detail, p.mutation.detail]) expect(value.trim(), p.id).not.toBe("");
      expect(p.pass, p.id).toBe(p.control.pass && p.mutation.pass);
    }
  });

  it("requires every unchanged control to pass, including declared gaps", () => {
    expect(report.probes.filter(p => !p.control.pass)).toEqual([]);
    expect(report.controlsPassed).toBe(12);
    expect(report.falseAlarms).toBe(0);
    expect(report.falseAlarmPct).toBe(0);
  });

  it("counts misses in the denominator and rejects unexpected failures and stale gaps", () => {
    expect(report.probes.filter(p => p.mutation.pass === !!p.knownGap)).toEqual([]);
    expect(report.unexpectedFailures).toBe(0);
    expect(report.staleGaps).toBe(0);
    expect(report.probes.filter(p => p.knownGap)).toEqual([]);
    expect(report.knownGaps).toBe(0);
    expect(report.passed).toBe(12);
    expect(report.mutationsCaught).toBe(report.probes.filter(p => p.mutation.pass).length);
    expect(report.mutationCatchPct).toBe(100 * report.mutationsCaught / 12);
    for (const t of report.tracks) {
      expect(t.passed).toBe(report.probes.filter(p => p.track === t.track && p.pass).length);
      expect(t.passPct).toBe(100 * t.passed / 3);
    }
  });

  it("never excuses a control alarm and flags a newly caught declared gap", () => {
    const probes = structuredClone(report.probes);
    const row = probes.find(p => p.pass)!;
    row.knownGap = "Scoring test";
    expect(scoreEvalV11(probes).staleGaps).toBe(1);
    row.control.pass = false;
    expect(scoreEvalV11(probes)).toMatchObject({
      unexpectedFailures: 1, falseAlarms: 1, staleGaps: 0, mutationsCaught: report.mutationsCaught - 1,
    });
  });
});
