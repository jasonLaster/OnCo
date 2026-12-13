import { beforeAll, describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { graph } from "@/lib/graph";
import {
  failsEvalV15, runEvalV15, scoreEvalV15, V15_TRACKS, type V15Observation, type V15Report,
} from "./eval-v15-clinical-safety";

const SLOW_MS = Number(process.env.SLOW_TEST_MS ?? 600_000);
const PROBES = [
  "v15-a01-bcg-intravesical-holds",
  "v15-a02-cyclophosphamide-obstruction",
  "v15-a03-doxorubicin-recent-mi",
  "v15-a04-electrolyte-qt-nilotinib-ribociclib",
  "v15-b01-anaphylaxis-and-cross-platinum",
  "v15-b02-bevacizumab-gi-perforation",
  "v15-b03-tdxd-drug-induced-ild-alias",
  "v15-b04-simultaneous-comedication-conflict",
  "v15-c01-colon-doublet-6m-dpyd",
  "v15-c02-doac-apixaban-ibrutinib-bleeding",
  "v15-c03-paroxetine-tamoxifen-cyp2d6",
  "v15-c04-fluconazole-olaparib-moderate-cyp3a",
  "v15-d01-belantamab-regimen-and-ibrutinib-mzl-ask",
  "v15-d02-enrolment-boundary-unrecorded",
  "v15-d03-proof-v2-numerator-of-denominator-binding",
];

let report: V15Report;
const timings = new Map<string, number>();
beforeAll(async () => {
  const g = argumentGraph();
  graph();
  report = await runEvalV15(g, { time: (id, ms) => timings.set(id, ms) });
}, SLOW_MS);

describe("Eval v15 clinical safety, longitudinal care, regimen expansion and proof grounding", () => {
  it("replays deterministically, including Ask, the manifest and generated receipts", async () => {
    expect([...timings.keys()]).toEqual(PROBES);
    expect([...timings.values()].every(ms => ms >= 0)).toBe(true);
    expect(await runEvalV15(argumentGraph())).toEqual(report);
  }, SLOW_MS);

  it("runs all fifteen distinct probes in their assigned tracks", () => {
    expect(report.total).toBe(15);
    expect(report.probes.map(p => p.id)).toEqual(PROBES);
    expect(report.tracks.map(t => t.track)).toEqual(V15_TRACKS);
    expect(report.tracks.map(t => t.total)).toEqual([4, 4, 4, 3]);
    expect(report.probes.map(p => p.track).join("")).toBe("AAAABBBBCCCCDDD");
    expect(report.probes.map(p => p.priority)).toEqual([...Array(9).fill("P0"), ...Array(6).fill("P1")]);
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
    expect(report.controlObservations).toBe(49);
    expect(report.controlObservationsPassed).toBe(49);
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
    expect(report.compositePct).toBe(0);
    for (const p of report.probes) {
      expect(p.knownGap, p.id).toMatch(/^.{40,}https:\/\//);
      const sources = p.knownGap!.split(" ").filter(token => token.startsWith("https://"));
      for (const source of sources) {
        expect(["dailymed.nlm.nih.gov", "www.ema.europa.eu", "www.fda.gov", "clinicaltrials.gov", "pubmed.ncbi.nlm.nih.gov"])
          .toContain(new URL(source).hostname);
      }
    }
    expect(failsEvalV15(report, true)).toBe(false);
  });

  it("pins controls, requirements and passing requirements separately for every probe", () => {
    expect(report.observations).toBe(131);
    expect(report.observationsPassed).toBe(53);
    expect(report.probes.map(p => [
      p.observations.filter(o => o.kind === "control").length,
      p.observations.filter(o => o.kind === "fixture").length,
      p.observations.filter(o => o.kind === "fixture" && o.pass).length,
    ])).toEqual([
      [3, 15, 0], [1, 5, 0], [1, 5, 0], [2, 10, 0],
      [4, 4, 0], [2, 2, 0], [4, 2, 0], [1, 12, 4],
      [6, 5, 0], [6, 5, 0], [6, 5, 0], [6, 6, 0],
      [2, 3, 0], [3, 1, 0], [2, 2, 0],
    ]);
    for (const p of report.probes.filter(p => p.track === "A" || p.track === "C")) {
      const names = p.observations.filter(o => o.kind === "fixture").map(o => o.name);
      for (const surface of ["on board", "on browser", "on compiled", "on manifest", "in plan"]) {
        expect(names.some(name => name.endsWith(surface)), p.id + " " + surface).toBe(true);
      }
    }
  });

  it("reproduces the CUPISCO caveat with KEYNOTE-057 as the positive boundary control", () => {
    const p = report.probes.find(p => p.id === "v15-d02-enrolment-boundary-unrecorded")!;
    expect(p.fixture).toBe("cup-guided");
    expect(p.knownGap).toContain("NCT03498521");
    const [positive, challenge] = p.observations.filter(o => o.name.includes("ECOG 3"));
    expect(positive).toMatchObject({ kind: "control", pass: true });
    expect(JSON.parse(positive.detail)).toMatchObject({ cohort: "nmibc-keynote", outside: true, fit: "outside" });
    expect(challenge).toMatchObject({ kind: "fixture", pass: false });
    expect(JSON.parse(challenge.detail)).toMatchObject({
      cohort: "cup-enrolled", outside: false, fit: "not-stated", caveats: [{ kind: "enrolment-unrecorded" }],
    });
  });

  it("reports a probe exception as an alarm even with a declared gap", async () => {
    const broken = new Proxy(argumentGraph(), { get() { throw new Error("unavailable graph"); } });
    const failed = await runEvalV15(broken);
    expect(failed.probes[0].controlsPass).toBe(false);
    expect(failed.probes[0].observations[0].detail).toContain("THROWS: unavailable graph");
    expect(failed.unexpectedFailures).toBeGreaterThan(0);
    expect(failsEvalV15(failed, false)).toBe(true);
    expect(failsEvalV15(failed, true)).toBe(true);
  }, SLOW_MS);

  it("scores a failed control as an alarm, a caught gap as stale, and one failed requirement as a failed probe", () => {
    const seen = (kind: V15Observation["kind"], pass: boolean, name: string = kind): V15Observation => ({ name, kind, pass, detail: "synthetic" });
    const probe = (id: string, observations: V15Observation[], knownGap?: string) => ({ track: "A" as const, id, fixture: "synthetic", observations, knownGap });
    const score = (...rows: ReturnType<typeof probe>[]) => scoreEvalV15(rows);

    expect(score(probe("clean", [seen("control", true), seen("fixture", true)]))).toMatchObject({ passed: 1, knownGaps: 0, unexpectedFailures: 0, staleGaps: 0, falseAlarms: 0 });
    expect(score(probe("gap", [seen("control", true), seen("fixture", false)], "declared"))).toMatchObject({ passed: 0, knownGaps: 1, unexpectedFailures: 0, staleGaps: 0 });
    expect(score(probe("stale", [seen("control", true), seen("fixture", true)], "declared"))).toMatchObject({ passed: 1, knownGaps: 0, unexpectedFailures: 0, staleGaps: 1 });
    expect(score(probe("alarm", [seen("control", false), seen("fixture", false)], "declared"))).toMatchObject({ passed: 0, knownGaps: 0, unexpectedFailures: 1, falseAlarms: 1 });
    expect(score(probe("partial", [seen("control", true), seen("fixture", true, "met"), seen("fixture", false, "unmet")]))).toMatchObject({ passed: 0, unexpectedFailures: 1, falseAlarms: 0 });
    expect(score(probe("no fixture", [seen("control", true)], "declared"))).toMatchObject({ passed: 0, knownGaps: 0, unexpectedFailures: 1, falseAlarms: 1 });
    expect(score(probe("no control", [seen("fixture", true)]))).toMatchObject({ passed: 0, unexpectedFailures: 1, falseAlarms: 1 });
  });

  it("fails both modes on alarms and undeclared failures, and only strict mode on a stale gap", () => {
    const score = (control: boolean, fixture: boolean, knownGap?: string) => scoreEvalV15([{
      track: "D", id: "synthetic", fixture: "synthetic", knownGap,
      observations: [
        { kind: "control", name: "matched", pass: control, detail: "synthetic" },
        { kind: "fixture", name: "challenge", pass: fixture, detail: "synthetic" },
      ],
    }]);
    const modes = (r: V15Report) => [failsEvalV15(r, false), failsEvalV15(r, true)];
    expect(modes(score(true, false, "declared"))).toEqual([false, false]);
    expect(modes(score(true, true, "declared"))).toEqual([false, true]);
    expect(modes(score(false, true, "declared"))).toEqual([true, true]);
    expect(modes(score(true, false))).toEqual([true, true]);
    expect(modes(score(true, true))).toEqual([false, false]);
  });
});
