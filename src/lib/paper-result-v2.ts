import { z } from "zod";
import {
  ANALYSIS_UNITS, ASSESSMENT_READERS, GROUP_BASES, INTERVAL_SCALES, ResultTrustSchema, SPATIAL_COMPARTMENTS, TIME_ORIGINS, numericText,
} from "./paper-result";

/**
 * Version 2 of the publication result schema, adopted by the owner on 18 December 2026 and reconciled with the
 * version 1 fields added since it was proposed (docs/proposals/paper-result-schema-v2-reconciled.md).
 *
 * Version 1 (src/lib/paper-result.ts) stays the stored form while the backfill runs. Version 2 is a typed layer built
 * from it, paper by paper, by src/lib/paper-result-v2-migrate.ts. No page reads it yet.
 *
 * Four ideas carry it:
 * - one `Quantity` for every printed number: its value as printed, its scale, a bound, its intervals, and the printed
 *   words that stand in for a value ("not reached", "not estimable");
 * - names given once per paper: groups, endpoints, populations and biomarkers live in keyed registries beside the results,
 *   and results refer to them by key;
 * - six kinds of result along one axis (what was reported) and a `statistic` saying which measure it was;
 * - a typed anchor saying where in the article the numbers were read: prose, a table, or a figure.
 *
 * Every number in a result must still appear, as a whole printed number, in its source or context text.
 */

const label = z.string().min(1);
const entityId = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "ids are kebab-case");
const count = z.number().int().nonnegative();
const probability = z.number().min(0).max(1);
/** A registry key: kebab-case, unique within the paper. */
export const registryKey = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "keys are kebab-case");

// ---------------------------------------------------------------------------------------------------------------
// Quantity

/**
 * The scale a number was printed on. Values are never converted from one scale to another: a sensitivity printed as
 * 0.86 is a proportion, and the same sensitivity printed as 86% is a percent.
 * - percent, proportion: a share of the units counted (response rate, sensitivity, AUROC as printed).
 * - percentage-points: a difference between two percentages.
 * - count: a number of patients, events or features.
 * - ratio: a hazard, odds or risk ratio. fold: a fold change. log2-fold: a log2 fold change.
 * - coefficient: a correlation or agreement coefficient.
 * - probability: a p-value, false discovery rate or posterior probability.
 * - days, weeks, months, years: a time.
 * - measure: anything measured on its own unit (mg/L, nM, points, mutations per megabase); `unit` holds it as printed.
 */
export const QUANTITY_SCALES = [
  "percent", "proportion", "percentage-points", "count", "ratio", "fold", "log2-fold", "coefficient", "probability",
  "days", "weeks", "months", "years", "measure",
] as const;
export const TIME_SCALES = ["days", "weeks", "months", "years"] as const;

/** How a printed value relates to the truth: "P < 0.001" is less-than, "about 30%" approximately, ">= 2.2-fold" at-least. */
export const RELATIONS = ["equal", "approximately", "less-than", "at-most", "greater-than", "at-least"] as const;

/**
 * What an interval is. confidence and credible carry a level; iqr and range are spreads of the data; sd, sem and
 * median-absolute-deviation are a single printed value.
 */
export const INTERVAL_TYPES = ["confidence", "credible", "iqr", "range", "sd", "sem", "median-absolute-deviation"] as const;
const SINGLE_VALUE_SPREADS = new Set(["sd", "sem", "median-absolute-deviation"]);

export const IntervalSchema = z.strictObject({
  type: z.enum(INTERVAL_TYPES),
  /** The confidence or credible level in percent, when printed. */
  level: z.number().positive().lt(100).optional(),
  /** "not-estimable" when the publication prints NE for a bound. */
  lower: z.union([z.number(), z.literal("not-estimable")]).optional(),
  /** "not-reached" when the upper bound of a median's interval was not reached; "not-estimable" when printed NE. */
  upper: z.union([z.number(), z.literal("not-reached"), z.literal("not-estimable")]).optional(),
  /**
   * A one-sided confidence bound, as non-inferiority analyses print it ("97.5% one-sided CI, -3.4% to infinity"): the
   * named bound is the only one, and the other side was not estimated.
   */
  oneSided: z.enum(["lower", "upper"]).optional(),
  /** For sd, sem and median absolute deviation: the one printed value. */
  value: z.number().nonnegative().optional(),
  /**
   * Only when the publication prints the interval on a different scale from its value: "45.9%, 95% CI 0.38 to 0.54"
   * is a percent with an interval on the proportion scale. Neither is converted to the other. Version 1 holds the same
   * field on the interval (docs/proposals/paper-result-schema-v2-reconciled.md, "Interval scale").
   */
  scale: z.enum(INTERVAL_SCALES).optional(),
})
  .refine(i => SINGLE_VALUE_SPREADS.has(i.type)
    ? i.value !== undefined && i.lower === undefined && i.upper === undefined
    : i.value === undefined && (i.oneSided === "lower" ? i.lower !== undefined && i.upper === undefined
      : i.oneSided === "upper" ? i.upper !== undefined && i.lower === undefined
        : i.lower !== undefined && i.upper !== undefined), "A spread has one value; an interval has two bounds, or one when it is one-sided")
  .refine(i => i.oneSided === undefined || i.type === "confidence", "Only a confidence interval is one-sided")
  .refine(i => i.level === undefined || i.type === "confidence" || i.type === "credible", "Only a confidence or credible interval has a level")
  .refine(i => typeof i.upper !== "number" || typeof i.lower !== "number" || i.lower <= i.upper, "Reversed interval");
export type Interval = z.infer<typeof IntervalSchema>;

/**
 * One printed number. `value` is exactly as printed, on `scale`. A value the publication prints as words ("not
 * reached", "NE") is `printed` instead. A range printed with no central value ("1.6-fold to 6.4-fold") keeps only its
 * interval. `direction` gives the sign of an unsigned printed change: "decreased by 36%" is 36 with "decrease".
 */
export const QuantitySchema = z.strictObject({
  scale: z.enum(QUANTITY_SCALES),
  /** The unit as printed, for scale "measure"; also kept where a scale alone would lose the publication's own term. */
  unit: label.optional(),
  value: z.number().optional(),
  printed: z.enum(["not-reached", "not-estimable"]).optional(),
  relation: z.enum(RELATIONS).optional(),
  direction: z.enum(["increase", "decrease", "higher", "lower"]).optional(),
  /** Usually one. A median can carry both its confidence interval and its range. */
  intervals: z.array(IntervalSchema).min(1).optional(),
})
  .refine(q => q.value === undefined || q.printed === undefined, "A value is a number or printed words, not both")
  .refine(q => q.value !== undefined || q.printed !== undefined || q.intervals !== undefined, "A quantity needs a value, printed words or an interval")
  .refine(q => q.relation === undefined || q.value !== undefined, "A bound qualifies a value")
  .refine(q => q.scale !== "percent" || q.value === undefined || (q.value >= 0 && q.value <= 100) || q.direction !== undefined || q.relation !== undefined, "A percent share lies between 0 and 100")
  .refine(q => !["proportion", "probability"].includes(q.scale) || q.value === undefined || (q.value >= 0 && q.value <= 1), "A proportion or probability lies between 0 and 1");
export type Quantity = z.infer<typeof QuantitySchema>;

// ---------------------------------------------------------------------------------------------------------------
// Where a number was read

/**
 * Where in the article a result was read, verbatim. Every number in the result must appear in `text`, or in the
 * result's `context`. A result read from a figure's bars or curves, not its printed numbers, has no anchor.
 * - prose: a sentence in the abstract or body. `location` names the section when it helps ("Results, efficacy").
 * - table: a row block from a table. `table` is the table as the article names it; `row` and `column` pin a cell.
 * - figure: text printed in a figure or its legend.
 */
