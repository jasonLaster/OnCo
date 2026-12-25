import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { mastectomyType } from "@/data/reasoning/mastectomy-type";
import { paperResults } from "@/data/paper-results";
import { graph } from "@/lib/graph";
import { evaluateDecision } from "./decision";
import { traceLineage } from "./lineage";
import { corpusLineageContext } from "./lineage-export";
import type { Situation } from "./situation";
import { projectChartToPatient } from "./trial-eligibility";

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

  it("rules out primary mastectomy and conservation surgery choices after surgery while preserving pre-surgery planning", () => {
    // Pre-surgery planning (omitted phase/breastProcedure, or explicit planning/neoadjuvant — including post-neoadjuvant awaiting surgery) still applies.
    expect(status("ssm", {})).toBe("applies");
    expect(status("ssm", { breastProcedure: ["planning"] })).toBe("applies");
    expect(status("ssm", { phase: ["neoadjuvant"] })).toBe("applies");
    expect(status("ssm", { phase: ["post-neoadjuvant"], breastProcedure: ["planning"] })).toBe("applies");
    expect(status("bct", { conservationWithRt: ["feasible"] })).toBe("applies");
    expect(status("bct", { phase: ["post-neoadjuvant"], breastProcedure: ["planning"], conservationWithRt: ["feasible"] })).toBe("applies");

    // Post-surgery phases (adjuvant-io-rechallenge, vaccine-checkpoint-translation, residual-forecast) rule out primary surgery options.
    // "post-neoadjuvant" needs surgical pathology: neoadjuvant treatment may be over and the operation still to come.
    for (const past of [
      { phase: ["post-neoadjuvant"], pathologicResponse: ["rcb-ii"] }, { phase: ["post-neoadjuvant"], residualNodes: ["ypn0"] },
      { phase: ["adjuvant-after-primary-surgery"] }, { phase: ["extended-adjuvant"] },
    ] satisfies Partial<Situation>[]) {
      const at = JSON.stringify(past);
      expect(status("ssm", past), at).toBe("ineligible");
      expect(status("nsm", { ...past, tumourToNippleDistance: ["over-2cm"], nippleMargin: ["negative"] }), at).toBe("ineligible");
      expect(status("bct", { ...past, conservationWithRt: ["feasible"] }), at).toBe("ineligible");
    }
    // Completed primary breast surgery also rules out primary surgery options.
    for (const proc of ["conservation", "mastectomy"] as const) {
      expect(status("ssm", { breastProcedure: [proc] }), proc).toBe("ineligible");
      expect(status("nsm", { breastProcedure: [proc], tumourToNippleDistance: ["over-2cm"], nippleMargin: ["negative"] }), proc).toBe("ineligible");
      expect(status("bct", { breastProcedure: [proc], conservationWithRt: ["feasible"] }), proc).toBe("ineligible");
    }
    // Contralateral prophylactic mastectomy discussion remains open for high-risk carriers even post-surgery.
    expect(status("cpm", { phase: ["post-neoadjuvant"], germlineBrca: ["pathogenic-variant"] })).toBe("applies");
  });

  it("asks whether the operation is done when only post-neoadjuvant is stated, as breast-surgery-decision does", () => {
    const after: Situation = { ...patient, phase: ["post-neoadjuvant"] };
    const rows = evaluateDecision(g, model, { ...after, conservationWithRt: ["feasible"], tumourToNippleDistance: ["over-2cm"], nippleMargin: ["negative"] });
    for (const id of ["mst-ssm", "mst-nsm", "mst-bct"]) {
      expect(rows.find(o => o.id === id), id).toMatchObject({ eligibility: "undetermined", missingDimensions: ["breastProcedure"] });
    }
    expect(evaluateDecision(g, model, after).find(o => o.id === "mst-nsm")!.missingDimensions).toEqual(["breastProcedure", "tumourToNippleDistance", "nippleMargin"]);
    const surgery = evaluateDecision(g, decisionModels.find(m => m.id === "breast-surgery-decision")!, after);
    expect(surgery.find(o => o.id === "mastectomy")!.eligibility).toBe("undetermined");
    // Answering the question settles it either way.
    expect(status("ssm", { ...after, breastProcedure: ["planning"] })).toBe("applies");
    expect(status("ssm", { ...after, breastProcedure: ["mastectomy"] })).toBe("ineligible");
    expect(status("ssm", { ...after, clinicalStage: ["IV"] })).toBe("ineligible");
  });

  it("reopens the choice after conservation only when a margin is involved or close", () => {
    const conserved: Situation = { ...patient, breastProcedure: ["conservation"] };
    const rows = (s: Situation, quantity: string, value: number) => evaluateDecision(g, model, s, { patientFacts: projectChartToPatient({
      id: "t", situation: s, facts: [{ kind: "number", status: "live", quantity, value, unit: "mm", quote: `${value} mm.` }] }, g.cancerParents) });
    const ssm = (...args: Parameters<typeof rows>) => rows(...args).find(o => o.id === "mst-ssm")!;
    for (const value of [0, 0.5]) {
      expect(ssm(conserved, "radial-margin-clearance", value)).toMatchObject({ eligibility: "undetermined", missingDimensions: ["breastProcedure"], ruledOutReasons: [] });
      expect(ssm({ ...conserved, phase: ["adjuvant-after-primary-surgery"] }, "radial-margin-clearance", value).eligibility).toBe("undetermined");
    }
    // The other questions the option turns on are still asked.
    expect(rows(conserved, "radial-margin-clearance", 0.5).find(o => o.id === "mst-nsm")!.missingDimensions).toEqual(["breastProcedure", "tumourToNippleDistance", "nippleMargin"]);
    // A clear margin, a skin margin, spread, or a completed mastectomy keeps it closed.
    expect(ssm(conserved, "radial-margin-clearance", 1).eligibility).toBe("ineligible");
    expect(ssm(conserved, "anterior-margin-clearance", 0.5).eligibility).toBe("ineligible");
    expect(ssm({ ...conserved, clinicalStage: ["IV"] }, "radial-margin-clearance", 0.5).eligibility).toBe("ineligible");
    expect(ssm({ ...conserved, breastProcedure: ["mastectomy"] }, "radial-margin-clearance", 0.5).eligibility).toBe("ineligible");
    expect(ssm(conserved, "radial-margin-clearance", 5).ruledOutReasons.map(r => r.reason)).toEqual([
      "The first operation is done. If more surgery is needed, ask whether re-excision or mastectomy fits."]);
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
    const MASTECTOMY_PAPER_IDS = [
      "paper-cochrane-nsm-2016", "paper-nsm-review-2015", "paper-nsm-update-2026", "paper-endoscopic-nsm-conservation-2017",
      "paper-ssm-review-2010", "paper-milan-nsm-2018", "paper-asan-nsm-2019", "paper-nsm-distance-2021",
      "paper-nsm-after-chemo-2021", "paper-nsm-mri-2019", "paper-nsm-distance-wu-letter-2021", "paper-nsm-radiation-2015",
      "paper-brca-preventive-nsm-2018", "paper-nsm-consensus-2018", "paper-swedish-conservation-2021",
      "paper-dutch-conservation-2016", "paper-posh-prognosis-2018", "paper-brca-conservation-2022",
      "paper-tnbc-conservation-2021", "paper-young-conservation-2026", "paper-seer-bilateral-2024",
      "paper-california-bilateral-2014", "paper-z11102-local-2023", "paper-young-brca-risk-surgery-2025",
      "paper-brca-contralateral-2026",
    ] as const;
    const MASTECTOMY_BATCH_PMIDS = [
      "20224371", "25182099", "25811561", "27344114", "27898991", "28361955", "28903167", "29337092",
      "30225833", "30907805", "31461141", "32209903", "33423119", "33950173", "34057990", "34110325",
      "34766244", "36977292", "39052262", "40347973", "41697510", "42252358", "42345010",
    ] as const;
    const context = corpusLineageContext(g);
    for (const id of MASTECTOMY_PAPER_IDS) {
      expect(graph().incoming(id).get("roadmap")?.some(r => r.id === "surgery-roadmap"), id).toBe(true);
    }
    let checked = 0;
    for (const pmid of MASTECTOMY_BATCH_PMIDS) {
      const rows = (paperResults[pmid] ?? []).filter(
        (r): r is Extract<(typeof paperResults)[string][number], { id?: string }> =>
          "id" in r && Boolean(r.id?.startsWith("mst-")),
      );
      expect(rows.length, pmid).toBeGreaterThan(0);
      for (const r of rows) {
        checked++;
        expect(g.results.get(r.id!)?.pmid).toBe(pmid);
        expect(g.bindings.has(r.id!)).toBe(true);
        expect("cohort" in r && r.cohort && g.cohorts.has(r.cohort)).toBe(true);
        expect(g.claims.get(r.id!)?.evidence[0].result).toBe(r.id);
      }
    }
    expect(checked).toBe(28);
    for (const option of model.options) {
      const { summary } = traceLineage(g, { kind: "decision-option", modelId: model.id, optionId: option.id }, { context });
      expect(summary.broken).toEqual([]);
      expect(summary.primaryPapers.length).toBeGreaterThan(0);
    }
  });
});
