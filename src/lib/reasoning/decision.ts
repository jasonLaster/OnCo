import { z } from "zod";
import { InterventionSchema } from "./intervention";
import {
  DIMENSION_NAMES, SituationOrUnionSchema, SituationSchema, cancerRelation, dimensionRelation, situationBranches, situationGaps,
  type Dimension, type DimensionGap, type Situation,
} from "./situation";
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
  /**
   * What this option gives: corpus drug ids, or typed non-drug items (`{ kind: "procedure", id }`). Empty for an option
   * that is a decision not to treat, until it is written as `{ kind: "observation", id }`.
   */
  intervention: InterventionSchema.default([]),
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

export type Eligibility = "applies" | "ineligible" | "undetermined";

export type OptionEvaluation = {
  id: string;
  label: string;
  /** True exactly when `eligibility` is "applies"; kept for callers written before eligibility had three values. */
  applies: boolean;
  /**
   * applies: the patient lies inside some branch of `appliesTo`. ineligible: every branch is contradicted by something
   * the patient's situation states. undetermined: no branch applies, none is contradicted by what is known, and at
   * least one would be decided by a dimension the patient leaves open or states only as several possible values.
   */
  eligibility: Eligibility;
  /** The dimensions whose values would decide an undetermined option, across its undetermined branches. */
  missingDimensions: Dimension[];
  /** Minimum set of dimension gaps preventing `patient` from matching any eligibility branch of `appliesTo`. */
  eligibilityGaps: DimensionGap[];
  argumentsFor: { claim: string; summary: string; openDoubts: number; acceptedDoubts: number; independentCohorts: number }[];
  argumentsAgainst: { claim: string; summary: string; openDoubts: number; acceptedDoubts: number; independentCohorts: number }[];
  uncertainties: { claim: string; statement: string; ongoingTrials: string[] }[];
  openDefeaters: string[];
};

/**
 * Three-valued eligibility of a patient for a union of branches.
 *
 * On each dimension a branch restricts, the patient is inside it (match or narrower), outside it (differs: no value in
 * common), or not yet placed (the patient leaves the dimension open, or states several values of which only some are
 * inside). A branch applies when the patient is inside it on every dimension, is contradicted when the patient is
 * outside it on any, and is undetermined otherwise. A patient in a different cancer is outside every branch.
 *
 * This is the reading a disjunctive eligibility rule needs: DESTINY-Breast05 enrolled people node-positive at surgery
 * OR stage III at diagnosis, so a stage II patient whose nodes are not yet known is neither eligible nor ineligible,
 * and the answer turns on `residualNodes` alone.
 */
export function eligibilityOf(patient: Situation, appliesTo: Situation | readonly Situation[], cancerParents?: ReadonlyMap<string, string>): { eligibility: Eligibility; missingDimensions: Dimension[] } {
  const missing = new Set<Dimension>();
  let undetermined = false;
  for (const b of situationBranches(appliesTo as Situation | Situation[])) {
    const cancer = cancerRelation(b.cancer, patient.cancer, cancerParents);
    if (cancer !== "match" && cancer !== "narrower") continue;
    const open: Dimension[] = [];
    let contradicted = false;
    for (const d of DIMENSION_NAMES) {
      if (!b[d]) continue;
      const rel = dimensionRelation(b, patient, d);
      if (rel === "match" || rel === "narrower") continue;
      if (rel === "differs") { contradicted = true; break; }
      open.push(d);
    }
    if (contradicted) continue;
    if (!open.length) return { eligibility: "applies", missingDimensions: [] };
    undetermined = true;
    open.forEach(d => missing.add(d));
  }
  return undetermined
    ? { eligibility: "undetermined", missingDimensions: DIMENSION_NAMES.filter(d => missing.has(d)) }
    : { eligibility: "ineligible", missingDimensions: [] };
}

/**
 * Evaluate every option in a `DecisionModel` for a specific patient situation against the live `ArgumentGraph`.
 * An option applies when `patient` falls within at least one situation branch in `option.appliesTo`; it is
 * undetermined when what would decide it is not yet known (`eligibilityOf`).
 */
export function evaluateDecision(graph: ArgumentGraph, model: DecisionModel, patient: Situation): OptionEvaluation[] {
  return model.options.map(opt => {
    const branches = optionSituations(opt);
    const { eligibility, missingDimensions } = eligibilityOf(patient, branches, graph.cancerParents);
    const applies = eligibility === "applies";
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
      eligibility,
      missingDimensions,
      eligibilityGaps,
      argumentsFor: summarize(opt.argumentsFor),
      argumentsAgainst: summarize(opt.argumentsAgainst),
      uncertainties,
      openDefeaters,
    };
  });
}
