import { AgeConditionalSchema } from "./age-conditional";
import { z } from "zod";
import { TIME_ORIGINS, type PaperResult } from "../paper-result";
import { CriterionSchema, RuleSchema, TrustSchema } from "./criterion";
import type { AuthorityKind, GateStrength } from "./protocol-spec";
import { INFERENCES } from "./inferences";
import { InterventionSchema } from "./intervention";
import { DIMENSIONS, DIMENSION_NAMES, type Dimension } from "./situation/dimensions";
import { SituationSchema, SituationOrUnionSchema } from "./situation/schema";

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
  "disease-control",
  "stable-disease",
  "duration-of-response",
  "tumour-shrinkage",
  "prescreening-biomarker-positivity",
  "screening-entry",
  "cell-product-manufacture",
  "cell-engraftment",
  "cell-persistence",
  "time-to-peak-cells",
  "time-to-peak-cytokines",
  "consent-withdrawal",
  "withdrawal-or-loss-to-follow-up",
  "all-cause-mortality",
  "cancer-mortality",
  "other-cause-mortality",
  "distant-recurrence-free-survival",
  "metastasis-free-survival",
  "time-to-progression",
  "time-to-first-subsequent-therapy",
  "recurrence",
  "cancer-incidence",
  "local-control",
  "psa-progression",
  "time-to-psa-progression",
  "clinical-benefit",
  "best-overall-response",
  "partial-response",
  "progressive-disease",
  "very-good-partial-response-or-better",
  "major-molecular-response",
  "ctdna-clearance",
  "time-to-response",
  "transfusion-independence",
  "spleen-volume-response",
  "adverse-event-discontinuation",
  "dose-reduction",
  "treatment-duration",
  "relative-dose-intensity",
] as const;
export type Endpoint = (typeof ENDPOINTS)[number];

/**
 * Families of endpoints: a line answers a doubt on another line only when it measures the same kind of outcome. Death,
 * a disease event (recurrence, progression, metastasis), a response, a harm, a function or symptom, and care given.
 */
