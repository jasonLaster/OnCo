import { z } from "zod";

const label = z.string().min(1);
const probability = z.number().min(0).max(1);
const percent = z.number().min(0).max(100);
const count = z.number().int().nonnegative();
const notReached = z.literal("not-reached");

/**
 * The sentence(s) a result was read from, verbatim. Every number in the result must appear here.
 * `location` names where in the article the text sits when that is not plain prose: "Table 2", "Figure 3 legend",
 * "Supplementary Table S4". A result read from a figure's bars or curves, not its printed numbers, has no source.
 */
const source = z.strictObject({
  section: z.enum(["abstract", "full-text"]),
  location: label.optional(),
  text: label.max(700),
});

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
 * - assigned-strategy: allocation to acting on a test, such as ctDNA-triggered therapy or subtype-matched therapy. Tests whether using the test helps.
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
const analysisSet = z.enum(["intention-to-treat", "modified-intention-to-treat", "per-protocol", "as-treated", "safety", "evaluable"]);

/**
 * What one observation is. Results default to patients; preclinical and molecular papers count other things, and a
 * proportion of mice, peptides or one-megabase segments is not a proportion of patients.
 */
export const ANALYSIS_UNITS = ["patients", "tumours", "lesions", "specimens", "animals", "cell-lines", "cells", "clones", "variants", "peptides", "genomic-segments", "features"] as const;
const unit = z.enum(ANALYSIS_UNITS);

const interval = <T extends z.ZodType>(bound: T) => z.strictObject({
  /** Omitted when the publication does not state the level. */
  levelPercent: z.number().positive().lt(100).optional(),
  lower: z.number(),
  upper: bound,
});
const numericInterval = interval(z.number()).refine(ci => ci.lower <= ci.upper, "Reversed confidence interval");
const percentInterval = interval(percent).refine(ci => ci.lower >= 0 && ci.lower <= ci.upper, "Invalid percent interval");
const probabilityInterval = interval(probability).refine(ci => ci.lower >= 0 && ci.lower <= ci.upper, "Invalid probability interval");

const hypothesisTest = z.strictObject({
  /** Omitted only when the publication gives a false discovery rate and no p-value. */
  pValue: probability.optional(),
  /** "less-than" for a reported bound such as P < 0.001. */
  relation: z.enum(["equal", "less-than"]).optional(),
  /** The prespecified significance boundary, when the publication states one. */
  prespecifiedAlpha: probability.optional(),
  sidedness: z.enum(["one-sided", "two-sided"]).optional(),
  /** The test as the publication names it: log-rank, Fisher's exact, Wilcoxon signed-rank, Cochran-Armitage. */
  test: label.optional(),
  /** The q-value or false discovery rate the publication gives beside the p-value, for results among many tests. */
  falseDiscoveryRate: probability.optional(),
}).refine(t => t.pValue !== undefined || t.falseDiscoveryRate !== undefined, "A test needs a p-value or a false discovery rate");

/** CTCAE grade range for adverse-event endpoints, e.g. grade 3 or higher is { minimum: 3 }. */
const adverseEventGrade = z.strictObject({
  minimum: z.number().int().min(1).max(5),
  maximum: z.number().int().min(1).max(5).optional(),
}).refine(g => g.maximum === undefined || g.minimum <= g.maximum, "Reversed grade range");

/** Groups are the arms or categories compared within one population; a second population is a second result. */
const groups = <T extends z.ZodType<{ group: string }>>(group: T) => z.array(group).min(1)
  .refine(gs => new Set(gs.map(g => g.group)).size === gs.length, "Each group label must be distinct");

/** A stated difference between two groups. Either part may be missing; a difference is never computed here. */
const difference = z.strictObject({ percentagePoints: z.number().optional(), confidenceInterval: numericInterval.optional() })
  .refine(d => d.percentagePoints !== undefined || d.confidenceInterval, "A difference needs a value or an interval");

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
});

const timeUnit = z.enum(["days", "weeks", "months", "years"]);

