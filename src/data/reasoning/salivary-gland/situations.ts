import type { Situation } from "@/lib/reasoning/situation";

export const cancer = "salivary-gland";
const setting = (...salivarySetting: NonNullable<Situation["salivarySetting"]>): Situation => ({ cancer, salivarySetting });

export const resectable = setting("resectable");
export const high = setting("high-risk");
export const close = setting("close");
export const resectedAcc = setting("resected-acc");
export const postoperative = setting("high-risk", "resected-acc", "close");

export const nonAcc = setting("duct", "secretory", "other-non-acc");
export const ar: Situation = { ...setting("duct", "other-non-acc"), salivaryAr: ["positive"] };
export const her2: Situation = { ...setting("duct"), salivaryHer2: ["ihc", "amplified", "both"] };
export const amplified: Situation = { ...her2, salivaryHer2: ["amplified", "both"] };
export const deruxtecan: Situation = { ...nonAcc, salivaryHer2: ["ihc", "both"], salivaryPrior: ["no-alternative"] };
export const fusion: Situation = { ...nonAcc, salivaryNtrk: ["fusion"] };
export const secretory: Situation = { ...fusion, ...setting("secretory") };

export const indolent = setting("acc-lung");
export const active = setting("acc-progressive", "acc-symptoms");
export const progressive = setting("acc-progressive");
