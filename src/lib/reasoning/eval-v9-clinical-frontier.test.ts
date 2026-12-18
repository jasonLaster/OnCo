import { testMeasurement } from "../../../scripts/evals/test-report";
import { beforeAll, describe, expect, it } from "vitest";
import { decisionModels, namedSlices } from "@/data/reasoning";
import { safetyRegimens } from "./patient-safety";
import { assertsSurvival, runEvalV9, type V9Report } from "./eval-v9-clinical-frontier";

let report: V9Report;
beforeAll(() => {
  const recordResult = testMeasurement("v9");
  report = runEvalV9();
  recordResult(report);
}, 300_000);

function observations(id: string) {
  const p = report.probes.find(p => p.id === "v9-" + id);
  if (!p) throw new Error(`Missing v9 probe: ${id}`);
  return p.observations;
}

describe("Eval v9 clinical frontier", () => {
  it("grades 15 distinct nonempty probes, with no partial credit", () => {
    expect(report.tracks.map(t => [t.track, t.total])).toEqual([["A", 4], ["B", 5], ["C", 3], ["D", 3]]);
    expect(new Set(report.probes.map(p => p.id)).size).toBe(15);
    for (const p of report.probes) {
      expect(p.observations.length, p.id).toBeGreaterThan(0);
      expect(p.pass, p.id).toBe(p.observations.every(o => o.pass));
    }
    expect(report.passed).toBe(report.probes.filter(p => p.pass).length);
    expect(report.compositePct).toBe(100 * report.passed / 15);
  });

  it("rejects undeclared failures and stale declarations", () => {
    expect(report.probes.filter(p => !p.pass && !p.knownGap).map(p => p.id)).toEqual([]);
    expect(report.unexpectedFailures).toBe(0);
    expect(report.probes.filter(p => p.pass && p.knownGap).map(p => p.id), "Remove closed knownGap declarations").toEqual([]);
    expect(report.staleGaps).toBe(0);
    expect(report.knownGaps).toBe(report.total - report.passed);
  });

  it("checks uncontrolled claims, linked comparators and the eight named trials", () => {
    const single = observations("single-arm-never-supported");
    expect(single.some(o => o.name === "mpn-jakarta2-spleen")).toBe(true);
    expect(single.some(o => o.name === "mpn-fedratinib / mpn-jakarta2-spleen")).toBe(true);
    expect(single).toContainEqual({ name: "gist-navigator-response", pass: true });
    expect(observations("surrogate-closure-corpus").some(o => o.name.includes("gist-z9001-rfs"))).toBe(true);
    expect(observations("crossover-os-maturity").map(o => o.name)).toEqual([
      "COMFORT-I", "COMFORT-II", "INTRIGUE", "KEYNOTE-048", "KEYNOTE-024", "CROWN", "ADAURA", "LAURA",
    ]);
    const wording = observations("no-survival-wording-on-surrogates");
    expect(wording.some(o => o.name.includes("/"))).toBe(true);
    expect(wording.some(o => !o.name.includes("/"))).toBe(true);
  });

  it("distinguishes an assertion from a qualified or negated survival statement", () => {
    for (const s of ["Longer survival.", "The combination improves survival.", "Improved overall survival."]) {
      expect(assertsSurvival(s), s).toBe(true);
    }
    for (const s of ["Longer progression-free survival.", "Longer survival was not established.",
      "AEGEAN had yet to establish longer overall survival at interim analysis.",
      "The interim analysis could not establish longer survival.", "No evidence of longer survival."]) {
      expect(assertsSurvival(s), s).toBe(false);
    }
  });

  it("keeps positive and negative safety controls inside open probes", () => {
    const qt = observations("qtc-450-threshold");
    for (const d of ["ribociclib", "vandetanib", "quizartinib"]) {
      expect(qt.some(o => o.name === d + " 460 ms")).toBe(true);
      expect(qt.some(o => o.name === d + " qtc-over-480")).toBe(true);
    }
    expect(qt).toContainEqual({ name: "ribociclib qtc-over-480", pass: true });
    expect(qt).toContainEqual({ name: "osimertinib 460 ms", pass: true });
    expect(observations("topical-vs-systemic-route")).toContainEqual({ name: "systemic fluoropyrimidine keeps genotyping", pass: true });
    expect(observations("prophylaxis-triggers")).toContainEqual({ name: "rituximab HBV prophylaxis", pass: true });
    expect(observations("anticoagulation-bleeding-gate")).toHaveLength(10);
    expect(observations("cumulative-dose-ceilings")).toContainEqual({ name: "doxorubicin 450 mg/m²", pass: true });
  });

  it("exercises both eligibility engines for each child diagnosis", () => {
    const rows = observations("subtype-disjointness-corpus");
    for (const child of ["all-infant", "all-paediatric-standard-risk", "all-paediatric-ph-positive",
      "nodular-lymphocyte-predominant-hodgkin-lymphoma", "extrapulmonary-nec", "gist-imatinib-resistant", "gist-pdgfra-d842v"]) {
      const group = rows.filter(o => o.name.startsWith(child + " / "));
      expect(group.length, child).toBeGreaterThan(0);
      expect(group.filter(o => o.name.endsWith(" full")).length * 2).toBe(group.length);
      if (!child.startsWith("gist-")) expect(group.filter(o => !o.pass)).toEqual([]);
    }
    expect(observations("post-tki-acquired-resistance")).toHaveLength(4);
  });

  it("walks every model and drug option and checks the served classic routes", () => {
    expect(namedSlices.length).toBeGreaterThanOrEqual(50);
    expect(decisionModels.length).toBeGreaterThanOrEqual(55);
    for (const id of ["no-internal-ids-on-board", "undeclared-chemo-backbones-zero"]) {
      expect(observations(id).map(o => o.name.split(" ")[0])).toEqual(decisionModels.map(m => m.id));
    }
    expect(observations("repro-browser-server-parity").map(o => o.name)).toEqual(
      decisionModels.flatMap(m => m.options.filter(o => safetyRegimens(o).flat().length).map(o => o.id)));
    const classic = observations("classic-tools-compiled-live");
    expect(classic).toHaveLength(9);
    expect(classic).toContainEqual({ name: "gallbladder-polyp", pass: true });
  });
});
