import type { Situation } from "@/lib/reasoning/situation";

// Advanced disease in a paper need not mean stage IV. Only the reader's situation and
// explicitly metastatic cohorts carry the stage restriction.
export const advanced: Situation = { cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"] };
export const metastatic: Situation = { ...advanced, clinicalStage: ["IV"], phase: ["metastatic-first-line", "metastatic-later-line"] };
export const first: Situation = { ...metastatic, phase: ["metastatic-first-line"] };
export const later: Situation = { ...metastatic, phase: ["metastatic-later-line"] };
export const esr1: Situation = { ...later, esr1Mutation: ["mutated"] };
export const pathway: Situation = { ...later, pi3kAktPten: ["pik3ca-mutated", "akt1-or-pten-without-pik3ca"] };
export const pik3ca: Situation = { ...later, pi3kAktPten: ["pik3ca-mutated"] };
export const dual: Situation = { ...pik3ca, esr1Mutation: ["mutated"] };
export const low: Situation = { ...later, her2LowStatus: ["her2-low"] };
export const ultralow: Situation = { ...later, her2LowStatus: ["her2-ultralow"] };
export const expressing: Situation = { ...later, her2LowStatus: ["her2-low", "her2-ultralow"] };
