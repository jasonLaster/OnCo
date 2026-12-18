import { numericText, type PaperResult, type PaperResultInput } from "./paper-result";

/**
 * Every interval a paper result stores, beside the estimate it belongs to, and the checks that the two agree.
 *
 * A result keeps each figure on the scale the publication printed. A percentage printed with bounds given as
 * proportions ("45.9%, 95% CI = 0.38 to 0.54") therefore stores bounds on a different scale from its estimate, and
 * the interval says so with `scale` (docs/proposals/paper-result-schema-v2-reconciled.md, "Interval scale"). Without
 * that record, bounds that do not contain the estimate are a transcription error, a silent conversion, or the
 * publication contradicting itself, and `intervalProblems` reports them.
 */

type Row = PaperResult | PaperResultInput;
type Json = Record<string, unknown>;

export type FigureScale = "percent" | "proportion" | "number";

export type StoredInterval = {
  /** Where the interval sits in the result: `groups[0].confidenceInterval`. */
  path: string;
  type: "confidence" | "credible" | "one-sided";
  /** Where its estimate sits, when the result stores one. */
  estimatePath?: string;
  estimate?: number;
  /** The estimate was worked out here from printed counts, for the check alone. Never stored. */
  fromCounts?: boolean;
  /** The estimate is an unsigned change whose sign is in `direction`, so the bounds may carry either sign. */
  unsigned?: boolean;
  estimateScale: FigureScale;
  /** The scale the bounds were printed on, when the result records that it differs from the estimate's. */
  printedScale?: "percent" | "proportion";
  lower?: number;
  upper?: number;
  /** A one-sided bound has a direction and one value. */
  bound?: { direction: "lower" | "upper"; value: number };
  levelPercent?: number;
};

const SKIPPED = new Set(["source", "context", "contextHeader", "sourceConflict"]);
const ESTIMATE_KEYS = [
  "percent", "proportion", "estimatedPercent", "median", "mean", "rate", "estimate", "percentagePoints",
  "auroc", "aurocPercent", "auprc", "value",
] as const;
const PERCENT_KEYS = new Set(["percent", "estimatedPercent", "aurocPercent", "percentagePoints"]);
const PROPORTION_KEYS = new Set(["proportion", "auroc", "auprc"]);
const UNSIGNED = new Set(["increase", "decrease", "higher", "lower"]);

/** The older spelling of `confidenceInterval` with `scale: "proportion"`: the field's name records the printed scale. */
export const INTERVAL_SCALE_FIELDS: Readonly<Record<string, "proportion">> = { confidenceIntervalProportion: "proportion" };

const scaleOf = (key: string): FigureScale => PERCENT_KEYS.has(key) ? "percent" : PROPORTION_KEYS.has(key) ? "proportion" : "number";

function estimateOf(node: Json, kind: string, atRoot: boolean): Pick<StoredInterval, "estimate" | "estimatePath" | "estimateScale" | "fromCounts"> {
  // A score difference stores its estimate in `difference`, a number; elsewhere `difference` is an object with its own interval.
  if (atRoot && kind === "score-difference" && typeof node.difference === "number") {
    return { estimate: node.difference, estimatePath: "difference", estimateScale: "number" };
  }
  for (const key of ESTIMATE_KEYS) {
    if (typeof node[key] === "number") return { estimate: node[key] as number, estimatePath: key, estimateScale: scaleOf(key) };
  }
  if (typeof node.numerator === "number" && typeof node.denominator === "number" && node.denominator > 0) {
    return { estimate: (node.numerator / node.denominator) * 100, estimatePath: "numerator/denominator", estimateScale: "percent", fromCounts: true };
  }
  // A group that prints only a range, a "not reached" median or a "not estimable" rate has no estimate to bracket.
  const named = ESTIMATE_KEYS.find(key => node[key] !== undefined);
  return { estimateScale: named ? scaleOf(named) : kind === "observed-proportion" || kind === "reported-percentage" ? "percent" : "number" };
}

const num = (v: unknown) => typeof v === "number" ? v : undefined;

/** Every confidence interval, credible interval and one-sided bound in a result, with the estimate beside it. */
export function storedIntervals(result: Row): StoredInterval[] {
  const out: StoredInterval[] = [];
  const kind = result.kind;
  const walk = (value: unknown, path: string) => {
    if (Array.isArray(value)) return value.forEach((v, i) => walk(v, `${path}[${i}]`));
    if (!value || typeof value !== "object") return;
    const node = value as Json;
    const at = (key: string) => path ? `${path}.${key}` : key;
    const estimate = () => {
      const e = estimateOf(node, kind, path === "");
      return {
        ...e,
        ...(e.estimatePath && { estimatePath: e.fromCounts ? at("numerator") : at(e.estimatePath) }),
        ...(typeof node.direction === "string" && UNSIGNED.has(node.direction) && { unsigned: true }),
      };
    };
    for (const [key, type] of [["confidenceInterval", "confidence"], ["confidenceIntervalProportion", "confidence"], ["credibleInterval", "credible"]] as const) {
      const ci = node[key] as Json | undefined;
      if (!ci || typeof ci !== "object") continue;
      const printedScale = INTERVAL_SCALE_FIELDS[key] ?? (ci.scale === "percent" || ci.scale === "proportion" ? ci.scale : undefined);
      out.push({
        path: at(key), type, ...estimate(), ...(printedScale && { printedScale }),
        lower: num(ci.lower), upper: num(ci.upper), levelPercent: num(ci.levelPercent),
      });
    }
    const bound = node.confidenceBound as Json | undefined;
    if (bound && typeof bound === "object" && typeof bound.value === "number" && (bound.direction === "lower" || bound.direction === "upper")) {
      out.push({
        path: at("confidenceBound"), type: "one-sided", ...estimate(),
        bound: { direction: bound.direction, value: bound.value }, levelPercent: num(bound.levelPercent),
      });
    }
    const spread = node.spread as Json | undefined;
    if (spread && typeof spread === "object" && spread.type === "confidence-interval") {
      out.push({ path: at("spread"), type: "confidence", ...estimate(), lower: num(spread.lower), upper: num(spread.upper) });
    }
    for (const [key, child] of Object.entries(node)) {
      if (SKIPPED.has(key) || key === "confidenceInterval" || key === "confidenceIntervalProportion" || key === "credibleInterval" || key === "confidenceBound" || key === "spread") continue;
      walk(child, at(key));
    }
  };
  walk(result, "");
  return out;
}

