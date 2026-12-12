import type { Situation } from "@/lib/reasoning/situation";

export const hodgkin: Situation = { cancer: "hodgkin-lymphoma" };
const adult: Situation = { ...hodgkin, chlAge: ["18-60", "61-70", "71-75", "over-75"] };
const early: Situation = { ...hodgkin, clinicalStage: ["I", "II"] };

export const hd10: Situation = { ...early, chlSetting: ["ghsg-favourable"], chlAge: ["16-17", "18-60", "61-70", "71-75"] };
export const hd16: Situation = { ...hd10, chlAge: ["18-60", "61-70", "71-75"], chlPetAfterAbvd: ["negative"] };

// The EORTC and German risk definitions differ. A negative PET means a negative
// scan by that protocol after two ABVD cycles, not a universal Deauville cutoff.
const h10: Situation = { ...early, chlAge: ["15", "16-17", "18-60", "61-70"] };
export const h10F: Situation = { ...h10, chlSetting: ["eortc-favourable"], chlPetAfterAbvd: ["negative"] };
export const h10U: Situation = { ...h10, chlSetting: ["eortc-unfavourable"], chlPetAfterAbvd: ["negative"] };
export const h10Positive: Situation = {
  ...h10, chlSetting: ["eortc-favourable", "eortc-unfavourable"], chlPetAfterAbvd: ["positive"],
};

export const swog: Situation = {
  ...hodgkin, clinicalStage: ["III", "IV"], chlSetting: ["advanced-untreated"],
  chlAge: ["12-14", "15", "16-17", "18-60", "61-70", "71-75", "over-75"],
};
export const hd21: Situation = { ...swog, chlAge: ["18-60"] };
export const echelon: Situation = { ...swog, ...adult, performanceStatus: ["0-1", "2"] };
export const rathl: Situation = {
  ...adult, clinicalStage: ["III", "IV"], chlSetting: ["advanced-after-abvd"], chlPetAfterAbvd: ["negative"],
};
export const aethera: Situation = {
  ...adult, chlSetting: ["high-risk-post-asct"], performanceStatus: ["0-1"], chlPriorBv: ["none"],
};
export const keynote: Situation = {
  ...adult, chlSetting: ["relapse-after-asct", "relapsed-asct-ineligible"], performanceStatus: ["0-1"],
  chlPriorBv: ["none", "responded"], chlPriorCheckpoint: ["none"],
};
