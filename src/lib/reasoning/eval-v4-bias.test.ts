import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { REPORTED_ONLY_DOUBTS } from "./argument";
import { runV4BiasEval, V4_BIAS_PROBE_IDS } from "./eval-v4-bias";

const SLOW_MS = Number(process.env.SLOW_TEST_MS ?? 120_000);

describe("Eval v4, Axis A: methodological and statistical bias", () => {
  it("passes all ten probes, every assertion inside each", () => {
    const report = runV4BiasEval();
    expect(report.checks.map(c => c.id)).toEqual([...V4_BIAS_PROBE_IDS]);
    for (const c of report.checks) {
      expect(c.passed, `${c.id}: ${c.detail}`).toBe(true);
      expect(c.assertions.passed, c.id).toBe(c.assertions.total);
      expect(c.assertions.total, c.id).toBeGreaterThan(5);
    }
    expect(report.passed).toBe(10);
  }, SLOW_MS);

  it("reports every Axis A doubt as advisory, so nothing new is owed", () => {
    const g = argumentGraph();
    const kinds = new Set<string>();
    for (const c of g.claims.values()) for (const d of g.doubts(c)) {
      const name = d.key.split("/").slice(2).join("/");
      if (!REPORTED_ONLY_DOUBTS.has(name)) continue;
      kinds.add(name);
      expect(d.advisory, d.key).toBe(true);
    }
    // The corpus exercises most of them; a kind that disappears entirely is a regression worth seeing.
    for (const k of ["ni-margin", "level", "interaction", "interaction-untested", "immortal-time", "model-based", "surrogate", "unblinded-assessment"]) expect(kinds.has(k), k).toBe(true);
  }, SLOW_MS);

  it("never calls an option supported without comparative support at moderate or better", () => {
    const g = argumentGraph();
    for (const m of decisionModels) for (const o of g.compareOptions(m, m.situation).options) {
      if (o.verdict === "supported") expect(["high", "moderate"], `${m.id}/${o.id}`).toContain(o.strongestComparative);
    }
  }, SLOW_MS);
});
