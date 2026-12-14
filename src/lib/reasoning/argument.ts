import { compileDepth, type Publication } from "./cohort-depth";
import { z } from "zod";
import { effectTimeText } from "@/lib/effect-time";
import { TIME_ORIGINS, numericText, resultNumbers, type PaperResult } from "@/lib/paper-result";
import type { DecisionModel, EvaluationContext } from "./decision";
import { InterventionSchema, interventionKey, interventionKind, type InterventionItem } from "./intervention";
import { extractStatementNumbers } from "./number-parser";
import * as reasoner from "./reasoner";
import {
  DIMENSION_NAMES, NUMERIC_DIMENSIONS, SituationSchema, SituationOrUnionSchema, cancerRelation, jointCoverageGaps, numericBands, situationBranches, situationGaps,
  type CoverageCell, type Dimension, type DimensionGap, type NumericDimension, type Situation, type SituationOrUnion,
} from "./situation";

export { INTERVENTION_KINDS, InterventionItemSchema, InterventionSchema, interventionDrugs, interventionKey, interventionKind, type InterventionItem } from "./intervention";

/**
 * AN ARGUMENT GRAPH over publication results.
 *
 * The corpus holds results: one estimate, from one paper, in one population, quoted. This module adds what an
 * argument needs on top of them, after the assurance-case and evidence-model literature (GSN goal structures, CIViC
 * evidence items and assertions, GA4GH VA-Spec evidence lines, GRADE indirectness, eliminative argumentation):
 *
 *   Claim          a proposition about a situation, with the evidence lines and premise claims it rests on.
 *   EvidenceLine   one result (or one quoted guideline or label) offered for or against a claim, with the kind of
 *                  inference it makes and a note for every way its population differs from the claim's.
 *   Defeater       a stated reason to doubt a claim, a line or a result: rebutting (the claim may be false),
 *                  undermining (the evidence may be unsound), undercutting (the inference may not carry).
 *   Doubt          a defeater the program finds for itself from a result's metadata: an interval crossing 1, a post
 *                  hoc subgroup, a population that differs, an endpoint or clock that differs, a confounded comparison.
 *
 * A claim's standing is reported as eliminative argumentation does, by counting doubts: how many were identified, how
 * many were resolved by evidence, how many are accepted and stated, and how many are open. No number is put on belief.
 */

const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "ids are kebab-case");
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const ENDPOINTS = [
  "overall-survival", "event-free-survival", "invasive-disease-free-survival", "disease-free-survival",
  "distant-disease-free-survival", "recurrence-free-survival", "progression-free-survival", "pathologic-complete-response",
  "adverse-event", "treatment-discontinuation", "ctdna-detection", "local-recurrence", "breast-cancer-mortality",
  // Appended for the HER2-positive residual slice: KATHERINE reports the brain as the site of first recurrence.
  "cns-recurrence",
  // Nodal sampling accuracy, specific sites of relapse and the B-51 composite have different denominators.
  "false-negative-rate", "axillary-recurrence", "locoregional-recurrence", "invasive-breast-cancer-recurrence-free-interval",
  // Local events in the retained nipple are a subset of local recurrences; contralateral primaries and reconstruction harms are distinct.
  "nipple-areola-recurrence", "contralateral-breast-cancer", "reconstruction-complication",
  // Added for colon cancer (src/data/reasoning/colon-adjuvant): time to recurrence censors deaths without recurrence,
  // which the older-patient analyses use to separate cancer from competing deaths; treatment-received is the share of
  // patients given a treatment, the outcome a ctDNA-guided strategy is meant to change.
  "time-to-recurrence", "treatment-received",
  // Local control includes failure to clear the original lesion. A subsequent primary is a different tumour.
  "local-treatment-success", "local-treatment-failure", "cosmetic-outcome", "second-primary",
  // Localised prostate cancer. Progression and metastasis counts exclude deaths without the event.
  "prostate-cancer-mortality", "distant-metastasis", "clinical-progression", "biochemical-or-clinical-failure",
  "disease-related-treatment-failure", "tme-free-survival", "clinical-complete-response", "local-regrowth",
  "urinary-incontinence", "erectile-function", "faecal-leakage",
  // Cancer detected in a person differs from malignancy within a sampled polyp.
  "gallbladder-cancer-detection", "polyp-malignancy", "polyp-growth", "polyp-size", "persistent-symptoms",
  // Death from the index cancer excludes other causes. Port-site deposits are specific to surgical access sites.
  "disease-specific-survival", "port-site-metastasis",
  // Metastatic prostate cancer. Imaging-based progression includes death. A PSA fall is a surrogate.
  "radiographic-progression-free-survival", "psa-response",
  // Melanoma neoadjuvant trials grade response as at most 10% viable tumour, which is not a complete response.
  "major-pathologic-response",
  // Lymphoma response is graded by the Lugano criteria. The glofitamab trial's primary endpoint was complete response, EPCORE NHL-1's overall response.
  // GTN studies distinguish normalisation of a blood marker from clinical response and early mortality.
  "hcg-normalisation", "early-death",
  "complete-response", "objective-response",
  // Months from leukapheresis to infusion: a CAR T-cell trial cannot start the comparison until the product is made.
  "time-to-treatment",
  // Breast-only relapse excludes regional failure. Preserve the direction of recurrence-free estimates.
  "ipsilateral-breast-tumour-recurrence", "locoregional-recurrence-free",
  "late-normal-tissue-effect", "cardiac-event", "quality-of-life",
  // Myeloma response depth and measurable residual disease have different denominators and criteria.
  "complete-response-or-better", "stringent-complete-response", "mrd-negativity", "mrd-negative-complete-response",
  // Ovarian recovery, conception and birth are separate outcomes. Imaging performance cannot stand in for survival.
  "premature-ovarian-insufficiency", "menstrual-resumption", "pregnancy-rate", "live-birth", "breast-cancer-free-interval",
  "breast-cancer-detection", "breast-imaging-sensitivity", "breast-biopsy",
] as const;
export type Endpoint = (typeof ENDPOINTS)[number];

/**
 * What a result counts, typed: the population as a situation, the endpoint, and the treatments compared. The
 * publication result keeps its own words in `population` and `endpoint`; this is the reading a program can compare.
 */
export const ResultBindingSchema = z.strictObject({
  result: id,
  /** A situation, or a union of situations for disjunctive eligibility (DESTINY-Breast05: ypN+ OR inoperable). */
  population: SituationOrUnionSchema,
  endpoint: z.enum(ENDPOINTS),
  /**
   * What the experimental group was given, or the measured exposure for an observational result: corpus drug ids, or
   * typed non-drug items (`{ kind: "radiotherapy", id }`) as `intervention.ts` describes.
   */
  intervention: InterventionSchema.default([]),
  /** What the reference group was given; empty with `comparatorKind` for placebo or no treatment. */
  comparator: InterventionSchema.default([]),
  comparatorKind: z.enum(["placebo", "observation", "active", "none"]).optional(),
  /**
   * The strategy or schedule compared when the drug lists cannot tell the arms apart: IDEA and SCOT give the same
   * drugs for 3 or 6 months, so intervention and comparator are the same list and only this says what was compared.
   */
  regimen: z.string().min(1).optional(),
  /**
   * The interval the source itself drew on a thresholded dimension, when its cut is not the band's: a polyp series
   * reporting "below 7 mm" bound to the 5 mm-or-less band, or one cutting at 4.15 mm. `lineGaps` reports a cut gap
   * whenever it is not exactly the bound band's interval (`NUMERIC_DIMENSIONS`), so the line must say how it applies.
   * Bounds are inclusive unless said otherwise; an absent bound is the end of the scale.
   */
  sourceInterval: z.strictObject({
    dimension: z.enum(DIMENSION_NAMES as [Dimension, ...Dimension[]]),
    min: z.number().optional(), max: z.number().optional(),
    minInclusive: z.boolean().optional(), maxInclusive: z.boolean().optional(),
    unit: z.string().min(1).optional(),
  }).optional(),
  /** The assay that measured the dimension the result is split by (PD-L1 22C3 TPS, SP263 tumour cells, CPS). */
  assay: z.string().min(1).optional(),
});
export type ResultBinding = z.infer<typeof ResultBindingSchema>;
export type ResultBindingInput = z.input<typeof ResultBindingSchema>;

/** A quoted passage of a guideline, label, protocol or paper, with where and when it was read. */
export const QuoteSchema = z.strictObject({ label: z.string().min(1), url: z.httpUrl(), text: z.string().min(1).max(700), checkedOn: isoDate });
export type SourceQuote = z.infer<typeof QuoteSchema>;

/**
 * How a cohort's protocol bounded brain metastases, from strictest to most permissive, and `required` for a cohort that
 * enrolled only people with them. A boolean cannot carry it: "treated and stable allowed" and "active allowed" admit
 * different patients.
 */
export const CNS_ENVELOPES = ["excluded", "treated-stable-only", "asymptomatic-allowed", "active-allowed", "required"] as const;
export type CnsEnvelope = (typeof CNS_ENVELOPES)[number];

const percent = z.number().min(0).max(100);

/**
 * A TRIAL ENROLMENT ENVELOPE: the bounds a cohort's protocol set on who could enter it, on the dimensions where a
 * patient most often falls outside a trial without the evidence saying so (performance status, age, brain metastases,
 * kidney and heart function), and how many such people were in fact enrolled.
 *
 * It is a side channel, not a situation. A cohort's population situation says whom a result is about; the envelope says
 * whom the protocol would have admitted, and `enrolled` says who came. A protocol that admitted ECOG 2 and enrolled few
 * such people admitted the patient and learned little about them. enrolment-envelope.ts reads it; no eligibility depends on it.
 *
 * Every number is quoted: `sources` must contain each bound and each enrolled figure (`envelopeNumberGrounding`).
 * Bounds are inclusive: `ecogMax: 1` admits 0 and 1, `ageMax: 75` admits a 75-year-old, `renalMinCrCl: 30` admits 30.
 */
export const EnrolmentEnvelopeSchema = z.strictObject({
  /** The highest ECOG/WHO performance status the protocol admitted. */
  ecogMax: z.number().int().min(0).max(4).optional(),
  /** Age bounds in completed years, inclusive. */
  ageMin: z.number().nonnegative().optional(),
  ageMax: z.number().positive().optional(),
  cns: z.enum(CNS_ENVELOPES).optional(),
  /** Whether leptomeningeal disease was admitted, when the protocol says so separately from brain metastases. */
  leptomeningeal: z.enum(["excluded", "allowed"]).optional(),
  /** The lowest creatinine clearance admitted, in mL/min. */
  renalMinCrCl: z.number().positive().optional(),
  /** Strict lower bound, e.g. CREATE-X required clearance above 50 mL/min. */
  renalMinCrClExclusive: z.boolean().optional(),
  /** The lowest left ventricular ejection fraction admitted, in percent. */
  lvefMin: percent.optional(),
  /** Other organ-function criteria in the protocol's words. Printed, never evaluated. */
  organNotes: z.string().min(1).optional(),
  /** Who was in fact enrolled, as the report gives it: allowed by protocol is not represented in the data. */
  enrolled: z.strictObject({
    ecog2Percent: percent.optional(),
    age75PlusPercent: percent.optional(),
    medianAge: z.number().positive().optional(),
    cnsPercent: percent.optional(),
  }).optional(),
  sources: z.array(QuoteSchema).min(1),
}).refine(e => e.ageMin === undefined || e.ageMax === undefined || e.ageMin <= e.ageMax, "ageMin is above ageMax");
export type EnrolmentEnvelope = z.infer<typeof EnrolmentEnvelopeSchema>;

