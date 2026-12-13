import { describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { paperResults } from "@/data/paper-results";
import { reviewResultNumbers } from "@/lib/paper-result";
import { corpusYieldInputs } from "@/lib/reasoning/ingestion-corpus";
import { auditYield } from "@/lib/reasoning/ingestion-yield";
import { REASONING_SOURCES } from "../../../../scripts/spike-sources";

const sources = REASONING_SOURCES["ingestion-backfill-pool120-unread-rcts-2026-12"];
// Original results first, then reviewed additions from the registry.
const counts: Record<keyof typeof sources, number> = { "34600602": 6 + 23, "37080223": 6, "33592176": 5 + 13, "27979383": 7 + 25 };
const g = argumentGraph();
const result = (id: string) => g.results.get("p120-" + id)?.result;

describe("Pool 120 full-text randomised trials", () => {
  it("removes exactly these four RCTs from the trial backlog and wires every result", () => {
    expect(paperResults["34600602"].filter(r => "id" in r && r.id?.startsWith("p120-acis-"))).toHaveLength(6);
    const inputs = corpusYieldInputs();
    const after = auditYield(inputs);
    const without = { ...inputs.paperResults };
    for (const pmid of Object.keys(sources)) delete without[pmid];
    const before = auditYield({ ...inputs, paperResults: without });
    const unread = new Set(after.unextractedTrialPapers.map(p => p.pmid));
    const removed = before.unextractedTrialPapers.filter(p => !unread.has(p.pmid));
    expect(removed.map(p => p.pmid).sort()).toEqual(Object.keys(sources).sort());
    expect(removed.every(p => p.paperType === "rct")).toBe(true);
    for (const pmid of Object.keys(sources) as (keyof typeof sources)[]) {
      const n = counts[pmid];
      const paper = after.papers.find(p => p.pmid === pmid);
      expect(paper).toMatchObject({ resultsCount: n, citableCount: n, boundCount: n, citedInClaimsCount: n });
      expect(paper?.score, pmid).toBeGreaterThanOrEqual(85);
      for (const row of paperResults[pmid]) {
        if (!("id" in row && row.id && "context" in row && row.context)) throw new Error("Missing id or context for " + pmid);
        const id = row.id;
        expect(g.results.get(id)?.pmid).toBe(pmid);
        expect(row.source).toMatchObject({ section: "full-text", url: "https://pmc.ncbi.nlm.nih.gov/articles/" + sources[pmid] + "/" });
        expect(row.context.text).not.toBe(row.source.text);
        expect(reviewResultNumbers(row), id).toEqual({ missing: [], incompleteContext: [], conflicts: [] });
        expect(g.bindings.get(id)?.comparatorKind).toBe("active");
        const claim = [...g.claims.values()].find(c => c.evidence.some(l => l.result === id));
        expect(claim?.outcome?.endpoint).toBe(g.bindings.get(id)?.endpoint);
        expect(g.defeatersOn(claim!.id).length, id).toBeGreaterThan(0);
      }
    }
  });

  it("keeps the ACIS update on the same cohort and separates progression from death", () => {
    expect(g.supersededBy("p120-acis-rpfs-primary")).toBe("p120-acis-rpfs-updated");
    expect(result("acis-rpfs-updated")).toMatchObject({ estimate: 0.70, nEvents: 587, hypothesisTest: { relation: "less-than" } });
    expect(result("acis-os")).toMatchObject({ estimate: 0.95, maturity: { eventsObserved: 665 } });
  });

  it("separates OUTBACK landmark estimates from safety counts", () => {
    expect(result("outback-os-5y")).toMatchObject({ landmark: { value: 5, unit: "years" }, groups: [{ percent: 72 }, { percent: 71 }] });
    expect(result("outback-acute")).toMatchObject({ groups: [{ numerator: 292, denominator: 361 }, { numerator: 280, denominator: 453 }] });
  });

  it("retains the PAPMET pairwise contrast and the one-sided test", () => {
    expect(result("papmet-pfs")).toMatchObject({ group: "Cabozantinib", referenceGroup: "Sunitinib", estimate: 0.60,
      hypothesisTest: { sidedness: "one-sided", pValue: 0.019 } });
    expect(result("papmet-response")).toMatchObject({ groups: [{ group: "Sunitinib", percent: 4 }, { group: "Cabozantinib", percent: 23 }] });
    expect(paperResults["33592176"][0]).toMatchObject({ id: "p120-papmet-pfs" });
    expect(g.bindings.get("p194-criz-pfs")).toMatchObject({ intervention: ["crizotinib"], comparator: ["sunitinib"] });
    expect(g.bindings.get("p194-savo-pfs")).toMatchObject({ intervention: ["savolitinib"], comparator: ["sunitinib"] });
    expect(g.cohorts.get("p194-savo-eligible")?.overlapsWith).toEqual(expect.arrayContaining(["p120-papmet-eligible", "p194-criz-eligible"]));
  });

  it("keeps the expanded OAK safety population distinct from the initial efficacy population", () => {
    const ids = paperResults["27979383"].map(r => "id" in r ? r.id : undefined);
    expect(ids.slice(0, 7).every(id => id?.startsWith("p120-oak-"))).toBe(true);
    expect(ids.slice(7).every(id => id?.startsWith("p195-oak-"))).toBe(true);
    expect(g.cohorts.get("p120-oak-itt")?.n).toBe(850);
    expect(g.cohorts.get("p120-oak-treated")?.overlapsWith).toEqual(["p120-oak-itt"]);
    expect(result("oak-related")).toMatchObject({ groups: [{ numerator: 90, denominator: 609 }, { numerator: 247, denominator: 578 }] });
    expect(result("oak-severe")).toMatchObject({ groups: [{ numerator: 227 }, { numerator: 310 }] });
  });
});