export const ENDPOINT_FAMILY: Record<Endpoint, string> = {
  "disease-control": "response",
  "stable-disease": "response",
  "duration-of-response": "response",
  "tumour-shrinkage": "response",
  "prescreening-biomarker-positivity": "biomarker",
  "screening-entry": "care",
  "cell-product-manufacture": "care",
  "cell-engraftment": "biomarker",
  "cell-persistence": "biomarker",
  "time-to-peak-cells": "biomarker",
  "time-to-peak-cytokines": "biomarker",
  "consent-withdrawal": "care",
  "withdrawal-or-loss-to-follow-up": "care",
  "all-cause-mortality": "death",
  "cancer-mortality": "death",
  "other-cause-mortality": "death",
  "distant-recurrence-free-survival": "event",
  "metastasis-free-survival": "event",
  "time-to-progression": "event",
  "time-to-first-subsequent-therapy": "event",
  "recurrence": "event",
  "cancer-incidence": "event",
  "local-control": "event",
  "psa-progression": "event",
  "time-to-psa-progression": "event",
  "clinical-benefit": "response",
  "best-overall-response": "response",
  "partial-response": "response",
  "progressive-disease": "response",
  "very-good-partial-response-or-better": "response",
  "major-molecular-response": "response",
  "ctdna-clearance": "response",
  "time-to-response": "response",
  "transfusion-independence": "response",
  "spleen-volume-response": "response",
  "adverse-event-discontinuation": "harm",
  "dose-reduction": "harm",
  "treatment-duration": "care",
  "relative-dose-intensity": "care",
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
  /** Shared by both arms. An explicit empty list states that neither received a backbone. */
  background: InterventionSchema.optional(),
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

/** Expand shared treatment on both sides without changing the stored binding or inferring control identity. */
export function armsOf({ intervention, comparator, background }: ResultBinding) {
  if (!background?.length) return { intervention, comparator };
  return { intervention: [...background, ...intervention], comparator: [...background, ...comparator] };
}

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
  /** A part of the age range where admission also turned on a condition (age-conditional.ts). */
  ageConditional: AgeConditionalSchema.optional(),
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

/**
 * A CHALLENGE (docs/REFUTATION.md): the record that someone searched the literature for a result against a claim. A
 * claim with no refuter in the corpus reads the same whether nobody looked or a careful search found nothing, and this
 * is what tells them apart (`challengeOf`: `searched` against `unchallenged`).
 *
 * `negation` states what was looked for, so a reader can judge whether the queries could have found it. `setAside`
 * lists what the search read and did not ingest, each with the gap that keeps it from contradicting the claim, on the
 * tiers of the refutation rubric. `direct` is not among them on purpose: a paper that contradicts the claim on its own
 * terms is ingested as a quoted, bound result, and the kernel decides it is direct by computing that no gap remains
 * (`directRefuters`). Nothing recorded here changes a grade.
 *
 * A search shows what its queries reached on its date. It never shows that no refuter exists.
 */
export const SET_ASIDE_TIERS = ["scoped", "indirect", "insufficient"] as const;
export const ChallengeSchema = z.strictObject({
  negation: z.string().min(1),
  searches: z.array(SearchSchema).min(1),
  setAside: z.array(z.strictObject({
    pmid: z.string().regex(/^\d{1,9}$/, "PubMed id"),
    tier: z.enum(SET_ASIDE_TIERS),
    /** What the paper measured, and the premise missing between that and the claim's negation. */
    gap: z.string().min(1),
  })).min(1).refine(xs => new Set(xs.map(x => x.pmid)).size === xs.length, "A paper is set aside once").optional(),
});
export type ClaimChallenge = z.infer<typeof ChallengeSchema>;

export const CLAIM_KINDS = ["effect", "prognosis", "rate", "safety", "absence", "practice", "translation"] as const;

export const INPUT_BASES = ["claim", "judgment", "unsourced"] as const;

/**
 * TRANSFERABILITY ASSUMPTIONS (docs/TRANSFERABILITY-ASSUMPTIONS.md). A claim that carries an estimate from the people
 * its premises measured to other people names, typed, each assumption the carrying rests on: what kind of transfer it
 * is, which premises it carries from, which dimensions of difference it bridges, what scale of the source survives the
 * crossing, and what follows if it is false. The reasoner checks that every difference between the claim and a premise
 * is bridged by one of them (`assumptionAudit`), grades each as an indirectness step of its own, lets a defeater be
 * aimed at one, and can ask what a decision looks like with one of them removed (`whatIfFails`).
 *
 *   effect-homogeneity        the relative effect is the same in the claim's people as in the source's
 *   baseline-exchangeability  the source's absolute risk stands for the claim's people
 *   hazard-shape              the source's survival curve has the shape the claim needs (proportional hazards, a plateau)
 *   clock-shift               moving the time origin does not change what is carried
 *   endpoint-equivalence      one endpoint stands for another
 *   constant-effect           an effect measured over one span holds over another
 *   modifier-independence     two modifiers act independently, so their ratios multiply
 *   effect-attenuation        the effect is carried, smaller
 *   mechanism                 a shared mechanism, not a measured effect, carries it
 *   exposure-equivalence      one dose, schedule, drug or assay stands for another
 */
export const TRANSFER_KINDS = [
  "effect-homogeneity", "baseline-exchangeability", "hazard-shape", "clock-shift", "endpoint-equivalence",
  "constant-effect", "modifier-independence", "effect-attenuation", "mechanism", "exposure-equivalence",
] as const;
export type TransferKind = (typeof TRANSFER_KINDS)[number];

/**
 * The scale of the source an assumption carries. Through `relative-effect` a claim may restate the source's ratios and
 * nothing absolute: a landmark rate or a risk difference depends on the baseline risk, which needs a
 * `baseline-exchangeability` assumption of its own.
 */
export const TRANSFER_SCALES = ["relative-effect", "absolute-risk", "hazard-shape", "null-effect", "direction-only"] as const;
export type TransferScale = (typeof TRANSFER_SCALES)[number];

/** What the claim falls back to if the assumption is false. */
export const ASSUMPTION_FAILURES = ["no-effect", "smaller-effect", "source-does-not-apply", "unknown-direction"] as const;
export type AssumptionFailure = (typeof ASSUMPTION_FAILURES)[number];

export const AssumptionSchema = z.strictObject({
  /** Unique within its claim; the assumption is addressed as `{ claim, assumption }`. */
  id,
  kind: z.enum(TRANSFER_KINDS),
  /** The assumption in one sentence a reader can disagree with. */
  statement: z.string().min(1),
  /** The premises it carries from: each a premise of the claim that holds it. */
  from: z.array(id).min(1),
  /**
   * The dimensions of difference it bridges: a situation dimension, or `endpoint`, `timeOrigin`, `intervention`,
   * `comparator`, `regimen`. Every live difference between the claim and a premise in `from` must be named by some
   * assumption, and no assumption may name a dimension on which nothing differs.
   */
  bridges: z.array(z.string().min(1)).min(1),
  carries: z.enum(TRANSFER_SCALES),
  failsTo: z.enum(ASSUMPTION_FAILURES),
  /** Claims that argue the assumption holds (a mechanism, a consistent subgroup); never the claim that holds it. */
  warrant: z.array(id).min(1).optional(),
  /** The absence claim recording that nobody has tested it. */
  untestedPer: id.optional(),
  /** A number the assumption itself sets (an attenuation factor), with what it rests on. */
  parameter: z.strictObject({
    value: z.number(),
    unit: z.string().min(1),
    basis: z.enum(INPUT_BASES),
    claim: id.optional(),
    note: z.string().min(1).optional(),
  }).optional(),
});
export type Assumption = z.infer<typeof AssumptionSchema>;

/** One typed assumption, addressed by the claim that holds it. */
export const AssumptionRefSchema = z.strictObject({ claim: id, assumption: id });
export type AssumptionRef = z.infer<typeof AssumptionRefSchema>;

// ProtocolSpec imports argument-schema. Keep that dependency type-only here.
// An observational conclusion cannot by itself impose a clinical decision gate.
const authorities = {
  "trial-eligibility": ["randomized-protocol", "single-arm-protocol"],
  "label-indication": ["regulatory-label"],
  "safety-contraindication": ["regulatory-label", "guideline"],
  "consensus-recommendation": ["consensus-vote", "guideline"],
} as const satisfies Record<Exclude<GateStrength, "conclusion-condition">, readonly AuthorityKind[]>;

const label = z.string().trim().min(1);
const unique = (xs: string[]) => new Set(xs).size === xs.length;
const references = (item: z.ZodString) => z.array(item).refine(unique, "Duplicate reference").default([]);

// Refer to the whole criterion, including its exceptions, assay, timing and
// inclusive/exclusive boundary. Never copy a threshold into a second rule.
const protocolCondition = z.strictObject({
  kind: z.literal("protocol"),
  specId: label,
  path: z.union([
    z.enum([
      "diseaseGates.stageAtEntry", "diseaseGates.operability", "diseaseGates.residualDiseaseRule",
      "diseaseGates.vascularInvasion", "diseaseGates.histologyRequired", "diseaseGates.marginRule",
      "fitness.ecogMax", "fitness.kpsMin", "fitness.ageMin", "fitness.ageMax",
      "cns.policy", "cns.leptomeningeal", "renal", "cardiac", "hepatic", "pulmonary",
    ]),
    z.string().regex(/^(?:biomarkerGates|therapyRules|diseaseGates\.(?:otherCriteria|imagingSelection))\[(?:0|[1-9]\d*)\]$/),
  ]),
});

const situationCondition = z.strictObject({
  kind: z.literal("situation"),
  dimension: z.enum(DIMENSION_NAMES),
  // Explicit alternatives: a missing or unlisted answer resolves neither branch.
  met: z.array(label).min(1).refine(unique),
  unmet: z.array(label).min(1).refine(unique),
}).superRefine((c, ctx) => {
  const allowed: readonly string[] = DIMENSIONS[c.dimension];
  for (const branch of ["met", "unmet"] as const) {
    if (c[branch].some(v => !allowed.includes(v))) ctx.addIssue({ code: "custom", path: [branch], message: "Value outside the dimension" });
  }
  if (c.met.some(v => c.unmet.includes(v))) ctx.addIssue({ code: "custom", path: ["unmet"], message: "Overlapping branches" });
});

const reversalTrigger = z.strictObject({
  factKind: z.enum(["pathology-confirmation", "molecular-assay", "prior-exposure", "staging-imaging",
    "organ-fitness", "timing-schedule", "patient-preference"]),
  condition: z.discriminatedUnion("kind", [protocolCondition, situationCondition]),
  specimenOrVerification: label.optional(),
});

/** Each trigger can reverse this gate with the others held met. No inference from missing facts. */
export const DecisionGateSchema = z.strictObject({
  id,
  authorityKind: z.enum([...new Set(Object.values(authorities).flat())]),
  gateStrength: z.enum(Object.keys(authorities) as (keyof typeof authorities)[]),
  claimIds: references(id),
  resultIds: references(id),
  specIds: references(label),
  branches: z.strictObject({ met: label, unmet: label }),
  reversalTriggers: z.array(reversalTrigger).min(1),
}).superRefine((gate, ctx) => {
  const allowed: readonly AuthorityKind[] = authorities[gate.gateStrength];
  if (!allowed.includes(gate.authorityKind)) {
    ctx.addIssue({ code: "custom", path: ["gateStrength"], message: "Strength incompatible with the source authority" });
  }
  if (!gate.claimIds.length && !gate.resultIds.length && !gate.specIds.length) {
    ctx.addIssue({ code: "custom", message: "A gate needs evidence" });
  }
  if (gate.gateStrength !== "trial-eligibility" && !gate.specIds.length) {
    ctx.addIssue({ code: "custom", path: ["specIds"], message: "A non-trial gate requires an authoritative spec" });
  }
  if (gate.branches.met === gate.branches.unmet) {
    ctx.addIssue({ code: "custom", path: ["branches"], message: "A reversal must change the branch" });
  }
  const seen = new Set<string>();
  gate.reversalTriggers.forEach(({ condition: c }, i) => {
    const path = ["reversalTriggers", i, "condition"];
    if (c.kind === "protocol" && !gate.specIds.includes(c.specId)) {
      ctx.addIssue({ code: "custom", path, message: "Criterion must cite an anchored spec" });
    }
    const key = c.kind === "protocol" ? JSON.stringify([c.specId, c.path]) : c.dimension;
    if (seen.has(key)) ctx.addIssue({ code: "custom", path, message: "Repeated pivotal fact" });
    seen.add(key);
  });
});
export type DecisionGate = z.infer<typeof DecisionGateSchema>;

export const SAFETY_PROFILE_CATEGORIES = [
  "favorable-comparable",
  "uncomfortable-manageable",
  "burden-limiting",
  "severe-organ-risk",
] as const;
export type SafetyProfileCategory = (typeof SAFETY_PROFILE_CATEGORIES)[number];

export const SAFETY_PROFILE_STANDINGS = [
  "favorable",
  "manageable",
  "burden-limiting",
  "severe-organ-risk",
] as const;
export type SafetyProfileStanding = (typeof SAFETY_PROFILE_STANDINGS)[number];

export const SAFETY_PRICED_IN_BENEFIT = [
  "priced-in-itt",
  "not-priced-per-protocol",
  "not-priced-late-or-fatal-vs-surrogate",
  "not-priced-patient-risk",
] as const;
export type SafetyPricedInBenefit = (typeof SAFETY_PRICED_IN_BENEFIT)[number];

export function standingForSafetyCategory(category: SafetyProfileCategory): SafetyProfileStanding {
  switch (category) {
    case "favorable-comparable": return "favorable";
    case "uncomfortable-manageable": return "manageable";
    case "burden-limiting": return "burden-limiting";
    case "severe-organ-risk": return "severe-organ-risk";
  }
}

export const SafetyProfileSourceSchema = z.strictObject({
  ref: z.string().trim().min(1),
  url: z.string().url().optional(),
  quote: z.string().refine(s => s.trim().length > 0),
  quoteSha256: z.string().regex(/^[a-f0-9]{64}$/),
});
export type SafetyProfileSource = z.infer<typeof SafetyProfileSourceSchema>;

/**
 * Q4 structured tolerability and safety classification for a `kind: "safety"` claim.
 * Only `trust === "checked"` with empty `lost` separates the claim from benefit contestation and drives
 * the orthogonal `tolerability` standing. `quoted`, `inferred`, and `rejected` profiles keep current contesting behavior.
 */
export const SafetyProfileSchema = z.strictObject({
  category: z.enum(SAFETY_PROFILE_CATEGORIES),
  tolerabilityStanding: z.enum(SAFETY_PROFILE_STANDINGS).optional(),
  pricedInBenefit: z.enum(SAFETY_PRICED_IN_BENEFIT),
  discontinuationRate: z.string().trim().min(1).nullable().optional(),
  doseReductionRate: z.string().trim().min(1).nullable().optional(),
  /** Optional FROZEN.md CriterionSchema for patient-specific incremental risk not priced into trial ITT. */
  elevatedRiskWhen: CriterionSchema.nullable().optional(),
  trust: TrustSchema,
  lost: z.array(z.string().refine(s => s.trim().length > 0)).default([]),
  source: SafetyProfileSourceSchema.optional(),
}).refine(p => p.trust !== "checked" || p.lost.length === 0, "A checked safety profile must have empty lost");
export type SafetyProfile = z.infer<typeof SafetyProfileSchema>;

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
  /**
   * The typed assumptions that carry the claim across from its premises (`AssumptionSchema`). Optional and without a
   * default, so a claim that has none parses exactly as it did before they existed. A claim states its assumption
   * either in the legacy `assumption` sentence or typed here, never both.
   */
  assumptions: z.array(AssumptionSchema).min(1).optional(),
  /** Pivotal conditions on the claim, separate from the evidence lines that support it. */
  decisionGates: z.array(DecisionGateSchema).min(1).refine(gates => new Set(gates.map(g => g.id)).size === gates.length, "Duplicate decision gate").optional(),
  searches: z.array(SearchSchema).default([]),
  /**
   * The search of the literature for a result against the claim (`ChallengeSchema`). Optional and without a default,
   * so a claim that has none parses exactly as it did before the field existed.
   */
  challenge: ChallengeSchema.optional(),
  /**
   * Optional Q4 tolerability and safety profile for `kind: "safety"` claims. Without a `checked` profile,
   * the claim keeps current contesting behavior.
   */
  safetyProfile: SafetyProfileSchema.optional(),
}).refine(c => c.kind !== "absence" || c.searches.length > 0, "A claim that something does not exist needs the search that looked for it")
  .refine(c => c.assumption === undefined || c.assumptions === undefined, "A claim states its assumption as a sentence or typed, not both")
  .refine(c => c.safetyProfile === undefined || c.kind === "safety", "Only safety claims may carry a safetyProfile");
