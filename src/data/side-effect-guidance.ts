import { siteContentData } from "@/lib/convex-site";

/**
 * Plain-language guidance for each symptom group produced by `symptomGroup()` in src/lib/side-effects.ts.
 *
 * Thresholds are taken from the sources named on each row and phrased as the source phrases them:
 * grade definitions from NCI CTCAE v5.0, the fever rule from NICE CG151 and the UKONS 24-hour triage toolkit,
 * immune-related thresholds from the ASCO guideline, and CRS/ICANS from the ASTCT consensus grading.
 * Where a source gives no number, none is given here. Every row is orientation, not medical advice: the
 * treating team will have given specific instructions and a 24-hour number, and those take precedence.
 */
export type SourceRef = { label: string; url: string };

export type SideEffectGuidance = {
  group: string;
  /** What it is, in one or two plain sentences. */
  plain: string;
  /** What a person can reasonably do at home while waiting to speak to the team. */
  selfCare: string;
  /** Threshold for contacting the oncology team the same day (broadly CTCAE grade 2). */
  callToday: string;
  /** Threshold for the 24-hour line or emergency services now (broadly CTCAE grade 3 or higher). */
  emergency: string;
  source: SourceRef;
  also?: SourceRef;
};

const _data = siteContentData<{
  CTCAE: SourceRef;
  CTCAE_V6: SourceRef;
  UKONS: SourceRef;
  NICE_CG151: SourceRef;
  ASCO_IRAE: SourceRef;
  ASTCT: SourceRef;
  ASCO_ANTIEMETIC: SourceRef;
  sideEffectGuidance: SideEffectGuidance[];
}>("clinical-guide/side-effect-guidance");

export const CTCAE: SourceRef = _data.CTCAE;
export const CTCAE_V6: SourceRef = _data.CTCAE_V6;
export const UKONS: SourceRef = _data.UKONS;
export const NICE_CG151: SourceRef = _data.NICE_CG151;
export const ASCO_IRAE: SourceRef = _data.ASCO_IRAE;
export const ASTCT: SourceRef = _data.ASTCT;
export const ASCO_ANTIEMETIC: SourceRef = _data.ASCO_ANTIEMETIC;
export const sideEffectGuidance: SideEffectGuidance[] = _data.sideEffectGuidance;

/** Guidance for a symptom group, if any. */
export function guidanceFor(group: string): SideEffectGuidance | undefined {
  return sideEffectGuidance.find((g) => g.group === group);
}
