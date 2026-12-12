import type { Situation } from "@/lib/reasoning/situation";

/**
 * Kaposi sarcoma. The type of disease comes first: AIDS-related, after a transplant, classic and endemic disease have
 * separate evidence, so no population here crosses from one to another except where a trial enrolled both.
 */
export const ks: Situation = { cancer: "kaposi-sarcoma" };

export const hiv: Situation = { ...ks, ksType: ["hiv-associated"] };
export const hivStarting: Situation = { ...hiv, ksArt: ["starting"] };
export const hivRefractory: Situation = { ...hiv, ksArt: ["persisting-or-progressing"] };
/** Advanced (T1) disease, the population of most chemotherapy trials. */
export const hivT1: Situation = { ...hiv, ksStage: ["t1"] };
export const hivT0Starting: Situation = { ...hiv, ksStage: ["t0"], ksArt: ["starting"] };
/** Chemotherapy is for advanced disease, or limited disease that antiretroviral therapy has not controlled. */
export const hivChemo: Situation[] = [hivT1, { ...hiv, ksStage: ["t0"], ksArt: ["persisting-or-progressing"] }];

export const transplant: Situation = { ...ks, ksType: ["transplant-related"] };
export const kidneyGraft: Situation = { ...transplant, ksGraft: ["kidney"] };

export const classic: Situation = { ...ks, ksType: ["classic"] };
export const classicOrEndemic: Situation = { ...ks, ksType: ["classic", "endemic"] };
export const localised: Situation = { ...classicOrEndemic, ksExtent: ["localised"] };
export const extensive: Situation = { ...classicOrEndemic, ksExtent: ["extensive"] };
export const classicTreated: Situation = { ...classic, ksPriorSystemic: ["given"] };
/** Pomalidomide was studied with and without HIV; transplant recipients are left to the immunosuppression options. */
export const pomalidomideFor: Situation[] = [hivRefractory, extensive, { ...ks, ksType: ["other-iatrogenic"] }];
