import { siteAuxObject } from "@/lib/convex-site";
import type { TrialParticipation } from "@/lib/schema";

/**
 * ClinicalTrials.gov participation metadata per trial, courtesy of the National Library of Medicine.
 * Loaded from the pinned Convex site dataset (`siteContent`, `aux/trial-participation/part-*`).
 */
export const TRIAL_PARTICIPATION: Record<string, TrialParticipation[]> =
  siteAuxObject<Record<string, TrialParticipation[]>>("trial-participation");
