import { join } from "node:path";
import { z } from "zod";
import { convexEdition, readLock } from "@/lib/convex-edition";
import { convexRoot } from "@/lib/convex-root";
import { readReasoningSnapshot } from "@/lib/corpus-snapshot";
import { deepFreeze, shouldFreezeSharedCorpus } from "@/lib/freeze";
import { paperResultIdsV2, seedPaperResultIdsV2 } from "@/data/paper-result-ids-v2";
import { isReasoningEligibleResult } from "@/lib/paper-result";
import { isContentId } from "@/lib/paper-result-v2";
import { graph } from "@/lib/graph";
import {
  ArgumentGraph,
  cancerParentsFrom,
  ClaimSchema,
  CohortSchema,
  ConsumerSchema,
  DefeaterSchema,
  EnrolmentEnvelopeSchema,
  ModelInputSchema,
  ResultBindingSchema,
  trialRulesFrom,
  type CitedResult,
  type ClaimInput,
  type ModelInputInput,
  type ResultBindingInput,
} from "@/lib/reasoning/argument";
import { DecisionModelSchema, type DecisionModel, type DecisionModelInput } from "@/lib/reasoning/decision";
import { applyTranslationWaves } from "@/lib/reasoning/translation-wave";
import { TRANSLATION_REVISIONS } from "./translation-revisions-2026-12";
import { TRANSLATION_WAVES } from "./translation-waves";

export type SliceAdditions = Record<
  string,
  {
    readonly cohorts: readonly z.input<typeof CohortSchema>[];
    readonly bindings: readonly ResultBindingInput[];
    readonly claims: readonly ClaimInput[];
    readonly defeaters: readonly z.input<typeof DefeaterSchema>[];
  }
>;

export type NamedSliceData = {
  readonly claims: readonly ClaimInput[];
  readonly defeaters: readonly z.input<typeof DefeaterSchema>[];
  readonly bindings: readonly ResultBindingInput[];
  readonly cohorts: readonly z.input<typeof CohortSchema>[];
  readonly consumers: readonly z.input<typeof ConsumerSchema>[];
  readonly inputs: readonly ModelInputInput[];
  readonly decisions: readonly DecisionModelInput[];
};

export type NamedSlice = readonly [string, NamedSliceData];

function requireEdition() {
  const edition = convexEdition();
  if (!edition) {
    throw new Error("Convex edition is unavailable. Run: bun run convex:materialize");
  }
  return edition;
}

function loadReasoningSnapshot() {
  try {
    const root = convexRoot();
    const lock = readLock(root);
    const dir = join(root, ".convex-edition", lock.manifestSha256);
    return readReasoningSnapshot(root, dir, lock);
  } catch {
    return undefined;
  }
}

const reasoningSnap = loadReasoningSnapshot();
if (reasoningSnap) {
  seedPaperResultIdsV2(reasoningSnap.paperResultIdsV2);
}

const edition = reasoningSnap ? undefined : requireEdition();

export const cohortProtocols = reasoningSnap ? reasoningSnap.cohortProtocols : edition!.graph.cohortProtocols;

const selectedSlices: readonly NamedSlice[] = reasoningSnap
  ? (reasoningSnap.selectedSlices as readonly NamedSlice[])
  : (applyTranslationWaves(
      edition!.graph.slices as unknown as readonly NamedSlice[],
      TRANSLATION_WAVES,
      TRANSLATION_REVISIONS,
    ) as readonly NamedSlice[]);
export { selectedSlices as namedSlices };
const slices = selectedSlices.map(([, slice]) => slice);

const decisionsOf = (s: NamedSliceData): DecisionModelInput[] =>
  "decisions" in s && Array.isArray(s.decisions) ? (s.decisions as DecisionModelInput[]) : [];

/**
 * Each slice by its folder name, with the decision models it holds, in registry order. The eval enumerates its
 * per-slice probes from this and `decisionModels`, so a new slice is probed by being registered here.
 */
export const reasoningSlices: readonly { slice: string; decisionIds: readonly string[] }[] =
  selectedSlices.map(([slice, s]) => ({ slice, decisionIds: decisionsOf(s).map(d => d.id) }));

/**
 * Every publication result that carries a name, by that name. Ids come from the version 2 layer
 * (src/data/paper-result-ids-v2.ts), where a name is a result's id for good and an unnamed result has a content id,
 * which no claim can cite. The result handed to the graph is still the version 1 result at the same place, which every
 * reader of the graph reads; src/data/paper-results-v2.test.ts proves each binding reaches the same paper, and that
 * the version 2 result with its id carries the same values.
 */
