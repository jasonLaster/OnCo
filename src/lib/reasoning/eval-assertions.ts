import type { ArgumentGraph } from "./argument";
import type { evaluateDecision } from "./decision";

/**
 * Assertions the evaluation shares between probe files. Each returns the problems it found (none means it holds), so a
 * unit test can show that it fails on a wrong input (eval-assertions.test.ts).
 */

/**
 * Slices that hold only cohorts: ingestion pools stored so that other slices can name their trials (Edition 47). They
 * state no claim and need no decision model. Name a slice here only after reading it: any other slice without claims or
 * a decision model fails `dec-<slice>` and `calibration-and-scale`, and so does a listed slice that gains other content.
 */
export const COHORT_ONLY_SLICES: ReadonlySet<string> = new Set(["pool-795", "pool-803"]);

/** Every field the slice states is held, with the same value, by the graph's record (which may add schema defaults). */
function holds(actual: unknown, stated: unknown): boolean {
  if (stated === null || typeof stated !== "object") return Object.is(actual, stated);
  if (actual === null || typeof actual !== "object" || Array.isArray(actual) !== Array.isArray(stated)) return false;
  if (Array.isArray(stated) && (actual as unknown[]).length !== stated.length) return false;
  return Object.entries(stated).every(([k, v]) => holds((actual as Record<string, unknown>)[k], v));
}

/** What stops a slice from being a cohort-only inventory: no cohorts, one the graph lacks or holds differently, or any other content. */
export function cohortOnlyProblems(slice: object | undefined, graphCohorts: ArgumentGraph["cohorts"]): string[] {
  if (!slice) return ["is not registered in namedSlices"];
  const { cohorts = [], ...rest } = slice as { cohorts?: readonly { id: string }[] };
  const problems = cohorts.length ? [] : ["registers no cohorts"];
  for (const c of cohorts) if (!holds(graphCohorts.get(c.id), c)) problems.push(`cohort ${c.id} does not match the graph`);
  for (const [key, rows] of Object.entries(rest)) if (!Array.isArray(rows) || rows.length) problems.push(`${key} is not empty`);
  return problems;
}

type EvaluatedOption = ReturnType<typeof evaluateDecision>[number];

/**
 * Compares one model's options without and with a prior treatment history, when no option states a history rule.
 * The history may add a caveat about a trial that restricted prior treatment (since 939b8b681f), and nothing else.
 */
export function priorHistoryProblems(before: readonly EvaluatedOption[], after: readonly EvaluatedOption[]): { changedFields: string[]; lostCaveats: string[]; unexplainedCaveats: string[]; addedCaveats: string[] } {
  const out = { changedFields: [] as string[], lostCaveats: [] as string[], unexplainedCaveats: [] as string[], addedCaveats: [] as string[] };
  if (before.length !== after.length) out.changedFields.push(`${before.length} options became ${after.length}`);
  before.forEach((a, i) => {
    const b = after[i];
    if (!b) return;
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof EvaluatedOption>) {
      if (key !== "trialCaveats" && JSON.stringify(a[key]) !== JSON.stringify(b[key])) out.changedFields.push(`${a.id}.${key}`);
    }
    // A reworded or otherwise altered caveat counts as one lost and one added.
    const was = new Set(a.trialCaveats.map(c => JSON.stringify(c))), is = new Set(b.trialCaveats.map(c => JSON.stringify(c)));
    for (const c of a.trialCaveats) if (!is.has(JSON.stringify(c))) out.lostCaveats.push(`${a.id}/${c.ruleId}`);
    for (const c of b.trialCaveats) {
      if (was.has(JSON.stringify(c))) continue;
      out.addedCaveats.push(`${a.id}/${c.ruleId}`);
      if (!c.atoms.some(x => x.atom === "treatment" && x.settings?.includes("prior"))) out.unexplainedCaveats.push(`${a.id}/${c.ruleId}`);
    }
  });
  return out;
}
