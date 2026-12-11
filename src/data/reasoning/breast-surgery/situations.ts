import type { Situation } from "@/lib/reasoning/situation";

export const BREAST: Situation = { cancer: "breast-cancer" };
export const PLANNING: Situation = { ...BREAST, breastProcedure: ["planning"] };
export const BCS: Situation = { ...BREAST, breastProcedure: ["conservation"] };
export const MASTECTOMY: Situation = { ...BREAST, breastProcedure: ["mastectomy"] };
export const OMISSION: Situation = {
  ...BCS, breastRtOmission: ["meets-ng101"], axillaryNodes: ["none"],
  receptorStatus: ["hr-positive-her2-negative"], histologicGrade: ["1", "2"],
};
export const NEEDLE: Situation = { ...PLANNING, axillaryFinding: ["needle-positive"] };
export const SENTINEL: Situation = {
  ...BREAST, axillaryFinding: ["sentinel-micro", "sentinel-1-2-macro", "sentinel-more-macro"],
};
export const MACRO: Situation = { ...BREAST, axillaryFinding: ["sentinel-1-2-macro", "sentinel-more-macro"] };
export const LIMITED: Situation = {
  ...BCS, phase: ["adjuvant-after-primary-surgery"], axillaryFinding: ["sentinel-1-2-macro"], wholeBreastRtWithSystemic: ["planned"],
};
