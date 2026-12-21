import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { indolentMantleLymphoma } from "@/data/reasoning/indolent-mantle-lymphoma";
import {
  flAugment, flAxi, flFirst, mclEcho, mclPostBtk, mclSympatico, mclTriangle,
} from "@/data/reasoning/indolent-mantle-lymphoma/situations";
import { graph } from "@/lib/graph";
import { ArgumentGraph, type Claim } from "./argument";
import { evaluateDecision } from "./decision";
import { compareOptions, gradeClaim } from "./reasoner";

const g = argumentGraph();
const fl = decisionModels.find(m => m.id === "follicular-lymphoma-decision")!;
const mcl = decisionModels.find(m => m.id === "mantle-cell-lymphoma-decision")!;

const IML_PAPER_IDS = [
  "paper-gallium-final", "paper-relevance-six-year", "paper-augment-five-year", "paper-zuma-5-five-year",
  "paper-elara-follow-up", "paper-go29781-mosunetuzumab", "paper-go29781-mosunetuzumab-follow-up",
  "paper-triangle-updated", "paper-sympatico-primary", "paper-sympatico-final", "paper-zuma-2-three-year",
  "paper-zuma-2-five-year", "paper-bruin-mcl-primary", "paper-bruin-mcl-final",
] as const;