/** A named group of patients and the group(s) it lies inside or overlaps. Results from nested or overlapping cohorts share people. */
export const CohortSchema = z.strictObject({
  id,
  description: z.string().min(1),
  n: z.number().int().positive().optional(),
  /** Parent cohort(s) this cohort lies strictly inside (single id or multiple when a trial enters several pooled analyses). */
  containedIn: z.union([id, z.array(id).min(1)]).optional(),
  /** Cohorts that share some patients with this one without strict containment (e.g. SCOT and IDEA; Symmans and Yau). */
  overlapsWith: z.array(id).min(1).optional(),
  /** Corpus trial id when the cohort is a trial's population or part of it. */
  trial: id.optional(),
  /**
   * Whom the cohort's protocol admitted and who was enrolled (`EnrolmentEnvelopeSchema`). A sub-cohort without one
   * inherits its single parent's (`resolveCohortEnvelope`).
   */
  envelope: EnrolmentEnvelopeSchema.optional(),
});
export type Cohort = z.infer<typeof CohortSchema>;

/** Parent cohort ids declared via `containedIn` (handles both single-parent and multi-parent DAGs). */
export const cohortParents = (c: Cohort | undefined): string[] =>
  !c?.containedIn ? [] : Array.isArray(c.containedIn) ? c.containedIn : [c.containedIn];

/**
 * The kind of step from a result to a claim. It decides which doubts apply: a cross-trial comparison is never
 * evidence of a difference between treatments, and an observational association is confounded by why people were
 * treated.
 */
export const INFERENCES = [
  "randomized-comparison", "randomized-subgroup", "single-arm", "observational-comparison", "prognostic-association",
  // Selected surgical series and syntheses of nonrandomised studies start low even for a reported rate.
  "observational-rate", "systematic-review",
  "cross-trial", "surrogate", "rate-description", "guideline", "regulatory",
] as const;

const Quote = QuoteSchema;

/** A dimension of a population, or of what was compared or measured, on which an evidence line departs from its claim. */
export const GAP_KEYS = ["cancer", "intervention", "comparator", "regimen", "endpoint", "timeOrigin", "assay"] as const;

export const EvidenceLineSchema = z.strictObject({
  /** A result id, or a quoted guideline or label for a practice or regulatory claim. Exactly one. */
  result: id.optional(),
  quote: Quote.optional(),
  direction: z.enum(["supports", "disputes"]),
  inference: z.enum(INFERENCES),
  /**
   * One note per way the line departs from its claim: a population dimension that differs, is broader or only
   * overlaps, an intervention, comparator, endpoint or time origin that is not the claim's. The keys are checked
   * against the gaps the program computes; a gap without a note fails the build.
   */
  applicability: z.record(z.string(), z.string().min(1)).default({}),
  /** What this line adds that the claim's other lines do not, when it shares patients with one of them. */
  overlapNote: z.string().min(1).optional(),
}).refine(l => (l.result === undefined) !== (l.quote === undefined), "A line cites a result or a quote");
export type EvidenceLine = z.infer<typeof EvidenceLineSchema>;

/** A record that something was looked for and not found: the evidence for a claim that a study does not exist. */
export const SearchSchema = z.strictObject({
  registry: z.enum(["clinicaltrials.gov", "pubmed", "europe-pmc"]),
  query: z.string().min(1),
  url: z.httpUrl(),
  on: isoDate,
  /** Records returned, and what reading them found. */
  found: z.number().int().nonnegative(),
  reading: z.string().min(1),
  /** Ongoing ClinicalTrials.gov registry ids (NCT...) found by this search that could eventually answer the question. */
  ongoingTrials: z.array(z.string().regex(/^NCT\d{8}$/, "ClinicalTrials.gov NCT id")).min(1).optional(),
});

export const CLAIM_KINDS = ["effect", "prognosis", "rate", "safety", "absence", "practice", "translation"] as const;

export const ClaimSchema = z.strictObject({
  id,
  /** The proposition, in one sentence. Every number in it must come from a cited result or a premise. */
  statement: z.string().min(1),
  kind: z.enum(CLAIM_KINDS),
  situation: SituationSchema,
  outcome: z.strictObject({ endpoint: z.enum(ENDPOINTS), timeOrigin: z.enum(TIME_ORIGINS).optional() }).optional(),
  /** Drug ids or typed non-drug items (procedure, radiotherapy, strategy, observation); see `intervention.ts`. */
  intervention: InterventionSchema.default([]),
  comparator: InterventionSchema.default([]),
  /** The strategy or schedule the claim is about, when the drugs alone do not say it ("3-months-vs-6-months"). */
  regimen: z.string().min(1).optional(),
  /** The assay the claim's biomarker band is read by; a line measured by another assay is an `assay` gap. */
  assay: z.string().min(1).optional(),
  evidence: z.array(EvidenceLineSchema).default([]),
  /** Claims this one rests on. The graph of premises must be acyclic. */
  premises: z.array(id).default([]),
  /** Why the claim is held without evidence of its own, when it is an assumption a model makes. */
  assumption: z.string().min(1).optional(),
  searches: z.array(SearchSchema).default([]),
}).refine(c => c.kind !== "absence" || c.searches.length > 0, "A claim that something does not exist needs the search that looked for it");
export type Claim = z.infer<typeof ClaimSchema>;
export type ClaimInput = z.input<typeof ClaimSchema>;

const Target = z.union([
  z.strictObject({ claim: id }),
  z.strictObject({ claim: id, result: id }),
  z.strictObject({ result: id }),
]);
const Basis = z.union([z.strictObject({ result: id }), z.strictObject({ claim: id }), z.strictObject({ quote: Quote })]);

export const DefeaterSchema = z.strictObject({
  id,
  target: Target,
  kind: z.enum(["rebutting", "undermining", "undercutting"]),
  statement: z.string().min(1),
  basis: Basis,
  /** open: unanswered. resolved: answered by evidence in `resolution`. residual: accepted and stated, not answered. */
  status: z.enum(["open", "resolved", "residual"]),
  resolution: z.strictObject({ statement: z.string().min(1), basis: Basis }).optional(),
}).refine(d => d.status !== "resolved" || d.resolution !== undefined, "A resolved defeater says what resolved it");
export type Defeater = z.infer<typeof DefeaterSchema>;

/** A page element that rests on claims: a decision-tool card, today. Lets a changed result name the cards it moves. */
export const ConsumerSchema = z.strictObject({ tool: id, card: id, claims: z.array(id).min(1) });

export const INPUT_BASES = ["claim", "judgment", "unsourced"] as const;

/**
 * A MODEL INPUT: one number a decision card shows or a planning model needs, and what it rests on. `claim`: a claim
 * of the graph carries it, and each value must be one the claim may state, or the `derivation` says how it was
 * reached (rounded, read off a curve, subtracted). `judgment`: a clinician's or modeller's choice, with its reason in
 * `note`. `unsourced`: a number in use that nothing here supports, named so it can be found. The scorecard counts
 * them; an input is only as strong as the claim under it.
 */
export const ModelInputSchema = z.strictObject({
  id,
  /** Where the number is used: a decision-tool card (`tool#card`) or a named planning model. */
  use: z.string().min(1),
  /** What the number is, in words a modeller would put on the input. */
  label: z.string().min(1),
  values: z.array(z.number()).default([]),
  basis: z.enum(INPUT_BASES),
  claim: id.optional(),
  derivation: z.string().min(1).optional(),
  note: z.string().min(1).optional(),
}).refine(i => i.basis !== "claim" || i.claim !== undefined, "An input resting on a claim names the claim")
  .refine(i => i.basis === "claim" || i.note !== undefined, "A judgment or an unsourced input says why in a note");
export type ModelInput = z.infer<typeof ModelInputSchema>;
export type ModelInputInput = z.input<typeof ModelInputSchema>;

export type ArgumentData = {
  claims: Claim[];
  defeaters: Defeater[];
  bindings: ResultBinding[];
  cohorts: Cohort[];
  consumers: z.infer<typeof ConsumerSchema>[];
  inputs?: ModelInput[];
};

export type CitedResult = { pmid: string; result: PaperResult };

/** A doubt found by the program, keyed so a report can count it once. */
export type Doubt = {
  key: string;
  kind: "undermining" | "undercutting";
  on: { claim: string; result?: string };
  statement: string;
  /** residual when the line's author has stated it in an applicability or overlap note. */
  status: "open" | "residual";
  /**
   * Set on a doubt the program reports but does not yet require an answer to: a supporting line measured in a narrower
   * subgroup than the claim, with no other line measuring the rest. The randomized-line gate does not fail on it.
   */
  advisory?: true;
};

/** A computed departure of a line from its claim. `advisory` gaps (narrower populations) are reported, not required. */
export type LineGap = { key: string; detail: string; population?: DimensionGap; advisory?: true };

export type ArgumentGraphOptions = {
  /** Opt-in during the parallel cohort audit. */
  publications?: Publication[];
  /** Corpus cancer id to its parent (`colon-cancer` -> `colorectal`), so that cancer containment is not a difference. */
  cancerParents?: ReadonlyMap<string, string>;
};

/** The cancer parent map from corpus cancer records. */
export function cancerParentsFrom(cancers: Iterable<{ id: string; parent?: string }>): Map<string, string> {
  const out = new Map<string, string>();
  for (const c of cancers) if (c.parent) out.set(c.id, c.parent);
  return out;
}

/** Points between arms in the share given subsequent therapy at which an overall-survival comparison carries a doubt. */
export const CROSSOVER_IMBALANCE_PP = 15;
/** A result endpoint about treatment given after the randomized one: subsequent therapy, crossover, after recurrence. */
const SUBSEQUENT_THERAPY = /\b(?:subsequent|cross-?over|crossed over|post-progression|after (?:recurrence|progression|relapse))\b/i;
export type SubsequentImbalance = { result: string; percents: number[]; imbalancePp: number };
const RANDOMIZED_INFERENCES = new Set<string>(["randomized-comparison", "randomized-subgroup"]);

/** A result's landmark as one comparable string ("5 years"); undefined when it reads none. */
export function landmarkOf(r: PaperResult | undefined): string | undefined {
  const lm = (r as { landmark?: unknown } | undefined)?.landmark;
  return lm && typeof lm === "object" && "value" in lm ? `${(lm as { value: number }).value} ${(lm as { unit?: string }).unit ?? ""}`.trim() : undefined;
}

type Clinical = Extract<PaperResult, { endpoint: string }>;
const clinical = (r: PaperResult | undefined): Clinical | undefined => (r && "endpoint" in r ? r as Clinical : undefined);

function computeStanding(g: ArgumentGraph, claimId: string) {
  const claim = g.claims.get(claimId)!;
  const own = [...g.doubts(claim).map(d => d.status), ...g.defeatersOn(claimId).map(d => d.status)];
  const inherited = g.premisesOf(claimId).flatMap(p => [...g.doubts(g.claims.get(p)!).map(d => d.status), ...g.defeatersOn(p).map(d => d.status)]);
  const count = (xs: string[]) => ({ identified: xs.length, resolved: xs.filter(x => x === "resolved").length, residual: xs.filter(x => x === "residual").length, open: xs.filter(x => x === "open").length });
  return {
    lines: claim.evidence.length,
    supports: claim.evidence.filter(l => l.direction === "supports").length,
    disputes: claim.evidence.filter(l => l.direction === "disputes").length,
    byInference: Object.fromEntries(INFERENCES.map(i => [i, claim.evidence.filter(l => l.inference === i).length]).filter(([, n]) => n)),
    independentCohorts: g.independentCohorts(claim),
    own: count(own),
    inherited: count(inherited),
    assumption: claim.assumption !== undefined,
  };
}

