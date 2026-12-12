import type { Situation } from "@/lib/reasoning/situation";

export const thymic: Situation = { cancer: "thymic-epithelial" };
export const thymoma: Situation = { ...thymic, thymicHistology: ["thymoma"] };
export const carcinoma: Situation = { ...thymic, thymicHistology: ["thymic-carcinoma"] };
export const resected: Situation = { ...thymoma, thymicSetting: ["resected-ii-iii"] };
export const first: Situation = { ...thymic, thymicSetting: ["advanced-first-line"] };
export const firstT: Situation = { ...first, ...thymoma };
export const firstC: Situation = { ...first, ...carcinoma };
export const later: Situation = { ...thymic, thymicSetting: ["after-cisplatin", "after-other-platinum"] };
export const laterT: Situation = { ...later, ...thymoma };
export const laterC: Situation = { ...later, ...carcinoma };
export const cisplatin: Situation = { ...thymic, thymicSetting: ["after-cisplatin"] };
export const cisplatinT: Situation = { ...cisplatin, ...thymoma };
export const cisplatinC: Situation = { ...cisplatin, ...carcinoma };
export const scanPositive: Situation = { ...laterT, thymicOctreotideScan: ["positive"] };
