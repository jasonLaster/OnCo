import { testMeasurement } from "../../../scripts/evals/test-report";
import { beforeAll, describe, expect, it } from "vitest";
import { paperResults } from "@/data/paper-results";
import { argumentGraph } from "@/data/reasoning";
import { graph } from "@/lib/graph";
import { reviewResultNumbers, type PaperResult } from "@/lib/paper-result";
import {
  auditCountRoles, loadEvalV12Audits, runEvalV12, scoreEvalV12, V12_TRACKS, type V12Audits, type V12Observation, type V12Report,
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
  const recordResult = testMeasurement("v12");
  const start = performance.now();
  report = await runEvalV12(g, { audits });
  elapsed = performance.now() - start;
  recordResult(report);
}, SLOW_MS);

describe("Eval v12 end-state architecture and full-text rigor", () => {
  it("finds no arm or qualifier conflict even on results without a citing claim", () => {
    const alarms = Object.entries(paperResults).flatMap(([pmid, rows]) => rows.flatMap((r, index) =>
      reviewResultNumbers(r).conflicts.map(detail => [pmid, index, detail])));
    expect(alarms).toEqual([]);
  }, SLOW_MS);

  it("forgives a printed count only where the quote ties it to that percentage", () => {
    const row = (id: string, text: string, cell: Record<string, unknown>, assessment = "At review") => [id, {
      pmid: "0", result: { kind: "reported-percentage", assessment, groups: [{ group: "Alpha", ...cell }], source: { text } },
    }] as never;
    const flagged = (...rows: never[]) => auditCountRoles(rows).map(d => d.id);
    // The percentage in the quote belongs to another arm.
    expect(flagged(row("swapped", "24/100 (24%) with Alpha and 40% with Beta", { numerator: 24, denominator: 100, percent: 40 }))).toEqual(["swapped"]);
    expect(flagged(row("printed", "28% (7/22 patients) with Alpha", { numerator: 7, denominator: 22, percent: 28 }))).toEqual([]);
    // An arm size in the numerator field, beside the percentage of a ratio it is the denominator of.
    const sizes = (assessment: string) => [
      row("a", "Nausea | 75/177 (42.4)", { numerator: 177, percent: 42.4 }, assessment),
      row("b", "Rash | 45/177 (25.4)", { numerator: 177, percent: 25.4 }, `${assessment} again`),
    ];
    expect(flagged(...sizes("At review"))).toEqual(["a", "b"]);
    // Scheduled visits have their own denominators.
    expect(flagged(row("v4", "", { numerator: 1, percent: 8.3 }, "Before cycle 4"), row("v5", "", { numerator: 1, percent: 10 }, "Before cycle 5"))).toEqual([]);
    // A printed contradiction is excused only as the exact row, arm and figures that were read in the paper.
    const orr = (cell: Record<string, unknown> = {}, { pmid = "12966422", id = "12966422-orr", note = "n=65 heading, 57 of 66" } = {}) => [id, {
      pmid, result: { kind: "reported-percentage", assessment: "At review", source: { text: "57 (86%) n=65 58 66 87" },
        sourceConflict: { note }, groups: [{ group: "Primary chemotherapy", numerator: 57, denominator: 65, percent: 86, ...cell }] },
    }] as never;
    expect(flagged(orr())).toEqual([]);
    for (const other of [orr({ numerator: 58 }), orr({ numerator: 65 }), orr({ denominator: 58 }), orr({ percent: 58 }), orr({ group: "Alpha" }),
      orr({}, { pmid: "1" }), orr({}, { id: "another-row" }), orr({}, { note: "" })]) expect(flagged(other)).toHaveLength(1);
  });

  it("reads headings independently of array order and abstains on ambiguous or absent headings", () => {
    const source = { section: "full-text" as const, location: "Table 1", text: "Response | 18 | 42" };
    const groups = [{ group: "Beta", percent: 42 }, { group: "Alpha", percent: 18 }];
    const row: PaperResult = {
      kind: "reported-percentage", endpoint: "Response", population: "Study participants",
      assessment: "At review", groupBasis: "assigned-treatment", groups, source,
    };
    const check = (tableHeader: string, text = source.text) =>
      reviewResultNumbers({ ...row, source: { ...source, tableHeader, text } }).conflicts;
    expect(check("Outcome | Alpha | Beta")).toEqual([]);
    expect(check("Outcome | Beta | Alpha")).toHaveLength(1);
    expect(check("Outcome | Beta | Alpha", source.text + " ⏎ Other | 42 | 18")).toEqual([]);
    expect(check("Outcome | Beta | Beta")).toEqual([]);
    expect(reviewResultNumbers(row).conflicts).toEqual([]);
  });

  it("distinguishes an explicit analysis population from a secondary mention and an all-grade endpoint", () => {
    const row: PaperResult = {
      kind: "reported-percentage", endpoint: "Adverse events of any grade", endpointType: "safety",
      population: "Study participants", assessment: "On treatment", groupBasis: "single-group",
      groups: [{ group: "Alpha", percent: 40 }], analysisSet: "safety",
      source: { section: "abstract", text: "In the safety population, 40% had an adverse event and 8% had grade 3 or 4 events." },
      context: { text: "The investigators also ran a per-protocol analysis." },
    };
    expect(reviewResultNumbers(row).conflicts).toEqual([]);
    expect(reviewResultNumbers({ ...row, analysisSet: "intention-to-treat" }).conflicts).toHaveLength(1);
    expect(reviewResultNumbers({ ...row, source: { section: "abstract", text: "40% had an adverse event." },
      context: { text: "In the per-protocol set, all participants completed follow-up." } }).conflicts).toHaveLength(1);
  });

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
    expect(report.knownGaps).toBe(0);
    expect(report.passed).toBe(15);
    expect(report.observations).toBeGreaterThanOrEqual(89);
    expect(report.observationsPassed).toBe(report.observations);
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