/** A claim's standing (`ArgumentGraph.standing`). */
/**
 * `situationGaps` for one claim situation, one result population and one cancer hierarchy, computed once. It is a pure
 * function of those three objects, and corpus data is never edited in place (an edit is a new object), so the answer is
 * keyed by their identity: a mutated copy of the graph that keeps a claim's situation and a result's binding reuses it.
 * Callers read the gaps and never change them.
 */
const situationGapMemo = new WeakMap<ReadonlyMap<string, string>, WeakMap<object, WeakMap<object, DimensionGap[]>>>();
function memoSituationGaps(claim: Situation, result: SituationOrUnion, parents: ReadonlyMap<string, string>): DimensionGap[] {
  let byClaim = situationGapMemo.get(parents);
  if (!byClaim) situationGapMemo.set(parents, (byClaim = new WeakMap()));
  let byResult = byClaim.get(claim);
  if (!byResult) byClaim.set(claim, (byResult = new WeakMap()));
  let gaps = byResult.get(result);
  if (!gaps) byResult.set(result, (gaps = situationGaps(claim, result, parents)));
  return gaps;
}

export type ClaimStanding = ReturnType<typeof computeStanding>;

/** The analysis the argument graph runs over its data and the corpus results. */
export class ArgumentGraph {
  readonly analysisLinks: ReadonlyMap<string, string[]>;
  readonly claims = new Map<string, Claim>();
  readonly bindings = new Map<string, ResultBinding>();
  readonly cohorts = new Map<string, Cohort>();
  readonly defeaters: Defeater[];
  readonly consumers: ArgumentData["consumers"];
  readonly inputs: ModelInput[];

  cancerParents: ReadonlyMap<string, string>;

  constructor(data: ArgumentData, readonly results: Map<string, CitedResult>, options: ArgumentGraphOptions = {}) {
    this.cancerParents = options.cancerParents ?? new Map();
    this.inputs = data.inputs ?? [];
    for (const c of data.claims) this.claims.set(c.id, c);
    for (const b of data.bindings) this.bindings.set(b.result, b);
    for (const c of data.cohorts) this.cohorts.set(c.id, c);
    this.defeaters = data.defeaters;
    this.consumers = data.consumers;
    this.analysisLinks = compileDepth(this, options.publications ?? []);
  }

  /** All cohorts a cohort lies inside (BFS across multi-parent `containedIn`), itself first. */
  cohortChain(cohort: string): string[] {
    const out: string[] = [];
    const queue = [cohort];
    const seen = new Set<string>([cohort]);
    while (queue.length) {
      const cur = queue.shift()!;
      out.push(cur);
      for (const p of cohortParents(this.cohorts.get(cur))) {
        if (!seen.has(p)) { seen.add(p); queue.push(p); }
      }
    }
    return out;
  }

  /** True when `containedIn` edges from this cohort reach back to itself. */
  cohortHasCycle(cohort: string): boolean {
    const visit = (cur: string, path: Set<string>): boolean => {
      for (const p of cohortParents(this.cohorts.get(cur))) {
        if (p === cohort) return true;
        if (!path.has(p) && visit(p, new Set([...path, p]))) return true;
      }
      return false;
    };
    return visit(cohort, new Set([cohort]));
  }

  /** Whether two results count some of the same people: same cohort, strict containment (multi-parent), or declared overlap. */
  shareCohort(a: string, b: string): boolean {
    const ra = this.results.get(a)?.result, rb = this.results.get(b)?.result;
    const ca = ra && clinical(ra)?.cohort, cb = rb && clinical(rb)?.cohort;
    if (!ca || !cb) return false;
    if (ca === cb) return true;
    const ancA = new Set(this.cohortChain(ca));
    const ancB = new Set(this.cohortChain(cb));
    if (ancA.has(cb) || ancB.has(ca)) return true;
    for (const x of ancA) if (this.cohorts.get(x)?.overlapsWith?.some(y => ancB.has(y))) return true;
    for (const y of ancB) if (this.cohorts.get(y)?.overlapsWith?.some(x => ancA.has(x))) return true;
    return false;
  }

  /**
   * A new cohort id is not evidence of independent enrolment. Use this weaker
   * test only for counting confirmations and raising doubts. It cannot prove
   * that two endpoints measured the same people (as shareCohort can).
   */
  private possibleOverlap(a: string, b: string): boolean {
    const left = this.results.get(a), right = this.results.get(b);
    const ra = clinical(left?.result), rb = clinical(right?.result);
    if (!left || !right || !ra?.cohort || !rb?.cohort) return false;
    const ca = this.cohorts.get(ra.cohort), cb = this.cohorts.get(rb.cohort);
    // A corpus page may cover independent trials (ICON7 and GOG-0218).
    // A registration, in contrast, still identifies a trial across reports.
    if (ca?.trial && cb?.trial && ca.trial !== cb.trial) return false;
    if (left.pmid !== right.pmid) {
      if (!ca?.trial || ca.trial !== cb?.trial) return false;
      if (!/^nct\d{8}$/i.test(ca.trial) && ca.description !== cb.description
        && ra.population !== rb.population && !this.sameProvenance(a, b)) return false;
    }
    const ba = this.bindings.get(a), bb = this.bindings.get(b);
    if (ca && cb && ca.description !== cb.description) {
      // Respect explicitly modelled sibling strata (e.g. N1 and N2) and
      // separate comparisons collected by a single systematic review.
      if (ca.containedIn && cb.containedIn) {
        const roots = new Set(this.rootCohorts(ca.id));
        if (this.rootCohorts(cb.id).some(r => roots.has(r))) return false;
      }
      if (ca.trial !== cb.trial && ba && bb && keysOf(ba.intervention).sort().join() !== keysOf(bb.intervention).sort().join()) return false;
    }
    return !ba || !bb || situationBranches(ba.population).some(branch =>
      !memoSituationGaps(branch, bb.population, this.cancerParents).some(gap => gap.kind === "differs"));
  }

  /** The root cohorts a cohort lies inside: the members of its chain with no parent. */
  rootCohorts(cohort: string): string[] {
    return this.cohortChain(cohort).filter(c => !cohortParents(this.cohorts.get(c)).length);
  }

  /**
   * True when two results belong to the same clinical provenance: a shared or overlapping cohort, the same PMID, or the
   * same corpus trial reached through the same root cohort. A corpus trial page can hold two trials' populations
   * (gog-0218-icon7 holds ICON7 and GOG-0218, each its own root cohort); results under different roots of one page are
   * different people and different provenance unless a cohort declares the overlap.
   */
  sameProvenance(a: string, b: string): boolean {
    if (a === b || this.shareCohort(a, b)) return true;
    const ca = this.results.get(a), cb = this.results.get(b);
    if (!ca || !cb) return false;
    if (ca.pmid === cb.pmid) return true;
    const ka = clinical(ca.result)?.cohort, kb = clinical(cb.result)?.cohort;
    if (!ka || !kb) return false;
    const trials = (coh: string) => new Set(this.cohortChain(coh).map(id => this.cohorts.get(id)?.trial).filter((t): t is string => Boolean(t)));
    const ta = trials(ka), tb = trials(kb);
    if (![...ta].some(t => tb.has(t))) return false;
    const ra = new Set(this.rootCohorts(ka));
    return this.rootCohorts(kb).some(r => ra.has(r));
  }

  /** Use the corpus cancer hierarchy when comparing cancers. Returns the graph. */
  setCancerParents(parents: ReadonlyMap<string, string>): this {
    this.cancerParents = parents;
    return this;
  }

  /**
   * The ways a line's result departs from its claim, computed: population, treatments, regimen, endpoint, clock.
   *
   * A `narrower` population gap (the result measured only some of the claim's values on a dimension) is reported only
   * on a supporting line, and only when the claim's supporting lines together do not measure every value the claim
   * speaks for: osimertinib's stage IB, II and IIIA lines each measure one stage and together cover the claim. Those
   * gaps are `advisory`: reported as doubts, not yet required to carry a note.
   */
  lineGaps(claim: Claim, line: EvidenceLine): LineGap[] {
    if (!line.result) return [];
    const b = this.bindings.get(line.result);
    const r = clinical(this.results.get(line.result)?.result as PaperResult);
    if (!b || !r) return [];
    const gaps: LineGap[] = [];
    for (const g of memoSituationGaps(claim.situation, b.population, this.cancerParents)) {
      if (g.kind === "narrower") {
        if (line.direction !== "supports" || this.narrowerCovered(claim, g)) continue;
        gaps.push({ key: g.dimension, detail: `${g.kind}: claim ${fmt(g.claim)}, result ${fmt(g.result)}; no other supporting line measures ${fmt(missingValues(g))}`, population: g, advisory: true });
        continue;
      }
      gaps.push({ key: g.dimension, detail: `${g.kind}: claim ${fmt(g.claim)}, result ${fmt(g.result)}`, population: g });
    }
    if (claim.kind === "effect" || claim.kind === "safety") {
      // Compared by kind, id and qualifier: a drug written bare or typed is the same; a radiotherapy is not a drug.
      const [ci, cc, bi, bc] = [claim.intervention, claim.comparator, b.intervention, b.comparator].map(keysOf);
      const missing = ci.filter(d => !bi.includes(d));
      const extra = bi.filter(d => !ci.includes(d) && !cc.includes(d));
      if (missing.length || extra.length) gaps.push({ key: "intervention", detail: `claim ${fmt(ci)}, result ${fmt(bi)}` });
      const cmpDiff = cc.filter(d => !bc.includes(d)).concat(bc.filter(d => !cc.includes(d)));
      if (cmpDiff.length) gaps.push({ key: "comparator", detail: `claim ${fmt(cc)}, result ${fmt(bc)}` });
    } else if (claim.intervention.length) {
      // A rate, a prognosis or a translation speaks of one regimen too. Its result may measure part of what the claim
      // names (one of two bispecifics) or a class strategy, and its comparator does not bear on a rate; but a result
      // whose arm gives a further drug, neither the claim's nor the trial's shared backbone, measured another regimen
      // (ATLANTIS: lurbinectedin with doxorubicin, cited for single-agent lurbinectedin).
      const [ci, cc, bc] = [claim.intervention, claim.comparator, b.comparator].map(keysOf);
      const extra = b.intervention.filter(x => interventionKind(x) === "drug").map(interventionKey).filter(d => !ci.includes(d) && !cc.includes(d) && !bc.includes(d));
      if (extra.length) gaps.push({ key: "intervention", detail: `claim ${fmt(ci)}, result ${fmt(keysOf(b.intervention))}: the result also gives ${fmt(extra)}` });
    }
    const cut = cutMisalignment(b);
    if (cut) gaps.push({ key: cut.dimension, detail: cut.detail, population: { dimension: cut.dimension, kind: "partial", claim: (claim.situation[cut.dimension] as readonly string[] | undefined) ?? "any", result: cut.bands } });
    if (claim.assay && b.assay && claim.assay !== b.assay) gaps.push({ key: "assay", detail: `claim read by ${claim.assay}, result by ${b.assay}` });
    if (claim.regimen && b.regimen !== claim.regimen) gaps.push({ key: "regimen", detail: `claim ${claim.regimen}, result ${b.regimen ?? "not recorded"}` });
    if (claim.outcome && b.endpoint !== claim.outcome.endpoint) gaps.push({ key: "endpoint", detail: `claim ${claim.outcome.endpoint}, result ${b.endpoint}` });
    if (claim.outcome?.timeOrigin && r.timeOrigin && r.timeOrigin !== claim.outcome.timeOrigin) {
      gaps.push({ key: "timeOrigin", detail: `claim from ${claim.outcome.timeOrigin}, result from ${r.timeOrigin}` });
    }
    if (claim.outcome?.timeOrigin && !r.timeOrigin) gaps.push({ key: "timeOrigin", detail: "result's time origin not recorded" });
    return gaps;
  }

