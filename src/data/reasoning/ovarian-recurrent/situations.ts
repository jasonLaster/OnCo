import type { Situation } from "@/lib/reasoning/situation";

// Platinum sensitivity is carried by the child cancer. A platinum-free interval of at least six months is
// platinum-sensitive and a shorter one is platinum-resistant, as every trial in this slice defines it.
export const ovarian: Situation = { cancer: "ovarian" };
export const resistant: Situation = { cancer: "platinum-resistant-ovarian-cancer" };
export const sensitive: Situation = { cancer: "platinum-sensitive-ovarian-cancer" };

// MIRASOL and SORAYA both enrolled high-grade serous disease with high folate receptor alpha staining.
// MIRASOL allowed earlier bevacizumab and SORAYA required it.
export const frHigh: Situation = { ...resistant, ovarianGrade: ["high-grade"], folateReceptorAlpha: ["high"] };
export const frHighAfterBev: Situation = { ...frHigh, priorBevacizumab: ["given"] };
// ROSELLA enrolled platinum-resistant disease after bevacizumab, with no folate receptor requirement.
export const afterBev: Situation = { ...resistant, priorBevacizumab: ["given"] };

// ARIEL3 excluded earlier PARP inhibitor treatment. OReO required it.
export const parpNaive: Situation = { ...sensitive, priorParpInhibitor: ["naive"] };
export const parpNaiveBrca: Situation = { ...parpNaive, tumourBrca: ["mutated"] };
export const parpNaiveHrd: Situation = { ...parpNaive, hrdStatus: ["hrd-positive"] };
export const brcaMutated: Situation = { ...sensitive, tumourBrca: ["mutated"] };
export const germlineBrca: Situation = { ...sensitive, germlineBrca: ["pathogenic-variant"] };
export const noGermlineBrca: Situation = { ...sensitive, germlineBrca: ["no-variant"] };
export const rechallengeBrca: Situation = { ...sensitive, priorParpInhibitor: ["exposed"], tumourBrca: ["mutated"] };
export const rechallengeNonBrca: Situation = { ...sensitive, priorParpInhibitor: ["exposed"], tumourBrca: ["wild-type"] };
export const rechallenge: Situation = { ...sensitive, priorParpInhibitor: ["exposed"] };

// ARIEL4 enrolled BRCA1 or BRCA2-mutated ovarian cancer across platinum-free intervals.
export const brcaRelapse: Situation = { ...ovarian, tumourBrca: ["mutated"] };

// DESTINY-PanTumor02 enrolled pretreated HER2 IHC 3+ or 2+ tumours and reported the two bands separately.
export const her2Expressing: Situation = { ...ovarian, ovarianHer2: ["ihc-3-plus", "ihc-2-plus"] };
export const her2High: Situation = { ...ovarian, ovarianHer2: ["ihc-3-plus"] };
