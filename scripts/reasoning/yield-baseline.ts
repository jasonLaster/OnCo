import { z } from "zod";

const score = z.number().min(0).max(100);
export const scoreMap = z.record(z.string().regex(/^\d+$/), score);
const baseline = z.union([
  z.object({ pmid: z.string(), score }),
  z.object({ pmid: z.string(), extracted: z.literal(false) }),
  z.object({ scores: scoreMap }),
]);

/** An unextracted paper has no yield score. A missing measurement is never a measured zero. */
export function compareYield(pmid: string, current: number | undefined, data: unknown) {
  const base = baseline.parse(data);
  if ("pmid" in base && base.pmid !== pmid) throw Error(`Baseline is for PMID ${base.pmid}, expected ${pmid}`);
  const baseScore = "scores" in base ? base.scores[pmid] ?? null : "score" in base ? base.score : null;
  const delta = baseScore === null || current === undefined ? null : Number((current - baseScore).toFixed(1));
  return { baseScore, delta };
}

export function yieldChange({ baseScore, delta }: ReturnType<typeof compareYield>) {
  const change = delta === null ? "n/a" : (delta > 0 ? "+" : "") + delta.toFixed(1);
  return `  base ${baseScore ?? "unscored"}  delta ${change}`;
}