  /**
   * Whether the claim's supporting lines, taken together, measure every value a narrower gap leaves out: the union of
   * their populations on that dimension holds every value the claim restricts it to.
   */
  narrowerCovered(claim: Claim, gap: DimensionGap): boolean {
    const populations = claim.evidence
      .filter(l => l.direction === "supports" && l.result)
      .map(l => this.bindings.get(l.result!)?.population)
      .filter((p): p is NonNullable<typeof p> => p !== undefined)
      .flatMap(p => situationBranches(p));
    if (gap.dimension === "cancer") {
      return populations.some(p => ["match", "broader"].includes(cancerRelation(claim.situation.cancer, p.cancer, this.cancerParents)));
    }
    const d = gap.dimension as Dimension;
    const claimValues = (claim.situation as Situation)[d] as readonly string[] | undefined;
    if (!claimValues) return true;
    const seen = new Set<string>();
    for (const p of populations) {
      const v = (p as Situation)[d] as readonly string[] | undefined;
      if (!v) return true;
      v.forEach(x => seen.add(x));
    }
    return claimValues.every(v => seen.has(v));
  }

  /**
   * What the graph derives from its data, computed once per claim: doubts, standing and independent cohorts. The data
   * is fixed once the graph is built (an edit is a new graph), but its defeaters may grow and its cancer hierarchy may be
   * set, and each of those clears the store. Doubts are keyed by the claim object, so a caller's edited copy of a claim
   * is computed afresh.
   */
  private derived?: {
    defeaters: number;
    parents: ReadonlyMap<string, string>;
    doubts: WeakMap<Claim, Doubt[]>;
    cohorts: WeakMap<Claim, number>;
    standing: Map<string, ClaimStanding>;
  };

  private derivedStore() {
    const d = this.derived;
    if (d && d.defeaters === this.defeaters.length && d.parents === this.cancerParents) return d;
    return (this.derived = { defeaters: this.defeaters.length, parents: this.cancerParents, doubts: new WeakMap(), cohorts: new WeakMap(), standing: new Map() });
  }

  /** Doubts the program finds for one claim, from its lines' results. A new array on every call; the doubts are shared. */
  doubts(claim: Claim): Doubt[] {
    const store = this.derivedStore();
    let out = store.doubts.get(claim);
    if (!out) store.doubts.set(claim, (out = this.computeDoubts(claim)));
    return [...out];
  }

  private computeDoubts(claim: Claim): Doubt[] {
    const out: Doubt[] = [];
    const add = (key: string, kind: Doubt["kind"], line: EvidenceLine, statement: string, acknowledged: boolean, advisory?: true) =>
      out.push({ key: `${claim.id}/${line.result ?? "quote"}/${key}`, kind, on: { claim: claim.id, result: line.result }, statement, status: acknowledged ? "residual" : "open", ...(advisory ? { advisory } : {}) });
    const supporting = claim.evidence.filter(l => l.result && l.direction === "supports");
    for (const line of claim.evidence) {
      if (!line.result) continue;
      const cited = this.results.get(line.result);
      const r = cited && clinical(cited.result);
      if (!r) continue;
      const note = (k: string) => line.applicability[k] !== undefined;
      for (const g of this.lineGaps(claim, line)) {
        add(`gap-${g.key}`, "undercutting", line, `${g.key} ${g.detail}`, note(g.key), g.advisory);
      }
      // A non-inferiority comparison is judged against its margin, not against 1: an interval that crosses 1 but stays
      // inside the margin shows what the trial set out to show (SCOT, PROSPECT, CHHiP), and one that reaches the margin
      // has not shown it, whether or not it crosses 1 (IDEA high-risk stage II).
      const ni = line.direction === "supports" ? nonInferiority(r) : undefined;
      if (claim.kind === "effect" && line.direction === "supports" && r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
        // Inside a met margin the crossing is reported, advisory, and does not count as imprecision (reasoner.gradeClaim).
        if (ni?.met) add("imprecise", "undermining", line, `interval ${r.confidenceInterval.lower} to ${r.confidenceInterval.upper} includes no effect but stays inside the non-inferiority margin: ${ni.detail}`, note("imprecise"), true);
        else add("imprecise", "undermining", line, `interval ${r.confidenceInterval.lower} to ${r.confidenceInterval.upper} includes no effect`, note("imprecise"));
      }
      if (ni && !ni.met) add("ni-margin", "undermining", line, `non-inferiority not shown: ${ni.detail}`, note("ni-margin"), true);
      const level = line.direction === "supports" ? intervalLevelConcern(r) : undefined;
      if (level) add("level", "undermining", line, level, note("level"), true);
      if (r.subgroup && r.subgroup.prespecified !== true) add("subgroup", "undermining", line, "subgroup not stated as prespecified", note("subgroup"));
      // Splitting a randomized trial by response (pCR, RCB class) compares arms within groups the treatment itself
      // helped form: more people reach a better class on the better arm, so the classes hold different people. A trial
      // that randomized after surgery (A-BRAVE's residual-disease stratum) formed the group first, and is not affected.
      // A subgroup typed with `formedAt` says so itself; an untyped one is read from the phase it was randomized in.
      const boundPopulation = this.bindings.get(line.result)?.population;
      const formedAt = r.subgroup?.formedAt;
      const randomizedBeforeResponse = boundPopulation ? situationBranches(boundPopulation).some(p => p.phase?.includes("neoadjuvant") ?? true) : true;
      const formedAfter = formedAt !== undefined ? formedAt === "after-randomization" : r.subgroup?.basis === "observed-outcome" && randomizedBeforeResponse;
      if (claim.kind === "effect" && r.groupBasis === "assigned-treatment" && formedAfter) {
        add("post-randomization", "undercutting", line, `arms compared within groups formed ${formedAt ? "after randomization" : "by response after randomization"}; not protected by randomization`, note("post-randomization"));
      }
      // A group formed after the clock started: the time before membership was possible is counted as event-free time.
      if (claim.kind === "effect" && formedAt === "after-randomization" && r.timeOrigin && CLOCK_BEFORE_RANDOMIZED_GROUPING.has(r.timeOrigin)) {
        add("immortal-time", "undermining", line, `group formed after randomization but time counted from ${r.timeOrigin}: the time before membership was possible is event-free by construction`, note("immortal-time"), true);
      }
      if (r.analysis === "post-hoc" || r.analysis === "exploratory") add("analysis", "undermining", line, `${r.analysis} analysis`, note("analysis"));
      if (r.analysis === "interim" || r.maturity?.final === false) add("immature", "undermining", line, "interim or immature analysis", note("immature"));
      if (claim.kind === "effect" && (r.groupBasis === "received-treatment" || r.groupBasis === "observed-outcome" || r.groupBasis === "measured-characteristic")) {
        const adjusted = "adjustment" in r && r.adjustment === "adjusted" || r.comparisonContext?.adjustment?.status && r.comparisonContext.adjustment.status !== "unadjusted";
        add("confounded", "undercutting", line, `groups ${r.groupBasis}${adjusted ? ", adjusted" : ", unadjusted"}: association, not effect`, note("confounded"));
      }
      const later = this.supersededBy(line.result);
      if (later) add("superseded", "undermining", line, `a later data cut replaces this result (${later})`, note("superseded"));
      if (line.direction !== "supports") continue;
      // A crossover-adjusted estimate is a model of the trial, not the trial: it may be reported, not let stand in for it.
      const method = analysisMethodOf(r);
      if (method && MODEL_BASED_METHODS.has(method)) {
        add("model-based", "undermining", line, `${method.toUpperCase()} estimate: what would have happened without crossover, under the model's assumptions; not the randomized comparison`, note("model-based"), true);
      }
      // One hazard ratio averages an effect that the publication says changed over time; a landmark or restricted-mean
      // line from the same people and endpoint shows what the average hides.
      // A ratio the publication prints for one time or one period is true of that part of follow-up only, and the same
      // model gives other ratios elsewhere: POSH prints 0.59 at 2 years and 2.12 at 10 for one comparison. It averages
      // nothing, so it is not the doubt below; what it needs is another time from the same people, to show the course.
      const when = effectTimeText(r);
      if (when && !this.otherEffectTimeCited(claim, line.result)) {
        add("time-specific", "undermining", line, `ratio ${when} only: the publication reports this comparison separately by time, and no ratio for another time from the same people is cited`, note("time-specific"), true);
      }
      if (!when && (r as { hazards?: string }).hazards === "non-proportional" && !this.timeResolvedCompanion(claim, line.result)) {
        add("non-proportional", "undermining", line, "hazards not proportional: one hazard ratio averages an effect that changed over time, and no landmark or restricted-mean line from the same people is cited", note("non-proportional"), true);
      }
      if (claim.kind === "effect" && r.endpointType === "surrogate") {
        add("surrogate", "undercutting", line, `${this.bindings.get(line.result)?.endpoint ?? r.endpoint} is a surrogate: it stands for ${claim.outcome && claim.outcome.endpoint !== this.bindings.get(line.result)?.endpoint ? claim.outcome.endpoint : "survival or symptoms"}, which it does not measure`, note("surrogate"), true);
      }
      // Progression read by the investigators who know the arm, with no central reading of the same people cited.
      if (PROGRESSION_ENDPOINTS.has(this.bindings.get(line.result)?.endpoint ?? "") && assessorOf(r) === "investigator" && !this.centralCompanion(claim, line.result)) {
        add("unblinded-assessment", "undermining", line, "progression assessed by the investigators, with no blinded independent central review of the same people cited", note("unblinded-assessment"), true);
      }
      // A subgroup of a randomized trial carries the test that the effect differs across subgroups, or says it has none.
      if (claim.kind === "effect" && (this.analysisLinks.has(line.result) ||
          (RANDOMIZED_INFERENCES.has(line.inference) && r.groupBasis === "assigned-treatment")) && r.kind !== "interaction-test" && r.subgroup) {
        const tests = this.interactionTestsFor(line.result);
        const cited = tests.filter(t => claim.evidence.some(l => l.result === t));
        const judged = cited.length ? cited : tests;
        if (!judged.length) {
          add("interaction-untested", "undermining", line, "no test that the effect differs across these subgroups is recorded for this trial and endpoint", note("interaction-untested"), true);
        } else if (!judged.some(t => interactionSignificant(this.results.get(t)!.result))) {
          add("interaction", "undermining", line, `the test for a difference between subgroups did not find one (${judged.map(t => `${t}, ${fmtP(this.results.get(t)!.result)}`).join("; ")}): the subgroup's effect may be the trial's`, note("interaction"), true);
        }
      }
    }
    // Randomized evidence made only of subgroups: stated by the lines themselves (their inference or the result's
    // subgroup), so residual; reported so GRADE can cap the claim and name each line (reasoner.gradeClaim). A
    // crossover-adjusted model of the whole trial is not the whole-trial randomized comparison, so it lifts no cap.
    const randomized = supporting.filter(l => RANDOMIZED_INFERENCES.has(l.inference) && this.results.has(l.result!) && !isModelBased(this.results.get(l.result!)!.result));
    if (randomized.length && randomized.every(l => this.isSubgroupLine(l))) {
      for (const l of randomized.filter((x, i) => randomized.findIndex(y => y.result === x.result) === i)) {
        add("subgroup-only", "undermining", l, "every randomized line for this claim is a subgroup: no whole-trial randomized line supports it", true, true);
      }
    }
    // Overall survival in a trial whose arms received different subsequent treatment: the comparison is of strategies.
    for (const l of claim.evidence) {
      if (!l.result || !RANDOMIZED_INFERENCES.has(l.inference) || this.bindings.get(l.result)?.endpoint !== "overall-survival") continue;
      const imbalances = this.crossoverFor(l.result);
      if (!imbalances.length) continue;
      const stated = l.applicability["crossover-imbalance"] !== undefined
        || this.defeatersOn(claim.id).some(d => "result" in d.basis && imbalances.some(x => x.result === (d.basis as { result: string }).result));
      add("crossover-imbalance", "undercutting", l, `subsequent therapy differed between arms: ${imbalances.map(x => `${x.result} (${x.percents.join("% vs ")}%, ${x.imbalancePp} points)`).join("; ")}`, stated, true);
    }
    for (let i = 0; i < supporting.length; i++) {
      for (let j = i + 1; j < supporting.length; j++) {
        const [a, b] = [supporting[i], supporting[j]];
        const shared = this.shareCohort(a.result!, b.result!);
        if (shared || this.possibleOverlap(a.result!, b.result!)) {
          // A cited pooled cohort can already connect the two lines. Its
          // declared overlaps get their own doubts, without a speculative third.
          if (!shared && supporting.some(l => this.shareCohort(a.result!, l.result!) && this.shareCohort(b.result!, l.result!))) continue;
          add(`overlap-${b.result}`, "undermining", a, `${shared ? "shares" : "may share"} patients with ${b.result}: not independent confirmation`, a.overlapNote !== undefined || b.overlapNote !== undefined);
        }
      }
    }
    // A claim-level doubt for people no supporting line measured, cell by cell. Advisory, like an uncovered narrower
    // line: reported and counted, not yet owed a note. It is stated (residual) when every dimension the empty cells
    // turn on carries a note on some supporting line.
    const cells = this.coverageGaps(claim);
    if (cells.length) {
      const dims = [...new Set(cells.flatMap(c => Object.keys(c)))];
      const noted = dims.every(d => supporting.some(l => l.applicability[d] !== undefined));
      out.push({
        key: `${claim.id}/claim/coverage`, kind: "undercutting", on: { claim: claim.id },
        statement: `no supporting line measured ${cells.length} cell(s) of the claim's people: ${cells.slice(0, 3).map(describeCell).join("; ")}${cells.length > 3 ? "; ..." : ""}`,
        status: noted ? "residual" : "open", advisory: true,
      });
    }
    return out;
  }

