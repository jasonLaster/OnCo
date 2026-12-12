import type { Situation } from "@/lib/reasoning/situation";

export const uro: Situation = { cancer: "urothelial" };
export const bladder: Situation = { cancer: "muscle-invasive-bladder-cancer" };
export const perioperative: Situation = { ...bladder, phase: ["neoadjuvant"], platinumFitness: ["cisplatin"] };
export const perioperativeNoCisplatin: Situation = { ...bladder, phase: ["neoadjuvant"], platinumFitness: ["carboplatin-only", "neither"] };
export const resected: Situation = { ...uro, phase: ["post-neoadjuvant", "adjuvant-after-primary-surgery"] };
export const afterCystectomy: Situation = { ...resected, ...bladder };
export const positive: Situation = { ...afterCystectomy, ctdna: ["detected"] };
export const tumourPositive: Situation = { ...resected, pdl1TumourCells: ["1-to-49", "50-or-more"] };

// CheckMate 274 and IMvigor010 used different stage thresholds depending on prior
// chemotherapy. The phase distinguishes upfront surgery from surgery after treatment.
const afterNac: Situation = {
  ...uro, phase: ["post-neoadjuvant"], urothelialNac: ["cisplatin-based", "other-platinum", "non-platinum"],
  urothelialPathology: ["t2-n0", "t3-4a-or-node-positive"],
};
const upfront: Situation = {
  ...uro, phase: ["adjuvant-after-primary-surgery"], urothelialNac: ["none"],
  urothelialPathology: ["t3-4a-or-node-positive"],
};
export const highRisk: Situation[] = [afterNac, { ...upfront, adjuvantCisplatin: ["ineligible-or-declined"] }];
export const cm274: Situation[] = [
  { ...afterNac, urothelialNac: ["cisplatin-based"], urothelialMargins: ["negative"] },
  { ...upfront, adjuvantCisplatin: ["ineligible-or-declined"], urothelialMargins: ["negative"] },
];
// AMBASSADOR also allowed microscopic positive margins irrespective of T or N.
export const ambassador: Situation[] = [
  ...highRisk,
  { ...afterNac, urothelialPathology: undefined, urothelialMargins: ["microscopic-positive"] },
  { ...upfront, adjuvantCisplatin: ["ineligible-or-declined"], urothelialPathology: undefined, urothelialMargins: ["microscopic-positive"] },
];
// NCT04660344 accepts pT2 without prior chemotherapy and clinician-directed
// omission of adjuvant cisplatin. Randomisation required a positive surveillance test.
export const im011: Situation[] = [
  { ...afterNac, ...bladder, ctdna: ["detected"], urothelialNac: ["cisplatin-based", "other-platinum"] },
  { ...afterNac, ...bladder, ctdna: ["detected"], urothelialNac: ["non-platinum"],
    adjuvantCisplatin: ["ineligible-or-declined", "omitted-by-clinician"] },
  { ...upfront, ...bladder, ctdna: ["detected"], urothelialPathology: ["t2-n0", "t3-4a-or-node-positive"],
    adjuvantCisplatin: ["ineligible-or-declined", "omitted-by-clinician"] },
];

export const first: Situation = { ...uro, phase: ["metastatic-first-line"], platinumFitness: ["cisplatin", "carboplatin-only"] };
export const cis: Situation = { ...first, platinumFitness: ["cisplatin"] };
export const carbo: Situation = { ...first, platinumFitness: ["carboplatin-only"] };
export const maintenance: Situation = {
  ...uro, phase: ["metastatic-maintenance"], urothelialFirstLine: ["gemcitabine-platinum-alone"],
  platinumResponse: ["complete-or-partial", "stable"],
};
export const maintenancePositive: Situation = { ...maintenance, javelinPdL1: ["positive"] };
