import { siteTrialSites } from "@/lib/convex-site";

/**
 * Recruiting sites per trial registry id, from the ClinicalTrials.gov capture behind src/data/trial-participation.ts,
 * courtesy of the National Library of Medicine. Loaded from the pinned Convex site dataset (`trialSites`).
 *
 * For each registry id, the sites whose own status is RECRUITING, by country (alpha-2) and city as the registry
 * writes it, and the sites that are an institution OnCo holds, with the names the registry gives them. `sha` is
 * the first 16 hex digits of the SHA-256 the trial record carries for the same capture.
 */
export type TrialSites = { sha: string; countries: Record<string, Array<[string, number]>>; institutions?: Record<string, string[]> };

export const TRIAL_SITES: Record<string, TrialSites> = siteTrialSites() as Record<string, TrialSites>;
