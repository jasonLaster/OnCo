import type { Situation } from "@/lib/reasoning/situation";
import { OMISSION } from "../breast-surgery/situations";

export const BREAST: Situation = { cancer: "breast-cancer" };
export const POSTOP: Situation = {
  ...BREAST, phase: ["adjuvant-after-primary-surgery", "post-neoadjuvant"], clinicalStage: ["I", "II", "III"],
};
export const WBI: Situation = { ...POSTOP, breastProcedure: ["conservation"], breastRtField: ["whole-breast"] };
export const LOCAL: Situation = { ...POSTOP, breastRtField: ["whole-breast", "chest-wall-pmrt"] };
export const CONVENTIONAL: Situation = { ...WBI, clinicalStage: ["I", "II"], breastRtSchedule: ["conventional-25f"] };
export const INTEGRATED: Situation = { ...WBI, breastRtSchedule: ["moderate-hypofractionated-15f"] };
export const NODAL: Situation = { ...POSTOP, breastRtField: ["regional-nodal"] };
export const PMRT: Situation = { ...POSTOP, breastProcedure: ["mastectomy"], breastRtField: ["chest-wall-pmrt"] };
export const RECONSTRUCTION: Situation = { ...PMRT, breastReconstruction: ["implant", "autologous"] };

// The existing age bands cannot express either 55 or 65. The decision uses the full NG101
// definition (including age, clear margins and endocrine treatment), never the under-70 band alone.
export const OMIT: Situation = { ...OMISSION, phase: ["adjuvant-after-primary-surgery"], clinicalStage: ["I"] };
export const PRIME: Situation = {
  ...BREAST, breastProcedure: ["conservation"], phase: ["adjuvant-after-primary-surgery"],
  receptorStatus: ["hr-positive-her2-negative", "her2-positive"], hormoneReceptor: ["positive"], axillaryNodes: ["none"], clinicalStage: ["I", "II"],
};
export const LUMINA: Situation = {
  ...PRIME, clinicalStage: ["I"], receptorStatus: ["hr-positive-her2-negative"], histologicGrade: ["1", "2"],
};
export const OLDER: Situation = { ...PRIME, clinicalStage: ["I"], ageBand: ["70-or-older"] };
// The combination identifies the exposure. A timing decision also requires a planned overlap.
export const BREAST_RT = { kind: "radiotherapy", id: "postoperative-breast-radiotherapy" } as const;
export const AFTER_PEMBRO: Situation = {
  ...POSTOP, phase: ["post-neoadjuvant"], receptorStatus: ["triple-negative"], clinicalStage: ["II", "III"],
  neoadjuvantImmunotherapy: ["given"],
};
export const PEMBRO: Situation = {
  ...AFTER_PEMBRO, concurrentSystemicRt: ["pembrolizumab"],
};
