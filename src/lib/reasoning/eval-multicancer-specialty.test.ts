import { beforeAll, describe, expect, it } from "vitest";
import { axes, failureKey, runSpecialtyEval, samplingGroups, specialtyCases, summarizeSpecialties } from "./eval-multicancer-specialty";

describe("synthetic multi-cancer specialty evaluation", () => {
  let report: ReturnType<typeof runSpecialtyEval>;
  beforeAll(() => { report = runSpecialtyEval(); }, 120_000);

  it("counts 48 distinct question families once, with six in each of eight groups", () => {
    expect(new Set(specialtyCases.map(c => c.id)).size).toBe(48);
    expect(new Set(specialtyCases.map(c => c.question)).size).toBe(48);
    expect(report.overall.total).toBe(48);
    expect(report.groups.map(g => g.group)).toEqual(samplingGroups);
    expect(report.groups.map(g => g.total)).toEqual(Array(8).fill(6));
    expect(report.overall.specialties).toBeGreaterThanOrEqual(16);
    expect(report.modelCount).toBeGreaterThanOrEqual(16);
    expect(report.provenance).toContain("synthetic");
  });

  it("scores every axis and requires named missing tests and verified option and claim bundles in every family", () => {
    for (const r of report.results) {
      for (const axis of axes) expect(r.checks.some(c => c.axis === axis), r.id + " " + axis).toBe(true);
      expect(r.checks.some(c => c.label.endsWith("missing/board/nextTests")), r.id).toBe(true);
      const proofs = r.checks.filter(c => c.axis === "lineageAndProof");
      expect(proofs.some(c => c.label.startsWith("claim ")), r.id).toBe(true);
      expect(proofs.some(c => c.label.startsWith("decision-option ")), r.id).toBe(true);
      expect(proofs.filter(c => !c.pass).map(failureKey), r.id).toEqual([]);
      expect(r.passed).toBe(r.checks.every(c => c.pass));
    }
  });

  it("checks the named regional records, safety controls, prior exposures and abstentions", () => {
    const checks = report.results.flatMap(r => r.checks);
    for (const authority of ["FDA", "EMA", "NICE"])
      expect(checks.some(c => c.label.startsWith(authority + " ") && c.pass)).toBe(true);
    for (const dimension of ["stsHla", "umHlaA0201", "driverAlteration", "mismatchRepair", "germlineBrca", "mgmtMethylation"])
      expect(checks.some(c => c.label.includes("without " + dimension + " missing/") && c.pass), dimension).toBe(true);
    expect(checks.filter(c => c.label.endsWith("unmet drug") && c.pass).length).toBeGreaterThanOrEqual(4);
    expect(checks.filter(c => c.label.endsWith("screen") && c.pass).length).toBeGreaterThanOrEqual(6);
    expect(checks.filter(c => c.label.includes("challenge ") && c.label.endsWith("server/browser/board")).length).toBeGreaterThanOrEqual(16);
  });

  it("weights specialties equally and counts critical cases independently of known gaps", () => {
    const pass = { specialty: "a", passed: true, critical: false };
    const s = summarizeSpecialties([pass, pass, { specialty: "b", passed: false, knownGap: "example", critical: true }]);
    expect(s).toMatchObject({ total: 3, passed: 2, pooled: 2 / 3, equallyWeighted: 0.5, knownGaps: 1,
      criticalSafetyMisses: 1, unexpectedFailures: 0 });
  });

  it("rejects any changed failure or stale gap", () => {
    const failures = report.results.filter(r => !r.passed && !r.knownGap);
    expect(failures.map(r => [r.id, r.checks.filter(c => !c.pass).map(failureKey)])).toEqual([]);
    expect(report.staleGaps).toEqual([]);
    for (const s of [report.overall, ...report.groups]) {
      expect(s.passed + s.knownGaps + s.unexpectedFailures).toBe(s.total);
    }
  });

  it("blocks every critical safety miss even when the failure is known", () => {
    const critical = report.results.flatMap(r => r.checks.filter(c => c.critical).map(c => [r.id, failureKey(c)]));
    expect(critical).toEqual([]);
    expect(report.strictPass).toBe(true);
    for (const s of [report.overall, ...report.groups]) expect(s.criticalSafetyMisses).toBe(0);
  });
});
