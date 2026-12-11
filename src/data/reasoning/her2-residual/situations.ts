import type { Situation } from "@/lib/reasoning/situation";

/**
 * The people this slice speaks for: HER2-positive breast cancer with invasive cancer left in the breast or axilla at
 * surgery after neoadjuvant chemotherapy with HER2-directed treatment. Every claim's situation starts from
 * RESIDUAL_HER2; a result measured in anyone else shows up as an applicability gap.
 *
 * Clinical stage is left open: KATHERINE and DESTINY-Breast05 define their populations by residual disease and nodes,
 * not by stage group, and the abstracts read here do not restrict stage.
 */
const RESIDUAL: Situation["pathologicResponse"] = ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"];

/** HER2-positive disease with residual invasive cancer after neoadjuvant chemotherapy with trastuzumab, with or without pertuzumab. */
export const RESIDUAL_HER2: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["her2-positive"],
  phase: ["post-neoadjuvant"],
  pathologicResponse: RESIDUAL,
  neoadjuvantHer2Therapy: ["single", "dual"],
};

/** The same people after neoadjuvant trastuzumab with pertuzumab: the usual course today. */
export const RESIDUAL_HER2_AFTER_DUAL: Situation = { ...RESIDUAL_HER2, neoadjuvantHer2Therapy: ["dual"] };

/**
 * Residual disease with cancer in the lymph nodes at surgery. DESTINY-Breast05 enrolled these people and also those
 * whose disease was inoperable at diagnosis whatever the nodes showed; the vocabulary holds conjunctions only, so the
 * claim speaks for the node-positive part and the binding leaves nodes open.
 */
export const RESIDUAL_HER2_NODE_POSITIVE: Situation = { ...RESIDUAL_HER2, residualNodes: ["ypn-positive"] };

/** Hormone receptor-positive residual disease after a year of adjuvant trastuzumab: the people an extended-adjuvant drug is offered to. */
export const RESIDUAL_HER2_HR_POSITIVE_AFTER_TRASTUZUMAB: Situation = {
  ...RESIDUAL_HER2, hormoneReceptor: ["positive"], phase: ["extended-adjuvant"], adjuvantHer2Therapy: ["trastuzumab"],
};

/** The same, after adjuvant T-DM1, the standard since KATHERINE: the people a planner today must decide for. */
export const RESIDUAL_HER2_HR_POSITIVE_AFTER_TDM1: Situation = {
  ...RESIDUAL_HER2, hormoneReceptor: ["positive"], phase: ["extended-adjuvant"], adjuvantHer2Therapy: ["trastuzumab-emtansine"],
};

/**
 * Residual disease treated with trastuzumab alone, with no pertuzumab, before surgery and trastuzumab after it: the
 * control arm's outlook, the baseline a planning model applies a hazard ratio to. Scoped to a single neoadjuvant
 * HER2-directed drug because the only cohort that measured it (Symmans H+T/FEC) gave trastuzumab without pertuzumab;
 * what the same classes carry after dual blockade is not measured in it.
 */
export const RESIDUAL_HER2_ON_TRASTUZUMAB: Situation = { ...RESIDUAL_HER2, neoadjuvantHer2Therapy: ["single"], adjuvantHer2Therapy: ["trastuzumab"] };