export function citableResults(): Map<string, CitedResult> {
  if (reasoningSnap) {
    return new Map(reasoningSnap.citableResults);
  }
  const out = new Map<string, CitedResult>();
  const ids = paperResultIdsV2();
  const pr = requireEdition().paperResults;
  for (const [pmid, results] of Object.entries(pr)) {
    const rids = ids[pmid];
    if (rids?.length !== results.length) throw new Error(`Version 2 ids of ${pmid} do not match its results`);
    results.forEach((result, i) => {
      if (!isReasoningEligibleResult(result)) return;
      const rid = rids[i];
      if (isContentId(rid)) return;
      if (out.has(rid)) throw new Error(`Result id ${rid} is used by ${out.get(rid)!.pmid} and ${pmid}`);
      out.set(rid, { pmid, result });
    });
  }
  return out;
}

function protocolCohorts() {
  const cohorts = z.array(CohortSchema).parse(slices.flatMap(s => s.cohorts));
  const byId = new Map(cohorts.map(c => [c.id, c]));
  for (const row of cohortProtocols) for (const id of row.cohorts) {
    const cohort = byId.get(id);
    if (!cohort || cohort.trial !== row.trial || cohort.envelope) {
      throw new Error(`Missing, mismatched or already covered cohort: ${row.trial}/${id}`);
    }
    cohort.envelope = EnrolmentEnvelopeSchema.parse(row.envelope);
  }
  return cohorts;
}

export const argumentData = reasoningSnap
  ? (reasoningSnap.argumentData as {
      claims: z.infer<typeof ClaimSchema>[];
      defeaters: z.infer<typeof DefeaterSchema>[];
      bindings: z.infer<typeof ResultBindingSchema>[];
      cohorts: z.infer<typeof CohortSchema>[];
      consumers: z.infer<typeof ConsumerSchema>[];
      inputs: z.infer<typeof ModelInputSchema>[];
    })
  : {
      claims: z.array(ClaimSchema).parse(slices.flatMap(s => s.claims)),
      defeaters: z.array(DefeaterSchema).parse(slices.flatMap(s => s.defeaters)),
      // The schema checks each binding. Read them as unknown so the inferred union of slice types cannot narrow them first.
      bindings: z.array(ResultBindingSchema).parse(slices.flatMap((s): readonly unknown[] => s.bindings)),
      cohorts: protocolCohorts(),
      consumers: z.array(ConsumerSchema).parse(slices.flatMap(s => s.consumers)),
      inputs: z.array(ModelInputSchema).parse(slices.flatMap(s => s.inputs ?? [])),
    };

// Edition 53 reuses the transplant trial arm for the entire consolidation option.
// Its nbl-consolidation argument cites NCI PDQ for radiation alongside transplant.
// Complete only the decision option, leaving the compared study arms intact.
function completeConsolidation(model: DecisionModelInput): DecisionModelInput {
  if (model.id !== "neuroblastoma-treatment-decision") return model;
  return { ...model, options: model.options.map(option => {
    if (option.id !== "nbl-tandem" || !option.argumentsFor?.some(a => a.claim === "nbl-consolidation")) return option;
    const items = option.intervention ?? [];
    if (items.some(item => typeof item !== "string" && item.kind === "radiotherapy")) return option;
    return { ...option, intervention: [...items, { kind: "radiotherapy", id: "consolidation-radiotherapy" }] };
  }) };
}

export const decisionModels: DecisionModel[] = reasoningSnap
  ? (reasoningSnap.decisionModels as DecisionModel[])
  : z.array(DecisionModelSchema).parse(slices.flatMap(decisionsOf).map(completeConsolidation));

if (shouldFreezeSharedCorpus()) {
  deepFreeze(argumentData);
  deepFreeze(decisionModels);
}

let cached: ArgumentGraph | undefined;
/**
 * The argument graph over every slice, comparing cancers through the corpus hierarchy (`parent` links of the cancer
 * records), so that a colorectal trial cited for a colon claim is broader, not different, for every caller.
 */
export function argumentGraph(): ArgumentGraph {
  return (cached ??= new ArgumentGraph(argumentData, citableResults(), {
    cancerParents: cancerParentsFrom(graph().kind("cancer")),
    trialRules: trialRulesFrom(graph().kind("trial")),
  }));
}
