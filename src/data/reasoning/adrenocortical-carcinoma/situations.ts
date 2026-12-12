import type { Situation } from "@/lib/reasoning/situation";

/**
 * Adrenocortical carcinoma. Evidence is held on `adrenocortical` with the phase of care as a dimension, so that a
 * patient recorded on the localised or advanced child page reaches the same options.
 */
export const acc: Situation = { cancer: "adrenocortical" };

/** After the tumour has been removed. */
export const resected: Situation = { ...acc, accSetting: ["resected"] };
/** ADIUVO enrolled complete resection (R0), stage I to III, Ki-67 of 10% or less. */
export const lowRisk: Situation = { ...resected, accResectionMargin: ["r0"], accKi67: ["10-or-less"] };
// An explicitly indeterminate margin (Rx) does not establish complete removal or microscopic involvement.
export const uncertainMargin: Situation = { ...resected, accResectionMargin: ["rx"] };
export const highKi67: Situation = { ...resected, accKi67: ["over-10"] };
/** The ESE-ENSAT guideline's three markers of high risk: any one of them is enough. */
export const highRisk: Situation[] = [highKi67, { ...resected, accResectionMargin: ["r1"] }, { ...resected, accStage: ["iii"] }];
/** The retrospective series counted people after radical or complete resection. */
export const completelyResected: Situation = { ...resected, accResectionMargin: ["r0"] };

export const advanced: Situation = { ...acc, accSetting: ["advanced-first-line"] };
export const treated: Situation = { ...acc, accSetting: ["previously-treated"] };
/** The cabozantinib and nivolumab trials did not require earlier treatment of everyone. */
export const advancedAny: Situation = { ...acc, accSetting: ["advanced-first-line", "previously-treated"] };
export const treatedPlatinum: Situation = { ...treated, accPriorPlatinum: ["given"] };
