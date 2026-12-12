import type { Situation } from "@/lib/reasoning/situation";

// Every branch is written on uveal melanoma, never on the parent "melanoma": cutaneous melanoma evidence does not carry.
const um = "uveal-melanoma";

/** COMS enrolled medium-sized choroidal tumours without metastasis. */
export const localMedium: Situation = { cancer: um, umSetting: ["primary-localised"], umTumourSize: ["medium"] };

const metastatic: Situation = { cancer: um, umSetting: ["metastatic"] };
export const a02FirstLine: Situation = { ...metastatic, umHlaA0201: ["positive"], umPriorTherapy: ["untreated"] };
export const a02Later: Situation = { ...metastatic, umHlaA0201: ["positive"], umPriorTherapy: ["previously-treated"] };

/** SCANDIUM: liver only, no more than half of the liver, untreated, ECOG 0 or 1. */
export const liverOnlyFirst: Situation = {
  ...metastatic, umLiverSpread: ["liver-only"], umLiverInvolvement: ["half-or-less"], umPriorTherapy: ["untreated"], performanceStatus: ["0-1"],
};
/** CHOPIN: liver only or mainly in the liver, no more than half of it, untreated, ECOG 0 or 1. */
export const liverMainlyFirst: Situation = { ...liverOnlyFirst, umLiverSpread: ["liver-only", "liver-predominant"] };
/** FOCUS: half of the liver or less, with at most limited disease elsewhere. Earlier treatment was allowed. */
export const perfusionEligible: Situation = {
  ...metastatic, umLiverSpread: ["liver-only", "liver-predominant"], umLiverInvolvement: ["half-or-less"],
};
export const perfusionLater: Situation = { ...perfusionEligible, umPriorTherapy: ["previously-treated"] };

/** GEM-1402: no earlier systemic treatment, ECOG 0 or 1. It did not select by HLA type. */
export const checkpointFirst: Situation = { ...metastatic, umPriorTherapy: ["untreated"], performanceStatus: ["0-1"] };
export const checkpointFirstA02Negative: Situation = { ...checkpointFirst, umHlaA0201: ["negative"] };
/** Pelster et al. allowed any number of earlier treatments. */
export const anyMetastatic: Situation = metastatic;
