import { describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { reviewResultNumbers } from "@/lib/paper-result";
import { corpusYieldReport } from "@/lib/reasoning/ingestion-corpus";
import { REASONING_SOURCE_PMIDS } from "../../../../scripts/spike-sources";

const papers = [
  ["28885612", "PMC5709754", 4],
  ["32055000", "PMC7214244", 10],
  ["34310745", "PMC9290945", 6],
  ["40353795", "PMC12068320", 3],
] as const;

describe("Pool 116 haematology full texts", () => {
  const graph = argumentGraph();
  const rows = [...graph.results].filter(([id]) => id.startsWith("p116-"));

  it("registers only these papers and cites every new result", () => {
    const ids = papers.map(([pmid]) => pmid);
    expect(REASONING_SOURCE_PMIDS["ingestion-backfill-pool116-heme-2026-12"]).toEqual(ids);
    expect([...new Set(rows.map(([, row]) => row.pmid))].sort()).toEqual(ids);
    const report = corpusYieldReport();
    for (const [pmid, pmcid, count] of papers) {
      const score = report.papers.find(p => p.pmid === pmid);
      expect(score?.score, pmid).toBeGreaterThanOrEqual(85);
      const matches = rows.filter(([, row]) => row.pmid === pmid);
      expect(matches, pmid).toHaveLength(count);
      for (const [id, { result }] of matches) {
        expect(result.source, id).toMatchObject({ section: "full-text", url: `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/` });
        expect(result.source.text.trim().length, id).toBeGreaterThan(0);
        expect("context" in result && result.context?.text.trim(), id).toBeTruthy();
        expect(reviewResultNumbers(result), id).toEqual({ missing: [], incompleteContext: [], conflicts: [] });
        expect("cohort" in result && result.cohort && graph.cohorts.has(result.cohort), id).toBe(true);
        const claim = graph.claims.get(id);
        expect(graph.bindings.get(id), id).toMatchObject({ result: id, endpoint: claim?.outcome?.endpoint });
        expect(claim?.evidence, id).toEqual([expect.objectContaining({
          result: id, direction: "supports", inference: pmid === "40353795" ? "rate-description" : "single-arm",
        })]);
        expect(graph.defeatersOn(id), id).toContainEqual(expect.objectContaining({
          id: id + "-no-control", status: "open", basis: { result: id }, target: { claim: id },
        }));
      }
    }
  });

  it("separates enrolment, infusion, response conversion and severe toxicity", () => {
    const result = (key: string) => graph.results.get("p116-" + key)?.result;
    expect(result("juliet-infused")).toMatchObject({ kind: "observed-proportion", groups: [{ numerator: 115, denominator: 167 }] });
    expect(result("juliet-conversion")).toMatchObject({ cohort: "p116-juliet-pr", groups: [{ numerator: 15, denominator: 28 }] });
    expect(result("zuma-conversion")).toMatchObject({ cohort: "p116-zuma-pr", groups: [{ numerator: 11, denominator: 33 }] });
    expect(result("zuma-ongoing")).toMatchObject({
      kind: "observed-proportion", groups: [{ numerator: 39, denominator: 101 }], followUp: { statistic: "median", value: 27.1 },
    });
    expect(result("juliet-crs")).toMatchObject({ adverseEventGrade: { minimum: 3, maximum: 4 }, groups: [{ percent: 22 }] });
    expect(result("lcar-mrd")).toMatchObject({ cohort: "p24-heme-legend-treated", groups: [{ numerator: 36, denominator: 57 }] });
  });

  it("keeps agreement at specimen level and preserves the two intervals", () => {
    for (const [key, percent, lower, upper] of [["positive", 90.62, 74.98, 98.02], ["negative", 77.78, 52.73, 93.59]] as const) {
      expect(graph.results.get("p116-phased-" + key)?.result).toMatchObject({
        kind: "reported-percentage", analysisUnit: "specimens", clustering: { within: "patients", count: 19 },
        groups: [{ percent, confidenceInterval: { levelPercent: 95, lower, upper } }],
      });
    }
  });
});
