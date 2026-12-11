import { z } from "zod";

/**
 * WHAT A CLAIM, A RESULT OR AN OPTION GIVES.
 *
 * Most interventions in the argument graph are corpus drugs, written as their id. Some are not drugs: a mastectomy, a
 * course of radiotherapy, a ctDNA-guided strategy, active surveillance. Those are written as a typed item, so that two
 * of them can be compared by a program and a drug check does not trip on them:
 *
 *   "capecitabine"                                         a corpus drug id
 *   { kind: "drug", id: "capecitabine" }                   the same drug, typed
 *   { kind: "radiotherapy", id: "whole-breast-irradiation", qualifier: "hypofractionated" }
 *
 * Two items are the same intervention when their kind, id and qualifier agree; a bare string is a drug. This module
 * imports nothing from the rest of the engine, so that `argument.ts` and `decision.ts` can both use it without a cycle.
 */

const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "ids are kebab-case");

export const INTERVENTION_KINDS = ["drug", "procedure", "radiotherapy", "strategy", "observation"] as const;
export type InterventionKind = (typeof INTERVENTION_KINDS)[number];

export const InterventionItemSchema = z.union([
  id,
  z.strictObject({ kind: z.enum(INTERVENTION_KINDS), id, qualifier: z.string().min(1).optional() }),
]);
export type InterventionItem = z.infer<typeof InterventionItemSchema>;

/** A list of interventions; every existing `string[]` of drug ids is one. */
export const InterventionSchema = z.array(InterventionItemSchema);

/** The kind of an item: a bare string is a drug. */
export const interventionKind = (x: InterventionItem): InterventionKind => (typeof x === "string" ? "drug" : x.kind);

/**
 * The identity two items are compared by. A drug is its id, whether written bare or typed, so every key an existing
 * slice produced is unchanged; any other kind is prefixed with it. A qualifier is part of the identity.
 */
export function interventionKey(x: InterventionItem): string {
  if (typeof x === "string") return x;
  const base = x.kind === "drug" ? x.id : `${x.kind}:${x.id}`;
  return x.qualifier ? `${base}(${x.qualifier})` : base;
}

/** The corpus drug ids in a list: bare strings and `kind: "drug"` items. Other kinds are not corpus drugs. */
export const interventionDrugs = (xs: readonly InterventionItem[]): string[] =>
  xs.flatMap(x => (typeof x === "string" ? [x] : x.kind === "drug" ? [x.id] : []));
