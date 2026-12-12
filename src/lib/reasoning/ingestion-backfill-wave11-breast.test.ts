import { describe, expect, it } from "vitest";
import wave11iResults from "@/data/paper-results-backfill-wave11-breast-2026-12.json";
import { argumentGraph } from "@/data/reasoning";
import { wave11iBreastBackfill } from "@/data/reasoning/ingestion-backfill-wave11-breast-2026-12";
import { wave11BreastBackfillPapers } from "@/data/wave11-breast-backfill-papers";
import { graph } from "@/lib/graph";
import { PaperResultSchema, unsourcedNumbers } from "@/lib/paper-result";
import { matchesClaim, realWorldCases, runRealWorldEval, tracedPaper } from "./eval-real-world";
import { traceLineage } from "./lineage";
import { corpusLineageContext } from "./lineage-export";

const WAVE11I_PMIDS = [
  "39883436", "35044810", "33208340", "23129741", "37535354", "38025838",
  "26242363", "30182349", "32243226", "35809752", "40106739", "10235147",
  "33300950", "32101663", "37133584", "7848404",
] as const;

describe("Wave 11I breast eval-real-world backfill", () => {
  const corpus = graph();
  const ag = argumentGraph();
  const additions = Object.values(wave11iBreastBackfill);

  it("ingests the six verified missing papers with inbound links and zero orphans", () => {
    expect(wave11BreastBackfillPapers).toHaveLength(6);
    for (const input of wave11BreastBackfillPapers) {
      const entity = corpus.get(input.id);
      expect(entity?.kind, input.id).toBe("paper");
      expect(corpus.incoming(input.id).size, `${input.id} must have at least one inbound link`).toBeGreaterThan(0);
    }
  });

  it("extracts verbatim, bound, claim-cited typed results with zero unsourced numbers", () => {
    const citedByWave11i = new Set(
      additions.flatMap(s => s.claims.flatMap(c => (c.evidence ?? []).flatMap(l => (l.result ? [l.result] : [])))),
    );
    for (const [pmid, rows] of Object.entries(wave11iResults)) {
      expect(rows.length, pmid).toBeGreaterThan(0);
      for (const raw of rows) {
        const parsed = PaperResultSchema.parse(raw);
        expect("id" in parsed && parsed.id, `${pmid} result id`).toBeTruthy();
        expect("cohort" in parsed && parsed.cohort, `${pmid} cohort`).toBeTruthy();
        expect(unsourcedNumbers(parsed), `${pmid} ${"id" in parsed ? parsed.id : ""}`).toEqual([]);
        if ("id" in parsed && parsed.id) {
          expect(ag.bindings.has(parsed.id), `${parsed.id} bound`).toBe(true);
          expect(citedByWave11i.has(parsed.id), `${parsed.id} cited`).toBe(true);
        }
      }
    }
  });

  it("adds zero digits in new defeater prose so free-text number debt cannot rise", () => {
    const defeaters = additions.flatMap(s => s.defeaters);
    expect(defeaters.length).toBeGreaterThan(0);
    for (const d of defeaters) {
      expect(/\d/.test(d.statement), `${d.id}: "${d.statement}"`).toBe(false);
    }
  });

  it("satisfies every eval-real-world claim probe, lineage trace, and CAPPA NCT05973864 absence check", () => {
    const claims = [...ag.claims.values()];
    const ctx = corpusLineageContext(ag);

    for (const pmid of WAVE11I_PMIDS) {
      const probes = realWorldCases.flatMap(c => c.claims.filter(p => p.cites?.includes(pmid)));
      expect(probes.length, `probes citing ${pmid}`).toBeGreaterThan(0);
      for (const probe of probes) {
        expect(claims.some(c => matchesClaim(ag, c, probe)), `${pmid}: ${probe.label}`).toBe(true);
      }
      const traced = claims.some(c => {
        if (!c.evidence.some(l => l.direction === "supports" && l.result && ag.results.get(l.result)?.pmid === pmid)) {
          return false;
        }
        const trace = traceLineage(ag, { kind: "claim", claimId: c.id }, { context: ctx });
        return tracedPaper(ag, trace, pmid);
      });
      expect(traced, `lineage traced for PMID ${pmid}`).toBe(true);
    }

    const cappaProbes = realWorldCases.flatMap(c => c.claims.filter(p => p.ongoing?.includes("NCT05973864")));
    expect(cappaProbes).toHaveLength(1);
    expect(claims.some(c => matchesClaim(ag, c, cappaProbes[0]))).toBe(true);

    const report = runRealWorldEval();
    expect(report.newDefects).toEqual([]);
  });
});
