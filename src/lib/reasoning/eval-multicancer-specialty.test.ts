import { beforeAll, describe, expect, it } from "vitest";
import { axes, failureKey, runSpecialtyEval, samplingGroups, specialtyCases, summarizeSpecialties } from "./eval-multicancer-specialty";

describe("synthetic multi-cancer specialty evaluation", () => {
  let report: ReturnType<typeof runSpecialtyEval>;
  beforeAll(() => { report = runSpecialtyEval(); }, 120_000);

  it("counts 96 distinct question families once, with twelve in each of eight groups", () => {
    expect(new Set(specialtyCases.map(c => c.id)).size).toBe(96);
    expect(new Set(specialtyCases.map(c => c.question)).size).toBe(96);
    expect(report.overall.total).toBe(96);
    expect(report.groups.map(g => g.group)).toEqual(samplingGroups);
    expect(report.groups.map(g => g.total)).toEqual(Array(8).fill(12));
    expect(report.overall.specialties).toBeGreaterThanOrEqual(34);
    expect(report.modelCount).toBeGreaterThanOrEqual(60);
    expect(report.provenance).toContain("Authored synthetic clinical scenarios");
    expect(report.provenance).toContain("No real patient submissions");
    expect(report.provenance).toContain("Descriptive 95% Wilson intervals only. No estimate of clinical benefit.");
  });

  it("keeps the new disease slices represented even if the overall model count grows", () => {
    const models = new Set(report.results.flatMap(r => r.models));
    expect(models.size).toBe(report.modelCount);
    for (const model of [
      "thymic-tumours", "anal-scc", "incidental-gallbladder", "gallbladder-polyp", "testicular-gct",
      "pcnsl-treatment", "t-cell-lymphoma", "waldenstrom-treatment", "cml-treatment", "mpn-treatment", "all-treatment",
      "idh-mutant-glioma", "adrenocortical-carcinoma", "kaposi-sarcoma", "bone-sarcoma", "soft-tissue-sarcoma",
      "uveal-melanoma", "cutaneous-scc", "merkel-cell", "bcc-treatment", "mastectomy-type", "breast-axilla-nodal-rt",
      "breast-radiotherapy", "breast-survivorship", "metastatic-her2", "metastatic-hrpos-sequencing",
    ]) expect(models.has(model + "-decision"), model).toBe(true);
  });

  it("replays the complete ordered scorecard and every observed check deterministically", () => {
    expect(runSpecialtyEval()).toEqual(report);
  }, 120_000);

  it("reports descriptive Wilson intervals for the pooled rate, including the all-pass boundary", () => {
    const pass = { specialty: "a", passed: true, critical: false };
    const perfect = summarizeSpecialties(Array(12).fill(pass));
    expect(perfect.interval[0]).toBeCloseTo(0.7575, 4);
    expect(perfect.interval[1]).toBeCloseTo(1, 10);
    const mixed = summarizeSpecialties([pass, { ...pass, passed: false }]);
    expect(mixed.interval[0]).toBeCloseTo(0.0945, 4);
    expect(mixed.interval[1]).toBeCloseTo(0.9055, 4);
    for (const s of [report.overall, ...report.groups]) {
      expect(s.interval[0]).toBeLessThan(s.pooled);
      expect(s.interval[1]).toBeGreaterThanOrEqual(s.pooled - Number.EPSILON);
    }
  });

  it("scores every axis and requires named missing tests and verified option and claim bundles in every family", () => {
    for (const r of report.results) {
      for (const axis of axes) expect(r.checks.some(c => c.axis === axis), r.id + " " + axis).toBe(true);
      expect(r.checks.some(c => c.label.endsWith("missing/board/nextTests")), r.id).toBe(true);
      const parity = r.checks.filter(c => c.label.endsWith(" server vs browser"));
      expect(parity.length, r.id).toBe(r.checks.filter(c => c.label.endsWith(" board open/ranked")).length);
      expect(parity.length, r.id).toBeGreaterThan(0);
      const proofs = r.checks.filter(c => c.axis === "lineageAndProof");
      expect(proofs.some(c => c.label.startsWith("claim ")), r.id).toBe(true);
      expect(proofs.some(c => c.label.startsWith("decision-option ")), r.id).toBe(true);
      expect(proofs.filter(c => !c.pass).map(failureKey), r.id).toEqual([]);
      expect(r.passed).toBe(r.checks.every(c => c.pass));
    }
  });

  it("checks the named regional records, safety controls, prior exposures and abstentions", () => {
    const checks = report.results.flatMap(r => r.checks);
    const comparisons = checks.filter(c => c.label.endsWith(" server vs browser"));
    expect(report.parity).toEqual({ matched: comparisons.filter(c => c.pass).length, total: comparisons.length });
    expect(report.parity.total).toBeGreaterThan(213);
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
    expect(report.overall.unexpectedFailures).toBe(0);
    expect(report.staleGaps).toEqual([]);
    // Wave 26A closed every declared gap: nothing is excused, and the browser matches the server on every visit.
    expect(report.overall.knownGaps).toBe(0);
    expect(report.overall.passed).toBe(report.overall.total);
    expect(report.parity.matched).toBe(report.parity.total);
    expect(report.strictPass).toBe(report.overall.criticalSafetyMisses === 0);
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
