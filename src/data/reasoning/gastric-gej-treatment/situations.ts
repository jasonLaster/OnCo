import type { Situation } from "@/lib/reasoning/situation";

export const gastric: Situation = { cancer: "gastric" };
export const peri: Situation = { ...gastric, phase: ["neoadjuvant"], resectability: ["resectable"] };
// Among operable tumours MATTERHORN enrolled stage II to IVA. Stage IV here
// requires resectability and does not include metastatic disease.
export const matterhorn: Situation = { ...peri, clinicalStage: ["II", "III", "IV"] };
export const deficient: Situation = { ...peri, mismatchRepair: ["deficient"] };
// This phase includes the first systemic line for locally advanced unresectable disease.
export const first: Situation = {
  ...gastric, phase: ["metastatic-first-line"], resectability: ["locally-advanced", "metastatic"],
};
export const negative: Situation = { ...first, gastricHer2: ["negative"] };
export const cpsOne: Situation = { ...negative, gastricCps: ["1-to-4", "5-to-9", "10-or-more"] };
export const cpsFive: Situation = { ...negative, gastricCps: ["5-to-9", "10-or-more"] };
export const cpsTen: Situation = { ...negative, gastricCps: ["10-or-more"] };
export const claudin: Situation = { ...negative, cldn182: ["positive"] };
export const overlap: Situation = { ...cpsOne, cldn182: ["positive"] };

// ToGA accepted amplification alone. Its higher-expression analysis and the
// subsequent KEYNOTE-811 eligibility rule are narrower than that population.
export const toga: Situation = { ...first, gastricHer2: ["ihc-3", "ihc-2-ish-positive", "ihc-0-1-fish-positive"] };
export const positive: Situation = { ...first, gastricHer2: ["ihc-3", "ihc-2-ish-positive"] };
export const doublePositive: Situation = { ...positive, gastricCps: cpsOne.gastricCps };
export const belowOne: Situation = { ...positive, gastricCps: ["below-1"] };
export const cpsZero: Situation = { ...negative, gastricCps: ["below-1"] };
