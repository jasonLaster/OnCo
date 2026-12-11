import type { Situation } from "@/lib/reasoning/situation";

// The subtype's parent is gallbladder, itself a child of biliary-tract-cancer.
// Neither the international T1b series nor BILCAP required incidental discovery.
export const IGBC: Situation = { cancer: "incidental-gallbladder-cancer" };
export const INDEX: Situation = { ...IGBC, gallbladderOperation: ["after-cholecystectomy"] };
export const EARLY: Situation = { ...INDEX, gallbladderT: ["tis", "t1a"] };
export const CLEAR: Situation = { ...EARLY, cysticDuctMargin: ["clear"] };
export const T1B: Situation = { ...IGBC, gallbladderT: ["t1b"] };
export const DEEP: Situation = { ...IGBC, gallbladderT: ["t2", "t3"] };
export const INVASIVE: Situation = { ...IGBC, gallbladderT: ["t1b", "t2", "t3"] };
export const CANDIDATE: Situation = {
  ...INDEX, gallbladderT: INVASIVE.gallbladderT, resectability: ["resectable"], treatmentFitness: ["fit"],
};
export const ADJUVANT: Situation = {
  ...INVASIVE, phase: ["adjuvant-after-primary-surgery"], gallbladderOperation: ["after-definitive-resection"],
};