/** The text a result's numbers are read from, in the form numbers can be found in. */
export function quotedText(result: Row): string {
  const context = "context" in result && result.context ? ` ${result.context.text}` : "";
  return numericText(result.source.text + context, result.source.decimalSeparator)
    + (result.contextHeader ? " " + numericText(result.contextHeader.text, result.source.decimalSeparator) : "");
}

const TOKEN = /\d+(?:\.\d+)?/g;

/**
 * Half a unit of the last place the quoted text prints a figure to: 0.05 for "1.0", 0.5 for "11". A figure the quote
 * prints nowhere gets none. Where it is printed at several precisions the finest counts, so the allowance is the smallest.
 */
function halfUnit(figure: number, text: string): number {
  let decimals = -1;
  for (const match of text.matchAll(TOKEN)) {
    if (Number(match[0]) !== Math.abs(figure)) continue;
    decimals = Math.max(decimals, match[0].includes(".") ? match[0].length - match[0].indexOf(".") - 1 : 0);
  }
  return decimals < 0 ? 0 : 0.5 * 10 ** -decimals;
}

export type IntervalProblem = {
  path: string;
  /**
   * - scale-differs: the bounds contain the estimate only once one of them is moved between percent and proportion,
   *   and the interval does not record the scale it was printed on.
   * - sign-differs: the bounds contain the estimate with its sign reversed.
   * - does-not-bracket: the bounds do not contain the estimate on any reading.
   */
  problem: "scale-differs" | "sign-differs" | "does-not-bracket";
  detail: string;
};

const EPSILON = 1e-9;

/**
 * Intervals that do not contain their own estimate.
 *
 * Bounds printed on another scale are moved to the estimate's scale first, when the interval records that scale
 * (`scale`, or the older `confidenceIntervalProportion`). Rounding is allowed for and nothing else: an estimate and a
 * bound may each sit half a unit of their last printed place from the true figure, so "HR 1.03 (CI 1.0 to 1.0)" and
 * "median 11 (11.3 to 14.2)" are consistent and "median 5 (5.7 to 8.8)" is not. A percentage worked out here from
 * printed counts is allowed half a percentage point, since the publication rounded its own from the same counts.
 */
export function intervalProblems(result: Row): IntervalProblem[] {
  const problems: IntervalProblem[] = [];
  let text: string | undefined;
  for (const ci of storedIntervals(result)) {
    if (ci.estimate === undefined) continue;
    const estimate = ci.estimate;
    const factor = !ci.printedScale || ci.printedScale === ci.estimateScale ? 1
      : ci.printedScale === "proportion" ? 100 : 0.01;
    const lower = ci.bound ? (ci.bound.direction === "lower" ? ci.bound.value : undefined) : ci.lower;
    const upper = ci.bound ? (ci.bound.direction === "upper" ? ci.bound.value : undefined) : ci.upper;
    if (lower === undefined && upper === undefined) continue;
    const quote = text ??= quotedText(result);
    const own = ci.fromCounts ? 0.5 : halfUnit(estimate, quote);
    /**
     * Whether the bounds, read on `scale` times their stored value, can contain the figure. With rounding the test is
     * strict: "8 (9 to 12.3)" needs a median below 8.5 and a lower bound of 8.5 or more, which cannot both hold.
     */
    const inside = (figure: number, scale: number) => {
      const fits = (bound: number | undefined, side: 1 | -1) => {
        if (bound === undefined) return true;
        const slack = own + halfUnit(bound, quote) * scale;
        const gap = side * (bound * scale - figure);
        return slack > 0 ? gap > -slack + EPSILON : gap >= -EPSILON;
      };
      return fits(upper, 1) && fits(lower, -1);
    };
    if (inside(estimate, factor) || (ci.unsigned && inside(-estimate, factor))) continue;
    const shown = `${ci.estimatePath} ${Number(estimate.toFixed(4))} beside ${lower ?? "-"} to ${upper ?? "-"}`;
    // A share and its bounds can only be a hundredfold apart; the same test on any other figure would be a coincidence.
    const share = ci.estimateScale !== "number";
    if (share && !ci.printedScale && ci.estimateScale === "percent" && inside(estimate, 100)) {
      problems.push({ path: ci.path, problem: "scale-differs", detail: `${shown}: the bounds read as proportions beside a percentage, and the interval does not say so` });
    } else if (share && !ci.printedScale && ci.estimateScale === "proportion" && inside(estimate, 0.01)) {
      problems.push({ path: ci.path, problem: "scale-differs", detail: `${shown}: the bounds read as percentages beside a proportion, and the interval does not say so` });
    } else if (inside(-estimate, factor)) {
      problems.push({ path: ci.path, problem: "sign-differs", detail: `${shown}: the bounds contain the estimate with its sign reversed` });
    } else {
      problems.push({ path: ci.path, problem: "does-not-bracket", detail: shown });
    }
  }
  return problems;
}
