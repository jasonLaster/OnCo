import type { Situation } from "@/lib/reasoning/situation";

export const FIRST: Situation = { cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-first-line"] };
// EGFR here means exon 19 deletion or L858R. The no-egfr-alk category leaves other drivers open.
export const EGFR: Situation = { ...FIRST, driverAlteration: ["egfr-sensitizing"] };
export const EGFR_NON_SQUAMOUS: Situation = { ...EGFR, nsclcHistology: ["non-squamous"] };
export const ALK: Situation = { ...FIRST, driverAlteration: ["alk-rearranged"] };
// The ALIMTA label excludes squamous NSCLC (section 1.1, checked 2026-12-12).
// https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f5a860f3-37ec-429c-ae04-9c88d7c55c08
export const AFTER_LORLATINIB: Situation = {
  ...ALK, phase: ["metastatic-later-line"], lorlatinibProgression: ["progressed"], nsclcHistology: ["non-squamous"],
};
export const NEITHER: Situation = { ...FIRST, driverAlteration: ["no-egfr-alk"] };
export const HIGH: Situation = { ...NEITHER, pdl1TumourCells: ["50-or-more"] };
export const POSITIVE: Situation = { ...NEITHER, pdl1TumourCells: ["1-to-49", "50-or-more"] };
export const NEGATIVE: Situation = { ...NEITHER, pdl1TumourCells: ["below-1"] };
export const NON_SQUAMOUS: Situation = { ...NEITHER, nsclcHistology: ["non-squamous"] };
export const SQUAMOUS: Situation = { ...NEITHER, nsclcHistology: ["squamous"] };