const anchorCommon = {
  section: z.enum(["abstract", "full-text"]).optional(),
  /** Direct citation when a linked source document, not the article, prints the numbers. */
  url: z.httpUrl().optional(),
  /** Set when the source prints decimals with a comma, such as 117,88. */
  decimalSeparator: z.literal(",").optional(),
  /** Verbatim arm headings for a detached table row, with pipes between columns and empty cells preserved. */
  tableHeader: label.max(700).optional(),
};
export const AnchorSchema = z.discriminatedUnion("type", [
  /** Up to 700 characters, or up to 4,000 when `location` says where the longer passage sits. */
  z.strictObject({ type: z.literal("prose"), ...anchorCommon, location: label.optional(), text: label.max(4000) })
    .refine(a => a.text.length <= 700 || a.location !== undefined, "Prose over 700 characters must say where it sits"),
  z.strictObject({
    type: z.literal("table"), ...anchorCommon,
    /** As the article names it: "Table 2", "Supplementary Table S4". */
    table: label,
    row: label.optional(),
    column: label.optional(),
    /** A table row block may run to 4,000 characters. */
    text: label.max(4000),
  }),
  /** A legend may run to 4,000 characters. */
  z.strictObject({ type: z.literal("figure"), ...anchorCommon, figure: label, text: label.max(4000) }),
]);
export type Anchor = z.infer<typeof AnchorSchema>;

// ---------------------------------------------------------------------------------------------------------------
// Shared pieces

const groupBasis = z.enum(GROUP_BASES);
const unit = z.enum(ANALYSIS_UNITS);
const adverseEventGrade = z.strictObject({
  minimum: z.number().int().min(1).max(5),
  maximum: z.number().int().min(1).max(5).optional(),
}).refine(g => g.maximum === undefined || g.minimum <= g.maximum, "Reversed grade range");

/** A hypothesis test. Its p-value and false discovery rate are quantities on the probability scale, with their bound. */
export const TestSchema = z.strictObject({
  /** The test as the publication names it: log-rank, Fisher's exact, Wilcoxon signed-rank. */
  name: label.optional(),
  p: QuantitySchema.optional(),
  falseDiscoveryRate: QuantitySchema.optional(),
  prespecifiedAlpha: probability.optional(),
  sidedness: z.enum(["one-sided", "two-sided"]).optional(),
  testType: z.enum(["superiority", "non-inferiority", "equivalence"]).optional(),
  /** Prespecified non-inferiority or equivalence margin, as printed. */
  margin: QuantitySchema.optional(),
  /** The scale of a margin the publication names without printing its value. */
  marginScale: z.enum(["percentage-points", "hazard-ratio", "odds-ratio", "risk-difference", "ratio", "difference"]).optional(),
}).refine(t => t.p !== undefined || t.falseDiscoveryRate !== undefined || (t.testType === "non-inferiority" && t.margin !== undefined),
  "A test needs a p-value, a false discovery rate, or a non-inferiority margin")
  .refine(t => [t.p, t.falseDiscoveryRate].every(q => q === undefined || q.scale === "probability"), "A p-value is a probability")
  .refine(t => t.margin === undefined || t.marginScale === undefined, "A printed margin carries its own scale");
export type Test = z.infer<typeof TestSchema>;

/** How long the patients or animals in this result were followed. One shape for every follow-up. */
export const FollowUpSchema = z.strictObject({
  statistic: z.enum(["median", "mean", "minimum", "maximum"]),
  time: QuantitySchema.refine(q => (TIME_SCALES as readonly string[]).includes(q.scale), "Follow-up is a time"),
  /** reverse-kaplan-meier counts censoring as the event; survivors-only follows only those still alive. */
  method: z.enum(["reverse-kaplan-meier", "survivors-only", "all-patients", "not-stated"]).optional(),
});

/**
 * Whether and how the estimate was adjusted, in one place: the status, the method, the covariates, and the model that
 * produced it. Version 1 kept these in `adjustment`, `model` and `comparisonContext.adjustment`.
 */
export const AdjustmentSchema = z.strictObject({
  /** Whether the estimate came from a model with covariates. */
  status: z.enum(["adjusted", "unadjusted"]).optional(),
  /** Whether the groups were matched or weighted before they were compared. Independent of `status`. */
  balancing: z.enum(["matched", "weighted"]).optional(),
  method: label.optional(),
  covariates: z.array(label).min(1).optional(),
  /** The balance the publication reports after matching or weighting. */
  balance: label.optional(),
  model: z.strictObject({
    /** Model family; a model the publication names in its own words keeps them in `name`. */
    type: z.enum(["cox", "logistic", "fine-gray", "linear", "longitudinal", "other"]).optional(),
    name: label.optional(),
    selection: z.enum(["prespecified", "stepwise", "lasso", "other"]).optional(),
    stratifiedBy: z.array(label).min(1).optional(),
    interactionTerms: z.array(label).min(1).optional(),
  }).optional(),
  /** What the groups were matched or weighted on. */
  balancedOn: z.array(label).min(1).optional(),
  /** When the model adjusts for a propensity or risk score, the covariates the publication says the score was built from. */
  scoreBuiltFrom: z.array(label).min(1).optional(),
}).refine(a => Object.values(a).some(v => v !== undefined), "State at least one adjustment detail")
  .refine(a => a.status !== "unadjusted" || !a.covariates, "An unadjusted estimate has no covariates")
  .refine(a => !a.balancedOn || a.balancing, "Only matched or weighted groups are balanced on covariates");

/**
 * When a result is measured: a label as printed ("at surgery", "20 weeks"), a fixed time, or a time the paper does not
 * state; and when its clock starts. KEYNOTE-522 counts event-free survival from randomization, CREATE-X from enrolment
 * after surgery, so a 3-year rate from one origin is not a 3-year rate from the other.
 */
const TimingSchema = z.strictObject({
  /** Where the clock starts, as version 1's `timeOrigin`. */
  origin: z.enum(TIME_ORIGINS).optional(),
  label: label.optional(),
  time: QuantitySchema.refine(q => (TIME_SCALES as readonly string[]).includes(q.scale), "A landmark is a time").optional(),
  /** True when a rate is reported "during follow-up" with no fixed time point. */
  timeNotStated: z.literal(true).optional(),
  /** Set when the time is an age, not a time since entry: a carrier's risk of cancer by age 75. */
  timeScale: z.literal("attained-age").optional(),
}).refine(t => t.label !== undefined || t.time !== undefined || t.timeNotStated || t.origin !== undefined, "State when the result was measured or when its clock starts")
  .refine(t => !(t.time && t.timeNotStated), "A time is stated or it is not")
  .refine(t => t.timeScale === undefined || t.time?.scale === "years", "An attained age is a number of years");

/** The questionnaire behind a patient-reported result, and what counts as a real change on it. */
const patientReported = z.strictObject({
  instrument: label,
  domain: label.optional(),
  higherIsBetter: z.boolean().optional(),
  meaningfulChange: z.strictObject({ points: z.number().positive(), direction: z.enum(["deterioration", "improvement", "either"]) }).optional(),
});

