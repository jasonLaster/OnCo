import type { TrialInput } from "@/lib/schema";
import records from "./fulltext-parent-trials.json";
import facts from "./fulltext-trial-facts.json";

/**
 * Registry-only records for the trials that the hundred papers read in full (./papers-fulltext-2026-12.ts) report or
 * analyse and that the corpus did not hold. Generated from the ClinicalTrials.gov API v2 on 2026-12-11: title,
 * phase, status, sponsor, enrolment, start date, interventions and conditions as the registry states them; no
 * outcomes, which live on the papers. Each is linked from the papers that report it, so none is an orphan.
 *
 * `trialFacts` are the allocation, arms and planned sample size as the papers state them, each read from a verbatim
 * span of the article. They are merged onto these records and, for trials the corpus already held, applied as
 * supplements (./spikes/tnbc-fulltext-papers.ts).
 */
type Facts = Record<string, { allocation?: unknown; arms?: unknown; sampleSize?: unknown; sourcePmids: string[] }>;
export const trialFacts = facts as unknown as Facts;
const strip = ({ sourcePmids: _, ...f }: Facts[string]) => f;

export const fulltextParentTrials = (records as unknown as TrialInput[]).map(t =>
  trialFacts[t.id] ? ({ ...t, ...strip(trialFacts[t.id]) } as TrialInput) : t);
