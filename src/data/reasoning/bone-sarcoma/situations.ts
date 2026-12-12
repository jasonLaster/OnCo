import type { Situation } from "@/lib/reasoning/situation";

// Only the model uses the parent cancer. Every option, including each CABONE cohort, requires a diagnosis.
const osteo: Situation = { cancer: "osteosarcoma" };
const ewing: Situation = { cancer: "ewing-sarcoma" };
export const postoperative: Situation = { ...osteo, boneSarcomaSetting: ["localised-after-map-and-surgery"] };
export const poor: Situation = { ...postoperative, osteosarcomaResponse: ["at-least-10-percent-viable"] };
export const good: Situation = { ...postoperative, osteosarcomaResponse: ["under-10-percent-viable"] };
export const mtp: Situation = { ...postoperative, osteosarcomaMtpGroup: ["age-2-to-30-complete-resection"] };

export const local: Situation = { ...ewing, boneSarcomaSetting: ["localised-at-diagnosis"] };
export const newlyDiagnosed: Situation = { ...ewing, boneSarcomaSetting: ["localised-at-diagnosis", "metastatic-at-diagnosis"] };
export const highRisk: Situation = { ...ewing, boneSarcomaSetting: ["high-risk-localised-after-vide"] };
export const pulmonary: Situation = { ...ewing, boneSarcomaSetting: ["lung-or-pleura-only-after-vide-vai"] };

export const caboOsteo: Situation = {
  ...osteo, boneSarcomaSetting: ["progressive-metastatic-after-chemotherapy"], performanceStatus: ["0-1"],
  boneSarcomaAge: ["12-to-17", "adult"],
};
export const caboEwing: Situation = { ...caboOsteo, ...ewing };
export const regorafenib: Situation = { ...caboOsteo, boneSarcomaAge: ["adult"] };