const clinical = {
  endpoint: label,
  /** The publication's own definition, when it states one: "ypT0/is ypN0", "RECIST 1.1", "from randomization to recurrence or death". */
  endpointDefinition: label.optional(),
  population: label,
  analysisUnit: unit.optional(),
  groupBasis,
  subgroup: subgroup.optional(),
  analysis: analysis.optional(),
  analysisSet: analysisSet.optional(),
  hypothesisTest: hypothesisTest.optional(),
  source,
  sourceConflict: sourceConflict.optional(),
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
const groupCountMatchesBasis = (r: { groupBasis: string; groups: unknown[] }) => r.groupBasis !== "single-group" || r.groups.length === 1;
const GROUP_COUNT_MESSAGE = "A single-group result has exactly one group";

/** A summary of a continuous measure: the value with the spread the publication gives beside it. */
const continuousValue = z.strictObject({
  statistic: z.enum(["mean", "median", "geometric-mean"]),
  value: z.number(),
  spread: z.discriminatedUnion("type", [
    z.strictObject({ type: z.enum(["sd", "sem", "median-absolute-deviation"]), value: z.number().nonnegative() }),
    z.strictObject({ type: z.enum(["iqr", "range", "confidence-interval"]), lower: z.number(), upper: z.number() }),
  ]).optional(),
});

/** Results belong to a publication. Distinguish what was counted, estimated, stated or measured. */
export const PaperResultSchema = z.discriminatedUnion("kind", [
  /** Both numerator and denominator are stated. */
  z.strictObject({
    kind: z.literal("observed-proportion"),
    ...proportion,
    groups: groups(z.strictObject({
      group: label,
      numerator: count,
      denominator: z.number().int().positive(),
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
      percent,
      denominator: z.number().int().positive().optional(),
      confidenceInterval: percentInterval.optional(),
    })),
    difference: difference.optional(),
  }).refine(groupCountMatchesBasis, GROUP_COUNT_MESSAGE),
  /** A proportion estimated by a model rather than counted, such as Bayesian pCR estimates in an adaptive trial. */
  z.strictObject({
    kind: z.literal("model-estimated-proportion"),
    ...proportion,
    method: label,
    groups: groups(z.strictObject({ group: label, estimatedPercent: percent })),
  }).refine(groupCountMatchesBasis, GROUP_COUNT_MESSAGE),
  /** Survival or event-free probability at a fixed time, usually a Kaplan-Meier estimate. */
  z.strictObject({
    kind: z.literal("landmark-rate"),
    ...clinical,
    landmark: z.strictObject({ value: z.number().positive(), unit: timeUnit }),
    groups: groups(z.strictObject({ group: label, percent, confidenceInterval: percentInterval.optional() })),
    difference: difference.optional(),
  }).refine(groupCountMatchesBasis, GROUP_COUNT_MESSAGE),
  /**
   * Median time to an event per group. "not-reached" when fewer than half the group had the event. `estimator` is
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
      median: z.union([z.number().nonnegative(), notReached]),
      confidenceInterval: interval(z.union([z.number(), notReached])).optional(),
      range: z.strictObject({ lower: z.number().nonnegative(), upper: z.number().nonnegative() }).optional(),
    })),
  }).refine(groupCountMatchesBasis, GROUP_COUNT_MESSAGE),
  /**
   * A hazard or odds ratio. A ratio compares `group` with `referenceGroup`; a ratio for a continuous predictor is
   * per `perUnit` of it instead ("per 10 percentage points of stromal TILs", "per interquartile range").
   */
  z.strictObject({
    kind: z.literal("relative-effect"),
    measure: z.enum(["hazard-ratio", "odds-ratio"]),
    ...clinical,
    group: label.optional(),
    /** "not-stated" when the publication gives a ratio without naming its comparator. */
    referenceGroup: label.optional(),
    perUnit: label.optional(),
    /** "adjusted" when the publication names a multivariable or stratified model. */
    adjustment: z.enum(["adjusted", "unadjusted"]).optional(),
    /** The model and the covariates the publication lists for it. */
    model: z.strictObject({
      type: z.enum(["cox", "logistic", "fine-gray", "other"]),
      covariates: z.array(label).min(1).optional(),
      stratifiedBy: z.array(label).min(1).optional(),
    }).optional(),
    /** Zero is a real estimate when a group had no events, as an odds ratio of 0.00 (0.00 to 1.04) shows. */
    estimate: z.number().nonnegative(),
    confidenceInterval: numericInterval.optional(),
  })
    .refine(r => r.confidenceInterval || r.hypothesisTest, "A ratio needs a confidence interval or a hypothesis test")
    .refine(r => (r.perUnit === undefined) === (r.group !== undefined && r.referenceGroup !== undefined),
      "A ratio compares a group with a reference group, or is per unit of a continuous predictor, not both")
    .refine(r => r.model === undefined || r.adjustment !== "unadjusted" || !r.model.covariates, "An unadjusted ratio has no covariates"),
  /**
   * A comparison the publication reports only as a test: a log-rank p-value with no hazard ratio or median, a
   * Kruskal-Wallis test across subtypes, a Fisher's exact test between two markers. Records that the groups differed
   * (or did not) without inventing a size for the difference.
   */
  z.strictObject({
    kind: z.literal("comparison-test"),
    ...clinical,
    groups: z.array(label).min(2),
    /** What the publication says about the direction, when it says it: "higher in responders". */
    direction: label.optional(),
    hypothesisTest,
  }).refine(r => r.groupBasis !== "single-group", "A comparison has more than one group"),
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
    hypothesisTest,
  }).refine(r => r.groupBasis !== "single-group", "An interaction compares groups"),
  /** A continuous measure summarised per group or per timepoint: TIL percentages by response, tumour volume by arm, a score before and after treatment. */
  z.strictObject({
    kind: z.literal("continuous-summary"),
    ...clinical,
    measure: label,
    /** The measure's unit as printed: "percent", "mm3", "copies per mL", "points". */
    measureUnit: label.optional(),
    timepoint: label.optional(),
    groups: groups(z.strictObject({ group: label, n: count.optional(), summary: continuousValue })),
    /** A stated difference between the groups, such as a mean change or a least-squares mean difference. */
    difference: z.strictObject({ value: z.number().optional(), confidenceInterval: numericInterval.optional() })
      .refine(d => d.value !== undefined || d.confidenceInterval, "A difference needs a value or an interval").optional(),
  }).refine(groupCountMatchesBasis, GROUP_COUNT_MESSAGE),
  /** How closely two measures move together: a correlation, agreement between two assays, or variance explained. */
  z.strictObject({
    kind: z.literal("correlation"),
    variables: z.tuple([label, label]),
    population: label,
    analysisUnit: unit.optional(),
    /** "not-stated" when the publication prints "r = 0.7" without naming the coefficient. */
    coefficient: z.enum(["pearson", "spearman", "kendall", "intraclass", "r-squared", "concordance", "cohen-kappa", "not-stated"]),
    value: z.number().min(-1).max(1),
    n: count.optional(),
    confidenceInterval: interval(z.number().min(-1).max(1)).optional(),
    hypothesisTest: hypothesisTest.optional(),
    source,
    sourceConflict: sourceConflict.optional(),
  }),
  /**
   * How well a test or model classifies against a reference standard at one threshold. Each measure is stated, never
   * computed from the others or from the counts.
   */
  z.strictObject({
    kind: z.literal("diagnostic-accuracy"),
    test: label,
    referenceStandard: label,
    population: label,
    analysisUnit: unit.optional(),
    /** The positivity rule, as printed: "ctDNA detected at any level", "posttreatment MRI with no enhancement". */
    threshold: label.optional(),
    /** How the threshold and the test were evaluated: on the data that chose them, cross-validated, on held-out data, or in a separate cohort. */
    validation: z.enum(["apparent", "cross-validated", "bootstrap", "held-out", "external"]).optional(),
    counts: z.strictObject({ truePositive: count, falsePositive: count, falseNegative: count, trueNegative: count }).partial().optional(),
    measures: z.array(z.strictObject({
      measure: z.enum(["sensitivity", "specificity", "positive-predictive-value", "negative-predictive-value", "accuracy"]),
      /** As printed: a percentage (86 percent) or a proportion (0.86). Never converted from one to the other. */
      percent: percent.optional(),
      proportion: probability.optional(),
      numerator: count.optional(),
      denominator: z.number().int().positive().optional(),
      confidenceInterval: z.union([percentInterval, probabilityInterval]).optional(),
    }).refine(m => (m.percent === undefined) !== (m.proportion === undefined), "Give the measure as a percent or as a proportion, as printed")).min(1).refine(ms => new Set(ms.map(m => m.measure)).size === ms.length, "Each measure appears once"),
    source,
    sourceConflict: sourceConflict.optional(),
  }),
  z.strictObject({
    kind: z.literal("model-discrimination"),
    model: label,
    predictionTask: label,
    evaluationPopulation: label,
    evaluationUnit: label,
    /** "c-index" for a concordance index from a survival model; "auroc" for the area under the ROC curve. */
    metric: z.enum(["auroc", "c-index"]).default("auroc"),
    /** As printed: a proportion (0.83) or, where the publication prints one, a percentage (83%). Never converted. */
    auroc: probability.optional(),
    aurocPercent: percent.optional(),
    confidenceInterval: z.union([probabilityInterval, percentInterval]).optional(),
    /** For time-dependent discrimination: the horizon at which it was measured. */
    horizon: z.strictObject({ value: z.number().positive(), unit: timeUnit }).optional(),
    validation: z.enum(["apparent", "cross-validated", "bootstrap", "held-out", "external"]).optional(),
    n: count.optional(),
    hypothesisTest: hypothesisTest.optional(),
    source,
    sourceConflict: sourceConflict.optional(),
  }).refine(r => (r.auroc === undefined) !== (r.aurocPercent === undefined), "Give the discrimination as a proportion or a percent, as printed"),
  z.strictObject({
    kind: z.literal("analytical-detection"),
    assay: label,
    sampleContext: label,
    measurand: label,
    /** limit-of-detection: a stated LOD whose detection probability is not given. */
    metric: z.enum(["lowest-observed", "mean-detection-threshold", "lod95", "limit-of-detection", "analytical-specificity"]),
    value: z.number().nonnegative(),
    unit: z.enum(["ppm", "percent"]),
    source,
  }),
]);

