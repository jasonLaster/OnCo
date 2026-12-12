import type { ClaimInput } from "@/lib/reasoning/argument";
import { MEL_II_RESECTED, MEL_III_RESECTED, MEL_III_RESECTED_BRAF } from "./situations";

/**
 * The stage III trials after complete resection are KEYNOTE-054 (pembrolizumab against placebo),
 * CheckMate 238 (nivolumab against ipilimumab, stage IIIB to IV) and COMBI-AD (dabrafenib plus trametinib against
 * placebo, BRAF V600). These trials randomized after surgery and admitted nodes found only in a sentinel biopsy, so
 * they speak for MEL_III_RESECTED, not for the macroscopic stage III that NADINA and S1801 enrolled. Each claim cites
 * the latest data cut and keeps the first for the record.
 */
const CUTANEOUS_ONLY = "Cutaneous melanoma only; melanoma of unknown primary was not named in the eligibility the abstract gives.";
const CM238_STAGE = "Stage IIIB, IIIC and resected stage IV; the abstracts give no stage III estimate.";
const CM238_PRIMARY = "Only ocular or uveal melanoma was excluded (registry NCT02388906), so mucosal melanoma was eligible.";
const SAME_TRIAL = "Another estimate from the same randomized patients: a later cut or a landmark rate, not a second trial.";

