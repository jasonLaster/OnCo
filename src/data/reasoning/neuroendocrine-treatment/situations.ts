import type { Situation } from "@/lib/reasoning/situation";

export const neuroendocrine: Situation = { cancer: "neuroendocrine" };

const first: Situation = { ...neuroendocrine, netSetting: ["unresectable-first-line", "metastatic-first-line"] };
const progressing: Situation = { ...neuroendocrine, netSetting: ["unresectable-progressive", "metastatic-progressive"] };
const gradeOneOrTwo = ["grade-1", "grade-2"] satisfies NonNullable<Situation["netGrade"]>;
const gep = ["pancreas", "midgut", "hindgut", "other-gastrointestinal"] satisfies NonNullable<Situation["netPrimary"]>;

export const clarinet: Situation = {
  ...first, netPrimary: ["pancreas", "midgut", "hindgut", "unknown-primary"],
  netGrade: gradeOneOrTwo, netKi67: ["below-10"], netSstr: ["positive"], netFunctional: ["nonfunctioning"],
};
export const promid: Situation = {
  ...first, netSetting: ["metastatic-first-line"], netPrimary: ["midgut"], netGrade: gradeOneOrTwo,
};

export const lowerProliferationPromid: Situation = { ...promid, netKi67: ["below-10"] };

export const netter2: Situation = {
  ...first, netPrimary: gep, netGrade: ["grade-2", "grade-3"], netKi67: ["10-through-20", "above-20-through-55"],
  netSstr: ["positive"],
};
export const netter2Eligibility: Situation[] = [
  { ...netter2, netGrade: ["grade-2"], netKi67: ["10-through-20"] },
  { ...netter2, netGrade: ["grade-3"], netKi67: ["above-20-through-55"] },
];

export const netter1: Situation = {
  ...progressing, netPrimary: ["midgut"], netGrade: gradeOneOrTwo,
  netSstr: ["positive"], netPriorOctreotide: ["progressed-on-fixed-dose-octreotide"],
  netPriorPrrt: ["no-prrt-after-systemic-treatment"],
};
export const radiant3: Situation = { ...progressing, netPrimary: ["pancreas"], netGrade: gradeOneOrTwo };
export const radiant4: Situation = {
  ...progressing, netPrimary: ["midgut", "hindgut", "other-gastrointestinal", "lung", "unknown-primary"],
  netGrade: [...gradeOneOrTwo, "lung-carcinoid"], netFunctional: ["nonfunctioning"],
};
export const cabinetPancreatic: Situation = {
  ...progressing, netPrimary: ["pancreas"], netGrade: [...gradeOneOrTwo, "grade-3"],
  netCabinetPrior: ["qualifying-prior-therapy"],
};
export const cabinetExtrapancreatic: Situation = {
  ...cabinetPancreatic, netPrimary: ["midgut", "hindgut", "other-gastrointestinal", "lung", "other-extrapancreatic", "unknown-primary"],
  netGrade: [...gradeOneOrTwo, "grade-3", "lung-carcinoid"],
};
export const compete: Situation = { ...progressing, netPrimary: gep, netGrade: gradeOneOrTwo, netSstr: ["positive"] };
export const oclurandom: Situation = {
  ...progressing, netSetting: ["metastatic-progressive"], netPrimary: ["pancreas"], netGrade: [...gradeOneOrTwo, "grade-3"],
  netSstr: ["positive"], netPriorPrrt: ["no-prrt-after-systemic-treatment"], performanceStatus: ["0-1", "2"],
};
export const initialPancreaticPrrt: Situation = {
  ...progressing, netPrimary: ["pancreas"], netSstr: ["positive"], netGrade: [...gradeOneOrTwo, "grade-3"],
  netPriorPrrt: ["no-prrt-after-systemic-treatment", "no-prrt-no-systemic-treatment"],
};
