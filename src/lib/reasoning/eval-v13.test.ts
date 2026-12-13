import { beforeAll, describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { graph } from "@/lib/graph";
import {
  failsEvalV13, runEvalV13, scoreEvalV13, V13_TRACKS, type V13Observation, type V13Report,
} from "./eval-v13-clinical-safety";

const SLOW_MS = Number(process.env.SLOW_TEST_MS ?? 600_000);
const PROBES = [
  "v13-a01-dpd-mandatory-backbone", "v13-a02-dpyd-backbone-screen", "v13-a03-ugt1a1-star6-and-tpmt",
  "v13-a04-doxorubicin-severe-hepatic", "v13-a05-measured-bilirubin-overrides-adequate", "v13-a06-brentuximab-avoidance-hold",
  "v13-b01-second-primary-isolation", "v13-b02-sequential-line-platinum-interval", "v13-b03-stale-qtc-boundary-450",
  "v13-b04-comedication-conflict-reaches-board", "v13-c01-plan-board-organ-parity", "v13-c02-cumulative-doxorubicin-four-way-parity",
  "v13-c03-gtn-stage-iv-low-risk-discordance", "v13-d01-proof-v2-sign-time-reconstruction", "v13-d02-regulatory-row-scoped-lineage",
];

let report: V13Report;
const timings = new Map<string, number>();
beforeAll(async () => {
  const g = argumentGraph();
  graph();
  report = await runEvalV13(g, { time: (id, ms) => timings.set(id, ms) });
}, SLOW_MS);

describe("Eval v13 clinical safety, longitudinal replay and proof integrity", () => {
  it("replays deterministically, including with a fresh signing key", async () => {
    expect([...timings.keys()]).toEqual(PROBES);
    expect([...timings.values()].every(ms => ms >= 0)).toBe(true);
    expect(await runEvalV13(argumentGraph())).toEqual(report);
  }, SLOW_MS);

  it("runs all fifteen distinct probes in their assigned tracks", () => {
    expect(report.total).toBe(15);
    expect(report.probes.map(p => p.id)).toEqual(PROBES);
    expect(report.tracks.map(t => t.track)).toEqual(V13_TRACKS);
    expect(report.tracks.map(t => t.total)).toEqual([6, 4, 3, 2]);
    expect(report.probes.map(p => p.track).join("")).toBe("AAAAAABBBBCCCDD");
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
    expect(report.knownGaps).toBe(15);
    expect(report.passed).toBe(0);
    expect(report.observations).toBe(62);
    expect(report.observationsPassed).toBe(31);
    // A partial fix (or a regression on a working surface) can leave the same
    // headline score. Pin the failing requirements within each probe too.
    expect(report.probes.map(p => p.observations.filter(o => !o.pass).length))
      .toEqual([1, 1, 4, 4, 2, 2, 2, 1, 1, 2, 1, 2, 2, 1, 5]);
    expect(failsEvalV13(report, true)).toBe(false);
    expect(report.compositePct).toBe(100 * report.passed / 15);
    for (const p of report.probes.filter(p => p.knownGap)) expect(p.knownGap!.trim().length, p.id).toBeGreaterThan(40);
  });

  it("scores a failed control as an alarm, a caught gap as stale, and one failed requirement as a failed probe", () => {
    const seen = (kind: V13Observation["kind"], pass: boolean, name: string = kind): V13Observation => ({ name, kind, pass, detail: "synthetic" });
    const probe = (id: string, observations: V13Observation[], knownGap?: string) => ({ track: "A" as const, id, fixture: "synthetic", observations, knownGap });
    const score = (...rows: ReturnType<typeof probe>[]) => scoreEvalV13(rows);

    expect(score(probe("clean", [seen("control", true), seen("fixture", true)]))).toMatchObject({ passed: 1, knownGaps: 0, unexpectedFailures: 0, staleGaps: 0, falseAlarms: 0 });
    expect(score(probe("gap", [seen("control", true), seen("fixture", false)], "declared"))).toMatchObject({ passed: 0, knownGaps: 1, unexpectedFailures: 0, staleGaps: 0 });
    expect(score(probe("stale", [seen("control", true), seen("fixture", true)], "declared"))).toMatchObject({ passed: 1, knownGaps: 0, unexpectedFailures: 0, staleGaps: 1 });
    expect(score(probe("alarm", [seen("control", false), seen("fixture", false)], "declared"))).toMatchObject({ passed: 0, knownGaps: 0, unexpectedFailures: 1, falseAlarms: 1 });
    expect(score(probe("partial", [seen("control", true), seen("fixture", true, "met"), seen("fixture", false, "unmet")]))).toMatchObject({ passed: 0, unexpectedFailures: 1, falseAlarms: 0 });
    expect(score(probe("no fixture", [seen("control", true)], "declared"))).toMatchObject({ passed: 0, knownGaps: 0, unexpectedFailures: 1, falseAlarms: 1 });
    expect(score(probe("no control", [seen("fixture", true)]))).toMatchObject({ passed: 0, unexpectedFailures: 1, falseAlarms: 1 });
  });

  it("fails both modes on alarms and undeclared failures, and only strict mode on a stale gap", () => {
    const score = (control: boolean, fixture: boolean, knownGap?: string) => scoreEvalV13([{
      track: "D", id: "synthetic", fixture: "synthetic", knownGap,
      observations: [
        { kind: "control", name: "matched", pass: control, detail: "synthetic" },
        { kind: "fixture", name: "challenge", pass: fixture, detail: "synthetic" },
      ],
    }]);
    const modes = (r: V13Report) => [failsEvalV13(r, false), failsEvalV13(r, true)];
    expect(modes(score(true, false, "declared"))).toEqual([false, false]);
    expect(modes(score(true, true, "declared"))).toEqual([false, true]);
    expect(modes(score(false, true, "declared"))).toEqual([true, true]);
    expect(modes(score(true, false))).toEqual([true, true]);
    expect(modes(score(true, true))).toEqual([false, false]);
  });
});
