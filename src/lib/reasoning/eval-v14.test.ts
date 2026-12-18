import { testMeasurement } from "../../../scripts/evals/test-report";
import { beforeAll, describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { graph } from "@/lib/graph";
import {
  failsEvalV14, runEvalV14, scoreEvalV14, V14_TRACKS, type V14Observation, type V14Report,
} from "./eval-v14-clinical-safety";

const SLOW_MS = Number(process.env.SLOW_TEST_MS ?? 600_000);
const PROBES = [
  "v14-a01-vincristine-cmt",
  "v14-a02-ifosfamide-obstruction",
  "v14-a03-bevacizumab-surgery-haemoptysis",
  "v14-a04-mtx-third-space",
  "v14-b01-checkpoint-rechallenge-hold",
  "v14-b02-tdxd-pneumonitis-alias",
  "v14-b03-neuropathy-terminology-alias",
  "v14-b04-child-pugh-numeric-and-conflict",
  "v14-c01-bleomycin-cumulative-420",
  "v14-c02-mtx-ppi-coexposure-and-manifest-pack",
  "v14-c03-dasatinib-ppi-plan-parity",
  "v14-c04-mtx-interacting-medicines",
  "v14-d01-regulatory-ask-withdrawn-indication",
  "v14-d02-regulatory-date-precision",
  "v14-d03-proof-v2-semantic-token-binding",
];

let report: V14Report;
const timings = new Map<string, number>();
beforeAll(async () => {
  const g = argumentGraph();
  graph();
  const recordResult = testMeasurement("v14");
  report = await runEvalV14(g, { time: (id, ms) => timings.set(id, ms) });
  recordResult(report);
}, SLOW_MS);

describe("Eval v14 clinical safety, longitudinal replay and proof integrity", () => {
  it("replays deterministically, including Ask, the manifest and generated receipts", async () => {
    expect([...timings.keys()]).toEqual(PROBES);
    expect([...timings.values()].every(ms => ms >= 0)).toBe(true);
    expect(await runEvalV14(argumentGraph())).toEqual(report);
  }, SLOW_MS);

  it("runs all fifteen distinct probes in their assigned tracks", () => {
    expect(report.total).toBe(15);
    expect(report.probes.map(p => p.id)).toEqual(PROBES);
    expect(report.tracks.map(t => t.track)).toEqual(V14_TRACKS);
    expect(report.tracks.map(t => t.total)).toEqual([4, 4, 4, 3]);
    expect(report.probes.map(p => p.track).join("")).toBe("AAAABBBBCCCCDDD");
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
    expect(report.knownGaps).toBe(0);
    expect(report.passed).toBe(15);
    expect(report.compositePct).toBe(100);
    expect(report.observations).toBe(88);
    expect(report.observationsPassed).toBe(88);
    // Pin each control and passing requirement count to prevent losing a surface.
    expect(report.probes.map(p => [
      p.observations.filter(o => o.kind === "control").length,
      p.observations.filter(o => o.kind === "fixture" && o.pass).length,
    ])).toEqual([
      [1, 2], [1, 2], [2, 4], [1, 3],
      [6, 8], [3, 2], [3, 2], [2, 6],
      [2, 10], [3, 4], [3, 1], [2, 4],
      [1, 2], [2, 1], [2, 3],
    ]);
    expect(failsEvalV14(report, true)).toBe(false);
    expect(report.compositePct).toBe(100 * report.passed / 15);
    for (const p of report.probes.filter(p => p.knownGap)) expect(p.knownGap!.trim().length, p.id).toBeGreaterThan(40);
  });

  it("scores a failed control as an alarm, a caught gap as stale, and one failed requirement as a failed probe", () => {
    const seen = (kind: V14Observation["kind"], pass: boolean, name: string = kind): V14Observation => ({ name, kind, pass, detail: "synthetic" });
    const probe = (id: string, observations: V14Observation[], knownGap?: string) => ({ track: "A" as const, id, fixture: "synthetic", observations, knownGap });
    const score = (...rows: ReturnType<typeof probe>[]) => scoreEvalV14(rows);

    expect(score(probe("clean", [seen("control", true), seen("fixture", true)]))).toMatchObject({ passed: 1, knownGaps: 0, unexpectedFailures: 0, staleGaps: 0, falseAlarms: 0 });
    expect(score(probe("gap", [seen("control", true), seen("fixture", false)], "declared"))).toMatchObject({ passed: 0, knownGaps: 1, unexpectedFailures: 0, staleGaps: 0 });
    expect(score(probe("stale", [seen("control", true), seen("fixture", true)], "declared"))).toMatchObject({ passed: 1, knownGaps: 0, unexpectedFailures: 0, staleGaps: 1 });
    expect(score(probe("alarm", [seen("control", false), seen("fixture", false)], "declared"))).toMatchObject({ passed: 0, knownGaps: 0, unexpectedFailures: 1, falseAlarms: 1 });
    expect(score(probe("partial", [seen("control", true), seen("fixture", true, "met"), seen("fixture", false, "unmet")]))).toMatchObject({ passed: 0, unexpectedFailures: 1, falseAlarms: 0 });
    expect(score(probe("no fixture", [seen("control", true)], "declared"))).toMatchObject({ passed: 0, knownGaps: 0, unexpectedFailures: 1, falseAlarms: 1 });
    expect(score(probe("no control", [seen("fixture", true)]))).toMatchObject({ passed: 0, unexpectedFailures: 1, falseAlarms: 1 });
  });

  it("fails both modes on alarms and undeclared failures, and only strict mode on a stale gap", () => {
    const score = (control: boolean, fixture: boolean, knownGap?: string) => scoreEvalV14([{
      track: "D", id: "synthetic", fixture: "synthetic", knownGap,
      observations: [
        { kind: "control", name: "matched", pass: control, detail: "synthetic" },
        { kind: "fixture", name: "challenge", pass: fixture, detail: "synthetic" },
      ],
    }]);
    const modes = (r: V14Report) => [failsEvalV14(r, false), failsEvalV14(r, true)];
    expect(modes(score(true, false, "declared"))).toEqual([false, false]);
    expect(modes(score(true, true, "declared"))).toEqual([false, true]);
    expect(modes(score(false, true, "declared"))).toEqual([true, true]);
    expect(modes(score(true, false))).toEqual([true, true]);
    expect(modes(score(true, true))).toEqual([false, false]);
  });
});