  /**
   * The cells of the claim's situation that no supporting line measured, over the dimensions on which some line measured
   * only part of the claim's values (`jointCoverageGaps`). Empty when the lines together measure everyone the claim
   * speaks for, or when no line restricts any dimension more narrowly than the claim.
   */
  coverageGaps(claim: Claim): CoverageCell[] {
    const populations = claim.evidence
      .filter(l => l.direction === "supports" && l.result)
      .map(l => this.bindings.get(l.result!)?.population)
      .filter((p): p is NonNullable<typeof p> => p !== undefined);
    return jointCoverageGaps(claim.situation, populations, this.cancerParents);
  }

  /**
   * Applicability notes that name neither a gap the line has nor a doubt it raises: a note for imprecision on a line
   * whose interval excludes no effect, or for an analysis concern the result does not carry. The gate on stale notes
   * passes any note keyed by a doubt name; this says which of those the program cannot find a reason for.
   */
  staleNotes(claimId?: string): { claim: string; line: string; key: string }[] {
    const out: { claim: string; line: string; key: string }[] = [];
    for (const c of claimId ? [this.claims.get(claimId)!] : this.claims.values()) {
      const doubts = this.doubts(c);
      for (const l of c.evidence) {
        const live = new Set(this.lineGaps(c, l).map(g => g.key));
        const raised = new Set(doubts.filter(d => d.on.result === l.result && l.result).map(d => d.key.split("/").slice(2).join("/")));
        for (const k of Object.keys(l.applicability)) if (!live.has(k) && !raised.has(k)) out.push({ claim: c.id, line: l.result ?? l.quote?.label ?? "", key: k });
      }
    }
    return out;
  }

  /** The endpoint a result measures: its binding's, or read from its own words when it is not bound. */
  endpointOf(resultId: string): string | undefined {
    const b = this.bindings.get(resultId);
    if (b) return b.endpoint;
    const r = clinical(this.results.get(resultId)?.result);
    return r ? endpointFromText(r.endpoint) : undefined;
  }

  /** Whether two results count people under a common root cohort: the same trial population, not merely the same trial page. */
  shareRoot(a: string, b: string): boolean {
    const ca = clinical(this.results.get(a)?.result)?.cohort, cb = clinical(this.results.get(b)?.result)?.cohort;
    if (!ca || !cb) return false;
    if (this.shareCohort(a, b)) return true;
    const ra = new Set(this.rootCohorts(ca));
    return this.rootCohorts(cb).some(x => ra.has(x));
  }

  private interactionByRoot?: Map<string, string[]>;

  /**
   * The tests that a subgroup line's effect differs across subgroups: interaction-test results under the same root
   * cohort (not the same trial page: ICON7 and GOG-0218 share one), on the same endpoint, whose modifier or strata name
   * what the line's subgroup is defined by, and that no later cut replaces.
   */
  interactionTestsFor(resultId: string): string[] {
    const explicit = this.analysisLinks.get(resultId);
    if (explicit) return [...explicit].sort();
    const r = clinical(this.results.get(resultId)?.result);
    if (!r?.subgroup || !r.cohort) return [];
    if (!this.interactionByRoot) {
      this.interactionByRoot = new Map();
      for (const [tid, c] of this.results) {
        const t = c.result as { kind?: string; cohort?: string };
        if (t.kind !== "interaction-test" || !t.cohort || this.supersededBy(tid)) continue;
        for (const root of this.rootCohorts(t.cohort)) {
          const list = this.interactionByRoot.get(root);
          if (list) list.push(tid);
          else this.interactionByRoot.set(root, [tid]);
        }
      }
    }
    const candidates = new Set<string>();
    for (const root of this.rootCohorts(r.cohort)) {
      for (const tid of this.interactionByRoot.get(root) ?? []) candidates.add(tid);
    }
    if (!candidates.size) return [];
    const words = significantWords(r.subgroup.definition);
    const endpoint = this.endpointOf(resultId);
    const out: string[] = [];
    for (const tid of candidates) {
      if (tid === resultId) continue;
      const t = this.results.get(tid)!.result as { modifier?: string; strata?: string[] };
      if (!this.shareRoot(tid, resultId) || this.endpointOf(tid) !== endpoint) continue;
      const theirs = significantWords([t.modifier ?? "", ...(t.strata ?? [])].join(" "));
      if (![...words].some(w => theirs.has(w))) continue;
      out.push(tid);
    }
    return out.sort();
  }

  /** Whether the claim cites a landmark or restricted-mean line from the same people and endpoint as this hazard ratio. */
  timeResolvedCompanion(claim: Claim, resultId: string): boolean {
    const endpoint = this.endpointOf(resultId);
    return claim.evidence.some(l => {
      if (!l.result || l.result === resultId) return false;
      const k = (this.results.get(l.result)?.result as { kind?: string } | undefined)?.kind;
      return (k === "landmark-rate" || k === "restricted-mean-time") && this.shareCohort(l.result, resultId) && this.endpointOf(l.result) === endpoint;
    });
  }

  /**
   * Whether the claim cites a ratio for another time or period of the same comparison: the same cohort, endpoint and
   * pair of groups. A wider cohort, or another contrast fitted in the same model, does not show how this ratio moves.
   */
  otherEffectTimeCited(claim: Claim, resultId: string): boolean {
    type Contrast = { cohort?: string; group?: string; referenceGroup?: string };
    const endpoint = this.endpointOf(resultId);
    const mine = this.results.get(resultId)?.result as Contrast | undefined;
    const own = effectTimeText(mine);
    return claim.evidence.some(l => {
      if (!l.result || l.result === resultId) return false;
      const r = this.results.get(l.result)?.result as Contrast | undefined;
      const other = effectTimeText(r);
      return other !== "" && other !== own && r?.cohort !== undefined && r.cohort === mine?.cohort
        && r.group === mine.group && r.referenceGroup === mine.referenceGroup && this.endpointOf(l.result) === endpoint;
    });
  }

  /** Whether the claim cites a centrally assessed line from the same people and endpoint as this one. */
  centralCompanion(claim: Claim, resultId: string): boolean {
    const endpoint = this.endpointOf(resultId);
    return claim.evidence.some(l => l.result !== undefined && l.result !== resultId && this.shareCohort(l.result, resultId)
      && this.endpointOf(l.result) === endpoint && assessorOf(this.results.get(l.result)?.result) === "central");
  }

  /** A line whose result is a subgroup of its trial: typed as a randomized subgroup, or a result that names one. */
  isSubgroupLine(l: EvidenceLine): boolean {
    return l.inference === "randomized-subgroup" || Boolean(l.result && clinical(this.results.get(l.result)?.result)?.subgroup);
  }

  private subsequent?: SubsequentImbalance[];

  /**
   * Results reporting the share of each randomized arm given a subsequent treatment (after recurrence or progression,
   * or by crossover), whose arms differ by `CROSSOVER_IMBALANCE_PP` points or more: PALLAS's 65.7% against 33.0% given
   * a CDK4/6 inhibitor after recurrence.
   */
  subsequentTherapyImbalances(): SubsequentImbalance[] {
    if (!this.subsequent) {
      this.subsequent = [];
      for (const [rid, c] of this.results) {
        const r = c.result as { groupBasis?: string; endpoint?: unknown; groups?: { percent?: unknown }[] };
        if (r.groupBasis !== "assigned-treatment" || typeof r.endpoint !== "string" || !SUBSEQUENT_THERAPY.test(r.endpoint)) continue;
        const percents = (r.groups ?? []).map(x => x.percent).filter((x): x is number => typeof x === "number");
        if (percents.length < 2) continue;
        const imbalancePp = Math.round((Math.max(...percents) - Math.min(...percents)) * 10) / 10;
        if (imbalancePp >= CROSSOVER_IMBALANCE_PP) this.subsequent.push({ result: rid, percents, imbalancePp });
      }
    }
    return this.subsequent;
  }

  private subsequentByKey?: Map<string, SubsequentImbalance[]>;

  /** The subsequent-therapy imbalances of a result's own provenance (`sameProvenance`). */
  crossoverFor(resultId: string): SubsequentImbalance[] {
    if (!this.subsequentByKey) {
      this.subsequentByKey = new Map();
      const put = (k: string, item: SubsequentImbalance) => {
        const list = this.subsequentByKey!.get(k);
        if (list) list.push(item);
        else this.subsequentByKey!.set(k, [item]);
      };
      for (const item of this.subsequentTherapyImbalances()) {
        const c = this.results.get(item.result);
        const coh = clinical(c?.result)?.cohort;
        if (coh) {
          for (const root of this.rootCohorts(coh)) put(`r:${root}`, item);
        } else if (c?.pmid) {
          put(`p:${c.pmid}`, item);
        }
      }
    }
    const c = this.results.get(resultId);
    if (!c) return [];
    const coh = clinical(c.result)?.cohort;
    const seen = new Set<SubsequentImbalance>();
    if (coh) {
      for (const root of this.rootCohorts(coh)) {
        for (const item of this.subsequentByKey.get(`r:${root}`) ?? []) seen.add(item);
      }
    } else if (c.pmid) {
      for (const item of this.subsequentByKey.get(`p:${c.pmid}`) ?? []) seen.add(item);
    }
    return [...seen].filter(x => this.sameProvenance(resultId, x.result));
  }

