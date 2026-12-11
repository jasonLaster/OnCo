import type { Situation } from "@/lib/reasoning/situation";

/**
 * The people this slice speaks for: non-small-cell lung cancer that has been, or is about to be, removed, staged IB to
 * IIIA in the seventh AJCC/UICC edition the adjuvant trials used. Each claim narrows by driver alteration, PD-L1 and
 * chemotherapy already given, because that is how the decision divides; a result measured in anyone else shows up as
 * an applicability gap.
 */
export const RESECTED: Situation = {
  cancer: "nsclc",
  phase: ["adjuvant-after-primary-surgery"],
  lungStage: ["IB", "II", "IIIA"],
  stagingEdition: ["ajcc-7"],
};
export const RESECTED_II_IIIA: Situation = { ...RESECTED, lungStage: ["II", "IIIA"] };

export const EGFR_RESECTED: Situation = { ...RESECTED, driverAlteration: ["egfr-sensitizing"] };
export const EGFR_RESECTED_II_IIIA: Situation = { ...EGFR_RESECTED, lungStage: ["II", "IIIA"] };
export const EGFR_AFTER_CHEMO: Situation = { ...EGFR_RESECTED, adjuvantChemotherapy: ["given"] };
export const EGFR_WITHOUT_CHEMO: Situation = { ...EGFR_RESECTED, adjuvantChemotherapy: ["not-given"] };
export const ALK_RESECTED: Situation = { ...RESECTED, driverAlteration: ["alk-rearranged"] };

/** No EGFR or ALK driver, after adjuvant chemotherapy: the people an adjuvant checkpoint antibody is offered to. */
export const NO_DRIVER_AFTER_CHEMO: Situation = { ...RESECTED, driverAlteration: ["no-egfr-alk"], adjuvantChemotherapy: ["given"] };
export const NO_DRIVER_II_IIIA_PDL1_1: Situation = { ...NO_DRIVER_AFTER_CHEMO, lungStage: ["II", "IIIA"], pdl1TumourCells: ["1-to-49", "50-or-more"] };
export const NO_DRIVER_II_IIIA_PDL1_50: Situation = { ...NO_DRIVER_AFTER_CHEMO, lungStage: ["II", "IIIA"], pdl1TumourCells: ["50-or-more"] };
export const NO_DRIVER_WITHOUT_CHEMO: Situation = { ...RESECTED, driverAlteration: ["no-egfr-alk"], adjuvantChemotherapy: ["not-given"] };

/**
 * Resectable disease before any treatment, the point at which the perioperative trials randomized. Stage II to IIIB
 * because that is where the perioperative trials and NICE's "at least 4 cm or node positive" meet; the edition is left
 * open because two of the three trials do not state it in the papers read.
 */
export const RESECTABLE_BEFORE_TREATMENT: Situation = {
  cancer: "nsclc",
  phase: ["neoadjuvant"],
  lungStage: ["II", "IIIA", "IIIB"],
  driverAlteration: ["no-egfr-alk"],
};

/** After neoadjuvant chemotherapy with a checkpoint antibody and resection: the point at which the adjuvant phase is decided. */
export const AFTER_NEOADJUVANT_IO: Situation = {
  cancer: "nsclc",
  phase: ["post-neoadjuvant"],
  lungStage: ["II", "IIIA", "IIIB"],
  driverAlteration: ["no-egfr-alk"],
  neoadjuvantImmunotherapy: ["given"],
};

/** Any resected stage, for the chemotherapy evidence that predates stage-specific trials. */
export const RESECTED_ANY_STAGE: Situation = { cancer: "nsclc", phase: ["adjuvant-after-primary-surgery"] };
