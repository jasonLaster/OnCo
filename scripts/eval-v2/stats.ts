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
