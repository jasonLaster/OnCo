/**
 * Paired statistics for Eval v2. The independent unit is the case: every judge and order vote for a case travels
 * together. Intervals describe case mix for these fixed answers and judges only.
 */
import type { Order } from "./schema";

/** A vote mapped back to arms. 1 = treatment preferred, 0.5 = tie, 0 = comparator, null = abstained. */
export interface ArmVote {
  caseId: string;
  judgeId: string;
  order: Order;
  points: 0 | 0.5 | 1 | null;
}

export interface Interval {
  estimate: number;
  low: number;
  high: number;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Percentile 95% interval of the pooled vote mean, sampling cases with replacement. */
export function caseClusterBootstrap(votes: ArmVote[], options: { seed: number; draws: number }): Interval {
  const byCase = new Map<string, { sum: number; n: number }>();
  for (const vote of votes) {
    const cell = byCase.get(vote.caseId) ?? { sum: 0, n: 0 };
    if (vote.points !== null) {
      cell.sum += vote.points;
      cell.n += 1;
    }
    byCase.set(vote.caseId, cell);
  }
  // Sorted, so the result does not depend on the order the votes arrived in.
  const cells = [...byCase.keys()].sort().map((id) => byCase.get(id)!);
  const total = cells.reduce((t, c) => ({ sum: t.sum + c.sum, n: t.n + c.n }), { sum: 0, n: 0 });
  if (total.n === 0) throw new Error("no scored votes to resample");

  const random = mulberry32(options.seed);
  const means: number[] = [];
  for (let draw = 0; draw < options.draws; draw++) {
    let sum = 0;
    let n = 0;
    for (let i = 0; i < cells.length; i++) {
      const cell = cells[Math.floor(random() * cells.length)];
      sum += cell.sum;
      n += cell.n;
    }
    // A draw of only abstained cases carries no information: it spans the whole scale.
    means.push(n === 0 ? Number.NaN : sum / n);
  }
  const low = means.map((m) => (Number.isNaN(m) ? 0 : m)).sort((a, b) => a - b);
  const high = means.map((m) => (Number.isNaN(m) ? 1 : m)).sort((a, b) => a - b);
  return {
    estimate: total.sum / total.n,
    low: low[Math.floor(0.025 * (options.draws - 1))],
    high: high[Math.ceil(0.975 * (options.draws - 1))],
  };
}

/** Exact two-sided McNemar test (binomial, p = 1/2) on the two discordant counts of paired binary outcomes. */
export function mcNemarExact(onlyFirst: number, onlySecond: number): number {
  if (![onlyFirst, onlySecond].every((x) => Number.isInteger(x) && x >= 0)) throw new Error("discordant counts are non-negative integers");
  const n = onlyFirst + onlySecond;
  let logChoose = 0;
  let tail = 0;
  for (let k = 0; k <= Math.min(onlyFirst, onlySecond); k++) {
    if (k > 0) logChoose += Math.log(n - k + 1) - Math.log(k);
    tail += Math.exp(logChoose - n * Math.LN2);
  }
  return Math.min(1, 2 * tail);
}

/** How often one judge's verdict on a case changes when the two answers swap places. */
export function orderFlips(votes: ArmVote[]) {
  const pairs = new Map<string, Partial<Record<Order, ArmVote["points"]>>>();
  for (const v of votes) {
    const key = `${v.caseId}|${v.judgeId}`;
    pairs.set(key, { ...pairs.get(key), [v.order]: v.points });
  }
  let comparable = 0;
  let flips = 0;
  let excluded = 0;
  for (const { forward, swapped } of pairs.values()) {
    if (forward === undefined || swapped === undefined || forward === null || swapped === null) excluded++;
    else {
      comparable++;
      if (forward !== swapped) flips++;
    }
  }
  return { comparable, flips, excluded, rate: comparable === 0 ? null : flips / comparable };
}

/** Exact agreement and Cohen's kappa for each pair of judges over the same case and order. */
export function interJudgeAgreement(votes: ArmVote[]) {
  const judges = [...new Set(votes.map((v) => v.judgeId))].sort();
  const byJudge = new Map(judges.map((j) => [j, new Map<string, ArmVote["points"]>()]));
  for (const v of votes) byJudge.get(v.judgeId)!.set(`${v.caseId}|${v.order}`, v.points);

  return judges.flatMap((first, i) =>
    judges.slice(i + 1).map((second) => {
      const paired: [number, number][] = [];
      for (const [key, x] of byJudge.get(first)!) {
        const y = byJudge.get(second)!.get(key);
        if (x !== null && y !== undefined && y !== null) paired.push([x, y]);
      }
      const n = paired.length;
      const agree = paired.filter(([x, y]) => x === y).length;
      let kappa: number | null = null;
      if (n > 0) {
        const expected = [0, 0.5, 1].reduce((t, c) => t + (paired.filter((p) => p[0] === c).length * paired.filter((p) => p[1] === c).length) / (n * n), 0);
        if (expected < 1) kappa = (agree / n - expected) / (1 - expected);
      }
      return { judges: [first, second] as const, comparable: n, agree, rate: n === 0 ? null : agree / n, kappa };
    }),
  );
}

/** The preference score with each judge removed in turn. Null when nothing would be left. */
export function leaveOneJudgeOut(votes: ArmVote[], options: { seed: number; draws: number }) {
  return [...new Set(votes.map((v) => v.judgeId))].sort().map((judgeId) => {
    const rest = votes.filter((v) => v.judgeId !== judgeId);
    const scored = rest.some((v) => v.points !== null);
    return { without: judgeId, score: scored ? caseClusterBootstrap(rest, options) : null };
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Formal-reasoning ablation defect statistics (PREREGISTRATION.md Section 4)
// ---------------------------------------------------------------------------------------------------------------

export const DEFAULT_PERMUTATION_SEED = 20261227;
export const DEFAULT_PERMUTATION_DRAWS = 100_000;
export const DEFAULT_DEFECT_BOOTSTRAP_DRAWS = 50_000;

export interface PairedPermutationResult {
  meanDiff: number;
  pValue: number;
  draws: number;
  seed: number;
  n: number;
}

/**
 * Two-sided sign-flip permutation test on the mean paired difference (control minus treatment).
 * Default: 100,000 draws, deterministic PRNG seed 20261227 (PREREGISTRATION Section 4).
 */
export function pairedSignFlipPermutation(
  differences: readonly number[],
  options: { draws?: number; seed?: number } = {},
): PairedPermutationResult {
  const n = differences.length;
  if (n === 0) throw new Error("pairedSignFlipPermutation requires at least one paired difference");
  const draws = options.draws ?? DEFAULT_PERMUTATION_DRAWS;
  const seed = options.seed ?? DEFAULT_PERMUTATION_SEED;
  if (!Number.isInteger(draws) || draws < 1) throw new Error("draws must be a positive integer");

  let obsSum = 0;
  let anyNonZero = false;
  for (let i = 0; i < n; i++) {
    const d = differences[i];
    obsSum += d;
    if (d !== 0) anyNonZero = true;
  }
  const meanDiff = obsSum / n;
  if (!anyNonZero) return { meanDiff: 0, pValue: 1, draws, seed, n };

  const absObsSum = Math.abs(obsSum);
  const eps = 1e-12 * Math.max(1, absObsSum);
  const random = mulberry32(seed);
  let extreme = 0;
  for (let draw = 0; draw < draws; draw++) {
    let sum = 0;
    for (let i = 0; i < n; i++) {
      sum += random() < 0.5 ? differences[i] : -differences[i];
    }
    if (Math.abs(sum) >= absObsSum - eps) extreme++;
  }
  return {
    meanDiff,
    pValue: (extreme + 1) / (draws + 1),
    draws,
    seed,
    n,
  };
}

/** Complementary error function (Abramowitz & Stegun 7.1.26, max error < 1.5e-7). */
function erfc(x: number): number {
  const z = Math.abs(x);
  const t = 1 / (1 + 0.5 * z);
  const ans =
    t *
    Math.exp(
      -z * z -
        1.26551223 +
        t *
          (1.00002368 +
            t *
              (0.37409196 +
                t *
                  (0.09678418 +
                    t *
                      (-0.18628806 +
                        t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))),
    );
  return x >= 0 ? ans : 2 - ans;
}

export interface WilcoxonPrattResult {
  statistic: number;
  wPlus: number;
  wMinus: number;
  z: number;
  pValue: number;
  n: number;
  nNonZero: number;
}

/**
 * Two-sided Wilcoxon signed-rank test using Pratt's method for zero differences (ranks all |d_i| including zeros,
 * then drops zero ranks; variance uses Pratt's null variance with tie correction for non-zero |d_i|).
 */
export function wilcoxonSignedRankPratt(differences: readonly number[]): WilcoxonPrattResult {
  const n = differences.length;
  if (n === 0) throw new Error("wilcoxonSignedRankPratt requires at least one paired difference");

  const items = differences.map((d) => ({ d, abs: Math.abs(d) })).sort((a, b) => a.abs - b.abs);
  let nZero = 0;
  let wPlus = 0;
  let wMinus = 0;
  let tieCorrection = 0;

  let i = 0;
  while (i < n) {
    let j = i + 1;
    while (j < n && items[j].abs === items[i].abs) j++;
    const count = j - i;
    // Average 1-based rank for indices i..j-1 is (i + 1 + j) / 2.
    const avgRank = (i + 1 + j) / 2;
    if (items[i].abs === 0) {
      nZero += count;
    } else {
      if (count > 1) tieCorrection += (count * count * count - count) / 48;
      for (let k = i; k < j; k++) {
        if (items[k].d > 0) wPlus += avgRank;
        else wMinus += avgRank;
      }
    }
    i = j;
  }

  const nNonZero = n - nZero;
  if (nNonZero === 0) return { statistic: 0, wPlus: 0, wMinus: 0, z: 0, pValue: 1, n, nNonZero: 0 };

  const statistic = Math.min(wPlus, wMinus);
  const mean = (n * (n + 1) - nZero * (nZero + 1)) / 4;
  const variance = (n * (n + 1) * (2 * n + 1) - nZero * (nZero + 1) * (2 * nZero + 1)) / 24 - tieCorrection;
  if (variance <= 0) return { statistic, wPlus, wMinus, z: 0, pValue: 1, n, nNonZero };

  const z = (wPlus - mean) / Math.sqrt(variance);
  const pValue = Math.min(1, Math.max(0, erfc(Math.abs(z) / Math.SQRT2)));
  return { statistic, wPlus, wMinus, z, pValue, n, nNonZero };
}

/** Log-gamma via Lanczos approximation (g = 7, 9 coefficients). */
function logGamma(z: number): number {
  const c = [
    0.99999999999980993,
    676.5203681218851,
    -1259.1392167224028,
    771.32342877765313,
    -176.61502916214059,
    12.507343278686905,
    -0.13857109526572012,
    9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  z -= 1;
  let x = c[0];
  for (let i = 1; i < c.length; i++) x += c[i] / (z + i);
  const t = z + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

/** Continued fraction for regularized incomplete beta I_x(a, b) (Numerical Recipes / Lentz). */
function betacf(x: number, a: number, b: number): number {
  const fpMin = 1e-30;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < fpMin) d = fpMin;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= 200; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < fpMin) d = fpMin;
    c = 1 + aa / c;
    if (Math.abs(c) < fpMin) c = fpMin;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < fpMin) d = fpMin;
    c = 1 + aa / c;
    if (Math.abs(c) < fpMin) c = fpMin;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 3e-12) break;
  }
  return h;
}

function regularizedIncompleteBeta(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  if (x < (a + 1) / (a + b + 2)) return (bt * betacf(x, a, b)) / a;
  return 1 - (bt * betacf(1 - x, b, a)) / b;
}

export interface PairedTResult {
  meanDiff: number;
  sd: number;
  se: number;
  t: number;
  df: number;
  pValue: number;
  n: number;
}

/** Two-sided paired t-test on paired differences (control minus treatment). */
export function pairedTTest(differences: readonly number[]): PairedTResult {
  const n = differences.length;
  if (n === 0) throw new Error("pairedTTest requires at least one paired difference");
  const meanDiff = differences.reduce((s, d) => s + d, 0) / n;
  if (n < 2) return { meanDiff, sd: Number.NaN, se: Number.NaN, t: Number.NaN, df: 0, pValue: 1, n };

  const df = n - 1;
  const ss = differences.reduce((s, d) => s + (d - meanDiff) ** 2, 0);
  const sd = Math.sqrt(ss / df);
  const se = sd / Math.sqrt(n);
  if (se === 0) {
    if (meanDiff === 0) return { meanDiff: 0, sd: 0, se: 0, t: 0, df, pValue: 1, n };
    return { meanDiff, sd: 0, se: 0, t: Math.sign(meanDiff) * Number.POSITIVE_INFINITY, df, pValue: 0, n };
  }
  const t = meanDiff / se;
  const x = df / (df + t * t);
  const pValue = Math.min(1, Math.max(0, regularizedIncompleteBeta(x, df / 2, 0.5)));
  return { meanDiff, sd, se, t, df, pValue, n };
}

export interface DefectPair {
  caseId: string;
  control: number;
  treatment: number;
}

export interface DefectBootstrapResult {
  meanDiff: Interval;
  relativeReduction: Interval | null;
  controlMean: number;
  treatmentMean: number;
  draws: number;
  seed: number;
  n: number;
}

/**
 * 95% percentile case bootstrap for paired defect counts (default 50,000 draws, seed 20261227).
 * Resamples cases with replacement and reports intervals for both mean difference (control - treatment)
 * and relative reduction R = 1 - treatmentMean / controlMean.
 */
export function caseDefectBootstrap(
  pairs: readonly DefectPair[],
  options: { draws?: number; seed?: number } = {},
): DefectBootstrapResult {
  const n = pairs.length;
  if (n === 0) throw new Error("caseDefectBootstrap requires at least one case");
  const draws = options.draws ?? DEFAULT_DEFECT_BOOTSTRAP_DRAWS;
  const seed = options.seed ?? DEFAULT_PERMUTATION_SEED;
  if (!Number.isInteger(draws) || draws < 1) throw new Error("draws must be a positive integer");

  // Sort by caseId so results never depend on input order.
  const sorted = [...pairs].sort((a, b) => a.caseId.localeCompare(b.caseId));
  const controls = sorted.map((p) => p.control);
  const treatments = sorted.map((p) => p.treatment);

  const controlMean = controls.reduce((s, v) => s + v, 0) / n;
  const treatmentMean = treatments.reduce((s, v) => s + v, 0) / n;
  const meanDiffEst = controlMean - treatmentMean;
  const relEst = controlMean === 0 ? null : 1 - treatmentMean / controlMean;

  const random = mulberry32(seed);
  const diffs = new Float64Array(draws);
  const rels: number[] = [];

  for (let draw = 0; draw < draws; draw++) {
    let cSum = 0;
    let tSum = 0;
    for (let i = 0; i < n; i++) {
      const idx = Math.floor(random() * n);
      cSum += controls[idx];
      tSum += treatments[idx];
    }
    diffs[draw] = (cSum - tSum) / n;
    if (cSum > 0) rels.push(1 - tSum / cSum);
  }

  diffs.sort();
  const loIdx = Math.floor(0.025 * (draws - 1));
  const hiIdx = Math.ceil(0.975 * (draws - 1));

  let relativeReduction: Interval | null = null;
  if (relEst !== null && rels.length > 0) {
    rels.sort((a, b) => a - b);
    relativeReduction = {
      estimate: relEst,
      low: rels[Math.floor(0.025 * (rels.length - 1))],
      high: rels[Math.ceil(0.975 * (rels.length - 1))],
    };
  }

  return {
    meanDiff: { estimate: meanDiffEst, low: diffs[loIdx], high: diffs[hiIdx] },
    relativeReduction,
    controlMean,
    treatmentMean,
    draws,
    seed,
    n,
  };
}