  /**
   * Whether a later cut replaces this result's estimate: it is superseded, and the later cut reads the same landmark
   * (a 5-year rate does not replace a 3-year rate; both are estimates of their own).
   */
  supersededForEstimand(resultId: string): boolean {
    const later = this.supersededBy(resultId);
    if (!later) return false;
    const a = landmarkOf(this.results.get(resultId)?.result), b = landmarkOf(this.results.get(later)?.result);
    return a === undefined || b === undefined || a === b;
  }

  private laterCut?: Map<string, string>;

  /** The id of the result that names this one in `supersedes`: the next data cut of the same estimate. */
  supersededBy(resultId: string): string | undefined {
    if (!this.laterCut) {
      this.laterCut = new Map();
      for (const [rid, c] of this.results) {
        const earlier = clinical(c.result)?.supersedes;
        if (earlier) this.laterCut.set(earlier, rid);
      }
    }
    return this.laterCut.get(resultId);
  }

  private defeaterIndex?: { size: number; byClaim: Map<string, number[]>; byResult: Map<string, number[]> };
  private defeatersOnClaim = new WeakMap<Claim, Defeater[]>();

  /**
   * The defeaters aimed at a claim, or at a result the claim cites (a defeater whose target is a result alone). Indexed
   * once by target, so that grading every claim of a graph reads each defeater once per claim it touches and not once
   * per claim in the graph: 50 slices grade in 50 times the time of one, not 2,500. The list is shared; copy it to sort.
   */
  defeatersOn(target: string | Claim): Defeater[] {
    // An edited claim may cite different results under the same id. Share the target index,
    // but cache its matches by the exact claim whose evidence was examined.
    const claim = typeof target === "string" ? this.claims.get(target) : target;
    const claimId = typeof target === "string" ? target : target.id;
    if (!this.defeaterIndex || this.defeaterIndex.size !== this.defeaters.length) {
      const byClaim = new Map<string, number[]>(), byResult = new Map<string, number[]>();
      const add = (m: Map<string, number[]>, k: string, i: number) => { const xs = m.get(k); if (xs) xs.push(i); else m.set(k, [i]); };
      this.defeaters.forEach((d, i) => {
        if ("claim" in d.target) add(byClaim, d.target.claim, i);
        else if ("result" in d.target) add(byResult, (d.target as { result: string }).result, i);
      });
      this.defeaterIndex = { size: this.defeaters.length, byClaim, byResult };
      this.defeatersOnClaim = new WeakMap();
    }
    const cached = claim && this.defeatersOnClaim.get(claim);
    if (cached) return cached;
    const { byClaim, byResult } = this.defeaterIndex;
    const hit = new Set<number>(byClaim.get(claimId) ?? []);
    for (const l of claim?.evidence ?? []) if (l.result) for (const i of byResult.get(l.result) ?? []) hit.add(i);
    const out = [...hit].sort((a, b) => a - b).map(i => this.defeaters[i]);
    if (claim) this.defeatersOnClaim.set(claim, out);
    return out;
  }

  private trialNameList?: string[];

  /** The corpus trial ids the cohort registry names (`checkmate-816`): read as names, not figures, in a statement. */
  trialNames(): readonly string[] {
    return (this.trialNameList ??= [...new Set([...this.cohorts.values()].map(c => c.trial).filter((t): t is string => Boolean(t)))].sort());
  }

  /** Every claim a claim rests on, transitively, nearest first. */
  premisesOf(claimId: string): string[] {
    const out: string[] = [];
    const visit = (c: string) => {
      for (const p of this.claims.get(c)?.premises ?? []) if (!out.includes(p)) { out.push(p); visit(p); }
    };
    visit(claimId);
    return out;
  }

  /** Count connected components of supporting lines that share or may share participants. */
  independentCohorts(claim: Claim): number {
    const store = this.derivedStore();
    let n = store.cohorts.get(claim);
    if (n === undefined) store.cohorts.set(claim, (n = this.countIndependentCohorts(claim)));
    return n;
  }

  private countIndependentCohorts(claim: Claim): number {
    const supporting = claim.evidence.filter(l => l.direction === "supports" && l.result);
    const seen = new Set<number>();
    let independentCohorts = 0;
    for (let i = 0; i < supporting.length; i++) {
      if (seen.has(i)) continue;
      independentCohorts++;
      const stack = [i];
      seen.add(i);
      while (stack.length) {
        const cur = stack.pop()!;
        for (let j = 0; j < supporting.length; j++) {
          if (seen.has(j)) continue;
          const a = supporting[cur].result!, b = supporting[j].result!;
          if (a === b || this.shareCohort(a, b) || this.possibleOverlap(a, b)) { seen.add(j); stack.push(j); }
        }
      }
    }
    return independentCohorts;
  }

  /**
   * A claim's standing: its lines by inference, how many independent cohorts support it, and its doubts by status,
   * its own and those it inherits from premises.
   */
  standing(claimId: string): ClaimStanding {
    const store = this.derivedStore();
    let out = store.standing.get(claimId);
    if (!out) store.standing.set(claimId, (out = computeStanding(this, claimId)));
    return out;
  }

  /**
   * How well a model input is carried. traceable: its claim exists, every value is one the claim may state (or is
   * derived as stated), and nothing on the claim or its premises is open. contested: the same, but a doubt or a
   * defeater is open. unsourced-value: a value the claim does not carry and no derivation explains. judgment and
   * unsourced: as declared. missing-claim: the claim named does not exist.
   */
  inputStanding(input: ModelInput) {
    if (input.basis !== "claim") return { verdict: input.basis, unsourcedValues: [] as number[], open: [] as string[], warnings: [] as string[] };
    const claim = this.claims.get(input.claim!);
    if (!claim) return { verdict: "missing-claim" as const, unsourcedValues: [] as number[], open: [] as string[], warnings: [] as string[] };
    const ok = allowedNumbers(this, claim);
    statementNumbers(claim.statement).forEach(n => ok.add(String(n)));
    const unsourcedValues = input.values.filter(n => ![String(n), n.toFixed(1), n.toFixed(2)].some(f => ok.has(f)));
    const chain = [claim.id, ...this.premisesOf(claim.id)];
    const open = chain.flatMap(c => [
      ...this.doubts(this.claims.get(c)!).filter(d => d.status === "open" && !REPORTED_ONLY_DOUBTS.has(doubtName(d))).map(d => `${c}: ${d.statement}`),
      ...this.defeatersOn(c).filter(d => d.status === "open").map(d => `${c}: defeater ${d.id}`),
    ]);
    // A defeater on an uncited result reaches the input only when that result shares clinical provenance (cohort,
    // trial or PMID) with a result cited by the claim or its premises AND states one of the input's values.
    // Scoping by provenance prevents bare numeric collisions across unrelated cancers or trials (e.g. a 3-year
    // breast landmark contesting a 3-year colon follow-up guideline, or 83.6% on monarchE contesting NATALEE).
    const citedIds = chain.flatMap(c => this.claims.get(c)!.evidence.filter(l => l.result).map(l => l.result!));
    const same = (a: number, b: number) => Math.abs(a - b) < 1e-9;
    for (const d of this.defeaters) {
      if (d.status !== "open" || !("result" in d.target) || open.some(o => o.endsWith(`defeater ${d.id}`))) continue;
      const targetResult = d.target.result;
      if (!citedIds.some(cid => this.sameProvenance(targetResult, cid))) continue;
      const r = this.results.get(targetResult)?.result;
      if (r && resultEstimateNumbers(r).some(n => input.values.some(v => same(n, v)))) open.push(`${targetResult}: defeater ${d.id}`);
    }
    // A value only an earlier data cut carries, when a later cut of the same estimate replaced it: the input still
    // traces, to a figure the trial has since updated. Said, not counted against the verdict.
    const warnings: string[] = [];
    for (const v of input.values) {
      const carriers = [...new Set(citedIds)].filter(rid => { const r = this.results.get(rid)?.result; return r !== undefined && resultEstimateNumbers(r).some(n => same(n, v)); });
      if (carriers.length && carriers.every(rid => this.supersededForEstimand(rid))) {
        warnings.push(`${v} is carried only by ${carriers.map(rid => `${rid} (superseded by ${this.supersededBy(rid)})`).join(", ")}`);
      }
    }
    const verdict = unsourcedValues.length && !input.derivation ? "unsourced-value" as const
      : open.length ? "contested" as const : "traceable" as const;
    return { verdict, unsourcedValues, open, warnings };
  }

  /** GRADE-style certainty tier for a claim, with its ledger of downgrades (src/lib/reasoning/reasoner.ts). */
  gradeClaim(claimId: string): reasoner.ClaimGrade {
    return reasoner.gradeClaim(this, claimId);
  }

  /** A decision model's options side by side for one patient: eligibility, certainty, doubts, dominance. */
  compareOptions(model: DecisionModel, patient: Situation) {
    return reasoner.compareOptions(this, model, patient);
  }

  /**
   * A chosen sequence of options checked against eligibility, prerequisites, mutual exclusions and the graph's evidence
   * on combining them. `patient` is one situation, or one per step when the plan moves the person through phases.
   */
  validatePlan(model: DecisionModel, patient: Situation | readonly Situation[], selectedOptionIds: string[], priorDrugs: string[] = [], context: EvaluationContext = {}) {
    return reasoner.validatePlan(this, model, patient, selectedOptionIds, priorDrugs, context);
  }

  /** Claims whose estimates cannot be combined because one model already adjusts for the other's factor. */
  covariateOverlaps(claimIds: string[]) {
    return reasoner.covariateOverlaps(this, claimIds);
  }

  /** Open defeaters and ongoing trials, ranked by the options, claims and inputs an answer would move. */
  whatIfResolved(model: DecisionModel, patient: Situation) {
    return reasoner.whatIfResolved(this, model, patient);
  }

  /** Trials whose arms received different subsequent therapy, and the overall-survival claims that carry it. */
  auditCrossover() {
    return reasoner.auditCrossover(this);
  }

  /** Corpus trial records that print a superseded cut's figures, or do not list the paper of the latest cut. */
  auditTrialFreshness(corpus: reasoner.FreshnessCorpus) {
    return reasoner.auditTrialFreshness(this, corpus);
  }

  /** Every `supersedes` edge checked: cycles, branches, edges across cohorts, and earlier cuts cited without a note. */
  auditSupersession() {
    return reasoner.auditSupersession(this);
  }

  /** Claims citing several trials where one trial's line is an earlier cut and its latest cut is not cited. */
  auditCrossTrialFreshness() {
    return reasoner.auditCrossTrialFreshness(this);
  }

  /**
   * Uncited strata of a positive effect claim's trials whose interval includes no effect; with `interactions`, also
   * the uncited interaction tests of its subgroup lines (`interactionClosure`).
   */
  citeClosure(): reasoner.ClosureGap[];
  citeClosure(options: { interactions: true }): (reasoner.ClosureGap | reasoner.InteractionClosureGap)[];
  citeClosure(options?: { interactions?: boolean }) {
    return options?.interactions ? reasoner.citeClosure(this, { interactions: true }) : reasoner.citeClosure(this);
  }

