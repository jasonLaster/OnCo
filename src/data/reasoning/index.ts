import { incidentalGallbladder } from "./incidental-gallbladder";
import { z } from "zod";
import { paperResults } from "@/data/paper-results";
import { graph } from "@/lib/graph";
import {
  ArgumentGraph, cancerParentsFrom, ClaimSchema, CohortSchema, ConsumerSchema, DefeaterSchema, ModelInputSchema, ResultBindingSchema, type CitedResult,
} from "@/lib/reasoning/argument";
import { DecisionModelSchema, type DecisionModel, type DecisionModelInput } from "@/lib/reasoning/decision";
import { breastSurgery } from "./breast-surgery";
import { her2Residual } from "./her2-residual";
import { nsclcResected } from "./nsclc-resected";
import { hrPositiveCdk46 } from "./hr-positive-cdk46";
import { tnbcResidual } from "./tnbc-residual";
import { bccTreatment } from "./bcc-treatment";
import { prostateLocalised } from "./prostate-localised";
import { pancreaticFirst } from "./pancreatic-first";
import { gallbladderPolyp } from "./gallbladder-polyp";
import { rectalNeoadjuvant, resolveRectalCard } from "./rectal-neoadjuvant";
import { ovarianMaintenance } from "./ovarian-maintenance";
import { colonAdjuvant } from "./colon-adjuvant";

/**
 * Argument graphs over the corpus's publication results, one folder per pilot slice. Each slice exports its claims,
 * defeaters, typed result bindings, cohorts and the page cards that rest on its claims; src/lib/reasoning/gates.test.ts
 * holds them to the rules.
 */
const named = {
  "tnbc-residual": tnbcResidual,
  "her2-residual": her2Residual,
  "nsclc-resected": nsclcResected,
  "hr-positive-cdk46": hrPositiveCdk46,
  "colon-adjuvant": { ...colonAdjuvant, inputs: colonAdjuvant.inputs.map(resolveRectalCard) },
  "rectal-neoadjuvant": rectalNeoadjuvant,
  "breast-surgery": breastSurgery,
  "bcc-treatment": bccTreatment,
  "prostate-localised": prostateLocalised,
  "pancreatic-first": pancreaticFirst,
  "gallbladder-polyp": gallbladderPolyp,
  "ovarian-maintenance": ovarianMaintenance,
  "incidental-gallbladder": incidentalGallbladder,
};
const slices = Object.values(named);

const decisionsOf = (s: (typeof slices)[number]): DecisionModelInput[] =>
  "decisions" in s && Array.isArray(s.decisions) ? (s.decisions as DecisionModelInput[]) : [];

/**
 * Each slice by its folder name, with the decision models it holds, in registry order. The eval enumerates its
 * per-slice probes from this and `decisionModels`, so a new slice is probed by being registered here.
 */
export const reasoningSlices: readonly { slice: string; decisionIds: readonly string[] }[] =
  Object.entries(named).map(([slice, s]) => ({ slice, decisionIds: decisionsOf(s).map(d => d.id) }));

/** Every publication result that carries an id, by id. */
export function citableResults(): Map<string, CitedResult> {
  const out = new Map<string, CitedResult>();
  for (const [pmid, results] of Object.entries(paperResults)) {
    for (const result of results) {
      const rid = "id" in result ? result.id : undefined;
      if (!rid) continue;
      if (out.has(rid)) throw new Error(`Result id ${rid} is used by ${out.get(rid)!.pmid} and ${pmid}`);
      out.set(rid, { pmid, result });
    }
  }
  return out;
}

export const argumentData = {
  claims: z.array(ClaimSchema).parse(slices.flatMap(s => s.claims)),
  defeaters: z.array(DefeaterSchema).parse(slices.flatMap(s => s.defeaters)),
  bindings: z.array(ResultBindingSchema).parse(slices.flatMap(s => s.bindings)),
  cohorts: z.array(CohortSchema).parse(slices.flatMap(s => s.cohorts)),
  consumers: z.array(ConsumerSchema).parse(slices.flatMap(s => s.consumers)),
  inputs: z.array(ModelInputSchema).parse(slices.flatMap(s => s.inputs ?? [])),
};

export const decisionModels: DecisionModel[] = z.array(DecisionModelSchema).parse(slices.flatMap(decisionsOf));

let cached: ArgumentGraph | undefined;
/**
 * The argument graph over every slice, comparing cancers through the corpus hierarchy (`parent` links of the cancer
 * records), so that a colorectal trial cited for a colon claim is broader, not different, for every caller.
 */
export function argumentGraph(): ArgumentGraph {
  return (cached ??= new ArgumentGraph(argumentData, citableResults(), { cancerParents: cancerParentsFrom(graph().kind("cancer")) }));
}
