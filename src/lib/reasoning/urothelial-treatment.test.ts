import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { urothelialTreatment as slice } from "@/data/reasoning/urothelial-treatment";
import { bladder, carbo, cis, maintenance, perioperative, uro } from "@/data/reasoning/urothelial-treatment/situations";
import batch from "@/data/paper-results-urothelial-2026-12.json";
import papers from "@/data/spikes/urothelial-treatment-papers";
import { graph } from "@/lib/graph";
import { evaluateDecision } from "./decision";
import type { Situation } from "./situation";

const g = argumentGraph();
const model = decisionModels.find(m => m.id === "urothelial-treatment-decision")!;
const options = (s: Situation) => evaluateDecision(g, model, s);
const eligible = (s: Situation) => options(s).filter(o => o.applies).map(o => o.id);
const upfront: Situation = {
  ...bladder, phase: ["adjuvant-after-primary-surgery"], urothelialNac: ["none"], neoadjuvantImmunotherapy: ["not-given"],
  urothelialPathology: ["t3-4a-or-node-positive"], urothelialMargins: ["negative"], adjuvantCisplatin: ["ineligible-or-declined"],
};
const residual: Situation = {
  ...upfront, phase: ["post-neoadjuvant"], urothelialNac: ["cisplatin-based"], urothelialPathology: ["t2-n0"], adjuvantCisplatin: undefined,
};
const nivo = "uro-adjuvant-nivolumab";
const pembro = "uro-adjuvant-pembrolizumab";
const atezo = "uro-ctdna-atezolizumab";