  private sameMaintenanceSetting(setting: Situation, claim: Claim, os: Claim): boolean {
    // First-line maintenance encodes response to initial platinum on the parent
    // cancer. The platinum-sensitive child denotes relapse, not a subgroup of
    // that initial response. Neither slice sets phase.
    const firstLine = (s: Situation) => s.cancer === "ovarian" && !!s.platinumResponse && !!s.clinicalStage;
    const relapse = (s: Situation) => s.cancer === "platinum-sensitive-ovarian-cancer" || s.cancer === "platinum-resistant-ovarian-cancer";
    if ((firstLine(setting) && relapse(os.situation)) || (firstLine(os.situation) && relapse(setting))) return false;
    // Retreatment requires prior exposure. An unspecified PARP history
    // (as in SOLO2) cannot establish that setting across different cohorts.
    if (setting.priorParpInhibitor?.length === 1 && setting.priorParpInhibitor[0] === "exposed" && !os.situation.priorParpInhibitor) {
      return claim.evidence.some(({ result }) => result && os.evidence.some(b => b.result && this.shareCohort(result, b.result)));
    }
    return true;
  }

  /** Options argued for on a surrogate endpoint that do not cite the graph's survival claim on the same comparison. */
  surrogateClosure(models: readonly DecisionModel[]) {
    // The reasoner matches the arms and compares claim populations. Require a single
    // population shared by both claims and one whole eligibility branch as well.
    return reasoner.surrogateClosure(this, models).flatMap(gap => {
      const option = models.find(m => m.id === gap.model)!.options.find(o => o.id === gap.option)!;
      const claim = this.claims.get(gap.claim)!;
      const settings = situationBranches(option.appliesTo).flatMap(branch => {
        const shared = reasoner.meetSituations(branch, claim.situation, this.cancerParents);
        return shared ? [shared] : [];
      });
      const survivalClaims = gap.survivalClaims.filter(id => {
        const os = this.claims.get(id)!;
        return settings.some(setting => {
          if (!reasoner.meetSituations(setting, os.situation, this.cancerParents)) return false;
          return this.sameMaintenanceSetting(setting, claim, os);
        });
      });
      return survivalClaims.length ? [{ ...gap, survivalClaims }] : [];
    });
  }

  /** Everything that rests on a result: claims that cite it, claims that rest on those, defeaters, page cards, inputs and corpus trials. */
  impactOfResult(resultId: string) {
    const direct = [...this.claims.values()].filter(c => c.evidence.some(l => l.result === resultId)).map(c => c.id);
    const viaDefeaters = this.defeaters.filter(d => "result" in d.basis && d.basis.result === resultId || "result" in d.target && d.target.result === resultId).map(d => d.id);
    const claims = new Set(direct);
    let grew = true;
    while (grew) {
      grew = false;
      for (const c of this.claims.values()) if (!claims.has(c.id) && c.premises.some(p => claims.has(p))) { claims.add(c.id); grew = true; }
    }
    const cards = this.consumers.filter(u => u.claims.some(c => claims.has(c))).map(u => `${u.tool}#${u.card}`);
    const inputs = this.inputs.filter(i => i.claim && claims.has(i.claim)).map(i => i.id);
    const coh = clinical(this.results.get(resultId)?.result as PaperResult)?.cohort;
    const trials = coh ? [...new Set(this.cohortChain(coh).map(id => this.cohorts.get(id)?.trial).filter((t): t is string => Boolean(t)))] : [];
    return { direct, transitive: [...claims].filter(c => !direct.includes(c)), defeaters: viaDefeaters, cards, inputs, trials };
  }
}

/**
 * The figures a result estimates, and only those: a ratio and its interval, each group's rate, proportion, count,
 * median or mean and their intervals, the group sizes, and a stated difference. Not the coordinates of the estimate:
 * the landmark it is read at, the follow-up, the restriction horizon, the confidence level or a p-value. SCOT's
 * 3-year disease-free survival is a figure about 76.7% and 77.1%; its "3" says when, not how much, and must not make
 * a defeater on it reach a card that says "3 to 6 months".
 */
export function resultEstimateNumbers(r: PaperResult): number[] {
  const out: number[] = [];
  const num = (v: unknown) => { if (typeof v === "number" && Number.isFinite(v)) out.push(v); };
  const bounds = (ci: unknown) => {
    if (ci && typeof ci === "object") { num((ci as { lower?: unknown }).lower); num((ci as { upper?: unknown }).upper); }
  };
  const x = r as Record<string, unknown>;
  num(x.estimate);
  bounds(x.confidenceInterval);
  bounds(x.credibleInterval);
  if (x.confidenceBound && typeof x.confidenceBound === "object") num((x.confidenceBound as { value?: unknown }).value);
  num(x.value);
  num(x.nAnalysed);
  num(x.nEvents);
  num(x.expectedEvents);
  const groups = Array.isArray(x.groups) ? x.groups : Array.isArray(x.groupSizes) ? x.groupSizes : [];
  for (const g of groups as Record<string, unknown>[]) {
    if (!g || typeof g !== "object") continue;
    for (const k of ["percent", "proportion", "numerator", "denominator", "estimatedPercent", "median", "mean", "n"]) num(g[k]);
    bounds(g.confidenceInterval);
    bounds(g.credibleInterval);
    bounds(g.percentRange);
    const summary = g.summary as Record<string, unknown> | undefined;
    if (summary) { num(summary.value); const sp = summary.spread as Record<string, unknown> | undefined; if (sp) { num(sp.value); bounds(sp); } }
  }
  const diff = x.difference as Record<string, unknown> | undefined;
  if (diff && typeof diff === "object") {
    num(diff.value);
    num(diff.percentagePoints);
    bounds(diff.confidenceInterval);
    if (diff.confidenceBound && typeof diff.confidenceBound === "object") num((diff.confidenceBound as { value?: unknown }).value);
  }
  return out;
}

type Interval = { min?: number; max?: number; minInclusive?: boolean; maxInclusive?: boolean };
const fmtInterval = (x: Interval, unit?: string) =>
  `${x.minInclusive === false ? "(" : "["}${x.min ?? "-inf"}, ${x.max ?? "inf"}${x.max === undefined ? ")" : x.maxInclusive === false ? ")" : "]"}${unit ? ` ${unit}` : ""}`;

/**
 * Where a binding's `sourceInterval` departs from the interval of the bands its population is bound to on that
 * dimension: a different cut (below 7 mm against 5 mm or less, whose upper cut is 6 mm open), the cut on the other
 * side (6 mm or less), another unit, or bands that are not contiguous. Undefined when the binding states no interval or
 * the interval is exactly the bands'.
 */
export function cutMisalignment(b: ResultBinding): { dimension: Dimension; bands: string[]; detail: string } | undefined {
  const si = b.sourceInterval;
  if (!si) return undefined;
  const entry = (Object.entries(NUMERIC_DIMENSIONS) as [string, NumericDimension][]).find(([, x]) => x.dimension === si.dimension);
  if (!entry) return { dimension: si.dimension, bands: [], detail: `cut: ${si.dimension} has no numeric definition to align the source interval ${fmtInterval(si, si.unit)} with` };
  const [name, def] = entry;
  const branches = situationBranches(b.population);
  const values = branches.some(x => !x[si.dimension]) ? [...def.bands] : [...new Set(branches.flatMap(x => x[si.dimension] as readonly string[]))];
  const all = numericBands(name);
  const bands = all.filter(x => values.includes(x.value));
  const contiguous = bands.length > 0 && bands.every((x, i) => i === 0 || all.indexOf(x) === all.indexOf(bands[i - 1]) + 1);
  const first = bands[0], last = bands[bands.length - 1];
  const expected: Interval = contiguous ? { min: first.min, minInclusive: first.minInclusive, max: last.max, maxInclusive: last.maxInclusive } : {};
  const source: Interval = { min: si.min ?? def.min, minInclusive: si.min === undefined ? true : si.minInclusive ?? true, max: si.max, maxInclusive: si.max === undefined ? false : si.maxInclusive ?? true };
  const aligned = contiguous && (!si.unit || si.unit === def.unit)
    && source.min === expected.min && source.minInclusive === expected.minInclusive
    && source.max === expected.max && (source.max === undefined || source.maxInclusive === expected.maxInclusive);
  if (aligned) return undefined;
  const why = !contiguous ? "bands that are not contiguous" : si.unit && si.unit !== def.unit ? `unit ${si.unit}, not ${def.unit}` : `the bound bands' interval ${fmtInterval(expected, def.unit)}`;
  return { dimension: si.dimension, bands: bands.map(x => x.value), detail: `cut: source interval ${fmtInterval(source, si.unit ?? def.unit)} on ${si.dimension} is not ${why} (${values.join("|")})` };
}

const fmt = (v: readonly string[] | "any") => (v === "any" ? "any" : v.join("|") || "none");
const keysOf = (xs: readonly InterventionItem[]) => xs.map(interventionKey);
const describeCell = (c: CoverageCell) => Object.entries(c).map(([d, v]) => `${d}=${v}`).join(", ");

/** The claim's values a narrower result leaves unmeasured. */
const missingValues = (g: DimensionGap): readonly string[] =>
  g.claim === "any" ? [] : g.result === "any" ? [] : g.claim.filter(v => !(g.result as readonly string[]).includes(v));

/**
 * Numbers written in a statement, ignoring those inside names such as KEYNOTE-522, ASCENT-05 or CDK4/6 and the labels
 * of a scale or group ("grade 3 or higher", "phase 1", "exon 19", "ECOG 0-1", "IHC 2+", "cohort 2"), which classify and
 * are not figures. Typography is read as written: `0·75` is 0.75, `−4.1` is -4.1 and `1 234` is 1234
 * (src/lib/reasoning/number-parser.ts). `knownTrialNames` are corpus trial ids or names to read as names too.
 */
export function statementNumbers(text: string, knownTrialNames?: readonly string[]): number[] {
  return extractStatementNumbers(text, knownTrialNames);
}

/**
 * The numbers a claim may state: those in the results it cites, in the sentences those results quote (source and
 * context, with numbers written in words read as digits) and the unit a per-unit estimate is per, in its premises'
 * statements, in its quotes, and in its recorded searches (`found` and `reading`).
 */
