import { describe, expect, it } from "vitest";
import { runReasoningEval } from "./eval";

describe("reasoning benchmark diagnostics", () => {
  it("scores and times only requested checks, once each", () => {
    const events: Array<{ id: string; passed?: boolean; elapsedMs?: number }> = [];
    const only = ["sit-lattice", "pat-drug-os-safety"];
    const report = runReasoningEval({
      only: [...only, only[0]],
      onProgress: (id, result) => events.push({ id, ...result }),
    });
    expect(report.selectedChecks).toEqual(only);
    expect(report.checks.map(c => c.id)).toEqual(only);
    expect(report.axes.map(a => [a.axis, a.total])).toEqual([["adversarial", 1], ["patterns", 1]]);
    expect(report.compositePct).toBe(report.checks.filter(c => c.passed).length * 50);
    expect(events).toEqual(report.checks.flatMap(({ id, passed }) => [
      { id }, { id, passed, elapsedMs: expect.any(Number) },
    ]));
  });

  it("rejects empty and partially unknown selections", () => {
    expect(() => runReasoningEval({ only: [] })).toThrow(/nonempty/);
    expect(() => runReasoningEval({ only: ["sit-lattice", "typo"] })).toThrow(/Unknown reasoning checks: typo/);
  });
});
