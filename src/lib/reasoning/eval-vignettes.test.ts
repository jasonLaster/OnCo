import { testMeasurement } from "../../../scripts/evals/test-report";
import { describe, expect, it } from "vitest";
import { decisionModels, namedSlices } from "@/data/reasoning";
import { runVignetteEval, vignetteCategories, type Category } from "./eval-vignettes";

const recordResult = testMeasurement("vignettes");
const results = runVignetteEval();
recordResult({ results });
const floors: Record<Category, number> = { missing: 10, boundaries: 10, comparisons: 8, sequencing: 8, journeys: 6 };

describe("Clinical vignette and tumour-board benchmark", () => {
  it("exercises all registered decisions across all 29 slices", () => {
    const covered = new Set(results.flatMap(r => r.models));
    expect(covered).toEqual(new Set(decisionModels.map(m => m.id)));
    expect(covered.size).toBeGreaterThanOrEqual(30);
    expect(namedSlices.length).toBeGreaterThanOrEqual(29);
    // Storage slices (ingestion pools that only supply cohorts) make no claim and register no decision.
    for (const [name, slice] of namedSlices.filter(([, s]) => s.claims?.length)) {
      expect(slice.decisions?.some(d => covered.has(d.id)), name).toBe(true);
    }
    expect(new Set(results.map(r => r.id)).size).toBe(results.length);
  });

  for (const category of Object.keys(floors) as Category[]) {
    it(`covers ${category} with full browser parity accounting at each visit`, () => {
      const cases = vignetteCategories[category];
      expect(cases.length).toBeGreaterThanOrEqual(floors[category]);
      for (const [id, , ...episodes] of cases) {
        const result = results.find(r => r.id === id)!;
        const expected = episodes.reduce((sum, e) => sum + e.visits.length * decisionModels.find(m => m.id === e.model)!.options.length, 0);
        expect(result.checks.filter(c => c.label.includes(" lite ")), id).toHaveLength(expected);
        expect(expected).toBeGreaterThan(0);
        expect(result.checks.length, id).toBeGreaterThan(expected);
        if (category === "journeys") {
          expect(new Set(result.models).size, id).toBeGreaterThanOrEqual(2);
          expect(episodes.every(e => e.visits.every(v => v.select?.length)), id).toBe(true);
        }
      }
    });
  }

  // A diagnostic is a failed check, including in the per-case pass rate.
  // Permit only the precise known discrepancies, never require them to persist.
  for (const r of results) {
    it(`${r.category} / ${r.id} — ${r.question}`, () => {
      const failures = r.checks.filter(c => !c.passed);
      expect(r.passed).toBe(failures.length === 0);
      expect(failures).toEqual([]);
    });
  }
});
