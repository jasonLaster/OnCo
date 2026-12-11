import type { Situation } from "@/lib/reasoning/situation";

// Risk is supplied after clinical assessment. Site or subtype alone cannot establish low risk.
export const BCC: Situation = { cancer: "basal-cell-carcinoma" };
export const LOW: Situation = { ...BCC, bccRisk: ["low"] };
export const HIGH: Situation = { ...BCC, bccRisk: ["high"] };
export const SUPERFICIAL: Situation = { ...BCC, bccSubtype: ["superficial"] };
export const SINS: Situation = { ...LOW, bccPresentation: ["primary"], bccSubtype: ["superficial", "nodular"] };
export const HEAD_NODULAR: Situation = { ...LOW, bccSubtype: ["nodular"], bccSite: ["face", "other-head-neck"], bccPresentation: ["primary"] };
export const FACE: Situation = { ...BCC, bccSite: ["face"], bccPresentation: ["primary"] };
export const PRIMARY: Situation = { ...FACE, bccRisk: ["high"] };
export const RECURRENT: Situation = { ...HIGH, bccSite: ["face"], bccPresentation: ["recurrent"] };
export const ALTERNATIVE: Situation = { ...LOW, bccExcision: ["unsuitable-or-declined"] };