const replicates = z.strictObject({
  biological: z.number().int().positive().optional(),
  technical: z.number().int().positive().optional(),
  independentExperiments: z.number().int().positive().optional(),
});
const clustering = z.strictObject({ within: unit, count: z.number().int().positive(), accountedFor: z.boolean().optional() });
const intervention = z.strictObject({ group: registryKey.optional(), agent: label, dose: label.optional(), route: label.optional(), schedule: label.optional() });
const perturbation = z.strictObject({
  group: registryKey.optional(),
  target: label,
  method: z.enum(["antibody-depletion", "neutralizing-antibody", "crispr-knockout", "sirna-knockdown", "shrna-knockdown", "overexpression", "reconstitution", "pharmacological-inhibition", "rescue", "gene-editing", "other"]),
  role: z.enum(["loss-of-function", "gain-of-function", "rescue", "specificity-control"]).optional(),
  detail: label.optional(),
});
const multiplicity = z.strictObject({
  tests: z.number().int().positive().optional(),
  adjusted: z.boolean(),
  method: label.optional(),
  reported: count.optional(),
  selectionRule: label.optional(),
  threshold: label.optional(),
});
const maturity = z.strictObject({
  eventsObserved: count.optional(),
  eventsPlanned: count.optional(),
  final: z.boolean().optional(),
  note: label.optional(),
});
const percent = z.number().min(0).max(100);
const comparisonContext = z.strictObject({
  comparatorKind: z.enum(["concurrent-randomized", "concurrent-nonrandomized", "historical", "mixed-era", "external"]).optional(),
  coInterventions: z.array(z.strictObject({
    phase: z.enum(["neoadjuvant", "adjuvant", "concurrent", "subsequent"]).optional(),
    group: registryKey,
    treatment: label,
    percent: percent.optional(),
  })).min(1).optional(),
  confounders: z.array(label).min(1).optional(),
  unmeasuredConfounders: z.array(label).min(1).optional(),
  comparatorDrift: z.strictObject({
    variable: label,
    earlyPercent: percent.optional(),
    latePercent: percent.optional(),
    cutpoint: label.optional(),
    note: label.optional(),
  }).optional(),
  attributionLimit: label.optional(),
  clustering: z.strictObject({ clusterUnit: unit, nClusters: count.optional() }).optional(),
  robustness: z.array(z.strictObject({
    method: z.enum(["leave-k-out", "bootstrap", "permutation", "sensitivity-subset"]),
    iterations: z.number().int().positive().optional(),
    note: label.optional(),
  })).min(1).optional(),
});
const biomarkerRole = z.strictObject({
  supports: z.enum(["single-regimen-association", "prognostic", "predictive"]),
  describedAs: z.enum(["predictive", "prognostic", "associated"]).optional(),
  limitStated: z.boolean().optional(),
});
const externalComparator = z.strictObject({
  description: label,
  basis: z.enum(["assumed-in-design", "published-studies", "historical-cohort"]),
  /** The outside figure: one value, or a range across outside estimates as its interval. */
  value: QuantitySchema.optional(),
  targetDifference: QuantitySchema.optional(),
  statedDifference: QuantitySchema.optional(),
  authorsConclusion: z.enum(["better", "similar", "worse", "target-met", "target-not-met"]).optional(),
});
const development = z.strictObject({
  selection: z.enum(["prespecified", "stepwise", "lasso", "elastic-net", "machine-learning", "other"]).optional(),
  candidatePredictors: z.number().int().positive().optional(),
  modelsCompared: z.number().int().positive().optional(),
  predictors: z.array(label).min(1).optional(),
  calibration: z.strictObject({ test: label, p: QuantitySchema }).optional(),
  resamples: z.number().int().positive().optional(),
  chosenOnEvaluationData: z.boolean().optional(),
});
const posterior = z.strictObject({ statement: label, probability: QuantitySchema });

/** A subgroup the result is confined to: a key into `groups`, with how that stratum was formed. */
const subgroup = z.strictObject({
  group: registryKey,
  basis: groupBasis,
  prespecified: z.boolean().optional(),
  /** Whether membership was fixed before or after randomization (a baseline stratum, or a class reached on treatment). */
  formedAt: z.enum(["before-randomization", "after-randomization"]).optional(),
  /** The larger population this subgroup lies inside, when results are reported for both. A key into `groups`. */
  containedIn: registryKey.optional(),
});

/** A contrast whose effect may vary with a modifier: the interaction test, or a claim made without one. */
const interaction = z.strictObject({
  contrast: label,
  modifier: label,
  modifierBasis: groupBasis.optional(),
  /** Keys into `groups`. */
  strata: z.array(registryKey).min(2).optional(),
});

/**
 * A table's column headings, quoted apart from the result, even when the result itself is prose. Version 1's
 * `contextHeader`.
 */
const contextHeader = z.strictObject({
  table: label.regex(/^(?:extended\s+data\s+)?table\s+\d+[a-z]?\b/i, "Name the numbered table"),
  text: label.max(700).regex(/[^|\s]/, "Quote the header cells"),
});

const duration = QuantitySchema.refine(q => (TIME_SCALES as readonly string[]).includes(q.scale) && q.value !== undefined && q.value > 0, "A duration is a positive time");
/** The part of follow-up a ratio belongs to: a moment, or a stretch open at either end. Version 1's `effectTime`. */
const effectTime = z.union([
  z.strictObject({ at: duration }),
  z.strictObject({ from: duration.optional(), until: duration.optional() })
    .refine(p => p.from !== undefined || p.until !== undefined, "A period needs a start or an end"),
]);

/** Fields every kind may carry. Most are optional; `source` is the only one every result needs. */
const core = {
  /**
   * Stable across every change that is not a change of what the result is about. A result version 1 names (its `id`,
   * which claims cite) keeps that name. Any other result gets its statistic and a hash of what it is about: kind,
   * endpoint, groups, population, subgroup, measure and where it was read, never its numbers or its quote. Unique within
   * the paper; `<pmid>/<id>` is unique everywhere. See `isContentId`.
   */
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  /**
   * The reasoning cohort the result counts (src/data/reasoning), as version 1's `cohort`: `keynote-522-itt`. Shared
   * across papers, unlike `population`, which names this paper's own label for its patients.
   */
  cohort: entityId.optional(),
  /** The `id` of an earlier result for the same comparison that this later data cut replaces. */
  supersedes: entityId.optional(),
  /** A key into `endpoints`: the outcome, prediction task or reference standard. */
  endpoint: registryKey.optional(),
  /** A key into `populations`: the population, evaluation set or laboratory system, as this paper words it. */
  population: registryKey.optional(),
  /** What was measured, when it is not the endpoint: "Pain score", "CD8 density", a pharmacokinetic readout. */
  measure: label.optional(),
  /** What one observation is, when not a patient. */
  unit: unit.optional(),
  /** How the compared groups were formed. single-group: one group reported with no comparison. */
  basis: groupBasis.optional(),
  groupAscertainment: z.enum(["self-reported", "genetic-ancestry", "medical-record", "not-stated"]).optional(),
  subgroup: subgroup.optional(),
  analysis: z.enum(["primary", "co-primary", "secondary", "exploratory", "post-hoc", "interim"]).optional(),
  analysisSet: z.enum(["intention-to-treat", "modified-intention-to-treat", "per-protocol", "as-treated", "safety", "evaluable"]).optional(),
  /** How the comparison was estimated when it departs from analysing people as randomized. */
  analysisMethod: z.enum(["itt", "per-protocol", "ipcw", "rpsft", "two-stage"]).optional(),
  validation: z.enum(["apparent", "cross-validated", "bootstrap", "held-out", "external"]).optional(),
  timing: TimingSchema.optional(),
  /** How many units this result analysed, when it is not every unit of the cohort. Per-group sizes sit on each group. */
  n: count.optional(),
  /** Outcome events behind the estimate. */
  events: count.optional(),
  followUp: FollowUpSchema.optional(),
  maturity: maturity.optional(),
  multiplicity: multiplicity.optional(),
  missingData: label.optional(),
  patientReported: patientReported.optional(),
  adjustment: AdjustmentSchema.optional(),
  comparisonContext: comparisonContext.optional(),
  intervention: z.array(intervention).min(1).optional(),
  perturbation: z.array(perturbation).min(1).optional(),
  replicates: replicates.optional(),
  clustering: clustering.optional(),
  /** The biomarker a result was measured with: a key into `biomarkers`, the tissue compartment, and who read it. */
  marker: z.strictObject({
    biomarker: registryKey.optional(),
    compartment: z.enum(SPATIAL_COMPARTMENTS).optional(),
    reader: z.enum(ASSESSMENT_READERS).optional(),
  }).optional(),
  /** The assay or platform as printed, when the result names one: "ddPCR", "IHC", "rna-seq". */
  assay: label.optional(),
  test: TestSchema.optional(),
  /** The authors' significance wording when no p-value is printed. */
  statedSignificance: z.enum(["significant", "not-significant", "trend"]).optional(),
  biomarkerRole: biomarkerRole.optional(),
  externalComparator: externalComparator.optional(),
  source: AnchorSchema,
  /** A second verbatim span for numbers that describe the analysis: follow-up, doses, how many tests were run. */
  context: AnchorSchema.optional(),
  contextHeader: contextHeader.optional(),
  /** Optional trust tier carried from version 1 (`checked`, `quoted`, `inferred`, `rejected`). */
  trust: ResultTrustSchema.optional(),
  /** Where the same publication prints a different value for this result. Its numbers are not checked. */
  conflict: z.strictObject({ anchor: AnchorSchema, note: label }).optional(),
};

