import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { pleuralMesothelioma } from "@/data/reasoning/pleural-mesothelioma";
import { decisionId } from "@/data/reasoning/pleural-mesothelioma/decision";
import { epi, first, mars, non, relapse } from "@/data/reasoning/pleural-mesothelioma/situations";
import { graph } from "@/lib/graph";
import { evaluateDecision } from "./decision";
import { compileDecisionModelToTool, distinguishingDimensions } from "./decision-compiler";
import { compareOptions } from "./reasoner";
import { DIMENSIONS, type Situation } from "./situation";

const g = argumentGraph();
const model = decisionModels.find(m => m.id === decisionId)!;
const options = (patient: Situation) => new Map(evaluateDecision(g, model, patient).map(option => [option.id, option]));
const result = (id: string) => g.results.get("meso-" + id)!.result;

const MESO_SPIKE_ENTITY_IDS = [
  "paper-checkmate-743-three-years", "paper-checkmate-743-five-years", "paper-maps-bevacizumab",
  "paper-beat-meso-atezolizumab", "paper-confirm-nivolumab", "paper-confirm-long-term",
  "paper-pre0505-durvalumab", "nct03063450", "nct02899195", "nct00005636",
] as const;

describe("Pleural mesothelioma", () => {
  it("links every new record and binds all results to cohorts with registered trials", () => {
    for (const id of MESO_SPIKE_ENTITY_IDS) {
      const entity = graph().must(id);
      expect(graph().incoming(entity.id).size, entity.id).toBeGreaterThan(0);
      if (entity.kind !== "paper") continue;
      expect(entity.trials?.length).toBeGreaterThan(0);
      for (const trial of entity.trials ?? []) {
        expect(graph().get(trial), entity.id).toHaveProperty("keyPapers", expect.arrayContaining([entity.id]));
      }
    }
    const bound = new Set(pleuralMesothelioma.bindings.map(b => b.result));
    for (const [id, { result }] of g.results) {
      if (!id.startsWith("meso-")) continue;
      expect(bound.has(id), id).toBe(true);
      const cohort = "cohort" in result && result.cohort ? g.cohorts.get(result.cohort) : undefined;
      expect(cohort?.n, id).toBeGreaterThan(0);
      expect(graph().get(cohort!.trial!), id).toHaveProperty("nct", expect.stringMatching(/^NCT\d{8}$/));
    }
  });

  it("compiles a reachable card with verbatim evidence for every option", () => {
    const tool = compileDecisionModelToTool(g, model, {
      cancerId: model.situation.cancer, entityIds: [], title: model.title, short: model.title, lede: model.title,
      icon: "layers", asOf: "2026-12-11", toolQuestions: [], unasked: [], notes: [], links: [],
      guideline: { label: "Trial registry", url: "https://clinicaltrials.gov/" },
      questions: distinguishingDimensions(model).map(d => ({
        id: d, label: d, icon: "question",
        options: DIMENSIONS[d].map(value => ({ value, label: value, set: { [d]: [value] } })),
      })),
    });
    for (const o of model.options) {
      const cited = [...o.argumentsFor, ...o.argumentsAgainst].flatMap(a =>
        g.claims.get(a.claim)!.evidence.map(l => l.quote?.text ?? (l.result && g.results.get(l.result)?.result.source.text)));
      const card = tool.cards.find(c => c.id === o.id)!;
      expect(card.quotes.length, o.id).toBeGreaterThan(0);
      for (const quote of card.quotes) {
        expect(cited).toContain(quote.text);
        expect(quote.source.url).toMatch(/^https:\/\//);
      }
    }
  });

  it("preserves successive survival cuts and separates exploratory strata from the tested BEAT interaction", () => {
    expect(g.supersededBy("meso-cm-interim")).toBe("meso-cm-three");
    expect(g.supersededBy("meso-cm-three")).toBe("meso-cm-os");
    expect(result("cm-histology")).toMatchObject({ kind: "effect-modification-claim", support: "stratum-estimates" });
    expect(result("cm-non")).toMatchObject({ estimate: 0.48 });
    expect(result("cm-epi")).toMatchObject({ estimate: 0.85, confidenceInterval: { upper: 1.03 } });
    expect(result("kn-non")).toMatchObject({ estimate: 0.57, analysis: "exploratory" });
    expect(result("kn-epi")).toMatchObject({ estimate: 0.89, analysis: "exploratory" });
    expect(g.interactionTestsFor("meso-beat-non")).toEqual(["meso-beat-interaction"]);
    expect(result("beat-interaction")).toMatchObject({ hypothesisTest: { pValue: 0.012 } });
    expect(result("beat-os")).toMatchObject({ analysis: "primary", hypothesisTest: { pValue: 0.14 } });
    expect(options({ ...non, mesoBevacizumab: ["eligible"] }).get("meso-atezo-non")?.openDefeaters).toContain("meso-beat-primary");
  });

  it("does not rank first-line combinations by indirect comparison or assume cell type and vascular fitness", () => {
    for (const [patient, stratum] of [[epi, "epi"], [non, "non"]] as const) {
      const dual = "meso-dual-" + stratum;
      const pembro = "meso-pembro-" + stratum;
      const pairs = compareOptions(g, model, patient).pairs;
      expect(pairs.find(p => [p.a, p.b].includes(dual) && [p.a, p.b].includes(pembro)))
        .toMatchObject({ relation: "incomparable", claims: [] });
      for (const id of [dual, pembro]) {
        expect(options(patient).get(id)?.argumentsFor.map(a => a.claim)).toContain("meso-first-line-choice");
        expect(options(first).get(id)).toMatchObject({ eligibility: "undetermined", missingDimensions: ["mesoHistology"] });
        expect(options(patient).get(id)?.uncertainties.map(u => u.claim)).toContain("meso-no-direct-comparison");
      }
    }
    expect(options(epi).get("meso-bevacizumab")?.eligibility).toBe("undetermined");
    const unsuitable = options({ ...epi, mesoBevacizumab: ["unsuitable"] });
    expect(unsuitable.get("meso-bevacizumab")?.eligibility).toBe("ineligible");
    expect(unsuitable.get("meso-atezo-epi")?.eligibility).toBe("ineligible");
  });

  it("weighs both modern survival comparisons against chemotherapy and respects the fitness boundary", () => {
    const id = "meso-cisplatin-pemetrexed";
    for (const patient of [epi, non]) {
      const chemo = compareOptions(g, model, patient).options.find(o => o.id === id)!;
      expect(chemo.against.map(a => a.claim)).toEqual(["meso-cm-os", "meso-kn-os"]);
      expect(chemo.verdict).toBe("contested");
    }
    expect(options({ ...first, performanceStatus: ["2"] }).get(id)?.eligibility).toBe("applies");
    expect(options({ ...first, performanceStatus: undefined }).get(id)?.eligibility).toBe("undetermined");
    const poor = options({ ...first, performanceStatus: ["3-4"] });
    for (const option of [id, "meso-carboplatin-pemetrexed"]) expect(poor.get(option)?.eligibility).toBe("ineligible");
  });

  it("retains the guideline substitute when cisplatin and checkpoint therapy are unsuitable", () => {
    const rows = evaluateDecision(g, model, { ...epi, checkpointEligibility: ["ineligible"], mesoBevacizumab: ["unsuitable"] },
      { atoms: { hearingLossGrade: 2 } });
    expect(rows.filter(o => o.applies).map(o => o.id)).toEqual(["meso-carboplatin-pemetrexed"]);
    expect(g.claims.get("meso-carboplatin-substitution")?.evidence[0].inference).toBe("guideline");
  });

  it("keeps the non-operative discussion open without extending MARS 2 enrolment to unfit patients", () => {
    const unfit = options({ ...mars, mesoSurgicalFitness: ["unfit"] });
    expect(unfit.get("meso-surgery")?.eligibility).toBe("ineligible");
    expect(unfit.get("meso-no-surgery")?.eligibility).toBe("applies");
    expect(g.claims.get("meso-mars-os")?.situation).toEqual(mars);
  });

  it("weighs harm against surgery and keeps postoperative mortality out of the randomised denominator", () => {
    expect(options({ ...mars, mesoSurgicalFitness: undefined }).get("meso-surgery")?.eligibility).toBe("undetermined");
    const surgery = model.options.find(o => o.id === "meso-surgery")!;
    expect(surgery.argumentsFor).toEqual([]);
    expect(surgery.argumentsAgainst.map(a => a.claim)).toEqual(["meso-mars-os", "meso-mars-interaction", "meso-mars-early", "meso-mars-events", "meso-mars-qol"]);
    expect(result("mars-early")).toMatchObject({ groupBasis: "single-group", groups: [{ numerator: 14, denominator: 157 }] });
    expect(result("mars-landmark")).toMatchObject({ groups: [{ proportion: 0.41 }, { proportion: 0.52 }] });
    expect(result("mars-os")).toMatchObject({ estimate: 1.28, hazards: "non-proportional" });
    expect(model.options.find(o => o.id === "meso-no-surgery")?.argumentsFor.map(a => a.claim)).toContain("meso-mars-os");
  });

  it("limits salvage evidence to checkpoint-naive patients and uses updated CONFIRM outcomes", () => {
    expect(options(relapse).get("meso-salvage")?.eligibility).toBe("applies");
    expect(options({ ...relapse, mesoCheckpointHistory: ["previously-treated"] }).get("meso-salvage")?.eligibility).toBe("ineligible");
    expect(options({ ...relapse, mesoCheckpointHistory: undefined }).get("meso-salvage")?.eligibility).toBe("undetermined");
    expect(g.supersededBy("meso-confirm-early-os")).toBe("meso-confirm-os");
    expect(g.supersededBy("meso-confirm-early-pfs")).toBe("meso-confirm-pfs");
    expect(result("confirm-os")).toMatchObject({ estimate: 0.81, hypothesisTest: { pValue: 0.096 } });
  });
});
