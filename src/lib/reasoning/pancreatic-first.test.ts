import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { pancreaticFirstTreatmentTool } from "@/data/decision-tools/pancreatic-first-treatment";
import { ADJUVANT, BORDERLINE, LOCAL, MET, RESECTABLE, fit, goodPS, jaundiced, lessFit, noCombination } from "@/data/reasoning/pancreatic-first/situations";
import { evaluateDecision } from "./decision";
import type { Situation } from "./situation";

const graph = argumentGraph();
const model = decisionModels.find(m => m.id === "pancreatic-first-decision")!;
const options = (s: Situation) => evaluateDecision(graph, model, s).filter(o => o.applies).map(o => o.id);

describe("pancreatic first treatment", () => {
  it("links each card once and connects every card number to its consumer or a named gap", () => {
    const tool = pancreaticFirstTreatmentTool;
    const cards = graph.consumers.filter(c => c.tool === tool.id);
    expect(cards.map(c => c.card).sort()).toEqual(tool.cards.map(c => c.id).sort());
    for (const input of graph.inputs.filter(i => i.use.startsWith(tool.id + "#"))) {
      const card = cards.find(c => c.card === input.use.split("#")[1]);
      expect(card).toBeDefined();
      if (input.claim) expect(card!.claims).toContain(input.claim);
      else expect(input.note).toBeTruthy();
    }
  });

  it("keeps scan class, current fitness and drainage separate from treatment after surgery", () => {
    expect(options(jaundiced(fit(RESECTABLE)))).toContain("panc-direct-resection");
    expect(options(jaundiced(fit(RESECTABLE)))).not.toContain("panc-biliary");
    expect(options(jaundiced(lessFit(RESECTABLE)))).toContain("panc-biliary");
    expect(options(fit(BORDERLINE))).toContain("panc-borderline-first");
    expect(options(noCombination(BORDERLINE))).not.toContain("panc-borderline-first");
    expect(options(goodPS(fit(ADJUVANT)))).toContain("panc-postop-modified");
    expect(options(goodPS(fit(RESECTABLE)))).not.toContain("panc-postop-modified");
    expect(options(noCombination(LOCAL))).toContain("panc-local-single");
    expect(options(noCombination(LOCAL))).not.toContain("panc-met-single");
  });

  it("never infers intensive chemotherapy eligibility from a fitness label alone", () => {
    expect(options(goodPS(fit(MET)))).toEqual(expect.arrayContaining(["panc-met-ff", "panc-met-nal", "panc-met-nab"]));
    expect(options(fit(MET))).not.toContain("panc-met-ff");
    expect(options(goodPS(lessFit(MET)))).not.toContain("panc-met-nal");
    expect(options(lessFit(MET))).toContain("panc-met-nab");
    expect(options(noCombination(MET))).toEqual(["panc-met-single", "panc-supportive"]);
  });

  it("updates estimates without replacing distinct landmarks or counting shared patients twice", () => {
    for (const endpoint of ["os", "dfs"]) {
      expect(graph.supersededBy(`panc-p24-${endpoint}-early-hr`)).toBe(`panc-p24-${endpoint}-final-hr`);
      expect(graph.supersededBy(`panc-p24-${endpoint}-3y`)).toBeUndefined();
      expect(graph.standing("panc-adjuvant-" + endpoint).independentCohorts).toBe(1);
    }
    expect(graph.impactOfResult("panc-p24-os-final-hr").cards).toContain("pancreatic-first-treatment#after-surgery-chemo");
  });
});
