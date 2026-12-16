import { expect, it } from "vitest";
import { compareYield, yieldChange } from "./yield-baseline";

it("compares the same paper from a wave snapshot or a saved paper audit in score points", () => {
  const change = compareYield("123", 81.4, { scores: { "123": 80.1, "124": 0 } });
  expect(change).toEqual({ baseScore: 80.1, delta: 1.3 });
  expect(yieldChange(change)).toContain("base 80.1  delta +1.3");
  expect(compareYield("123", 81.4, { pmid: "123", score: 80.1, items: [] })).toEqual(change);
  expect(yieldChange(compareYield("123", 72.2, { pmid: "123", score: 80.1 }))).toContain("delta -7.9");
});

it("distinguishes a measured zero from an unscored paper on either side", () => {
  expect(compareYield("1", 0, { scores: { "1": 0 } })).toEqual({ baseScore: 0, delta: 0 });
  expect(compareYield("1", 90, { pmid: "1", extracted: false })).toEqual({ baseScore: null, delta: null });
  expect(yieldChange(compareYield("1", 90, { scores: { "2": 44 } }))).toContain("base unscored  delta n/a");
  expect(compareYield("1", undefined, { pmid: "1", score: 20 })).toEqual({ baseScore: 20, delta: null });
});

it("rejects another paper, a summary or an invalid score as a baseline", () => {
  expect(() => compareYield("1", 50, { pmid: "2", score: 42 })).toThrow("expected 1");
  for (const input of [{ corpusScore: 90 }, { pmid: "1", score: 101 }, { scores: { "1": "90" } }]) {
    expect(() => compareYield("1", 50, input)).toThrow();
  }
});
