import type { Situation } from "@/lib/reasoning/situation";

export const oesophageal: Situation = { cancer: "esophageal" };
export const peri: Situation = { ...oesophageal, phase: ["neoadjuvant"], resectability: ["resectable"] };
export const adeno: Situation = { ...peri, oesophagealHistology: ["adenocarcinoma"] };
export const squamous: Situation = { ...peri, oesophagealHistology: ["squamous"] };
export const residual: Situation = {
  ...oesophageal, phase: ["post-neoadjuvant"], clinicalStage: ["II", "III"],
  oesophagealHistology: ["adenocarcinoma", "squamous"], oesophagealPretreatment: ["chemoradiation"],
  oesophagealMargins: ["r0"], oesophagealPathology: ["residual"],
};

// Locally advanced here means unresectable and being treated with first-line systemic therapy.
export const first: Situation = {
  ...oesophageal, phase: ["metastatic-first-line"], resectability: ["locally-advanced", "metastatic"],
};
export const escc: Situation = { ...first, oesophagealHistology: ["squamous"] };
export const high: Situation = { ...first, oesophagealCps: ["10-or-more"] };
export const highSq: Situation = { ...escc, oesophagealCps: high.oesophagealCps };
export const positiveSq: Situation = { ...escc, oesophagealCps: ["1-to-9", "10-or-more"] };
export const lowSq: Situation = { ...escc, oesophagealCps: ["below-1"] };
export const stained: Situation = { ...escc, pdl1TumourCells: ["1-to-49", "50-or-more"] };
export const tap: Situation = { ...escc, oesophagealTap: ["5-or-more"] };