/** One group's estimate within a result. Sizes and counts are integers; everything printed as a number is a quantity. */
const GroupEstimateSchema = z.strictObject({
  /** A key into `groups`; omitted when the estimate is for the whole cohort. */
  group: registryKey.optional(),
  /** The group's size in this analysis: the denominator of a proportion. */
  n: count.optional(),
  /** The units with the outcome: the numerator of a proportion, or an event count. */
  count: count.optional(),
  /** For a continuous summary: which average the value is. "observed" is an individual value or an unnamed one. */
  summary: z.enum(["mean", "median", "geometric-mean", "observed", "model-estimate"]).optional(),
  value: QuantitySchema.optional(),
  /** For an incidence rate: the person-years of follow-up behind it, when printed. */
  personYears: z.number().positive().optional(),
  /** A per-group test against the result's `reference`. */
  test: TestSchema.optional(),
}).refine(g => g.count === undefined || g.n === undefined || g.count <= g.n, "Count exceeds group size")
  .refine(g => g.n !== undefined || g.count !== undefined || g.value !== undefined, "An estimate needs a size, a count or a value");

// ---------------------------------------------------------------------------------------------------------------
// The six kinds

/** Which statistic each kind may carry. The statistic says what the kind used to. */
export const STATISTICS = {
  estimate: [
    "proportion", "percentage", "model-proportion", "landmark-rate", "median-time", "duration-bound", "event-count", "summary",
    "ic50", "ec50", "gi50", "cc50", "kd",
    "lowest-observed", "mean-detection-threshold", "lod95", "limit-of-detection", "analytical-specificity",
    "half-life", "cmax", "tmax", "auc", "clearance", "volume-of-distribution", "dosing-interval", "peak-expansion", "persistence", "pharmacokinetic-other",
    "pharmacokinetic-time-course", "absorbed-dose", "restricted-mean-time", "incidence-rate",
  ],
  contrast: [
    "hazard-ratio", "odds-ratio", "risk-ratio", "rate-ratio", "risk-difference", "standardised-mortality-ratio", "standardised-incidence-ratio",
    "score-difference", "fold-change", "percent-change", "difference", "number-needed",
  ],
  test: ["comparison", "interaction"],
  agreement: ["correlation", "diagnostic-accuracy", "auroc", "c-index", "auprc", "calibration"],
  table: ["adverse-events", "categorical", "dose-levels", "time-course", "qualitative", "differential-expression", "pathway-enrichment", "feature-importance"],
  claim: ["stated-comparison", "effect-modification"],
} as const;
export type ResultKindV2 = keyof typeof STATISTICS;
const CONTENT_ID = new RegExp(`^(?:${Object.values(STATISTICS).flat().join("|")})-[0-9a-f]{8}(?:-\\d+)?$`);
/** True for an id made from a result's content, as opposed to a name version 1 gave it. Names never take this form. */
export const isContentId = (id: string) => CONTENT_ID.test(id);
const PK_STATISTICS = new Set<string>(["half-life", "cmax", "tmax", "auc", "clearance", "volume-of-distribution", "dosing-interval", "peak-expansion", "persistence", "pharmacokinetic-other", "pharmacokinetic-time-course", "absorbed-dose"]);
const RATIO_STATISTICS = new Set<string>(["hazard-ratio", "odds-ratio", "risk-ratio", "rate-ratio"]);
/** True when no key appears twice; missing keys are ignored. */
const distinct = (keys: (string | undefined)[]) => {
  const present = keys.filter(k => k !== undefined);
  return new Set(present).size === present.length;
};

/** Per-group estimates: a rate, a median, a mean, a count, a concentration, a pharmacokinetic parameter. */
const EstimateSchema = z.strictObject({
  kind: z.literal("estimate"),
  statistic: z.enum(STATISTICS.estimate),
  ...core,
  estimates: z.array(GroupEstimateSchema).min(1).optional(),
  /** The group per-group tests compare against. A key into `groups`. */
  reference: registryKey.optional(),
  /** A stated difference between the groups, never computed here. */
  difference: z.strictObject({ value: QuantitySchema, between: label.optional() }).optional(),
  /** For median-time: kaplan-meier, or the middle of a handful of observed times. */
  estimator: z.enum(["kaplan-meier", "observed"]).optional(),
  /** For a landmark rate: absent means survival or event-free; cumulative-incidence reads the opposite way round. */
  estimand: z.enum(["event-free", "cumulative-incidence"]).optional(),
  /** Events treated as competing with the one counted, as stated: "death without recurrence". */
  competingRisks: label.optional(),
  /** For an incidence rate: the person-years each rate is per, as printed ("per 100,000 person-years"). */
  perPersonYears: z.number().int().positive().optional(),
  /** How a model-estimated proportion was estimated. */
  method: label.optional(),
  posterior: posterior.optional(),
  adverseEventGrade: adverseEventGrade.optional(),
  /** The agent a laboratory or pharmacokinetic estimate is about. */
  agent: label.optional(),
  specimen: label.optional(),
  dose: label.optional(),
}).refine(r => r.estimates !== undefined || r.difference !== undefined, "An estimate needs per-group estimates or a stated difference")
  .refine(r => distinct((r.estimates ?? []).map(e => e.group)), "Each group appears once")
  .refine(r => !PK_STATISTICS.has(r.statistic) || (r.estimates ?? []).every(e => e.value === undefined || e.value.unit !== undefined), "A pharmacokinetic value needs its unit")
  .refine(r => r.basis !== "single-group" || (r.estimates?.length ?? 0) <= 1, "A single-group result has exactly one group")
  .refine(r => r.competingRisks === undefined || r.estimand === "cumulative-incidence", "Competing risks apply to a cumulative incidence")
  .refine(r => (r.statistic === "incidence-rate") === (r.perPersonYears !== undefined), "An incidence rate states its person-time, and only a rate does")
  .refine(r => r.statistic !== "restricted-mean-time" || r.timing?.time !== undefined, "A restricted mean states its horizon");

/** A contrast between two groups, or per unit of a continuous predictor: a hazard ratio, a score difference, a fold change. */
const ContrastSchema = z.strictObject({
  kind: z.literal("contrast"),
  statistic: z.enum(STATISTICS.contrast),
  ...core,
  /** Keys into `groups`. `reference` is "not-stated" when the publication gives a ratio without naming its comparator. */
  group: registryKey.optional(),
  reference: z.union([registryKey, z.literal("not-stated")]).optional(),
  /** For a continuous predictor: "per 10 percentage points of stromal TILs". */
  perUnit: label.optional(),
  /** Which groups are contrasted, in words, when they are not named as groups. */
  between: label.optional(),
  /** Group sizes as printed, when the contrast does not carry them elsewhere. */
  sizes: z.array(z.strictObject({ group: registryKey, n: count })).min(1).optional(),
  estimate: QuantitySchema,
  /** Which group fared better, in the publication's words. */
  statedDirection: label.optional(),
  posterior: posterior.optional(),
  /** Whether a hazard ratio's proportional-hazards assumption held, as the publication reports it. */
  hazards: z.enum(["proportional", "non-proportional", "not-assessed"]).optional(),
  /** The part of follow-up a ratio belongs to, counted from `timing.origin`. Absent: the follow-up analysed. */
  effectTime: effectTime.optional(),
  /** For a score difference: the instrument, its item scale and its minimal important difference. */
  instrument: label.optional(),
  itemScale: z.strictObject({ min: z.number(), max: z.number(), higherIsBetter: z.boolean().optional() }).optional(),
  minimalImportantDifference: QuantitySchema.optional(),
  /** For a standardised ratio: the population the expected count comes from, what it was standardised on, and the expected events and person-years printed. */
  referencePopulation: label.optional(),
  standardisedOn: z.array(label).min(1).optional(),
  expectedEvents: z.number().positive().optional(),
  personYears: z.number().positive().optional(),
  /** For a number needed: what the people have done to them, how the figure was worked out, and the outcomes prevented. */
  action: z.enum(["screen", "invite", "treat", "diagnose"]).optional(),
  method: label.optional(),
  eventsPrevented: count.optional(),
}).refine(r => r.statistic !== "score-difference" || r.basis !== "single-group", "A score difference compares groups")
  .refine(r => r.statistic !== "risk-difference" || (r.basis !== "single-group" && r.group !== undefined && r.reference !== undefined), "A risk difference compares two groups")
  .refine(r => !RATIO_STATISTICS.has(r.statistic) || r.estimate.intervals !== undefined || r.test !== undefined, "A ratio needs an interval or a test")
  .refine(r => !RATIO_STATISTICS.has(r.statistic) || (r.perUnit === undefined) === (r.group !== undefined && r.reference !== undefined),
    "A ratio compares a group with a reference group, or is per unit of a continuous predictor, not both")
  .refine(r => !r.statistic.startsWith("standardised-") || (r.basis === "single-group" && r.referencePopulation !== undefined), "A standardised ratio is one cohort against a reference population")
  .refine(r => (r.statistic === "number-needed") === (r.action !== undefined), "A number needed states its action, and only it does")
  .refine(r => r.statistic !== "number-needed" || (r.basis !== "single-group" && r.group !== undefined && r.reference !== undefined), "A number needed compares two groups")
  .refine(r => r.statistic !== "number-needed" || r.timing?.time !== undefined || r.followUp !== undefined, "A number needed means nothing without its period: give a horizon or a follow-up")
  .refine(r => r.hazards === undefined || r.statistic === "hazard-ratio", "Proportional hazards is an assumption of a hazard ratio")
  .refine(r => r.effectTime === undefined || r.statistic === "hazard-ratio" || (r.statistic === "rate-ratio" && !("at" in r.effectTime)),
    "Only a hazard ratio is read at one time and only a hazard or rate ratio covers one period")
  .refine(r => r.effectTime === undefined || r.hazards !== "proportional", "Under proportional hazards one ratio holds throughout follow-up");

