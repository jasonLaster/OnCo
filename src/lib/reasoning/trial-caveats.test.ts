import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { argumentData, argumentGraph, decisionModels } from "@/data/reasoning";
import { convexEditionBase } from "@/lib/convex-edition";
import { POOL_BUNDLE_FORMAT } from "@/lib/pool-bundle";
import { EntitySchema } from "@/lib/schema";
import { ArgumentGraph, trialRulesFrom } from "./argument";
import { RuleSchema, type Rule } from "./criterion";
import { compileDecisionReport } from "./decision-report-schema";
import type { Situation } from "./situation";

const APHINITY_NODE_NEG_RULE: Rule = RuleSchema.parse({
  id: "aphinity-reg-12",
  subject: { kind: "trial", id: "aphinity" },
  statedAs: "excluded",
  criterion: {
    not: {
      atom: "dimension",
      dimension: "axillaryNodes",
      values: ["none"],
    },
  },
  reach: { kind: "all" },
  source: {
    kind: "registry",
    ref: "NCT01358877",
    path: "waves/wave02/in/aphinity.json",
    quote: "* Any node-negative tumor",
    quoteSha256: "e3ebad739794aa752f549234f844fe836f1400e5706781a2841777c53d215284",
  },
  trust: "checked",
  lost: [],
});

const KEYNOTE_ECOG_RULE: Rule = RuleSchema.parse({
  id: "keynote-024-189-reg-4",
  subject: { kind: "trial", id: "keynote-024-189" },
  statedAs: "required",
  criterion: {
    atom: "number",
    quantity: "ecogScore",
    unit: "score",
    min: 0,
    max: 1,
  },
  reach: { kind: "all" },
  source: {
    kind: "registry",
    ref: "NCT02142738",
    path: "waves/wave01/in/keynote-024-189.json",
    quote: "* Performance status of 0 or 1 on the Eastern Cooperative Oncology Group (ECOG) Performance Status",
    quoteSha256: "e515e0617b24233f14f04abdde4c46fd5377281206be12d9f20a3c259fbd8afe",
  },
  trust: "checked",
  lost: [],
});

const CHECKMATE_9LA_ECOG_RULE: Rule = RuleSchema.parse({
  id: "checkmate-9la-reg-3",
  subject: { kind: "trial", id: "checkmate-9la" },
  statedAs: "required",
  criterion: {
    atom: "number",
    quantity: "ecogScore",
    unit: "score",
    min: 0,
    max: 1,
  },
  reach: { kind: "all" },
  source: {
    kind: "registry",
    ref: "NCT03215706",
    path: "waves/wave01/in/checkmate-9la.json",
    quote: "* Eastern Cooperative Oncology Group (ECOG) Performance Status of \u2264 1",
    quoteSha256: "40f714440e2f45044b1fd33afc49967e1c541e7005bd57cde83cddeb53f88eea",
  },
  trust: "checked",
  lost: [],
});

function graphWithTrialRules(rules: readonly Rule[]): ArgumentGraph {
  const base = argumentGraph();
  return new ArgumentGraph(argumentData, base.results, {
    cancerParents: base.cancerParents,
    analysisLinks: base.analysisLinks,
    trialRules: rules,
  });
}

