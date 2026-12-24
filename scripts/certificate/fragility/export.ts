/**
 * Export leave-one-study-out fragility snapshots as JSONL for `Fragility.lean`.
 * Usage:
 *   tsx scripts/certificate/fragility/export.ts           # all supported branches in pinned edition
 *   tsx scripts/certificate/fragility/export.ts --faults  # 4 planted negative controls that MUST fail
 */
import { argumentGraph, decisionModels } from "../../../src/data/reasoning";
import type { ArgumentGraph } from "../../../src/lib/reasoning/argument";
import { optionSituations, type DecisionModel, type DecisionOption } from "../../../src/lib/reasoning/decision";
import { assessBranchFragility, graphWithoutStudy } from "../../../src/lib/reasoning/fragility";
import { compareOptions, isCheckedSafetyClaim, type GradeTier } from "../../../src/lib/reasoning/reasoner";
import { challengeOf } from "../../../src/lib/reasoning/refutation";
import type { Situation } from "../../../src/lib/reasoning/situation";

const TIER_RANK: Record<GradeTier, number> = {
  untested: 0,
  "very-low": 1,
  low: 2,
  moderate: 3,
  high: 4,
};

function snapshotOf(g: ArgumentGraph, model: DecisionModel, option: DecisionOption, situation: Situation) {
  const comp = compareOptions(g, model, situation).options.find(x => x.id === option.id)!;
  const forClaims = comp.for.map(a => ({
    id: a.claim,
    effect: g.claims.get(a.claim)?.kind === "effect",
    rank: TIER_RANK[a.tier],
  }));
  // Match Q4 contesting against-arguments (checked safety claims are orthogonal to benefit).
  const contestingAgainst = comp.against.filter(a => !isCheckedSafetyClaim(g.claims.get(a.claim)));
  const againstRank = contestingAgainst.reduce((best, a) => Math.max(best, TIER_RANK[a.tier]), 0);

  // Check supporting closure for contradicted claims
  const closure = new Set<string>();
  for (const a of option.argumentsFor) {
    closure.add(a.claim);
    for (const p of g.premisesOf(a.claim)) closure.add(p);
  }
  let clean = true;
  for (const cid of closure) {
    const c = g.claims.get(cid);
    if (c && challengeOf(g, c)?.status === "contradicted") {
      clean = false;
      break;
    }
  }

  return {
    snapshot: {
      applies: comp.eligibility === "applies",
      openCount: comp.openDefeaters.length,
      clean,
      againstRank,
      forClaims,
    },
    verdict: comp.verdict,
  };
}

function main() {
  const faultsMode = process.argv.includes("--faults");
  const g = argumentGraph();
  const rows: Record<string, unknown>[] = [];

  for (const model of decisionModels) {
    for (const option of model.options) {
      for (const [idx, situation] of optionSituations(option).entries()) {
        const frag = assessBranchFragility(g, model, option, situation);
        if (!frag) continue;
        const base = snapshotOf(g, model, option, situation);
        const removals = frag.studies.map(st => {
          const gMinus = graphWithoutStudy(g, st.studyId);
          const after = snapshotOf(gMinus, model, option, situation);
          return {
            studyId: st.studyId,
            after: after.snapshot,
            engineVerdict: after.verdict,
          };
        });
        rows.push({
          name: `${model.id}/${option.id}#${idx}`,
          expectedKind: frag.kind,
          expectedCritical: frag.criticalStudies.map(s => s.studyId),
          baseline: base.snapshot,
          removals,
        });
      }
    }
  }

  if (faultsMode) {
    const single = rows.find(r => r.expectedKind === "single-study");
    const multi = rows.find(r => r.expectedKind === "multi-study");
    if (!single || !multi) {
      throw new Error("Expected at least one single-study and one multi-study supported branch");
    }
    const singleRemovals = single.removals as { studyId: string; after: unknown; engineVerdict: string }[];
    const faults = [
      // Fault 1: mislabel a single-study verdict as multi-study
      { ...single, name: `fault-1/${single.name}`, expectedKind: "multi-study" },
      // Fault 2: omit the critical study from expectedCritical
      { ...single, name: `fault-2/${single.name}`, expectedCritical: [] },
      // Fault 3: lie about engineVerdict after removal (claim supported when Lean computes false)
      {
        ...single,
        name: `fault-3/${single.name}`,
        removals: singleRemovals.map(r => ({ ...r, engineVerdict: "supported" })),
      },
      // Fault 4: mislabel a multi-study resilient verdict as single-study
      { ...multi, name: `fault-4/${multi.name}`, expectedKind: "single-study" },
    ];
    for (const f of faults) process.stdout.write(JSON.stringify(f) + "\n");
    return;
  }

  for (const row of rows) {
    process.stdout.write(JSON.stringify(row) + "\n");
  }
}

main();
