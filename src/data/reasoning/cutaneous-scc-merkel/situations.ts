import type { Situation } from "@/lib/reasoning/situation";

export const cscc: Situation = { cancer: "cutaneous-scc" };
export const adjuvant: Situation = { ...cscc, csccSetting: ["high-risk-resected-irradiated"] };
export const neoadjuvant: Situation = { ...cscc, csccSetting: ["resectable-before-surgery"] };
export const locallyAdvanced: Situation = { ...cscc, csccSetting: ["locally-advanced-not-curable"] };
export const spread: Situation = { ...cscc, csccSetting: ["recurrent-or-metastatic"] };
export const advanced: Situation = { ...cscc, csccSetting: ["locally-advanced-not-curable", "recurrent-or-metastatic"] };
export const transplant: Situation = { ...cscc, immuneHistory: ["solid-organ-transplant"] };

export const mcc: Situation = { cancer: "merkel-cell-carcinoma" };
export const resectedMcc: Situation = { ...mcc, mccSetting: ["completely-resected"] };
const advancedMcc: Situation = { ...mcc, mccSetting: ["recurrent-locally-advanced", "metastatic"] };
export const firstLineMcc: Situation = { ...advancedMcc, mccPriorSystemic: ["none"] };
export const metastaticFirst: Situation = { ...mcc, mccSetting: ["metastatic"], mccPriorSystemic: ["none"] };
export const afterChemo: Situation = { ...mcc, mccSetting: ["metastatic"], mccPriorSystemic: ["chemotherapy"] };