export type Claim = z.infer<typeof ClaimSchema>;
export type ClaimInput = z.input<typeof ClaimSchema>;

const Target = z.union([
  z.strictObject({ claim: id }),
  z.strictObject({ claim: id, result: id }),
  z.strictObject({ result: id }),
  /** One typed assumption of a claim (`AssumptionRefSchema`): the doubt is about the carrying, not the evidence. */
  z.strictObject({ claim: id, assumption: id }),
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
  /**
   * Optional Q3 doubt-scope rule (`RuleSchema`). An open doubt stops blocking for a patient only when
   * `appliesWhen.trust === "checked"` (with empty `lost`) and checked patient or situation facts positively evaluate
   * `appliesWhen` to `"not-met"`. `"unknown"`, `"met"`, and non-`checked` rules still block.
   */
  appliesWhen: RuleSchema.optional(),
}).refine(d => d.status !== "resolved" || d.resolution !== undefined, "A resolved defeater says what resolved it");
export type Defeater = z.infer<typeof DefeaterSchema>;

/** A page element that rests on claims: a decision-tool card, today. Lets a changed result name the cards it moves. */
export const ConsumerSchema = z.strictObject({ tool: id, card: id, claims: z.array(id).min(1) });

/**
 * A COMPOSED ESTIMATE: one absolute figure for people no study measured, built from a measured landmark rate and hazard
 * ratios carried to it, under named assumptions. `estimand` says what is estimated; `baseline` is the landmark rate of
 * one group of one cited result; each modifier is a hazard ratio of one cited result, as a treatment's effect or as a
 * prognostic factor; `via` names the typed assumptions that bridge each component to the estimand. The operator is
 * proportional hazards: S = S0 ^ (HR1 x HR2 x ...). `composeEstimate` checks it and returns the central value with
 * the value under each assumption's failure and each ratio's interval: a set of scenarios, not one probability.
 */
