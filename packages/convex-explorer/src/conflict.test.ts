import { describe, expect, it } from "vitest";
import { classifyConflict, diffTokens } from "./conflict";

const changed = (tokens: { text: string; changed: boolean }[] | undefined) =>
  (tokens ?? []).filter(t => t.changed).map(t => t.text);

describe("typed source conflicts", () => {
  it("prefers the stored kind", () => {
    expect(classifyConflict("HR 0.72", "HR 0.75", "", "analysis-set")).toBe("Analysis set");
    expect(classifyConflict("HR 0.72", "HR 0.75", "", "p_value")).toBe("P value");
  });
  it("recognises rounding, p-values, estimates, analysis sets and definitions", () => {
    expect(classifyConflict("pCR was 64.8%", "pCR was 65%")).toBe("Rounding");
    expect(classifyConflict("HR 0.63, p = 0.03", "HR 0.63, p = 0.04")).toBe("P value");
    expect(classifyConflict("HR 0.72 (95% CI 0.5-0.9)", "HR 0.75 (95% CI 0.5-0.9)")).toBe("Estimate");
    expect(
      classifyConflict(
        "Of the 610 randomly assigned patients, 25 withdrew consent before starting treatment.",
        "585 were randomly assigned to treatment.",
        "The body distinguishes all randomised women from those who started treatment.",
      ),
    ).toBe("Analysis set");
    expect(classifyConflict("Response by RECIST", "Response by iRECIST", "The two use different response criteria.")).toBe(
      "Definition",
    );
  });
});

describe("token-level conflict diff", () => {
  it("marks whole differing numbers and words on each side", () => {
    const diff = diffTokens("The abstract reports 35.7% of 112 patients.", "The body reports 35.8% of 112 patients.");
    expect(changed(diff?.a)).toEqual(["abstract", "35.7%"]);
    expect(changed(diff?.b)).toEqual(["body", "35.8%"]);
    expect(diff?.a.map(t => t.text).join("")).toBe("The abstract reports 35.7% of 112 patients.");
  });
  it("merges a changed phrase into one highlight and leaves identical quotes unmarked", () => {
    const diff = diffTokens("25 withdrew consent before starting treatment", "25 were randomly assigned");
    expect(changed(diff?.b)).toEqual(["were randomly assigned"]);
    expect(changed(diffTokens("same text", "same text")?.a)).toEqual([]);
    expect(diffTokens("", "x")).toBeNull();
  });
});
