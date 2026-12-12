import type { Situation } from "@/lib/reasoning/situation";

export const crc: Situation = { cancer: "colorectal" };
export const first: Situation = { ...crc, phase: ["metastatic-first-line"] };
export const later: Situation = { ...crc, phase: ["metastatic-later-line"] };
const deficient: Situation = { ...crc, mismatchRepair: ["deficient"], checkpointEligibility: ["eligible"] };
export const io: Situation = { ...deficient, ...first };
export const allLines: Situation = { ...deficient, phase: ["metastatic-first-line", "metastatic-later-line"] };

// Preserve the trials' enrolment populations. The decision narrows the RAS wild-type
// comparisons to proficient repair and wild-type BRAF, without calling them subgroup estimates.
export const paradigm: Situation = { ...first, rasStatus: ["wild-type"] };
export const left: Situation = { ...paradigm, primarySide: ["left"] };
export const right: Situation = { ...paradigm, primarySide: ["right"] };
export const pooled: Situation = { ...paradigm, phase: ["metastatic-first-line", "metastatic-later-line"] };
export const wild: Situation = { ...paradigm, mismatchRepair: ["proficient"], brafStatus: ["wild-type"] };
export const tribe: Situation = { ...first, crcTripletFitness: ["meets-tribe2"] };
export const breakwater: Situation = { ...first, brafStatus: ["v600e"], rasStatus: ["wild-type"] };
export const breakwaterEligible: Situation[] = [
  { ...breakwater, mismatchRepair: ["proficient"] },
  { ...breakwater, mismatchRepair: ["deficient"], checkpointEligibility: ["ineligible"] },
];
export const raise: Situation = { ...later, priorCrcLines: ["one"], crcRaiseProgression: ["meets"] };
export const beacon: Situation = {
  ...later, brafStatus: ["v600e"], priorCrcLines: ["one", "two"], priorRafMekEgfr: ["none"],
};
const refractory: Situation = { ...later, crcChemoRefractory: ["yes"] };
export const code: Situation = { ...refractory, rasStatus: ["kras-g12c"], priorKrasG12c: ["none"] };
export const mount: Situation = {
  ...refractory, rasStatus: ["wild-type"], her2Status: ["amplified"], priorHer2Targeted: ["none"], crcMountaineerPrior: ["meets"],
};
export const sunlight: Situation = { ...refractory, priorCrcLines: ["one", "two"], crcSalvage: ["neither"] };
export const fresco: Situation = {
  ...refractory, priorCrcLines: ["two", "three-or-more"],
  crcSalvage: ["after-trifluridine-tipiracil", "after-regorafenib", "after-both"],
};
