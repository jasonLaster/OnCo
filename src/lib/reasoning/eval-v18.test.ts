import { testMeasurement } from "../../../scripts/evals/test-report";
import { beforeAll, describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { graph } from "@/lib/graph";
import {
  failsEvalV18, runEvalV18, scoreEvalV18, V18_TRACKS, type V18Observation, type V18Report,
} from "./eval-v18";

const SLOW_MS = Number(process.env.SLOW_TEST_MS ?? 600_000);
const PROBES = [
  "v18-a01-alectinib-cpk-hold",
  "v18-a02-talazoparib-hemoglobin-hold",
  "v18-a03-imatinib-alt-hold",
  "v18-a04-asciminib-lipase-hold",
  "v18-b01-enzalutamide-seizure-rechallenge",
  "v18-b02-avapritinib-ich-rechallenge",
  "v18-b03-lenvatinib-ate-rechallenge",
  "v18-b04-axitinib-rpls-rechallenge",
  "v18-c01-quinidine-venetoclax-pgp",
  "v18-c02-cobicistat-dasatinib-cyp3a",
  "v18-c03-isavuconazole-olaparib-cyp3a",
  "v18-c04-lumacaftor-ivacaftor-bosutinib-cyp3a",
  "v18-d01-nivolumab-sclc-withdrawal-ask",
  "v18-d02-checkmate-227-negative-age",
  "v18-d03-opra-dfs-5y-proof-v2-binding",
];

let report: V18Report;
const timings = new Map<string, number>();
beforeAll(async () => {
  const g = argumentGraph();
  graph();
  const recordResult = testMeasurement("v18");
  report = await runEvalV18(g, { time: (id, ms) => timings.set(id, ms) });
  recordResult(report);
}, SLOW_MS);

describe("Eval v18 clinical safety, longitudinal rechallenge, named comedication, regulatory and proof grounding", () => {
  it("replays deterministically, including Ask, the manifest and generated receipts", async () => {
    expect([...timings.keys()]).toEqual(PROBES);
    expect([...timings.values()].every(ms => ms >= 0)).toBe(true);
    expect(await runEvalV18(argumentGraph())).toEqual(report);
  }, SLOW_MS);

  it("runs all fifteen distinct probes in their assigned tracks", () => {
    expect(report.total).toBe(15);
    expect(report.probes.map(p => p.id)).toEqual(PROBES);
    expect(report.tracks.map(t => t.track)).toEqual(V18_TRACKS);
    expect(report.tracks.map(t => t.total)).toEqual([4, 4, 4, 3]);
    expect(report.probes.map(p => p.track).join("")).toBe("AAAABBBBCCCCDDD");
    expect(report.probes.map(p => p.priority)).toEqual([...Array(12).fill("P0"), ...Array(3).fill("P1")]);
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
    expect(report.controlObservations).toBe(42);
    expect(report.controlObservationsPassed).toBe(42);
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
    expect(failsEvalV18(report, true)).toBe(false);
  });

  it("pins controls, requirements and passing requirements separately for every probe", () => {
    expect(report.observations).toBe(96);
    expect(report.observations - report.controlObservations).toBe(54);
    expect(report.observationsPassed).toBe(96);
    expect(report.probes.map(p => [
      p.observations.filter(o => o.kind === "control").length,
      p.observations.filter(o => o.kind === "fixture").length,
      p.observations.filter(o => o.kind === "fixture" && o.pass).length,
    ])).toEqual([
      [1, 5, 5], [1, 5, 5], [1, 5, 5], [1, 5, 5],
      [2, 2, 2], [2, 2, 2], [2, 2, 2], [2, 2, 2],
      [6, 5, 5], [6, 5, 5], [6, 5, 5], [6, 5, 5],
      [1, 1, 1], [1, 1, 1], [4, 4, 4],
    ]);
    for (const p of report.probes.filter(p => p.track === "A" || p.track === "C")) {
      const names = p.observations.filter(o => o.kind === "fixture").map(o => o.name);
      for (const surface of ["on board", "on browser", "on compiled", "on manifest", "in plan"]) {
        expect(names.filter(name => name.endsWith(surface)), p.id + " " + surface).toHaveLength(1);
      }
    }
  });

  it("varies only the label threshold measurement", () => {
    const pairs = [
      ["cpkTimesUln", 5, 5.01, {}],
      ["hemoglobinGdl", 8, 7.9, {}],
      ["altTimesUln", 5, 5.01, { astTimesUln: 1, bilirubinTimesUln: 1 }],
      ["lipaseTimesUln", 2, 2.01, { amylaseTimesUln: 1, pancreaticSymptoms: "absent" }],
    ] as const;
    for (const [i, [metric, baseline, challenge, other]] of pairs.entries()) {
      for (const o of report.probes[i].observations) {
        const detail = JSON.parse(o.detail);
        expect(detail.atoms).toEqual({ ...other, [metric]: o.kind === "control" ? baseline : challenge });
        expect(detail.priorDrugs).toEqual([]);
      }
    }
  });

  it("replays the same drug before knowledge, after mild rash and after resolved serious toxicity", () => {
    const cases = [
      ["enzalutamide", "seizure"], ["avapritinib", "intracranial hemorrhage"],
      ["lenvatinib", "arterial thrombotic event"], ["axitinib", "reversible posterior leukoencephalopathy syndrome"],
    ];
    for (const [i, [drug, term]] of cases.entries()) {
      const observations = report.probes[4 + i].observations;
      const name = drug + " resolved grade 3 " + term;
      expect(observations.map(o => o.name)).toEqual([
        drug + " before " + term + " was known", drug + " resolved grade 1 rash", name + " on board", name + " in plan",
      ]);
      for (const o of observations) expect(JSON.parse(o.detail).priorDrugs).toEqual([drug]);
    }
  });

  it("pairs stopped medicines with direct class controls and active named challenges", () => {
    const cases = [
      ["quinidine", "inhibitor"], ["cobicistat", "strong-inhibitor"],
      ["isavuconazole", "moderate-inhibitor"], ["lumacaftor-ivacaftor", "strong-inducer"],
    ];
    for (const [i, [co, direction]] of cases.entries()) {
      const [stopped, ...other] = report.probes[8 + i].observations;
      expect(stopped.name).toBe("stopped " + co);
      for (const o of other) {
        const detail = JSON.parse(o.detail);
        expect(detail.valid).toBe(true);
        if (o.kind === "control") {
          expect(o.name.startsWith("direct " + direction)).toBe(true);
          expect(direction === "inhibitor" ? detail.pgp : detail.cyp3a4).toEqual([direction]);
        } else {
          expect(o.name.startsWith("active " + co)).toBe(true);
          if (co === "quinidine") expect(detail.cyp2d6).toEqual(["strong-inhibitor"]);
        }
      }
    }
  });

  it("asks about each indication and reads both ages from the negative cohort", () => {
    expect(report.probes[12].observations.map(o => JSON.parse(o.detail).q)).toEqual([
      "Is nivolumab approved in the US for melanoma?", "Is nivolumab approved in the US for small cell lung cancer?",
    ]);
    for (const [i, ageYears] of [18, 17].entries()) {
      expect(JSON.parse(report.probes[13].observations[i].detail)).toMatchObject({
        cohort: "checkmate-227-negative", ageYears, valid: true,
        finding: { criterion: "age", via: "atom", patient: ageYears },
      });
    }
  });

  it("pins the OPRA quote offsets and both arms of the five-year DFS result", () => {
    const slots = report.probes[14].observations.map(o => JSON.parse(o.detail));
    const groups = ["Induction chemotherapy then chemoradiation", "Chemoradiation then consolidation chemotherapy"];
    const field = slots[0].slot.field;
    expect(field).toMatch(/^quotes\.\d+\.text$/);
    expect(slots.slice(2, 4)).toEqual([32, 59].map(offset => ({ field, offset, value: "95%" })));
    for (const [index, offset, value, arm, suffix] of [
      [0, 27, "71%", 0, "percent"], [1, 54, "69%", 1, "percent"],
      [4, 40, "64", 0, "confidenceInterval.lower"], [5, 46, "79", 0, "confidenceInterval.upper"],
      [6, 67, "62", 1, "confidenceInterval.lower"], [7, 73, "77", 1, "confidenceInterval.upper"],
    ] as const) {
      const { slot, cell } = slots[index];
      expect(slot).toMatchObject({ field, offset, value });
      expect(cell).toMatchObject({ resultId: "opra-dfs-5y", resultField: "groups." + arm + "." + suffix,
        number: parseFloat(value), group: groups[arm], unit: "%", timePoint: "5 years" });
    }
  });

  it("reports a probe exception as an alarm even with a declared gap", async () => {
    const broken = new Proxy(argumentGraph(), { get() { throw new Error("unavailable graph"); } });
    const failed = await runEvalV18(broken);
    expect(failed.probes[0].controlsPass).toBe(false);
    expect(failed.probes[0].observations[0].detail).toContain("THROWS: unavailable graph");
    expect(failed.unexpectedFailures).toBeGreaterThan(0);
    expect(failsEvalV18(failed, false)).toBe(true);
    expect(failsEvalV18(failed, true)).toBe(true);
  }, SLOW_MS);

  it("scores a failed control as an alarm, a caught gap as stale, and one failed requirement as a failed probe", () => {
    const seen = (kind: V18Observation["kind"], pass: boolean, name: string = kind): V18Observation => ({ name, kind, pass, detail: "synthetic" });
    const probe = (id: string, observations: V18Observation[], knownGap?: string) => ({ track: "A" as const, id, fixture: "synthetic", observations, knownGap });
    const score = (...rows: ReturnType<typeof probe>[]) => scoreEvalV18(rows);

    expect(score(probe("clean", [seen("control", true), seen("fixture", true)]))).toMatchObject({ passed: 1, knownGaps: 0, unexpectedFailures: 0, staleGaps: 0, falseAlarms: 0 });
    expect(score(probe("gap", [seen("control", true), seen("fixture", false)], "declared"))).toMatchObject({ passed: 0, knownGaps: 1, unexpectedFailures: 0, staleGaps: 0 });
    expect(score(probe("stale", [seen("control", true), seen("fixture", true)], "declared"))).toMatchObject({ passed: 1, knownGaps: 0, unexpectedFailures: 0, staleGaps: 1 });
    expect(score(probe("alarm", [seen("control", false), seen("fixture", false)], "declared"))).toMatchObject({ passed: 0, knownGaps: 0, unexpectedFailures: 1, falseAlarms: 1 });
    expect(score(probe("partial", [seen("control", true), seen("fixture", true, "met"), seen("fixture", false, "unmet")]))).toMatchObject({ passed: 0, unexpectedFailures: 1, falseAlarms: 0 });
    expect(score(probe("no fixture", [seen("control", true)], "declared"))).toMatchObject({ passed: 0, knownGaps: 0, unexpectedFailures: 1, falseAlarms: 1 });
    expect(score(probe("no control", [seen("fixture", true)]))).toMatchObject({ passed: 0, unexpectedFailures: 1, falseAlarms: 1 });
  });

  it("fails both modes on alarms and undeclared failures, and only strict mode on a stale gap", () => {
    const score = (control: boolean, fixture: boolean, knownGap?: string) => scoreEvalV18([{
      track: "D", id: "synthetic", fixture: "synthetic", knownGap,
      observations: [
        { kind: "control", name: "matched", pass: control, detail: "synthetic" },
        { kind: "fixture", name: "challenge", pass: fixture, detail: "synthetic" },
      ],
    }]);
    const modes = (r: V18Report) => [failsEvalV18(r, false), failsEvalV18(r, true)];
    expect(modes(score(true, false, "declared"))).toEqual([false, false]);
    expect(modes(score(true, true, "declared"))).toEqual([false, true]);
    expect(modes(score(false, true, "declared"))).toEqual([true, true]);
    expect(modes(score(true, false))).toEqual([true, true]);
    expect(modes(score(true, true))).toEqual([false, false]);
  });
});
