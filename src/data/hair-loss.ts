import { siteContentData } from "@/lib/convex-site";

/**
 * Hair loss during cancer treatment: which drugs cause it and how much, what prevents or reverses it, how
 * regrowth unfolds, and how wigs and cold caps are paid for. Side data for /live/hair/. Every id named here
 * must exist in the graph (checked by src/lib/complementary.test.ts and at build time by the page).
 *
 * Rates for individual drugs are not written here: the page reads them from each drug record's `toxicity`
 * rows, which carry their own label or trial source. Class-level statements cite NCI, ACS and Macmillan.
 * No invented numbers; where a source gives none, the text says "common", "partial" or "uncommon". UK spelling.
 */
export type Source = { label: string; url: string };

export type AlopeciaDegree = "near-universal" | "common" | "partial" | "uncommon" | "changes";

export type HairLossCause = {
  id: string;
  group: string;
  degree: AlopeciaDegree;
  /** Drug ids in the corpus. */
  drugIds: string[];
  /** Technology ids in the corpus (radiotherapy techniques). */
  technologyIds?: string[];
  /** Plain sentence on pattern and timing. */
  note: string;
  /** Whether loss can be permanent, and with what. */
  persistent?: string;
  /** What helps for this class, in one line. */
  helps: string;
  source: Source;
};

export type HairProblem = {
  id: string;
  title: string;
  /** The problem, one or two plain sentences. */
  problem: string;
  /** Why it happens. */
  mechanism: string;
  /** What works now, one line each. */
  worksNow: string[];
  /** What is being tried, one line each; only things with a registered trial, a published study or a live programme. */
  inProgress: string[];
  /** Entity ids to link (validated). */
  entityIds: string[];
  sources: Source[];
};

export type RegrowthStep = { when: string; what: string; source: Source };

export type WigRow = { label: string; detail: string; url: string };

/** Added 2 October 2026. The part of hair loss a person can act on, and the part that follows them out of hospital. */
export type PracticalRow = { title: string; detail: string; source: Source };

/** Every device ever authorised by the FDA under product code PMC, scalp cooling system, checked 2 October 2026. */
export type CoolingDevice = { device: string; maker: string; authorisation: string; indication: string };

/** How well cooling works, by the regimen the study enrolled. What a reader needs is their own row, not the headline. */
export type CoolingEvidenceRow = {
  regimen: string;
  /** The result, in the words and numbers of the paper. */
  result: string;
  /** What this row does and does not settle. */
  caveat: string;
  source: Source;
};

/** What a reader actually wants to know before agreeing to sit under a cap. */
export type CoolingFact = { question: string; answer: string; source: Source; also?: Source };

const _data = siteContentData<{
  DEGREE_LABEL: Record<AlopeciaDegree, string>;
  DEGREE_ORDER: AlopeciaDegree[];
  HAIR_LOSS_CAUSES: HairLossCause[];
  HAIR_PROBLEMS: HairProblem[];
  REGROWTH_TIMELINE: RegrowthStep[];
  WIG_PROVISION: Array<{ region: "UK" | "US" | "Global"; title: string; rows: WigRow[] }>;
  HAIR_PRACTICAL: PracticalRow[];
  COOLING_DEVICES: CoolingDevice[];
  SCALP_COOLING_EVIDENCE: CoolingEvidenceRow[];
  SCALP_COOLING_PRACTICAL: CoolingFact[];
}>("clinical-guide/hair-loss");

export const DEGREE_LABEL: Record<AlopeciaDegree, string> = _data.DEGREE_LABEL;
export const DEGREE_ORDER: AlopeciaDegree[] = _data.DEGREE_ORDER;
export const HAIR_LOSS_CAUSES: HairLossCause[] = _data.HAIR_LOSS_CAUSES;
export const HAIR_PROBLEMS: HairProblem[] = _data.HAIR_PROBLEMS;
export const REGROWTH_TIMELINE: RegrowthStep[] = _data.REGROWTH_TIMELINE;
export const WIG_PROVISION: Array<{ region: "UK" | "US" | "Global"; title: string; rows: WigRow[] }> = _data.WIG_PROVISION;
export const HAIR_PRACTICAL: PracticalRow[] = _data.HAIR_PRACTICAL;
export const COOLING_DEVICES: CoolingDevice[] = _data.COOLING_DEVICES;
export const SCALP_COOLING_EVIDENCE: CoolingEvidenceRow[] = _data.SCALP_COOLING_EVIDENCE;
export const SCALP_COOLING_PRACTICAL: CoolingFact[] = _data.SCALP_COOLING_PRACTICAL;