/** A comparison reported only as a test: no size of effect is given, so none is held. */
const TestResultSchema = z.strictObject({
  kind: z.literal("test"),
  statistic: z.enum(STATISTICS.test),
  ...core,
  groups: z.array(z.strictObject({ group: registryKey, n: count.optional() })).min(2).optional(),
  reference: registryKey.optional(),
  interaction: interaction.optional(),
  statedDirection: label.optional(),
}).refine(r => r.test !== undefined, "A test result needs its test")
  .refine(r => r.basis !== "single-group", "A comparison has more than one group")
  .refine(r => r.statistic !== "comparison" || r.groups !== undefined, "A comparison test names its groups")
  .refine(r => r.statistic !== "interaction" || r.interaction !== undefined, "An interaction test names its contrast and modifier")
  .refine(r => r.reference === undefined || (r.groups ?? []).some(g => g.group === r.reference), "Reference group must be one of the compared groups")
  .refine(r => distinct((r.groups ?? []).map(g => g.group)), "Each group appears once");

/** How two measures agree, or how well a test or model classifies: correlation, diagnostic accuracy, discrimination. */
const AgreementSchema = z.strictObject({
  kind: z.literal("agreement"),
  statistic: z.enum(STATISTICS.agreement),
  ...core,
  /** For a correlation: the two measures. */
  variables: z.tuple([label, label]).optional(),
  coefficient: z.enum(["pearson", "spearman", "kendall", "intraclass", "r-squared", "concordance", "cohen-kappa", "fleiss-kappa", "kendall-w", "not-stated", "cramers-v"]).optional(),
  /** The stated sign of an association. */
  sign: z.enum(["positive", "negative", "none"]).optional(),
  /** The coefficient, AUROC or c-index, on the scale printed. */
  value: QuantitySchema.optional(),
  /** For diagnostic accuracy: the index test and its positivity rule. The reference standard is the endpoint. */
  indexTest: label.optional(),
  threshold: label.optional(),
  counts: z.strictObject({ truePositive: count, falsePositive: count, falseNegative: count, trueNegative: count }).partial().optional(),
  measures: z.array(z.strictObject({
    /** The percent-agreement measures compare a test with another test, not with the truth. */
    measure: z.enum([
      "sensitivity", "specificity", "positive-predictive-value", "negative-predictive-value", "accuracy",
      "positive-percent-agreement", "negative-percent-agreement", "overall-percent-agreement",
      "observed-to-expected-ratio", "calibration-in-the-large", "calibration-slope",
    ]),
    value: QuantitySchema,
    count: count.optional(),
    n: z.number().int().positive().optional(),
  })).min(1).optional(),
  /** For calibration: the observed share with the outcome and the mean predicted risk. */
  observed: QuantitySchema.optional(),
  meanPredicted: QuantitySchema.optional(),
  /** For discrimination and calibration: the model, and the unit it was evaluated on, as printed. */
  model: label.optional(),
  evaluationUnit: label.optional(),
  development: development.optional(),
  decisionCurve: z.strictObject({
    thresholdPercentMin: percent.optional(),
    minExclusive: z.literal(true).optional(),
    thresholdPercentMax: percent.optional(),
    outperforms: label,
  }).optional(),
})
  .refine(r => r.statistic !== "correlation" || (r.variables !== undefined && r.coefficient !== undefined && (r.value !== undefined || r.test !== undefined)), "A correlation names its variables and coefficient, and gives a value or a test")
  .refine(r => r.statistic !== "diagnostic-accuracy" || (r.indexTest !== undefined && r.measures !== undefined), "Diagnostic accuracy names its test and gives its measures")
  .refine(r => !["auroc", "c-index", "auprc"].includes(r.statistic) || (r.model !== undefined && r.value !== undefined), "Discrimination names its model and gives its value")
  .refine(r => r.statistic !== "calibration" || (r.model !== undefined && r.measures !== undefined), "Calibration names its model and gives its measures")
  .refine(r => r.coefficient !== "cramers-v" || (r.sign === undefined && (r.value?.value ?? 0) >= 0), "Cramer's V is an unsigned measure of association")
  .refine(r => !r.decisionCurve || (r.decisionCurve.thresholdPercentMin ?? r.decisionCurve.thresholdPercentMax) !== undefined, "Give at least one threshold probability bound")
  .refine(r => !r.decisionCurve?.minExclusive || r.decisionCurve.thresholdPercentMin !== undefined, "An exclusive minimum needs a lower bound")
  .refine(r => { const d = r.decisionCurve; return !d || d.thresholdPercentMin === undefined || d.thresholdPercentMax === undefined || d.thresholdPercentMin <= d.thresholdPercentMax; }, "Reversed threshold probability range")
  .refine(r => r.value === undefined || r.sign === undefined || r.value.value === undefined || r.sign === (r.value.value > 0 ? "positive" : r.value.value < 0 ? "negative" : "none"),
    "The stated sign contradicts the coefficient");

/** One row of a table. Which fields a row uses depends on the table's statistic; the doc lists them. */
const TableCellSchema = z.strictObject({
  /** The column: a key into `groups`, or a category label. */
  group: registryKey.optional(),
  category: label.optional(),
  count: count.optional(),
  value: QuantitySchema.optional(),
  /** Events per so many patient-years of exposure, as printed, when groups were treated for different lengths. */
  exposureRate: z.strictObject({ value: z.number().nonnegative(), perPatientYears: z.number().int().positive() }).optional(),
}).refine(c => (c.group === undefined) !== (c.category === undefined), "A cell sits under a group or a category")
  .refine(c => c.count !== undefined || c.value !== undefined, "A cell needs a count or a value");
const TableRowSchema = z.strictObject({
  /** The row as printed: an adverse event term, a dose level, a feature, a pathway. */
  label: label.optional(),
  /** A key into `groups`, when the row is a group. */
  group: registryKey.optional(),
  subject: label.optional(),
  timepoint: label.optional(),
  grade: adverseEventGrade.optional(),
  regimen: label.optional(),
  /** Units evaluated in this row (the denominator). For a dose level, the patients evaluable for toxicity. */
  n: count.optional(),
  /** For a dose level: the patients treated, when it differs from those evaluable. */
  nTreated: count.optional(),
  /** Units with the outcome in this row. */
  count: count.optional(),
  /** The named items behind a count, such as the dose-limiting toxicities seen. */
  items: z.array(label).min(1).optional(),
  value: QuantitySchema.optional(),
  /** A qualitative reading, one of the table's `columns`. */
  level: label.optional(),
  detected: z.boolean().optional(),
  rank: z.number().int().positive().optional(),
  /** higher or lower in the first condition: up/down regulated, enriched/depleted. */
  direction: z.enum(["higher", "lower"]).optional(),
  statedDirection: label.optional(),
  p: QuantitySchema.optional(),
  adjustedP: QuantitySchema.optional(),
  targetId: entityId.optional(),
  validated: z.boolean().optional(),
  cells: z.array(TableCellSchema).min(1).optional(),
});