describe("Follicular and mantle cell lymphoma trial reasoning", () => {
  it("links each new paper from its trial and gives each bound result a cohort", () => {
    for (const id of IML_PAPER_IDS) {
      const paper = graph().must(id);
      expect(paper.kind, id).toBe("paper");
      if (paper.kind !== "paper") continue;
      expect(paper.trials, paper.id).not.toHaveLength(0);
      for (const trial of paper.trials ?? []) {
        expect(graph().get(trial), trial).toHaveProperty("keyPapers", expect.arrayContaining([paper.id]));
      }
    }
    for (const { result } of indolentMantleLymphoma.bindings) {
      expect(g.results.get(result)?.result, result).toHaveProperty("cohort", expect.stringMatching(/^iml-/));
    }
  });

  it("keeps initial and relapsed follicular lymphoma options separate and opens missing prior history", () => {
    const initial = evaluateDecision(g, fl, flFirst);
    expect(initial.find(o => o.id === "fl-lenalidomide-first")?.eligibility).toBe("applies");
    expect(initial.find(o => o.id === "fl-lenalidomide-relapse")?.eligibility).toBe("ineligible");
    expect(evaluateDecision(g, fl, { ...flAugment, flRituximab: undefined }).find(o => o.id === "fl-lenalidomide-relapse"))
      .toMatchObject({ eligibility: "undetermined", missingDimensions: ["flRituximab"] });
    expect(evaluateDecision(g, fl, { ...flAugment, flRituximab: ["refractory"] }).find(o => o.id === "fl-lenalidomide-relapse")?.eligibility)
      .toBe("ineligible");
    expect(g.supersededBy("iml-gallium-pfs-interim")).toBe("iml-gallium-pfs");
  });

  it("keeps later-line follicular lymphoma responses single-arm and leaves relative benefit open", () => {
    expect(compareOptions(g, fl, flAxi).pairs).toContainEqual(expect.objectContaining({
      a: "fl-axi-cel", b: "fl-mosunetuzumab", relation: "incomparable",
    }));
    for (const id of ["iml-zuma5-orr", "iml-elara-cr", "iml-mosun-cr"]) {
      expect(g.claims.get(id)?.evidence[0].inference).toBe("single-arm");
      expect(gradeClaim(g, id).basis).toBe("prognostic-cohort");
      expect(g.defeatersOn(id)).toEqual(expect.arrayContaining([expect.objectContaining({ status: "open" })]));
    }
  });

  it("keeps an unrelated survival comparison from lowering the grade of evidence on the claimed comparison", () => {
    const original = g.claims.get("iml-gallium-pfs")!;
    const unrelated = g.claims.get("iml-relevance-os")!.evidence[0];
    const claim: Claim = {
      ...original,
      id: "iml-test-survival-from-progression",
      outcome: { endpoint: "overall-survival" },
      evidence: [{ ...original.evidence[0], applicability: { endpoint: "The cited estimate measures progression or death." } }],
    };
    const grade = (c: Claim) => gradeClaim(new ArgumentGraph({
      claims: [c],
      bindings: [...g.bindings.values()].filter(b => c.evidence.some(l => l.result === b.result)),
      cohorts: [...g.cohorts.values()],
      defeaters: [],
      consumers: [],
      inputs: [],
    }, g.results, { cancerParents: g.cancerParents }), c.id).tier;
    expect(grade(claim)).toBe("moderate");
    expect(grade({ ...claim, evidence: [...claim.evidence, unrelated] })).toBe("moderate");
  });

  it("preserves the direct transplant comparison separately from the other TRIANGLE arm", () => {
    expect(g.bindings.get("iml-triangle-ai-i")?.comparator).not.toEqual(g.bindings.get("iml-triangle-ai-a")?.comparator);
    expect(compareOptions(g, mcl, mclTriangle).pairs).toContainEqual(expect.objectContaining({
      a: "mcl-triangle-ibrutinib-no-transplant", b: "mcl-triangle-ibrutinib-transplant",
      relation: "head-to-head", claims: expect.arrayContaining(["iml-triangle-ai-i"]),
    }));
    expect(evaluateDecision(g, mcl, mclEcho).find(o => o.id === "mcl-triangle-ibrutinib-transplant")?.eligibility).toBe("ineligible");
    expect(g.supersededBy("iml-triangle-ai-a-initial")).toBe("iml-triangle-ai-a");
  });

  it("distinguishes inhibitor-naive SYMPATICO from options after a covalent BTK inhibitor", () => {
    expect(evaluateDecision(g, mcl, mclSympatico).find(o => o.id === "mcl-ibrutinib-venetoclax")?.eligibility).toBe("applies");
    const relapsed = evaluateDecision(g, mcl, mclPostBtk);
    expect(relapsed.find(o => o.id === "mcl-ibrutinib-venetoclax")?.eligibility).toBe("ineligible");
    expect(relapsed.find(o => o.id === "mcl-pirtobrutinib")).toMatchObject({
      eligibility: "applies", uncertainties: expect.arrayContaining([expect.objectContaining({ claim: "iml-mcl-no-post-btk-sequence" })]),
    });
    expect(g.claims.get("iml-mcl-no-post-btk-sequence")?.searches[0].ongoingTrials).toContain("NCT06553872");
  });

  it("offers covalent BTK inhibitors alone only before a covalent BTK inhibitor, with the missing comparisons open", () => {
    const naive = evaluateDecision(g, mcl, mclSympatico);
    const after = evaluateDecision(g, mcl, mclPostBtk);
    for (const id of ["mcl-acalabrutinib", "mcl-zanubrutinib", "mcl-ibrutinib"]) {
      expect(naive.find(o => o.id === id)?.eligibility, id).toBe("applies");
      expect(after.find(o => o.id === id)?.eligibility, id).toBe("ineligible");
    }
    for (const id of ["iml-mcl-acalabrutinib-response", "iml-mcl-zanubrutinib-response",
      "iml-zuma5-fl-lymphoma-pfs", "iml-mosun-pfs", "iml-zuma2-os"]) {
      expect(g.defeatersOn(id), id).toEqual(expect.arrayContaining([expect.objectContaining({ status: "open" })]));
    }
  });

  it("states the final RELEVANCE estimate beside the six-year one and names who asked for the withdrawal", () => {
    const relevance = g.claims.get("iml-relevance-pfs")!;
    expect(relevance.statement).toContain("1.03 in the six-year report and 0.92 in the final registry analysis");
    const input = g.inputs.find(i => i.id === "iml-input-relevance-pfs")!;
    expect(input.values).toEqual([0.92]);
    expect(g.inputStanding(input).unsourcedValues).toEqual([]);
    expect(g.claims.get("iml-ibrutinib-us-withdrawal")?.statement).toContain("Pharmacyclics voluntarily asked");
  });
});
