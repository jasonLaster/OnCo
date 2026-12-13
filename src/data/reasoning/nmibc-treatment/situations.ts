import type { Situation } from "@/lib/reasoning/situation";

export const cancer = "non-muscle-invasive-bladder-cancer";
export const all: Situation = { cancer };
export const low: Situation = { cancer, nmibcRisk: ["low"], nmibcBcgStatus: ["naive"] };
export const immediate: Situation = { ...low, nmibcInstillation: ["safe"] };
export const intermediate: Situation = { cancer, nmibcRisk: ["intermediate"], nmibcBcgStatus: ["naive"] };
export const high: Situation = { cancer, nmibcRisk: ["high"], nmibcBcgStatus: ["naive"] };
export const adverse: Situation = { cancer, nmibcRisk: ["very-high"] };
export const unresponsive: Situation = {
  cancer, nmibcRisk: ["high"], nmibcBcgStatus: ["unresponsive-cis", "unresponsive-papillary"],
};
export const cis: Situation = { ...unresponsive, nmibcBcgStatus: ["unresponsive-cis"] };
export const preserve: Situation = { ...unresponsive, nmibcSurgery: ["declined", "unfit"] };
export const preserveCis: Situation = { ...cis, nmibcSurgery: ["declined", "unfit"] };
