import type { ClaimInput } from "@/lib/reasoning/argument";
import { RESIDUAL_HER2_HR_POSITIVE_AFTER_TDM1, RESIDUAL_HER2_HR_POSITIVE_AFTER_TRASTUZUMAB } from "./situations";

/**
 * Neratinib for a year after adjuvant trastuzumab: ExteNET, at its 5-year analysis (2017), its final survival analysis
 * (2023) and the descriptive hormone receptor-positive analysis (2021) that holds the only residual-disease estimate.
 * ExteNET enrolled 2009 to 2011, before T-DM1 was given after surgery, so every estimate is after trastuzumab.
 */
const WHOLE_TRIAL_HR = "The whole trial, hormone receptor-positive and hormone receptor-negative.";
const WHOLE_TRIAL_RESPONSE = "The whole trial, enrolled after neoadjuvant or adjuvant chemotherapy; in the hormone receptor-positive group treated within a year of trastuzumab, 354 of 1,334 had neoadjuvant therapy and 295 had residual disease.";
const NEOADJUVANT_HER2 = "ExteNET's abstracts do not say whether trastuzumab was given before surgery as well as after it.";
const SUBSET = "A subset of a subset (hormone receptor-positive, started within a year of trastuzumab, residual disease after neoadjuvant therapy) that the paper calls descriptive; residual disease was not a stratification factor.";
const SAME_TRIAL = "Patients of the same trial: the residual-disease subset lies inside the whole-trial estimate.";

export const neratinibClaims: ClaimInput[] = [
  {
    id: "her2-neratinib-after-trastuzumab",
    statement: "In hormone receptor-positive residual disease after a year of trastuzumab, neratinib's estimate comes from a descriptive subset of 295 ExteNET patients (invasive disease-free survival hazard ratio 0.60, 95% CI 0.33 to 1.07, 7.4 points at 5 years; overall survival hazard ratio 0.47, 95% CI 0.23 to 0.92, 9.1 points at 8 years), while across the trial neratinib lowered invasive events (hazard ratio 0.73, 95% CI 0.57 to 0.92) and did not change survival (0.95, 95% CI 0.75 to 1.21).",
    kind: "effect",
    situation: RESIDUAL_HER2_HR_POSITIVE_AFTER_TRASTUZUMAB,
    intervention: ["neratinib"],
    evidence: [
      { result: "extenet-idfs-hr-hrpos-1y-residual", direction: "supports", inference: "randomized-subgroup",
        applicability: { neoadjuvantHer2Therapy: NEOADJUVANT_HER2, subgroup: SUBSET,
          imprecise: "The interval reaches 1.07 in 295 patients; the 7.4-point gain is not distinguished from none." } },
      { result: "extenet-os-hr-hrpos-1y-residual", direction: "supports", inference: "randomized-subgroup",
        applicability: { neoadjuvantHer2Therapy: NEOADJUVANT_HER2, subgroup: SUBSET }, overlapNote: SAME_TRIAL },
      { result: "extenet-idfs-hr-itt-5y", direction: "supports", inference: "randomized-comparison",
        applicability: { hormoneReceptor: WHOLE_TRIAL_HR, pathologicResponse: WHOLE_TRIAL_RESPONSE, neoadjuvantHer2Therapy: NEOADJUVANT_HER2 }, overlapNote: SAME_TRIAL },
      { result: "extenet-os-hr-itt", direction: "supports", inference: "randomized-comparison",
        applicability: { hormoneReceptor: WHOLE_TRIAL_HR, pathologicResponse: WHOLE_TRIAL_RESPONSE, neoadjuvantHer2Therapy: NEOADJUVANT_HER2,
          imprecise: "The claim states this as no survival difference across the trial; the interval spans 0.75 to 1.21." },
        overlapNote: SAME_TRIAL },
    ],
  },
  {
    id: "her2-neratinib-os-residual-and-whole-trial",
    statement: "Neratinib's survival estimate in residual disease is a descriptive subset of 295 ExteNET patients (overall survival hazard ratio 0.47, 95% CI 0.23 to 0.92), while across the whole trial 8-year overall survival was 90.1% with neratinib and 90.2% with placebo (hazard ratio 0.95, 95% CI 0.75 to 1.21).",
    kind: "effect",
    situation: RESIDUAL_HER2_HR_POSITIVE_AFTER_TRASTUZUMAB,
    outcome: { endpoint: "overall-survival" },
    intervention: ["neratinib"],
    evidence: [
      { result: "extenet-os-hr-hrpos-1y-residual", direction: "supports", inference: "randomized-subgroup",
        applicability: { neoadjuvantHer2Therapy: NEOADJUVANT_HER2, subgroup: SUBSET } },
      { result: "extenet-os-hr-itt", direction: "disputes", inference: "randomized-comparison",
        applicability: { hormoneReceptor: WHOLE_TRIAL_HR, pathologicResponse: WHOLE_TRIAL_RESPONSE, neoadjuvantHer2Therapy: NEOADJUVANT_HER2 },
        overlapNote: SAME_TRIAL },
    ],
  },
  {
    id: "her2-neratinib-after-tdm1",
    statement: "After T-DM1, neratinib's benefit is borrowed from ExteNET, whose patients had trastuzumab after surgery, and in residual disease its invasive disease-free survival estimate (hazard ratio 0.60) does not exclude no effect.",
    kind: "translation",
    situation: RESIDUAL_HER2_HR_POSITIVE_AFTER_TDM1,
    intervention: ["neratinib"],
    premises: ["her2-neratinib-after-trastuzumab", "her2-no-rct-neratinib-after-adc"],
    assumptions: [{
      id: "ratio-holds-after-tdm1", kind: "effect-homogeneity",
      statement: "ExteNET's relative effect holds when the adjuvant HER2 treatment before neratinib was T-DM1 rather than trastuzumab. ExteNET enrolled from July 2009 to October 2011, before KATHERINE reported, so no patient had T-DM1.",
      from: ["her2-neratinib-after-trastuzumab"],
      bridges: ["adjuvantHer2Therapy"], carries: "relative-effect", failsTo: "no-effect",
      untestedPer: "her2-no-rct-neratinib-after-adc",
    }],
  },
  {
    id: "her2-neratinib-diarrhoea",
    statement: "Without diarrhoea prophylaxis, 40% had grade 3 diarrhoea on neratinib against 2% on placebo.",
    kind: "safety",
    situation: RESIDUAL_HER2_HR_POSITIVE_AFTER_TRASTUZUMAB,
    intervention: ["neratinib"],
    evidence: [
      { result: "extenet-grade3-diarrhoea", direction: "supports", inference: "randomized-comparison",
        applicability: { hormoneReceptor: WHOLE_TRIAL_HR, pathologicResponse: WHOLE_TRIAL_RESPONSE, neoadjuvantHer2Therapy: NEOADJUVANT_HER2 } },
    ],
  },
];
