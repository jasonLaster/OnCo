import type { Situation } from "@/lib/reasoning/situation";

/**
 * Every situation is breast cancer narrowed by receptor status, so that a trial of HER2-negative disease shows as broader
 * than a triple-negative claim rather than as another cancer.
 *
 * The people this slice speaks for, and the narrower groups within them that claims single out. Every claim's
 * situation starts from RESIDUAL_AFTER_IO; a result measured in anyone else shows up as an applicability gap.
 */
const RESIDUAL: Situation["pathologicResponse"] = ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"];

/** Stage II-III triple-negative disease with invasive cancer left at surgery after neoadjuvant chemotherapy with pembrolizumab. */
export const RESIDUAL_AFTER_IO: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  clinicalStage: ["II", "III"],
  phase: ["post-neoadjuvant"],
  pathologicResponse: RESIDUAL,
  neoadjuvantImmunotherapy: ["given"],
};

export const RCB_II_AFTER_IO: Situation = { ...RESIDUAL_AFTER_IO, pathologicResponse: ["rcb-ii"] };
export const RESIDUAL_AFTER_IO_NO_BRCA: Situation = { ...RESIDUAL_AFTER_IO, germlineBrca: ["no-variant"] };
export const RESIDUAL_AFTER_IO_BRCA: Situation = { ...RESIDUAL_AFTER_IO, germlineBrca: ["pathogenic-variant"] };
/** The same people, without the condition on neoadjuvant immunotherapy: for statements about the course before surgery. */
export const STAGE_II_III_TNBC: Situation = { cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["II", "III"], phase: ["neoadjuvant"] };

/** The same people had their neoadjuvant course been chemotherapy alone: the population of every pre-immunotherapy adjuvant trial. */
export const RESIDUAL_WITHOUT_IO: Situation = { ...RESIDUAL_AFTER_IO, neoadjuvantImmunotherapy: ["not-given"] };
export const RESIDUAL_WITHOUT_IO_BRCA: Situation = { ...RESIDUAL_WITHOUT_IO, germlineBrca: ["pathogenic-variant"] };
export const METASTATIC_TNBC: Situation = { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["metastatic-first-line", "metastatic-later-line"] };

/** People with a complete response (RCB-0) at surgery after neoadjuvant chemotherapy with pembrolizumab. */
export const PCR_AFTER_IO: Situation = { ...RESIDUAL_AFTER_IO, pathologicResponse: ["pcr"] };
export const PCR_AFTER_IO_BRCA: Situation = { ...PCR_AFTER_IO, germlineBrca: ["pathogenic-variant"] };
/** Triple-negative disease treated before surgery, whatever the stage and whatever the response: the group the neoadjuvant trials randomized. */
export const NEOADJUVANT_TNBC: Situation = { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["neoadjuvant"] };
/** Early triple-negative disease given capecitabine after surgery or after neoadjuvant chemotherapy, before neoadjuvant immunotherapy was standard. */
export const EARLY_TNBC_CAPECITABINE_ERA: Situation = { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["adjuvant-after-primary-surgery", "post-neoadjuvant"], neoadjuvantImmunotherapy: ["not-given"] };
