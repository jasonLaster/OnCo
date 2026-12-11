import type { Situation } from "@/lib/reasoning/situation";

export const metastatic: Situation = {
  cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["IV"],
  phase: ["metastatic-first-line", "metastatic-later-line"],
};
export const first: Situation = { ...metastatic, phase: ["metastatic-first-line"] };
export const later: Situation = { ...metastatic, phase: ["metastatic-later-line"] };
export const firstClear: Situation = { ...first, cnsMetastasisStatus: ["none"] };
export const firstInactive: Situation = { ...first, cnsMetastasisStatus: ["none", "stable-treated"] };
export const laterInactive: Situation = { ...later, cnsMetastasisStatus: ["none", "stable-treated"] };
export const stable: Situation = { ...later, cnsMetastasisStatus: ["stable-treated"] };
export const active: Situation = { ...later, cnsMetastasisStatus: ["active-untreated", "active-progressing"] };
export const untreated: Situation = { ...later, cnsMetastasisStatus: ["active-untreated"] };
export const brain: Situation = { ...later, cnsMetastasisStatus: ["stable-treated", "active-untreated", "active-progressing"] };