export const ProportionalHazardsCompositionSchema = z.strictObject({
  estimand: z.strictObject({
    situation: SituationSchema,
    endpoint: z.enum(ENDPOINTS),
    timeOrigin: z.enum(TIME_ORIGINS),
    landmark: z.strictObject({ value: z.number().positive(), unit: z.enum(["months", "years"]) }),
  }),
  baseline: z.strictObject({
    claim: id,
    result: id,
    /** The group of the result whose rate is the baseline, as the result names it. */
    group: z.string().min(1),
    via: z.array(AssumptionRefSchema).default([]),
  }),
  modifiers: z.array(z.strictObject({
    claim: id,
    result: id,
    role: z.enum(["treatment-effect", "prognostic-factor"]),
    via: z.array(AssumptionRefSchema).default([]),
  })).default([]),
  operator: z.literal("proportional-hazards"),
});

/**
 * A composition is one of a closed set of operators, told apart by `operator`. Proportional hazards is the only member
 * today; it parses to the object it always did. Anything that needs a composition's operands reads them through
 * `compositionParts`, so a second operator is taught to one function.
 */
export const CompositionSchema = z.discriminatedUnion("operator", [ProportionalHazardsCompositionSchema]);
export type Composition = z.infer<typeof CompositionSchema>;
export type CompositionInput = z.input<typeof CompositionSchema>;