describe("Q2 trial entry-rule caveats", () => {
  it("surfaces APHINITY aphinity-reg-12 as a caveat on ypN0 without removing opt-her2-hp-continuation", () => {
    const model = decisionModels.find(m => m.id === "her2-residual-adjuvant-decision")!;
    const baseGraph = argumentGraph();
    const withRules = graphWithTrialRules([APHINITY_NODE_NEG_RULE]);

    const ypn0Patient: Situation = { ...model.situation, residualNodes: ["ypn0"] };
    const before = baseGraph.compareOptions(model, ypn0Patient);
    const after = withRules.compareOptions(model, ypn0Patient);

    const optBefore = before.options.find(o => o.id === "opt-her2-hp-continuation")!;
    const optAfter = after.options.find(o => o.id === "opt-her2-hp-continuation")!;

    // Q2: option eligibility and verdict are NEVER changed by trial entry caveats
    expect(optAfter.applies).toBe(optBefore.applies);
    expect(optAfter.eligibility).toBe(optBefore.eligibility);
    expect(optAfter.verdict).toBe(optBefore.verdict);
    expect(after.ranking).toEqual(before.ranking);

    expect(optAfter.trialCaveats).toHaveLength(1);
    const caveat = optAfter.trialCaveats[0]!;
    expect(caveat.ruleId).toBe("aphinity-reg-12");
    expect(caveat.trialId).toBe("aphinity");
    expect(caveat.trialLabel).toBe("APHINITY");
    expect(caveat.trust).toBe("checked");
    expect(caveat.source.kind).toBe("registry");
    if (caveat.source.kind === "registry") {
      expect(caveat.source.ref).toBe("NCT01358877");
      expect(caveat.source.quote).toBe("* Any node-negative tumor");
    }
    expect(caveat.reason).toContain("node-negative");
    expect(caveat.reason).not.toMatch(/[\u2013\u2014]/);
    expect(caveat.reason).not.toContain("axillaryNodes");
    expect(caveat.reason).not.toContain("aphinity-reg-12");

    // Node-positive or unknown residualNodes does not fire the caveat
    const ypnPos = withRules.compareOptions(model, { ...model.situation, residualNodes: ["ypn-positive"] });
    expect(ypnPos.options.find(o => o.id === "opt-her2-hp-continuation")!.trialCaveats).toEqual([]);

    const unknownNodes = withRules.compareOptions(model, model.situation);
    expect(unknownNodes.options.find(o => o.id === "opt-her2-hp-continuation")!.trialCaveats).toEqual([]);
  });

  it("surfaces ECOG 0 to 1 caveats on metastatic-nsclc-1l-decision for ECOG 2 without removing options", () => {
    const model = decisionModels.find(m => m.id === "metastatic-nsclc-1l-decision")!;
    const baseGraph = argumentGraph();
    const withRules = graphWithTrialRules([KEYNOTE_ECOG_RULE, CHECKMATE_9LA_ECOG_RULE]);

    const ecog2Patient: Situation = {
      ...model.situation,
      phase: ["metastatic-first-line"],
      driverAlteration: ["no-egfr-alk"],
      pdl1TumourCells: ["50-or-more"],
      performanceStatus: ["2"],
    };
    const before = baseGraph.compareOptions(model, ecog2Patient);
    const after = withRules.compareOptions(model, ecog2Patient);

    expect(after.ranking).toEqual(before.ranking);
    for (const optId of ["opt-mnsclc-pembrolizumab", "opt-mnsclc-keynote-189", "opt-mnsclc-9la"]) {
      const b = before.options.find(o => o.id === optId)!;
      const a = after.options.find(o => o.id === optId)!;
      expect(a.eligibility, optId).toBe(b.eligibility);
      expect(a.verdict, optId).toBe(b.verdict);
      expect(a.trialCaveats.length, optId).toBeGreaterThanOrEqual(1);
      expect(a.trialCaveats[0]!.trust).toBe("checked");
      expect(a.trialCaveats[0]!.reason).toContain("ECOG performance status 0 to 1");
      expect(a.trialCaveats[0]!.reason).toContain("2");
      expect(a.trialCaveats[0]!.reason).not.toMatch(/[\u2013\u2014]/);
    }

    // ECOG 0-1 meets the criterion and fires zero caveats
    const ecog01 = withRules.compareOptions(model, { ...ecog2Patient, performanceStatus: ["0-1"] });
    expect(ecog01.options.find(o => o.id === "opt-mnsclc-keynote-189")!.trialCaveats).toEqual([]);
    expect(ecog01.options.find(o => o.id === "opt-mnsclc-9la")!.trialCaveats).toEqual([]);
  });

  it("never fires quoted, inferred, rejected, permitted, or unmatched non-all reach rules as caveats", () => {
    const model = decisionModels.find(m => m.id === "her2-residual-adjuvant-decision")!;
    const ypn0Patient: Situation = { ...model.situation, residualNodes: ["ypn0"] };

    const nonConstrainingRules: Rule[] = [
      { ...APHINITY_NODE_NEG_RULE, id: "aphinity-quoted", trust: "quoted" },
      { ...APHINITY_NODE_NEG_RULE, id: "aphinity-inferred", trust: "inferred" },
      { ...APHINITY_NODE_NEG_RULE, id: "aphinity-rejected", trust: "rejected" },
      { ...APHINITY_NODE_NEG_RULE, id: "aphinity-permitted", statedAs: "permitted" },
      { ...APHINITY_NODE_NEG_RULE, id: "aphinity-cohort-reach", reach: { kind: "cohort", text: "Cohort B" } },
    ];

    const g = graphWithTrialRules(nonConstrainingRules);
    const cmp = g.compareOptions(model, ypn0Patient);
    const opt = cmp.options.find(o => o.id === "opt-her2-hp-continuation")!;
    expect(opt.trialCaveats).toEqual([]);

    // When cohort reach matches explicitly, the checked cohort rule does fire
    const matchedReach = g.compareOptions(model, ypn0Patient, {
      patientFacts: { facts: {}, reach: { cohort: "Cohort B" } },
    });
    const optMatched = matchedReach.options.find(o => o.id === "opt-her2-hp-continuation")!;
    expect(optMatched.trialCaveats.map(c => c.ruleId)).toEqual(["aphinity-cohort-reach"]);
  });

  it("compiles checked trialRules onto CompiledOptionCard for zero-extra-read Explorer evaluation", () => {
    const model = decisionModels.find(m => m.id === "her2-residual-adjuvant-decision")!;
    const g = graphWithTrialRules([
      APHINITY_NODE_NEG_RULE,
      { ...APHINITY_NODE_NEG_RULE, id: "aphinity-quoted-not-compiled", trust: "quoted" },
      { ...APHINITY_NODE_NEG_RULE, id: "aphinity-rejected-not-compiled", trust: "rejected" },
    ]);

    const compiled = compileDecisionReport(g, model, "her2-residual");
    const hpCard = compiled.cards.find(c => c.optionId === "opt-her2-hp-continuation")!;
    expect(hpCard.trialRules?.map(r => r.id)).toEqual(["aphinity-reg-12"]);
  });

  it("automatically loads persisted trial entryRules through argumentGraph() and compileDecisionReport without manual options.trialRules", async () => {
    const base = convexEditionBase();
    expect(base).toBeTruthy();
    const aphinity = base!.entities.find(e => e.id === "aphinity" && e.kind === "trial");
    expect(aphinity).toBeTruthy();

    const persistedTrial = EntitySchema.parse({
      ...aphinity,
      entryRules: [
        APHINITY_NODE_NEG_RULE,
        { ...APHINITY_NODE_NEG_RULE, id: "aphinity-quoted-ignored", trust: "quoted" },
        { ...APHINITY_NODE_NEG_RULE, id: "aphinity-rejected-ignored", trust: "rejected" },
      ],
    });
    expect(persistedTrial.kind).toBe("trial");
    if (persistedTrial.kind === "trial") {
      expect(persistedTrial.entryRules).toHaveLength(3);
      expect(trialRulesFrom([persistedTrial]).get("aphinity")?.map(r => r.id)).toEqual([
        "aphinity-reg-12",
        "aphinity-quoted-ignored",
      ]);
    }

    const dir = mkdtempSync(join(tmpdir(), "onco-trial-rules-"));
    const bundlePath = join(dir, "trial-rules.json");
    const prevOverlay = process.env.ONCO_POOL_OVERLAY;
    try {
      writeFileSync(
        bundlePath,
        JSON.stringify({
          format: POOL_BUNDLE_FORMAT,
          pool: "test-trial-rules",
          wave: "test",
          entities: [persistedTrial],
        }),
      );
      process.env.ONCO_POOL_OVERLAY = bundlePath;
      vi.resetModules();
      const freshReasoning = await import("@/data/reasoning");
      const freshGraph = freshReasoning.argumentGraph();
      const freshModel = freshReasoning.decisionModels.find(m => m.id === "her2-residual-adjuvant-decision")!;
      const compiled = compileDecisionReport(freshGraph, freshModel, "her2-residual");
      const hpCard = compiled.cards.find(c => c.optionId === "opt-her2-hp-continuation")!;
      expect(hpCard.trialRules?.map(r => r.id)).toEqual(["aphinity-reg-12"]);
    } finally {
      if (prevOverlay === undefined) delete process.env.ONCO_POOL_OVERLAY;
      else process.env.ONCO_POOL_OVERLAY = prevOverlay;
      vi.resetModules();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
