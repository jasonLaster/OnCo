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
  it("does not fire APHINITY aphinity-reg-12 on post-neoadjuvant ypN0, but fires on primary-surgery or baseline cN0 without removing the option", () => {
    const model = decisionModels.find(m => m.id === "her2-residual-adjuvant-decision")!;
    const baseGraph = argumentGraph();
    const withRules = graphWithTrialRules([APHINITY_NODE_NEG_RULE]);

    // Post-neoadjuvant ypN0 (node-positive at diagnosis, e.g. cN1 -> ypN0, or unstated baseline nodes)
    // must NOT trigger APHINITY's primary-surgery node-negative exclusion.
    const ypn0BaselinePos: Situation = {
      ...model.situation,
      phase: ["post-neoadjuvant"],
      baselineNodalStatus: ["cN1"],
      residualNodes: ["ypn0"],
      axillaryNodes: ["none"],
    };
    expect(withRules.compareOptions(model, ypn0BaselinePos).options.find(o => o.id === "opt-her2-hp-continuation")!.trialCaveats).toEqual([]);

    const ypn0UnstatedBaseline: Situation = { ...model.situation, phase: ["post-neoadjuvant"], residualNodes: ["ypn0"] };
    expect(withRules.compareOptions(model, ypn0UnstatedBaseline).options.find(o => o.id === "opt-her2-hp-continuation")!.trialCaveats).toEqual([]);

    // Baseline node-negative at diagnosis (cN0) DOES fire aphinity-reg-12 without removing the option
    const cn0Patient: Situation = {
      ...model.situation,
      phase: ["post-neoadjuvant"],
      baselineNodalStatus: ["cN0"],
      residualNodes: ["ypn0"],
    };
    const before = baseGraph.compareOptions(model, cn0Patient);
    const after = withRules.compareOptions(model, cn0Patient);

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
    expect(caveat.reason).not.toContain("baselineNodalStatus");
    expect(caveat.reason).not.toContain("aphinity-reg-12");

    // Primary-surgery node-negative (pN0) also fires aphinity-reg-12 cleanly
    const primarySurgeryNodeNeg: Situation = {
      ...model.situation,
      phase: ["adjuvant-after-primary-surgery"],
      axillaryNodes: ["none"],
    };
    const primaryRes = withRules.compareOptions(model, primarySurgeryNodeNeg).options.find(o => o.id === "opt-her2-hp-continuation")!;
    expect(primaryRes.trialCaveats.map(c => c.ruleId)).toEqual(["aphinity-reg-12"]);
    expect(primaryRes.trialCaveats[0]!.reason).toBe("Trial excluded node-negative disease; the stated situation is node-negative.");

    // Node-positive or unknown nodes does not fire the caveat
    const ypnPos = withRules.compareOptions(model, { ...model.situation, residualNodes: ["ypn-positive"] });
    expect(ypnPos.options.find(o => o.id === "opt-her2-hp-continuation")!.trialCaveats).toEqual([]);

    const unknownNodes = withRules.compareOptions(model, model.situation);
    expect(unknownNodes.options.find(o => o.id === "opt-her2-hp-continuation")!.trialCaveats).toEqual([]);
  });

  it("splits combined KEYNOTE-024/189 CNS rule into NCT02142738 (untreated) and NCT02578680 (known active) with distinct provenance", () => {
    const model = decisionModels.find(m => m.id === "metastatic-nsclc-1l-decision")!;
    const g = argumentGraph();

    const activeUntreated: Situation = {
      ...model.situation,
      phase: ["metastatic-first-line"],
      driverAlteration: ["no-egfr-alk"],
      pdl1TumourCells: ["50-or-more"],
      cnsMetastasisStatus: ["active-untreated"],
    };
    const resUntreated = g.compareOptions(model, activeUntreated);
    const kn024Opt = resUntreated.options.find(o => o.id === "opt-mnsclc-pembrolizumab")!;
    const kn189Opt = resUntreated.options.find(o => o.id === "opt-mnsclc-keynote-189")!;

    const kn024Cns = kn024Opt.trialCaveats.find(c => c.ruleId === "keynote-024-reg-19");
    expect(kn024Cns).toBeDefined();
    expect(kn024Cns!.trialId).toBe("keynote-024");
    expect(kn024Cns!.trialLabel).toBe("KEYNOTE-024");
    expect(kn024Cns!.source.kind === "registry" ? kn024Cns!.source.ref : "").toBe("NCT02142738");
    expect(kn024Cns!.source.kind === "registry" ? kn024Cns!.source.quote : "").toBe(
      "* Has untreated central nervous system (CNS) metastases and/or carcinomatous meningitis",
    );
    expect(kn024Opt.trialCaveats.some(c => c.ruleId === "keynote-189-reg-20" || c.ruleId === "keynote-024-189-reg-19")).toBe(false);

    const kn189Cns = kn189Opt.trialCaveats.find(c => c.ruleId === "keynote-189-reg-20");
    expect(kn189Cns).toBeDefined();
    expect(kn189Cns!.trialId).toBe("keynote-189");
    expect(kn189Cns!.trialLabel).toBe("KEYNOTE-189");
    expect(kn189Cns!.source.kind === "registry" ? kn189Cns!.source.ref : "").toBe("NCT02578680");
    expect(kn189Cns!.source.kind === "registry" ? kn189Cns!.source.quote : "").toBe(
      "* Has known active central nervous system (CNS) metastases and/or carcinomatous meningitis.",
    );
    expect(kn189Opt.trialCaveats.some(c => c.ruleId === "keynote-024-reg-19" || c.ruleId === "keynote-024-189-reg-19")).toBe(false);

    // Treated-but-progressing ("active-progressing") triggers KEYNOTE-189 ("known active") but NOT KEYNOTE-024 ("untreated")
    const activeProgressing = g.compareOptions(model, { ...activeUntreated, cnsMetastasisStatus: ["active-progressing"] });
    expect(activeProgressing.options.find(o => o.id === "opt-mnsclc-keynote-189")!.trialCaveats.some(c => c.ruleId === "keynote-189-reg-20")).toBe(true);
    expect(activeProgressing.options.find(o => o.id === "opt-mnsclc-pembrolizumab")!.trialCaveats.some(c => c.ruleId === "keynote-024-reg-19")).toBe(false);

    // Stable treated CNS metastases trigger neither rule
    const stableTreated = g.compareOptions(model, { ...activeUntreated, cnsMetastasisStatus: ["stable-treated"] });
    expect(stableTreated.options.find(o => o.id === "opt-mnsclc-pembrolizumab")!.trialCaveats.some(c => c.ruleId === "keynote-024-reg-19")).toBe(false);
    expect(stableTreated.options.find(o => o.id === "opt-mnsclc-keynote-189")!.trialCaveats.some(c => c.ruleId === "keynote-189-reg-20")).toBe(false);

    // Compiled cards also carry only their own trial's CNS rule
    const compiled = compileDecisionReport(g, model, "metastatic-nsclc");
    const card024 = compiled.cards.find(c => c.optionId === "opt-mnsclc-pembrolizumab")!;
    const card189 = compiled.cards.find(c => c.optionId === "opt-mnsclc-keynote-189")!;
    expect(card024.trialRules?.some(r => r.id === "keynote-024-reg-19")).toBe(true);
    expect(card024.trialRules?.some(r => r.id === "keynote-189-reg-20" || r.id === "keynote-024-189-reg-19")).toBe(false);
    expect(card189.trialRules?.some(r => r.id === "keynote-189-reg-20")).toBe(true);
    expect(card189.trialRules?.some(r => r.id === "keynote-024-reg-19" || r.id === "keynote-024-189-reg-19")).toBe(false);
  });

  it("scopes KEYNOTE-024 PD-L1 >=50% and tissue rules (reg-7, reg-8, reg-14) away from KEYNOTE-189 cohorts", () => {
    const model = decisionModels.find(m => m.id === "metastatic-nsclc-1l-decision")!;
    const g = argumentGraph();

    const pdl1Mid: Situation = {
      ...model.situation,
      phase: ["metastatic-first-line"],
      driverAlteration: ["no-egfr-alk"],
      pdl1TumourCells: ["1-to-49"],
    };
    const res = g.compareOptions(model, pdl1Mid);
    const kn024Opt = res.options.find(o => o.id === "opt-mnsclc-pembrolizumab")!;
    const kn189Opt = res.options.find(o => o.id === "opt-mnsclc-keynote-189")!;

    // KEYNOTE-189 enrolled any PD-L1 level and must NOT get KEYNOTE-024's PD-L1 >=50% caveat
    expect(kn189Opt.trialCaveats.some(c => c.ruleId === "keynote-024-189-reg-8")).toBe(false);
    expect(kn189Opt.trialCaveats.some(c => /pdl1 tumour cells to be 50 or more/i.test(c.reason))).toBe(false);

    // KEYNOTE-024 monotherapy still gets its PD-L1 >=50% caveat scoped to keynote-024
    const kn024Pdl1 = kn024Opt.trialCaveats.find(c => c.ruleId === "keynote-024-189-reg-8");
    expect(kn024Pdl1).toBeDefined();
    expect(kn024Pdl1!.trialId).toBe("keynote-024");
    expect(kn024Pdl1!.trialLabel).toBe("KEYNOTE-024");

    // Compiled cards carry reg-7, reg-8, reg-14 on KEYNOTE-024 only
    const compiled = compileDecisionReport(g, model, "metastatic-nsclc");
    const card024 = compiled.cards.find(c => c.optionId === "opt-mnsclc-pembrolizumab")!;
    const card189 = compiled.cards.find(c => c.optionId === "opt-mnsclc-keynote-189")!;
    for (const id of ["keynote-024-189-reg-7", "keynote-024-189-reg-8", "keynote-024-189-reg-14"]) {
      expect(card024.trialRules?.some(r => r.id === id), `card024 should have ${id}`).toBe(true);
      expect(card189.trialRules?.some(r => r.id === id), `card189 must not have ${id}`).toBe(false);
    }
  });

  it("surfaces traceable ruledOutReasons on HIMALAYA (hcc-stride) for recent variceal bleed and VP4 thrombosis", async () => {
    const { projectChartToPatient } = await import("./trial-eligibility");
    const model = decisionModels.find(m => m.id === "hcc-treatment-decision")!;
    const g = argumentGraph();

    const hccChart = {
      id: "hcc-bleeding-unit",
      situation: {
        cancer: "hcc",
        hccSetting: ["unresectable-first-line"],
        childPugh: ["a"],
        performanceStatus: ["0-1"],
        hccVarices: ["recent-variceal-bleed"],
        hccGiBleeding: ["over-28-days-to-six-months"],
        varicesBleedingRisk: ["untreated-high-risk-or-recent-bleed"],
      } satisfies Situation,
      facts: [
        {
          id: "f7",
          kind: "text" as const,
          schemaGap: "hcc-portal-vein-thrombosis-vp4",
          value: "Main portal vein tumor thrombosis (VP4)",
          quote: "Final multiphasic CT addendum upgrades this to main portal vein tumor thrombosis (VP4).",
          status: "live" as const,
        },
        {
          id: "f10",
          kind: "dimension" as const,
          dimension: "hccGiBleeding",
          values: ["over-28-days-to-six-months"],
          quote: "Hospitalized four months ago for bleeding esophageal varices treated acutely.",
          status: "live" as const,
        },
      ],
    };

    const pt = projectChartToPatient(hccChart, g.cancerParents);
    const cmp = g.compareOptions(model, hccChart.situation, { patientFacts: pt });
    const stride = cmp.options.find(o => o.id === "hcc-stride")!;
    expect(stride.eligibility).toBe("ineligible");
    expect(stride.ruledOutReasons.length).toBeGreaterThanOrEqual(3);
    expect(stride.ruledOutReasons.some(r => r.kind === "situation-mismatch" && r.dimension === "hccGiBleeding")).toBe(true);
    expect(stride.ruledOutReasons.some(r => r.kind === "trial-entry-rule" && r.ruleId === "himalaya-reg-8")).toBe(true);
    expect(stride.ruledOutReasons.some(r => r.kind === "trial-entry-rule" && r.ruleId === "himalaya-reg-9")).toBe(true);
    const vp4Reason = stride.ruledOutReasons.find(r => r.ruleId === "himalaya-reg-8")!;
    expect(vp4Reason.trialLabel).toBe("HIMALAYA");
    expect(vp4Reason.source?.kind === "registry" ? vp4Reason.source.ref : "").toBe("NCT03298451");
    expect(vp4Reason.chartQuotes).toContain("Final multiphasic CT addendum upgrades this to main portal vein tumor thrombosis (VP4).");

    // Applying options carry empty ruledOutReasons
    const lenvatinib = cmp.options.find(o => o.id === "hcc-lenvatinib")!;
    expect(lenvatinib.eligibility).toBe("applies");
    expect(lenvatinib.ruledOutReasons).toEqual([]);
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
    const cn0Patient: Situation = { ...model.situation, phase: ["post-neoadjuvant"], baselineNodalStatus: ["cN0"] };

    const nonConstrainingRules: Rule[] = [
      { ...APHINITY_NODE_NEG_RULE, id: "aphinity-quoted", trust: "quoted" },
      { ...APHINITY_NODE_NEG_RULE, id: "aphinity-inferred", trust: "inferred" },
      { ...APHINITY_NODE_NEG_RULE, id: "aphinity-rejected", trust: "rejected" },
      { ...APHINITY_NODE_NEG_RULE, id: "aphinity-permitted", statedAs: "permitted" },
      {
        ...APHINITY_NODE_NEG_RULE,
        id: "aphinity-cohort-reach",
        criterion: { not: { atom: "dimension", dimension: "baselineNodalStatus", values: ["cN0"] } },
        reach: { kind: "cohort", text: "Cohort B" },
      },
    ];

    const g = graphWithTrialRules(nonConstrainingRules);
    const cmp = g.compareOptions(model, cn0Patient);
    const opt = cmp.options.find(o => o.id === "opt-her2-hp-continuation")!;
    expect(opt.trialCaveats).toEqual([]);

    // When cohort reach matches explicitly, the checked cohort rule does fire
    const matchedReach = g.compareOptions(model, cn0Patient, {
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