/** One operand of a composition: what it is called in findings, its part in the operator, and where it comes from. */
export type CompositionPart = {
  /** `baseline`, or the result id of a modifier: the name `CompositionIssue.component` and every scenario use. */
  component: string;
  role: "baseline" | "treatment-effect" | "prognostic-factor";
  claim: string;
  result: string;
  via: AssumptionRef[];
  /** The group of the result that is read, for a baseline. */
  group?: string;
};

/**
 * THE ONE ACCESSOR of a composition's shape: its operands in order, each with its claim, its result and the typed
 * assumptions that carry it. Lineage, impact, the counterfactuals and the engine all read a composition through this,
 * so none of them walks `baseline` and `modifiers` by hand. Accepts the stored or the parsed form.
 */
export function compositionParts(c: Composition | CompositionInput): CompositionPart[] {
  switch (c.operator) {
    case "proportional-hazards":
      return [
        { component: "baseline", role: "baseline", claim: c.baseline.claim, result: c.baseline.result, via: c.baseline.via ?? [], group: c.baseline.group },
        ...(c.modifiers ?? []).map(m => ({ component: m.result, role: m.role, claim: m.claim, result: m.result, via: m.via ?? [] })),
      ];
  }
}

/**
 * Every finding `composeEstimate` can return. The first thirteen are the checks the engine has always made; the rest
 * are named in docs/TRANSFERABILITY-ASSUMPTIONS.md. A code is added here when the engine can reach it, not before.
 */
