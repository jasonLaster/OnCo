import type { Situation } from "@/lib/reasoning/situation";

export const pleural: Situation = { cancer: "pleural-mesothelioma" };
// JMCH required Karnofsky ≥70. ECOG 2 overlaps that boundary, so check fitness individually (meso-vog-fitness).
export const untreated: Situation = { ...pleural, mesoSetting: ["unresectable-first-line"], performanceStatus: ["0-1", "2"] };
export const first: Situation = { ...untreated, performanceStatus: ["0-1"] };
export const epi: Situation = { ...first, mesoHistology: ["epithelioid"] };
export const non: Situation = { ...first, mesoHistology: ["non-epithelioid"] };
export const maps: Situation = { ...untreated, mesoBevacizumab: ["eligible"] };
export const beat: Situation = { ...first, mesoBevacizumab: ["eligible"] };
export const beatEpi: Situation = { ...beat, mesoHistology: ["epithelioid"] };
export const beatNon: Situation = { ...beat, mesoHistology: ["non-epithelioid"] };
export const afterInduction: Situation = { ...pleural, mesoSetting: ["resectable-after-induction"] };
export const mars: Situation = { ...afterInduction, mesoSurgicalFitness: ["fit"] };
export const relapse: Situation = {
  ...pleural, mesoSetting: ["progressing-after-platinum"], mesoCheckpointHistory: ["naive"], performanceStatus: ["0-1"],
};
// CONFIRM included both pleural and peritoneal disease. Keep the trial population broader than the decision.
export const confirm: Situation = { ...relapse, cancer: "mesothelioma" };
