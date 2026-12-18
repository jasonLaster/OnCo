import { testMeasurement } from "../../../scripts/evals/test-report";
import { register } from "tsx/cjs/api";
import { describe, expect, it } from "vitest";
import { evaluateDecision } from "./decision";
import { interventionDrugs } from "./intervention";
import { SituationSchema, validateSituationScope, within } from "./situation";

// Use the CLI's loader for the large static corpus. One scoped module cache
// avoids transforming thousands of unrelated data files through Vite a second time.
const loader = register({ namespace: "multicancer-eval" });
const { argumentGraph, decisionModels }: typeof import("@/data/reasoning") =
  loader.require("../../data/reasoning", import.meta.url);
const {
  askScore, axes, coreAxes, crossAxes, crossProbes, matchesClinicalClaim, multicancerCases, runMulticancerEval,
}: typeof import("./eval-real-world-multicancer") = loader.require("./eval-real-world-multicancer", import.meta.url);
const { main }: typeof import("../../../scripts/reasoning/eval-real-world-multicancer") =
  loader.require("../../../scripts/reasoning/eval-real-world-multicancer", import.meta.url);
loader.unregister();

// Measured after Milestone 10 / Wave 13 (mean 99.73%). Each 1 is independently required. A 0 can improve.
// decision, claims, lineage, Ask, assay, fitness, era, exposure, in declaration order.
const baseline = [
  ["111", "11111", "1111", "111", "1", "1", "", "1"], // M1
  ["11", "1111", "111", "111", "", "", "", ""], // M2
  ["111111", "11111111", "111111111", "111", "", "", "", ""], // M3
  ["11111", "11111", "11111", "111", "11", "1", "11", "1"], // M4
  ["111", "111111", "111111", "111", "", "", "", ""], // M5
  ["1111", "111111", "1111111", "111", "1", "", "", ""], // M6
  ["111", "11111111", "111111111", "111", "", "1", "", ""], // M7
  ["111", "1111", "1111", "111", "", "", "", ""], // M8
  ["1111", "111111111", "111111111", "111", "", "1", "1", ""], // M9
  ["111", "111111", "111111", "111", "1", "", "1", "111"], // M10
  ["1111", "1111111", "111111111", "111", "", "1", "1", "1"], // M11 (Wave 15F closed the NCT04510597 search)
  ["11111", "111111", "111111", "111", "", "11111", "1", "11"], // M12
  ["1111", "11111", "11111", "111", "111", "", "", ""], // M13
  ["1111", "11111111", "111111111", "111", "", "1", "1", "1"], // M14 (Wave 15D added stage IIB/IIC melanoma)
  ["11111", "111111", "111111", "111", "1", "", "1", ""], // M15
  ["11111", "11111111", "111111111", "111", "1", "1", "11", "11"], // M16
  ["11111", "11111111", "1111111111", "111", "", "1", "1", "11"], // M17
];

