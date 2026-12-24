import { existsSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  ArgumentGraph,
  ClaimSchema,
  CohortSchema,
  ResultBindingSchema,
  type CitedResult,
  type SafetyProfile,
} from "./argument";
import { DecisionModelSchema } from "./decision";
import { compileDecisionReport } from "./decision-report-schema";
import { compareOptions, dominates, isCheckedSafetyClaim } from "./reasoner";
import { situationBranches } from "./situation";

function makeFixtureGraph(safetyProfile?: SafetyProfile) {
  const results = new Map<string, CitedResult>([
    [
      "res-eff",
      {
        pmid: "38825627",
        result: {
          id: "res-eff",
          kind: "comparative-effect",
          trialName: "DESTINY-Breast03",
          endpoint: "overall-survival",
          measure: "hazard-ratio",
          estimate: 0.73,
          ci: [0.56, 0.94],
          arm: "T-DXd",
          referenceGroup: "T-DM1",
          cohort: "coh-db03",
          randomized: true,
          source: { section: "results", text: "Overall survival favored T-DXd (HR 0.73; 95% CI 0.56 to 0.94)." },
        } as unknown as CitedResult["result"],
      },
    ],
    [
      "res-saf",
      {
        pmid: "38825627",
        result: {
          id: "res-saf",
          kind: "adverse-event",
          trialName: "DESTINY-Breast03",
          endpoint: "adverse-event",
          arm: "T-DXd",
          referenceGroup: "T-DM1",
          cohort: "coh-db03",
          randomized: true,
          source: {
            section: "results",
            text: "Adjudicated drug-related ILD and/or pneumonitis occurred in 43 patients (16.7%) in the T-DXd group and in nine patients (3.4%) in the T-DM1 group.",
          },
        } as unknown as CitedResult["result"],
      },
    ],
  ]);

  const cohorts = [
    CohortSchema.parse({
      id: "coh-db03",
      trial: "destiny-breast03",
      description: "DESTINY-Breast03 HER2-positive metastatic breast cancer cohort",
    }),
  ];

  const bindings = [
    ResultBindingSchema.parse({
      result: "res-eff",
      population: { cancer: "breast-cancer", receptorStatus: ["her2-positive"] },
      endpoint: "overall-survival",
      intervention: ["trastuzumab-deruxtecan"],
      comparator: ["trastuzumab-emtansine"],
    }),
    ResultBindingSchema.parse({
      result: "res-saf",
      population: { cancer: "breast-cancer", receptorStatus: ["her2-positive"] },
      endpoint: "adverse-event",
      intervention: ["trastuzumab-deruxtecan"],
      comparator: ["trastuzumab-emtansine"],
    }),
  ];

  const effectClaim = ClaimSchema.parse({
    id: "claim-tdxd-os",
    statement: "T-DXd improved overall survival compared with T-DM1 in DESTINY-Breast03.",
    kind: "effect",
    situation: { cancer: "breast-cancer", receptorStatus: ["her2-positive"] },
    outcome: { endpoint: "overall-survival" },
    intervention: ["trastuzumab-deruxtecan"],
    comparator: ["trastuzumab-emtansine"],
    evidence: [{ result: "res-eff", direction: "supports", inference: "randomized-comparison" }],
  });

  const safetyClaim = ClaimSchema.parse({
    id: "claim-tdxd-ild",
    statement: "Adjudicated drug-related interstitial lung disease or pneumonitis occurred in 16.7% with T-DXd and 3.4% with T-DM1.",
    kind: "safety",
    situation: { cancer: "breast-cancer", receptorStatus: ["her2-positive"] },
    outcome: { endpoint: "adverse-event" },
    intervention: ["trastuzumab-deruxtecan"],
    comparator: ["trastuzumab-emtansine"],
    evidence: [{ result: "res-saf", direction: "supports", inference: "randomized-comparison" }],
    ...(safetyProfile ? { safetyProfile } : {}),
  });

  const model = DecisionModelSchema.parse({
    id: "test-her2-decision",
    title: "Metastatic HER2-positive breast cancer",
    situation: { cancer: "breast-cancer", receptorStatus: ["her2-positive"] },
    options: [
      {
        id: "opt-tdxd",
        label: "Trastuzumab deruxtecan (T-DXd)",
        appliesTo: { cancer: "breast-cancer", receptorStatus: ["her2-positive"] },
        intervention: ["trastuzumab-deruxtecan"],
        argumentsFor: [{ claim: "claim-tdxd-os", summary: "Improved overall survival versus T-DM1." }],
        argumentsAgainst: [{ claim: "claim-tdxd-ild", summary: "Higher rate of interstitial lung disease (16.7% vs 3.4%)." }],
      },
    ],
  });

  const g = new ArgumentGraph(
    {
      claims: [effectClaim, safetyClaim],
      defeaters: [],
      bindings,
      cohorts,
      consumers: [],
    },
    results,
  );

  return { g, model, safetyClaim };
}

