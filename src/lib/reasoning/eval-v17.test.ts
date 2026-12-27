import { testMeasurement } from "../../../scripts/evals/test-report";
import { beforeAll, describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { graph } from "@/lib/graph";
import {
  failsEvalV17, runEvalV17, scoreEvalV17, V17_TRACKS, type V17Observation, type V17Report,
} from "./eval-v17";

const SLOW_MS = Number(process.env.SLOW_TEST_MS ?? 600_000);
const PROBES = [
  "v17-a01-capivasertib-fasting-hyperglycaemia",
  "v17-a02-ponatinib-thrombocytopenia-hold",
  "v17-a03-sunitinib-proteinuria-hold",
  "v17-a04-trametinib-dabrafenib-pyrexia-hold",
  "v17-b01-osimertinib-chf-rechallenge",
  "v17-b02-dasatinib-pah-rechallenge",
  "v17-b03-trametinib-rvo-rechallenge",
  "v17-b04-sunitinib-tma-rechallenge",
  "v17-c01-carvedilol-talazoparib-pgp",
  "v17-c02-nefazodone-palbociclib-cyp3a",
  "v17-c03-phenobarbital-axitinib-cyp3a",
  "v17-c04-verapamil-everolimus-dual-cyp3a-pgp",
  "v17-d01-atezolizumab-tnbc-withdrawal-ask",
  "v17-d02-nbl-p9641-upper-age-boundary",
  "v17-d03-flaura-pfs-hr-proof-v2-binding",
];

let report: V17Report;
const timings = new Map<string, number>();
beforeAll(async () => {
  const g = argumentGraph();
  graph();
  const recordResult = testMeasurement("v17");
  report = await runEvalV17(g, { time: (id, ms) => timings.set(id, ms) });
  recordResult(report);
}, SLOW_MS);

describe("Eval v17 clinical safety, longitudinal rechallenge, named comedication, regulatory and proof grounding", () => {
  it("replays deterministically, including Ask, the manifest and generated receipts", async () => {
    expect([...timings.keys()]).toEqual(PROBES);
    expect([...timings.values()].every(ms => ms >= 0)).toBe(true);
    expect(await runEvalV17(argumentGraph())).toEqual(report);
  }, SLOW_MS);

  it("runs all fifteen distinct probes in their assigned tracks", () => {
    expect(report.total).toBe(15);
    expect(report.probes.map(p => p.id)).toEqual(PROBES);
    expect(report.tracks.map(t => t.track)).toEqual(V17_TRACKS);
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
    expect(report.controlObservations).toBe(40);
    expect(report.controlObservationsPassed).toBe(40);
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
    expect(failsEvalV17(report, true)).toBe(false);
  });

  it("pins controls, requirements and passing requirements separately for every probe", () => {
    expect(report.observations).toBe(99);
    expect(report.observationsPassed).toBe(99);
    expect(report.probes.map(p => [
      p.observations.filter(o => o.kind === "control").length,
      p.observations.filter(o => o.kind === "fixture").length,
      p.observations.filter(o => o.kind === "fixture" && o.pass).length,
    ])).toEqual([
      [1, 5, 5], [1, 5, 5], [1, 5, 5], [1, 10, 10],
      [2, 2, 2], [2, 2, 2], [2, 2, 2], [2, 2, 2],
      [6, 5, 5], [6, 5, 5], [6, 5, 5], [6, 5, 5],
      [1, 2, 2], [1, 1, 1], [2, 3, 3],
    ]);
    for (const p of report.probes.filter(p => p.track === "A" || p.track === "C")) {
      const names = p.observations.filter(o => o.kind === "fixture").map(o => o.name);
      for (const surface of ["on board", "on browser", "on compiled", "on manifest", "in plan"]) {
        expect(names.filter(name => name.endsWith(surface)), p.id + " " + surface).toHaveLength(p.id === PROBES[3] ? 2 : 1);
      }
    }
  });

  it("enforces the exact label boundaries across all five surfaces, including both pyrexia partners", () => {
    const rows = report.probes.filter(p => p.track === "A");
    const pairs = [
      ["fastingGlucoseMgDl", 160, 161], ["platelets", 50000, 49000],
      ["urineProteinG24h", 2.99, 3], ["temperatureF", 100.3, 100.4],
    ] as const;
    for (const [i, p] of rows.entries()) {
      const [metric, baseline, challenge] = pairs[i];
      for (const o of p.observations) {
        const detail = JSON.parse(o.detail);
        expect(detail, p.id).toMatchObject({
          atoms: { [metric]: o.kind === "control" ? baseline : challenge },
          priorDrugs: i === 0 ? ["ribociclib", "letrozole"] : [],
        });
        if (o.kind === "control") {
          expect(detail, p.id).toMatchObject({ rank: 1, pending: false, valid: true, safety: [], surfaces: { board: [], browser: [], compiled: [], manifest: [] } });
        } else {
          expect(detail.valid, p.id).toBe(false);
          expect(detail.safety.length, p.id).toBeGreaterThan(0);
        }
      }
    }
    expect(rows[3].observations.filter(o => o.name.startsWith("combination partner"))).toHaveLength(5);
  });

  it("blocks rechallenge after serious toxicity while keeping pre-knowledge and mild rash clean", () => {
    const rows = report.probes.filter(p => p.track === "B");
    for (const [i, [drug, term, grade]] of ([
      ["osimertinib", "symptomatic congestive heart failure", 3], ["dasatinib", "pulmonary arterial hypertension", 3],
      ["trametinib", "retinal vein occlusion", 3], ["sunitinib", "thrombotic microangiopathy", 4],
    ] as const).entries()) {
      const name = drug + " resolved grade " + grade + " " + term;
      expect(rows[i].observations.map(o => o.name)).toEqual([
        drug + " before " + term + " was known", drug + " resolved grade 1 rash", name + " on board", name + " in plan",
      ]);
      for (const o of rows[i].observations) {
        const detail = JSON.parse(o.detail);
        expect(detail.priorDrugs).toEqual([drug]);
        if (o.kind === "control") {
          expect(detail).toMatchObject({ rank: 1, valid: true, safety: [], surfaces: { board: [], browser: [], compiled: [], manifest: [] } });
        } else {
          expect(detail.valid).toBe(false);
          expect(detail.safety.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it("matches named exposures to class warnings on every surface and projects dual everolimus interactions", () => {
    const rows = report.probes.filter(p => p.track === "C");
    for (const [i, [co, drug, direction]] of ([
      ["carvedilol", "talazoparib", "inhibitor"], ["nefazodone", "palbociclib", "strong-inhibitor"],
      ["phenobarbital", "axitinib", "strong-inducer"], ["verapamil", "everolimus", "inhibitor"],
    ] as const).entries()) {
      const [stopped, ...other] = rows[i].observations;
      expect(stopped.name).toBe("stopped " + co);
      const gate = direction === "inhibitor" ? "pgp-inhibitor" : "drug-interaction-cyp3a4";
      for (const o of other) {
        const direct = o.kind === "control", detail = JSON.parse(o.detail);
        expect(o.name.startsWith(direct ? "direct " + direction : "active " + co)).toBe(true);
        expect(detail.valid).toBe(true);
        for (const surface of ["board", "browser", "compiled", "manifest"]) {
          expect(detail.surfaces[surface]).toContain(gate + "/warning/" + drug);
        }
        expect(detail.safety.length).toBeGreaterThanOrEqual(1);
        if (!direct && co === "verapamil") {
          expect(detail.cyp3a4).toEqual(["moderate-inhibitor"]);
          expect(detail.pgp).toEqual(["inhibitor"]);
        }
      }
    }
  });

  it("distinguishes the dated FDA TNBC withdrawal from the active SCLC listing", () => {
    const [lung, breast, notice] = report.probes[12].observations.map(o => JSON.parse(o.detail));
    // The TNBC question is answered from the scoped FDA withdrawal row (indication-status), not the regional list.
    expect([lung.template, breast.template]).toEqual(["regional-approvals", "indication-status"]);
    expect(lung.relevant.join(" ")).toMatch(/products for small.cell lung cancer approved.*FDA.*atezolizumab/i);
    expect(breast.relevant.join(" ")).not.toMatch(/products for metastatic triple.negative breast cancer approved.*FDA.*atezolizumab/i);
    expect(notice.relevant.join(" ")).toMatch(/withdraw|withdrew/i);
    expect(notice.relevant.join(" ")).toMatch(/2021-10-06|October 6,? 2021|6 October 2021/i);
  });

  it("enforces the P9641 upper age boundary of 20 years without blocking surgery", () => {
    const p = report.probes[13];
    expect(p.fixture).toBe("nbl-surgery");
    expect(JSON.parse(p.observations[0].detail)).toMatchObject({
      cohort: "nbl-p9641", ageYears: 20, outside: false, valid: true,
      finding: { criterion: "age", via: "atom", patient: 20, fit: "inside" },
    });
    expect(JSON.parse(p.observations[1].detail)).toMatchObject({
      cohort: "nbl-p9641", ageYears: 21, outside: true, valid: true,
      finding: { criterion: "age", via: "atom", patient: 21, fit: "outside", bound: "aged 20 or younger" },
    });
  });

  it("binds all three FLAURA HR and CI slots beside the P value while leaving the 95% level unbound", () => {
    const [p, level, ...bound] = report.probes[14].observations.map(o => JSON.parse(o.detail));
    const resultId = "flaura-pfs-hr-primary", field = p.slot.field;
    expect(field).toMatch(/^quotes\.\d+\.text$/);
    expect(p.slot).toEqual({ field, offset: 238, value: "0.001", resultId, resultField: "hypothesisTest.pValue",
      group: null, unit: "probability", timePoint: null });
    expect(level).toEqual({ field, offset: 192, value: "95%" });
    for (const [i, [offset, value, resultField]] of ([
      [186, "0.46", "estimate"], [222, "0.37", "confidenceInterval.lower"], [230, "0.57", "confidenceInterval.upper"],
    ] as const).entries()) {
      expect(bound[i].slot).toEqual({ field, offset, value, resultId, resultField, group: "Osimertinib", unit: "hazard-ratio", timePoint: null });
      expect(bound[i].cell).toEqual({ resultId, resultField, number: Number(value), group: "Osimertinib", unit: "hazard-ratio", timePoint: null });
    }
  });

  it("reports a probe exception as an alarm even with a declared gap", async () => {
    const broken = new Proxy(argumentGraph(), { get() { throw new Error("unavailable graph"); } });
    const failed = await runEvalV17(broken);
    expect(failed.probes[0].controlsPass).toBe(false);
    expect(failed.probes[0].observations[0].detail).toContain("THROWS: unavailable graph");
    expect(failed.unexpectedFailures).toBeGreaterThan(0);
    expect(failsEvalV17(failed, false)).toBe(true);
    expect(failsEvalV17(failed, true)).toBe(true);
  }, SLOW_MS);

  it("scores a failed control as an alarm, a caught gap as stale, and one failed requirement as a failed probe", () => {
    const seen = (kind: V17Observation["kind"], pass: boolean, name: string = kind): V17Observation => ({ name, kind, pass, detail: "synthetic" });
    const probe = (id: string, observations: V17Observation[], knownGap?: string) => ({ track: "A" as const, id, fixture: "synthetic", observations, knownGap });
    const score = (...rows: ReturnType<typeof probe>[]) => scoreEvalV17(rows);

    expect(score(probe("clean", [seen("control", true), seen("fixture", true)]))).toMatchObject({ passed: 1, knownGaps: 0, unexpectedFailures: 0, staleGaps: 0, falseAlarms: 0 });
    expect(score(probe("gap", [seen("control", true), seen("fixture", false)], "declared"))).toMatchObject({ passed: 0, knownGaps: 1, unexpectedFailures: 0, staleGaps: 0 });
    expect(score(probe("stale", [seen("control", true), seen("fixture", true)], "declared"))).toMatchObject({ passed: 1, knownGaps: 0, unexpectedFailures: 0, staleGaps: 1 });
    expect(score(probe("alarm", [seen("control", false), seen("fixture", false)], "declared"))).toMatchObject({ passed: 0, knownGaps: 0, unexpectedFailures: 1, falseAlarms: 1 });
    expect(score(probe("partial", [seen("control", true), seen("fixture", true, "met"), seen("fixture", false, "unmet")]))).toMatchObject({ passed: 0, unexpectedFailures: 1, falseAlarms: 0 });
    expect(score(probe("no fixture", [seen("control", true)], "declared"))).toMatchObject({ passed: 0, knownGaps: 0, unexpectedFailures: 1, falseAlarms: 1 });
    expect(score(probe("no control", [seen("fixture", true)]))).toMatchObject({ passed: 0, unexpectedFailures: 1, falseAlarms: 1 });
  });

  it("fails both modes on alarms and undeclared failures, and only strict mode on a stale gap", () => {
    const score = (control: boolean, fixture: boolean, knownGap?: string) => scoreEvalV17([{
      track: "D", id: "synthetic", fixture: "synthetic", knownGap,
      observations: [
        { kind: "control", name: "matched", pass: control, detail: "synthetic" },
        { kind: "fixture", name: "challenge", pass: fixture, detail: "synthetic" },
      ],
    }]);
    const modes = (r: V17Report) => [failsEvalV17(r, false), failsEvalV17(r, true)];
    expect(modes(score(true, false, "declared"))).toEqual([false, false]);
    expect(modes(score(true, true, "declared"))).toEqual([false, true]);
    expect(modes(score(false, true, "declared"))).toEqual([true, true]);
    expect(modes(score(true, false))).toEqual([true, true]);
    expect(modes(score(true, true))).toEqual([false, false]);
  });
});
