import type { Situation } from "@/lib/reasoning/situation";

export const hn: Situation = { cancer: "head-and-neck" };
export const rm: Situation = { cancer: "recurrent-metastatic-hnscc" };

// KEYNOTE-048 and EXTREME enrolled people with no systemic therapy for recurrent or metastatic disease, except
// multimodal treatment for locally advanced disease that ended more than six months earlier.
export const first: Situation = { ...rm, phase: ["metastatic-first-line"], hnsccPlatinumStatus: ["not-refractory"] };
// The PD-L1 combined positive score was a stratification factor, so these populations formed before randomisation.
export const cps20: Situation = { ...first, hnsccCps: ["20-or-more"] };
export const cps1: Situation = { ...first, hnsccCps: ["1-to-9", "10-to-19", "20-or-more"] };
export const cps119: Situation = { ...first, hnsccCps: ["1-to-9", "10-to-19"] };
export const cps0: Situation = { ...first, hnsccCps: ["below-1"] };

// CheckMate 141 and KEYNOTE-040 enrolled progression within six months of platinum, including platinum given with
// radiotherapy for locally advanced disease. The phase vocabulary cannot separate that from later-line metastatic disease.
export const refractory: Situation = { ...rm, phase: ["metastatic-first-line", "metastatic-later-line"], hnsccPlatinumStatus: ["refractory"] };
export const refractoryPositive: Situation = { ...refractory, pdl1TumourCells: ["1-to-49", "50-or-more"] };
export const refractoryNegative: Situation = { ...refractory, pdl1TumourCells: ["below-1"] };

// RTOG 1016 required central p16 positivity and organ function that allowed cisplatin. De-ESCALaTE restricted the
// population to never-smokers or lifetime smokers under 10 pack-years.
export const hpv: Situation = { cancer: "hpv-positive-oropharyngeal-cancer", hnsccPathway: ["definitive-radiotherapy"], hnsccCisplatinFitness: ["eligible"] };
export const lowRiskHpv: Situation = { ...hpv, hnsccSmokingRisk: ["under-10-pack-years"] };

// KEYNOTE-689 randomised before surgery. Its primary populations were CPS 10 or more, CPS 1 or more and everyone.
export const perioperative: Situation = { ...hn, phase: ["neoadjuvant"], hnsccPathway: ["surgery-based"] };
export const perioperativeCps10: Situation = { ...perioperative, hnsccCps: ["10-to-19", "20-or-more"] };
export const perioperativeCps1: Situation = { ...perioperative, hnsccCps: ["1-to-9", "10-to-19", "20-or-more"] };
