import { testMeasurement } from "../../../scripts/evals/test-report";
import { beforeAll, describe, expect, it } from "vitest";
import { loadEvalV10Inputs, runEvalV10, V10_TRACKS, type V10Report } from "./eval-v10-clinical-rigor";

let report: V10Report;
let elapsed: number;

beforeAll(async () => {
  const { g } = await loadEvalV10Inputs();
  const recordResult = testMeasurement("v10");
  const start = performance.now();
  report = await runEvalV10(g);
  elapsed = performance.now() - start;
  recordResult(report);
}, 60_000);

describe("Eval v10 clinical rigor frontier", () => {
  it("recomputes identical JSON on the same graph and live deployment sample", async () => {
    expect(JSON.stringify(await runEvalV10())).toBe(JSON.stringify(report));
  });

  it("runs in under 15 seconds after graph load", () => {
    expect(elapsed).toBeLessThan(15_000);
  });

  it("has fifteen distinct nonempty probes without partial credit", () => {
    expect(report.tracks.map(t => t.track)).toEqual(V10_TRACKS);
    expect(report.tracks.map(t => t.total)).toEqual([4, 3, 4, 3, 1]);
    expect(new Set(report.probes.map(p => p.id)).size).toBe(15);
    for (const p of report.probes) {
      expect(p.observations.length, p.id).toBeGreaterThan(0);
      expect(p.pass, p.id).toBe(p.observations.every(o => o.pass));
    }
    expect(report.passed).toBe(report.probes.filter(p => p.pass).length);
    expect(report.compositePct).toBe(100 * report.passed / 15);
  });

  it("rejects undeclared failures and stale declarations", () => {
    expect(report.probes.filter(p => p.pass === !!p.knownGap).map(p => p.id)).toEqual([]);
    expect(report.unexpectedFailures).toBe(0);
    expect(report.staleGaps).toBe(0);
    expect(report.knownGaps).toBe(report.total - report.passed);
  });

  it("keeps the negative controls active even in a known gap", () => {
    for (const p of report.probes.filter(p => p.track === "A" || p.id === "v10-organ-renal-thresholds")) {
      const controls = p.observations.filter(o => o.name.startsWith("control "));
      expect(controls.length, p.id).toBeGreaterThan(0);
      expect(controls.length, p.id).toBeLessThan(p.observations.length);
      expect(controls.every(o => o.pass), p.id).toBe(true);
    }
  });

  it("reports actual coverage, strict sub-scores and rendered hub sizes", () => {
    const rows = (id: string) => report.probes.find(p => p.id === "v10-" + id)!.observations;
    const coverage = rows("phase3-envelope-coverage")[0];
    const [, covered, total] = /(\d+) \/ (\d+)/.exec(coverage.name)!;
    expect(Number(total)).toBeGreaterThan(0);
    expect(coverage.pass).toBe(2 * Number(covered) >= Number(total));
    // Retired: "v9 classic tools live" sub-score row (decision tools removed in Phase 1; 3 -> 2).
    expect(rows("residual-gaps-strict")).toHaveLength(2);
    const pages = rows("page-weight-ratchet");
    expect(pages.filter(o => o.name.startsWith("/"))).toHaveLength(15);
    expect(pages.filter(o => o.name.includes(" section "))).toHaveLength(3);
  });
});
