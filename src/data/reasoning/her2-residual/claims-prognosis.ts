import type { ClaimInput } from "@/lib/reasoning/argument";
import { RESIDUAL_HER2, RESIDUAL_HER2_ON_TRASTUZUMAB } from "./situations";

/**
 * What the residual tumour says about the outlook in HER2-positive disease. Both sources count complete responses
 * and start the clock before surgery, and neither cohort had T-DM1; their outlook is the trastuzumab era's, the
 * baseline a planning model applies KATHERINE's hazard ratio to. Symmans's per-unit hazard ratio comes from a model
 * that also holds pCR; Yau's from a model adjusted for age, T category, nodes and grade. Neither is adjusted for the
 * other, and the two cohorts share MD Anderson patients.
 */
const PHASE_SYMMANS = "Followed from diagnosis, before neoadjuvant trastuzumab with paclitaxel and FEC.";
const PHASE_YAU = "Clock from the start of neoadjuvant treatment.";
const INCLUDES_PCR = "The cohort includes complete responses (RCB 0); the rates are given by class, and the per-unit models include them.";
const SAME_COHORT = "Another estimate from the same 203 patients.";

export const prognosisClaims: ClaimInput[] = [
  {
    id: "her2-rcb-separates-outcome-on-trastuzumab",
    statement: "With trastuzumab alone, without pertuzumab, residual cancer burden separated HER2-positive outcomes: 10-year relapse-free survival was 77% for RCB-I, 47% for RCB-II and 21% for RCB-III in the Symmans H+T/FEC cohort (at 5 years 81%, 74% and 21%), and each unit of RCB index carried a relapse hazard ratio of 1.80 (95% CI 1.26 to 2.59).",
    kind: "prognosis",
    situation: RESIDUAL_HER2_ON_TRASTUZUMAB,
    evidence: [
      { result: "symmans-rfs-10y-by-rcb-class-her2-htfec", direction: "supports", inference: "prognostic-association",
        applicability: { phase: PHASE_SYMMANS, pathologicResponse: INCLUDES_PCR } },
      { result: "symmans-rfs-5y-by-rcb-class-her2-htfec", direction: "supports", inference: "prognostic-association",
        applicability: { phase: PHASE_SYMMANS, pathologicResponse: INCLUDES_PCR }, overlapNote: SAME_COHORT },
      { result: "symmans-rfs-hr-per-rcb-unit-her2-htfec", direction: "supports", inference: "prognostic-association",
        applicability: { phase: PHASE_SYMMANS, pathologicResponse: INCLUDES_PCR }, overlapNote: SAME_COHORT },
    ],
  },
  {
    id: "her2-rcb-prognostic-by-hormone-receptor",
    statement: "In a pooled analysis of HER2-positive patients given neoadjuvant HER2-targeted therapy, each unit of RCB score carried an event-free survival hazard ratio of 2.10 (95% CI 1.68 to 2.62) in hormone receptor-negative and 1.69 (95% CI 1.45 to 1.97) in hormone receptor-positive disease, adjusted for age, T category, nodes and grade; in hormone receptor-positive disease RCB-I fared like a complete response for 5 years and worse by 10 (event-free survival 83% against 91%).",
    kind: "prognosis",
    situation: RESIDUAL_HER2,
    evidence: [
      { result: "yau-efs-hr-per-rcb-unit-hrneg-her2pos-targeted-adjusted", direction: "supports", inference: "prognostic-association",
        applicability: { phase: PHASE_YAU, pathologicResponse: INCLUDES_PCR, analysis: "The HER2-targeted subsets were analysed post hoc." } },
      { result: "yau-efs-hr-per-rcb-unit-hrpos-her2pos-targeted-adjusted", direction: "supports", inference: "prognostic-association",
        applicability: { phase: PHASE_YAU, pathologicResponse: INCLUDES_PCR, analysis: "The HER2-targeted subsets were analysed post hoc." } },
      { result: "yau-efs-10y-rcb0-vs-rcb1-hrpos-her2pos-targeted", direction: "supports", inference: "prognostic-association",
        applicability: { phase: PHASE_YAU, pathologicResponse: "Compares RCB-I with complete responses; of the claim's residual classes only RCB-I is in it.", analysis: "Post hoc, as the paper says." },
        overlapNote: "The same hormone receptor-positive patients as the per-unit estimate." },
    ],
  },
];
