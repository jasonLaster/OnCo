import type { Situation } from "@/lib/reasoning/situation";

// Initial management of disease without known nodal or distant spread. Only the team assigns CPG.
// Leave CPG open for whole-trial results, even when another risk classification is available.
export const PROSTATE: Situation = { cancer: "prostate" };
export const cpg = (...prostateCpg: NonNullable<Situation["prostateCpg"]>): Situation => ({ ...PROSTATE, prostateCpg });
export const BOX_TWO = cpg("1", "2", "3");
export const INTERMEDIATE = cpg("2", "3");
export const HIGH = cpg("4", "5");
export const WITH_ADT = cpg("2", "3", "4", "5");
export const WATCHFUL_WAITING: Situation = { ...PROSTATE, radicalTreatment: ["not-suitable"] };
