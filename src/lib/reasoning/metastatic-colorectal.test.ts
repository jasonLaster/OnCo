import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { metastaticColorectal as slice } from "@/data/reasoning/metastatic-colorectal";
import * as s from "@/data/reasoning/metastatic-colorectal/situations";
import papers from "@/data/metastatic-colorectal-papers";
import { paperResults } from "@/data/paper-results";
import { graph } from "@/lib/graph";
import { evaluateDecision, optionSituations } from "./decision";
import { evaluateEligibilityLite } from "./eligibility";
import type { Situation } from "./situation";

const g = argumentGraph();
const model = decisionModels.find(m => m.id === "metastatic-colorectal-decision")!;
function options(patient: Situation) {
  const evaluated = evaluateDecision(g, model, patient);
  for (const option of model.options) {
    const { eligibility, missingDimensions } = evaluated.find(o => o.id === option.id)!;
    expect(evaluateEligibilityLite(optionSituations(option), patient, g.cancerParents), option.id).toEqual({ eligibility, missingDimensions });
  }
  return evaluated;
}
const eligible = (patient: Situation) => options(patient).filter(o => o.applies).map(o => o.id);
const result = (id: string) => g.results.get("mcrc-" + id)!;

describe("metastatic colorectal treatment", () => {
  it("keeps the planned survival test, switching and extended follow-up on the same KEYNOTE cohort", () => {
    expect(result("kn-pfs")).toMatchObject({ pmid: "33264544", result: { estimate: 0.6, hazards: "non-proportional" } });
    expect(result("kn-os-final")).toMatchObject({ pmid: "35427471", result: { hazards: "non-proportional", hypothesisTest: { pValue: 0.0359, prespecifiedAlpha: 0.0246 } } });
    expect(g.supersededBy("mcrc-kn-os-final")).toBe("mcrc-kn-os");
    expect(result("kn-five-year")).toMatchObject({ pmid: "39631622", result: { groups: [{ percent: 54.8 }, { percent: 44.2 }] } });
    expect(result("kn-switch").result).toMatchObject({ groups: [{ percent: 62 }] });
    for (const id of ["mcrc-kn-pfs", "mcrc-kn-os", "mcrc-left-os"]) {
      expect(g.standing(id).independentCohorts).toBe(1);
      expect(g.doubts(g.claims.get(id)!).some(d => d.key.endsWith("/non-proportional"))).toBe(false);
    }
  });

  it("distinguishes the two overlapping CheckMate comparisons and leaves the first-line choice unresolved", () => {
    expect(result("cm-first-pfs").pmid).toBe("39602630");
    expect(result("cm-all-pfs").pmid).toBe("39874977");
    expect(g.shareCohort("mcrc-cm-first-pfs", "mcrc-cm-all-pfs")).toBe(true);
    expect(g.bindings.get("mcrc-cm-all-pfs")).toMatchObject({ comparator: ["nivolumab"], population: { phase: ["metastatic-first-line", "metastatic-later-line"] } });
    const patient: Situation = { ...s.io, brafStatus: ["v600e"], rasStatus: ["wild-type"] };
    const choices = ["mcrc-pembrolizumab", "mcrc-nivo-ipi"];
    expect(eligible(patient)).toEqual(choices);
    expect(g.validatePlan(model, patient, choices).valid).toBe(false);
    expect(g.compareOptions(model, patient).pairs[0].relation).toBe("incomparable");
    expect(eligible({ ...patient, checkpointEligibility: ["ineligible"] })).toEqual(["mcrc-breakwater"]);
    expect(eligible({ ...patient, ...s.later })).toEqual(["mcrc-nivo-ipi-later"]);
    expect(g.claims.get("mcrc-no-direct-io")?.searches.map(search => search.found)).toEqual([10, 1, 19]);
  });

  it("uses primary side only within the measured wild-type branch and never substitutes unknown for wild type", () => {
    // State checkpointEligibility explicitly so deleting mismatchRepair isolates mismatchRepair even when dMMR+ineligible branches exist.
    const left: Situation = { ...s.wild, primarySide: ["left"], checkpointEligibility: ["eligible"] };
    expect(eligible(left)).toEqual(["mcrc-panitumumab"]);
    expect(eligible({ ...left, primarySide: ["right"] })).toEqual(["mcrc-bevacizumab"]);
    expect(eligible({ ...left, rasStatus: ["other-mutant"] })).toEqual(["mcrc-doublet-bev"]);
    expect(eligible({ ...left, brafStatus: ["other-mutant"] })).toEqual([]);
    expect(eligible({ ...left, rasStatus: ["kras-g12c"], crcTripletFitness: ["meets-tribe2"] })).toEqual(["mcrc-doublet-bev", "mcrc-triplet"]);
    for (const key of ["mismatchRepair", "primarySide", "rasStatus", "brafStatus"] as const) {
      const patient = { ...left };
      delete patient[key];
      expect(options(patient).find(o => o.id === "mcrc-panitumumab")).toMatchObject({ eligibility: "undetermined", missingDimensions: [key] });
    }
    expect(result("right-os").result).toMatchObject({ analysis: "exploratory", confidenceInterval: { lower: 0.79, upper: 1.51 } });
    expect(result("side-interaction")).toMatchObject({ pmid: "28407110", result: { kind: "interaction-test", modifier: "Primary tumour side" } });
    expect(result("tribe-pfs").result).toMatchObject({ endpoint: "Progression-free survival 2", estimate: 0.74 });
  });

  it("distinguishes untreated BRAF disease from progression without prior pathway blockade", () => {
    expect(eligible({ ...s.wild, brafStatus: ["v600e"] })).toEqual(["mcrc-breakwater"]);
    expect(result("breakwater-os")).toMatchObject({ pmid: "40444708", result: { maturity: { final: false } } });
    expect(result("beacon-os")).toMatchObject({ pmid: "33503393", result: { estimate: 0.61, analysis: "secondary" } });
    expect(eligible({ ...s.beacon, priorCrcLines: ["one"] })).toEqual(["mcrc-beacon"]);
    expect(eligible({ ...s.beacon, priorCrcLines: ["two"] })).toEqual(["mcrc-beacon"]);
    expect(eligible({ ...s.beacon, priorCrcLines: ["three-or-more"] })).toEqual([]);
    expect(eligible({ ...s.beacon, priorRafMekEgfr: ["given"] })).toEqual([]);
  });

  it("keeps the KRAS and amplified HER2 branches distinct and grades single-arm response cautiously", () => {
    expect(eligible(s.code)).toEqual(["mcrc-sotorasib"]);
    expect(eligible({ ...s.code, priorKrasG12c: ["given"] })).toEqual([]);
    expect(eligible({ ...s.code, rasStatus: ["other-mutant"] })).toEqual([]);
    expect(eligible(s.mount)).toEqual(["mcrc-tucatinib"]);
    expect(eligible({ ...s.mount, priorHer2Targeted: ["given"] })).toEqual([]);
    expect(eligible({ ...s.mount, rasStatus: ["kras-g12c"] })).toEqual([]);
    expect(eligible({ ...s.mount, her2Status: ["not-amplified"] })).toEqual([]);
    expect(g.supersededBy("mcrc-mount-initial")).toBe("mcrc-mount-orr");
    expect(g.standing("mcrc-mount-orr").independentCohorts).toBe(1);
    expect(g.claims.get("mcrc-mount-orr")?.evidence[0].inference).toBe("single-arm");
    expect(["low", "very-low"]).toContain(g.gradeClaim("mcrc-mount-orr").tier);
    expect(options(s.mount).find(o => o.id === "mcrc-tucatinib")?.openDefeaters).toContain("mcrc-mount-no-control");
    expect(g.claims.get("mcrc-no-first-line-her2-result")?.searches.flatMap(search => search.ongoingTrials ?? [])).toEqual(["NCT05253651"]);
  });

  it("follows the right-sided first-line strategy through qualifying progression and refractory disease", () => {
    const first: Situation = { ...s.wild, primarySide: ["right"] };
    const second: Situation = { ...s.raise, ...s.wild, ...s.later };
    const third: Situation = { ...s.sunlight, priorCrcLines: ["two"] };
    expect(g.validatePlan(model, [first, second, third], ["mcrc-bevacizumab", "mcrc-raise", "mcrc-sunlight"]).valid).toBe(true);
    expect(eligible({ ...second, crcRaiseProgression: ["outside"] })).toEqual([]);
    expect(eligible({ ...second, priorCrcLines: ["two"] })).toEqual([]);
  });

  it("separates the SUNLIGHT prior-line limit from FRESCO prior salvage exposure", () => {
    expect(eligible({ ...s.sunlight, priorCrcLines: ["two"] })).toEqual(["mcrc-sunlight"]);
    expect(eligible({ ...s.sunlight, priorCrcLines: ["three-or-more"] })).toEqual([]);
    expect(eligible({ ...s.fresco, crcSalvage: ["after-regorafenib"] })).toEqual(["mcrc-fruquintinib"]);
    expect(eligible({ ...s.fresco, crcSalvage: ["after-trifluridine-tipiracil"] })).toEqual(["mcrc-fruquintinib"]);
    expect(eligible({ ...s.fresco, crcChemoRefractory: ["no"] })).toEqual([]);
  });

  it("links all new papers from trials and traces every new and reused result", () => {
    const MCRC_BATCH_RESULTS: Record<string, readonly string[]> = {
      "25877855": ["mcrc-raise-os", "mcrc-raise-safety"],
      "28407110": ["mcrc-side-interaction"],
      "32164906": ["mcrc-tribe-pfs", "mcrc-tribe-safety"],
      "33264544": ["mcrc-kn-pfs", "mcrc-kn-pfs-mean", "mcrc-kn-pfs-median-interim"],
      "37071094": ["mcrc-paradigm-safety"],
      "37133585": ["mcrc-sunlight-os", "mcrc-sunlight-pfs"],
      "37142372": ["mcrc-mount-safety", "mcrc-mount-initial"],
      "37331369": ["mcrc-fresco-os", "mcrc-fresco-safety"],
      "37870968": ["mcrc-code-pfs", "mcrc-code-safety"],
      "39602630": ["mcrc-cm-first-pfs", "mcrc-cm-first-safety"],
      "39631622": ["mcrc-kn-os", "mcrc-kn-five-year", "mcrc-kn-switch"],
      "39874977": ["mcrc-cm-all-pfs", "mcrc-cm-all-safety"],
      "40444708": ["mcrc-breakwater-safety"],
      "41526345": ["mcrc-mount-stop", "mcrc-mount-orr", "mcrc-mount-os"],
    };
    for (const p of papers.entities) expect(graph().incoming(p.id).get("trial")?.length, p.id).toBeGreaterThan(0);
    const ids = slice.bindings.map(b => b.result).sort();
    expect(slice.claims.flatMap(c => c.evidence?.flatMap(l => l.result ? [l.result] : []) ?? []).sort()).toEqual(ids);
    for (const [pmid, resultIds] of Object.entries(MCRC_BATCH_RESULTS)) for (const id of resultIds) {
      expect((paperResults[pmid] ?? []).some(r => "id" in r && r.id === id), `${pmid}:${id}`).toBe(true);
      expect(ids).toContain(id);
      expect(g.results.get(id)?.pmid).toBe(pmid);
    }
    expect(new Set(ids.map(id => g.results.get(id)!.pmid)).size).toBe(17);
    const openSurrogate = new Set(["mcrc-cm-first-pfs", "mcrc-cm-all-pfs", "mcrc-tribe-pfs"]);
    for (const input of g.inputs.filter(i => i.use === "metastatic-colorectal-plan")) {
      const standing = g.inputStanding(input);
      expect(standing.unsourcedValues, input.id).toEqual([]);
      if (input.claim === "mcrc-mount-orr") {
        expect(standing.verdict).toBe("contested");
        expect(standing.open.join(" ")).toContain("mcrc-mount-no-control");
      } else if (openSurrogate.has(input.claim!)) {
        expect(standing.verdict, input.id).toBe("contested");
      } else expect(standing.verdict, input.id).toBe("traceable");
    }
  });
});
