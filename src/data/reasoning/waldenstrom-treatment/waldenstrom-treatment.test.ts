import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { compareOptionsForBoard } from "@/lib/reasoning/tumor-board";
import { first } from "./situations";
const modelId = "waldenstrom-treatment-decision";

const graph = argumentGraph();
const model = decisionModels.find(m => m.id === modelId)!;

describe("Waldenström treatment", () => {
  it("uses the pooled StiL result in favour of BR and keeps its limits visible", () => {
    const br = model.options.find(o => o.id === "wm-bendamustine-rituximab")!;
    expect(br.argumentsFor.map(a => a.claim)).toContain("wm-stil-pfs");
    expect(br.argumentsAgainst.map(a => a.claim)).not.toContain("wm-stil-pfs");
    const options = compareOptionsForBoard(graph, model, first).options;
    expect(options.find(o => o.id === br.id)?.openDefeaters).toContain("wm-br-practice-igm-flare");
    expect(options.find(o => o.id === "wm-drc")?.openDefeaters).toContain("wm-drc-response-igm-flare");
  });

  it("keeps the flare rates on iNNOVATE's own arms and identifies the final PFS analysis", () => {
    expect(graph.results.get("wm-innovate-flare")?.result).toMatchObject({
      cohort: "wm-innovate", groups: [{ percent: 8 }, { percent: 47 }],
    });
    expect(graph.results.get("wm-innovate-pfs")?.result).toMatchObject({ estimate: 0.25, maturity: { final: true } });
    expect(graph.claims.get("wm-bruin-toxicity")?.statement).toContain("1 treatment-related death from necrotising pneumonia");
  });
});
