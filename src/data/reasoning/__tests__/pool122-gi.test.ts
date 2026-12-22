import { describe, expect, it } from "vitest";
import { ALL_INPUTS } from "@/data";
import { backfillSpikeSources } from "../../../../scripts/spike-sources";
import { argumentGraph } from "@/data/reasoning";
import { reviewResultNumbers } from "@/lib/paper-result";
import { corpusYieldReport } from "@/lib/reasoning/ingestion-corpus";
import { pool122Results } from "../ingestion-backfill-pool122-gi-2026-12";

const owners = backfillSpikeSources["ingestion-backfill-pool122-gi-2026-12"];
const expected = [
  ["29449673", "PMC5877438", 8, "rectal-neoadjuvant"],
  ["33535552", "PMC7867111", 8, "incidental-gallbladder"],
  ["33918309", "PMC8038183", 6, "incidental-gallbladder"],
  ["35704792", "PMC9553376", 5, "pancreatic-first"],
] as const;

describe("Pool 122 GI full text", () => {
  const graph = argumentGraph();
  const report = corpusYieldReport();

  it("supplements the four existing publications and wires every result", () => {
    expect(Object.keys(pool122Results).sort()).toEqual(Object.keys(owners).sort());
    for (const [pmid, pmcid, count, slice] of expected) {
      const papers = ALL_INPUTS.filter(e => e.kind === "paper" && e.pmid === pmid);
      expect(papers, pmid).toHaveLength(1);
      const audit = report.papers.find(p => p.pmid === pmid);
      expect(audit, pmid).toMatchObject({
        resultsCount: count, boundCount: count, citedInClaimsCount: count, slices: [slice],
      });
      expect(audit?.score, pmid).toBeGreaterThanOrEqual(85);
      for (const row of pool122Results[pmid]) {
        if (!("id" in row && row.id && "cohort" in row && row.cohort && "context" in row && row.context)) {
          throw new Error("Missing result identity, cohort or context for " + pmid);
        }
        const id = row.id;
        expect(row.source).toMatchObject({ section: "full-text", url: "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/" });
        expect(row.context.text.trim()).not.toBe("");
        expect(reviewResultNumbers(row), id).toEqual({ missing: [], incompleteContext: [], conflicts: [] });
        expect(graph.results.get(id)).toEqual({ pmid, result: row });
        expect(graph.cohorts.has(row.cohort)).toBe(true);
        const claim = graph.claims.get(id + "-claim");
        const single = "groupBasis" in row && row.groupBasis === "single-group";
        expect(claim?.evidence).toMatchObject([{ result: id, direction: "supports",
          inference: single ? "single-arm" : "prognostic-association" }]);
        expect(graph.bindings.get(id)).toMatchObject({ endpoint: claim?.outcome?.endpoint, comparatorKind: single ? "none" : "observation" });
        const limit = graph.defeaters.find(d => "claim" in d.target && d.target.claim === claim?.id);
        expect(limit).toMatchObject({ basis: { result: id }, status: single ? "open" : "residual" });
        if (single) expect(limit?.statement).toMatch(/no concurrent control/i);
      }
    }
  });

  it("keeps the postoperative draw separate from the start of follow-up", () => {
    expect(graph.results.get("p122-tert-post-hr")?.result).toMatchObject({
      cohort: "p122-post-model", timeOrigin: "surgery", estimate: 4.55, adjustment: "adjusted",
      confidenceInterval: { lower: 1.48, upper: 13.95 }, hypothesisTest: { pValue: 0.0081 },
    });
    expect(graph.cohorts.get("p122-post-model")?.n).toBe(92);
    expect(graph.results.get("p122-tert-post-pfs-5y")?.result).toMatchObject({
      cohort: "p122-post", landmark: { value: 5, unit: "years" }, groups: [{ percent: 53.1 }, { percent: 90.6 }],
    });
  });

  it("retains the inconclusive T4 stratum and the inclusive staining threshold", () => {
    expect(graph.results.get("p122-ncdb-t4-n2")?.result).toMatchObject({
      referenceGroup: "N1", estimate: 0.857, confidenceInterval: { lower: 0.603, upper: 1.218 },
    });
    expect(graph.results.get("p122-heidelberg-tps")?.result).toMatchObject({
      group: "Tumour proportion score at least 10%", estimate: 9.404, timeOrigin: "not-stated",
    });
  });

  it("does not treat CAPS5 as independent confirmation of the pooled survival estimate", () => {
    expect(graph.cohortChain("p122-caps5-screen")).toEqual(["p122-caps5-screen", "p122-caps-screen", "p122-caps"]);
    expect(graph.results.get("p122-caps5-median")?.result).toMatchObject({ groups: [{ median: 3.84 }] });
    expect(graph.results.get("p122-caps-median")?.result).toMatchObject({ groups: [{ median: 9.8 }, { median: 1.5 }] });
    expect(graph.results.get("p122-caps-screen-5y")?.result).toMatchObject({
      timeOrigin: "diagnosis", landmark: { value: 5, unit: "years" }, groups: [{ percent: 73.3 }],
    });
  });
});
