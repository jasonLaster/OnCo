import { siteAuxObject } from "@/lib/convex-site";
import type { TrialStart } from "@/lib/trial-starts";

/**
 * ClinicalTrials.gov start dates keyed by trial id.
 * Loaded from the pinned Convex site dataset (`siteContent`, `aux/trial-start-dates/part-*`).
 */
export const TRIAL_START_DATES: Record<string, TrialStart> =
  siteAuxObject<Record<string, TrialStart>>("trial-start-dates");