/** A table read whole: adverse events by grade, categories by group, dose levels, a time course, a feature list. */
const TableSchema = z.strictObject({
  kind: z.literal("table"),
  statistic: z.enum(STATISTICS.table),
  ...core,
  /** Column groups with their denominators. Keys into `groups`. */
  groups: z.array(z.strictObject({ group: registryKey, n: count.optional() })).min(1).optional(),
  /** Category or scale labels, in the publication's order. */
  columns: z.array(label).min(2).optional(),
  ordered: z.boolean().optional(),
  /** Absent only for a screen that reports its counts and highlights no feature. */
  rows: z.array(TableRowSchema).min(1).optional(),
  gradingSystem: label.optional(),
  /** For adverse events: whose events the rows count, and the consequence they were limited to. Set only when the table says. */
  attribution: z.enum(["any-cause", "treatment-related"]).optional(),
  leadingTo: z.enum(["dose-reduction", "dose-interruption", "discontinuation", "death"]).optional(),
  /** Dose escalation: the rule, the DLT window, the recommended phase 2 dose and the maximum tolerated dose, as printed. */
  design: label.optional(),
  dltWindow: label.optional(),
  rp2d: label.optional(),
  mtd: label.optional(),
  /** Screens: what was contrasted, in which cells, how many features were tested and selected, and by what rule. */
  between: label.optional(),
  cellType: label.optional(),
  featuresTested: count.optional(),
  featuresSelected: count.optional(),
  higher: count.optional(),
  lower: count.optional(),
  thresholds: label.optional(),
  database: label.optional(),
  fdrThreshold: probability.optional(),
  model: label.optional(),
  method: label.optional(),
  agent: label.optional(),
  specimen: label.optional(),
  dose: label.optional(),
  /** For a time course: the pharmacokinetic parameter it tracks. */
  parameter: z.enum(["half-life", "cmax", "tmax", "auc", "clearance", "volume-of-distribution", "dosing-interval", "peak-expansion", "persistence", "time-course", "absorbed-dose", "other"]).optional(),
}).refine(r => r.rows !== undefined || r.statistic === "differential-expression", "A table needs its rows")
  .refine(r => r.columns === undefined || (r.rows ?? []).every(row => row.level === undefined || r.columns!.includes(row.level)), "Every reading must be one of the columns")
  .refine(r => (r.rows ?? []).every(row => (row.cells ?? []).every(c => c.category === undefined || r.columns?.includes(c.category))), "Every cell category must be one of the columns")
  .refine(r => r.featuresTested === undefined || r.featuresSelected === undefined || r.featuresSelected <= r.featuresTested, "Selected features exceed tested features")
  .refine(r => !r.groups || (r.rows ?? []).every(row => (row.cells ?? []).every(c => c.group === undefined || r.groups!.some(g => g.group === c.group))), "Every cell names one of the table's groups")
  .refine(r => distinct((r.groups ?? []).map(g => g.group)) && distinct((r.rows ?? []).map(row => row.group)), "Each group appears once")
  .refine(r => r.statistic !== "dose-levels" || (r.rows ?? []).every(row => {
    const denominator = row.n ?? row.nTreated;
    return row.count !== undefined && denominator !== undefined && row.count <= denominator && (row.nTreated === undefined || denominator <= row.nTreated);
  }), "Toxicity counts need a consistent treated or evaluable denominator")
  .refine(r => r.statistic !== "time-course" || (r.rows ?? []).every(row => row.value !== undefined || row.detected !== undefined || (row.count !== undefined && row.n !== undefined)), "A time-course point needs a value, a detected flag, or detectable and evaluable counts")
  .refine(r => (r.rows ?? []).every(row => row.count === undefined || row.n === undefined || row.count <= row.n), "Count exceeds its denominator");

/** A difference the text states with no value and no test, or an effect said to vary without a test of interaction. */
const ClaimSchema = z.strictObject({
  kind: z.literal("claim"),
  statistic: z.enum(STATISTICS.claim),
  ...core,
  groups: z.array(z.strictObject({ group: registryKey, n: count.optional() })).min(2).optional(),
  statedDirection: label.optional(),
  interaction: interaction.optional(),
  claim: z.enum(["differs", "consistent"]).optional(),
  support: z.enum(["separate-stratum-tests", "stratum-estimates", "interval-overlap", "statement-only"]).optional(),
  /** Where the numbers are, when the text gives none: "Figure 5A", "Supplementary Table S3". */
  numbersIn: label.optional(),
  /** The test the methods name for this comparison, when the text gives no value from it. */
  testNamed: label.optional(),
}).refine(r => r.test === undefined, "A claim with a p-value is a test")
  .refine(r => r.basis !== "single-group", "A claim compares groups")
  .refine(r => r.statistic !== "stated-comparison" || (r.groups !== undefined && r.statedDirection !== undefined), "A stated comparison names its groups and direction")
  .refine(r => r.statistic !== "effect-modification" || (r.interaction?.strata !== undefined && r.claim !== undefined && r.support !== undefined), "An effect-modification claim names its strata, claim and support")
  .refine(r => r.statistic !== "effect-modification" || r.statedSignificance === undefined, "Significance within a stratum belongs on the stratum result");

export const PaperResultV2Schema = z.discriminatedUnion("kind", [
  EstimateSchema, ContrastSchema, TestResultSchema, AgreementSchema, TableSchema, ClaimSchema,
]).refine(r => r.statedSignificance === undefined || r.test === undefined, "Use stated significance only when a numeric test result is unavailable");
export type PaperResultV2 = z.infer<typeof PaperResultV2Schema>;

// ---------------------------------------------------------------------------------------------------------------
// Registries and the per-paper document

/**
 * Endpoints with a fixed meaning across papers, so that "overall survival" in one paper and "5-year OS" in another
 * are known to be the same outcome. The paper's own definition stays on its endpoint; an id says only which outcome it
 * is, never that two papers defined it identically.
 * - Time to an event: os, pfs, rpfs (radiographic), pfs2 (second progression), dfs, idfs (invasive), ddfs (distant
 *   disease-free), efs, rfs (relapse- or recurrence-free), drfs (distant recurrence-free), lrfs (local or locoregional
 *   recurrence-free), mfs (metastasis-free), dmfs (distant metastasis-free), bcrfs (biochemical recurrence-free), ffs
 *   (failure-free), css (cancer-specific survival), ttp, ttr (time to recurrence), ttf (time to treatment failure),
 *   tfst (time to first subsequent therapy), dor (duration of response).
 * - Response: pcr, mpr (major pathological response), rcb, orr, cr (complete response), dcr (disease control), cbr
 *   (clinical benefit), bor (best overall response).
 * - An event counted rather than timed: recurrence, local-recurrence, distant-metastasis, cancer-incidence.
 * - Death: all-cause-mortality, cancer-mortality, other-cause-mortality.
 * - Harm: dlt, adverse-events (any adverse event, with its grade and attribution as modifiers), adverse-event-term
 *   (one named event, such as neutropenia or a treatment-related death: the label says which), and treatment
 *   stopped, interrupted or reduced because of adverse events. The two are never pooled: "any grade 3 adverse event"
 *   and "grade 3 neutropenia" answer different questions.
 */
