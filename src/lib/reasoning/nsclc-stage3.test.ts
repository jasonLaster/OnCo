import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { nsclcStage3 } from "@/data/reasoning/nsclc-stage3";
import { COMPILED_MODEL_IDS, compiledToolConfig } from "@/lib/compiled-decision-tools";
import { graph } from "@/lib/graph";
import { evaluateDecision } from "./decision";
import { compileDecisionModelToTool, distinguishingDimensions } from "./decision-compiler";
import { contraindicationAlertsFor, optionDrugs } from "./patient-safety";
import { compareOptions, validatePlan } from "./reasoner";
import type { Situation } from "./situation";

const g = argumentGraph();
const model = decisionModels.find(m => m.id === "nsclc-stage3-decision")!;
const staging: Situation = { cancer: "nsclc", clinicalStage: ["III"], lungStage: ["IIIB"] };
const post: Situation = { ...staging, resectability: ["locally-advanced"], nsclcCrt: ["after-concurrent-stable"] };
const wild: Situation = { ...post, driverAlteration: ["no-egfr-alk"], pdl1TumourCells: ["1-to-49"] };
const row = (patient: Situation, id: string) => evaluateDecision(g, model, patient).find(o => o.id === "siii-" + id)!;

describe("Unresectable stage III NSCLC", () => {
  it("distinguishes reviewing an indication at staging from giving a drug", () => {
    for (const patient of [staging, { ...staging, driverAlteration: ["egfr-sensitizing"] } satisfies Situation]) {
      const reviews = evaluateDecision(g, model, patient).filter(o => o.applies);
      expect(reviews.map(o => o.id)).toContain("siii-review-pathway");
      for (const review of reviews) expect(optionDrugs(model.options.find(o => o.id === review.id)!)).toEqual([]);
    }
    expect(row(staging, "pacific").missingDimensions).toEqual(expect.arrayContaining(["resectability", "nsclcCrt", "driverAlteration", "pdl1TumourCells"]));
    expect(row(post, "laura").eligibility).toBe("undetermined");
  });

  it.each(["nsclc", "stage-iii-unresectable-nsclc"])("reaches the same consolidation evidence through %s", cancer => {
    const p = { ...wild, cancer };
    expect(row(p, "pacific").applies).toBe(true);
    expect(row(p, "early").eligibility).toBe("ineligible");
    expect(row(p, "laura").eligibility).toBe("ineligible");
    expect(row({ ...p, driverAlteration: ["egfr-sensitizing"] }, "laura").applies).toBe(true);
  });

  it("keeps progression, resectable disease and metastatic disease out of consolidation", () => {
    const outside: Situation[] = [{ ...wild, nsclcCrt: ["progressed"] }, { ...wild, resectability: ["resectable"] },
      { ...wild, clinicalStage: ["IV"] }];
    for (const p of outside) for (const id of ["pacific", "gem", "laura", "sequential", "low", "alk"]) {
      expect(row(p, id).eligibility).toBe("ineligible");
    }
  });

  it("separates a post hoc subgroup from the European indication and checks pulmonary risk", () => {
    const low: Situation = { ...wild, pdl1TumourCells: ["below-1"] };
    expect(row(low, "pacific").eligibility).toBe("ineligible");
    // The only argument for is the guideline's record of the United States approval, which sets no staining threshold.
    expect(row(low, "low").argumentsFor.map(a => a.claim)).toEqual(["siii-us-practice"]);
    expect(g.claims.get("siii-us-practice")?.statement).toContain("FDA approval without a tumour staining threshold");
    expect(g.supersededBy("siii-low-os-intermediate")).toBe("siii-low-os");
    expect(g.results.get("siii-low-os")?.result).toMatchObject({ estimate: 1.15 });
    expect(g.claims.get("siii-low-os")?.evidence[0].inference).toBe("randomized-subgroup");
    const warnings = contraindicationAlertsFor(g, model, { ...wild, priorIld: ["history-of-ild"] });
    expect(warnings).toContainEqual(expect.objectContaining({ option: "siii-pacific", gate: "ild-checkpoint", severity: "warning" }));
  });

  it("reuses LAURA and limits the inference from the EGFR subgroup of PACIFIC", () => {
    const p: Situation = { ...post, driverAlteration: ["egfr-sensitizing"] };
    for (const nsclcCrt of ["after-sequential-stable", "after-concurrent-stable"] as const) {
      const patient = { ...p, nsclcCrt: [nsclcCrt] };
      expect(row(patient, "pacific").eligibility).toBe("ineligible");
      const drug = row(patient, "laura");
      expect(drug.argumentsFor.map(a => a.claim)).toContain("wave9h-laura-pfs-hr-claim");
      expect(drug.argumentsAgainst.map(a => a.claim)).toEqual(["wave9h-laura-os-hr-claim", "wave9h-laura-grade3-claim"]);
    }
    expect(g.results.get("wave9h-laura-pfs-hr")?.result).toMatchObject({ estimate: 0.16 });
    expect(g.results.get("siii-egfr-os")?.result).toMatchObject({ estimate: 1.02, analysis: "post-hoc" });
  });

  it("keeps the sequential subgroup and pooled result separate, with unresolved questions", () => {
    const p: Situation = { ...wild, nsclcCrt: ["after-sequential-stable"] };
    expect(row(p, "pacific").applies).toBe(false);
    expect(row(p, "gem").applies).toBe(true);
    expect(row(p, "sequential").uncertainties[0].claim).toBe("siii-sequential-gap");
    expect(g.results.get("siii-five-sequential")?.result).toMatchObject({ confidenceInterval: { lower: 0.49, upper: 1.18 } });
    expect(row({ ...p, driverAlteration: ["alk-rearranged"] }, "alk").uncertainties[0].claim).toBe("siii-alk-gap");
    expect(g.claims.get("siii-alk-gap")?.searches.flatMap(s => s.ongoingTrials ?? [])).toContain("NCT05170204");
  });

  it("argues against starting durvalumab early and escalating radiation without equating the two trials", () => {
    const p: Situation = { ...staging, resectability: ["locally-advanced"], nsclcCrt: ["planning-concurrent"] };
    const comparison = compareOptions(g, model, p);
    // PACIFIC-2 (siii-early) has no worse-survival guard trigger -> contested; RTOG 0617 74 Gy (siii-high, OS HR 1.38)
    // triggers the Release 1 survival guard -> not-supported.
    expect(comparison.options.find(o => o.id === "siii-early")).toMatchObject({ verdict: "contested", for: [] });
    expect(comparison.options.find(o => o.id === "siii-high")).toMatchObject({
      verdict: "not-supported",
      for: [],
      survivalGuard: expect.objectContaining({ triggered: true }),
    });
    expect(g.results.get("siii-dose-os")?.result).toMatchObject({ group: "74 Gy", referenceGroup: "60 Gy", estimate: 1.38 });
    expect(validatePlan(g, model, p, ["siii-high", "siii-standard"], []).issues.some(i => i.kind === "conflict")).toBe(true);
    expect(g.bindings.get("siii-early-pfs")?.comparatorKind).toBe("placebo");
  });

  it("keeps both PACIFIC update chains intact and every new report reachable from its trial", () => {
    for (const [first, intermediate, latest] of [
      ["wave9h-pacific-os-primary", "siii-pacific-update", "wave9h-pacific-os-hr"],
      ["wave9h-pacific-pfs-primary", "wave9h-pacific-pfs-intermediate", "wave9h-pacific-pfs-hr"],
    ]) {
      expect(g.supersededBy(first)).toBe(intermediate);
      expect(g.supersededBy(intermediate)).toBe(latest);
      expect(g.supersededBy(latest)).toBeUndefined();
    }
    for (const binding of nsclcStage3.bindings) expect(g.results.has(binding.result)).toBe(true);
    const NSCLC_STAGE3_PAPER_IDS = [
      "paper-pacific-31622733", "paper-pacific-32209338", "paper-pacific-36841540",
      "paper-pacific-38455595", "paper-pacific-2-41082707", "paper-gemstone-301-35038429",
    ] as const;
    expect(NSCLC_STAGE3_PAPER_IDS).toHaveLength(6);
    for (const id of NSCLC_STAGE3_PAPER_IDS) {
      const paper = graph().must(id);
      expect(paper.kind, id).toBe("paper");
      const trials = graph().incoming(paper.id).get("trial") ?? [];
      expect(trials.some(t => t.kind === "trial" && t.keyPapers?.includes(paper.id)), paper.id).toBe(true);
    }
  });

  it("compiles into a decision aid whose ALK card quotes its sources", () => {
    // The published aid's questions are written elsewhere; a config that asks nothing is enough to show every option
    // card carries the words of a source.
    const config = {
      ...compiledToolConfig(COMPILED_MODEL_IDS[0])!,
      cancerId: "nsclc", entityIds: ["nsclc"], questions: [],
      unasked: distinguishingDimensions(model).map(dimension => ({ dimension, label: dimension, reason: "Not asked here." })),
    };
    const tool = compileDecisionModelToTool(g, model, config);
    const alk = tool.cards.find(c => c.id === "siii-alk")!;
    expect(alk.quotes.length).toBeGreaterThan(0);
    const claims = ["siii-alk-tki-rwpfs", "siii-alk-tki-toxicity"].map(id => g.claims.get(id)!);
    const texts = claims.flatMap(c => c.evidence.map(l => l.quote!.text));
    for (const q of alk.quotes) expect(texts).toContain(q.text);
    for (const option of model.options) expect(tool.cards.find(c => c.id === option.id)!.quotes.length, option.id).toBeGreaterThan(0);
  });

  it("states the two-sided p-value of the RTOG 0617 dose comparison", () => {
    expect(g.results.get("siii-dose-os")?.result).toMatchObject({ hypothesisTest: { sidedness: "two-sided", pValue: 0.008 } });
  });
});
