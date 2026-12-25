import { z } from "zod";
import { timeVaryingRatioModel } from "./effect-time";

export { effectTimeText, timeVaryingRatioModel, type EffectTime } from "./effect-time";

const label = z.string().min(1);
const entityId = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "ids are kebab-case");
const probability = z.number().min(0).max(1);
const percent = z.number().min(0).max(100);
const count = z.number().int().nonnegative();
const notReached = z.literal("not-reached");
const notEstimable = z.literal("not-estimable");

/**
 * The result verbatim. Every number must appear here or in a quoted context.
 * `location` names where in the article the text sits when that is not plain prose: "Table 2", "Figure 3 legend",
 * "Supplementary Table S4". A result read from a figure's bars or curves, not its printed numbers, has no source.
 */
const source = z.strictObject({
  section: z.enum(["abstract", "full-text"]),
  location: label.optional(),
  /** Direct citation when a linked source document reports the result. */
  url: z.httpUrl().optional(),
  /** Set when the cited source prints decimals with a comma, such as 117,88. */
  decimalSeparator: z.literal(",").optional(),
  /** Verbatim arm headings for a detached table row, with pipes between columns and empty cells preserved. */
  tableHeader: label.max(700).optional(),
  /** Up to 700 characters of prose; a table row block may run to 4,000 when `location` names the table. */
  text: label.max(4000),
}).refine(s => s.text.length <= 700 || s.location !== undefined, "Text over 700 characters must name its table in location");

/**
 * Trust tier for an extracted publication result:
 * - "checked" (or omitted on audited legacy rows): eligible to feed evidence grades, clinical verdicts, and Lean certificates.
 * - "quoted": display-only with verbatim quote and visible disclaimer; strictly excluded from grades, verdicts, eligibility, and Lean inputs.
 * - "inferred" / "rejected": excluded from reasoning and never treated as checked evidence.
 */
export const RESULT_TRUST_TIERS = ["checked", "quoted", "inferred", "rejected"] as const;
export const ResultTrustSchema = z.enum(RESULT_TRUST_TIERS);
export type ResultTrust = z.infer<typeof ResultTrustSchema>;

/** Resolved trust tier of a paper result; audited legacy rows without an explicit `trust` field default to `"checked"`. */
export function resultTrustOf(result: { trust?: unknown } | null | undefined): ResultTrust {
  const t = result?.trust;
  return t === "checked" || t === "quoted" || t === "inferred" || t === "rejected" ? t : "checked";
}

/** True only when a result is `"checked"` (or an audited legacy row) and allowed to feed grades, verdicts, and Lean inputs. */
export function isReasoningEligibleResult(result: { trust?: unknown } | null | undefined): boolean {
  return resultTrustOf(result) === "checked";
}

/** True when a result is display-only `"quoted"` and must carry a visible disclaimer and stay out of reasoning sinks. */
export function isQuotedDisplayOnlyResult(result: { trust?: unknown } | null | undefined): boolean {
  return resultTrustOf(result) === "quoted";
}

const quotedSource = {
  source,
  /** Optional trust tier; `"quoted"` marks display-only results excluded from grades, verdicts, eligibility, and Lean inputs. */
  trust: ResultTrustSchema.optional(),
  /** A separately checked run of column headings, even when the result itself is in prose. */
  contextHeader: z.strictObject({
    location: label.regex(/^(?:extended\s+data\s+)?table\s+\d+[a-z]?\b/i, "Name the numbered table"),
    text: label.max(700).regex(/[^|\s]/, "Quote the header cells"),
  }).optional(),
};

/**
 * A second verbatim span for the numbers that describe the analysis rather than the result: follow-up, doses, the
 * model's candidate predictors, how many tests were run. Often in the methods, not beside the result.
 */
const context = z.strictObject({ location: label.optional(), text: label.max(700) });

/**
 * Where the same publication prints a different value for this result: the abstract and a table, or the text and a
 * figure legend. The result keeps one reading; this keeps the other, verbatim, so the disagreement is not silently
 * resolved. Numbers here are not checked against `source`.
 */
const sourceConflict = z.strictObject({
  text: label.max(700),
  location: label,
  note: label,
});

/**
 * How the compared groups were formed. This decides what a result can show:
 * - assigned-treatment: randomized or allocated therapy. Tests whether a treatment works.
 * - assigned-strategy: allocation to a strategy, such as an invitation to screening or ctDNA-guided therapy. Tests the assigned strategy.
 * - received-treatment: therapy chosen in routine care, as in registries and real-world cohorts. Confounded by why each patient got it.
 * - measured-characteristic: a biomarker, subtype or immune response measured in the patients. Shows association, not benefit from treatment.
 * - observed-outcome: groups defined by an outcome seen later, such as pCR at surgery. Describes patients after the fact.
 * - repeated-measurement: the same patients, animals or samples measured more than once, at different times or by different methods. Paired, so it shows change within units.
 * - single-group: one group and no comparison, as in a single-arm trial's response rate. Shows what happened, not what caused it.
 */
export const GROUP_BASES = [
  "assigned-treatment", "assigned-strategy", "received-treatment", "measured-characteristic", "observed-outcome",
  "repeated-measurement", "single-group",
] as const;
const groupBasis = z.enum(GROUP_BASES);

/** The role the authors gave the analysis. Only set when the publication states it. */
const analysis = z.enum(["primary", "co-primary", "secondary", "exploratory", "post-hoc", "interim"]);

/** Which patients the analysis counts, when the publication names the set. */
export const analysisSet = z.enum(["intention-to-treat", "modified-intention-to-treat", "per-protocol", "as-treated", "safety", "evaluable"]);

/**
 * What one observation is. Results default to patients; preclinical and molecular papers count other things, and a
 * proportion of mice, peptides or one-megabase segments is not a proportion of patients.
 */
export const ANALYSIS_UNITS = ["patients", "studies", "stakeholders", "tumours", "lesions", "specimens", "animals", "cell-lines", "cells", "clones", "variants", "peptides", "donors", "cell-products", "genomic-segments", "features", "regions", "spots", "tissue-area"] as const;
const unit = z.enum(ANALYSIS_UNITS);

/** Spatial tissue compartments when a pathology or spatial-omics marker is measured separately by region. */
export const SPATIAL_COMPARTMENTS = [
  "tumour", "stroma", "total-tumour", "invasive-margin",
  "cancer-core", "cancer-border", "stroma-border", "stroma-core", "whole-image",
] as const;
const spatialCompartment = z.enum(SPATIAL_COMPARTMENTS);

/** Who scored or read a pathology or biomarker assessment: central laboratory or study pathologist, local site, or automated software. */
export const ASSESSMENT_READERS = ["central", "local", "automated"] as const;
const assessmentReader = z.enum(ASSESSMENT_READERS);

/** Links a result back to its biomarker definition, spatial tissue compartment and assessment reader. */
const assayContext = {
  /** Name of the matching entry in `biomarkerDefinitions` whose assay, specimen, timepoint and cutoff produced this result. */
  biomarker: label.optional(),
  /** Spatial tissue compartment in which the marker was measured. */
  compartment: spatialCompartment.optional(),
  /** Whether the endpoint or biomarker read was central, local or automated. */
  reader: assessmentReader.optional(),
};

const interval = <T extends z.ZodType>(bound: T) => z.strictObject({
  /** Omitted when the publication does not state the level. */
  levelPercent: z.number().positive().lt(100).optional(),
  lower: z.number(),
  upper: bound,
});
const numericInterval = interval(z.number()).refine(ci => ci.lower <= ci.upper, "Reversed confidence interval");
/**
 * The scale an interval's bounds are printed on, when it differs from the scale of the estimate beside them.
 * "45.9%, 95% CI 0.38 to 0.54" is a percentage with proportion-scale bounds: `{ lower: 0.38, upper: 0.54, scale:
 * "proportion" }`. A proportion of 0.459 printed with "95% CI 38% to 54%" takes `scale: "percent"`. Absent means the
 * bounds are on the estimate's own scale. Bounds are kept as printed and never converted. Version 2 reads this as
 * `Interval.scale` (docs/proposals/paper-result-schema-v2-reconciled.md, "Interval scale").
 */
export const INTERVAL_SCALES = ["percent", "proportion"] as const;
const percentInterval = interval(percent).extend({ scale: z.enum(INTERVAL_SCALES).optional() })
  .refine(ci => ci.lower >= 0 && ci.lower <= ci.upper, "Invalid percent interval")
  .refine(ci => ci.scale !== "proportion" || ci.upper <= 1, "Proportion-scale bounds lie between 0 and 1");
const probabilityInterval = interval(probability).refine(ci => ci.lower >= 0 && ci.lower <= ci.upper, "Invalid probability interval");

const hypothesisTestFields = z.strictObject({
  /** Omit when the publication reports a false discovery rate or evaluates non-inferiority using a confidence bound. */
  pValue: probability.optional(),
  /** Preserve both the direction and inclusivity of a printed bound. */
  relation: z.enum(["equal", "less-than", "less-than-or-equal", "greater-than", "greater-than-or-equal"]).optional(),
  /** The prespecified significance boundary, when the publication states one. */
  prespecifiedAlpha: probability.optional(),
  sidedness: z.enum(["one-sided", "two-sided"]).optional(),
  /** The test as the publication names it: log-rank, Fisher's exact, Wilcoxon signed-rank, Cochran-Armitage. */
  test: label.optional(),
  /** The q-value or false discovery rate the publication gives beside the p-value, for results among many tests. */
  falseDiscoveryRate: probability.optional(),
  /** Whether the test checks superiority, non-inferiority or equivalence, when stated. */
  testType: z.enum(["superiority", "non-inferiority", "equivalence"]).optional(),
  /** Prespecified non-inferiority or equivalence margin, as printed (for example -1.9 for -1.9 percentage points). */
  margin: z.number().optional(),
  /** Scale of the non-inferiority or equivalence margin. */
  marginScale: z.enum(["percentage-points", "hazard-ratio", "odds-ratio", "risk-difference", "ratio", "difference"]).optional(),
});
export const pValueOperator = {
  equal: "=", "less-than": "<", "less-than-or-equal": "≤", "greater-than": ">", "greater-than-or-equal": "≥",
} as const satisfies Record<NonNullable<z.infer<typeof hypothesisTestFields>["relation"]>, string>;

const hasTestProbability = (test: z.infer<typeof hypothesisTestFields>) =>
  test.pValue !== undefined || test.falseDiscoveryRate !== undefined;
const hypothesisTest = hypothesisTestFields.refine(hasTestProbability, "A test needs a p-value or a false discovery rate");
const intervalHypothesisTest = hypothesisTestFields.refine(
  t => hasTestProbability(t) || (t.testType === "non-inferiority" && t.margin !== undefined && t.marginScale !== undefined),
  "A test needs a p-value, a false discovery rate, or a scaled non-inferiority margin",
);

/** CTCAE grade range for adverse-event endpoints, e.g. grade 3 or higher is { minimum: 3 }. */
const adverseEventGrade = z.strictObject({
  minimum: z.number().int().min(1).max(5),
  maximum: z.number().int().min(1).max(5).optional(),
}).refine(g => g.maximum === undefined || g.minimum <= g.maximum, "Reversed grade range");

/** Groups are the arms or categories compared within one population; a second population is a second result. */
const groups = <T extends z.ZodType<{ group: string }>>(group: T) => z.array(group).min(1)
  .refine(gs => new Set(gs.map(g => g.group)).size === gs.length, "Each group label must be distinct");

/** The single bound of a one-sided interval, in the unit of the figure it sits beside. The other side was not estimated. */
const confidenceBound = z.strictObject({ levelPercent: z.number().positive().lt(100).optional(), direction: z.enum(["lower", "upper"]), value: z.number() });

/**
 * A stated difference between two groups. Any part may be missing; a difference is never computed here.
 * `confidenceBound` is the single bound of a one-sided interval, as non-inferiority analyses print it ("97.5% one-sided
 * CI, -3.4% to infinity"), which a two-sided interval cannot hold without inventing the other end.
 */
const difference = z.strictObject({
  percentagePoints: z.number().optional(),
  confidenceInterval: numericInterval.optional(),
  confidenceBound: confidenceBound.optional(),
})
  .refine(d => d.percentagePoints !== undefined || d.confidenceInterval || d.confidenceBound, "A difference needs a value, an interval or a bound")
  .refine(d => !(d.confidenceInterval && d.confidenceBound), "Give a two-sided interval or a one-sided bound, not both");

/**
 * Which questionnaire a patient-reported result came from, and what counts as a real change on it. The same words,
 * "time to deterioration", mean different things at 10 points on FACT-P and at 2 points on a pain scale, and a lower
 * score is better on one and worse on the other.
 */
const patientReported = z.strictObject({
  /** The instrument as the publication names it: "FACT-P", "EORTC QLQ-C30", "BPI-SF", "IPSS". */
  instrument: label,
  /** Scale or domain within the instrument: "pain intensity", "urinary incontinence". */
  domain: label.optional(),
  /** Direction of the instrument's scale, omitted when the publication does not say. */
  higherIsBetter: z.boolean().optional(),
  /** The change the study counted as meaningful, in the instrument's points. */
  meaningfulChange: z.strictObject({ points: z.number().positive(), direction: z.enum(["deterioration", "improvement", "either"]) }).optional(),
});

