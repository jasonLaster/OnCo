import { z } from "zod";
import { InterventionSchema, PRIOR_OUTCOMES } from "./intervention";
import { RequirementSchema } from "./situation/criteria";
import { DIMENSION_NAMES } from "./situation/dimensions";
import { SituationOrUnionSchema, SituationSchema } from "./situation/schema";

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

const scopeValues = z.union([z.literal("any"), z.array(z.string()).min(1)]);
export const DecisionArgumentSchema = z.strictObject({
  claim: id,
  /** Short clinical label explaining why this claim weighs for or against the option. */
  summary: z.string().min(1),
  /** Show this argument only when its narrower claim applies, without restricting the option. */
  requireClaimMatch: z.literal(true).optional(),
  /** The summary explains this exact difference between the option and the scope detected in a cited record. */
  scopeNote: z.strictObject({
    record: id, branch: z.number().int().nonnegative(), dimension: z.enum(DIMENSION_NAMES),
    option: scopeValues, detected: scopeValues,
  }).optional(),
}).refine(a => !a.scopeNote || a.summary.trim().length > 20, "Explain the scope limit in the argument summary");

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
  /**
   * Atomic criteria an option needs beyond its situation, when a composite group is not the criterion: NICE's
   * docetaxel discussion needs T3/T4, Gleason 8 to 10 or PSA above 40, which CPG 4 by PSA above 20 alone does not
   * meet. Evaluated against the patient's measured atoms (`EvaluationContext.atoms`).
   */
  atomicCriteria: RequirementSchema.optional(),
  /** Prior lines by drug class the option requires: fulvestrant with a CDK4/6 inhibitor after progression on one. */
  requiresPriorClass: z.array(z.strictObject({ drugClass: id, outcome: z.enum(["progressed", "completed", "any"]).optional() })).min(1).optional(),
  /** Prior lines that rule the option out; with no class, any line of that outcome. `[{ outcome: "any" }]` is first line only. */
  excludesPriorOutcome: z.array(z.strictObject({ drugClass: id.optional(), outcome: z.enum([...PRIOR_OUTCOMES, "any"]) })).min(1).optional(),
  /**
   * The chemotherapy the option's trials gave with it that `intervention` does not name, as alternatives: each inner
   * list is one backbone the protocol allowed, with all of its drugs, and one of them is given. KEYNOTE-355 gave
   * pembrolizumab with nab-paclitaxel, paclitaxel or gemcitabine with carboplatin: `[["nab-paclitaxel"], ["paclitaxel"],
   * ["gemcitabine", "carboplatin"]]`. Read only by the safety gates (`safetyRegimens` in patient-safety.ts), never by
   * eligibility, the evidence or the rechallenge checks; each list rests on the protocol or label cited beside it.
   */
  coAdministered: z.array(z.array(id).min(1)).min(1).optional(),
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
