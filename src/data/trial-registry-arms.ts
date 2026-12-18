import type { TrialInput } from "@/lib/schema";
import raw from "./trial-registry-arms.json";

/**
 * Arms read from the ClinicalTrials.gov record of a trial whose corpus record held none, or held only the dose
 * cohorts a paper printed. Each entry names the registration, the registry page, the date the registry last updated
 * the record and the day it was read. An arm's `name` is the registry's arm label, word for word, and each `agent`
 * is a registry intervention name with its type prefix ("Drug: ") removed. `drugId` is the corpus drug that agent is.
 *
 * `role` follows the registry's arm type: EXPERIMENTAL is experimental, ACTIVE_COMPARATOR is active-comparator and
 * PLACEBO_COMPARATOR is placebo-comparator. A study with one arm is single-arm. The registry types VISION's control
 * arm OTHER; it is held as active-comparator because the trial randomised patients to it. `registryType` keeps the
 * registry's own word.
 *
 * src/data/index.ts adds these arms after any the record already holds, and skips a name the record already uses.
 * Paper result reviews (src/data/paper-result-reviews) link a paper's groups to them.
 */
type Arm = NonNullable<TrialInput["arms"]>[number];
export type RegistryArms = { nct: string; source: string; registryUpdated: string; checked: string; arms: Array<Arm & { registryType: string }> };
export const TRIAL_REGISTRY_ARMS = raw as unknown as Record<string, RegistryArms>;

/** A trial's arms with the registry's added. */
export function withRegistryArms(id: string, arms: Arm[] | undefined): Arm[] | undefined {
  const entry = TRIAL_REGISTRY_ARMS[id];
  if (!entry) return arms;
  const held = new Set((arms ?? []).map(a => a.name));
  const added = entry.arms.filter(a => !held.has(a.name)).map(({ registryType: _, ...arm }) => arm as Arm);
  return [...(arms ?? []), ...added];
}
