import { describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning/index";
import { ArgumentGraph } from "./argument";
import { gradeClaim } from "./reasoner";

/** The graph with one result edited, so a rule can be tested without its evidence. */
function edited(g: ArgumentGraph, id: string, change: Record<string, unknown>): ArgumentGraph {
  const cited = g.results.get(id)!;
  const results = new Map(g.results);
  results.set(id, { ...cited, result: { ...cited.result, ...change } } as typeof cited);
  return Object.assign(Object.create(ArgumentGraph.prototype), g, { results, laterCut: undefined, derived: undefined });
}
const imprecise = (g: ArgumentGraph, id: string) => gradeClaim(g, id).ledger.some(e => e.domain === "imprecision" && e.steps > 0);

describe("an interim report replaced by a final one", () => {
  const g = argumentGraph();
  const katherine = "her2-tdm1-idfs-residual";

  it("KATHERINE's final hazard ratio answers the immaturity of every figure in the interim report", () => {
    expect(imprecise(g, katherine)).toBe(false);
    expect(gradeClaim(g, katherine).tier).toBe("moderate");
  });

  it("needs the recorded link between the two reports", () => {
    const final = g.claims.get(katherine)!.evidence.map(l => l.result!).find(id => g.supersedes(id) && g.results.get(id)!.pmid === "39813643")!;
    expect(imprecise(edited(g, final, { supersedes: undefined }), katherine)).toBe(true);
  });

  it("needs a final estimate with an interval", () => {
    const final = g.claims.get(katherine)!.evidence.map(l => l.result!).find(id => g.supersedes(id) && g.results.get(id)!.pmid === "39813643")!;
    expect(imprecise(edited(g, final, { confidenceInterval: undefined }), katherine)).toBe(true);
  });

  it("a later median without a tested ratio does not answer an interim hazard ratio (DeLLphi-304)", () => {
    expect(imprecise(g, "sclc-dellphi304-os")).toBe(true);
  });

  it("does not answer an interval that crosses no effect, or an opposing subgroup", () => {
    expect(imprecise(g, "mel-adjuvant-dabrafenib-trametinib-rfs")).toBe(true);
    for (const id of ["gge-toga-os", "rcc-1l-nivolumab-cabozantinib-os-narrowing", "hrpos-abemaciclib-os-node-positive"]) {
      expect(gradeClaim(g, id).ledger.some(e => e.domain === "inconsistency" && e.steps === 1), id).toBe(true);
    }
  });

  it("a subgroup's own p-value is not read as an interaction test (ARASENS, Japan)", () => {
    const grade = gradeClaim(g, "mprost-arasens-os");
    expect(grade.ledger.some(e => e.domain === "inconsistency" && e.steps > 0)).toBe(false);
    expect(grade.ledger.some(e => e.keys.some(k => k.endsWith("39527466-jp-os-hr/agreeing-subgroup")))).toBe(true);
    // EXAM's RET M918T-negative interval leaves out the whole-trial ratio, so it still counts as disagreement.
    expect(gradeClaim(g, "thy-exam-pfs").ledger.some(e => e.domain === "inconsistency" && e.steps === 1)).toBe(true);
  });
});