export type PaperResult = z.infer<typeof PaperResultSchema>;
export type PaperResultInput = z.input<typeof PaperResultSchema>;

/** Every number a result asserts, for checking against its source text. */
export function resultNumbers(value: unknown, out: number[] = []): number[] {
  if (typeof value === "number") out.push(value);
  else if (Array.isArray(value)) value.forEach(v => resultNumbers(v, out));
  else if (value && typeof value === "object") {
    for (const [key, v] of Object.entries(value)) if (key !== "source" && key !== "sourceConflict" && key !== "levelPercent") resultNumbers(v, out);
  }
  return out;
}

const NUMBER_WORDS: Record<string, number> = {
  zero: 0, none: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
  nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};

/**
 * A source sentence in the form numbers can be found in. Publications print 0·56 and .006 for 0.56 and 0.006, 1,047
 * for 1047, 7.1 × 10^-3 or 7.1e-3 for 0.0071, and "six of 13" or "Twenty-seven" in words; thin spaces separate digits from units.
 * The words become digits here so that a count written in words can be checked, never so that one can be invented.
 */
export function numericText(text: string): string {
  return text.normalize("NFKC")
    .replace(/·/g, ".")
    .replace(/[−–]/g, "-")
    .replace(/(^|[\s=(])-\s+(\d)/g, "$1-$2")
    .replace(/(\d),(\d{3})(?!\d)/g, "$1$2")
    .replace(/(\d+(?:\.\d+)?)\s*(?:[x×]|\\?times)\s*10\s*\^?\s*\{?\s*(-?)\s*(\d+)\}?/g, (_, m, sign, e) => `${m} ${String(Number(`${m}e${sign}${e}`))}`)
    .replace(/(^|[^0-9])\.(\d)/g, "$10.$2")
    .replace(/(\d+(?:\.\d+)?)[eE](-?\d+)\b/g, (m, a, e) => `${m} ${String(Number(`${a}e${e}`))}`)
    .replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)-(one|two|three|four|five|six|seven|eight|nine)\b/gi,
      (_, t, o) => String(NUMBER_WORDS[t.toLowerCase()] + NUMBER_WORDS[o.toLowerCase()]))
    .replace(/\b(zero|none|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\b/gi,
      w => String(NUMBER_WORDS[w.toLowerCase()]));
}

/** The numbers a result asserts that its source sentence does not contain. */
export function unsourcedNumbers(result: PaperResult | PaperResultInput): number[] {
  const text = numericText(result.source.text);
  return resultNumbers(result).filter(n => ![String(n), n.toFixed(1), n.toFixed(2), n.toFixed(3)].some(form => text.includes(form)));
}