describe("Q4 benefit + tolerability separation", () => {
  it("validates SafetyProfileSchema constraints on ClaimSchema", () => {
    // Rejects checked with non-empty lost
    expect(
      ClaimSchema.safeParse({
        id: "bad-checked",
        statement: "Safety claim.",
        kind: "safety",
        situation: { cancer: "breast-cancer" },
        safetyProfile: {
          category: "severe-organ-risk",
          pricedInBenefit: "priced-in-itt",
          trust: "checked",
          lost: ["missing quote"],
        },
      }).success,
    ).toBe(false);

    // Rejects safetyProfile on non-safety claims
    expect(
      ClaimSchema.safeParse({
        id: "bad-kind",
        statement: "Effect claim.",
        kind: "effect",
        situation: { cancer: "breast-cancer" },
        safetyProfile: {
          category: "burden-limiting",
          pricedInBenefit: "priced-in-itt",
          trust: "checked",
          lost: [],
        },
      }).success,
    ).toBe(false);

    // Accepts valid checked safetyProfile
    const parsed = ClaimSchema.parse({
      id: "good-checked",
      statement: "Safety claim.",
      kind: "safety",
      situation: { cancer: "breast-cancer" },
      safetyProfile: {
        category: "severe-organ-risk",
        tolerabilityStanding: "severe-organ-risk",
        pricedInBenefit: "priced-in-itt",
        discontinuationRate: "18%",
        trust: "checked",
        lost: [],
      },
    });
    expect(isCheckedSafetyClaim(parsed)).toBe(true);
  });

  it("separates checked safety claims from benefit contestation and populates orthogonal tolerability", () => {
    const { g, model } = makeFixtureGraph({
      category: "severe-organ-risk",
      tolerabilityStanding: "severe-organ-risk",
      pricedInBenefit: "priced-in-itt",
      trust: "checked",
      lost: [],
    });

    const cmp = compareOptions(g, model, model.situation);
    const opt = cmp.options[0]!;
    expect(opt.verdict).toBe("supported");
    expect(opt.tolerability.standing).toBe("severe-organ-risk");
    expect(opt.tolerability.pricedInBenefit).toBe("priced-in-itt");
    expect(opt.tolerability.claims.severeHarm).toHaveLength(1);
    expect(opt.tolerability.claims.severeHarm[0]!.claimId).toBe("claim-tdxd-ild");
    expect(opt.tolerability.quotedClaims).toHaveLength(0);
  });

  it("keeps current contesting behaviour for quoted, inferred, rejected, or missing safetyProfile", () => {
    for (const profile of [
      undefined,
      {
        category: "severe-organ-risk" as const,
        tolerabilityStanding: "severe-organ-risk" as const,
        pricedInBenefit: "not-priced-late-or-fatal-vs-surrogate" as const,
        trust: "quoted" as const,
        lost: ["omits fatal death quote"],
      },
      {
        category: "burden-limiting" as const,
        pricedInBenefit: "priced-in-itt" as const,
        trust: "inferred" as const,
        lost: [],
      },
      {
        category: "uncomfortable-manageable" as const,
        pricedInBenefit: "priced-in-itt" as const,
        trust: "rejected" as const,
        lost: [],
      },
    ]) {
      const { g, model } = makeFixtureGraph(profile);
      const cmp = compareOptions(g, model, model.situation);
      const opt = cmp.options[0]!;
      expect(opt.verdict).toBe("contested");
      expect(opt.tolerability.standing).toBe("unmeasured");
      if (profile?.trust === "quoted") {
        expect(opt.tolerability.quotedClaims).toHaveLength(1);
      } else {
        expect(opt.tolerability.quotedClaims).toHaveLength(0);
      }
    }
  });

  it("elevates standing to elevated-patient-risk when checked elevatedRiskWhen matches patient facts", () => {
    const { g, model } = makeFixtureGraph({
      category: "severe-organ-risk",
      tolerabilityStanding: "severe-organ-risk",
      pricedInBenefit: "priced-in-itt",
      elevatedRiskWhen: { atom: "finding", finding: "pre-existing-ild", values: ["yes"] },
      trust: "checked",
      lost: [],
    });

    // Without matching fact: stays severe-organ-risk + priced-in-itt
    const avgCmp = compareOptions(g, model, model.situation);
    expect(avgCmp.options[0]!.tolerability.standing).toBe("severe-organ-risk");
    expect(avgCmp.options[0]!.tolerability.patientRiskWitnesses).toEqual([]);

    // With matching checked finding: elevates to elevated-patient-risk + not-priced-patient-risk
    const riskCmp = compareOptions(g, model, model.situation, {
      patientFacts: { facts: { "finding:pre-existing-ild": { values: ["yes"] } } },
    });
    expect(riskCmp.options[0]!.tolerability.standing).toBe("elevated-patient-risk");
    expect(riskCmp.options[0]!.tolerability.pricedInBenefit).toBe("not-priced-patient-risk");
    expect(riskCmp.options[0]!.tolerability.patientRiskWitnesses).toEqual(["claim-tdxd-ild"]);
  });

  it("blocks severe-organ-risk from dominating a lower-risk rival without head-to-head effect superiority", () => {
    const winner = {
      id: "opt-risky",
      strongestFor: "high" as const,
      strongestAgainst: "untested" as const,
      openDefeaters: [],
      uncertainties: [],
      tolerability: { standing: "severe-organ-risk" as const },
    };
    const loser = {
      id: "opt-safer",
      strongestFor: "moderate" as const,
      strongestAgainst: "untested" as const,
      openDefeaters: [],
      uncertainties: [],
      tolerability: { standing: "manageable" as const },
    };

    // Without head-to-head effect superiority: blocked
    expect(dominates(winner, loser, {})).toBe(false);
    // With head-to-head effect superiority favouring winner: allowed
    expect(dominates(winner, loser, { favours: ["opt-risky"] })).toBe(true);
  });

  it("persists safetyProfile on ClaimSchema and compiles benefitVerdict + tolerability into CompiledOptionCard automatically", () => {
    const { g, model } = makeFixtureGraph({
      category: "severe-organ-risk",
      tolerabilityStanding: "severe-organ-risk",
      pricedInBenefit: "priced-in-itt",
      discontinuationRate: "18%",
      trust: "checked",
      lost: [],
    });

    const compiled = compileDecisionReport(g, model, "test-slice");
    expect(compiled.cards).toHaveLength(1);
    const card = compiled.cards[0]!;

    expect(card.benefitVerdict).toBe("supported");
    expect(card.tolerability?.standing).toBe("severe-organ-risk");
    expect(card.tolerability?.pricedInBenefit).toBe("priced-in-itt");
    expect(card.tolerability?.claims.severeHarm[0]?.discontinuationRate).toBe("18%");
    const safetyCardClaim = card.claims.find(c => c.id === "claim-tdxd-ild");
    expect(safetyCardClaim?.safetyProfile?.trust).toBe("checked");
    expect(safetyCardClaim?.safetyProfile?.category).toBe("severe-organ-risk");
  });

  it("matches exact Release 1 narrow-rollback shadow parity (207/485/314/4 -> 207/485/314/4) and both T-DXd options", async () => {
    const q4Path = path.join(os.homedir(), "onco-evals/reasoning-fundamentals/q4/safety-classifications.json");
    if (!existsSync(q4Path) || !existsSync(path.resolve(".convex-edition"))) return;

    const q4 = JSON.parse(readFileSync(q4Path, "utf8")) as {
      claims: Array<{
        claim_id: string;
        trust: "checked" | "quoted" | "inferred" | "rejected";
        lost: string[];
        safetyProfile: {
          category: SafetyProfile["category"];
          tolerabilityStanding?: SafetyProfile["tolerabilityStanding"];
          pricedInBenefit: SafetyProfile["pricedInBenefit"];
          discontinuationRate?: string | null;
          doseReductionRate?: string | null;
          elevatedRiskWhen?: SafetyProfile["elevatedRiskWhen"];
        };
        source?: { ref: string; url?: string; quote: string; quoteSha256: string };
      }>;
    };

    const { argumentData, argumentGraph, citableResults, decisionModels } = await import("@/data/reasoning");
    const baseGraph = argumentGraph();
    const cancerParents = baseGraph.cancerParents;
    const results = citableResults();

    const profileById = new Map<string, SafetyProfile>();
    for (const item of q4.claims) {
      profileById.set(item.claim_id, {
        category: item.safetyProfile.category,
        ...(item.safetyProfile.tolerabilityStanding ? { tolerabilityStanding: item.safetyProfile.tolerabilityStanding } : {}),
        pricedInBenefit: item.safetyProfile.pricedInBenefit,
        ...(item.safetyProfile.discontinuationRate != null ? { discontinuationRate: item.safetyProfile.discontinuationRate } : {}),
        ...(item.safetyProfile.doseReductionRate != null ? { doseReductionRate: item.safetyProfile.doseReductionRate } : {}),
        ...(item.safetyProfile.elevatedRiskWhen != null ? { elevatedRiskWhen: item.safetyProfile.elevatedRiskWhen } : {}),
        trust: item.trust,
        lost: item.lost ?? [],
        ...(item.source?.ref && item.source?.quote && item.source?.quoteSha256
          ? {
              source: {
                ref: item.source.ref,
                ...(item.source.url ? { url: item.source.url } : {}),
                quote: item.source.quote,
                quoteSha256: item.source.quoteSha256,
              },
            }
          : {}),
      });
    }

    const overlaidClaims = argumentData.claims.map(c => {
      const sp = profileById.get(c.id);
      return sp ? ClaimSchema.parse({ ...c, safetyProfile: sp }) : c;
    });

    const q4Graph = new ArgumentGraph(
      {
        ...argumentData,
        claims: overlaidClaims,
      },
      results,
      { cancerParents },
    );

    const before = { supported: 0, uncertain: 0, contested: 0, "not-supported": 0 };
    const after = { supported: 0, uncertain: 0, contested: 0, "not-supported": 0 };
    const tdxdAfter: Record<string, { verdict: string; standing: string; pricedInBenefit: string }> = {};
    let umChopinAfter: { verdict: string; standing: string; quotedCount: number } | undefined;

    for (const model of decisionModels) {
      for (const opt of model.options) {
        const branches = situationBranches(opt.appliesTo);
        for (const branch of branches) {
          const bOpt = compareOptions(baseGraph, model, branch).options.find(o => o.id === opt.id)!;
          const aOpt = compareOptions(q4Graph, model, branch).options.find(o => o.id === opt.id)!;
          before[bOpt.verdict as keyof typeof before]++;
          after[aOpt.verdict as keyof typeof after]++;

          if (opt.id === "mher2-tdxd-after-docetaxel" || opt.id === "mher2-tdxd-after-paclitaxel") {
            tdxdAfter[opt.id] = {
              verdict: aOpt.verdict,
              standing: aOpt.tolerability.standing,
              pricedInBenefit: aOpt.tolerability.pricedInBenefit,
            };
          }
          if (opt.id === "um-perfusion-ipilimumab-nivolumab") {
            umChopinAfter = {
              verdict: aOpt.verdict,
              standing: aOpt.tolerability.standing,
              quotedCount: aOpt.tolerability.quotedClaims.length,
            };
          }
        }
      }
    }

    expect(before).toEqual({ supported: 207, uncertain: 485, contested: 314, "not-supported": 4 });
    expect(after).toEqual({ supported: 207, uncertain: 485, contested: 314, "not-supported": 4 });
    expect(tdxdAfter["mher2-tdxd-after-docetaxel"]).toEqual({
      verdict: "supported",
      standing: "severe-organ-risk",
      pricedInBenefit: "priced-in-itt",
    });
    expect(tdxdAfter["mher2-tdxd-after-paclitaxel"]).toEqual({
      verdict: "supported",
      standing: "severe-organ-risk",
      pricedInBenefit: "priced-in-itt",
    });
    expect(umChopinAfter).toEqual({
      verdict: "contested",
      standing: "unmeasured",
      quotedCount: 1,
    });
  }, 60_000);
});
