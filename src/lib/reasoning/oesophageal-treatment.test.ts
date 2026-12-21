import { describe, expect, it } from "vitest";
import { paperResults } from "@/data/paper-results";
import { argumentGraph, decisionModels, reasoningSlices } from "@/data/reasoning";
import { oesophagealTreatment as slice } from "@/data/reasoning/oesophageal-treatment";
import { graph } from "@/lib/graph";
import { evaluateDecision } from "./decision";
import { compareOptions } from "./reasoner";
import { dimensionInScope, type Situation } from "./situation";

const g = argumentGraph();
const model = decisionModels.find(m => m.id === "oesophageal-treatment-decision")!;
const eligible = (s: Situation) => evaluateDecision(g, model, s).filter(o => o.applies).map(o => o.id);
const surgery: Situation = { cancer: "esophageal", phase: ["neoadjuvant"], resectability: ["resectable"], oesophagealHistology: ["adenocarcinoma"] };
const post: Situation = {
  cancer: "esophageal", phase: ["post-neoadjuvant"], clinicalStage: ["III"], oesophagealHistology: ["squamous"],
  oesophagealMargins: ["r0"], oesophagealPretreatment: ["chemoradiation"], oesophagealPathology: ["residual"], checkpointEligibility: ["eligible"],
};
const first: Situation = {
  cancer: "esophageal", phase: ["metastatic-first-line"], resectability: ["metastatic"],
  oesophagealHistology: ["squamous"], checkpointEligibility: ["eligible"],
};