export const COMPOSITION_ISSUE_CODES = [
  "missing-claim", "missing-result", "missing-binding", "not-cited", "baseline-not-landmark", "baseline-group-missing", "landmark-mismatch",
  "modifier-not-hazard-ratio", "unknown-assumption", "unbridged-gap", "covariate-double-count", "stratum-double-count", "treatment-already-given",
  // Refusals.
  "assumption-source-mismatch", "assumption-scale-mismatch", "surrogate-to-survival", "interaction-unidentified", "mechanism-overlap",
  "non-proportional-hazards", "time-specific-ratio",
  // A gap the estimate is computed over, and notes that change nothing but are said.
  "hazard-shape-unstated", "ci-level-missing", "ci-log-asymmetry", "invalid-log-estimate", "shared-participants",
] as const;
export type CompositionIssueCode = (typeof COMPOSITION_ISSUE_CODES)[number];

/**
 * What an OPERATOR itself has to assume, beside the population, endpoint and clock differences its operands bridge:
 * that one hazard ratio holds across follow-up, that two trials may be compared through a shared control, that the
 * control is the same thing in both, that two effects may be multiplied. An assumption meets one by naming it in
 * `bridges`. No premise differs from its claim on such a key, so the bridge is live exactly when a composition names
 * the assumption (`assumptionAudit`).
 */
export const OPERATOR_OBLIGATIONS = ["hazardShape", "transitivity", "anchorEquivalence", "independence"] as const;
export type OperatorObligation = (typeof OPERATOR_OBLIGATIONS)[number];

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
  /** A figure composed from a landmark rate and carried hazard ratios (`CompositionSchema`). Optional, no default. */
  composition: CompositionSchema.optional(),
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
