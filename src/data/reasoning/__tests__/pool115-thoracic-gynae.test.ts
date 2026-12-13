import { describe, expect, it } from "vitest";
import { REASONING_SOURCES } from "../../../../scripts/spike-sources";
import { argumentGraph } from "@/data/reasoning";
import { paperResults } from "@/data/paper-results";
import { graph } from "@/lib/graph";
import { reviewResultNumbers } from "@/lib/paper-result";
import { corpusYieldReport } from "@/lib/reasoning/ingestion-corpus";

const sources = REASONING_SOURCES["ingestion-backfill-pool115-thoracic-gynae-2026-12"];
const expected = [
  ["37046096", "PMC10115649", 9],
  ["29216356", "PMC5889041", 6],
  ["41778185", "PMC12950885", 2],
  ["40847388", "PMC12374289", 3],
] as const;

describe("Pool 115 full-text extractions", () => {
  it("links each verified estimate to its paper, cohort, binding, claim and clinical limitation", () => {
    const g = argumentGraph();
    const report = corpusYieldReport();
    expect(Object.keys(sources)).toHaveLength(expected.length);
    for (const [pmid, pmcid, count] of expected) {
      expect(sources[pmid]).toBe(pmcid);
      const rows = paperResults[pmid];
      expect(rows).toHaveLength(count);
      expect(graph().kind("paper").find(p => p.pmid === pmid)?.reportedResults).toEqual(rows);
      const audit = report.papers.find(p => p.pmid === pmid);
      expect(audit?.score, pmid).toBeGreaterThanOrEqual(85);
      expect(audit?.citedInClaimsCount).toBe(count);
      for (const row of rows) {
        if (!("endpoint" in row) || !row.id || !row.cohort) throw new Error("Incomplete result for " + pmid);
        const id = row.id;
        expect(g.results.get(id)?.pmid).toBe(pmid);
        expect(g.cohorts.has(row.cohort)).toBe(true);
        expect(row.source).toMatchObject({ section: "full-text", url: "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/" });
        expect(row.source.text).toBeTruthy();
        expect(row.context?.text).toBeTruthy();
        expect(reviewResultNumbers(row), id).toEqual({ missing: [], incompleteContext: [], conflicts: [] });
        const claim = g.claims.get(id + "-claim");
        expect(claim?.evidence).toContainEqual(expect.objectContaining({ result: id, direction: "supports" }));
        expect(g.bindings.get(id)).toMatchObject({ endpoint: claim?.outcome?.endpoint, population: claim?.situation });
        const limit = g.defeaters.find(d => "claim" in d.target && d.target.claim === claim?.id);
        expect(limit?.basis).toEqual({ result: id });
        if (row.groupBasis === "single-group") {
          expect(g.bindings.get(id)?.comparatorKind).toBe("none");
          expect(limit?.status).toBe("open");
          expect(limit?.statement).toMatch(/no concurrent control/i);
        }
      }
    }
  });

  it("uses the printed tissue-positive denominator for both assays in each paired comparison", () => {
    const rows = paperResults["29216356"];
    const counts = rows.map(row => {
      if (row.kind !== "reported-percentage") throw new Error("Expected paired sensitivity");
      expect(row.groupBasis).toBe("repeated-measurement");
      expect(row.groups.map(g => g.denominator)).toEqual([row.nAnalysed, row.nAnalysed]);
      for (const g of row.groups) expect(row.source.text).toContain(g.numerator + "/" + g.denominator);
      return [row.nAnalysed, ...row.groups.map(g => g.numerator)];
    });
    expect(counts).toEqual([[54, 53, 44], [49, 44, 41], [48, 39, 28], [38, 23, 20], [19, 14, 5], [16, 5, 3]]);
  });

  it("distinguishes registration, diagnosis and waiting time from a survival landmark", () => {
    for (const r of paperResults["37046096"]) expect(r).toMatchObject({ kind: "relative-effect", timeOrigin: "registration" });
    expect(paperResults["41778185"]).toMatchObject([
      { kind: "relative-effect", timeOrigin: "diagnosis", estimate: 0.85 },
      { kind: "continuous-summary", measureUnit: "days", groups: [{ summary: { value: 162 } }, { summary: { value: 62 } }],
        sourceConflict: { location: "Table 1" } },
    ]);
  });
});
