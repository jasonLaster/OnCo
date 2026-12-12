import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { mastectomyType } from "@/data/reasoning/mastectomy-type";
import results from "@/data/paper-results-mastectomy-type-2026-12.json";
import spike from "@/data/spikes/mastectomy-type-papers";
import { graph } from "@/lib/graph";
import { evaluateDecision } from "./decision";
import { traceLineage } from "./lineage";
import { corpusLineageContext } from "./lineage-export";
import type { Situation } from "./situation";

const g = argumentGraph();
const model = decisionModels.find(m => m.id === "mastectomy-type-decision")!;
const patient: Situation = { cancer: "breast-cancer", clinicalStage: ["II"] };
function status(option: string, fields: Partial<Situation>) {
  return evaluateDecision(g, model, { ...patient, ...fields }).find(o => o.id === "mst-" + option)!.eligibility;
}

describe("breast surgery and contralateral prevention", () => {
  it("requires a clear nipple margin and an uninvolved nipple at every distance", () => {
    for (const d of ["up-to-1cm", "1-to-2cm", "over-2cm"] as const) {
      const field: Situation = { ...patient, tumourToNippleDistance: [d] };
      expect(status("nsm", field)).toBe("undetermined");
      expect(status("nsm", { ...field, nippleMargin: ["negative"] })).toBe("applies");
      for (const m of ["positive", "not-assessed"] as const) {
        expect(status("nsm", { ...field, nippleMargin: [m] })).toBe("ineligible");
      }
    }
    expect(status("nsm", { nippleMargin: ["negative"], tumourToNippleDistance: ["nipple-involved"] })).toBe("ineligible");
    expect(status("ssm", { nippleMargin: ["positive"] })).toBe("applies");
    expect(status("ssm", { clinicalStage: ["IV"] })).toBe("ineligible");
  });

  it("keeps conservation feasibility separate from inherited risk and focality", () => {
    const high: Situation = { ...patient, germlineBrca: ["pathogenic-variant"], receptorStatus: ["triple-negative"],
      breastFocality: ["multifocal-multicentric"] };
    expect(status("bct", high)).toBe("undetermined");
    expect(status("bct", { ...high, conservationWithRt: ["feasible"] })).toBe("applies");
    expect(status("bct", { ...high, conservationWithRt: ["unsuitable"] })).toBe("ineligible");
    expect(status("cpm", high)).toBe("applies");
    expect(status("cpm", { contralateralRisk: ["germline-brca-or-high-risk"] })).toBe("applies");
    expect(status("cpm", { contralateralRisk: ["average"], germlineBrca: ["no-variant"] })).toBe("ineligible");
    expect(status("cpm", {})).toBe("undetermined");
    expect(g.bindings.get("mst-multiple")?.sourceInterval?.min).toBe(40);
    expect(g.bindings.get("mst-young")?.sourceInterval?.max).toBe(40);
    expect(g.defeaters.find(d => d.id === "mst-multiple-limits")?.statement).toContain("excluded known BRCA");
  });

  it("keeps all observational findings at low or very low certainty", () => {
    for (const binding of mastectomyType.bindings) {
      const id = binding.result;
      const claim = g.claims.get(id)!;
      if (id === "mst-multiple") {
        expect(claim.evidence[0].inference).toBe("single-arm");
        continue;
      }
      if (id === "mst-distance-letter") {
        expect(claim.kind).toBe("prognosis");
        expect(claim.evidence[0].inference).toBe("prognostic-association");
        expect(g.shareCohort(id, "mst-mri-distance")).toBe(true);
      } else {
        expect(["observational-comparison", "observational-rate", "systematic-review"]).toContain(claim.evidence[0].inference);
      }
      expect(["low", "very-low"], id).toContain(g.gradeClaim(id).tier);
    }
    expect(g.gradeClaim("mst-cochrane-os").tier).toBe("very-low");
    expect(g.bindings.get("mst-opposite")?.endpoint).toBe("contralateral-breast-cancer");
    expect(g.bindings.get("mst-mortality")?.endpoint).toBe("breast-cancer-mortality");
    expect(g.bindings.get("mst-explant")?.endpoint).toBe("reconstruction-complication");
    expect(g.bindings.get("mst-distance-nipple")?.endpoint).not.toBe(g.bindings.get("mst-distance-local")?.endpoint);
    expect(g.premisesOf("mst-close")).not.toContain("mst-prevention");
  });

  it("reports the scoped search and near misses without treating them as direct trials", () => {
    const absence = g.claims.get("mst-no-direct-trial")!;
    expect(absence.kind).toBe("absence");
    expect(g.gradeClaim(absence.id).tier).toBe("untested");
    expect(absence.searches.map(s => s.registry)).toEqual(["pubmed", "clinicaltrials.gov"]);
    for (const search of absence.searches) {
      expect(search.found).toBeGreaterThan(0);
      expect(search.ongoingTrials).toBeUndefined();
      expect([...new URL(search.url).searchParams.values()]).toContain(search.query);
    }
    expect(g.claims.get("mst-close")?.premises).toContain(absence.id);
    expect(absence.searches[1].reading).toContain("NCT04461847");
    expect(model.options.filter(o => o.uncertainties.includes(absence.id))).toHaveLength(3);
  });

  it("links every paper, result and option to the corpus", () => {
    const context = corpusLineageContext(g);
    for (const p of spike.entities) {
      expect(graph().incoming(p.id).get("roadmap")?.some(r => r.id === "surgery-roadmap"), p.id).toBe(true);
    }
    for (const [pmid, rows] of Object.entries(results)) for (const r of rows) {
      expect(g.results.get(r.id)?.pmid).toBe(pmid);
      expect(g.bindings.has(r.id)).toBe(true);
      expect(g.cohorts.has(r.cohort)).toBe(true);
      expect(g.claims.get(r.id)?.evidence[0].result).toBe(r.id);
    }
    for (const option of model.options) {
      const { summary } = traceLineage(g, { kind: "decision-option", modelId: model.id, optionId: option.id }, { context });
      expect(summary.broken).toEqual([]);
      expect(summary.primaryPapers.length).toBeGreaterThan(0);
    }
  });
});
