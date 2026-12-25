import { expect, it } from "vitest";
import { graph } from "./graph";
import type { Trial } from "./schema";

/** Outcomes with the primary endpoints first, otherwise in the order recorded. */
const primaryFirst = (t: Trial) => [...t.outcomes].sort((a, b) => Number(!!b.primary) - Number(!!a.primary));

it("records distinct, denominator-specific AZUR-1 interim results", () => {
  const trial = graph().get("azur-1");
  if (trial?.kind !== "trial") throw new Error("Missing AZUR-1");
  expect(trial.enrolled).toBe(154);
  const outcomes = primaryFirst(trial);
  expect(outcomes).toHaveLength(2);
  const [primary, investigator] = outcomes;
  expect(primary.primary).toBe(true);
  expect(primary.endpoint).toContain("independent central review");
  expect(primary.arms[0]).toMatchObject({ n: 116, value: 47 });
  expect(primary.arms[0].note).toContain("54 of 116");
  expect(primary.arms[0].note).toContain("95% CI 37% to 56%");
  expect(primary.arms[0].note).toContain("38 additional patients");
  expect(primary.source).toContain("761174s015lbl.pdf");
  expect(investigator.primary).not.toBe(true);
  expect(investigator.arms[0]).toMatchObject({ n: 144, value: 68 });
  expect(investigator.arms[0].note).toContain("98 of 144");
  expect(investigator.arms[0].note).toContain("95% CI 60% to 76%");
});

it("keeps the two ATOMIC treatment phases distinct and its headline figures", () => {
  const trial = graph().get("atomic");
  if (trial?.kind !== "trial") throw new Error("Missing ATOMIC");
  const sequence = "mFOLFOX6 + atezolizumab for 6 months, then atezolizumab alone for 6 months";
  expect(trial.setting).toContain(sequence);
  expect(trial.tldr).toContain("recurrence or death");
  const [outcome] = primaryFirst(trial);
  expect(outcome.hr).toBe(0.5);
  expect(outcome.arms.map(({ n, value }) => [n, value])).toEqual([[355, 86.3], [357, 76.2]]);
});
