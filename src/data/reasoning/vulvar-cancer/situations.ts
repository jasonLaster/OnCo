import type { Situation } from "@/lib/reasoning/situation";

/** Squamous cell carcinoma only: melanoma and Bartholin gland tumours sit below the vulvar cancer record. */
export const vulvar: Situation = { cancer: "vulvar", vulvarHistology: ["squamous"] };
export const early: Situation = {
  ...vulvar, vulvarSetting: ["early-groin-staging"], vulvarEarlyTumour: ["unifocal-under-4cm-nodes-clear"],
};
export const beforeSentinelAnswer: Situation = { ...early, vulvarSentinelNode: ["not-done", "negative"] };
export const sentinelNegative: Situation = { ...early, vulvarSentinelNode: ["negative"] };
export const sentinelPositive: Situation = { ...early, vulvarSentinelNode: ["micrometastasis", "macrometastasis"] };
export const sentinelMicro: Situation = { ...early, vulvarSentinelNode: ["micrometastasis"] };
export const sentinelMacro: Situation = { ...early, vulvarSentinelNode: ["macrometastasis"] };
export const nodePositive: Situation = { ...vulvar, vulvarSetting: ["node-positive-after-groin-surgery"] };
export const advanced: Situation = { ...vulvar, vulvarSetting: ["locally-advanced-unresectable"] };
export const spread: Situation = { ...vulvar, vulvarSetting: ["recurrent-or-metastatic"] };
export const spreadTreated: Situation = { ...spread, vulvarPriorDrugTreatment: ["previous-drug-treatment"] };
export const spreadUntreated: Situation = { ...spread, vulvarPriorDrugTreatment: ["none"] };
export const advancedOrSpread: Situation = {
  ...vulvar, vulvarSetting: ["locally-advanced-unresectable", "recurrent-or-metastatic"],
};