describe("oesophageal and junction cancer", () => {
  it("keeps the two CROSS subgroups inside one trial and supersedes only like estimates", () => {
    expect(g.results.get("oes-cross-pcr-type")?.result).toMatchObject({ groupBasis: "measured-characteristic", groups: [{ denominator: 121 }, { denominator: 37 }] });
    expect(g.results.get("oes-cross-consistency")?.result).toMatchObject({ claim: "consistent" });
    expect(g.supersededBy("oes-cross-initial")).toBe("oes-cross-long");
    expect(g.supersededBy("oes-cross-long")).toBe("oes-cross-os");
    expect(g.results.get("oes-cross-os")).toMatchObject({ pmid: "33891478", result: { estimate: 0.70 } });
    expect(g.results.get("oes-cross-ten")?.result).toMatchObject({ landmark: { value: 10, unit: "years" }, groups: [{ percent: 38 }, { percent: 25 }] });
    for (const [id, n] of [["oes-cross-sq", 84], ["oes-cross-ad", 275]] as const) {
      expect(g.cohorts.get(id)).toMatchObject({ n, containedIn: "oes-cross" });
      expect(g.supersededBy(id)).toBeUndefined();
    }
  });

  it("reserves the direct FLOT comparison for adenocarcinoma and keeps Neo-AEGIS separate", () => {
    expect(eligible(surgery)).toEqual(["oes-flot", "oes-cross-ad"]);
    expect(eligible({ ...surgery, oesophagealHistology: ["squamous"] })).toEqual(["oes-cross-sq"]);
    expect(eligible({ ...surgery, resectability: ["metastatic"] })).toEqual([]);
    expect(g.results.get("oes-eso-os")).toMatchObject({ pmid: "39842010", result: { estimate: 0.70, timeOrigin: "randomization", hypothesisTest: { pValue: 0.01 } } });
    const pair = compareOptions(g, model, surgery).pairs.find(p => p.a === "oes-flot" && p.b === "oes-cross-ad")!;
    expect(pair.relation).toBe("head-to-head");
    expect(pair.claims).toContain("oes-eso-os");
    expect(pair.claims).not.toContain("oes-neo-os");
    expect(g.results.get("oes-neo-os")?.result).toMatchObject({ confidenceInterval: { upper: 1.38 }, hypothesisTest: { margin: 1.16, marginScale: "hazard-ratio" } });
  });

  it("restricts adjuvant nivolumab to residual disease after chemoradiation and clear margins", () => {
    expect(eligible(post)).toEqual(["oes-adjuvant"]);
    expect(eligible({ ...post, oesophagealHistology: ["adenocarcinoma"] })).toEqual(["oes-adjuvant"]);
    expect(eligible({ ...post, oesophagealMargins: ["involved"] })).toEqual([]);
    expect(eligible({ ...post, oesophagealPathology: ["complete-response"] })).toEqual([]);
    expect(eligible({ ...post, oesophagealPretreatment: ["chemotherapy"] })).toEqual([]);
    expect(eligible({ ...post, clinicalStage: ["I"] })).toEqual([]);
    expect(eligible({ ...post, checkpointEligibility: ["ineligible"] })).toEqual([]);
    expect(evaluateDecision(g, model, { ...post, oesophagealMargins: undefined }).find(o => o.id === "oes-adjuvant"))
      .toMatchObject({ eligibility: "undetermined", missingDimensions: ["oesophagealMargins"] });
    expect(g.claims.get("oes-adj-dfs")?.outcome?.endpoint).toBe("disease-free-survival");
    expect(g.defeatersOn("oes-adj-dfs").find(d => d.id === "oes-adj-survival")?.basis)
      .toMatchObject({ quote: { text: expect.stringContaining("95.87% CI 0.70–1.04") } });
  });

  it("never substitutes the combined score, tumour-cell staining or tumour area for each other", () => {
    expect(eligible(first)).toEqual(["oes-chemo"]);
    expect(eligible({ ...first, oesophagealCps: ["1-to-9"] })).toEqual(["oes-pembro", "oes-chemo"]);
    expect(eligible({ ...first, pdl1TumourCells: ["50-or-more"], oesophagealCps: ["below-1"] })).toEqual(["oes-nivo-chemo", "oes-dual", "oes-chemo"]);
    expect(eligible({ ...first, oesophagealTap: ["5-or-more"], resectability: ["locally-advanced"] })).toEqual(["oes-tisle", "oes-chemo"]);
    expect(eligible({ ...first, oesophagealHistology: ["adenocarcinoma"] })).toEqual([]);
    expect(eligible({ ...first, phase: ["metastatic-later-line"] })).toEqual([]);
    expect(dimensionInScope("oesophagealCps", "gastric")).toBe(false);
    expect(g.cohortChain("oes-key-sq-high")).toEqual(["oes-key-sq-high", "oes-key-positive", "oes-key-sq", "oes-key"]);
    expect(g.supersededBy("oes-key-sq-high-initial")).toBe("oes-key-sq-high-os");
  });

  it("keeps both nivolumab arms and their populations separate through five years", () => {
    for (const arm of ["nc", "ni"]) for (const group of ["all", "pos"]) {
      const id = "oes-" + arm + "-" + group;
      expect(g.supersededBy(id + "-initial")).toBe(id + "-mid");
      expect(g.supersededBy(id + "-mid")).toBe(id);
      expect(g.results.get(id)).toMatchObject({ pmid: "42575473", result: { estimate: group === "all" ? 0.77 : 0.62 } });
    }
    expect(g.results.get("oes-ni-pfs")?.result).toMatchObject({ estimate: 1.03 });
    expect(g.results.get("oes-nc-pfs")?.result).toMatchObject({ estimate: 0.67 });
    const { pairs } = compareOptions(g, model, { ...first, pdl1TumourCells: ["1-to-49"], oesophagealCps: ["10-or-more"] });
    for (const id of ["oes-pembro", "oes-nivo-chemo"]) {
      expect(pairs.find(p => p.a === id && p.b === "oes-dual")).toMatchObject({ relation: "incomparable", claims: [] });
      expect(pairs.find(p => p.a === id && p.b === "oes-chemo")?.relation).toBe("head-to-head");
    }
  });

  it("keeps the RATIONALE-306 discrepancy and the exploratory tumour area analysis visible", () => {
    expect(g.results.get("oes-rat-os")?.result).toMatchObject({
      supersedes: "oes-rat-initial", confidenceInterval: { upper: 0.83 }, sourceConflict: { text: expect.stringContaining("0.59-0.80") },
    });
    expect(g.results.get("oes-rat-tap-os")?.result).toMatchObject({ analysis: "post-hoc", subgroup: { prespecified: false } });
    expect(g.cohorts.get("oes-rat-tap-safety")?.n).toBe(356);
  });

  it("records dated PubMed and registry searches for both unanswered comparisons", () => {
    for (const id of ["oes-no-sequence", "oes-no-pembro-vs-dual"]) {
      const claim = g.claims.get(id)!;
      expect(claim.kind).toBe("absence");
      expect(claim.searches.map(s => s.registry)).toEqual(["pubmed", "clinicaltrials.gov"]);
      expect(claim.searches.every(s => s.on === "2026-12-11")).toBe(true);
      expect(model.options.filter(o => o.uncertainties.includes(id))).toHaveLength(2);
    }
  });

  it("registers the decision, traces every input and links each paper in both directions", () => {
    const OES_BATCH_PMIDS = [
      "22646630", "26254683", "33789008", "33891478", "34454674", "35108470", "37080222",
      "37734399", "38716626", "39842010", "41259897", "42575473", "42659894", "42834033",
    ] as const;
    const OES_PAPER_IDS = [
      "paper-cross-lancet-oncol-2015", "paper-cross-jco-2021", "paper-esopec-nejm-2025", "paper-neo-aegis-2023",
      "paper-checkmate-577-asco-2025", "paper-keynote-590-esmo-open-2025", "paper-checkmate-648-cancer-med-2024",
      "paper-checkmate-648-ann-oncol-2026", "paper-rationale-306-lancet-oncol-2023",
      "paper-rationale-306-nat-commun-2026", "paper-rationale-306-tap-2026",
    ] as const;
    expect(reasoningSlices.find(s => s.slice === "oesophageal-treatment")?.decisionIds).toEqual([model.id]);
    const ids = OES_BATCH_PMIDS
      .flatMap(pmid => (paperResults[pmid] ?? []).flatMap(r => ("id" in r && r.id?.startsWith("oes-") ? [r.id] : [])))
      .sort();
    expect(ids).toHaveLength(71);
    expect(slice.bindings.map(b => b.result).sort()).toEqual(ids);
    // A null stratum is cited a second time, as a disputing line under the positive claim, so the set is compared.
    expect([...new Set(slice.claims.flatMap(c => c.evidence?.map(l => l.result) ?? []).filter(Boolean))].sort()).toEqual(ids);
    for (const input of g.inputs.filter(i => i.use === model.id)) expect(g.inputStanding(input).verdict, input.id).toBe("traceable");
    for (const id of OES_PAPER_IDS) {
      const p = graph().must(id);
      expect(p.kind, id).toBe("paper");
      if (p.kind !== "paper") continue;
      expect(graph().incoming(p.id).size).toBeGreaterThan(0);
      expect(p.trials).toHaveLength(1);
      expect(graph().must(p.trials![0]).keyPapers).toContain(p.id);
    }
  });
});
