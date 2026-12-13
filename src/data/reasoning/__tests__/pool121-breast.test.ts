import { describe, expect, it } from "vitest";
import { argumentData, citableResults } from "@/data/reasoning";
import { paperResults } from "@/data/paper-results";
import { reviewResultNumbers } from "@/lib/paper-result";
import { corpusYieldReport } from "@/lib/reasoning/ingestion-corpus";

const expected = [
  ["42545411", "PMC13630848", 4],
  ["40421023", "PMC12104239", 5],
  ["29310602", "PMC5759886", 6],
  ["40596034", "PMC12215188", 7],
] as const;
const results = [...citableResults()].filter(([id]) => id.startsWith("p121-"));
const byId = new Map(results);

describe("Pool 121 breast oncology", () => {
  it("connects each full-text finding to its paper, cohort, claim and open clinical limitation", () => {
    expect(results).toHaveLength(22);
    for (const [pmid, pmcid, count] of expected) {
      const rows = results.filter(([, cited]) => cited.pmid === pmid);
      expect(rows, pmid).toHaveLength(count);
      for (const [id, { result }] of rows) {
        expect(result.source, id).toMatchObject({ section: "full-text", url: `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/` });
        expect(result.source.location, id).toBeTruthy();
        expect("context" in result && result.context?.text, id).toBeTruthy();
        expect(reviewResultNumbers(result), id).toEqual({ missing: [], incompleteContext: [], conflicts: [] });
        expect("cohort" in result && argumentData.cohorts.some(c => c.id === result.cohort), id).toBe(true);
        const binding = argumentData.bindings.find(b => b.result === id);
        expect(binding?.population, id).toMatchObject({ cancer: "breast-cancer" });
        const claim = argumentData.claims.find(c => c.id === id);
        expect(claim?.outcome?.endpoint, id).toBe(binding?.endpoint);
        expect(claim?.evidence, id).toMatchObject([{ result: id, direction: "supports" }]);
        expect(argumentData.defeaters.find(d => d.id === id + "-no-control"), id).toMatchObject({
          target: { claim: id }, basis: { result: id }, status: "open", kind: "undercutting",
        });
      }
    }
  });

  it("retains age order and cites the original triple-negative row just once", () => {
    const rows = paperResults["42545411"].filter(r => "endpoint" in r && r.endpoint === "Mastectomy within triple-negative breast cancer");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: "p121-mastectomy-tn", groups: [{ percent: 60.3 }, { percent: 47.4 }] });
    expect(byId.get("p121-mastectomy-hr")?.result).toMatchObject({ hypothesisTest: { relation: "less-than", pValue: 0.001 } });
  });

  it("distinguishes unadjusted and adjusted odds of non-response from observed progression", () => {
    expect(byId.get("p121-plr-crude")?.result).toMatchObject({ adjustment: "unadjusted", estimate: 5.25 });
    expect(byId.get("p121-plr-adjusted")?.result).toMatchObject({ adjustment: "adjusted", estimate: 5.95 });
    expect(byId.get("p121-progression")?.result).toMatchObject({
      kind: "observed-proportion", groupBasis: "single-group", groups: [{ numerator: 13, denominator: 112 }],
    });
  });

  it("keeps the second mortality model and the SEER training cohort distinct", () => {
    expect(byId.get("p121-os-pn3")?.result).toMatchObject({
      cohort: "p121-sardinia", endpoint: "Overall survival", timeOrigin: "diagnosis", estimate: 3.18, referenceGroup: "pN0",
    });
    expect(byId.get("p121-css-no-remission")?.result).toMatchObject({
      cohort: "seer-response-os-cohort", endpoint: "Cancer-specific survival", timeOrigin: "diagnosis", estimate: 6.44,
      groupBasis: "observed-outcome", hypothesisTest: { relation: "less-than", pValue: 0.001 },
    });
  });

  it("meets the yield floor for each publication", () => {
    const report = corpusYieldReport();
    for (const [pmid] of expected) {
      expect(report.papers.find(p => p.pmid === pmid)?.score, pmid).toBeGreaterThanOrEqual(85);
    }
  });
});
