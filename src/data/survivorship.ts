import { siteContentData } from "@/lib/convex-site";

/**
 * Survivorship and late-effects registry: for each treatment class, the late effects worth watching for,
 * the screening test, how often, and the guideline that says so. Side data keyed by treatment class;
 * `matchDrugIds` and `matchTechnologyIds` are entity ids in this corpus (validated at build by /survivorship/),
 * `matchModalityRe` is a regex source tested against `drug.modality` so new products match by class.
 *
 * Intervals are stated only where the cited guideline gives one; otherwise "per guideline". No invented numbers.
 * Sources: Children's Oncology Group Long-Term Follow-Up Guidelines v6 (2023), ASCO survivorship and
 * cardio-oncology guidelines, ESC 2022 cardio-oncology guideline, ESMO immunotherapy toxicity guideline,
 * ASTCT/EBMT post-transplant screening recommendations, NCI PDQ, NCCN Survivorship, FDA class labelling.
 */
export type OrganSystem =
  | "Heart and blood vessels" | "Lungs" | "Hormones and metabolism" | "Bones" | "Fertility and sexual health"
  | "Kidneys and bladder" | "Hearing, eyes and nerves" | "Blood and immune system" | "Second cancers"
  | "Brain and thinking" | "Mouth, teeth and gut" | "Wellbeing";

export type Source = { label: string; url: string };

export type LateEffect = {
  effect: string;
  system: OrganSystem;
  /** What test or check. */
  screening: string;
  /** How often, as the guideline states it, or "per guideline". */
  interval: string;
  source: Source;
  note?: string;
};

export type SurvivorshipEntry = {
  id: string;
  label: string;
  /** One plain sentence on why this class has late effects. */
  plain: string;
  matchDrugIds: string[];
  /** Regex source (case-insensitive) against drug.modality. */
  matchModalityRe?: string;
  matchTechnologyIds: string[];
  /** Radiotherapy fields cannot be inferred from a technology id; the reader picks the area treated. */
  manualPick?: boolean;
  lateEffects: LateEffect[];
};

const _data = siteContentData<{
  SURVIVORSHIP: SurvivorshipEntry[];
  SYSTEM_ORDER: OrganSystem[];
}>("clinical-guide/survivorship");

export const SURVIVORSHIP: SurvivorshipEntry[] = _data.SURVIVORSHIP;
export const SYSTEM_ORDER: OrganSystem[] = _data.SYSTEM_ORDER;

/** Which entries a treatment (by id and, for drugs, modality) falls under. Pure; safe in the browser. */
export function entriesForTreatment(id: string, modality: string | undefined, entries: SurvivorshipEntry[] = SURVIVORSHIP): SurvivorshipEntry[] {
  return entries.filter((e) => e.matchDrugIds.includes(id) || e.matchTechnologyIds.includes(id) || (!!modality && !!e.matchModalityRe && new RegExp(e.matchModalityRe, "i").test(modality)));
}