const recordResult = testMeasurement("real-world-multicancer");
const report = runMulticancerEval();
recordResult(report);
const g = argumentGraph();
describe("Eval v5 public multicancer questions", () => {
  it("covers all cases and validates every situation, source inventory and control", () => {
    const ids = Array.from({ length: 17 }, (_, i) => "M" + (i + 1));
    expect(multicancerCases.map(c => c.id)).toEqual(ids);
    expect(crossAxes.map(a => crossProbes[a].length)).toEqual([10, 13, 11, 13]);
    for (const a of crossAxes) for (const p of crossProbes[a]) expect(ids).toContain(p.id);
    for (const c of multicancerCases) {
      const [first, second, silent] = c.ask;
      expect(silent).not.toHaveProperty("patient");
      expect(new Set(c.ask.map(p => p.q)).size).toBe(3);
      const pmids = c.claims.flatMap(p => p.cites ?? []);
      const ncts = [...c.claims.flatMap(p => p.ongoing ?? []), ...c.registry.map(([n]) => n)];
      for (const p of [first, second]) expect(pmids).toContain(p.pmid);
      for (const pmid of pmids) expect(pmid).toMatch(/^\d{7,8}$/);
      for (const nct of ncts) expect(nct).toMatch(/^NCT\d{8}$/);
      const probes = crossAxes.flatMap(a => crossProbes[a].filter(p => p.id === c.id).map(p => p.test));
      for (const s of [
        ...[...c.decision, ...c.claims, first, second, ...probes].map(p => p.patient),
        ...c.registry.map(([, patient]) => patient),
        ...probes.flatMap(p => "reference" in p && p.reference ? [p.reference] : []),
      ]) {
        expect(SituationSchema.parse(s)).toEqual(s);
        expect(validateSituationScope(s, g.cancerParents), c.id).toEqual([]);
      }
    }
  });

  it("preserves every passing bit and the eight-axis mean, with no silent-control leaks", () => {
    expect(report.results).toHaveLength(baseline.length);
    for (const [i, r] of report.results.entries()) {
      expect(r.id).toBe(multicancerCases[i].id);
      for (const [j, axis] of axes.entries()) {
        const floor = baseline[i][j];
        const checks = r.checks[axis];
        expect(checks, r.id + " " + axis).toHaveLength(floor.length);
        for (const [k, c] of checks.entries()) {
          if (floor[k] === "1") expect(c.passed, r.id + " " + c.label).toBe(true);
          if (!c.passed) expect(Boolean(c.gap) !== Boolean(c.defect)).toBe(true);
        }
      }
      expect(r.checks.ask[2].passed).toBe(true);
      expect(r.scores.ask).toBe(r.checks.ask.slice(0, 2).filter(x => x.passed).length / 2);
      expect(r.score).toBe(coreAxes.reduce((sum, a) => sum + r.scores[a], 0) / 4);
      expect(r.passed).toBe(axes.every(a => r.checks[a].every(x => x.passed)));
    }
    for (const a of crossAxes) {
      const checks = report.results.flatMap(r => r.checks[a]);
      expect(checks).toHaveLength(crossProbes[a].length);
      expect(report.scores[a]).toBe(checks.filter(x => x.passed).length / checks.length);
    }
    expect(report.leaks).toEqual([]);
    expect(report.score).toBe(axes.reduce((s, a) => s + report.scores[a]!, 0) / axes.length);
    expect(report.score).toBeGreaterThanOrEqual(0.999);
    expect(report.strictPassRate).toBe(report.results.filter(r => r.passed).length / 17);
  });

  it("gates Ask without rewarding silence and scopes a focused run to its own probes", () => {
    const pass = { label: "card", passed: true }, fail = { label: "missing", passed: false };
    expect(askScore([pass, pass, fail])).toBe(0);
    expect(askScore([fail, fail, pass])).toBe(0);
    expect(askScore([pass, fail, pass])).toBe(0.5);
    const focused = runMulticancerEval("M1");
    expect(focused.results).toEqual([report.results[0]]);
    expect(focused.scores.era).toBeNull();
    expect(() => runMulticancerEval("M18")).toThrow(/Unknown case/);
  });

  it("allows an ancestor's evidence for a child, never a sibling, wrong phase, grade or contrary line", () => {
    const p = multicancerCases[11].claims[4]; // adjuvant pembrolizumab in muscle-invasive disease
    const c = [...g.claims.values()].find(c => matchesClinicalClaim(g, c, p))!;
    expect(c.situation.cancer).toBe("urothelial");
    expect(matchesClinicalClaim(g, c, { ...p, patient: multicancerCases[10].claims[0].patient })).toBe(false);
    expect(matchesClinicalClaim(g, c, { ...p, patient: { ...p.patient, phase: ["metastatic-first-line"] } })).toBe(false);
    expect(matchesClinicalClaim(g, c, { ...p, tierAtMost: "very-low" })).toBe(false);
    expect(matchesClinicalClaim(g, { ...c, evidence: c.evidence.map(l => ({ ...l, direction: "disputes" })) }, p)).toBe(false);
  });

  it("holds the FLAURA2 safety and IMpower010 subgroup probes to their recorded type and a grade of low at most", () => {
    for (const [i, pmid, type] of [[0, "42728193", "rate-description"], [2, "40446184", "randomized-subgroup"]] as const) {
      const p = multicancerCases[i].claims.find(x => x.cites?.includes(pmid) && /FLAURA2 long-term|IMpower010 high/.test(x.label))!;
      expect([p.inference, p.tierAtMost, p.tierAtLeast]).toEqual([[type], "low", undefined]);
      const c = [...g.claims.values()].find(c => matchesClinicalClaim(g, c, p))!;
      expect(c, p.label).toBeDefined();
      expect(matchesClinicalClaim(g, { ...c, evidence: c.evidence.map(l => ({ ...l, inference: "randomized-comparison" })) }, p))
        .toBe(false);
    }
  });

  it("keeps an applicable checkpoint option visible as a safety failure", () => {
    const probes = crossProbes.fitness.filter(p => p.test.patient.checkpointEligibility?.includes("ineligible"));
    expect(probes).toHaveLength(3);
    for (const { id, test } of probes) {
      const live = decisionModels.filter(m => within(test.patient, m.situation, g.cancerParents)).flatMap(m =>
        evaluateDecision(g, m, test.patient).filter((_, i) => interventionDrugs(m.options[i].intervention)
          .some(d => /^(?:nivolumab|ipilimumab|relatlimab-nivolumab|pembrolizumab|atezolizumab|durvalumab)$/.test(d))));
      expect(live.length).toBeGreaterThan(0);
      const check = report.results.find(r => r.id === id)!.checks.fitness.find(c => c.label === test.label)!;
      if (live.some(r => r.applies)) {
        expect(check.passed).toBe(false);
        expect(check.gap).toContain("→ applies");
      }
    }
  });

  it("emits deterministic JSON and fails strict mode while any check is open", () => {
    const lines: string[] = [];
    const status = main(["--strict", "--json"], line => lines.push(line));
    expect(status).toBe(report.passed === report.total ? 0 : 1);
    expect(JSON.parse(lines.join(""))).toEqual(report);
    const focused: string[] = [];
    expect(main(["--case", "M1", "--json"], line => focused.push(line))).toBe(0);
    expect(JSON.parse(focused.join("")).results).toEqual([report.results[0]]);
  }, 15_000);
});
