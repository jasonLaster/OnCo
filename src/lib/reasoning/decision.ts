import { z } from "zod";
import { SituationOrUnionSchema, SituationSchema, situationBranches, situationGaps, within, type DimensionGap, type Situation } from "./situation";
import type { ArgumentGraph } from "./argument";

/**
 * DECISIONS AS DATA (Strategy 10).
 *
 * Decision tools in `src/data/decision-tools/` currently encode patient-state branching in hand-written `decide()`
 * functions and state numbers in prose. Across the five pilot slices, tracing those cards exposed population
 * mismatches, superseded cuts, and missing biomarker branches.
 *
 * This module defines a pure data representation of a clinical decision: options scoped to a typed `Situation`
 * (or a union of situations for disjunctive trial eligibility such as `ypN+ OR inoperable`), arguments for and
 * against each option citing claim ids in the `ArgumentGraph`, explicit absence claims under `uncertainties`,
 * and sequencing constraints (`requiresPrior`, `conflictsWith`). Nothing here alters a rendered page.
 */

const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "ids are kebab-case");

export const DecisionArgumentSchema = z.strictObject({
  claim: id,
  /** Short clinical label explaining why this claim weighs for or against the option. */
  summary: z.string().min(1),
});

export const DecisionOptionSchema = z.strictObject({
  id,
  label: z.string().min(1),
  /**
   * Patient situations for which this option is eligible. An array expresses disjunctive eligibility
   * (e.g. DESTINY-Breast05: node-positive at surgery OR inoperable at diagnosis), which a single flat
   * conjunctive `Situation` cannot express.
   */
  appliesTo: SituationOrUnionSchema,
  /** Corpus drug ids given by this option (empty for observation or strategy-only options). */
  intervention: z.array(id).default([]),
  argumentsFor: z.array(DecisionArgumentSchema).default([]),
  argumentsAgainst: z.array(DecisionArgumentSchema).default([]),
  /** Absence claim ids naming questions no trial has yet answered for this option. */
  uncertainties: z.array(id).default([]),
  /** Prior drug ids required before this option (e.g. trastuzumab before extended-adjuvant neratinib). */
  requiresPrior: z.array(id).default([]),
  /** Other option ids in the same decision model that cannot be combined with this option without untested sequencing. */
  conflictsWith: z.array(id).default([]),
}).refine(
  o => o.argumentsFor.length > 0 || o.argumentsAgainst.length > 0 || o.uncertainties.length > 0,
  "A decision option must cite at least one claim for, against, or as an uncertainty",
);
export type DecisionOption = z.infer<typeof DecisionOptionSchema>;
export type DecisionOptionInput = z.input<typeof DecisionOptionSchema>;

export const DecisionModelSchema = z.strictObject({
  id,
  title: z.string().min(1),
  /** The overall clinical situation this decision model addresses. */
  situation: SituationSchema,
  options: z.array(DecisionOptionSchema).min(1),
});
export type DecisionModel = z.infer<typeof DecisionModelSchema>;
export type DecisionModelInput = z.input<typeof DecisionModelSchema>;

export const optionSituations = (o: DecisionOption): Situation[] => situationBranches(o.appliesTo);

export type OptionEvaluation = {
  id: string;
  label: string;
  applies: boolean;
  /** Minimum set of dimension gaps preventing `patient` from matching any eligibility branch of `appliesTo`. */
  eligibilityGaps: DimensionGap[];
  argumentsFor: { claim: string; summary: string; openDoubts: number; acceptedDoubts: number; independentCohorts: number }[];
  argumentsAgainst: { claim: string; summary: string; openDoubts: number; acceptedDoubts: number; independentCohorts: number }[];
  uncertainties: { claim: string; statement: string; ongoingTrials: string[] }[];
  openDefeaters: string[];
};

/**
 * Evaluate every option in a `DecisionModel` for a specific patient situation against the live `ArgumentGraph`.
 * An option applies when `patient` falls within at least one situation branch in `option.appliesTo`.
 */
export function evaluateDecision(graph: ArgumentGraph, model: DecisionModel, patient: Situation): OptionEvaluation[] {
  return model.options.map(opt => {
    const branches = optionSituations(opt);
    const applies = branches.some(b => within(patient, b, graph.cancerParents));
    // A patient narrower than a branch is inside it on that dimension; only the other gaps stand in the way.
    const eligibilityGaps = applies
      ? []
      : branches.map(b => situationGaps(b, patient, graph.cancerParents).filter(g => g.kind !== "narrower")).sort((a, b) => a.length - b.length)[0] ?? [];

    const summarize = (args: { claim: string; summary: string }[]) =>
      args.map(a => {
        const s = graph.standing(a.claim);
        return {
          claim: a.claim,
          summary: a.summary,
          openDoubts: s.own.open + s.inherited.open,
          acceptedDoubts: s.own.residual + s.inherited.residual,
          independentCohorts: s.independentCohorts,
        };
      });

    const citedClaims = new Set([
      ...opt.argumentsFor.map(a => a.claim),
      ...opt.argumentsAgainst.map(a => a.claim),
      ...opt.uncertainties,
    ]);
    const openDefeaters = [...new Set(
      [...citedClaims].flatMap(cid =>
        [cid, ...graph.premisesOf(cid)].flatMap(c =>
          graph.defeatersOn(c).filter(d => d.status === "open").map(d => d.id),
        ),
      ),
    )];

    const uncertainties = opt.uncertainties.map(cid => {
      const c = graph.claims.get(cid);
      const ongoingTrials = [...new Set(c?.searches.flatMap(s => s.ongoingTrials ?? []) ?? [])];
      return { claim: cid, statement: c?.statement ?? "", ongoingTrials };
    });

    return {
      id: opt.id,
      label: opt.label,
      applies,
      eligibilityGaps,
      argumentsFor: summarize(opt.argumentsFor),
      argumentsAgainst: summarize(opt.argumentsAgainst),
      uncertainties,
      openDefeaters,
    };
  });
}
