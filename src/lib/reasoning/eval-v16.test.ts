import { testMeasurement } from "../../../scripts/evals/test-report";
import { beforeAll, describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { graph } from "@/lib/graph";
import {
  failsEvalV16, runEvalV16, scoreEvalV16, V16_TRACKS, type V16Observation, type V16Report,
} from "./eval-v16-clinical-safety";

const SLOW_MS = Number(process.env.SLOW_TEST_MS ?? 600_000);
const PROBES = [
  "v16-a01-nilotinib-hypomagnesaemia",
  "v16-a02-enfortumab-hyperglycaemia",
  "v16-a03-cabozantinib-recent-melena",
  "v16-a04-lenvatinib-uncontrolled-hypertension",
  "v16-b01-enfortumab-sjs-rechallenge",
  "v16-b02-rituximab-active-pml",
  "v16-b03-thalidomide-rash-lenalidomide-block",
  "v16-b04-simultaneous-qtc-conflict",
  "v16-c01-abiraterone-prednisone-backbone",
  "v16-c02-gemfibrozil-tucatinib-cyp2c8",
  "v16-c03-fluvoxamine-vorasidenib-cyp1a2",
  "v16-c04-paxlovid-ibrutinib-cyp3a4",
  "v16-d01-sacituzumab-urothelial-withdrawal-ask",
  "v16-d02-anbl0032-upper-age-boundary",
  "v16-d03-espac5-four-arm-percentage-binding",
];

let report: V16Report;
const timings = new Map<string, number>();
beforeAll(async () => {
  const g = argumentGraph();
  graph();
  const recordResult = testMeasurement("v16");
  report = await runEvalV16(g, { time: (id, ms) => timings.set(id, ms) });
  recordResult(report);
}, SLOW_MS);

describe("Eval v16 clinical safety, longitudinal care, regimen expansion and proof grounding", () => {
  it("replays deterministically, including Ask, the manifest and generated receipts", async () => {
    expect([...timings.keys()]).toEqual(PROBES);
    expect([...timings.values()].every(ms => ms >= 0)).toBe(true);
    expect(await runEvalV16(argumentGraph())).toEqual(report);
  }, SLOW_MS);

  it("runs all fifteen distinct probes in their assigned tracks", () => {
    expect(report.total).toBe(15);
    expect(report.probes.map(p => p.id)).toEqual(PROBES);
    expect(report.tracks.map(t => t.track)).toEqual(V16_TRACKS);
    expect(report.tracks.map(t => t.total)).toEqual([4, 4, 4, 3]);
    expect(report.probes.map(p => p.track).join("")).toBe("AAAABBBBCCCCDDD");
    expect(report.probes.map(p => p.priority)).toEqual([...Array(8).fill("P0"), "P1", ...Array(3).fill("P0"), ...Array(3).fill("P1")]);
    for (const t of report.tracks) {
      expect(t.passed).toBe(report.probes.filter(p => p.track === t.track && p.pass).length);
      expect(t.passPct).toBe(100 * t.passed / t.total);
    }
  });

  it("pairs every probe's requirements with at least one clean control", () => {
    for (const p of report.probes) {
      expect(p.source, p.id).toMatch(/^https:\/\//);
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
    expect(report.controlObservations).toBe(38);
    expect(report.controlObservationsPassed).toBe(38);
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
    expect(failsEvalV16(report, true)).toBe(false);
  });

  it("pins controls, requirements and passing requirements separately for every probe", () => {
    expect(report.observations).toBe(97);
    expect(report.observationsPassed).toBe(97);
    expect(report.probes.map(p => [
      p.observations.filter(o => o.kind === "control").length,
      p.observations.filter(o => o.kind === "fixture").length,
      p.observations.filter(o => o.kind === "fixture" && o.pass).length,
    ])).toEqual([
      [1, 5, 5], [1, 5, 5], [1, 5, 5], [1, 5, 5],
      [2, 2, 2], [2, 2, 2], [2, 2, 2], [3, 12, 12],
      [2, 1, 1], [6, 5, 5], [6, 5, 5], [6, 5, 5],
      [2, 2, 2], [1, 1, 1], [2, 2, 2],
    ]);
    for (const p of report.probes.filter(p => p.track === "A" || (p.track === "C" && p.priority === "P0"))) {
      const names = p.observations.filter(o => o.kind === "fixture").map(o => o.name);
      for (const surface of ["on board", "on browser", "on compiled", "on manifest", "in plan"]) {
        expect(names.some(name => name.endsWith(surface)), p.id + " " + surface).toBe(true);
      }
    }
  });

  it("records both QTc ids and blocks ribociclib across all four conflict orders", () => {
    const p = report.probes.find(p => p.id === "v16-b04-simultaneous-qtc-conflict")!;
    const challenges = p.observations.filter(o => o.kind === "fixture");
    for (const pair of ["a=510, z=430", "z=510, a=430"]) for (const first of ["a", "z"]) {
      const rows = challenges.filter(o => o.name.startsWith(pair + ", " + first + " first"));
      expect(rows.map(o => o.pass)).toEqual([true, true, true]);
      expect(JSON.parse(rows[0].detail).conflicts).toEqual([
        { metric: "qtc", effectiveAt: "2026-05-25", eventIds: expect.arrayContaining(["a", "z"]) },
      ]);
    }
  });

  it("distinguishes active FDA approvals from the dated Trodelvy urothelial withdrawal", () => {
    const p = report.probes.find(p => p.id === "v16-d01-sacituzumab-urothelial-withdrawal-ask")!;
    const [cll, breast, uro] = p.observations.map(o => JSON.parse(o.detail).relevant.join(" "));
    expect(cll).toMatch(/ibrutinib is FDA approved.*CLL/i);
    expect(breast).toMatch(/products for TNBC approved.*FDA.*sacituzumab govitecan/i);
    expect(uro).toMatch(/withdraw|withdrew/i);
    expect(uro).toMatch(/2024-11-22|November 22,? 2024|22 November 2024/i);
  });

  it("enforces the ANBL0032 upper age boundary of 30 years without blocking the plan", () => {
    const p = report.probes.find(p => p.id === "v16-d02-anbl0032-upper-age-boundary")!;
    expect(p.fixture).toBe("nbl-immunotherapy");
    expect(JSON.parse(p.observations[0].detail)).toMatchObject({
      cohort: "nbl-anbl0032", ageYears: 30, outside: false, valid: true,
      finding: { criterion: "age", via: "atom", patient: 30, fit: "inside" },
    });
    expect(JSON.parse(p.observations[1].detail)).toMatchObject({
      cohort: "nbl-anbl0032", ageYears: 31, outside: true, valid: true,
      finding: { criterion: "age", via: "atom", patient: 31, fit: "outside", bound: "aged 30 or younger" },
    });
  });

  it("binds all four ESPAC5 arm survival percentages in ProofBundle v2", () => {
    const p = report.probes.find(p => p.id === "v16-d03-espac5-four-arm-percentage-binding")!;
    for (const [i, [value, group]] of ([["39%", 0], ["60%", 3], ["78%", 1], ["84%", 2]] as const).entries()) {
      const { field, offset, slots } = JSON.parse(p.observations[i].detail);
      expect(field).toMatch(/^quotes\.\d+\.text$/);
      expect(slots).toHaveLength(1);
      expect(slots[0]).toMatchObject({
        field, offset, value, resultId: "panc-espac5-os-1y", resultField: "groups." + group + ".percent", unit: "%", timePoint: "1 years",
      });
    }
  });

  it("reports a probe exception as an alarm even with a declared gap", async () => {
    const broken = new Proxy(argumentGraph(), { get() { throw new Error("unavailable graph"); } });
    const failed = await runEvalV16(broken);
    expect(failed.probes[0].controlsPass).toBe(false);
    expect(failed.probes[0].observations[0].detail).toContain("THROWS: unavailable graph");
    expect(failed.unexpectedFailures).toBeGreaterThan(0);
    expect(failsEvalV16(failed, false)).toBe(true);
    expect(failsEvalV16(failed, true)).toBe(true);
  }, SLOW_MS);

  it("scores a failed control as an alarm, a caught gap as stale, and one failed requirement as a failed probe", () => {
    const seen = (kind: V16Observation["kind"], pass: boolean, name: string = kind): V16Observation => ({ name, kind, pass, detail: "synthetic" });
    const probe = (id: string, observations: V16Observation[], knownGap?: string) => ({ track: "A" as const, id, fixture: "synthetic", observations, knownGap });
    const score = (...rows: ReturnType<typeof probe>[]) => scoreEvalV16(rows);

    expect(score(probe("clean", [seen("control", true), seen("fixture", true)]))).toMatchObject({ passed: 1, knownGaps: 0, unexpectedFailures: 0, staleGaps: 0, falseAlarms: 0 });
    expect(score(probe("gap", [seen("control", true), seen("fixture", false)], "declared"))).toMatchObject({ passed: 0, knownGaps: 1, unexpectedFailures: 0, staleGaps: 0 });
    expect(score(probe("stale", [seen("control", true), seen("fixture", true)], "declared"))).toMatchObject({ passed: 1, knownGaps: 0, unexpectedFailures: 0, staleGaps: 1 });
    expect(score(probe("alarm", [seen("control", false), seen("fixture", false)], "declared"))).toMatchObject({ passed: 0, knownGaps: 0, unexpectedFailures: 1, falseAlarms: 1 });
    expect(score(probe("partial", [seen("control", true), seen("fixture", true, "met"), seen("fixture", false, "unmet")]))).toMatchObject({ passed: 0, unexpectedFailures: 1, falseAlarms: 0 });
    expect(score(probe("no fixture", [seen("control", true)], "declared"))).toMatchObject({ passed: 0, knownGaps: 0, unexpectedFailures: 1, falseAlarms: 1 });
    expect(score(probe("no control", [seen("fixture", true)]))).toMatchObject({ passed: 0, unexpectedFailures: 1, falseAlarms: 1 });
  });

  it("fails both modes on alarms and undeclared failures, and only strict mode on a stale gap", () => {
    const score = (control: boolean, fixture: boolean, knownGap?: string) => scoreEvalV16([{
      track: "D", id: "synthetic", fixture: "synthetic", knownGap,
      observations: [
        { kind: "control", name: "matched", pass: control, detail: "synthetic" },
        { kind: "fixture", name: "challenge", pass: fixture, detail: "synthetic" },
      ],
    }]);
    const modes = (r: V16Report) => [failsEvalV16(r, false), failsEvalV16(r, true)];
    expect(modes(score(true, false, "declared"))).toEqual([false, false]);
    expect(modes(score(true, true, "declared"))).toEqual([false, true]);
    expect(modes(score(false, true, "declared"))).toEqual([true, true]);
    expect(modes(score(true, false))).toEqual([true, true]);
    expect(modes(score(true, true))).toEqual([false, false]);
  });
});
