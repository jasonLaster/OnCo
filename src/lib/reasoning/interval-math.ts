/**
 * INTERVAL ARITHMETIC for composed estimates: the standard normal quantile to working precision, and a ratio's standard
 * error on the log scale rebuilt from its printed confidence interval at the level the publication states.
 *
 * The graph stores no standard error. A publication prints a ratio and an interval, and the level of that interval is
 * not always 95%: an interim analysis prints 99.9%, a paper with three comparisons 99.5%. A formula that assumes 95%
 * turns such an interval into a standard error that is too large by half or more, so the level is read, never assumed,
 * and an interval that states none is refused (`ci-level-missing`).
 *
 * Pure functions, no graph. docs/TRANSFERABILITY-ASSUMPTIONS.md and docs/proposals/10x-composition-algebra.md say
 * where each is used.
 */

const SQRT_2PI = Math.sqrt(2 * Math.PI);
const density = (x: number) => Math.exp(-0.5 * x * x) / SQRT_2PI;

/**
 * The standard normal distribution function. Within five standard deviations: 0.5 + phi(x) * (x + x^3/3 + x^5/15 + ...),
 * a series whose terms are all of one sign, so nothing cancels. Beyond: the tail's continued fraction.
 */
export function normalCdf(x: number): number {
  if (Number.isNaN(x)) return NaN;
  if (x === Infinity) return 1;
  if (x === -Infinity) return 0;
  const a = Math.abs(x);
  if (a <= 5) {
    let term = a, sum = a;
    for (let k = 1; k < 400 && term > sum * 1e-17; k++) { term *= (a * a) / (2 * k + 1); sum += term; }
    const half = density(a) * sum;
    return x >= 0 ? 0.5 + half : 0.5 - half;
  }
  let f = a;
  for (let k = 60; k >= 1; k--) f = a + k / f;
  const tail = density(a) / f;
  return x >= 0 ? 1 - tail : tail;
}

// P. J. Acklam's rational approximation: relative error below 1.15e-9 before refinement.
const A = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
const B = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
const C = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
const D = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];

/**
 * The standard normal quantile: the z with `normalCdf(z) = p`, for 0 < p < 1. Acklam's approximation, then two steps of
 * Halley's method against `normalCdf`, which takes the error to about 1e-13 across the levels a publication prints
 * (`interval-math.test.ts` holds it to 1e-9). The quantile in argument.ts is good to 4.5e-4: enough to restate an
 * interval in prose, not enough to rebuild a standard error from one.
 */
export function normalQuantile(p: number): number {
  if (!(p > 0 && p < 1)) throw new RangeError(`normalQuantile: p must lie strictly between 0 and 1, got ${p}`);
  const low = 0.02425;
  let z: number;
  if (p < low) {
    const q = Math.sqrt(-2 * Math.log(p));
    z = (((((C[0] * q + C[1]) * q + C[2]) * q + C[3]) * q + C[4]) * q + C[5]) / ((((D[0] * q + D[1]) * q + D[2]) * q + D[3]) * q + 1);
  } else if (p > 1 - low) {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    z = -(((((C[0] * q + C[1]) * q + C[2]) * q + C[3]) * q + C[4]) * q + C[5]) / ((((D[0] * q + D[1]) * q + D[2]) * q + D[3]) * q + 1);
  } else {
    const q = p - 0.5, r = q * q;
    z = (((((A[0] * r + A[1]) * r + A[2]) * r + A[3]) * r + A[4]) * r + A[5]) * q / (((((B[0] * r + B[1]) * r + B[2]) * r + B[3]) * r + B[4]) * r + 1);
  }
  for (let i = 0; i < 2; i++) {
    const e = normalCdf(z) - p;
    const u = e / density(z);
    z -= u / (1 + (z * u) / 2);
  }
  return z;
}

/** The two-sided critical value of a confidence level given in percent: 1.959964 for 95. */
export function criticalValue(levelPercent: number): number {
  if (!(levelPercent > 0 && levelPercent < 100)) throw new RangeError(`criticalValue: level must lie strictly between 0 and 100, got ${levelPercent}`);
  return normalQuantile(0.5 + levelPercent / 200);
}

/** Decimal places of a number as it is stored. A trailing zero is lost in storage, so this can be under the print's. */
export function decimalsOf(n: number): number {
  const s = String(n);
  if (s.includes("e-")) return Number(s.split("e-")[1]) + (s.split("e-")[0].split(".")[1]?.length ?? 0);
  return s.split(".")[1]?.length ?? 0;
}

export type LogStandardErrorIssue = "ci-level-missing" | "invalid-log-estimate" | "ci-log-asymmetry";
export type LogStandardError =
  | {
    ok: true;
    /** The level the interval was printed at, percent. */
    levelPercent: number;
    /** From the bounds exactly as printed. */
    printed: number;
    /** The largest the printed precision allows: each bound moved half a unit of its last place outward. */
    widened: number;
    /** The precision assumed, in decimal places. */
    decimals: number;
  }
  | { ok: false; issue: LogStandardErrorIssue; detail: string };

/**
 * A ratio's standard error on the log scale, from a two-sided interval at its own stated level:
 * `(ln upper - ln lower) / (2 * z)`, where z is the critical value of that level.
 *
 * Refused when the level is not stated (never assumed to be 95%), when the three numbers are not `0 < lower < estimate
 * < upper`, and when the estimate cannot be the geometric centre of the bounds at any values the printed precision
 * allows: an interval that is not symmetric on the log scale was not built as estimate times or divided by a factor,
 * and this formula does not recover its standard error.
 *
 * `decimals` is the precision the numbers were printed to. Left out, it is the most decimal places any of the three
 * is stored with, which is the print's precision or coarser, so the widened figure is never too narrow.
 */
export function logStandardError(ratio: { estimate: number; lower: number; upper: number; levelPercent?: number; decimals?: number }): LogStandardError {
  const { estimate, lower, upper, levelPercent } = ratio;
  if (levelPercent === undefined) return { ok: false, issue: "ci-level-missing", detail: "the interval states no confidence level, and 95% is not assumed" };
  if (![estimate, lower, upper, levelPercent].every(Number.isFinite) || !(lower > 0 && lower < estimate && estimate < upper) || !(levelPercent > 0 && levelPercent < 100)) {
    return { ok: false, issue: "invalid-log-estimate", detail: `needs 0 < lower < estimate < upper at a level between 0 and 100; got ${estimate} (${lower} to ${upper}) at ${levelPercent}%` };
  }
  const decimals = ratio.decimals ?? Math.max(decimalsOf(estimate), decimalsOf(lower), decimalsOf(upper));
  const half = 0.5 * Math.pow(10, -decimals);
  const floor = (x: number) => Math.max(x - half, Number.MIN_VALUE);
  // Is there an estimate, a lower and an upper bound inside their rounding cells with estimate^2 = lower * upper?
  if (Math.pow(floor(estimate), 2) > (lower + half) * (upper + half) || Math.pow(estimate + half, 2) < floor(lower) * floor(upper)) {
    return { ok: false, issue: "ci-log-asymmetry", detail: `${estimate} is not the geometric centre of ${lower} and ${upper} at ${decimals} decimal places (it would be ${Math.sqrt(lower * upper).toFixed(decimals + 1)})` };
  }
  const z = criticalValue(levelPercent);
  return {
    ok: true, levelPercent, decimals,
    printed: (Math.log(upper) - Math.log(lower)) / (2 * z),
    widened: (Math.log(upper + half) - Math.log(floor(lower))) / (2 * z),
  };
}

/** The 95% critical value, to the precision of a double. */
export const Z95 = 1.959963984540054;
