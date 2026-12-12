import type { Situation } from "@/lib/reasoning/situation";

export const biliary: Situation = { cancer: "biliary-tract-cancer" };
const advanced: Situation = { ...biliary, resectability: ["locally-advanced", "metastatic"] };
export const gemcis: Situation = {
  ...advanced, phase: ["metastatic-first-line"], platinumFitness: ["cisplatin"], performanceStatus: ["0-1", "2"],
};
export const first: Situation = { ...gemcis, performanceStatus: ["0-1"], checkpointEligibility: ["eligible"] };

// ABC-02 and ABC-06 included ampullary cancers. The immunotherapy trials and
// HERIZON enrolled cholangiocarcinoma and gallbladder primaries only.
export const ductOrGallbladder = (s: Situation): Situation[] =>
  ["cholangiocarcinoma", "gallbladder"].map(cancer => ({ ...s, cancer }));

const later: Situation = { ...advanced, phase: ["metastatic-later-line"], performanceStatus: ["0-1"] };
const afterGem: Situation = { ...later, biliaryProgression: ["gemcis-alone", "other-gemcitabine"] };
export const second: Situation = { ...later, priorBiliaryLines: ["one"], biliaryProgression: ["gemcis-alone"] };
export const idh: Situation = {
  ...later, cancer: "cholangiocarcinoma", idh1Mutation: ["mutant"], priorIdhInhibitor: ["none"],
  priorBiliaryLines: ["one", "two"], biliaryProgression: ["gemcis-alone", "other-gemcitabine", "fluorouracil-without-gemcitabine"],
};
export const fightAll: Situation = {
  ...later, cancer: "cholangiocarcinoma", priorSelectiveFgfrInhibitor: ["none"],
  performanceStatus: ["0-1", "2"], biliaryProgression: ["gemcis-alone", "other-gemcitabine", "fluorouracil-without-gemcitabine", "other"],
};
export const fgfr: Situation = { ...fightAll, fgfr2Alteration: ["fusion-or-rearrangement"] };
export const amplified: Situation = {
  ...afterGem, biliaryHer2: ["amplified-ihc-2-plus", "amplified-ihc-3-plus"], priorHer2Targeted: ["none"],
};
export const high: Situation = { ...amplified, biliaryHer2: ["amplified-ihc-3-plus"] };
