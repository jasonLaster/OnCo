import { beforeAll, describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { graph } from "@/lib/graph";
import {
  loadEvalV12Audits, runEvalV12, scoreEvalV12, V12_TRACKS, type V12Audits, type V12Observation, type V12Report,
} from "./eval-v12-end-state";

const SLOW_MS = Number(process.env.SLOW_TEST_MS ?? 600_000);
const PROBES = [
  "v12-cell-arm-swap", "v12-count-role", "v12-window-grade-set", "v12-supplement-status",
  "v12-replay-knowledge", "v12-missing-not-reassurance", "v12-freshness-by-kind", "v12-field-comed-specimen",
  "v12-parity-full-sweep", "v12-plan-board-parity", "v12-label-gate-table",
  "v12-forged-pair", "v12-manifest-slot-binding", "v12-impact-closure", "v12-depth-harm-specialty",
];

let report: V12Report;
let audits: V12Audits;
let elapsed: number;

// The load: both graphs, then the two corpus-wide audits that probe 15 ratchets. The clock starts after it.
beforeAll(async () => {
  const g = argumentGraph();
  graph();
  audits = loadEvalV12Audits();
  const start = performance.now();
  report = await runEvalV12(g, { audits });
  elapsed = performance.now() - start;
}, SLOW_MS);

describe("Eval v12 end-state architecture and full-text rigor", () => {
  it("replays identically on the same live corpus and runs in under 20 seconds after the load", async () => {
    expect(elapsed).toBeLessThan(20_000);
    expect(JSON.stringify(await runEvalV12(argumentGraph(), { audits }))).toBe(JSON.stringify(report));
  }, SLOW_MS);

  it("runs all fifteen distinct probes in their assigned tracks", () => {
    expect(report.total).toBe(15);
    expect(report.probes.map(p => p.id)).toEqual(PROBES);
    expect(report.tracks.map(t => t.track)).toEqual(V12_TRACKS);
    expect(report.tracks.map(t => t.total)).toEqual([4, 4, 3, 4]);
    expect(report.probes.map(p => p.track).join("")).toBe("AAAABBBBCCCDDDD");
    for (const t of report.tracks) {
      expect(t.passed).toBe(report.probes.filter(p => p.track === t.track && p.pass).length);
      expect(t.passPct).toBe(100 * t.passed / t.total);
    }
  });

  it("pairs every probe's requirements with at least one clean control", () => {
    for (const p of report.probes) {
      expect(p.observations.filter(o => o.kind === "control").length, p.id).toBeGreaterThan(0);
      expect(p.observations.filter(o => o.kind === "fixture").length, p.id).toBeGreaterThan(0);
      expect(new Set(p.observations.map(o => o.name)).size, p.id).toBe(p.observations.length);
      for (const text of [p.fixture, ...p.observations.flatMap(o => [o.name, o.detail])]) expect(text.trim(), p.id).not.toBe("");
    }
  });

  it("requires every control to pass, including on declared gaps", () => {
    expect(report.probes.flatMap(p => p.observations.filter(o => o.kind === "control" && !o.pass).map(o => p.id + ": " + o.name + " — " + o.detail))).toEqual([]);
    expect(report.probes.filter(p => !p.controlsPass).map(p => p.id)).toEqual([]);
    expect(report.controlsPassed).toBe(15);
    expect(report.falseAlarms).toBe(0);
  });

  it("gives no partial credit, and admits neither an unexpected failure nor a stale gap", () => {
    for (const p of report.probes) expect(p.pass, p.id).toBe(p.controlsPass && p.observations.every(o => o.pass));
    // A probe fails exactly when it declares why. Closing a gap means deleting its declaration.
    expect(report.probes.filter(p => p.pass === !!p.knownGap).map(p => p.id)).toEqual([]);
    expect(report.unexpectedFailures).toBe(0);
    expect(report.staleGaps).toBe(0);
    expect(report.knownGaps).toBe(report.probes.filter(p => p.knownGap).length);
    expect(report.passed + report.knownGaps).toBe(15);
    expect(report.compositePct).toBe(100 * report.passed / 15);
    for (const p of report.probes.filter(p => p.knownGap)) expect(p.knownGap!.trim().length, p.id).toBeGreaterThan(40);
  });

  it("scores a failed control as an alarm, a caught gap as stale, and one failed requirement as a failed probe", () => {
    const seen = (kind: V12Observation["kind"], pass: boolean, name: string = kind): V12Observation => ({ name, kind, pass, detail: "synthetic" });
    const probe = (id: string, observations: V12Observation[], knownGap?: string) => ({ track: "A" as const, id, fixture: "synthetic", observations, knownGap });
    const score = (...rows: ReturnType<typeof probe>[]) => scoreEvalV12(rows);

    expect(score(probe("clean", [seen("control", true), seen("fixture", true)]))).toMatchObject({ passed: 1, knownGaps: 0, unexpectedFailures: 0, staleGaps: 0, falseAlarms: 0 });
    expect(score(probe("gap", [seen("control", true), seen("fixture", false)], "declared"))).toMatchObject({ passed: 0, knownGaps: 1, unexpectedFailures: 0, staleGaps: 0 });
    expect(score(probe("stale", [seen("control", true), seen("fixture", true)], "declared"))).toMatchObject({ passed: 1, knownGaps: 0, unexpectedFailures: 0, staleGaps: 1 });
    expect(score(probe("alarm", [seen("control", false), seen("fixture", false)], "declared"))).toMatchObject({ passed: 0, knownGaps: 0, unexpectedFailures: 1, falseAlarms: 1 });
    expect(score(probe("partial", [seen("control", true), seen("fixture", true, "met"), seen("fixture", false, "unmet")]))).toMatchObject({ passed: 0, unexpectedFailures: 1, falseAlarms: 0 });
    expect(score(probe("no fixture", [seen("control", true)], "declared"))).toMatchObject({ passed: 0, knownGaps: 0, unexpectedFailures: 1, falseAlarms: 1 });
    expect(score(probe("no control", [seen("fixture", true)]))).toMatchObject({ passed: 0, unexpectedFailures: 1, falseAlarms: 1 });
  });
});
