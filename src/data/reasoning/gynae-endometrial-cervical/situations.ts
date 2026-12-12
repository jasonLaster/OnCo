import type { Situation } from "@/lib/reasoning/situation";

export const first: Situation = { cancer: "advanced-recurrent-endometrial-cancer", phase: ["metastatic-first-line"] };
// NCT03981796 permitted earlier recurrence after adjuvant treatment than
// NCT03914612 and NCT04269200. Keep the first-line trials' populations distinct.
export const ruby: Situation = { ...first, endometrialHistory: ["untreated", "adjuvant-6-to-under-12m", "adjuvant-at-least-12m"] };
export const firstYear: Situation = { ...first, endometrialHistory: ["untreated", "adjuvant-at-least-12m"] };
export const later: Situation = {
  cancer: first.cancer, phase: ["metastatic-later-line"],
  endometrialHistory: ["progression-after-platinum-no-prior-pd-or-vegf"],
};
export const deficient = (s: Situation): Situation => ({ ...s, mismatchRepair: ["deficient"] });
export const proficient = (s: Situation): Situation => ({ ...s, mismatchRepair: ["proficient"] });

export const recurrent: Situation = { cancer: "recurrent-metastatic-cervical-cancer", phase: ["metastatic-first-line"] };
export const positive: Situation = { ...recurrent, cervicalCps: ["1-or-more"] };
export const a18: Situation = { cancer: "locally-advanced-cervical-cancer", cervicalFigo2014: ["ib2-iib-node-positive", "iii-iva"] };
export const interlace: Situation = { cancer: a18.cancer, cervicalFigo2008: ["ib1-node-positive", "ib2-iib", "iiib", "iva"] };
