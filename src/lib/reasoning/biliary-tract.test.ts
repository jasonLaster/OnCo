import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { biliaryTractTreatment as slice } from "@/data/reasoning/biliary-tract-treatment";
import { fgfr, first, high, idh, second } from "@/data/reasoning/biliary-tract-treatment/situations";
import { paperResults } from "@/data/paper-results";
import { graph } from "@/lib/graph";
import { evaluateDecision, optionSituations } from "./decision";
import { evaluateEligibilityLite } from "./eligibility";
import type { Situation } from "./situation";

const g = argumentGraph();
const model = decisionModels.find(m => m.id === "biliary-tract-treatment-decision")!;
function eligible(s: Situation) {
  const options = evaluateDecision(g, model, s);
  for (const option of model.options) {
    const full = options.find(o => o.id === option.id)!;
    const lite = evaluateEligibilityLite(optionSituations(option), s, g.cancerParents);
    expect(lite, option.id).toEqual({ eligibility: full.eligibility, missingDimensions: full.missingDimensions });
  }
  return options.filter(o => o.applies).map(o => o.id);
}

describe("advanced biliary tract treatment", () => {
  it("keeps the chemotherapy backbone separate from the two incomparable additions", () => {
    const patient = { ...first, cancer: "intrahepatic-cholangiocarcinoma" };
    const a = "btc-durvalumab-gemcis", b = "btc-pembrolizumab-gemcis";
    expect(eligible(patient)).toEqual(["btc-gemcis", a, b]);
    expect(eligible({ ...patient, cancer: "ampullary" })).toEqual(["btc-gemcis"]);
    expect(eligible({ ...patient, performanceStatus: ["2"] })).toEqual(["btc-gemcis"]);
    expect(eligible({ ...patient, resectability: ["resectable"] })).toEqual([]);
    expect(eligible({ ...patient, platinumFitness: ["neither"] })).toEqual([]);
    expect(g.validatePlan(model, patient, [a, b]).valid).toBe(false);
    expect(g.compareOptions(model, patient).pairs.find(p => p.a === a && p.b === b)?.relation).toBe("incomparable");
    expect(g.claims.get("btc-no-head-to-head")?.searches.map(s => s.registry)).toEqual(["pubmed", "clinicaltrials.gov"]);
  });

  it("counts repeat follow-up once and uses the corrected crossover interval separately from ITT", () => {
    expect(g.supersededBy("btc-topaz-os-primary")).toBe("btc-topaz-os-update");
    expect(g.supersededBy("btc-topaz-os-update")).toBe("btc-topaz-os");
    expect(g.supersededBy("btc-keynote-os-primary")).toBe("btc-keynote-os");
    for (const id of ["topaz-os", "keynote-os", "claridhy-os", "bilcap-context"]) {
      expect(g.standing("btc-" + id).independentCohorts).toBe(1);
    }
    expect(g.results.get("btc-claridhy-rpsft")?.result).toMatchObject({
      analysisMethod: "rpsft", estimate: 0.49, confidenceInterval: { lower: 0.25, upper: 1.24 },
    });
    expect(g.gradeClaim("btc-claridhy-os").primaryLines).toEqual(["btc-claridhy-os"]);
    expect(g.doubts(g.claims.get("btc-claridhy-os")!).some(d => d.key.endsWith("/model-based"))).toBe(true);
    expect(g.results.get("igbc-bilcap-update")?.pmid).toBe("35316080");
  });

  it("restricts the second-line trial to progression after GemCis alone", () => {
    expect(eligible(second)).toEqual(["btc-folfox"]);
    expect(eligible({ ...second, priorBiliaryLines: ["two"] })).toEqual([]);
    expect(eligible({ ...second, biliaryProgression: ["other-gemcitabine"] })).toEqual([]);
    expect(g.validatePlan(model, second, ["btc-folfox"], ["gemcitabine"]).valid).toBe(false);
    expect(g.validatePlan(model, second, ["btc-folfox"], ["gemcitabine", "cisplatin"]).valid).toBe(true);
  });

  it("respects molecular eligibility, prior exposure and the limits of single-arm evidence", () => {
    expect(eligible(idh)).toEqual(["btc-ivosidenib"]);
    expect(eligible({ ...idh, priorIdhInhibitor: ["given"] })).toEqual([]);
    expect(eligible({ ...idh, priorBiliaryLines: ["three-or-more"] })).toEqual([]);
    expect(eligible(fgfr)).toEqual(["btc-pemigatinib"]);
    expect(eligible({ ...fgfr, fgfr2Alteration: ["other"] })).toEqual([]);
    expect(eligible({ ...fgfr, priorSelectiveFgfrInhibitor: ["given"] })).toEqual([]);
    const patient = { ...high, cancer: "gallbladder" };
    expect(eligible(patient)).toEqual(["btc-zanidatamab"]);
    expect(eligible({ ...patient, biliaryHer2: ["amplified-ihc-2-plus"] })).toEqual([]);
    expect(eligible({ ...patient, priorHer2Targeted: ["given"] })).toEqual([]);
    for (const id of ["btc-fight-orr", "btc-herizon-orr", "btc-herizon-high-orr", "btc-fight-os", "btc-herizon-high-os"]) {
      expect(["low", "very-low"]).toContain(g.gradeClaim(id).tier);
      expect(g.claims.get(id)?.evidence[0].inference).toBe("single-arm");
    }
  });

  it("links every new paper and uses every extraction and planning input", () => {
    const BTC_PAPER_IDS = [
      "paper-keynote-966-longer-follow-up-2026", "paper-claridhy-pfs-2020", "paper-claridhy-final-os-2021",
      "paper-fight-202-final-2024", "paper-herizon-btc-01-final-2026",
    ] as const;
    const BTC_BATCH_RESULTS: Record<string, readonly string[]> = {
      "20375404": ["btc-abc02-os"],
      "32416072": ["btc-claridhy-pfs", "btc-claridhy-safety"],
      "33798493": ["btc-abc06-os", "btc-abc06-safety"],
      "34554208": ["btc-claridhy-os", "btc-claridhy-rpsft"],
      "37075781": ["btc-keynote-os-primary"],
      "37276871": ["btc-herizon-orr"],
      "38319896": ["btc-topaz-os-primary"],
      "38823398": ["btc-topaz-os-update", "btc-topaz-safety"],
      "38838500": ["btc-fight-orr", "btc-fight-stop", "btc-fight-os"],
      "40381735": ["btc-topaz-os"],
      "41264278": ["btc-herizon-high-orr", "btc-herizon-safety", "btc-herizon-high-os"],
      "42898854": ["btc-keynote-os", "btc-keynote-safety"],
    };
    for (const id of BTC_PAPER_IDS) expect(graph().incoming(id).size, id).toBeGreaterThan(0);
    const ids: string[] = [];
    for (const [pmid, resultIds] of Object.entries(BTC_BATCH_RESULTS)) {
      for (const id of resultIds) {
        expect((paperResults[pmid] ?? []).some(r => "id" in r && r.id === id), `${pmid}:${id}`).toBe(true);
        ids.push(id);
      }
    }
    ids.sort();
    expect(slice.bindings.map(b => b.result).sort()).toEqual(ids);
    expect(slice.claims.flatMap(c => c.evidence?.map(l => l.result) ?? []).filter(id => id?.startsWith("btc-")).sort()).toEqual(ids);
    for (const i of g.inputs.filter(i => i.use === "biliary-tract-treatment-plan")) expect(g.inputStanding(i).verdict, i.id).toBe("traceable");
  });
});