export const adjuvantClaims: ClaimInput[] = [
  // KEYNOTE-716 has graded results in the Wave 9 backfill. CheckMate 76K has a paper record only.
  // Keep the guideline evidence separate from graded estimates and from the stage III CheckMate 238 trial.
  {
    id: "mel-ii-nivolumab-guidance", kind: "practice", situation: MEL_II_RESECTED, intervention: ["nivolumab"],
    statement: "The ESMO guideline reports better recurrence-free survival with adjuvant nivolumab than with placebo in CheckMate 76K after complete resection of stage IIB or IIC melanoma.",
    evidence: [{ direction: "supports", inference: "guideline", quote: {
      label: "ESMO cutaneous melanoma guideline, CheckMate 76K follow-up",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7618628/", checkedOn: "2026-12-12",
      text: "At a median follow-up of ~23 months, adjuvant nivolumab improved RFS versus placebo (HR 0.53, 95% CI 0.40-0.71).",
    } }],
  },
  {
    id: "mel-ii-survival-limit", kind: "practice", situation: MEL_II_RESECTED,
    statement: "The ESMO guideline reported that overall survival data were unavailable for both KEYNOTE-716 and CheckMate 76K at the time of its review.",
    evidence: [{ direction: "supports", inference: "guideline", quote: {
      label: "ESMO cutaneous melanoma guideline, adjuvant therapy in stage IIB and IIC",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7618628/", checkedOn: "2026-12-12",
      text: "Currently, no overall survival (OS) data are available from the KEYNOTE-716 and CheckMate 76K trials.",
    } }],
  },
  {
    id: "mel-adjuvant-pembrolizumab-rfs",
    statement: "After complete resection of stage III melanoma, a year of pembrolizumab lengthened recurrence-free survival against placebo (KEYNOTE-054 hazard ratio 0.63, 95% CI 0.53 to 0.74 at a median follow-up of 6.9 years; 7-year recurrence-free survival 50% against 36%), as the first analysis had shown (0.57, 98.4% CI 0.43 to 0.74).",
    kind: "effect",
    situation: MEL_III_RESECTED,
    outcome: { endpoint: "recurrence-free-survival" },
    intervention: ["pembrolizumab"],
    evidence: [
      { result: "keynote-054-rfs-hr-7y-2024", direction: "supports", inference: "randomized-comparison", applicability: { melanomaPrimary: CUTANEOUS_ONLY } },
      { result: "keynote-054-rfs-7y-2024", direction: "supports", inference: "randomized-comparison", overlapNote: SAME_TRIAL, applicability: { melanomaPrimary: CUTANEOUS_ONLY } },
      { result: "keynote-054-rfs-hr-2018", direction: "supports", inference: "randomized-comparison", overlapNote: SAME_TRIAL,
        applicability: { superseded: "The first analysis at a median follow-up of 15 months; the 7-year report gives the same comparison.", melanomaPrimary: CUTANEOUS_ONLY } },
    ],
  },
  {
    id: "mel-adjuvant-pembrolizumab-toxicity",
    statement: "Treatment-related adverse events of grades 3 to 5 occurred in 14.7% with adjuvant pembrolizumab against 3.4% with placebo in KEYNOTE-054.",
    kind: "safety",
    situation: MEL_III_RESECTED,
    intervention: ["pembrolizumab"],
    evidence: [{ result: "keynote-054-grade3-trae-2018", direction: "supports", inference: "randomized-comparison", applicability: { melanomaPrimary: CUTANEOUS_ONLY } }],
  },
  {
    id: "mel-adjuvant-nivolumab-vs-ipilimumab-rfs",
    statement: "After resection of stage IIIB to IV melanoma, a year of nivolumab lengthened recurrence-free survival against ipilimumab (CheckMate-238 hazard ratio 0.76, 95% CI 0.63 to 0.90 at a minimum follow-up of 107 months; 9-year recurrence-free survival 44% against 37%), an effect that has narrowed since the first analysis (0.65, 97.56% CI 0.51 to 0.83) and the 5-year one (0.72).",
    kind: "effect",
    situation: MEL_III_RESECTED,
    outcome: { endpoint: "recurrence-free-survival" },
    intervention: ["nivolumab"],
    comparator: ["ipilimumab"],
    evidence: [
      { result: "checkmate-238-rfs-hr-9y", direction: "supports", inference: "randomized-comparison", applicability: { clinicalStage: CM238_STAGE, melanomaPrimary: CM238_PRIMARY } },
      { result: "checkmate-238-rfs-9y", direction: "supports", inference: "randomized-comparison", overlapNote: SAME_TRIAL, applicability: { clinicalStage: CM238_STAGE, melanomaPrimary: CM238_PRIMARY } },
      { result: "checkmate-238-rfs-hr-5y-2023", direction: "supports", inference: "randomized-comparison", overlapNote: SAME_TRIAL,
        applicability: { superseded: "The 5-year analysis; the 9-year report gives the same comparison.", clinicalStage: CM238_STAGE, melanomaPrimary: CM238_PRIMARY } },
      { result: "checkmate-238-rfs-hr-2017", direction: "supports", inference: "randomized-comparison", overlapNote: SAME_TRIAL,
        applicability: { superseded: "The first analysis at a minimum follow-up of 18 months.", clinicalStage: CM238_STAGE, melanomaPrimary: CM238_PRIMARY } },
    ],
  },
  {
    id: "mel-adjuvant-nivolumab-vs-ipilimumab-os",
    statement: "CheckMate-238 found no clear difference in overall survival between adjuvant nivolumab and ipilimumab at 9 years (hazard ratio 0.88, 95.03% CI 0.69 to 1.11; 69% against 65% alive).",
    kind: "effect",
    situation: MEL_III_RESECTED,
    outcome: { endpoint: "overall-survival" },
    intervention: ["nivolumab"],
    comparator: ["ipilimumab"],
    evidence: [
      { result: "checkmate-238-os-hr-9y", direction: "supports", inference: "randomized-comparison",
        applicability: { imprecise: "The interval includes no difference; that is what the claim states.", clinicalStage: CM238_STAGE, melanomaPrimary: CM238_PRIMARY } },
      { result: "checkmate-238-os-9y", direction: "supports", inference: "randomized-comparison", overlapNote: SAME_TRIAL, applicability: { clinicalStage: CM238_STAGE, melanomaPrimary: CM238_PRIMARY } },
    ],
  },
  {
    id: "mel-adjuvant-nivolumab-toxicity",
    statement: "Treatment-related grade 3 or 4 adverse events occurred in 14.4% on adjuvant nivolumab against 45.9% on adjuvant ipilimumab in CheckMate-238.",
    kind: "safety",
    situation: MEL_III_RESECTED,
    intervention: ["nivolumab"],
    comparator: ["ipilimumab"],
    evidence: [{ result: "checkmate-238-grade3-4-trae-2017", direction: "supports", inference: "randomized-comparison", applicability: { clinicalStage: CM238_STAGE, melanomaPrimary: CM238_PRIMARY } }],
  },
  {
    id: "mel-adjuvant-dabrafenib-trametinib-rfs",
    statement: "After resection of BRAF V600-mutant stage III melanoma, a year of dabrafenib plus trametinib lengthened relapse-free survival against placebo (COMBI-AD final analysis hazard ratio 0.52, 95% CI 0.43 to 0.63; first analysis 0.47, 95% CI 0.39 to 0.58).",
    kind: "effect",
    situation: MEL_III_RESECTED_BRAF,
    outcome: { endpoint: "recurrence-free-survival" },
    intervention: ["dabrafenib", "trametinib"],
    evidence: [
      { result: "combi-ad-rfs-hr-final", direction: "supports", inference: "randomized-comparison", applicability: { melanomaPrimary: CUTANEOUS_ONLY } },
      { result: "combi-ad-rfs-hr-2017", direction: "supports", inference: "randomized-comparison", overlapNote: SAME_TRIAL,
        applicability: { superseded: "The first analysis at a median follow-up of 2.8 years.", melanomaPrimary: CUTANEOUS_ONLY } },
    ],
  },
  {
    id: "mel-adjuvant-dabrafenib-trametinib-os",
    statement: "COMBI-AD did not show that adjuvant dabrafenib plus trametinib lengthens life: the final hazard ratio for death was 0.80 (95% CI 0.62 to 1.01; P = 0.06), up from 0.57 at an interim analysis that had not crossed its boundary, with 0.75 (95% CI 0.58 to 0.96) in the prespecified BRAF V600E subgroup.",
    kind: "effect",
    situation: MEL_III_RESECTED_BRAF,
    outcome: { endpoint: "overall-survival" },
    intervention: ["dabrafenib", "trametinib"],
    evidence: [
      { result: "combi-ad-os-hr-final", direction: "supports", inference: "randomized-comparison",
        applicability: { imprecise: "The interval includes no effect; the claim states that survival benefit was not shown.", melanomaPrimary: CUTANEOUS_ONLY } },
      { result: "combi-ad-os-hr-2017", direction: "supports", inference: "randomized-comparison", overlapNote: SAME_TRIAL,
        applicability: { superseded: "The interim survival estimate of 2017, replaced by the final analysis.", immature: "Interim: P=0.0006 against a boundary of P=0.000019.", melanomaPrimary: CUTANEOUS_ONLY } },
      { result: "combi-ad-os-hr-v600e-final", direction: "supports", inference: "randomized-subgroup", overlapNote: "The V600E patients of the same trial, 792 of 870: not an independent estimate.",
        applicability: { melanomaPrimary: CUTANEOUS_ONLY } },
    ],
  },
];
