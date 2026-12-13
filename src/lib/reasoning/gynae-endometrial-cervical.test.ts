import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { gynaeEndometrialCervical as slice } from "@/data/reasoning/gynae-endometrial-cervical";
import batch from "@/data/paper-results-gynae-endometrial-cervical.json";
import { graph } from "@/lib/graph";
import { evaluateDecision, optionSituations } from "./decision";
import { evaluateEligibilityLite } from "./eligibility";
import { compareOptions } from "./reasoner";
import { within, type Situation } from "./situation";

const g = argumentGraph();
const endo = decisionModels.find(m => m.id === "gyn-endometrial-decision")!;
const cervix = decisionModels.find(m => m.id === "gyn-cervical-decision")!;
const untreated: Situation = { cancer: "advanced-recurrent-endometrial-cancer", phase: ["metastatic-first-line"], endometrialHistory: ["untreated"] };
const advanced: Situation = { cancer: "recurrent-metastatic-cervical-cancer", phase: ["metastatic-first-line"] };
const local: Situation = { cancer: "locally-advanced-cervical-cancer" };

function eligible(patient: Situation, model = endo) {
  const rows = evaluateDecision(g, model, patient);
  model.options.forEach((o, i) => expect(rows[i]).toMatchObject(evaluateEligibilityLite(optionSituations(o), patient, g.cancerParents)));
  return rows.filter(o => o.applies).map(o => o.id);
}

describe("endometrial and cervical trial evidence", () => {
  it("requires a prevention setting for Costa Rica HPV vaccine safety claims", () => {
    const claims = [...g.claims.values()].filter(c => c.id.startsWith("p205-cvt-"));
    expect(claims).toHaveLength(4);
    for (const claim of claims) {
      expect(within({ cancer: "cervical", phase: ["primary-prevention"] }, claim.situation)).toBe(true);
      expect(within({ cancer: "cervical" }, claim.situation)).toBe(false);
      expect(within({ cancer: "cervical", phase: ["metastatic-first-line"] }, claim.situation)).toBe(false);
      expect(within(advanced, claim.situation, g.cancerParents)).toBe(false);
    }
  });

  it("never ranks checkpoint inhibitors across trials or transfers the wrong repair stratum", () => {
    expect(eligible(untreated)).toEqual([]);
    for (const repair of ["deficient", "proficient"] as const) {
      const patient = { ...untreated, mismatchRepair: [repair] };
      const suffix = repair === "deficient" ? "d" : "p";
      const applicable = eligible(patient);
      expect(applicable).toEqual(["ruby", "gy018", "duo", "ola"].map(a => "gyn-" + a + "-" + suffix));
      const comparisons = compareOptions(g, endo, patient).pairs.filter(p => [p.a, p.b].every(id => applicable.includes(id)));
      expect(comparisons).toHaveLength(6);
      expect(comparisons.every(p => p.relation === "incomparable")).toBe(true);
      expect(g.validatePlan(endo, patient, ["gyn-ruby-" + suffix, "gyn-ola-" + suffix]).valid).toBe(false);
    }
    expect(g.claims.get("gyn-no-head-to-head")?.searches.map(s => s.found)).toEqual([0, 2, 0, 1]);
    expect(g.results.get("gyn-ruby-p-os")?.result).toMatchObject({ confidenceInterval: { lower: 0.6, upper: 1.04 } });
    expect(g.results.get("gyn-duo-ola-p-pfs")?.result).toMatchObject({ analysis: "exploratory", cohort: "gyn-duo-p" });
  });

  it("distinguishes recurrence intervals and guards against reuse after checkpoint therapy", () => {
    const p: Situation = { ...untreated, mismatchRepair: ["proficient"] };
    expect(eligible({ ...p, endometrialHistory: ["adjuvant-6-to-under-12m"] })).toEqual(["gyn-ruby-p"]);
    expect(eligible({ ...p, endometrialHistory: ["adjuvant-under-6m"] })).toEqual([]);
    const later: Situation = { ...p, phase: ["metastatic-later-line"] };
    expect(eligible({ ...later, endometrialHistory: ["prior-pd-or-vegf"] })).toEqual([]);
    expect(eligible({ ...later, endometrialHistory: ["progression-after-platinum-no-prior-pd-or-vegf"] })).toEqual(["gyn-lenvatinib-pembrolizumab"]);
  });

  it("keeps the cervical threshold separate from the breast cancer threshold and definitive treatment", () => {
    expect(eligible({ ...advanced, pdl1Cps: ["below-10"] }, cervix)).toEqual([]);
    expect(eligible({ ...advanced, cervicalCps: ["below-1"] }, cervix)).toEqual([]);
    expect(eligible({ ...advanced, cervicalCps: ["1-or-more"] }, cervix)).toEqual(["gyn-cervical-pembrolizumab"]);
    expect(g.cohortChain("gyn-k826-with-bev")).toContain("gyn-k826-positive");
    expect(g.results.get("gyn-k826-positive-os")?.pmid).toBe("37910822");
    expect(g.results.get("gyn-k826-with-bev-os")?.pmid).toBe("38095881");
  });

  it("preserves FIGO editions and blocks stacking induction and immunotherapy", () => {
    expect(eligible({ ...local, cervicalFigo2008: ["ib2-iib"] }, cervix)).toEqual(["gyn-interlace"]);
    expect(eligible({ ...local, cervicalFigo2014: ["iii-iva"] }, cervix)).toEqual(["gyn-a18"]);
    const both: Situation = { ...local, cervicalFigo2014: ["iii-iva"], cervicalFigo2008: ["iiib"] };
    expect(eligible(both, cervix)).toEqual(["gyn-a18", "gyn-interlace"]);
    expect(g.validatePlan(cervix, both, eligible(both, cervix)).valid).toBe(false);
  });

  it("links each updated estimate to its first report and retains one cohort", () => {
    for (const suffix of ["ruby-os", "k775-p-os", "k775-os", "k775-p-pfs", "k775-pfs", "k826-positive-os", "k826-os", "a18-os"]) {
      const id = "gyn-" + suffix;
      expect(g.supersededBy(id + "-initial")).toBe(id);
      expect(g.standing(id).independentCohorts).toBe(1);
    }
    expect(g.results.get("gyn-a18-os")?.result).toMatchObject({ followUp: { value: 29.9 }, maturity: { final: false } });
    expect(g.results.get("gyn-k826-os")?.result).toMatchObject({ followUp: { value: 39.1 }, maturity: { final: true } });
  });

  it("traces each result to a unique paper and incoming trial link", () => {
    for (const [pmid, results] of Object.entries(batch)) {
      const papers = graph().kind("paper").filter(p => p.pmid === pmid);
      expect(papers, pmid).toHaveLength(1);
      const trial = g.cohorts.get(results[0].cohort)!.trial!;
      expect(graph().must(trial).keyPapers, pmid).toContain(papers[0].id);
      expect(papers[0].trials).toContain(trial);
    }
    const ids = Object.values(batch).flat().map(r => r.id).sort();
    expect(slice.bindings.map(b => b.result).sort()).toEqual(ids);
    // A result may also be cited under a second claim as a null stratum, and a quoted label cites no result.
    expect([...new Set(slice.claims.flatMap(c => c.evidence?.map(l => l.result) ?? []).filter(Boolean))].sort()).toEqual(ids);
    for (const i of g.inputs.filter(i => i.use === "gynae-endometrial-cervical-plan")) expect(g.inputStanding(i).verdict, i.id).toBe("traceable");
  });
});
