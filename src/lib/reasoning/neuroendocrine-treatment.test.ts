import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { neuroendocrineTreatment } from "@/data/reasoning/neuroendocrine-treatment";
import { decisionId } from "@/data/reasoning/neuroendocrine-treatment/decision";
import {
  cabinetExtrapancreatic, cabinetPancreatic, clarinet, netter1, netter2Eligibility, oclurandom,
} from "@/data/reasoning/neuroendocrine-treatment/situations";
import { graph } from "@/lib/graph";
import { evaluateDecision } from "./decision";
import { compareOptions } from "./reasoner";
import type { Situation } from "./situation";

const reasoning = argumentGraph();
const decision = decisionModels.find(model => model.id === decisionId)!;
const options = (patient: Situation) => new Map(evaluateDecision(reasoning, decision, patient).map(option => [option.id, option]));

const NEUROENDOCRINE_PAPER_IDS = [
  "paper-promid-long-term-os",
  "paper-netter-1-final-os",
  "paper-radiant-3-final-os",
  "paper-sunitinib-pnet-final-os",
  "paper-compete-edotreotide-lancet-2026",
  "paper-oclurandom-dotatate-lancet-oncol-2026",
] as const;

describe("Neuroendocrine treatment trial reasoning", () => {
  it("links each new paper to its registered trial and traces every binding to its analysis cohort", () => {
    for (const id of NEUROENDOCRINE_PAPER_IDS) {
      const paper = graph().must(id);
      expect(paper.kind, id).toBe("paper");
      if (paper.kind !== "paper") continue;
      expect(paper.trials?.length, paper.id).toBeGreaterThan(0);
      for (const trial of paper.trials ?? []) {
        expect(graph().get(trial), trial).toHaveProperty("keyPapers", expect.arrayContaining([paper.id]));
      }
    }
    for (const { result } of neuroendocrineTreatment.bindings) {
      expect(reasoning.results.get(result)?.result, result).toHaveProperty("cohort", expect.stringMatching(/^net-/));
    }
    expect(reasoning.cohorts.get("net-radiant4")?.trial).toBe("nct01524783");
    expect(reasoning.cohorts.get("net-cabinet-p")?.n).toBe(95);
    expect(reasoning.cohorts.get("net-cabinet-ep")?.n).toBe(203);
  });

  it("excludes poorly differentiated extrapulmonary NEC even when reported as grade three", () => {
    for (const [branch, id] of [
      [netter2Eligibility[1], "net-first-line-dotatate"],
      [cabinetPancreatic, "net-pancreatic-cabozantinib"],
      [cabinetExtrapancreatic, "net-extrapancreatic-cabozantinib"],
      [oclurandom, "net-pancreatic-dotatate"],
    ] as const) {
      const patient: Situation = { ...branch, netGrade: ["grade-3"], cancer: "grade-3-net" };
      expect(options(patient).get(id)?.eligibility, id).toBe("applies");
      for (const o of options({ ...patient, cancer: "extrapulmonary-nec" }).values()) {
        expect(o.eligibility, o.id).toBe("ineligible");
      }
    }
    expect(reasoning.claims.get("net-digestive-nec-platinum")).toMatchObject({
      situation: { cancer: "extrapulmonary-nec", netSetting: ["metastatic-first-line"] },
      intervention: ["carboplatin", "etoposide"],
    });
  });

  it("keeps the PROMID population and NETTER control limits visible", () => {
    for (const id of ["promid-ttp", "netter1-pfs", "netter2-pfs"]) {
      expect(reasoning.defeatersOn("net-" + id)).toContainEqual(expect.objectContaining({ status: "open" }));
    }
  });

  it("keeps lower-proliferation and higher-grade eligibility distinct and requires known receptor status for dotatate", () => {
    expect(options(clarinet).get("net-lanreotide")?.eligibility).toBe("applies");
    expect(options(clarinet).get("net-first-line-dotatate")?.eligibility).toBe("ineligible");
    for (const situation of netter2Eligibility) {
      expect(options(situation).get("net-first-line-dotatate")?.eligibility).toBe("applies");
      expect(options({ ...situation, netSstr: undefined }).get("net-first-line-dotatate"))
        .toMatchObject({ eligibility: "undetermined", missingDimensions: ["netSstr"] });
      expect(options({ ...situation, netSstr: ["mixed-or-negative"] }).get("net-first-line-dotatate")?.eligibility).toBe("ineligible");
    }
    expect(options({ ...netter2Eligibility[1], netKi67: ["above-55"] }).get("net-first-line-dotatate")?.eligibility).toBe("ineligible");
    expect(options({ ...netter2Eligibility[0], netKi67: ["above-20-through-55"] }).get("net-first-line-dotatate")?.eligibility).toBe("ineligible");
  });

  it("requires qualifying later-line therapy for CABINET and keeps midgut cross-trial options incomparable", () => {
    const patient: Situation = { ...netter1, netPrimary: ["midgut"], netFunctional: ["nonfunctioning"],
      netCabinetPrior: ["qualifying-prior-therapy"] };
    expect(options(patient).get("net-extrapancreatic-cabozantinib")?.eligibility).toBe("applies");
    expect(options({ ...patient, netCabinetPrior: ["no-qualifying-prior-therapy"] }).get("net-extrapancreatic-cabozantinib")?.eligibility)
      .toBe("ineligible");
    expect(options({ ...cabinetExtrapancreatic, netCabinetPrior: undefined }).get("net-extrapancreatic-cabozantinib"))
      .toMatchObject({ eligibility: "undetermined", missingDimensions: ["netCabinetPrior"] });
    const pairs = compareOptions(reasoning, decision, patient).pairs;
    for (const id of ["net-gi-lung-everolimus", "net-extrapancreatic-cabozantinib"]) {
      expect(pairs.find(pair => [pair.a, pair.b].includes("net-midgut-dotatate") && [pair.a, pair.b].includes(id)))
        .toMatchObject({ relation: "incomparable", claims: [] });
    }
  });

  it("distinguishes the pancreatic absence claims from COMPETE, retreatment and OCLURANDOM", () => {
    expect(options(oclurandom).get("net-pancreatic-dotatate")?.uncertainties.map(uncertainty => uncertainty.claim))
      .toEqual(["net-no-initial-dotatate-vs-everolimus", "net-no-initial-dotatate-vs-cabozantinib"]);
    expect(options({ ...oclurandom, netPriorPrrt: ["prior-prrt"] }).get("net-pancreatic-dotatate")?.eligibility).toBe("ineligible");
    expect(reasoning.claims.get("net-compete-pfs")?.intervention).toEqual(["itm-11"]);
    expect(reasoning.claims.get("net-oclurandom-dotatate-pfs")?.kind).toBe("rate");
    const searches = reasoning.claims.get("net-no-initial-dotatate-vs-everolimus")!.searches;
    expect(searches).toContainEqual(expect.objectContaining({ query: "query.id=NCT05773274", reading: expect.stringContaining("requires prior dotatate") }));
    expect(searches.flatMap(search => search.ongoingTrials ?? [])).toEqual([]);
  });

  it("uses final survival, keeps crossover visible and preserves the treated-only late safety population", () => {
    for (const id of ["promid", "netter1", "sun"]) {
      expect(reasoning.supersededBy(`net-${id}-os-initial`)).toBe(`net-${id}-os`);
      expect(reasoning.defeatersOn(`net-${id}-os`)).toEqual(expect.arrayContaining([
        expect.objectContaining({ id: `net-${id}-crossover` }),
      ]));
    }
    expect(reasoning.results.get("net-netter1-mds")?.result).toMatchObject({
      groupBasis: "single-group", groups: [{ numerator: 2, denominator: 111 }],
    });
  });
});
