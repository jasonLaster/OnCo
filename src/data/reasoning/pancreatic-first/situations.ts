import type { Situation } from "@/lib/reasoning/situation";

export const PDAC: Situation = { cancer: "pancreatic" };
// The phase distinguishes the choice at diagnosis from the later decision after primary surgery.
export const OPERABLE: Situation = { ...PDAC, resectability: ["resectable", "borderline"], phase: ["neoadjuvant"] };
export const RESECTABLE: Situation = { ...OPERABLE, resectability: ["resectable"] };
export const BORDERLINE: Situation = { ...OPERABLE, resectability: ["borderline"] };
export const ADJUVANT: Situation = { ...PDAC, phase: ["adjuvant-after-primary-surgery"] };
export const LOCAL: Situation = { ...PDAC, resectability: ["locally-advanced"] };
export const MET: Situation = { ...PDAC, resectability: ["metastatic"], phase: ["metastatic-first-line"] };
export const MAINTENANCE: Situation = { ...MET, germlineBrca: ["pathogenic-variant"] };
export const UNRESECTABLE: Situation = { ...PDAC, resectability: ["locally-advanced", "metastatic"] };

export const goodPS = (s: Situation): Situation => ({ ...s, performanceStatus: ["0-1"] });
export const canCombine = (s: Situation): Situation => ({ ...s, treatmentFitness: ["fit", "less-fit"] });
export const fit = (s: Situation): Situation => ({ ...s, treatmentFitness: ["fit"] });
export const lessFit = (s: Situation): Situation => ({ ...s, treatmentFitness: ["less-fit"] });
export const noCombination = (s: Situation): Situation => ({ ...s, treatmentFitness: ["not-fit"] });
export const jaundiced = (s: Situation): Situation => ({ ...s, obstructiveJaundice: ["yes"] });
