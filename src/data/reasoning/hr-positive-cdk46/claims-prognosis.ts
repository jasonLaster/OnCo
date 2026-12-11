import type { ClaimInput } from "@/lib/reasoning/argument";
import { RESIDUAL_AFTER_NAC } from "./situations";

/**
 * What the residual tumour says about the outlook in hormone-receptor-positive disease, and what the control arms of
 * the residual-disease trials show about the risk a CDK4/6 inhibitor is added to. Hazard ratios from different models
 * are not mutually adjusted.
 */
const INCLUDES_PCR = "The model counts complete responses as RCB 0, so part of the gradient is complete response against residual disease.";

export const prognosisClaims: ClaimInput[] = [
  {
    id: "hrpos-rcb-prognosis",
    statement: "In hormone-receptor-positive, HER2-negative disease, residual cancer burden separates the outlook less sharply than in triple-negative disease: 10-year relapse-free survival was 97% for RCB-I, 74% for RCB-II and 52% for RCB-III in the Symmans series (83% after a complete response), and each unit of RCB index carried an event-free survival hazard ratio of 1.52 (95% CI 1.36 to 1.69) in Yau's pooled analysis.",
    kind: "prognosis",
    situation: RESIDUAL_AFTER_NAC,
    evidence: [
      { result: "symmans-rfs-10y-by-rcb-class-hr-positive", direction: "supports", inference: "prognostic-association",
        applicability: { phase: "Followed from diagnosis, before neoadjuvant T/FAC.", pathologicResponse: "Rates are given by class, complete response included." } },
      { result: "yau-efs-hr-per-rcb-unit-hr-positive-adjusted", direction: "supports", inference: "prognostic-association",
        applicability: { phase: "Clock from the start of neoadjuvant treatment.", pathologicResponse: INCLUDES_PCR },
        overlapNote: "Symmans reported 10-year relapse-free survival by RCB class in the MD Anderson T/FAC series. Yau pooled 12 cohorts, including MD Anderson patients from that series, to estimate the adjusted event-free survival hazard ratio per unit of continuous RCB. The estimates answer different questions and share patients, so they cannot count as independent confirmation." },
    ],
  },
  {
    id: "hrpos-residual-after-nac-control-risk",
    statement: "Patients who had chemotherapy before surgery carried more early risk: in monarchE's endocrine-therapy-alone arm, 19% of the neoadjuvant group had an invasive event by 2 years against 11% of the whole arm, and in PENELOPE-B's placebo arm 6-year overall survival was 80.3%.",
    kind: "prognosis",
    situation: RESIDUAL_AFTER_NAC,
    evidence: [
      { result: "monarche-idfs-2y-event-nac-vs-itt-control", direction: "supports", inference: "prognostic-association",
        applicability: {
          pathologicResponse: "Includes all patients in monarchE's neoadjuvant-chemotherapy stratum; 1.6% had no residual invasive cancer in the breast.",
          analysis: "Exploratory comparison reported in the discussion of the 19-month neoadjuvant analysis.",
        } },
      { result: "penelope-b-os-6y-itt-2025", direction: "supports", inference: "rate-description", applicability: {} },
    ],
  },
];
