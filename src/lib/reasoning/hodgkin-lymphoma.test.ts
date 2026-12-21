import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { hodgkinLymphoma } from "@/data/reasoning/hodgkin-lymphoma";
import * as s from "@/data/reasoning/hodgkin-lymphoma/situations";
import { graph } from "@/lib/graph";
import { evaluateDecision } from "./decision";
import { compareOptions } from "./reasoner";
import type { Situation } from "./situation";

const g = argumentGraph();
const model = decisionModels.find(m => m.id === "hodgkin-lymphoma-decision")!;
const option = (patient: Situation, id: string) => evaluateDecision(g, model, patient).find(o => o.id === id)!;

const HODGKIN_PAPER_IDS = [
  "paper-echelon-1-six-year-survival",
  "paper-aethera-five-year-pfs",
] as const;

describe("Classical Hodgkin lymphoma", () => {
  it("links both new reports from their trials and registers every cited cohort", () => {
    for (const id of HODGKIN_PAPER_IDS) {
      const paper = graph().must(id);
      expect(paper.kind, id).toBe("paper");
      if (paper.kind !== "paper") continue;
      expect(paper.trials).toHaveLength(1);
      expect(graph().get(paper.trials![0])).toHaveProperty("keyPapers", expect.arrayContaining([paper.id]));
    }
    for (const { result } of hodgkinLymphoma.bindings) {
      expect(g.results.get(result)?.result, result).toHaveProperty("cohort", expect.stringMatching(/^chl-/));
    }
  });

  it("keeps unsupported numbers out of decision text and accounts for every result", () => {
    const labels = model.options.flatMap(o => [o.label, ...[...o.argumentsFor, ...o.argumentsAgainst].map(a => a.summary)]);
    expect([...labels, ...hodgkinLymphoma.defeaters.map(d => d.statement), ...hodgkinLymphoma.inputs.map(i => i.label)]
      .filter(text => /[0-9]/.test(text))).toEqual([]);
    const cited = new Set(hodgkinLymphoma.claims.flatMap(c => c.evidence?.map(l => l.result) ?? []));
    for (const { result } of hodgkinLymphoma.bindings) {
      expect(cited.has(result) || Boolean(g.supersededBy(result)), result).toBe(true);
    }
  });

  it("excludes NLPHL even with otherwise matching classical stage, transplant or relapse details", () => {
    for (const situation of [s.hd16, s.echelon, s.aethera, s.keynote]) {
      expect(evaluateDecision(g, model, situation).some(o => o.applies)).toBe(true);
      const patient = { ...situation, cancer: "nodular-lymphocyte-predominant-hodgkin-lymphoma" };
      for (const o of evaluateDecision(g, model, patient)) {
        expect(o.eligibility, o.id).toBe("ineligible");
        expect(o.eligibilityGaps, o.id).toContainEqual(expect.objectContaining({ dimension: "cancer" }));
      }
    }
    expect(option({ ...s.echelon, cancer: "advanced-stage-classical-hodgkin-lymphoma" }, "chl-bv-avd").applies).toBe(true);
  });

  it("distinguishes the factorial estimates from whole regimens and argues against omission after a negative scan", () => {
    expect(g.bindings.get("chl-hd10-cycles")?.intervention).not.toEqual(g.bindings.get("chl-hd10-regimens")?.intervention);
    expect(option(s.hd16, "chl-short-combined").eligibility).toBe("applies");
    expect(option(s.hd16, "chl-omit-field").argumentsAgainst.map(a => a.claim)).toContain("chl-hd16-pfs");
    expect(option({ ...s.hd16, chlPetAfterAbvd: undefined }, "chl-omit-field")).toMatchObject({
      eligibility: "undetermined", missingDimensions: ["chlPetAfterAbvd"],
    });
  });

  it("separates the EORTC PET strata and keeps the longer escalation follow-up visible", () => {
    expect(option(s.h10U, "chl-omit-node-u").eligibility).toBe("applies");
    expect(option(s.h10F, "chl-omit-node-u").eligibility).toBe("ineligible");
    expect(option(s.h10U, "chl-escalate").eligibility).toBe("ineligible");
    expect(option(s.h10Positive, "chl-escalate").eligibility).toBe("applies");
    expect(compareOptions(g, model, s.h10Positive).pairs).toContainEqual(expect.objectContaining({
      relation: "head-to-head", claims: expect.arrayContaining(["chl-h10-pos"]),
    }));
    expect(g.defeatersOn("chl-h10-pos")).toContainEqual(expect.objectContaining({ id: "chl-h10-later" }));
  });

  it("keeps the advanced trials incomparable, including separate age limits and a dated search", () => {
    expect(compareOptions(g, model, s.hd21).pairs).toContainEqual(expect.objectContaining({
      a: "chl-nivo-avd", b: "chl-brecadd", relation: "incomparable",
    }));
    expect(g.claims.get("chl-no-direct")?.searches.map(x => [x.on, x.found])).toEqual([["2026-12-11", 0], ["2026-12-11", 2]]);
    for (const age of ["12-14", "61-70"] as const) {
      const patient = { ...s.swog, chlAge: [age] };
      expect(option(patient, "chl-nivo-avd").eligibility).toBe("applies");
      expect(option(patient, "chl-brecadd").eligibility).toBe("ineligible");
    }
    expect(option({ ...s.swog, chlAge: ["under-12"] }, "chl-nivo-avd").eligibility).toBe("ineligible");
    expect(evaluateDecision(g, model, s.hodgkin).every(o => o.eligibility === "undetermined")).toBe(true);
    expect(g.results.get("chl-swog-pfs")?.result).toMatchObject({ estimate: 0.45, context: { text: expect.stringContaining("second planned interim analysis") } });
    expect(g.defeatersOn("chl-swog-pfs")).toContainEqual(expect.objectContaining({ id: "chl-swog-older" }));
    expect(g.supersededBy("chl-echelon-interim")).toBe("chl-echelon-os");
  });

  it("requires prior ABVD and a negative interim scan before dropping bleomycin", () => {
    expect(option(s.hd21, "chl-drop-bleomycin").eligibility).toBe("ineligible");
    expect(option(s.rathl, "chl-drop-bleomycin").eligibility).toBe("applies");
    expect(option({ ...s.rathl, chlPetAfterAbvd: ["positive"] }, "chl-drop-bleomycin").eligibility).toBe("ineligible");
    expect(g.results.get("chl-rathl-pfs")?.result).toMatchObject({ timeOrigin: "registration", difference: { percentagePoints: 1.6 } });
  });

  it("separates high-risk consolidation from relapse and checks prior brentuximab response", () => {
    expect(option(s.aethera, "chl-consolidation").eligibility).toBe("applies");
    expect(option(s.aethera, "chl-pembro").eligibility).toBe("ineligible");
    expect(option({ ...s.aethera, chlPriorBv: ["responded"] }, "chl-consolidation").eligibility).toBe("ineligible");
    expect(option(s.keynote, "chl-consolidation").eligibility).toBe("ineligible");
    expect(option({ ...s.keynote, chlSetting: ["relapsed-asct-ineligible"] }, "chl-pembro").eligibility).toBe("applies");
    expect(option({ ...s.keynote, chlPriorCheckpoint: ["exposed"] }, "chl-pembro").eligibility).toBe("ineligible");
    expect(option({ ...s.keynote, chlPriorBv: ["did-not-respond"] }, "chl-pembro").eligibility).toBe("ineligible");
  });
});