/**
 * The subgroup a result is confined to, and how that subgroup was formed. A randomized comparison inside a biomarker
 * stratum keeps `groupBasis: "assigned-treatment"` for the arms and records the stratum here with its own basis, so
 * a reader can see that the stratum itself was not randomized.
 */
const subgroup = z.strictObject({
  definition: label,
  basis: groupBasis,
  /** Whether the publication says the subgroup was planned before the data were seen. */
  prespecified: z.boolean().optional(),
  /**
   * When membership of the subgroup was fixed relative to randomization: a stratum measured at baseline (PD-L1, MGMT,
   * residual disease before an adjuvant trial randomized) was formed before it; a class reached on treatment (pCR or
   * RCB after randomized neoadjuvant therapy, a response, the treatment actually received) after it. Arms compared
   * within a group formed after randomization are not protected by it, and a clock started before the group was formed
   * counts time in which membership was not yet possible (src/lib/reasoning `post-randomization`, `immortal-time`).
   */
  formedAt: z.enum(["before-randomization", "after-randomization"]).optional(),
  /**
   * The larger population this subgroup lies inside, when results are reported for both: PD-L1 CPS of 10 or more
   * inside CPS of 1 or more, patients enrolled in Asia inside the global trial. The two results share patients, so
   * agreement between them is not independent confirmation.
   */
  containedIn: label.optional(),
});

const timeUnit = z.enum(["days", "weeks", "months", "years"]);

/**
 * What a publication says about significance when it prints no p-value or false discovery rate: "p = ns",
 * "significantly higher" with no test given, "trended higher". Kept so the claim is not lost and not mistaken for a
 * tested result; a result with a `hypothesisTest` does not carry it.
 */
const statedSignificance = z.enum(["significant", "not-significant", "trend"]);

/**
 * What a biomarker association can show, given how the patients were treated. The same word, "predictive", is used
 * for a marker that is associated with response and for one that picks out who benefits from a treatment; only the
 * second needs a control arm.
 * - single-regimen-association: every patient had the same treatment, so the marker goes with outcome on that
 *   regimen. It cannot separate benefit from the treatment from a better course regardless of it.
 * - prognostic: associated with outcome whatever the treatment, supported by evidence on prognosis independent of treatment.
 * - predictive: the treatment's effect differs by marker, shown against a control arm with a test of interaction.
 */
const biomarkerRole = z.strictObject({
  /** The interpretation supported by the study design. */
  supports: z.enum(["single-regimen-association", "prognostic", "predictive"]),
  /** The word the publication uses for the marker, when it uses one of these. */
  describedAs: z.enum(["predictive", "prognostic", "associated"]).optional(),
  /** True when the publication itself says its design cannot show benefit from the treatment. */
  limitStated: z.boolean().optional(),
});

/**
 * A rate set beside one from outside the study: a historical control assumed when the trial was sized, or published
 * rates from other trials. Not a comparison within the study: patients, eras, regimens and definitions differ, so it
 * never shows that one treatment is better. Every number here must appear in the source or context text.
 */
const externalComparator = z.strictObject({
  /** What the outside figure is and where it comes from: "historical pCR with neoadjuvant chemotherapy alone". */
  description: label,
  /** How the outside comparator entered the study. */
  basis: z.enum(["assumed-in-design", "published-studies", "historical-cohort"]),
  /** The printed benchmark when given as one number. */
  value: z.number().optional(),
  /** The printed bounds when several outside estimates are summarized. */
  range: z.strictObject({ lower: z.number(), upper: z.number() }).refine(r => r.lower <= r.upper, "Reversed range").optional(),
  /** "percent", "months". */
  unit: label.optional(),
  /** The improvement over the comparator the study was designed to detect, in the comparator's unit. */
  targetDifference: z.number().optional(),
  /** The difference the publication states it observed, never computed here. */
  statedDifference: z.number().optional(),
  /** How the publication reads the comparison, as it says it. */
  authorsConclusion: z.enum(["better", "similar", "worse", "target-met", "target-not-met"]).optional(),
}).refine(c => c.value === undefined || c.range === undefined, "Give the comparator as one value or a range");

/** How long the patients or animals in this result were followed, as the publication states it. */
export const FollowUpSchema = z.strictObject({
  statistic: z.enum(["median", "mean", "minimum", "maximum"]),
  value: z.number().nonnegative(),
  unit: z.enum(["days", "weeks", "months", "years"]),
  spread: z.discriminatedUnion("type", [
    z.strictObject({ type: z.enum(["iqr", "range", "confidence-interval"]), lower: z.number().nonnegative(), upper: z.number().nonnegative() }),
    z.strictObject({ type: z.literal("sd"), value: z.number().nonnegative() }),
  ]).optional(),
  /** reverse-kaplan-meier counts censoring as the event; survivors-only follows only those still alive. */
  method: z.enum(["reverse-kaplan-meier", "survivors-only", "all-patients", "not-stated"]).optional(),
});

/** How many comparisons this result was one of, how many were selected for reporting, and whether it was adjusted. */
const multiplicity = z.strictObject({
  tests: z.number().int().positive().optional(),
  adjusted: z.boolean(),
  method: label.optional(),
  /** How many comparisons met the reporting criterion out of `tests`. */
  reported: count.optional(),
  /** Criterion used to select reported findings from the family of tests. */
  selectionRule: label.optional(),
  /** Conservative cutoff used instead of formal multiplicity adjustment, as printed. */
  threshold: label.optional(),
});

/** Endpoint maturity when a time-to-event analysis is interim or lacks the planned number of events. */
const maturity = z.strictObject({
  eventsObserved: count.optional(),
  eventsPlanned: count.optional(),
  final: z.boolean().optional(),
  note: label.optional(),
}).refine(m => Object.values(m).some(v => v !== undefined), "State at least one maturity detail");

/**
 * Comparability, adjustment, co-intervention, clustering and confounding context for a result, as stated in the
 * publication.
 */