describe("urothelial treatment", () => {
  it("keeps a perioperative strategy separate from adjuvant decisions and untested switches", () => {
    expect(eligible(perioperative)).toEqual(["uro-perioperative-durvalumab"]);
    expect(eligible({ ...perioperative, platinumFitness: ["carboplatin-only"] })).toEqual(["uro-perioperative-ev-pembrolizumab"]);
    expect(eligible({ ...residual, neoadjuvantImmunotherapy: ["given"], ctdna: ["detected"] })).toEqual([]);
    expect(eligible({ ...residual, urothelialPathology: ["other"] })).toEqual([]);
    expect(eligible({ ...residual, urothelialMargins: ["microscopic-positive"] })).toEqual([pembro]);
  });

  it("distinguishes upfront pT2 from ypT2 after cisplatin and guards the no-NAC route", () => {
    expect(eligible(upfront)).toEqual([nivo, pembro]);
    expect(eligible({ ...upfront, adjuvantCisplatin: ["planned"] })).toEqual([]);
    expect(eligible({ ...upfront, urothelialPathology: ["t2-n0"] })).toEqual([]);
    expect(eligible(residual)).toEqual([nivo, pembro]);
    expect(eligible({ ...residual, urothelialNac: ["other-platinum"] })).not.toContain(nivo);
    expect(options({ ...residual, urothelialNac: undefined }).find(o => o.id === nivo)?.eligibility).toBe("undetermined");
  });

  it("requires ctDNA detection for IMvigor011 and distinguishes its population from IMvigor010", () => {
    expect(eligible({ ...upfront, urothelialPathology: ["t2-n0"], ctdna: ["detected"] })).toEqual([atezo]);
    expect(eligible({ ...residual, ctdna: ["not-detected"] })).not.toContain(atezo);
    expect(options(residual).find(o => o.id === atezo)?.missingDimensions).toContain("ctdna");
    expect(g.validatePlan(model, { ...residual, ctdna: ["detected"] }, [atezo, nivo]).valid).toBe(false);
    expect(g.cohortChain("uro-im010-positive")).toContain("uro-im010-evaluable");
    expect(g.cohorts.get("uro-im011")).toMatchObject({ n: 250, containedIn: "uro-im011-enrolled" });
    expect(g.claims.get("uro-im010-os-positive")?.evidence[0].inference).toBe("randomized-subgroup");
    expect(g.claims.get("uro-im011-os")?.evidence[0].inference).toBe("randomized-comparison");
  });

  it("restricts the CheckMate 901 substudy to cisplatin and EV-302 to platinum-eligible patients", () => {
    expect(eligible(cis)).toEqual(["uro-ev-pembrolizumab", "uro-nivolumab-gc"]);
    expect(eligible(carbo)).toEqual(["uro-ev-pembrolizumab"]);
    expect(eligible({ ...cis, platinumFitness: ["neither"] })).toEqual([]);
    expect(eligible({ ...uro, phase: ["metastatic-first-line"] })).toEqual([]);
    expect(g.validatePlan(model, cis, eligible(cis)).valid).toBe(false);
  });

  it("starts the JAVELIN clock after disease control, including stable disease, on first-line platinum alone", () => {
    for (const response of ["stable", "complete-or-partial"] as const) {
      const s: Situation = { ...maintenance, platinumResponse: [response] };
      expect(eligible(s)).toEqual(["uro-avelumab"]);
      for (const drug of ["carboplatin", "cisplatin"]) expect(g.validatePlan(model, s, ["uro-avelumab"], ["gemcitabine", drug]).valid).toBe(true);
    }
    expect(eligible({ ...maintenance, platinumResponse: ["progressed"] })).toEqual([]);
    expect(eligible({ ...maintenance, urothelialFirstLine: ["nivolumab-gemcitabine-cisplatin"] })).toEqual([]);
    expect(eligible({ ...maintenance, urothelialFirstLine: ["ev-pembrolizumab"] })).toEqual([]);
    expect(options({ ...maintenance, platinumResponse: undefined }).find(o => o.id === "uro-avelumab")?.eligibility).toBe("undetermined");
    expect(g.results.get("uro-javelin-os")?.result).toMatchObject({ timeOrigin: "randomization", estimate: 0.76 });
  });

  it("keeps updates within their cohort and retains the planned pathology analysis", () => {
    expect(g.supersededBy("uro-niagara-pcr")).toBeUndefined();
    expect(g.results.get("uro-niagara-pcr-reanalysis")?.result).toMatchObject({ analysis: "exploratory" });
    for (const id of ["cm274-os-interim", "ev-os-initial", "ev-pfs-initial", "javelin-os-primary", "im010-os-positive-initial"]) {
      expect(g.supersededBy("uro-" + id)).toBe("uro-" + id.replace(/-(initial|interim|primary)$/, ""));
    }
    expect(g.standing("uro-cm274-dfs").independentCohorts).toBe(1);
    expect(g.results.get("uro-cm274-os")?.result).toMatchObject({ confidenceInterval: { lower: 0.67, upper: 1.02 } });
    expect(g.results.get("uro-ambassador-os")?.result).toMatchObject({ maturity: { final: false } });
  });

  it("keeps registry leads with the question they address", () => {
    const questions = options(cis).find(o => o.id === "uro-ev-pembrolizumab")!.uncertainties;
    expect(questions.find(q => q.claim === "uro-no-head-to-head")?.ongoingTrials).toEqual([]);
    expect(questions.find(q => q.claim === "uro-no-second-line")?.ongoingTrials).toEqual(["NCT04579224", "NCT06524544", "NCT07087860"]);
    for (const claim of slice.claims.filter(c => c.kind === "absence")) {
      expect(claim.searches?.map(s => s.registry)).toEqual(["pubmed", "clinicaltrials.gov"]);
    }
  });

  it("links every new paper and traces every planning value and extraction", () => {
    const cancer = graph().get("urothelial")!;
    for (const p of papers.entities) expect(cancer.keyPapers).toContain(p.id);
    const ids = Object.values(batch).flatMap(rows => rows.map(r => r.id)).sort();
    expect(slice.bindings.map(b => b.result).sort()).toEqual(ids);
    expect(slice.claims.flatMap(c => c.evidence?.map(l => l.result) ?? []).sort()).toEqual(ids);
    const inputs = g.inputs.filter(i => i.use === "urothelial-treatment-plan");
    expect(inputs).toHaveLength(30);
    for (const i of inputs) expect(g.inputStanding(i).verdict, i.id).toBe("traceable");
  });
});
