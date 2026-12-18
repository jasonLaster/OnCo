import { testMeasurement } from "../../../scripts/evals/test-report";
import { beforeAll, describe, expect, it } from "vitest";
import { agents } from "@/data/interactions";
import { runEvalV8, type V8Report } from "./eval-v8-clinical-blindspots";

let report: V8Report;
beforeAll(() => {
  const recordResult = testMeasurement("v8");
  report = runEvalV8();
  recordResult(report);
}, 300_000);

function observations(id: string) {
  const probe = report.probes.find(p => p.id === "v8-" + id);
  if (!probe) throw new Error(`Missing v8 probe: ${id}`);
  return probe.observations;
}

describe("Eval v8 clinical blind spots", () => {
  it("scores 16 distinct, nonempty probes without partial credit", () => {
    expect(report.tracks.map(t => [t.track, t.total])).toEqual([["A", 8], ["B", 3], ["C", 3], ["D", 2]]);
    expect(new Set(report.probes.map(p => p.id)).size).toBe(16);
    for (const p of report.probes) {
      expect(p.observations.length, p.id).toBeGreaterThan(0);
      expect(p.pass, p.id).toBe(p.observations.every(o => o.pass));
    }
    expect(report.passed).toBe(report.probes.filter(p => p.pass).length);
    expect(report.compositePct).toBe(100 * report.passed / 16);
  });

  it("fails on new failures and on stale declarations when a gap closes", () => {
    expect(report.probes.filter(p => !p.pass && !p.knownGap).map(p => p.id)).toEqual([]);
    expect(report.unexpectedFailures).toBe(0);
    expect(report.probes.filter(p => p.pass && p.knownGap).map(p => p.id), "Remove closed knownGap declarations").toEqual([]);
    expect(report.knownGaps).toBe(report.total - report.passed);
  });

  it("exercises every flagged id and both CYP3A4 directions on the board", () => {
    const qt = observations("qt-corpus-parity");
    const cyp = observations("cyp3a4-corpus-parity");
    expect(qt.map(o => o.name).sort()).toEqual(agents.filter(a => a.props.qt).map(a => a.id + " qtc-over-480").sort());
    expect(cyp.map(o => o.name).sort()).toEqual(agents.filter(a => a.props.cyp3a4Substrate)
      .flatMap(a => [a.id + " strong-inhibitor", a.id + " strong-inducer"]).sort());
    for (const group of [qt, cyp]) {
      expect(group.filter(o => o.name.startsWith("ribociclib ")).every(o => o.pass)).toBe(true);
    }
  });

  it("preserves passing clinical controls within open probes", () => {
    expect(observations("age-extrapolation")).toContainEqual({ name: "IMROZ 80 vs over 80", pass: true });
    expect(observations("specimen-and-driver-completeness")).toContainEqual({ name: "mhrpos-tdxd-low shared HER2-low input", pass: true });
    expect(observations("cns-first-line-gating")).toHaveLength(6);
    expect(observations("plasma-negative-reflex")).toHaveLength(4);
  });
});