export const comparisonContext = z.strictObject({
  comparatorKind: z.enum(["concurrent-randomized", "concurrent-nonrandomized", "historical", "mixed-era", "external"]).optional(),
  adjustment: z.strictObject({
    status: z.enum(["adjusted", "matched", "weighted", "unadjusted"]),
    method: label.optional(),
    covariates: z.array(label).min(1).optional(),
    balance: label.optional(),
  }).optional(),
  coInterventions: z.array(z.strictObject({
    phase: z.enum(["neoadjuvant", "adjuvant", "concurrent", "subsequent"]).optional(),
    group: label,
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
  clustering: z.strictObject({
    clusterUnit: unit,
    nClusters: count.optional(),
  }).optional(),
  robustness: z.array(z.strictObject({
    method: z.enum(["leave-k-out", "bootstrap", "permutation", "sensitivity-subset"]),
    iterations: z.number().int().positive().optional(),
    note: label.optional(),
  })).min(1).optional(),
}).refine(c => Object.values(c).some(v => v !== undefined), "State at least one comparison context detail");

/** What a laboratory group received: agent, dose, route and schedule as printed. */
const intervention = z.strictObject({ group: label.optional(), agent: label, dose: label.optional(), route: label.optional(), schedule: label.optional() });

/** For laboratory results: how many independent units stand behind each value. */
const replicates = z.strictObject({
  biological: z.number().int().positive().optional(),
  technical: z.number().int().positive().optional(),
  independentExperiments: z.number().int().positive().optional(),
}).refine(r => Object.values(r).some(v => v !== undefined), "Name at least one kind of replicate");

/** When observations are nested inside higher-level units (such as spatial features from 14 patients), records the clustering so pseudoreplication is visible. */
const clustering = z.strictObject({
  /** The higher-level unit observations are nested within. */
  within: unit,
  /** Number of independent higher-level units, as stated in the publication. */
  count: z.number().int().positive(),
  /** Whether the statistical analysis accounted for the clustering (for example with random effects or patient-level aggregation). */
  accountedFor: z.boolean().optional(),
});

/** How a model or association was validated: on the data that built it, cross-validated, bootstrapped, held-out, or in an external cohort. */
const validation = z.enum(["apparent", "cross-validated", "bootstrap", "held-out", "external"]);

/** The regression or longitudinal model behind an estimate or test, and the covariates the publication lists for it. */
const duration = z.strictObject({ value: z.number().positive(), unit: timeUnit });
/** See `effectTime` on a relative effect. A moment, or a stretch of follow-up open at either end. */
const effectTime = z.union([
  z.strictObject({ at: duration }),
  z.strictObject({ from: duration.optional(), until: duration.optional() })
    .refine(p => p.from !== undefined || p.until !== undefined, "A period needs a start or an end")
    .refine(p => !p.from || !p.until || p.from.unit !== p.until.unit || p.from.value < p.until.value, "A period ends after it starts"),
]);
const regressionModel = z.strictObject({
  /** Statistical model family. */
  type: z.enum(["cox", "logistic", "fine-gray", "linear", "longitudinal", "other"]),
  /** Specific model name when `type` is "other" or a named variant, such as "constrained longitudinal data analysis" or "Bayesian logistic regression". */
  name: label.optional(),
  selection: z.enum(["prespecified", "stepwise", "lasso", "other"]).optional(),
  covariates: z.array(label).min(1).optional(),
  stratifiedBy: z.array(label).min(1).optional(),
  /** Interaction terms included in the model, as stated: "BRCA1/2 mutation status by treatment arm". */
  interactionTerms: z.array(label).min(1).optional(),
});

/** Experimental perturbation applied to test causality or specificity: knockout, knockdown, depletion, rescue or overexpression. */
const perturbation = z.strictObject({
  group: label.optional(),
  target: label,
  method: z.enum(["antibody-depletion", "neutralizing-antibody", "crispr-knockout", "sirna-knockdown", "shrna-knockdown", "overexpression", "reconstitution", "pharmacological-inhibition", "rescue", "gene-editing", "other"]),
  role: z.enum(["loss-of-function", "gain-of-function", "rescue", "specificity-control"]).optional(),
  detail: label.optional(),
});

/**
 * When the clock starts for a time-to-event result or a landmark rate. KEYNOTE-522 counts event-free survival from
 * randomization, before eight months of neoadjuvant treatment; CREATE-X counts from enrolment after surgery. A 3-year
 * rate from one origin is not a 3-year rate from the other, and an argument that moves a number between them must say so
 * (src/lib/reasoning).
 */
export const TIME_ORIGINS = [
  "randomization", "registration", "surgery", "start-of-neoadjuvant-therapy", "end-of-neoadjuvant-therapy", "start-of-adjuvant-therapy", "diagnosis",
  "sample-collection", "not-stated",
  // SINS counts from treatment initiation. The Dutch topical trial describes post-treatment follow-up.
  "start-of-treatment", "post-treatment",
  // Duration of response can start at the first documented complete or partial response.
  "first-response",
  // AMETHISTA (PMID 39874903) measures post-progression survival from first disease progression.
  "first-progression",
  // Gallbladder polyp follow-up starts with the scan, before any cancer diagnosis.
  "index-ultrasound",
  // I-SPY 2 measures recurrence from treatment consent (PMID 40849380).
  "treatment-consent",
  // HD18/HD21 (PMID 42379221) start the PFS landmark models at PET-2.
  "pet-after-two-cycles",
  // Population risk starting at age zero and post-sequencing survival use distinct clocks.
  // An age cutoff alone does not identify the lower bound of a conditional risk.
  "birth", "sequencing",
] as const;

const clinical = {
  /**
   * A stable name other records cite this result by, unique across every batch: trial or study, endpoint, population,
   * as `keynote-522-efs-36m-itt`. Set where an argument (src/data/reasoning) cites the result.
   */
  id: entityId.optional(),
  timeOrigin: z.enum(TIME_ORIGINS).optional(),
  /**
   * The patients the result counts, named so two results drawn from the same people are recognisable
   * (`keynote-522-itt`, `keynote-522-residual-disease`). The cohort registry in src/data/reasoning says which cohort
   * lies inside which; results from one cohort are not independent confirmation of each other.
   */
  cohort: entityId.optional(),
  /** The id of an earlier result for the same comparison that this later data cut replaces. */
  supersedes: entityId.optional(),
  endpoint: label,
  /** The publication's own definition, when it states one: "ypT0/is ypN0", "RECIST 1.1", "from randomization to recurrence or death". */
  endpointDefinition: label.optional(),
  /** Whether the endpoint is a clinical outcome, a surrogate (such as pCR for survival), a patient-reported outcome, a safety endpoint or a biomarker readout. */
  endpointType: z.enum(["clinical", "surrogate", "patient-reported", "safety", "biomarker"]).optional(),
  population: label,
  analysisUnit: unit.optional(),
  clustering: clustering.optional(),
  groupBasis,
  /** How a racial, ethnic or ancestry grouping was determined, when the result groups patients by one. Keeps social categories apart from genetic ancestry. */
  groupAscertainment: z.enum(["self-reported", "genetic-ancestry", "medical-record", "not-stated"]).optional(),
  subgroup: subgroup.optional(),
  analysis: analysis.optional(),
  analysisSet: analysisSet.optional(),
  /**
   * How the comparison was estimated, when it departs from analysing people as randomized: a per-protocol estimate, or
   * a model that re-weights or re-times the people who crossed over (inverse probability of censoring weights, a
   * rank-preserving structural failure time model, a two-stage estimator). A crossover-adjusted estimate answers what
   * would have happened without crossover, under the model's assumptions; it is not the randomized comparison.
   */
  analysisMethod: z.enum(["itt", "per-protocol", "ipcw", "rpsft", "two-stage"]).optional(),
  validation: validation.optional(),
  hypothesisTest: hypothesisTest.optional(),
  /** How many patients (or units) this result analysed, when it is not the whole population label. */
  nAnalysed: count.optional(),
  /** Number of outcome events standing behind the estimate, when stated. */
  nEvents: count.optional(),
  followUp: FollowUpSchema.optional(),
  maturity: maturity.optional(),
  multiplicity: multiplicity.optional(),
  /** The questionnaire, domain and meaningful-change threshold behind a patient-reported result. */
  patientReported: patientReported.optional(),
  /** How missing outcomes were handled, as stated: "patients without surgery counted as non-responders". */
  missingData: label.optional(),
  comparisonContext: comparisonContext.optional(),
  intervention: z.array(intervention).min(1).optional(),
  replicates: replicates.optional(),
  ...assayContext,
  perturbation: z.array(perturbation).min(1).optional(),
  ...quotedSource,
  context: context.optional(),
  sourceConflict: sourceConflict.optional(),
  /** The authors’ significance wording when a numeric test result is unavailable. */
  statedSignificance: statedSignificance.optional(),
  /** The interpretation the design supports for a marker. */
  biomarkerRole: biomarkerRole.optional(),
  /** An outside benchmark and its origin. */
  externalComparator: externalComparator.optional(),
};
const proportion = {
  ...clinical,
  /** When the endpoint is measured: at surgery, before cycle two, by 12 months. */
  assessment: label,
  adverseEventGrade: adverseEventGrade.optional(),
};

/**
 * A single-group result has exactly one group. One group under another basis is one arm or stratum of a comparison
 * reported on its own, which keeps the basis that formed it.
 */
const groupCountMatchesBasis = (r: { groupBasis: string; groups?: unknown[] }) => !r.groups || r.groupBasis !== "single-group" || r.groups.length === 1;
const GROUP_COUNT_MESSAGE = "A single-group result has exactly one group";

/**
 * How a model or a threshold was built. `chosenOnEvaluationData` is true when the model, its predictors or its cutoff
 * were picked using the same patients it is then scored on, which makes its accuracy look better than it will be.
 */
const development = z.strictObject({
  selection: z.enum(["prespecified", "stepwise", "lasso", "elastic-net", "machine-learning", "other"]).optional(),
  candidatePredictors: z.number().int().positive().optional(),
  modelsCompared: z.number().int().positive().optional(),
  predictors: z.array(label).min(1).optional(),
  calibration: z.strictObject({ test: label, pValue: probability }).optional(),
  /** Number of resampling iterations (such as repeated random splits or bootstrap resamples), when stated. */
  resamples: z.number().int().positive().optional(),
  chosenOnEvaluationData: z.boolean().optional(),
});

/**
 * A summary of a continuous measure: the value with the spread the publication gives beside it. "observed" records
 * a measured value when the paper gives an individual observation or does not specify an averaging statistic. A range printed with
 * no central value ("1.6-fold to 6.4-fold") keeps the spread and omits both statistic and value.
 */
const continuousValue = z.strictObject({
  /** "model-estimate" is a figure a model produced rather than measured: a standardised risk per 1,000 people, a cost per person, quality-adjusted life-years. */
  statistic: z.enum(["mean", "median", "geometric-mean", "observed", "model-estimate"]).optional(),
  value: z.number().optional(),
  /** A value stated as a bound or an approximation: "more than 60%", "about 30%", "<5%". Omitted when the value is exact. */
  relation: z.enum(["approximately", "greater-than", "at-least", "less-than"]).optional(),
  /** For unsigned printed changes such as "decreased by 36%" where no minus sign appears in the source. */
  direction: z.enum(["increase", "decrease"]).optional(),
  spread: z.discriminatedUnion("type", [
    z.strictObject({ type: z.enum(["sd", "sem", "median-absolute-deviation"]), value: z.number().nonnegative() }),
    z.strictObject({ type: z.enum(["iqr", "range", "confidence-interval"]), lower: z.number(), upper: z.number() }).refine(s => s.lower <= s.upper, "Reversed spread"),
  ]).optional(),
})
  .refine(v => (v.statistic === undefined) === (v.value === undefined), "A value needs its statistic, and a statistic its value")
  .refine(v => v.value !== undefined || v.spread?.type === "range" || v.spread?.type === "iqr", "A summary without a value needs a printed range or interquartile range")
  .refine(v => v.relation === undefined || v.value !== undefined, "A bound qualifies a value");

/** Distinguish what was counted, estimated, stated or measured, and cite the document that reports it. */
/**
 * True when an interval marks its printed scale as the scale its estimate already has. The estimate beside it is a
 * proportion when its object holds `proportion`, `auroc` or `auprc`, and a percentage otherwise (a percent, a
 * percentage range, an estimated percent, or the share counts imply).
 */
function intervalScaleRepeats(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(intervalScaleRepeats);
  if (!value || typeof value !== "object") return false;
  const o = value as Record<string, unknown>;
  const estimate = [o.proportion, o.auroc, o.auprc].some(v => typeof v === "number") ? "proportion" : "percent";
  for (const key of ["confidenceInterval", "credibleInterval"]) {
    const ci = o[key] as { scale?: string } | undefined;
    if (ci?.scale === estimate) return true;
  }
  return Object.entries(o).some(([k, v]) => k !== "source" && k !== "context" && intervalScaleRepeats(v));
}

export const PaperResultSchema = z.discriminatedUnion("kind", [
  /** Both numerator and denominator are stated. */
  z.strictObject({
    kind: z.literal("observed-proportion"),
    ...proportion,
    groups: groups(z.strictObject({
      group: label,
      numerator: count,
      denominator: z.number().int().positive(),
      /** The percentage the publication prints beside the counts, kept as printed. Never computed from the counts. */
      percent: percent.optional(),
      confidenceInterval: percentInterval.optional(),
    }).refine(g => g.numerator <= g.denominator, "Numerator exceeds denominator")),
    difference: difference.optional(),
  }).refine(groupCountMatchesBasis, GROUP_COUNT_MESSAGE),
  /** A percentage stated without its counts. Never derived from counts, and counts are never derived from it. */
  z.strictObject({
    kind: z.literal("reported-percentage"),
    ...proportion,
    groups: groups(z.strictObject({
      group: label,
      percent: percent.optional(),
      /** A printed percentage range across replicate experiments or donors, such as 60 to 75%. Never collapsed to a midpoint. */
      percentRange: z.strictObject({ lower: percent, upper: percent }).refine(r => r.lower <= r.upper, "Reversed percent range").optional(),
      /** Stated count alongside a percentage when the denominator is not printed (for example "66.6% (n = 2)"). */
      numerator: count.optional(),
      denominator: z.number().int().positive().optional(),
      confidenceInterval: percentInterval.optional(),
    })
      .refine(g => (g.percent === undefined) !== (g.percentRange === undefined), "Give a printed percent or percentRange. For counts alone (even one of one), use observed-proportion without inferring a percentage.")
      .refine(g => g.numerator === undefined || g.denominator === undefined || g.numerator <= g.denominator, "Numerator exceeds denominator")),
    difference: difference.optional(),
  }).refine(groupCountMatchesBasis, GROUP_COUNT_MESSAGE),
  /** A proportion estimated by a model rather than counted, such as Bayesian pCR estimates in an adaptive trial. */
  z.strictObject({
    kind: z.literal("model-estimated-proportion"),
    ...proportion,
    method: label,
    groups: groups(z.strictObject({ group: label, estimatedPercent: percent, credibleInterval: percentInterval.optional() })),
    /** A posterior probability the publication states, such as the probability that the arm is superior in phase 3. */
    posteriorProbability: z.strictObject({ statement: label, probability }).optional(),
  }).refine(groupCountMatchesBasis, GROUP_COUNT_MESSAGE),
  /** Probability at a fixed time or with the time point unspecified: survival or event-free (usually Kaplan-Meier), or the cumulative incidence of an event. */
  z.strictObject({
    kind: z.literal("landmark-rate"),
    ...clinical,
    hypothesisTest: intervalHypothesisTest.optional(),
    /** Fixed landmark time, or "time-not-stated" when the publication reports Kaplan-Meier survival "during follow-up" with no fixed time point. */
    landmark: z.union([
      z.strictObject({ value: z.number().positive(), unit: timeUnit }),
      z.literal("time-not-stated"),
    ]),
    /**
     * What the percentages count. Absent means survival or event-free, as the kind says; "cumulative-incidence" is
     * the share who had the event by the landmark, which reads the opposite way round.
     */
    estimand: z.enum(["event-free", "cumulative-incidence"]).optional(),
    /**
     * Set when the landmark is an age, not a time since entry: a mutation carrier's risk of cancer by age 75. Without
     * it "75 years" reads as 75 years of follow-up.
     */
    timeScale: z.literal("attained-age").optional(),
    /** Events the analysis treated as competing with the one counted, as stated: "death without recurrence". */
    competingRisks: label.optional(),
    groups: groups(z.strictObject({
      group: label,
      /** Stated percentage for the estimand, or "not-estimable" when the publication prints NE. */
      percent: z.union([percent, z.literal("not-estimable")]).optional(),
      /** The same estimate where the publication prints a proportion (0.54) instead. Never converted from one to the other. */
      proportion: probability.optional(),
      /** In the unit the estimate is printed in: percent bounds beside a percentage, proportions beside a proportion. */
      confidenceInterval: z.union([percentInterval, probabilityInterval]).optional(),
      n: count.optional(),
    })
      .refine(g => (g.percent === undefined) !== (g.proportion === undefined), "Give the rate as a percent or as a proportion, as printed")
      .refine(g => g.percent !== "not-estimable" || g.confidenceInterval === undefined, "A not-estimable rate has no confidence interval")
      .refine(g => g.proportion === undefined || !g.confidenceInterval || g.confidenceInterval.upper <= 1 || ("scale" in g.confidenceInterval && g.confidenceInterval.scale === "percent"),
        "A proportion takes proportion bounds, unless they are printed as percents (scale: percent)")),
    difference: difference.optional(),
  })
    .refine(r => !r.hypothesisTest || hasTestProbability(r.hypothesisTest) || r.difference?.confidenceInterval || r.difference?.confidenceBound,
      "A non-inferiority margin without a p-value needs a confidence interval or bound on the difference")
    .refine(r => r.competingRisks === undefined || r.estimand === "cumulative-incidence", "Competing risks apply to a cumulative incidence")
    .refine(r => r.timeScale === undefined || (r.landmark !== "time-not-stated" && r.landmark.unit === "years"), "An attained age is a number of years")
    .refine(groupCountMatchesBasis, GROUP_COUNT_MESSAGE),
  /**
   * Median time to an event per group. "not-reached" when fewer than half the group had the event. "not-estimable"
   * preserves that distinct wording from the report. `estimator` is
   * "observed" when the median is the middle of a handful of individual times rather than a Kaplan-Meier estimate.
   */
  z.strictObject({
    kind: z.literal("median-time-to-event"),
    ...clinical,
    unit: timeUnit,
    estimator: z.enum(["kaplan-meier", "observed"]).optional(),
    groups: groups(z.strictObject({
      group: label,
      n: count.optional(),
      median: z.union([z.number().nonnegative(), notReached, notEstimable]),
      confidenceInterval: interval(z.union([z.number(), notReached, notEstimable]))
        .extend({ lower: z.union([z.number(), notEstimable]) }).optional(),
      range: z.strictObject({ lower: z.number().nonnegative(), upper: z.number().nonnegative() }).optional(),
      /** The quartiles printed around the median. A spread of the observed times, not an interval around the estimate. */
      interquartileRange: z.strictObject({ lower: z.number().nonnegative(), upper: z.number().nonnegative() })
        .refine(r => r.lower <= r.upper, "Reversed interquartile range").optional(),
    })),
  }).refine(groupCountMatchesBasis, GROUP_COUNT_MESSAGE),
  /**
   * Restricted mean time to an event: the average event-free time up to a fixed horizon, with the stated difference
   * between groups. Reported where hazards are not proportional and a hazard ratio misleads. A mean, so it is never
   * recorded as a median.
   */
  z.strictObject({
    kind: z.literal("restricted-mean-time"),
    ...clinical,
    /** The horizon the mean is restricted to (t-star), with its unit; group means use the same unit. */
    restriction: z.strictObject({ value: z.number().positive(), unit: timeUnit }),
    /** Set when the means are printed in a different unit from the horizon: a 5-year horizon with means in months. Never converted. */
    meanUnit: timeUnit.optional(),
    groups: groups(z.strictObject({ group: label, mean: z.number().nonnegative(), confidenceInterval: numericInterval.optional(), n: count.optional() })),
    difference: z.strictObject({ value: z.number(), confidenceInterval: numericInterval.optional() }).optional(),
  })
    .refine(r => (r.meanUnit !== undefined && r.meanUnit !== r.restriction.unit) || r.groups.every(g => g.mean <= r.restriction.value), "A restricted mean cannot exceed its horizon")
    .refine(groupCountMatchesBasis, GROUP_COUNT_MESSAGE),
  /**
   * A hazard, odds, risk or rate ratio. A ratio compares `group` with `referenceGroup`; a ratio for a continuous predictor is
   * per `perUnit` of it instead ("per 10 percentage points of stromal TILs", "per interquartile range").
   */
  z.strictObject({
    kind: z.literal("relative-effect"),
    /** "risk-ratio" is a ratio of proportions (relative risk), which a publication may report beside or instead of odds. "rate-ratio" is a ratio of rates per person-time. */
    measure: z.enum(["hazard-ratio", "odds-ratio", "risk-ratio", "rate-ratio"]),
    ...clinical,
    // REFLECT and HIMALAYA report non-inferiority by the upper confidence limit alone.
    hypothesisTest: intervalHypothesisTest.optional(),
    group: label.optional(),
    /** "not-stated" when the publication gives a ratio without naming its comparator. */
    referenceGroup: label.optional(),
    perUnit: label.optional(),
    /**
     * Which group fared better, as the publication says it. Needed when `referenceGroup` is "not-stated", so that a
     * ratio above 1 is not read the wrong way round: "higher PFS with SUVmax above 2.3".
     */
    direction: label.optional(),
    /** "adjusted" when the publication names a multivariable or stratified model. */
    adjustment: z.enum(["adjusted", "unadjusted"]).optional(),
    /** The model and the covariates the publication lists for it. */
    model: regressionModel.optional(),
    /**
     * Whether a hazard ratio's proportional-hazards assumption held, as the publication reports it: "non-proportional"
     * when it says the assumption was violated or the curves crossed, so that one ratio averages an effect that changed
     * over time; "not-assessed" when it says it did not check. Omitted when the publication says nothing.
     * Set for the population and analysis the publication names, never carried to a neighbouring one. Where the
     * publication answers a failed test by printing ratios for separate times, each carries `effectTime` as well.
     */
    hazards: z.enum(["proportional", "non-proportional", "not-assessed"]).optional(),
    /**
     * The part of follow-up a ratio belongs to, when the publication prints it for one time or one period and not for
     * the whole follow-up. Counted from `timeOrigin`. Absent means the ratio covers the follow-up analysed.
     *
     * `at`: the ratio of the hazards at that moment, as a flexible parametric model prints "HR at 2 years". It is not
     * the effect accumulated up to that time and says nothing of another time: POSH prints 0.59 at 2 years and 2.12 at
     * 10 for one comparison. `from` and `until`: a ratio fitted to one stretch of follow-up, as PARADIGM prints one
     * for the first 28 months and another after.
     *
     * Not for a ratio whose endpoint is merely named with a horizon ("5-year overall survival" from one Cox model),
     * nor for an odds or risk ratio of an outcome measured at a time. Those keep the time in `endpoint`.
     */
    effectTime: effectTime.optional(),
    /** Zero is a real estimate when a group had no events, as an odds ratio of 0.00 (0.00 to 1.04) shows. */
    estimate: z.number().nonnegative(),
    confidenceInterval: numericInterval.optional(),
    /**
     * A one-sided confidence bound, as non-inferiority analyses print it: "one-sided 95% CI, not applicable to 1.11".
     * The other side was not estimated, so it is not an interval.
     */
    confidenceBound: confidenceBound.optional(),
    /** A Bayesian analysis's credible interval, kept apart from a frequentist confidence interval. */
    credibleInterval: numericInterval.optional(),
    /** A posterior probability the publication states, such as the probability of a beneficial effect. */
    posteriorProbability: z.strictObject({ statement: label, probability }).optional(),
  })
    .refine(r => r.confidenceInterval || r.confidenceBound || r.credibleInterval || r.hypothesisTest, "A ratio needs a confidence or credible interval, a one-sided bound, or a hypothesis test")
    .refine(r => !r.hypothesisTest || hasTestProbability(r.hypothesisTest) ||
      ((r.confidenceInterval || r.confidenceBound) && (r.hypothesisTest.marginScale === r.measure || r.hypothesisTest.marginScale === "ratio")),
      "A ratio margin without a p-value needs a confidence interval or bound on the same scale")
    .refine(r => !(r.confidenceInterval && r.confidenceBound), "Give a two-sided interval or a one-sided bound, not both")
    .refine(r => (r.perUnit === undefined) === (r.group !== undefined && r.referenceGroup !== undefined),
      "For a comparison give group and referenceGroup. For a continuous predictor give perUnit and omit both group fields.")
    .refine(r => r.model === undefined || r.adjustment !== "unadjusted" || !r.model.covariates, "An unadjusted ratio has no covariates")
    .refine(r => r.hazards === undefined || r.measure === "hazard-ratio", "Proportional hazards is an assumption of a hazard ratio")
    .refine(r => r.effectTime === undefined || r.measure === "hazard-ratio" || (r.measure === "rate-ratio" && !("at" in r.effectTime)),
      "Only a hazard ratio is read at one time and only a hazard or rate ratio covers one period; an odds or risk ratio names the time in its endpoint")
    .refine(r => r.effectTime === undefined || r.hazards !== "proportional", "Under proportional hazards one ratio holds throughout follow-up, so it has no time of its own")
    .refine(r => r.effectTime !== undefined || r.measure !== "hazard-ratio" || !timeVaryingRatioModel(r.model?.name),
      "A hazard ratio from a model whose ratio changes over time needs the time or period it belongs to (effectTime)"),
  /**
   * An absolute risk difference or absolute risk reduction between two groups, printed in percentage points without
   * per-group proportions (or reported separately from them). Kept apart from `relative-effect`, which holds ratios
   * centered at 1 and cannot represent signed absolute differences.
   */
  z.strictObject({
    kind: z.literal("risk-difference"),
    ...clinical,
    hypothesisTest: intervalHypothesisTest.optional(),
    group: label,
    referenceGroup: label,
    /** Which group fared better or how the difference was subtracted ("SWETZ minus LLETZ-cone"), as printed. */
    direction: label.optional(),
    adjustment: z.enum(["adjusted", "unadjusted"]).optional(),
    model: regressionModel.optional(),
    /** Absolute difference in percentage points (signed: negative, zero, or positive as printed). */
    percentagePoints: z.number().optional(),
    /** Absolute difference printed on the proportion scale (-1 to 1, e.g. 0.031). Never converted to or from percentage points. */
    proportionDifference: z.number().min(-1).max(1).optional(),
    confidenceInterval: numericInterval.optional(),
    confidenceBound: confidenceBound.optional(),
    credibleInterval: numericInterval.optional(),
    posteriorProbability: z.strictObject({ statement: label, probability }).optional(),
  })
    .refine(r => (r.percentagePoints === undefined) !== (r.proportionDifference === undefined),
      "Give the risk difference in percentagePoints or proportionDifference, as printed")
    .refine(r => r.groupBasis !== "single-group", "A risk difference compares two groups")
    .refine(r => r.confidenceInterval || r.confidenceBound || r.credibleInterval || r.hypothesisTest,
      "A risk difference needs a confidence or credible interval, a one-sided bound, or a hypothesis test")
    .refine(r => !(r.confidenceInterval && r.confidenceBound), "Give a two-sided interval or a one-sided bound, not both")
    .refine(r => r.model === undefined || r.adjustment !== "unadjusted" || !r.model.covariates, "An unadjusted risk difference has no covariates"),
  /** A cohort's observed deaths or diagnoses divided by the expected count from a standard population. */
  z.strictObject({
    kind: z.literal("standardised-ratio"),
    ...clinical,
    groupBasis: z.literal("single-group"),
    measure: z.enum(["mortality", "incidence"]),
    referencePopulation: label,
    standardisationVariables: z.array(label).min(1).optional(),
    expectedEvents: z.number().positive().optional(),
    personYears: z.number().positive().optional(),
    estimate: z.number().nonnegative(),
    confidenceInterval: numericInterval.optional(),
  }),
  /**
   * A comparison the publication reports only as a test: a log-rank p-value with no hazard ratio or median, a
   * Kruskal-Wallis test across subtypes, a Fisher's exact test between two markers. Records that the groups differed
   * (or did not) without inventing a size for the difference.
   */
  z.strictObject({
    kind: z.literal("comparison-test"),
    ...clinical,
    groups: z.array(label).min(2),
    /** The control or reference group each other group was tested against, when stated. */
    referenceGroup: label.optional(),
    /** Per-group sample sizes as printed, when the test does not carry them elsewhere. */
    groupSizes: groups(z.strictObject({ group: label, n: count })).optional(),
    /** What the publication says about the direction, when it says it: "higher in responders". */
    direction: label.optional(),
    /** "adjusted" when the test comes from a multivariable model without a reported effect estimate. */
    adjustment: z.enum(["adjusted", "unadjusted"]).optional(),
    model: regressionModel.optional(),
    hypothesisTest,
  })
    .refine(r => r.groupBasis !== "single-group", "A comparison has more than one group")
    .refine(r => r.referenceGroup === undefined || r.groups.includes(r.referenceGroup), "Reference group must name one of the compared groups")
    .refine(r => !r.groupSizes || r.groupSizes.every(g => r.groups.includes(g.group)), "Every group size must name one of the compared groups"),
  /**
   * Whether the effect of one contrast differs across the levels of another: a treatment-by-biomarker interaction.
   * The per-stratum effects are separate results with a `subgroup`; this holds the test that the strata differ.
   */
  z.strictObject({
    kind: z.literal("interaction-test"),
    ...clinical,
    /** The contrast whose effect may vary: "carboplatin versus no carboplatin". */
    contrast: label,
    /** The variable it may vary with: "homologous recombination deficiency status". */
    modifier: label,
    strata: z.array(label).min(2).optional(),
    adjustment: z.enum(["adjusted", "unadjusted"]).optional(),
    model: regressionModel.optional(),
    hypothesisTest,
  }).refine(r => r.groupBasis !== "single-group", "An interaction compares groups"),
  /** A continuous measure summarised per group or per timepoint: TIL percentages by response, tumour volume by arm, a score before and after treatment. */
  z.strictObject({
    kind: z.literal("continuous-summary"),
    ...clinical,
    hypothesisTest: intervalHypothesisTest.optional(),
    measure: label,
    /** The measure's unit as printed: "percent", "mm3", "copies per mL", "points". */
    measureUnit: label.optional(),
    timepoint: label.optional(),
    model: regressionModel.optional(),
    /** Optional only when the publication reports a difference without separate group summaries: a model-adjusted one, or the gap between two arms' rates when it prints neither rate. */
    groups: groups(z.strictObject({
      group: label,
      n: count.optional(),
      summary: continuousValue,
      /** Per-group test against `referenceGroup`, such as Dunnett's post-hoc test against control. */
      hypothesisTest: hypothesisTest.optional(),
    })).optional(),
    /** The control or reference group that per-group tests compare against, when stated. */
    referenceGroup: label.optional(),
    /** A stated difference between the groups, such as a mean change or a least-squares mean difference. */
    difference: z.strictObject({
      value: z.number().optional(),
      /** For unsigned printed changes such as "maximum decrease of 2.7 points". */
      direction: z.enum(["increase", "decrease"]).optional(),
      /** Which groups are contrasted when `groups` is omitted. */
      comparison: label.optional(),
      confidenceInterval: numericInterval.optional(),
    })
      .refine(d => d.value !== undefined || d.confidenceInterval, "A difference needs a value or an interval").optional(),
  })
    .refine(r => !r.hypothesisTest || hasTestProbability(r.hypothesisTest) || r.difference?.confidenceInterval,
      "A non-inferiority margin without a p-value needs a confidence interval on the difference")
    .refine(r => r.groups !== undefined || (r.groupBasis !== "single-group" && r.difference?.comparison !== undefined), "Provide group summaries or identify the groups contrasted in the stated difference")
    .refine(r => r.referenceGroup === undefined || r.groups?.some(g => g.group === r.referenceGroup), "Reference group must name one of the summary groups")
    .refine(r => r.groups?.every(g => !g.hypothesisTest || (r.referenceGroup !== undefined && g.group !== r.referenceGroup)) ?? true, "A per-group test needs a distinct reference group")
    .refine(groupCountMatchesBasis, GROUP_COUNT_MESSAGE),
  /**
   * How closely two measures move together: a correlation, agreement between two assays, variance explained, or the
   * strength of association between two classifications (Cramer's V). Neither variable need be an outcome. A
   * correlation the publication reports only as significant, with a p-value and no coefficient, omits `value` and
   * keeps the test and the stated direction.
   */
  z.strictObject({
    kind: z.literal("correlation"),
    variables: z.tuple([label, label]),
    population: label,
    analysisUnit: unit.optional(),
    clustering: clustering.optional(),
    /** The stratum the correlation was measured in, such as an ancestry-restricted subset of a cohort. */
    subgroup: subgroup.optional(),
    /**
     * "not-stated" when the publication prints "r = 0.7" without naming the coefficient, or names no coefficient at all.
     * "fleiss-kappa" is agreement among more than two readers and "kendall-w" is Kendall's coefficient of concordance
     * across several raters. Neither is interchangeable with Cohen's two-reader kappa or Kendall's rank correlation.
     */
    coefficient: z.enum(["pearson", "spearman", "kendall", "intraclass", "r-squared", "concordance", "cohen-kappa", "fleiss-kappa", "kendall-w", "not-stated", "cramers-v"]),
    value: z.number().min(-1).max(1).optional(),
    /** The direction the publication states: "positively correlated", "inverse correlation", "no correlation". */
    direction: z.enum(["positive", "negative", "none"]).optional(),
    n: count.optional(),
    confidenceInterval: interval(z.number().min(-1).max(1)).optional(),
    hypothesisTest: hypothesisTest.optional(),
    ...assayContext,
    /** Adjustment for multiple association tests, when reported. */
    multiplicity: multiplicity.optional(),
    ...quotedSource,
    context: context.optional(),
    sourceConflict: sourceConflict.optional(),
  })
    .refine(r => r.value !== undefined || r.hypothesisTest !== undefined, "A correlation needs a coefficient value or a hypothesis test")
    .refine(r => r.coefficient !== "cramers-v" || (r.direction === undefined && (r.value === undefined || r.value >= 0)),
      "Cramer's V is an unsigned measure of association")
    .refine(r => r.value === undefined || r.direction === undefined || r.direction === (r.value > 0 ? "positive" : r.value < 0 ? "negative" : "none"),
      "The stated direction contradicts the coefficient's sign"),
  /**
   * How well a test or model classifies against a reference standard at one threshold. Each measure is stated, never
   * computed from the others or from the counts.
   */
  z.strictObject({
    kind: z.literal("diagnostic-accuracy"),
    test: label,
    referenceStandard: label,
    /** The publication's own definition of the reference outcome, when non-standard or a surrogate label is used. */
    endpointDefinition: label.optional(),
    population: label,
    analysisUnit: unit.optional(),
    /** The positivity rule, as printed: "ctDNA detected at any level", "posttreatment MRI with no enhancement". */
    threshold: label.optional(),
    /** The stratum the accuracy was measured in, such as RCB 3 only; strata are often small, so read `counts` with it. */
    subgroup: subgroup.optional(),
    /** How the threshold and the test were evaluated: on the data that chose them, cross-validated, on held-out data, or in a separate cohort. */
    validation: validation.optional(),
    development: development.optional(),
    counts: z.strictObject({ truePositive: count, falsePositive: count, falseNegative: count, trueNegative: count }).partial().optional(),
    measures: z.array(z.strictObject({
      /**
       * The "percent-agreement" measures compare a test with another test, not with the truth: a publication that
       * prints positive percent agreement has not shown sensitivity. `referenceStandard` then names the comparator.
       */
      measure: z.enum(["sensitivity", "specificity", "positive-predictive-value", "negative-predictive-value", "accuracy", "positive-percent-agreement", "negative-percent-agreement", "overall-percent-agreement"]),
      /** As printed: a percentage (86 percent) or a proportion (0.86). Never converted from one to the other. */
      percent: percent.optional(),
      proportion: probability.optional(),
      /** The lowest and highest value across readers, when no single figure is printed. Never collapsed to a midpoint. */
      percentRange: z.strictObject({ lower: percent, upper: percent }).refine(r => r.lower <= r.upper, "Reversed percent range").optional(),
      numerator: count.optional(),
      denominator: z.number().int().positive().optional(),
      /** Bounds on the same scale as the estimate. */
      confidenceInterval: z.union([percentInterval, probabilityInterval]).optional(),
      /**
       * Some figures print a percentage estimate with its confidence interval on the proportion scale. The older spelling
       * of `confidenceInterval` with `scale: "proportion"`, which new readings use; both mean the same.
       */
      confidenceIntervalProportion: probabilityInterval.optional(),
    })
      .refine(m => [m.percent, m.proportion, m.percentRange].filter(v => v !== undefined).length === 1, "Give the measure as a percent, a proportion or a percent range, as printed")
      .refine(m => m.proportion === undefined || !m.confidenceInterval || m.confidenceInterval.upper <= 1 || ("scale" in m.confidenceInterval && m.confidenceInterval.scale === "percent"),
        "A proportion takes proportion bounds, unless they are printed as percents (scale: percent)")
      .refine(m => m.percent === undefined || m.percent <= 1 || !m.confidenceInterval || m.confidenceInterval.upper > 1 || ("scale" in m.confidenceInterval && m.confidenceInterval.scale === "proportion"),
        "Mark proportion-scale bounds beside a percentage estimate with scale: proportion")
      .refine(m => m.confidenceIntervalProportion === undefined || (m.percent !== undefined && m.confidenceInterval === undefined), "A proportion-scale interval for a percentage estimate replaces the usual interval"))
      .min(1).refine(ms => new Set(ms.map(m => m.measure)).size === ms.length, "Each measure appears once"),
    ...assayContext,
    multiplicity: multiplicity.optional(),
    ...quotedSource,
    context: context.optional(),
    sourceConflict: sourceConflict.optional(),
  }),
  z.strictObject({
    kind: z.literal("model-discrimination"),
    model: label,
    predictionTask: label,
    /** The publication's own definition of the outcome predicted in this cohort, such as a surrogate label or composite responder rule. */
    endpointDefinition: label.optional(),
    evaluationPopulation: label,
    evaluationUnit: label,
    /**
     * "c-index" for a concordance index from a survival model; "auroc" for the area under the ROC curve; "auprc" for
     * the area under the precision-recall curve, whose no-skill value is the share of positives rather than 0.5.
     */
    metric: z.enum(["auroc", "c-index", "auprc"]).default("auroc"),
    /** As printed: a proportion (0.83) or, where the publication prints one, a percentage (83%). Never converted. */
    auroc: probability.optional(),
    aurocPercent: percent.optional(),
    /** The area under the precision-recall curve, as a proportion. Only with metric "auprc". */
    auprc: probability.optional(),
    confidenceInterval: z.union([probabilityInterval, percentInterval]).optional(),
    /** For time-dependent discrimination: the horizon at which it was measured. */
    horizon: z.strictObject({ value: z.number().positive(), unit: timeUnit }).optional(),
    validation: validation.optional(),
    development: development.optional(),
    /** Clinical utility from decision-curve analysis: the threshold probability range where the model yields higher net benefit than the stated comparator(s). */
    decisionCurve: z.strictObject({
      /** Lower bound of the reported threshold probability range, in percent. */
      thresholdPercentMin: percent.optional(),
      /** True when the authors say the threshold must exceed the lower bound. */
      minExclusive: z.literal(true).optional(),
      /** Upper bound, if stated. */
      thresholdPercentMax: percent.optional(),
      /** Comparator strategies with lower net benefit in the stated range. */
      outperforms: label,
    })
      .refine(d => !d.minExclusive || d.thresholdPercentMin !== undefined, "An exclusive minimum needs a lower bound")
      .refine(d => d.thresholdPercentMin !== undefined || d.thresholdPercentMax !== undefined, "Give at least one threshold probability bound")
      .refine(d => d.thresholdPercentMin === undefined || d.thresholdPercentMax === undefined || (d.minExclusive ? d.thresholdPercentMin < d.thresholdPercentMax : d.thresholdPercentMin <= d.thresholdPercentMax), "Reversed threshold probability range")
      .optional(),
    n: count.optional(),
    hypothesisTest: hypothesisTest.optional(),
    ...assayContext,
    multiplicity: multiplicity.optional(),
    ...quotedSource,
    context: context.optional(),
    sourceConflict: sourceConflict.optional(),
  }).refine(r => r.metric === "auprc" || (r.auroc === undefined) !== (r.aurocPercent === undefined), "Give the discrimination as a proportion or a percent, as printed")
    .refine(r => r.metric === "auprc"
      ? r.auprc !== undefined && r.auroc === undefined && r.aurocPercent === undefined
      : r.auprc === undefined, "An area under the precision-recall curve goes in auprc, and only there")
    .refine(r => r.metric !== "auprc" || r.confidenceInterval === undefined || r.confidenceInterval.upper <= 1, "An area under the precision-recall curve has bounds between 0 and 1"),
  /** Agreement between predicted risks and observed outcomes in one model evaluation cohort. */
  z.strictObject({
    kind: z.literal("model-calibration"),
    model: label,
    predictionTask: label,
    endpointDefinition: label.optional(),
    evaluationPopulation: label,
    evaluationUnit: label,
    validation: validation.optional(),
    n: z.number().int().positive().optional(),
    observedPercent: percent.optional(),
    meanPredictedPercent: percent.optional(),
    measures: z.array(z.strictObject({
      measure: z.enum(["observed-to-expected-ratio", "calibration-in-the-large", "calibration-slope"]),
      estimate: z.number(),
      confidenceInterval: numericInterval.optional(),
    }).refine(m => m.measure !== "observed-to-expected-ratio" || m.estimate >= 0,
      "An observed-to-expected ratio cannot be negative"))
      .min(1).refine(ms => new Set(ms.map(m => m.measure)).size === ms.length, "Each calibration measure appears once"),
    ...quotedSource,
    context: context.optional(),
  }),
  /**
   * Adverse events by term and grade across groups, read from a safety table. Each count is per group with that
   * group's denominator; a percentage is kept only where the table prints one.
   */
  z.strictObject({
    kind: z.literal("adverse-event-table"),
    population: label,
    analysisSet: analysisSet.optional(),
    groupBasis,
    /** "CTCAE v5.0", "ASTCT consensus grading". */
    gradingSystem: label.optional(),
    /**
     * Whose events the rows count. A safety paper often prints treatment-related and any-cause tables for the same
     * patients and the figures differ several-fold. Only set when the table or its text says which.
     */
    attribution: z.enum(["any-cause", "treatment-related"]).optional(),
    /** Set when the rows count only events that had this consequence: patients who stopped treatment, not patients with the event. */
    leadingTo: z.enum(["dose-reduction", "dose-interruption", "discontinuation", "death"]).optional(),
    groups: groups(z.strictObject({ group: label, denominator: z.number().int().positive().optional() })),
    events: z.array(z.strictObject({
      term: label,
      adverseEventGrade: adverseEventGrade.optional(),
      counts: z.array(z.strictObject({
        group: label, n: count.optional(), percent: percent.optional(),
        /** Events per so many patient-years of exposure, as printed, when arms were treated for different lengths. */
        exposureRate: z.strictObject({ value: z.number().nonnegative(), perPatientYears: z.number().int().positive() }).optional(),
      })
        .refine(c => c.n !== undefined || c.percent !== undefined, "A cell needs a count or a percent")).min(1),
    })).min(1),
    ...quotedSource,
    context: context.optional(),
    sourceConflict: sourceConflict.optional(),
  }).refine(r => r.events.every(e => e.counts.every(c => r.groups.some(g => g.group === c.group))), "Every count names one of the table's groups"),
  /**
   * How a group divides across ordered or unordered categories: best response (CR, PR, SD, PD), RCB class 0 to III,
   * molecular subtype, dose-limiting toxicities by dose level.
   */
  z.strictObject({
    kind: z.literal("categorical-distribution"),
    ...clinical,
    categories: z.array(label).min(2),
    ordered: z.boolean().optional(),
    groups: groups(z.strictObject({
      group: label,
      denominator: z.number().int().positive().optional(),
      counts: z.array(z.strictObject({ category: label, n: count.optional(), percent: percent.optional() })
        .refine(c => c.n !== undefined || c.percent !== undefined, "A category needs a count or a percent")).min(1),
    })),
  })
    .refine(r => r.groups.every(g => g.counts.every(c => r.categories.includes(c.category))), "Every count names one of the categories")
    .refine(groupCountMatchesBasis, GROUP_COUNT_MESSAGE),
  /** The concentration of an agent that gives a set effect in a laboratory system: IC50, EC50, GI50. */
  z.strictObject({
    kind: z.literal("dose-response"),
    agent: label,
    system: label,
    analysisUnit: unit.optional(),
    measure: z.enum(["ic50", "ec50", "gi50", "cc50", "kd"]),
    value: z.number().positive(),
    /** As printed: "nM", "µg/mL". */
    unit: label,
    confidenceInterval: numericInterval.optional(),
    replicates: replicates.optional(),
    ...quotedSource,
    context: context.optional(),
  }),
  z.strictObject({
    kind: z.literal("analytical-detection"),
    assay: label,
    sampleContext: label,
    measurand: label,
    /** limit-of-detection: a stated LOD whose detection probability is not given. */
    metric: z.enum(["lowest-observed", "mean-detection-threshold", "lod95", "limit-of-detection", "analytical-specificity"]),
    value: z.number().nonnegative(),
    unit: z.enum(["ppm", "percent"]),
    ...quotedSource,
  }),
  /**
   * Qualitative or semiquantitative assay readings by subject, sample or timepoint when a publication reports
   * presence, absence or ordinal intensity (such as IHC 0 to +++, or negative/low/moderate/high) rather than numeric counts.
   */
  z.strictObject({
    kind: z.literal("qualitative-assay"),
    marker: label,
    assay: label,
    /** Ordered or unordered levels used by the publication, e.g. ["0", "+", "++", "+++"] or ["not-detected", "detected"]. */
    scale: z.array(label).min(2),
    population: label,
    analysisUnit: unit.optional(),
    groupBasis: z.enum(["repeated-measurement", "measured-characteristic", "single-group"]).optional(),
    ...assayContext,
    observations: z.array(z.strictObject({
      subject: label,
      timepoint: label.optional(),
      value: label,
    })).min(1),
    ...quotedSource,
    context: context.optional(),
    sourceConflict: sourceConflict.optional(),
  }).refine(r => r.observations.every(o => r.scale.includes(o.value)), "Every observation value must appear in scale"),
  /**
   * Dose-limiting toxicities by dose level and the recommended phase 2 dose (or maximum tolerated dose) from a
   * phase 1 dose-escalation study.
   */
  z.strictObject({
    kind: z.literal("dose-escalation"),
    ...clinical,
    /** Escalation rule as printed: "3+3", "modified toxicity probability interval 2 (mTPI-2)", "BOIN". */
    design: label.optional(),
    /** DLT evaluation window as printed. */
    dltWindow: label.optional(),
    doseLevels: z.array(z.strictObject({
      level: label,
      regimen: label.optional(),
      /** Denominator explicitly evaluated for dose-limiting toxicity, if reported. */
      nEvaluable: z.number().int().positive().optional(),
      /** Treated cohort size when the paper reports enrollment by dose level. */
      nTreated: z.number().int().positive().optional(),
      nWithDlt: count,
      dlts: z.array(label).min(1).optional(),
    }).refine(d => {
      const denominator = d.nEvaluable ?? d.nTreated;
      return denominator !== undefined && d.nWithDlt <= denominator
        && (d.nTreated === undefined || denominator <= d.nTreated);
    }, "DLT counts require a consistent treated or evaluable denominator")).min(1),
    /** Recommended phase 2 dose as printed. */
    rp2d: label.optional(),
    /** Maximum tolerated dose as printed, or "not-reached". */
    mtd: label.optional(),
  }),
  /**
   * A model-adjusted or direct difference between groups on a continuous score or patient-reported outcome,
   * reported without per-group summaries, with the instrument's scale and minimal important difference when stated.
   */
  z.strictObject({
    kind: z.literal("score-difference"),
    ...clinical,
    /** The instrument or score as named in the publication: "FACT-O TOI", "EORTC QLQ-C30 global health status". */
    instrument: label,
    measureUnit: label.optional(),
    timepoint: label.optional(),
    /** Response options for each questionnaire item, distinct from the total score. */
    itemScale: z.strictObject({
      min: z.number(),
      max: z.number(),
      higherIsBetter: z.boolean().optional(),
    }).refine(s => s.min < s.max, "Scale minimum must be below maximum").optional(),
    group: label,
    referenceGroup: label,
    groupSizes: z.array(z.strictObject({ group: label, n: count })).min(1).optional(),
    /** Stated score difference; set `direction` when the publication states the sign in words ("decrease of 2.7 points"). */
    difference: z.number(),
    direction: z.enum(["higher", "lower", "increase", "decrease"]).optional(),
    confidenceInterval: numericInterval.optional(),
    /** Minimal clinically important difference stated by the publication, as a single threshold or a range. */
    minimalImportantDifference: z.union([
      z.number().positive(),
      z.strictObject({ lower: z.number().positive(), upper: z.number().positive() })
        .refine(m => m.lower <= m.upper, "Reversed minimal important difference"),
    ]).optional(),
    model: z.strictObject({
      type: label,
      name: label.optional(),
      covariates: z.array(label).min(1).optional(),
    }).optional(),
  }).refine(r => r.groupBasis !== "single-group", "A score difference compares groups"),
  /** A duration reported only as a bound, without a median or other summary statistic. */
  z.strictObject({
    kind: z.literal("duration-bound"),
    ...clinical,
    relation: z.enum(["greater-than", "less-than"]),
    value: z.number().nonnegative(),
    unit: timeUnit,
  }),
  /** Published event counts when a cohort has no corresponding denominator or survival estimate. */
  z.strictObject({
    kind: z.literal("event-count"),
    ...clinical,
    groups: groups(z.strictObject({ group: label, events: count })),
  }).refine(groupCountMatchesBasis, GROUP_COUNT_MESSAGE),
  /**
   * Events per so much person-time, as printed: "107.9 per 100,000 person-years". A rate, not the proportion of people
   * affected or the risk by a landmark. The event count and person-time are kept only when the publication prints them.
   */
  z.strictObject({
    kind: z.literal("incidence-rate"),
    ...clinical,
    perPersonYears: z.number().int().positive(),
    groups: groups(z.strictObject({ group: label, rate: z.number().nonnegative(), confidenceInterval: numericInterval.optional(), events: count.optional(), personYears: z.number().positive().optional() })),
  }).refine(groupCountMatchesBasis, GROUP_COUNT_MESSAGE),
  /**
   * A number needed to screen, invite, treat or diagnose, as printed: how many people have the action for one
   * outcome to be prevented, or, for "diagnose", how many extra diagnoses come with each one prevented. Publications
   * work these out differently, so the figure is only ever the printed one. It is never derived from a hazard ratio
   * or a risk difference, and the counts behind it are kept only when printed.
   */
  z.strictObject({
    kind: z.literal("number-needed"),
    ...clinical,
    action: z.enum(["screen", "invite", "treat", "diagnose"]),
    /** The strategy the number is about and what it is compared with. `endpoint` names the outcome prevented. */
    group: label,
    referenceGroup: label,
    estimate: z.number().positive(),
    confidenceInterval: numericInterval.refine(ci => ci.lower > 0, "A number needed has a positive interval").optional(),
    /** A fixed analysis period, as when follow-up is cut at 9 years. A median or mean follow-up goes in `followUp`. */
    horizon: z.strictObject({ value: z.number().positive(), unit: timeUnit }).optional(),
    /** How the publication says it worked the figure out. */
    method: label.optional(),
    eventsPrevented: count.optional(),
    /** Group sizes printed with the figure, each under the publication's own name for it. */
    denominators: z.array(z.strictObject({ group: label, n: count })).min(1).optional(),
  }),
  /** Ranked predictor importances or linear model weights from a model or feature screen, such as mean absolute SHAP values, composite importance scores or regression coefficients. */
  z.strictObject({
    kind: z.literal("feature-importance"),
    model: label,
    predictionTask: label,
    population: label,
    analysisUnit: unit.optional(),
    /** How importance or weight was defined, as printed: "mean absolute SHAP value", "composite importance score", "linear Cox regression coefficient". */
    method: label,
    /** Total candidate features evaluated, when stated (for example 903 spatial features). */
    featuresEvaluated: z.number().int().positive().optional(),
    /** Reported features in order; value and rank are kept only where the publication prints them. */
    features: z.array(z.strictObject({
      /** Predictor or model term as identified by the authors. */
      feature: label,
      /** Score or coefficient on the scale specified by method. */
      value: z.number().optional(),
      /** Ordinal position if explicitly stated. */
      rank: z.number().int().positive().optional(),
      /** Direction of association if the authors report one. */
      direction: label.optional(),
    }).refine(f => f.value !== undefined || f.rank !== undefined, "Give a printed value or rank for each feature")).min(1),
    ...quotedSource,
    context: context.optional(),
    sourceConflict: sourceConflict.optional(),
  }),
  /**
   * Summary of a differential-expression or differential-abundance screen: counts of tested and changed features,
   * the thresholds applied, and optional top or validated features named in the article. Not for bulk supplements.
   */
  z.strictObject({
    kind: z.literal("differential-expression"),
    assay: z.enum(["rna-seq", "scrna-seq", "microarray", "proteomics", "metabolomics", "other"]),
    /** What groups or conditions were contrasted, as printed. */
    comparison: label,
    population: label,
    analysisUnit: unit.optional(),
    groupBasis,
    /** Cell type or sorted subpopulation, for single-cell or compartment-specific analyses. */
    cellType: label.optional(),
    /** Total genes, proteins or metabolites tested. */
    featuresTested: count.optional(),
    /** Number meeting the publication's selection criteria. */
    totalSignificant: count.optional(),
    /** Features with higher abundance in the first condition. */
    upregulated: count.optional(),
    /** Features with lower abundance in the first condition. */
    downregulated: count.optional(),
    /** Selection criteria as printed, including the direction of each inequality. */
    thresholds: label.optional(),
    /** Selected top-ranked or validated features named in the article, with statistics where printed. */
    highlightedFeatures: z.array(z.strictObject({
      feature: label,
      targetId: entityId.optional(),
      direction: z.enum(["up", "down"]),
      log2FoldChange: z.number().optional(),
      pValue: probability.optional(),
      adjustedP: probability.optional(),
      /** Whether the authors confirmed this feature in a follow-up assay. */
      validated: z.boolean().optional(),
    })).min(1).optional(),
    ...quotedSource,
    context: context.optional(),
    sourceConflict: sourceConflict.optional(),
  })
    .refine(
      r => r.totalSignificant !== undefined || r.upregulated !== undefined || r.downregulated !== undefined || (r.highlightedFeatures !== undefined && r.highlightedFeatures.length > 0),
      "A differential-expression result needs feature counts or highlighted features",
    )
    .refine(
      r => r.featuresTested === undefined || r.totalSignificant === undefined || r.totalSignificant <= r.featuresTested,
      "Significant features exceed tested features",
    ),
  /**
   * Gene-set, pathway or ontology enrichment analysis: how the input feature set was defined, its size where stated,
   * and the enriched or depleted pathways with adjusted p-values or false discovery rates where printed.
   */
  z.strictObject({
    kind: z.literal("pathway-enrichment"),
    /** Platform or data type behind the input set: "AmpliSeq RNA-seq", "whole-exome sequencing", "TMT LC-MS proteomics". */
    assay: label,
    /** Ontology or collection tested: "Gene Ontology Biological Process", "MSigDB", "KEGG", "Hallmark". */
    database: label.optional(),
    /** How the input feature set was defined: "121 genes differentially expressed with pCR". */
    comparison: label,
    population: label,
    analysisUnit: unit.optional(),
    groupBasis,
    /** Number of genes, proteins or metabolites entered into the enrichment test. */
    geneSetSize: count.optional(),
    /** Upper false discovery rate cutoff used to select the reported terms. */
    fdrThreshold: probability.optional(),
    pathways: z.array(z.strictObject({
      name: label,
      direction: z.enum(["enriched", "depleted"]).optional(),
      adjustedP: probability.optional(),
      /** Inequality for the adjusted p-value, when reported as a bound. */
      adjustedPRelation: z.enum(["equal", "less-than"]).optional(),
    })).min(1),
    ...quotedSource,
    context: context.optional(),
  }),
  /**
   * A relative comparison of a continuous readout between a group and a comparator when the publication prints a fold
   * change or percent reduction or increase: e.g. 3-fold higher PET uptake in responders, 1500-fold increase in cGAMP,
   * or 82.1% tumour volume reduction versus control.
   */
  z.strictObject({
    kind: z.literal("relative-change"),
    ...clinical,
    measure: label,
    /** "fold-change" for multiplicative ratios (3 for 3x); "percent-change" for percent reduction or increase (82.1 with direction "decrease"). */
    scale: z.enum(["fold-change", "percent-change"]),
    direction: z.enum(["increase", "decrease", "ratio"]),
    /** For reported bounds such as ">= 2.2-fold" or "> 85%". */
    relation: z.enum(["equal", "greater-than", "greater-than-or-equal", "less-than", "less-than-or-equal"]).optional(),
    value: z.number().nonnegative(),
    group: label,
    comparator: label,
    timepoint: label.optional(),
    confidenceInterval: numericInterval.optional(),
  }),
  /**
   * Pharmacokinetic or cellular-kinetic parameter of a drug, ADC or cell therapy (half-life, Cmax, Tmax, AUC,
   * clearance, volume of distribution, dosing interval, peak expansion, or a longitudinal persistence time course),
   * reported as a summary, single value, range or time series.
   */
  z.strictObject({
    kind: z.literal("pharmacokinetics"),
    agent: label,
    parameter: z.enum(["half-life", "cmax", "tmax", "auc", "clearance", "volume-of-distribution", "dosing-interval", "peak-expansion", "persistence", "time-course", "absorbed-dose", "other"]),
    /** Qualification of the readout when needed: e.g. "CD8+ EGFRt+ CAR-T cells in blood", "cMET CAR mRNA to CD3 mRNA ratio x 100". */
    measure: label.optional(),
    population: label,
    analysisUnit: unit.optional(),
    specimen: label.optional(),
    dose: label.optional(),
    n: count.optional(),
    summary: continuousValue.optional(),
    value: z.number().nonnegative().optional(),
    range: z.strictObject({ lower: z.number().nonnegative(), upper: z.number().nonnegative() }).refine(r => r.lower <= r.upper, "Reversed range").optional(),
    unit: label.optional(),
    /** Longitudinal measurements across timepoints, per subject or as detectable/evaluable counts. */
    timeCourse: z.array(z.strictObject({
      timepoint: label,
      subject: label.optional(),
      group: label.optional(),
      value: z.number().nonnegative().optional(),
      detected: z.boolean().optional(),
      detectable: count.optional(),
      evaluable: z.number().int().positive().optional(),
    }).refine(p => p.value !== undefined || p.detected !== undefined || (p.detectable !== undefined && p.evaluable !== undefined),
      "A time-course point needs a value, detected flag, or detectable and evaluable counts")
      .refine(p => p.detectable === undefined || p.evaluable === undefined || p.detectable <= p.evaluable,
        "Detectable count exceeds evaluable count")).min(1).optional(),
    intervention: z.array(intervention).min(1).optional(),
    ...quotedSource,
    context: context.optional(),
    sourceConflict: sourceConflict.optional(),
  })
    .refine(r => r.summary !== undefined || r.value !== undefined || r.range !== undefined || (r.timeCourse && r.timeCourse.length > 0),
      "A pharmacokinetic result needs a summary, value, range or timeCourse")
    .refine(r => (r.summary === undefined && r.value === undefined && r.range === undefined) || r.unit !== undefined,
      "A numeric pharmacokinetic summary, value or range requires a unit"),
  /**
   * A difference between groups that the text states with no value and no test: "peptide vaccines were more
   * immunogenic than the DNA constructs", "cell density trended higher in responders". It records the direction and
   * what the publication says about significance, and where the numbers are if they are only in a figure or a
   * supplement. It holds no size of effect. A comparison with a p-value or false discovery rate is a comparison-test.
   */
  z.strictObject({
    kind: z.literal("stated-comparison"),
    ...clinical,
    groups: groups(z.strictObject({ group: label, n: count.optional() })),
    /** The direction as the publication states it: "higher in responders than in nonresponders". */
    direction: label,
    /** Where the values are, when the text gives none: "Figure 5A and B", "Supplementary Table S3". */
    numbersIn: label.optional(),
    /** The test the methods name for this comparison, when the text gives no value from it. */
    testNamed: label.optional(),
  })
    .refine(r => r.groups.length >= 2 && r.groupBasis !== "single-group", "A comparison has more than one group")
    .refine(r => r.hypothesisTest === undefined, "A comparison with a p-value or false discovery rate is a comparison-test"),
  /**
   * A claim that an effect differs, or does not, across subgroups, made without a formal test of interaction: the
   * benefit of carboplatin seen only in BRCA carriers, a TIL association seen only where beta-5i is retained, a
   * regional subgroup "at least as favourable" as the whole trial. Such a claim is weaker than it reads. A
   * significant result in one stratum and a non-significant one in another is not evidence that the strata differ,
   * and overlapping intervals are not evidence that they agree. `support` says what the claim rests on. The
   * per-stratum results, when the text gives them, are separate results with a `subgroup`. A claim backed by an
   * interaction p-value is an interaction-test.
   */
  z.strictObject({
    kind: z.literal("effect-modification-claim"),
    ...clinical,
    /** The contrast whose effect is said to vary: "carboplatin versus no carboplatin". `groupBasis` is how its groups were formed. */
    contrast: label,
    /** The variable it is said to vary with: "germline BRCA1/2 status". */
    modifier: label,
    /** How the modifier's strata were formed; usually measured, so the strata were not randomized. */
    modifierBasis: groupBasis.optional(),
    /** The populations compared by the authors, including overlapping populations. */
    strata: z.array(label).min(2),
    /** Whether the authors describe variation or consistency. */
    claim: z.enum(["differs", "consistent"]),
    /**
     * - separate-stratum-tests: tests within strata, with no direct test of the difference between strata.
     * - stratum-estimates: an estimate per stratum with no test of the difference between them.
     * - interval-overlap: intervals compared by eye, overlapping or not.
     * - statement-only: the text states the claim and gives no numbers for it.
     */
    support: z.enum(["separate-stratum-tests", "stratum-estimates", "interval-overlap", "statement-only"]),
    /** Where the numbers are, when the text gives none: "Figure 5Dii", "Supplementary Table 2". */
    numbersIn: label.optional(),
  })
    .refine(r => r.groupBasis !== "single-group", "An effect compares groups")
    .refine(r => r.hypothesisTest === undefined, "A claim backed by an interaction test is an interaction-test"),
]).refine(r => !r.contextHeader || r.source.section === "full-text", "A table heading requires a full-text source")
  .refine(r => !intervalScaleRepeats(r), "An interval's scale marks bounds printed on a different scale from their estimate; omit it when the two match")
  .refine(r => !("statedSignificance" in r && r.statedSignificance && "hypothesisTest" in r && r.hypothesisTest),
    "Use stated significance only when a numeric test result is unavailable")
  .refine(r => r.kind !== "effect-modification-claim" || r.statedSignificance === undefined,
    "Significance within a stratum belongs on the stratum result")
  .refine(r => r.kind !== "number-needed" || r.horizon !== undefined || r.followUp !== undefined,
    "A number needed means nothing without its period: give a horizon or a follow-up")
  .refine(r => r.kind !== "number-needed" || r.groupBasis !== "single-group", "A number needed compares two groups");

export type PaperResult = z.infer<typeof PaperResultSchema>;
export type PaperResultInput = z.input<typeof PaperResultSchema>;

type NumberVisitor = (n: number, key: string, parent: string, row: Record<string, unknown>) => void;

function visitNumbers(value: unknown, visit: NumberVisitor, key = "", parent = "", row: Record<string, unknown> = {}) {
  if (typeof value === "number") visit(value, key, parent, row);
  else if (Array.isArray(value)) value.forEach(v => visitNumbers(v, visit, key, parent, row));
  else if (value && typeof value === "object") {
    for (const [field, v] of Object.entries(value)) {
      if (field === "source" || field === "context" || field === "contextHeader" || field === "sourceConflict" || field === "levelPercent") continue;
      visitNumbers(v, visit, field, key, value as Record<string, unknown>);
    }
  }
}

/** Every number a result asserts, for checking against its source text. */
export function resultNumbers(value: unknown, out: number[] = []): number[] {
  visitNumbers(value, n => out.push(n));
  return out;
}

const NUMBER_WORDS: Record<string, number> = {
  zero: 0, none: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
  nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};

const ROMAN: Record<string, number> = { I: 1, II: 2, III: 3, IV: 4, V: 5 };

/**
 * A source sentence in the form numbers can be found in. Publications print 0·56 and .006 for 0.56 and 0.006, 1,047
 * for 1047, 7.1 × 10^-3 or 7.1e-3 for 0.0071, and "six of 13" or "Twenty-seven" in words; thin spaces separate digits from units.
 * The words become digits here so that a count written in words can be checked, never so that one can be invented.
 */
export function numericText(text: string, decimalSeparator?: ","): string {
  const normalized = text
    // Some journals group thousands with a punctuation, thin or narrow space ("25 413"). Joined before NFKC turns it into a plain one.
    .replace(/(?<!\d[.,])\b\d{1,3}(?:[\u00a0\u2008\u2009\u202f]\d{3})+\b/g, n => n.replace(/\s/g, ""))
    .normalize("NFKC")
    .replace(/\bno (?=dose-limiting toxicities\b|serious adverse events or TLTs\b)/gi, "0 ")
    .replace(/\babsence of (?=(?:reported )?(?:protocol-defined )?dose-limiting toxicities\b)/gi, "0 ")
    // Toxicity grades printed as Roman numerals: "grade III-IV", "grade III+".
    .replace(/\b(grades?\s+)(IV|I{1,3}|V)((?:\s*(?:-|–|to|or)\s*(?:IV|I{1,3}|V))?)(?![A-Za-z])/gi,
      (_, grade, low, rest) => grade + ROMAN[low.toUpperCase()] + rest.replace(/\b(?:IV|I{1,3}|V)\b/gi, (r: string) => String(ROMAN[r.toUpperCase()])))
    .replace(/[·∙⋅]/g, ".")
    .replace(/[‒−–]/g, "-")
    // A typeset mean (SD) table cell can contain a space inside its decimal point.
    .replace(/(\|[ \t]*[+-]?\d+)\.[ \t]+(\d+)(?=[ \t]+\(\d+(?:\.\d+)?\)[ \t]*(?:\||$))/g, "$1.$2")
    .replace(/(^|[\s=(])-\s+(\d)/g, "$1-$2");
  const decimals = decimalSeparator === ","
    ? normalized.replace(/(\d)\.(?=\d{3}(?!\d))/g, "$1").replace(/(\d),(?=\d)/g, "$1.")
    : normalized
      // Infer decimal commas only for short percentage fractions. Keep 1,000% as thousands.
      .replace(/(?<!\d[.,])\b(\d+),(\d{1,2})%/g, "$1.$2%")
      // A comma after a decimal fraction separates bounds ("0.1711,468.249").
      .replace(/(?<![\d.])\d+(?:,\d{3})+(?!\d)/g, n => n.replaceAll(",", ""));
  return decimals
    .replace(/(\d+(?:\.\d+)?)\s*(?:[x×*]|\\?times)\s*10\s*\^?\s*\{?\s*(-{1,2})?\s*(\d+)\}?/g, (_, m, sign, e) => `${m} ${String(Number(`${m}e${sign ? "-" : ""}${e}`))}`)
    // A compact comparison ("p-value<10−16") need not have a standalone p/q.
    // Keep the p/q requirement across whitespace and leave ordinary ranges alone.
    .replace(/(?:\b[pq]\s*(?:=\s*<|[=<>≤≥])\s*|[=<>≤≥])10\s*\^?\s*\{?\s*-\s*(\d+)\b(?!\.\d)\}?/gi, (m, e) => `${m} ${String(Number(`1e-${e}`))}`)
    .replace(/(?<![\d.])10\s*\^\s*\{?\s*-\s*(\d+)\}?/g, (m, e) => `${m} ${String(Number(`1e-${e}`))}`)
    .replace(/(^|[^0-9])\.(\d)/g, "$10.$2")
    .replace(/(\d+(?:\.\d+)?)[eE](-?\d+)\b/g, (m, a, e) => `${m} ${String(Number(`${a}e${e}`))}`)
    .replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)-(one|two|three|four|five|six|seven|eight|nine)\b/gi,
      (_, t, o) => String(NUMBER_WORDS[t.toLowerCase()] + NUMBER_WORDS[o.toLowerCase()]))
    .replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten)fold\b/gi, (_, n) => String(NUMBER_WORDS[n.toLowerCase()]) + "fold")
    .replace(/\b(zero|none|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\b/gi,
      w => String(NUMBER_WORDS[w.toLowerCase()]));
}

/** Scope a figure to the printed column, independently of the order used in groups.
 * Read only unambiguous headings and leading cell values. A CI bound, another
 * outcome in the same span or a tied estimate cannot establish a transposition. */
function exchangedArms(result: PaperResult | PaperResultInput): boolean {
  if (result.kind !== "observed-proportion" && result.kind !== "reported-percentage" && result.kind !== "landmark-rate") return false;
  const { source, groups } = result;
  if (groups.length < 2 || !source.text.includes("|")) return false;
  const labelKey = (s: string) => s.toLowerCase().replace(/\s*\(\s*n\s*=.*$/, "")
    .replace(/\b(?:plus|with|alone)\b/g, " ").replace(/\bendocrine therapy\b/g, "et").replace(/[^\p{L}\d]+/gu, " ").trim();
  const arms = groups.map(g => labelKey(g.group));
  if (arms.includes("") || new Set(arms).size !== arms.length) return false;
  const values = groups.map(g => "numerator" in g && g.numerator !== undefined ? g.numerator : "percent" in g ? g.percent : undefined);
  if (values.some(v => typeof v !== "number") || new Set(values).size !== values.length) return false;

  const rows = source.text.split(/[⏎\n]/);
  const quotedHeader = result.contextHeader?.text ?? source.tableHeader;
  const headings = quotedHeader ? [quotedHeader] : [...rows, ...(result.context?.text.split(/[⏎\n]/) ?? [])];
  const leading = /^(\d+(?:\.\d+)?)(?=\s|%|$|\()/;
  let exchanged = false;
  for (const header of headings) {
    // A two-level heading flattened with " / " (cells on both sides) has no column positions to read the data
    // cells against. A slash inside one heading cell ("Grade 3 / 4") does not count.
    if (/\|.*\s\/\s.*\|/.test(header)) continue;
    const cells = header.split("|").map(s => s.trim());
    const columns = cells.map(s => arms.indexOf(labelKey(s)));
    if (!arms.every((_, i) => columns.includes(i))) continue;
    // An empty heading following an arm extends it over subcolumns (e.g. any grade, severe).
    for (let i = 1; i < columns.length; i++) if (!cells[i]) columns[i] = columns[i - 1];
    const first = columns.findIndex(i => i >= 0);
    const order = columns.slice(first);
    for (const row of rows) {
      if (row === header) continue;
      const data = numericText(row, source.decimalSeparator).split("|").map(s => Number(leading.exec(s.trim())?.[1]));
      // A row with one cell per heading is read by column, so a total or other column before the arms is not
      // taken for an arm. Otherwise a flattened excerpt can hold several rows: anchor each block after its label.
      // Alignment needs a row-label heading before the arms; an aligned column need not follow a label.
      const aligned = first > 0 && data.length === cells.length;
      for (let start = aligned ? first : 1; start + order.length <= data.length && (!aligned || start === first); start++) {
        if (!aligned && !Number.isNaN(data[start - 1])) continue;
        const owners = values.map(value => order.filter((arm, i) => arm >= 0 && data[start + i] === value));
        if (owners.some(xs => xs.length !== 1) || new Set(owners.flat()).size !== arms.length) continue;
        // A second row can contain the same values in reverse. Any matching
        // row makes this evidence ambiguous, so do not raise a swap alarm.
        if (owners.every(([arm], i) => arm === i)) return false;
        exchanged = true;
      }
    }
  }
  return exchanged;
}

/** Compare structured qualifiers with the scope of the quoted outcome. Do not
 * promote a nearby grade in a mixed safety paragraph to an all-grade endpoint. */
function resultConflicts(result: PaperResult | PaperResultInput): string[] {
  const conflicts: string[] = [];
  if (exchangedArms(result)) conflicts.push("groups: values under different arm headings");
  if ((result.kind === "observed-proportion" || result.kind === "reported-percentage") &&
    result.endpointType === "safety" && /\badverse events?\b/i.test(result.endpoint)) {
    const range = /\bgrades?\s*([1-5])\s*(?:or|to|[-–/])\s*([1-5])\b/i;
    // "Grade 3 ... (no grade 4 or 5 events)" counts the single grade; the negated range is not the row's grade.
    const single = /^grade ([1-5])\b(?!\s*(?:or|to|[-–/]))(?=.*\bno grade 4(?: or |\/)5\b)/i.exec(result.endpoint);
    if (single && (result.adverseEventGrade?.minimum !== Number(single[1]) || result.adverseEventGrade?.maximum !== Number(single[1]))) {
      conflicts.push("adverseEventGrade: expected grade " + single[1]);
    }
    // Rows that report separate grade bands across their groups (e.g., Grade 1–2 and Grade 3–4 columns) have no
    // single row-level adverseEventGrade.
    const groupGradeLabels = new Set(
      ("groups" in result && Array.isArray(result.groups) ? result.groups : [])
        .map(g => (g.group.match(/\b(?:all\s+grades|grades?\s*[1-5](?:\s*(?:or|to|[-–/])\s*[1-5])?)\b/i) ?? [""])[0].toLowerCase())
        .filter(Boolean),
    );
    if (!single && groupGradeLabels.size < 2) {
      const stated = range.exec(result.source.text);
      const named = range.exec(result.endpoint);
      const direct = /^(?:treatment-related )?adverse events?$/i.test(result.endpoint) &&
        /^(?:maximum )?grades?\s*[1-5]\s*(?:or|to|[-–/])\s*[1-5]\s+(?:treatment-related )?adverse events?\b/i.test(result.source.text);
      if (stated && (direct || (named && named[1] === stated[1] && named[2] === stated[2])) &&
        (result.adverseEventGrade?.minimum !== Number(stated[1]) || (result.adverseEventGrade?.maximum ?? 5) !== Number(stated[2]))) {
        conflicts.push("adverseEventGrade: expected " + stated[0]);
      }
    }
  }
  if ("analysisSet" in result && result.analysisSet && "population" in result) {
    // A treated subset is incompatible with ITT. It need not tell us which
    // of safety, per-protocol or as-treated the investigators used.
    const treated = /\b(?:who (?:received|started|began) (?:study )?treatment|treated participants|patients who received (?:at least )?one dose|per[- ]protocol(?![- ](?:interim|central) PET\b(?![- ](?:population|set|analysis|cohort)))|safety (?:set|population|cohort))\b/i;
    if (result.analysisSet === "intention-to-treat" && treated.test(result.population)) {
      conflicts.push("analysisSet: restricted population labelled intention-to-treat");
    }
    // Require an explicit scope, not a passing mention of a sensitivity analysis.
    const scope = /^(?:in|among|for) (?:the )?(safety|per[- ]protocol|as[- ]treated|intent(?:ion)?[- ]to[- ]treat|ITT) (?:population|set|analysis|cohort)\b/i;
    for (const span of [result.source.text, result.context?.text]) {
      const match = span && scope.exec(span);
      if (!match) continue;
      const expected = /^i/i.test(match[1]) ? "intention-to-treat" : match[1].toLowerCase().replaceAll(" ", "-");
      // Response-evaluable patients of the intention-to-treat population are an evaluable set, not all of it.
      // Only where the same sentence gives the count over the evaluable patients.
      if (expected === "intention-to-treat" && result.analysisSet === "evaluable" && /^[^.]*\bof \d[\d,]* response[- ]evaluable\b/i.test(span)) continue;
      if (expected !== result.analysisSet) conflicts.push("analysisSet: " + match[0]);
    }
  }
  return conflicts;
}

// "No treatment-related grade 3 adverse events occurred in more than 5%" is a threshold, not zero.
const excludeThreshold = /(?![^.;|]*\bin\s+(?:more than|over|at least|[>≥])\s*\d)/;
// Require a named event immediately after "no" and its safety qualifiers.
// Stop at the event or a reporting phrase, excluding e.g. "no toxicity data".
const noSafetyEvent = new RegExp([
  /\bno\s+/,
  excludeThreshold,
  /(?:(?:serious|severe|(?:treatment|drug)[- ]related|dose[- ]limiting|grade\s+(?:≥\s*)?[1-5](?:\s+or\s+(?:higher|[1-5]))?)\s+){0,2}/,
  /(?:(?:adverse\s+)?events?|AEs?|infusion(?:[-\s]?site)?\s+reactions?|toxicit(?:y|ies)|deaths?|(?:(?:post[- ]procedure\s+)?infectious\s+)?complications?|major\s+bleeding)\b/,
  /(?=\s*(?:$|[.,;:)|]|(?:(?:were|was)\s+)?(?:occurred|reported|observed|seen|recorded|noted|related|higher|in|among|during|due|attributed|attributable|considered|or|and)\b))/,
].map(part => part.source).join(""), "i");
const noCount = /\bno\s+(?:(?:cases|patient)\b(?![-\s]reported\b|\s+data\b)|grade\s+[1-5](?:\s+or\s+[1-5])?\b(?=\s*(?:$|[.;|])))/i;
// Require a counted subject, excluding "no group differences" and "no gene expression data".
const noGenomicHit = new RegExp([
  /\bno\s+/,
  excludeThreshold,
  /(?:group|gene(?:\s+ontology\s+class)?|significant\s+hits)\b/,
  /(?=\s*(?:$|[.,;:)|]|(?:with|under|was|were|had|showed|met|reached|remained|passed|after|in|for|at)\b))/,
].map(part => part.source).join(""), "i");
// A null comparison ("did not observe any interaction") does not establish an event count.
const noneObserved = new RegExp([
  /\bdid\s+not\s+(?:observe|detect|find)\s+any\b/,
  /(?!\s+(?:(?:statistically\s+)?significant\s+)?(?:interactions?|differences?|associations?|changes?|effects?|evidence|data)\b)/,
  excludeThreshold,
].map(part => part.source).join(""), "i");

// Plain spaces can separate columns or counts ("19 346 of 600,000"). Require a feature
// field or a stated unit and never join across excerpts, decimal bounds or longer lists.
function hasGroupedCount(quote: string, n: number, key: string) {
  const feature = ["featuresTested", "featuresEvaluated", "totalSignificant", "upregulated", "downregulated"].includes(key);
  if (!feature && !["n", "nAnalysed", "events", "numerator", "denominator"].includes(key)) return false;
  for (const match of quote.matchAll(/(?<!\d[.,]|\d )\b[1-9]\d{0,2}(?:[ \u00a0\u2009]\d{3})+\b(?![.,]\d| \d)/g)) {
    if (Number(match[0].replace(/\s/g, "")) !== n) continue;
    if (feature || /^\s+(?:patients|participants|(?:cancer )?cases|events|deaths|samples|specimens)\b/i.test(quote.slice(match.index + match[0].length)))
      return true;
  }
  return false;
}

/** Separate unmatched figures from legacy study descriptors that still need
 * a fuller excerpt before their source can be checked at token boundaries. */
export function reviewResultNumbers(result: PaperResult | PaperResultInput) {
  const ctx = "context" in result && result.context ? ` ${result.context.text}` : "";
  const text = numericText(result.source.text + ctx, result.source.decimalSeparator)
    + (result.contextHeader ? " " + numericText(result.contextHeader.text, result.source.decimalSeparator) : "");
  // Read whole tokens at the precision printed. Numeric equality admits .650
  // for 0.65 without accepting 0.7 (or its prefix in 0.72) for that estimate.
  const printed = new Set<number>();
  for (const match of text.matchAll(/\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g)) {
    const value = Number(match[0]);
    printed.add(value);
    // A hyphen can also separate the two positive ends of an interval.
    if (text[match.index - 1] === "-") printed.add(-value);
  }
  const missing: number[] = [], incompleteContext: number[] = [];
  visitNumbers(result, (n, key, parent, row) => {
    if (printed.has(n)) return;
    if (n >= 1000 && hasGroupedCount(result.source.text, n, key)) return;
    // Keep excerpts separate and never use the scale to establish an event count or observed person-time.
    if (result.kind === "incidence-rate" && key === "perPersonYears") {
      const quotes = [result.source.text, result.context?.text, result.contextHeader?.text];
      if (n === 100_000 && quotes.some(s => s && /\bper\s+100 000\b(?![.,]\d| \d{3})/i.test(s))) return;
      if (n === 1_000_000 && quotes.some(s => s && /\bper\s+(?:million\b|1 000 000\b(?![.,]\d| \d{3}))/i.test(s))) return;
    }
    // Multiplicative words ("doubled", "tripled", "quadrupled") establish a relative-effect ratio, never an unrelated count.
    if (result.kind === "relative-effect" && key === "estimate") {
      if ((n === 2 && /\bdoubled\b/i.test(text)) || (n === 3 && /\btripled\b/i.test(text)) || (n === 4 && /\bquadrupled\b/i.test(text))) return;
    }
    // A bare 1 (including "1 of 1") is also a count. A reported 100% needs its own printed figure.
    if (result.kind === "reported-percentage" && key === "percent" && n === 100) {
      missing.push(n);
      return;
    }
    // A share printed as a proportion ("0.46") may be recorded as a percent where the result has no field for a
    // proportion. A landmark rate and a diagnostic measure have one (`proportion`), so theirs is held as printed.
    // Interval bounds get no such allowance: bounds printed as proportions beside a percentage keep their digits
    // and record it with `scale`. The December 2026 interval audit restored every converted bound, so a new
    // conversion now fails here (docs/proposals/paper-result-schema-v2-reconciled.md, "Interval scale").
    if (key === "percent" && result.kind !== "landmark-rate" && result.kind !== "diagnostic-accuracy" &&
      n > 1 && printed.has(n / 100)) return;
    if (key === "prespecifiedAlpha" && [...text.matchAll(/(\d+(?:\.\d+)?)%\s*(CI\b)?/gi)].some(m =>
      (m[2] ? 100 - Number(m[1]) : Number(m[1])) / 100 === n)) return;
    // A table cell can flatten a footnote marker against a three-place
    // inequality. Never round an equality or a point estimate this way.
    if (key === "pValue" && row.relation === "less-than" &&
      [...text.matchAll(/\|\s*<\s*(0\.\d{4})\s*\|/g)].some(m => Number(Number(m[1]).toFixed(3)) === n)) return;
    if (n === 0 && (key === "events" || key === "numerator" || key === "n") &&
      (noSafetyEvent.test(result.source.text) || noCount.test(result.source.text) ||
        noGenomicHit.test(result.source.text) || noneObserved.test(result.source.text))) return;
    if (n === 0 && ["n", "nWithDlt", "events", "numerator", "percent"].includes(key) &&
      /\b(?:no (?:patients|DLT|objective responses?|(?:unexpected or )?(?:cardiac|treatment-related) deaths|drug-related side effects)|absent in all)\b/i.test(text)) return;
    if (key === "nWithDlt" && n === 0 && typeof row.level === "string") {
      // Some tables enumerate the affected patients by dose level in footnotes.
      const levels = [...text.matchAll(/\bpatient \w+ \((DL\d+)\)/g)].map(m => m[1]);
      if (levels.length && !levels.includes(row.level.replace(/\s/g, ""))) return;
    }

    // Some legacy excerpts omit study descriptors from the table header or
    // methods. Retain their previous digit check only for this integer metadata,
    // never for a measured value, an interval, a p-value or a fractional figure.
    const descriptor = parent === "adverseEventGrade" ||
      (result.kind === "landmark-rate" && key === "value" && (parent === "landmark" || parent === "followUp")) ||
      (result.kind === "continuous-summary" && parent === "groups" && key === "n") ||
      (result.kind === "relative-effect" && key === "nEvents");
    if (descriptor && Number.isInteger(n) && text.includes(String(n))) {
      incompleteContext.push(n);
      return;
    }
    missing.push(n);
  });
  return { missing, incompleteContext, conflicts: resultConflicts(result) };
}

/** Unmatched figures for the corpus gate. See reviewResultNumbers for context gaps. */
export function unsourcedNumbers(result: PaperResult | PaperResultInput): number[] {
  return reviewResultNumbers(result).missing;
}