export const CANONICAL_ENDPOINTS = [
  "os", "pfs", "rpfs", "pfs2", "dfs", "idfs", "ddfs", "efs", "rfs", "drfs", "lrfs", "mfs", "dmfs", "bcrfs", "ffs", "css",
  "ttp", "ttr", "ttf", "tfst", "dor",
  "pcr", "mpr", "rcb", "orr", "cr", "dcr", "cbr", "bor",
  "recurrence", "local-recurrence", "distant-metastasis", "cancer-incidence",
  "all-cause-mortality", "cancer-mortality", "other-cause-mortality",
  "dlt", "adverse-events", "adverse-event-term", "ae-discontinuation", "ae-dose-interruption", "ae-dose-reduction",
  "fact-p-total", // FACT-P total score, excluding individual subscales.
  "qlq-c30-global-health", // QLQ-C30 global health status or quality of life, excluding the summary score.
  "qlq-c30-physical-functioning", // QLQ-C30 physical functioning, excluding other instruments.
  "qlq-c30-emotional-functioning", // QLQ-C30 emotional functioning, excluding other instruments.
  "qlq-c30-role-functioning", // QLQ-C30 role functioning, excluding other instruments.
  "qlq-c30-social-functioning", // QLQ-C30 social functioning, excluding other instruments.
  "qlq-c30-pain", // QLQ-C30 pain scale, excluding time to deterioration.
  "qlq-c30-fatigue", // QLQ-C30 fatigue scale, excluding time to deterioration.
  "epic-26-bowel", // EPIC-26 bowel domain, excluding isolated bowel symptoms.
  "epic-26-sexual", // EPIC-26 sexual domain, excluding individual sexual symptoms.
  "epic-26-hormonal", // EPIC-26 hormonal domain, excluding individual hormonal symptoms.
  "epic-26-urinary-incontinence", // EPIC-26 urinary incontinence, excluding irritation or obstruction.
  "epic-26-urinary-irritation-obstruction", // EPIC-26 urinary irritation or obstruction, excluding incontinence.
  "ctdna-detection", // Presence of circulating tumour DNA, excluding its fraction and detection of relapse.
  "ctdna-clearance", // Clearance of circulating tumour DNA, excluding a single negative result.
  "mrd-negativity", // Undetectable minimal or measurable residual disease, excluding a fall in its level.
  "tmb", // Tumour mutation burden, excluding associations with response and individual mutations.
  "msi-high", // High microsatellite instability, excluding a composite with mismatch repair deficiency.
  "treatment-duration", // Time on treatment, excluding time to treatment failure.
  "treatment-completion", // Completion of treatment, excluding individual cycles or follow-up visits.
  "treatment-discontinuation", // Stopping treatment without a specified cause, excluding stops attributed to toxicity.
  "dose-reduction", // Dose reduction without a specified cause, excluding reductions attributed to toxicity.
  "relative-dose-intensity", // Delivered dose intensity relative to plan, excluding absolute dose intensity.
  "subsequent-anticancer-therapy", // Receipt of later anticancer treatment, excluding time to that treatment.
  "subsequent-systemic-therapy", // Receipt of later systemic therapy, excluding local treatment.
  "chemotherapy-receipt", // Receipt of chemotherapy, excluding a recommendation or offer.
  "radiotherapy-receipt", // Receipt of radiotherapy, excluding a recommendation or offer.
] as const;

/**
 * Words in an endpoint label that qualify the outcome without changing which outcome it is. Each is read from the
 * label as printed, so a label that does not say "confirmed" never gets it.
 */
export const ENDPOINT_MODIFIERS = [
  "confirmed", "investigator-assessed", "centrally-assessed", "restricted-mean",
  "any-grade", "serious", "treatment-related", "treatment-emergent", "immune-mediated", "any-cause",
] as const;

/**
 * A group as the results name it, and what is known about it for certain. Nothing here is guessed: a group is linked to
 * a designed arm only when its label is that arm's name, and to a biomarker only when its label begins with the
 * biomarker's name. Where a link cannot be made safely the paper's `review` list says so.
 */
/** What formed a stratum that was measured or observed rather than assigned. */
export const GROUP_CHARACTERISTICS = [
  "biomarker", "stage", "histology", "subtype", "age", "sex", "performance-status", "prior-treatment", "treatment-received",
  "response", "outcome", "other",
] as const;

export const GroupSchema = z.strictObject({
  /** As the paper names it. */
  label,
  /** How the group was formed, when every comparison that uses it agrees. Arms are assigned; strata are measured or observed. */
  basis: groupBasis.optional(),
  /**
   * The designed arm this group is, by exact name: in the paper's own `studyDesign.arms` ("paper") or in a linked
   * trial's arms (the trial's id). The arm holds the group's designed size and regimen, so neither is copied here.
   */
  arm: z.strictObject({
    /** "paper" for the paper's `studyDesign.arms`, a trial's id for its `arms`, or "article" for an arm the article names but no record holds. */
    record: label,
    name: label,
    /** "name" when the label is the arm's name; "review" when someone read the paper and said so, in `src/data/paper-result-reviews`. */
    by: z.enum(["name", "review"]),
  }).optional(),
  /** Another group in this paper that a reviewer found is the same group under another label: a key into `groups`. */
  sameAs: registryKey.optional(),
  /** What kind of characteristic formed a measured stratum, as a reviewer read it. */
  characteristic: z.enum(GROUP_CHARACTERISTICS).optional(),
  /** The corpus drugs the arm's regimen links, in regimen order. Only from a linked arm. */
  drugIds: z.array(entityId).min(1).optional(),
  /** The biomarker that formed the group: a key into `biomarkers`. */
  biomarker: registryKey.optional(),
});
export const EndpointSchema = z.strictObject({
  label,
  /** The paper's own definition: "ypT0/is ypN0", "from randomization to recurrence or death". */
  definition: label.optional(),
  type: z.enum(["clinical", "surrogate", "patient-reported", "safety", "biomarker"]).optional(),
  canonical: z.enum(CANONICAL_ENDPOINTS).optional(),
  /** What the label says about the outcome beyond its id: who assessed it, its grade, its attribution. */
  modifiers: z.array(z.enum(ENDPOINT_MODIFIERS)).min(1).optional(),
  /** For adverse events: the grades the label names ("grade 3 or higher" is minimum 3). */
  grade: adverseEventGrade.optional(),
  /**
   * The rest of the label after the outcome, as printed: a grouping ("by PD-L1 status"), an analysis ("adjusted for
   * crossover") or a population ("in the tissue-only group"). The outcome is still the id; this says what slice of it.
   */
  scope: label.optional(),
  /** The `name` of the matching entry in the paper's own `endpoints` list. */
  paperEndpoint: label.optional(),
  /** "label" when the id was read off the label; "review" when someone read the paper, given with or without an id (none fits). */
  idFrom: z.enum(["label", "review"]).optional(),
}).refine(e => e.canonical === undefined || e.idFrom !== undefined, "Say where a canonical id came from")
  .refine(e => e.idFrom !== "label" || e.canonical !== undefined, "An id read off the label is an id")
  .refine(e => e.canonical !== undefined || (e.modifiers === undefined && e.grade === undefined && e.scope === undefined), "Modifiers, grade and scope qualify a canonical endpoint")
  .refine(e => e.grade === undefined || ["adverse-events", "adverse-event-term", "ae-discontinuation", "ae-dose-interruption", "ae-dose-reduction"].includes(e.canonical!), "Only an adverse-event endpoint has a grade");
/** A population as this paper words it. `cohort` on a result names the shared reasoning cohort instead. */
export const PopulationSchema = z.strictObject({
  label,
  /** The `name` of the matching entry in the paper's own `cohorts` list. */
  paperCohort: label.optional(),
});
export const BiomarkerSchema = z.strictObject({
  /** The `name` of the paper's `biomarkerDefinitions` entry. */
  name: label,
});

const registry = <T extends z.ZodType>(entry: T) => z.record(registryKey, entry);

/**
 * What the migration could not settle and a reader should check against the paper. Each issue is a question, never an
 * answer: the registries stay as the results name them until someone decides.
 * - arm-not-matched: an assigned group whose label is no designed arm's name. `candidates` are the arms it may be.
 * - possibly-same-group: two labels that may name one arm; `keys` holds both.
 * - arms-not-recorded: the paper compares assigned groups but neither it nor a linked trial records its arms.
 * - trial-arms-unmatched: a linked trial whose arms no label names, which may mean the wrong trial is linked.
 * - characteristic-not-linked: a group formed by a measured characteristic (a biomarker, a stage, an age) whose label
 *   begins with no biomarker the paper names. `candidates` holds biomarker names it contains but does not begin with.
 * - endpoint-label-mixed: an endpoint label that also carries a grouping or a second endpoint, so no id was given.
 */
