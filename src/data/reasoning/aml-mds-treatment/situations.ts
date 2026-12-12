import type { Situation } from "@/lib/reasoning/situation";

export const aml: Situation = { cancer: "aml" };
export const newlyDiagnosed: Situation = { ...aml, amlSetting: ["newly-diagnosed"] };
export const relapsed: Situation = { ...aml, amlSetting: ["relapsed-refractory"] };

// VIALE-A and VIALE-C enrolled people ineligible for standard induction because of coexisting conditions or age. AGILE
// did the same, and required an IDH1 mutation.
export const unfit: Situation = { ...newlyDiagnosed, treatmentFitness: ["less-fit", "not-fit"] };
export const unfitIdh1: Situation = { ...unfit, idh1Mutation: ["mutant"] };

// The induction trials enrolled people considered fit for intensive chemotherapy. RATIFY required a FLT3 mutation of
// either kind and an age of 18 to 59; QuANTUM-First required FLT3-ITD and an age of 18 to 75.
export const fit: Situation = { ...newlyDiagnosed, treatmentFitness: ["fit"] };
export const fitFlt3: Situation = { ...fit, flt3Status: ["itd-positive", "tkd-only"] };
export const fitFlt3Itd: Situation = { ...fit, flt3Status: ["itd-positive"] };
// PARADIGM excluded FLT3 mutations; a defeater records its other exclusions.
export const fitFlt3WildType: Situation = { ...fit, flt3Status: ["wild-type"] };
// CPX-351 Study 301 enrolled people aged 60 to 75 with high-risk or secondary disease who received intensive induction.
export const fitHighRisk: Situation = { ...fit, amlOrigin: ["high-risk-or-secondary"] };

// QUAZAR AML-001 enrolled people in first remission after intensive chemotherapy who were not transplant candidates.
export const remissionNoTransplant: Situation = { ...aml, amlSetting: ["first-remission"], amlTransplantCandidate: ["not-candidate"] };

// ADMIRAL required a FLT3 mutation; AUGMENT-101 enrolled KMT2A-rearranged or NPM1-mutated relapsed or refractory disease.
export const relapsedFlt3: Situation = { ...relapsed, flt3Status: ["itd-positive", "tkd-only"] };
export const relapsedKmt2a: Situation = { ...relapsed, kmt2aNpm1Status: ["kmt2a-rearranged"] };
export const relapsedNpm1: Situation = { ...relapsed, kmt2aNpm1Status: ["npm1-mutated"] };
