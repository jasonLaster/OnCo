import { describe, expect, it } from "vitest";
import { graph } from "./graph";
import { PaperResultSchema } from "./paper-result";
import { paperResults } from "../data/paper-results";

describe("publication results", () => {
  it("preserves each reviewed result in the graph", () => {
    const papers = graph().kind("paper");
    for (const [pmid, results] of Object.entries(paperResults)) {
      expect(papers.find(p => p.pmid === pmid)?.reportedResults).toEqual(results);
    }
  });

  it("rejects impossible counts and count fields on model estimates", () => {
    const invalid = { group: "Treatment", numerator: 3, denominator: 2 };
    expect(PaperResultSchema.safeParse({ ...paperResults["32966830"][0], groups: [invalid] }).success).toBe(false);
    expect(PaperResultSchema.safeParse({
      ...paperResults["32053137"][0], groups: [{ ...invalid, estimatedPercent: 60 }],
    }).success).toBe(false);
  });

  it("keeps the two co-primary significance decisions distinct", () => {
    const decisions = paperResults["32966830"].map(r =>
      r.kind === "observed-proportion" && r.hypothesisTest &&
      r.hypothesisTest.pValue < r.hypothesisTest.prespecifiedAlpha);
    expect(decisions).toEqual([true, false]);
  });
});
