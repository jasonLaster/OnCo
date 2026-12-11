import type { Situation } from "@/lib/reasoning/situation";

/**
 * Every situation is colorectal cancer narrowed to the colon, after the operation. The corpus has a colon-cancer id,
 * but `cancer` is compared as a flat id with no "contains" relation, so a trial of colon and rectal cancer would read
 * as a different cancer from colon cancer rather than a broader one. The slice keeps `cancer: "colorectal"` and
 * narrows by `primarySite`. Stage is the pathologic stage after surgery.
 */
const COLON_AFTER_SURGERY: Situation = { cancer: "colorectal", primarySite: ["colon"], phase: ["adjuvant-after-primary-surgery"] };

export const STAGE_III: Situation = { ...COLON_AFTER_SURGERY, clinicalStage: ["III"] };
export const STAGE_III_LOW_RISK: Situation = { ...STAGE_III, stageIIIRiskGroup: ["t1-3-n1"] };
export const STAGE_III_HIGH_RISK: Situation = { ...STAGE_III, stageIIIRiskGroup: ["t4-or-n2"] };
export const STAGE_III_OLDER: Situation = { ...STAGE_III, ageBand: ["70-or-older"] };
export const STAGE_III_DMMR: Situation = { ...STAGE_III, mismatchRepair: ["deficient"] };
export const STAGE_III_PMMR: Situation = { ...STAGE_III, mismatchRepair: ["proficient"] };
export const STAGE_III_CTDNA_NEGATIVE: Situation = { ...STAGE_III, ctdna: ["not-detected"] };
export const STAGE_III_CTDNA_POSITIVE: Situation = { ...STAGE_III, ctdna: ["detected"] };

export const STAGE_II: Situation = { ...COLON_AFTER_SURGERY, clinicalStage: ["II"] };
export const STAGE_II_HIGH_RISK: Situation = { ...STAGE_II, stageIIRisk: ["high-risk"] };
export const STAGE_II_LOW_RISK: Situation = { ...STAGE_II, stageIIRisk: ["low-risk"] };
export const STAGE_II_DMMR: Situation = { ...STAGE_II, mismatchRepair: ["deficient"] };
export const STAGE_II_III: Situation = { ...COLON_AFTER_SURGERY, clinicalStage: ["II", "III"] };
export const STAGE_II_III_DMMR: Situation = { ...STAGE_II_III, mismatchRepair: ["deficient"] };
export const STAGE_II_III_OLDER: Situation = { ...STAGE_II_III, ageBand: ["70-or-older"] };