export const REVIEW_ISSUES = [
  "arm-not-matched", "possibly-same-group", "arms-not-recorded", "trial-arms-unmatched", "characteristic-not-linked", "endpoint-label-mixed",
] as const;
export const ReviewSchema = z.strictObject({
  issue: z.enum(REVIEW_ISSUES),
  /** Registry keys the issue is about. */
  keys: z.array(registryKey).min(1).optional(),
  /** Arm names, trial ids or biomarker names the reader should compare with. */
  candidates: z.array(label).min(1).optional(),
});

/**
 * What a reader decided about one paper's open questions, with the paper's words as evidence. One file per paper in
 * `src/data/paper-result-reviews/<pmid>.json`; the migration applies it. Keys are labels exactly as the results use
 * them. "unsure" leaves the question open, which is always allowed.
 */
const reviewEvidence = label.max(600);
export const PaperReviewSchema = z.strictObject({
  pmid: z.string().regex(/^\d+$/),
  /** The model or person who read the paper. */
  reviewedBy: label,
  groups: z.record(label, z.strictObject({
    decision: z.enum(["arm", "same-as", "not-an-arm", "characteristic", "unsure"]),
    /** For "arm": "paper", a trial id the paper links, or "article"; and the arm's name in that record, or as the article prints it. */
    record: label.optional(),
    arm: label.optional(),
    /** For "same-as": the other label, which must be a group in the same paper. */
    sameAs: label.optional(),
    /** For an arm the article names but no record holds: the corpus drugs it gave. */
    drugIds: z.array(entityId).min(1).optional(),
    /** For "characteristic": what formed the stratum, and the biomarker's name when it was one. */
    characteristic: z.enum(GROUP_CHARACTERISTICS).optional(),
    biomarker: label.optional(),
    /** The article's words that show it, verbatim. */
    evidence: reviewEvidence.optional(),
    note: label.optional(),
  })
    .refine(g => g.decision !== "arm" || (g.record !== undefined && g.arm !== undefined && g.evidence !== undefined), "An arm names its record, its name and the evidence")
    .refine(g => g.decision !== "same-as" || (g.sameAs !== undefined && g.evidence !== undefined), "Same-as names the other label and the evidence")
    .refine(g => g.decision !== "characteristic" || g.characteristic !== undefined, "Name the characteristic")
    .refine(g => g.biomarker === undefined || g.characteristic === "biomarker", "Only a biomarker stratum names a biomarker")
    .refine(g => g.drugIds === undefined || g.record === "article", "Drugs come from the arm record unless the article alone names the arm")
    .refine(g => g.decision !== "unsure" || g.note !== undefined, "Say what is unclear")).optional(),
  endpoints: z.record(label, z.strictObject({
    decision: z.enum(["canonical", "none", "unsure"]),
    canonical: z.enum(CANONICAL_ENDPOINTS).optional(),
    evidence: reviewEvidence.optional(),
    note: label.optional(),
  })
    .refine(e => (e.decision === "canonical") === (e.canonical !== undefined), "A canonical decision names the id, and only it does")
    .refine(e => e.decision !== "canonical" || e.evidence !== undefined, "A canonical id needs the article's definition as evidence")
    .refine(e => e.decision !== "unsure" || e.note !== undefined, "Say what is unclear")).optional(),
});
export type PaperReview = z.infer<typeof PaperReviewSchema>;

/** All of one paper's results, with the names they share. */
export const PaperResultsV2Schema = z.strictObject({
  groups: registry(GroupSchema),
  endpoints: registry(EndpointSchema),
  populations: registry(PopulationSchema),
  biomarkers: registry(BiomarkerSchema),
  results: z.array(PaperResultV2Schema).min(1),
  review: z.array(ReviewSchema).min(1).optional(),
}).superRefine((doc, ctx) => {
  const ids = new Set<string>();
  doc.results.forEach((r, i) => {
    if (ids.has(r.id)) ctx.addIssue({ code: "custom", path: ["results", i, "id"], message: `Duplicate result id ${r.id}` });
    ids.add(r.id);
    for (const [path, registryName, key] of registryRefs(r)) {
      if (!(key in doc[registryName])) ctx.addIssue({ code: "custom", path: ["results", i, ...path], message: `${key} is not in ${registryName}` });
    }
  });
  for (const [key, g] of Object.entries(doc.groups)) {
    if (g.biomarker && !(g.biomarker in doc.biomarkers)) ctx.addIssue({ code: "custom", path: ["groups", key, "biomarker"], message: `${g.biomarker} is not in biomarkers` });
    if (g.sameAs && (!(g.sameAs in doc.groups) || g.sameAs === key)) ctx.addIssue({ code: "custom", path: ["groups", key, "sameAs"], message: `${g.sameAs} is not another group` });
  }
  (doc.review ?? []).forEach((item, i) => {
    for (const key of item.keys ?? []) {
      if (!(key in doc.groups) && !(key in doc.endpoints)) ctx.addIssue({ code: "custom", path: ["review", i, "keys"], message: `${key} is not in groups or endpoints` });
    }
  });
});
export type PaperResultsV2 = z.infer<typeof PaperResultsV2Schema>;

type RegistryName = "groups" | "endpoints" | "populations" | "biomarkers";
const GROUP_REF_KEYS = new Set(["group", "reference", "containedIn"]);

/** Every registry key a result refers to, with its path. */
export function registryRefs(result: PaperResultV2): [(string | number)[], RegistryName, string][] {
  const out: [(string | number)[], RegistryName, string][] = [];
  if (result.endpoint) out.push([["endpoint"], "endpoints", result.endpoint]);
  if (result.population) out.push([["population"], "populations", result.population]);
  if (result.marker?.biomarker) out.push([["marker", "biomarker"], "biomarkers", result.marker.biomarker]);
  const walk = (v: unknown, path: (string | number)[]) => {
    if (Array.isArray(v)) v.forEach((x, i) => walk(x, [...path, i]));
    else if (v && typeof v === "object") {
      for (const [k, x] of Object.entries(v)) {
        if (k === "source" || k === "context" || k === "contextHeader" || k === "conflict" || k === "marker") continue;
        if (typeof x === "string" && GROUP_REF_KEYS.has(k)) {
          if (x !== "not-stated") out.push([[...path, k], "groups", x]);
        } else if (k === "strata" && Array.isArray(x)) x.forEach((s, i) => out.push([[...path, k, i], "groups", s as string]));
        else walk(x, [...path, k]);
      }
    }
  };
  walk(result, []);
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Numbers and their sources

/** Every number a result asserts: everything but its anchors and the levels of its intervals. */
export function resultNumbersV2(value: unknown, out: number[] = []): number[] {
  if (typeof value === "number") out.push(value);
  else if (Array.isArray(value)) value.forEach(v => resultNumbersV2(v, out));
  else if (value && typeof value === "object") {
    for (const [key, v] of Object.entries(value)) if (key !== "source" && key !== "context" && key !== "contextHeader" && key !== "conflict" && key !== "level") resultNumbersV2(v, out);
  }
  return out;
}

/**
 * The numbers printed in a text, whole: "0.0150" is 0.015, but "238" is not 38 and "0.56" is not 0.5. Read after
 * `numericText`, so "0·56", "1,047", "7.1 × 10^-3" and "six" are found as numbers.
 */
export function printedNumbers(text: string, decimalSeparator?: ","): Set<number> {
  // A comma after a decimal is a list, not a thousands separator: "95% CI=0.1711,468.249" is two numbers.
  const listed = decimalSeparator === "," ? text : text.replace(/(\d\.\d+),(?=\d)/g, "$1, ");
  return new Set((numericText(listed, decimalSeparator).match(/\d+(?:\.\d+)?(?:e-?\d+)?/g) ?? []).map(Number));
}

/** The numbers a version 2 result asserts that its source and context do not print as whole numbers. A sign is not required to be printed. */
export function unsourcedNumbersV2(result: PaperResultV2): number[] {
  const quoted = [result.source.text, result.context?.text, result.contextHeader?.text].filter(Boolean).join(" ");
  const printed = printedNumbers(quoted, result.source.decimalSeparator);
  return resultNumbersV2(result).filter(n => !printed.has(Math.abs(n)));
}