export function allowedNumbers(g: ArgumentGraph, claim: Claim): Set<string> {
  const out = new Set<string>();
  // A statement may print a figure with either sign: "-4.1 points" and "4.1 points lower" are one estimate.
  const put = (n: number) => { for (const x of n === 0 ? [n] : [n, -n]) for (const f of [String(x), x.toFixed(1), x.toFixed(2)]) out.add(f); };
  const names = g.trialNames();
  const statementNumbers = (text: string) => extractStatementNumbers(text, names);
  for (const l of claim.evidence) {
    if (l.result) {
      const r = g.results.get(l.result)?.result;
      if (r) resultNumbers(r).forEach(put);
      if (r) for (const text of [r.source.text, "context" in r ? r.context?.text : undefined, "perUnit" in r ? r.perUnit : undefined]) {
        if (typeof text === "string") statementNumbers(numericText(text)).forEach(put);
      }
      if (r) JSON.stringify(r, (k, v) => { if (k === "levelPercent" && typeof v === "number") put(v); return v; });
      const lm = r && "landmark" in r && r.landmark !== "time-not-stated" ? r.landmark : undefined;
      if (lm) put(lm.value);
    }
    if (l.quote) statementNumbers(l.quote.text).forEach(put);
  }
  for (const p of claim.premises) { const pc = g.claims.get(p); if (pc) statementNumbers(pc.statement).forEach(put); }
  for (const s of claim.searches) { put(s.found); statementNumbers(numericText(s.reading)).forEach(put); }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
// Methodological and statistical bias (Eval v4, axis A)
// ---------------------------------------------------------------------------------------------------------------------

/** The name of a doubt: its key after the claim and the line (`imprecise`, `overlap-<result>`, `coverage`). */
export const doubtName = (d: Doubt) => d.key.split("/").slice(2).join("/");

/**
 * Advisory doubts about how a result was analysed or read. Reported on the claim and counted by the audits; they do not
 * contest a model input (`inputStanding`), which traces a number to a claim and is answered by the claim's grade.
 */
export const REPORTED_ONLY_DOUBTS: ReadonlySet<string> = new Set([
  "ni-margin", "level", "interaction", "interaction-untested", "immortal-time", "non-proportional", "time-specific", "model-based", "surrogate", "unblinded-assessment",
]);

/** Ways of estimating a comparison that model what crossover would have done, rather than compare people as randomized. */
export const MODEL_BASED_METHODS: ReadonlySet<string> = new Set(["ipcw", "rpsft", "two-stage"]);
export const analysisMethodOf = (r: PaperResult | undefined): string | undefined => (r as { analysisMethod?: string } | undefined)?.analysisMethod;
export const isModelBased = (r: PaperResult | undefined) => MODEL_BASED_METHODS.has(analysisMethodOf(r) ?? "");

/** Endpoints whose event is progression as someone read it on a scan or an examination. */
const PROGRESSION_ENDPOINTS: ReadonlySet<string> = new Set(["progression-free-survival", "radiographic-progression-free-survival", "clinical-progression"]);

/** Time origins that come before a group formed after randomization could be known. */
const CLOCK_BEFORE_RANDOMIZED_GROUPING: ReadonlySet<string> = new Set(["randomization", "registration", "diagnosis", "start-of-neoadjuvant-therapy", "start-of-treatment"]);

/**
 * Families of endpoints: a line answers a doubt on another line only when it measures the same kind of outcome. Death,
 * a disease event (recurrence, progression, metastasis), a response, a harm, a function or symptom, and care given.
 */
export const ENDPOINT_FAMILY: Record<Endpoint, string> = {
  "overall-survival": "death", "breast-cancer-mortality": "death", "prostate-cancer-mortality": "death", "disease-specific-survival": "death",
  "event-free-survival": "event", "invasive-disease-free-survival": "event", "disease-free-survival": "event", "distant-disease-free-survival": "event",
  "recurrence-free-survival": "event", "progression-free-survival": "event", "radiographic-progression-free-survival": "event", "local-recurrence": "event",
  "cns-recurrence": "event", "time-to-recurrence": "event", "distant-metastasis": "event", "clinical-progression": "event",
  "axillary-recurrence": "event", "locoregional-recurrence": "event", "invasive-breast-cancer-recurrence-free-interval": "event",
  "nipple-areola-recurrence": "event", "contralateral-breast-cancer": "event",
  "ipsilateral-breast-tumour-recurrence": "event", "locoregional-recurrence-free": "event", "breast-cancer-free-interval": "event",
  "biochemical-or-clinical-failure": "event", "disease-related-treatment-failure": "event", "tme-free-survival": "event", "local-regrowth": "event",
  "local-treatment-failure": "event", "local-treatment-success": "event", "second-primary": "event", "port-site-metastasis": "event",
  "pathologic-complete-response": "response", "major-pathologic-response": "response", "complete-response": "response", "objective-response": "response",
  "complete-response-or-better": "response", "stringent-complete-response": "response", "mrd-negativity": "response", "mrd-negative-complete-response": "response",
  "hcg-normalisation": "response", "early-death": "death",
  "clinical-complete-response": "response", "psa-response": "response", "ctdna-detection": "response",
  "adverse-event": "harm", "treatment-discontinuation": "harm", "reconstruction-complication": "harm",
  "late-normal-tissue-effect": "harm", "cardiac-event": "harm", "premature-ovarian-insufficiency": "harm",
  "urinary-incontinence": "function", "erectile-function": "function", "faecal-leakage": "function", "cosmetic-outcome": "function", "persistent-symptoms": "function", "quality-of-life": "function",
  "menstrual-resumption": "function", "pregnancy-rate": "function", "live-birth": "function",
  "treatment-received": "care", "time-to-treatment": "care", "breast-biopsy": "care",
  "gallbladder-cancer-detection": "detection", "polyp-malignancy": "detection", "polyp-growth": "detection", "polyp-size": "detection", "false-negative-rate": "detection",
  "breast-cancer-detection": "detection", "breast-imaging-sensitivity": "detection",
};
export const endpointFamily = (e: string | undefined): string | undefined => (e ? ENDPOINT_FAMILY[e as Endpoint] : undefined);

/** An unbound result's endpoint read from its own words, for the common time-to-event endpoints only. */
function endpointFromText(text: string): string | undefined {
  const t = text.toLowerCase();
  if (/radiographic progression-free|\brpfs\b/.test(t)) return "radiographic-progression-free-survival";
  if (/progression-free|\bpfs\b/.test(t)) return "progression-free-survival";
  if (/invasive disease-free|\bidfs\b/.test(t)) return "invasive-disease-free-survival";
  if (/distant (?:disease|relapse|recurrence)-free|\bd(?:d|r)fs\b/.test(t)) return "distant-disease-free-survival";
  if (/disease-free|\bdfs\b/.test(t)) return "disease-free-survival";
  if (/event-free|\befs\b/.test(t)) return "event-free-survival";
  if (/recurrence-free|\brfs\b/.test(t)) return "recurrence-free-survival";
  if (/overall survival|\bos\b/.test(t)) return "overall-survival";
  return undefined;
}

const STOP_WORDS = new Set(["with", "without", "and", "the", "for", "from", "patients", "group", "groups", "status", "subgroup", "versus", "than", "more", "less", "high", "low", "positive", "negative", "score", "level", "levels", "who", "had", "not", "any"]);
function significantWords(text: string): Set<string> {
  return new Set(text.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !STOP_WORDS.has(w)).map(w => w.replace(/(?:ation|ated|ed|s)$/, "")));
}

const testOf = (r: PaperResult | undefined) => (r as { hypothesisTest?: { pValue?: number; relation?: string; prespecifiedAlpha?: number; testType?: string; margin?: number; marginScale?: string } } | undefined)?.hypothesisTest;
const fmtP = (r: PaperResult) => { const t = testOf(r); return t?.pValue === undefined ? "no P" : `P${t.relation === "less-than" ? "<" : t.relation === "greater-than" ? ">" : "="}${t.pValue}`; };

/** Whether an interaction test found that the effect differs: P below its stated alpha, or 0.05. */
export function interactionSignificant(r: PaperResult): boolean {
  const t = testOf(r);
  if (t?.pValue === undefined) return false;
  const alpha = t.prespecifiedAlpha ?? 0.05;
  return t.relation === "greater-than" ? false : t.relation === "less-than" ? t.pValue <= alpha : t.pValue < alpha;
}

const RATIO_SCALES = new Set(["hazard-ratio", "odds-ratio", "ratio"]);

/**
 * A non-inferiority result judged against its own margin: on a ratio scale, the bound of the interval on the side of
 * harm must stay inside the margin (the upper bound below a margin above 1, the lower bound above a margin below 1); on
 * a difference scale, likewise around 0. Undefined when the result states no non-inferiority margin or no interval to
 * judge it by.
 */
export function nonInferiority(r: PaperResult | undefined): { met: boolean; detail: string } | undefined {
  const t = testOf(r);
  if (!r || t?.testType !== "non-inferiority" || t.margin === undefined || t.margin === 0) return undefined;
  const x = r as { kind: string; confidenceInterval?: { lower: number; upper: number; levelPercent?: number }; confidenceBound?: { direction: string; value: number; levelPercent?: number }; difference?: { confidenceInterval?: { lower: number; upper: number; levelPercent?: number }; confidenceBound?: { direction: string; value: number } } };
  const ratio = t.marginScale ? RATIO_SCALES.has(t.marginScale) : x.kind === "relative-effect";
  const ci = ratio ? x.confidenceInterval : x.difference?.confidenceInterval ?? (x.kind === "relative-effect" ? undefined : x.confidenceInterval);
  const bound = ratio ? x.confidenceBound : x.difference?.confidenceBound;
  const neutral = ratio ? 1 : 0;
  const harmAbove = t.margin > neutral;
  const edge = ci ? (harmAbove ? ci.upper : ci.lower) : bound && (bound.direction === "upper") === harmAbove ? bound.value : undefined;
  if (edge === undefined) return undefined;
  const met = harmAbove ? edge < t.margin : edge > t.margin;
  return { met, detail: `the ${harmAbove ? "upper" : "lower"} bound ${edge} ${met ? "stays inside" : "reaches"} the margin ${t.margin}${t.marginScale ? ` (${t.marginScale})` : ""}` };
}

/** The standard normal quantile, Abramowitz and Stegun 26.2.23 (error below 0.00045): enough to restate an interval. */
function normalQuantile(p: number): number {
  const q = p > 0.5 ? 1 - p : p;
  const t = Math.sqrt(-2 * Math.log(q));
  const z = t - (2.515517 + 0.802853 * t + 0.010328 * t * t) / (1 + 1.432788 * t + 0.189269 * t * t + 0.001308 * t * t * t);
  return p > 0.5 ? z : -z;
}

/**
 * A ratio's interval printed at a level below 95% that no stated alpha explains: an 80% interval looks more precise
 * than the 95% one a reader assumes. Not raised when the test's prespecified one-sided alpha is the level's (alpha 0.10
 * for an 80% interval). The statement gives the interval restated at 95% on the log scale, as a guide.
 */
export function intervalLevelConcern(r: PaperResult | undefined): string | undefined {
  const x = r as { kind?: string; estimate?: number; confidenceInterval?: { lower: number; upper: number; levelPercent?: number } } | undefined;
  const ci = x?.confidenceInterval;
  if (x?.kind !== "relative-effect" || !ci || ci.levelPercent === undefined || ci.levelPercent >= 94.95) return undefined;
  const alpha = testOf(r)?.prespecifiedAlpha;
  if (alpha !== undefined && ci.levelPercent + 0.5 >= 100 * (1 - 2 * alpha)) return undefined;
  let restated = "";
  if (ci.lower > 0 && ci.upper > 0 && x.estimate && x.estimate > 0) {
    const se = (Math.log(ci.upper) - Math.log(ci.lower)) / (2 * normalQuantile(0.5 + ci.levelPercent / 200));
    const lo = Math.exp(Math.log(x.estimate) - 1.959964 * se), hi = Math.exp(Math.log(x.estimate) + 1.959964 * se);
    restated = `; at 95% about ${lo.toFixed(2)} to ${hi.toFixed(2)}${lo < 1 && hi > 1 ? ", which includes no effect" : ""}`;
  }
  return `${ci.levelPercent}% interval with no stated alpha for that level${restated}`;
}

const CENTRAL_READ = /\b(?:blinded independent|independent (?:central |radiolog\w* )?review|BICR|IRC|central(?:ly)? (?:review|assess)\w*)/i;
const INVESTIGATOR_READ = /\binvestigator(?:s|-assessed| assessment| review|-reviewed)?\b/i;

/**
 * Who read progression: `central` (a blinded independent or central review) or `investigator` (the trial's own
 * investigators, who know the arm). From the result's typed reader, else its endpoint and definition, else its quoted
 * text when that names one reader and not the other.
 */
export function assessorOf(r: PaperResult | undefined): "central" | "investigator" | undefined {
  const x = r as { reader?: string; endpoint?: string; endpointDefinition?: string; source?: { text?: string } } | undefined;
  if (!x) return undefined;
  if (x.reader === "central") return "central";
  if (x.reader === "local") return "investigator";
  for (const text of [[x.endpointDefinition, x.endpoint].filter(Boolean).join(" "), x.source?.text ?? ""]) {
    const c = CENTRAL_READ.test(text), i = INVESTIGATOR_READ.test(text);
    if (c !== i) return c ? "central" : "investigator";
  }
  return undefined;
}
