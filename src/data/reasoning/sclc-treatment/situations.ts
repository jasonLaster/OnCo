import type { Situation } from "@/lib/reasoning/situation";

export const sclc: Situation = { cancer: "sclc" };
const limited: Situation = { cancer: "limited-stage-sclc" };
const extensive: Situation = { cancer: "extensive-stage-sclc" };

export const thoracic: Situation = {
  ...limited, sclcTreatmentPoint: ["initial-local-treatment"], performanceStatus: ["0-1", "2"],
};
export const consolidation: Situation = {
  ...limited, sclcTreatmentPoint: ["after-concurrent-chemoradiotherapy"],
  platinumResponse: ["complete-or-partial", "no-evidence-of-disease", "stable"],
};
export const first: Situation = { ...extensive, phase: ["metastatic-first-line"], performanceStatus: ["0-1"] };
export const maintenance: Situation = {
  ...extensive, phase: ["metastatic-maintenance"], sclcTreatmentPoint: ["after-atezolizumab-induction"],
  platinumResponse: ["complete-or-partial", "no-evidence-of-disease", "stable"],
};

export const historicalPci: Situation = {
  ...extensive, phase: ["metastatic-maintenance"], platinumResponse: ["complete-or-partial", "no-evidence-of-disease"],
};
export const mriPci: Situation = { ...historicalPci, cnsMetastasisStatus: ["none"] };
export const limitedMri: Situation = { ...consolidation, cnsMetastasisStatus: ["none"] };

export const relapsed: Situation = {
  ...sclc, phase: ["metastatic-later-line"], platinumResponse: ["progressed"],
};
export const second: Situation = { ...relapsed, sclcPriorLines: ["one"] };
export const later: Situation = { ...relapsed, sclcPriorLines: ["two-or-more"] };
export const secondFit: Situation = { ...second, performanceStatus: ["0-1"] };
export const basket: Situation = { ...second, cnsMetastasisStatus: ["none"], performanceStatus: ["0-1", "2"] };
