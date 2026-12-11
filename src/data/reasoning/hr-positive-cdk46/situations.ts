import type { Situation } from "@/lib/reasoning/situation";

/**
 * The people this slice speaks for: hormone-receptor-positive, HER2-negative early breast cancer after surgery, at a
 * risk of recurrence high enough that adding a CDK4/6 inhibitor to endocrine therapy is being weighed. Risk is drawn
 * as the trials drew it, on the positive axillary nodes counted at surgery, so a trial that enrolled by stage shows as
 * broader on nodes and a trial that enrolled by nodes shows as broader on stage.
 */
export const RESIDUAL: Situation["pathologicResponse"] = ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"];
export const AFTER_SURGERY: Situation["phase"] = ["post-neoadjuvant", "adjuvant-after-primary-surgery"];
export const HR_POS: Situation = { cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"] };

/** Node-positive disease after surgery, with or without chemotherapy before it: the population of monarchE. */
export const NODE_POSITIVE: Situation = { ...HR_POS, phase: AFTER_SURGERY, axillaryNodes: ["1-3", "4-or-more"] };
/** Node-negative disease after surgery: in NATALEE only with high-risk features; outside monarchE and PALLAS's main entry. */
export const NODE_NEGATIVE: Situation = { ...HR_POS, phase: AFTER_SURGERY, axillaryNodes: ["none"] };
/** One to three nodes, Ki-67 of 20% or more, grade 1 or 2: the reader monarchE's cohort 2 was drawn for. */
export const COHORT_2_READER: Situation = { ...NODE_POSITIVE, axillaryNodes: ["1-3"], ki67: ["20-percent-or-more"], histologicGrade: ["1", "2"] };
/** Node-positive disease with a Ki-67 below 20%. */
export const KI67_LOW: Situation = { ...NODE_POSITIVE, ki67: ["below-20-percent"] };

/** Invasive cancer left at surgery after neoadjuvant chemotherapy: the population of PENELOPE-B. */
export const RESIDUAL_AFTER_NAC: Situation = { ...HR_POS, phase: ["post-neoadjuvant"], pathologicResponse: RESIDUAL };
/** The same, with cancer left in the axillary nodes. */
export const RESIDUAL_NODE_POSITIVE: Situation = { ...RESIDUAL_AFTER_NAC, residualNodes: ["ypn-positive"] };
/** Residual disease after neoadjuvant chemotherapy in someone with a germline BRCA1 or BRCA2 variant, for whom olaparib is also on the table. */
export const RESIDUAL_GBRCA: Situation = { ...RESIDUAL_AFTER_NAC, germlineBrca: ["pathogenic-variant"] };
/** The same people before surgery, for what the response to neoadjuvant chemotherapy says about the outlook. */
export const NEOADJUVANT: Situation = { ...HR_POS, phase: ["neoadjuvant"] };
/** Stage II or III disease after surgery, whatever the node count: the population of NATALEE and PALLAS. */
export const STAGE_II_III: Situation = { ...HR_POS, clinicalStage: ["II", "III"], phase: AFTER_SURGERY };
