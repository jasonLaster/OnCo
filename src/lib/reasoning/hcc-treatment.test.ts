import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { hccTreatment as slice } from "@/data/reasoning/hcc-treatment";
import { adjuvant, first, taceEligible } from "@/data/reasoning/hcc-treatment/situations";
import { paperResults } from "@/data/paper-results";
import { graph } from "@/lib/graph";
import { PaperResultSchema } from "@/lib/paper-result";
import { nonInferiority } from "./argument";
import { evaluateDecision } from "./decision";
import { compareOptions } from "./reasoner";
import type { Situation } from "./situation";

const g = argumentGraph();
const model = decisionModels.find(m => m.id === "hcc-treatment-decision")!;
const eligible = (patient: Situation) => evaluateDecision(g, model, patient).filter(o => o.applies).map(o => o.id);
const assessed: Situation = { ...first, hccVarices: ["screened-and-managed"], hccGiBleeding: ["none-within-year"] };
const combinations = ["hcc-atezo-bev", "hcc-stride", "hcc-nivo-ipi"];

describe("hepatocellular carcinoma", () => {
  it("requires preserved liver function and distinguishes missing screening from a bleeding exclusion", () => {
    expect(eligible({ ...assessed, childPugh: ["b7"] })).toEqual([]);
    expect(eligible({ ...assessed, performanceStatus: ["2"] })).toEqual([]);
    const option = (s: Situation) => evaluateDecision(g, model, s).find(o => o.id === "hcc-atezo-bev");
    expect(option({ ...assessed, childPugh: undefined })).toMatchObject({ eligibility: "undetermined", missingDimensions: ["childPugh"] });
    expect(option(first)).toMatchObject({ eligibility: "undetermined", missingDimensions: ["hccVarices"] });
    for (const value of ["unscreened", "untreated-high-risk", "recent-variceal-bleed"] as const) {
      expect(option({ ...first, hccVarices: [value] })?.eligibility).toBe("ineligible");
    }
    expect(eligible({ ...first, hccVarices: ["recent-variceal-bleed"] })).not.toContain("hcc-lenvatinib-pembro");
    expect(eligible({ ...first, hccGiBleeding: ["over-six-to-twelve-months"] })).not.toContain("hcc-stride");
  });

  it("keeps all three pairs incomparable despite shared drugs in registry control arms", () => {
    const { pairs } = compareOptions(g, model, assessed);
    const comparisons = pairs.filter(p => combinations.includes(p.a) && combinations.includes(p.b));
    expect(comparisons).toHaveLength(3);
    for (const pair of comparisons) expect(pair).toMatchObject({ relation: "incomparable", claims: [] });
    const searches = slice.claims.filter(c => c.kind === "absence" && c.id.startsWith("hcc-no-"));
    expect(searches).toHaveLength(3);
    for (const c of searches) {
      expect(c.searches?.map(s => s.registry)).toEqual(["pubmed", "clinicaltrials.gov"]);
      expect(c.searches?.flatMap(s => s.ongoingTrials ?? [])).toEqual([]);
    }
    expect(g.validatePlan(model, assessed, combinations).valid).toBe(false);
  });

  it("follows each update within the same randomisation, including the reversal after curative treatment", () => {
    for (const [before, after] of [
      ["im150-os-primary", "im150-os"], ["im150-pfs-primary", "im150-pfs"],
      ["stride-os-primary", "stride-os-four-year"], ["stride-os-four-year", "stride-os"], ["im050-rfs-interim", "im050-rfs"],
    ]) expect(g.supersededBy("hcc-" + before)).toBe("hcc-" + after);
    expect(g.standing("hcc-stride-os").independentCohorts).toBe(1);
    expect(g.results.get("hcc-im050-rfs-interim")?.result).toMatchObject({ estimate: 0.72 });
    expect(g.results.get("hcc-im050-rfs")?.result).toMatchObject({ estimate: 0.90, confidenceInterval: { lower: 0.72, upper: 1.12 } });
    expect(g.results.get("hcc-im050-os")?.result).toMatchObject({ maturity: { final: false } });
    // Adjuvant atezolizumab with bevacizumab stays on the list as an option argued against, beside surveillance.
    for (const value of adjuvant.hccSetting!) expect(eligible({ ...adjuvant, hccSetting: [value] })).toEqual(["hcc-surveillance", "hcc-adjuvant-atezo-bev"]);
  });

  it("uses the published non-inferiority margins without requiring an invented p-value", () => {
    for (const id of ["hcc-reflect-os", "hcc-durva-os"]) {
      const result = g.results.get(id)!.result;
      expect(nonInferiority(result)?.met).toBe(true);
      expect(result).toMatchObject({ hypothesisTest: { testType: "non-inferiority", margin: 1.08, marginScale: "hazard-ratio" } });
      expect(PaperResultSchema.safeParse({ ...result, confidenceInterval: undefined }).success).toBe(false);
      const wrongScale = { testType: "non-inferiority", margin: 1.08, marginScale: "difference" };
      expect(PaperResultSchema.safeParse({ ...result, hypothesisTest: wrongScale }).success).toBe(false);
    }
  });

  it("keeps each failed superiority test separate and preserves the early mortality signal", () => {
    const efficacy = (paperResults["38039993"] ?? []).filter(
      (row): row is Extract<(typeof paperResults)[string][number], { hypothesisTest?: { pValue?: number; prespecifiedAlpha?: number; testType?: string } }> & { id: string } =>
        "id" in row && typeof row.id === "string" && row.id.startsWith("hcc-") && "hypothesisTest" in row && row.hypothesisTest !== undefined,
    );
    expect(efficacy.map(row => row.id)).toEqual(["hcc-leap-os", "hcc-leap-pfs"]);
    for (const row of efficacy) {
      expect(row.hypothesisTest!.pValue!).toBeGreaterThan(row.hypothesisTest!.prespecifiedAlpha!);
      expect(row.hypothesisTest!.testType).toBe("superiority");
    }
    const leap = model.options.find(o => o.id === "hcc-lenvatinib-pembro")!;
    expect(leap.argumentsFor).toEqual([]);
    expect(leap.argumentsAgainst.map(a => a.claim)).toEqual(["hcc-leap-safety", "hcc-leap-os", "hcc-leap-pfs"]);
    expect(g.results.get("hcc-cm9dw-os")?.result).toMatchObject({ hazards: "non-proportional", estimate: 0.79 });
    expect(g.results.get("hcc-cm9dw-early")?.result).toMatchObject({ estimate: 1.65 });
  });

  it("keeps the TACE trial separate and limits its benefit to progression-free survival", () => {
    expect(eligible({ ...taceEligible, childPugh: ["b7"] })).toEqual(["hcc-tace-durva-bev", "hcc-tace-durva"]);
    expect(eligible({ ...taceEligible, childPugh: ["b8-9"] })).toEqual([]);
    expect(eligible({ ...taceEligible, hccGiBleeding: ["within-28-days"] })).toEqual([]);
    for (const o of evaluateDecision(g, model, taceEligible).filter(o => o.applies)) {
      expect(o.uncertainties.map(q => q.ongoingTrials)).toEqual([["NCT03778957"]]);
    }
    expect(g.defeatersOn("hcc-emerald-pfs").map(d => d.id)).toContain("hcc-emerald-survival");
    expect(slice.bindings.filter(b => b.result.startsWith("hcc-emerald")).map(b => b.endpoint))
      .toEqual(["progression-free-survival", "progression-free-survival"]);
  });

  it("links every report to its trial and traces every result and input", () => {
    const HCC_PAPER_IDS = [
      "paper-himalaya-four-year-2024", "paper-himalaya-five-year-2025", "paper-checkmate-9dw-lancet-2025",
      "paper-leap-002-lancet-oncol-2023", "paper-imbrave050-update-2026",
    ] as const;
    const HCC_BATCH_PMIDS = [
      "29433850", "32402160", "34902530", "37871608", "38039993", "38319892",
      "38382875", "39798579", "40222621", "40349714", "41580093",
    ] as const;
    const corpus = graph();
    for (const id of HCC_PAPER_IDS) expect(corpus.must("hcc").keyPapers).toContain(id);
    const ids: string[] = [];
    for (const pmid of HCC_BATCH_PMIDS) {
      const rows = (paperResults[pmid] ?? []).filter(
        (r): r is Extract<(typeof paperResults)[string][number], { id?: string }> =>
          "id" in r && Boolean(r.id?.startsWith("hcc-")),
      );
      expect(rows.length, pmid).toBeGreaterThan(0);
      const paper = corpus.kind("paper").find(p => p.pmid === pmid)!;
      const cohort = "cohort" in rows[0] ? rows[0].cohort : undefined;
      const trial = g.cohorts.get(cohort!)!.trial!;
      expect(corpus.must(trial).keyPapers).toContain(paper.id);
      expect(paper.trials).toContain(trial);
      ids.push(...rows.map(r => r.id!));
    }
    ids.sort();
    expect(ids).toHaveLength(27);
    expect(slice.bindings.map(b => b.result).sort()).toEqual(ids);
    // A result may also be cited under a second claim as a null stratum, and a quoted label cites no result.
    expect([...new Set(slice.claims.flatMap(c => c.evidence?.map(l => l.result) ?? []).filter(Boolean))].sort()).toEqual(ids);
    const inputs = g.inputs.filter(i => i.use === "hcc-treatment-plan");
    expect(inputs).toHaveLength(20);
    const openSurrogate = new Set(["hcc-emerald-pfs"]);
    for (const i of inputs) expect(g.inputStanding(i).verdict, i.id).toBe(openSurrogate.has(i.claim!) ? "contested" : "traceable");
  });
});
