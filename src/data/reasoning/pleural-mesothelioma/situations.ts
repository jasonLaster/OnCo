import type { Situation } from "@/lib/reasoning/situation";

export const pleural: Situation = { cancer: "pleural-mesothelioma" };
export const untreated: Situation = { ...pleural, mesoSetting: ["unresectable-first-line"] };
export const first: Situation = { ...untreated, performanceStatus: ["0-1"] };
export const epi: Situation = { ...first, mesoHistology: ["epithelioid"] };
export const non: Situation = { ...first, mesoHistology: ["non-epithelioid"] };
export const maps: Situation = { ...untreated, performanceStatus: ["0-1", "2"], mesoBevacizumab: ["eligible"] };
export const beat: Situation = { ...first, mesoBevacizumab: ["eligible"] };
export const beatEpi: Situation = { ...beat, mesoHistology: ["epithelioid"] };
export const beatNon: Situation = { ...beat, mesoHistology: ["non-epithelioid"] };
export const mars: Situation = { ...pleural, mesoSetting: ["resectable-after-induction"], mesoSurgicalFitness: ["fit"] };
export const relapse: Situation = {
  ...pleural, mesoSetting: ["progressing-after-platinum"], mesoCheckpointHistory: ["naive"], performanceStatus: ["0-1"],
};
// CONFIRM included both pleural and peritoneal disease. Keep the trial population broader than the decision.
export const confirm: Situation = { ...relapse, cancer: "mesothelioma" };
