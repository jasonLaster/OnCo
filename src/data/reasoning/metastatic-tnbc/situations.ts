import type { Situation } from "@/lib/reasoning/situation";

export const metastatic: Situation = {
  cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["IV"],
  phase: ["metastatic-first-line", "metastatic-later-line"],
};
export const first: Situation = { ...metastatic, phase: ["metastatic-first-line"] };
export const highCps: Situation = { ...first, pdl1Cps: ["10-or-more"], checkpointEligibility: ["eligible"] };
export const noIo: Situation = { ...first, checkpointEligibility: ["ineligible"] };
export const brca: Situation = { ...metastatic, germlineBrca: ["pathogenic-variant"] };
export const later: Situation = { ...metastatic, phase: ["metastatic-later-line"] };
export const low: Situation = { ...later, her2Expression: ["low"] };
