import type { ClaimInput } from "@/lib/reasoning/argument";
import { MEL_ADVANCED_FIRST, MEL_ADVANCED_FIRST_BRAF } from "./situations";

/**
 * First-line immunotherapy for unresectable or metastatic melanoma: CheckMate 067 (nivolumab plus ipilimumab,
 * nivolumab, ipilimumab; final 10-year report) and RELATIVITY-047 (nivolumab plus relatlimab against nivolumab; read at
 * four cuts). CheckMate 067 was powered against ipilimumab only; its comparison of the combination with nivolumab alone
 * is descriptive, and that is the comparison a reader choosing a first treatment needs.
 */
const CM067_PRIMARY = "Only ocular melanoma was excluded (registry NCT01844505), so mucosal melanoma was eligible.";
const REL_PRIMARY = "Only uveal melanoma was excluded (registry NCT03470922), so mucosal melanoma was eligible.";
const SAME_TRIAL = "Another estimate from the same randomized patients: a later cut, a median or a landmark rate, not a second trial.";

export const metastaticClaims: ClaimInput[] = [
  {
    id: "mel-nivo-ipi-os-vs-ipi",
    statement: "For untreated unresectable stage III or IV melanoma, nivolumab plus ipilimumab lengthened survival against ipilimumab at CheckMate-067's final analysis (hazard ratio for death 0.53, 95% CI 0.44 to 0.65; median 71.9 against 19.9 months; 10-year overall survival 43% against 19%).",
    kind: "effect",
    situation: MEL_ADVANCED_FIRST,
    outcome: { endpoint: "overall-survival" },
    intervention: ["ipilimumab", "nivolumab"],
    comparator: ["ipilimumab"],
    evidence: [
      { result: "checkmate-067-os-hr-nivo-ipi-vs-ipi-10y", direction: "supports", inference: "randomized-comparison", applicability: { melanomaPrimary: CM067_PRIMARY } },
      { result: "checkmate-067-os-10y", direction: "supports", inference: "randomized-comparison", overlapNote: SAME_TRIAL, applicability: { melanomaPrimary: CM067_PRIMARY } },
      { result: "checkmate-067-os-median-10y", direction: "supports", inference: "randomized-comparison", overlapNote: SAME_TRIAL, applicability: { melanomaPrimary: CM067_PRIMARY } },
      { result: "checkmate-067-os-median-6-5y", direction: "supports", inference: "randomized-comparison", overlapNote: SAME_TRIAL,
        applicability: { superseded: "The 6.5-year median (72.1 months), replaced by the final 10-year analysis.", melanomaPrimary: CM067_PRIMARY } },
      { result: "checkmate-067-os-median-5y", direction: "supports", inference: "randomized-comparison", overlapNote: SAME_TRIAL,
        applicability: { superseded: "The 5-year analysis, at which the combination's median had not been reached.", melanomaPrimary: CM067_PRIMARY } },
    ],
  },
  {
    id: "mel-nivo-ipi-vs-nivo",
    statement: "Against nivolumab alone, nivolumab plus ipilimumab has not been shown to lengthen survival: CheckMate-067 was not powered for that comparison, and its descriptive hazard ratio for death after 10 years was 0.85 (95% CI 0.69 to 1.05), with 43% against 37% alive at 10 years.",
    kind: "effect",
    situation: MEL_ADVANCED_FIRST,
    outcome: { endpoint: "overall-survival" },
    intervention: ["ipilimumab", "nivolumab"],
    comparator: ["nivolumab"],
    evidence: [
      { result: "checkmate-067-os-hr-nivo-ipi-vs-nivo-10y", direction: "supports", inference: "randomized-comparison",
        applicability: { imprecise: "The interval includes no difference; the claim states that a survival gain was not shown.", analysis: "Descriptive: the trial was not designed or powered to compare the two nivolumab arms.", melanomaPrimary: CM067_PRIMARY } },
      { result: "checkmate-067-os-10y", direction: "supports", inference: "randomized-comparison", overlapNote: SAME_TRIAL,
        applicability: { comparator: "The three-arm rates, bound to the comparison with ipilimumab; the claim reads the nivolumab arm's 37% from the same sentence.", melanomaPrimary: CM067_PRIMARY } },
    ],
  },
  {
    id: "mel-nivo-ipi-vs-nivo-braf-mutant",
    statement: "In BRAF-mutant melanoma, 6.5-year overall survival in CheckMate-067 was 57% with nivolumab plus ipilimumab against 43% with nivolumab alone, a descriptive comparison within a stratification factor.",
    kind: "effect",
    situation: MEL_ADVANCED_FIRST_BRAF,
    outcome: { endpoint: "overall-survival" },
    intervention: ["ipilimumab", "nivolumab"],
    comparator: ["nivolumab"],
    evidence: [
      { result: "checkmate-067-os-6-5y-braf-mutant", direction: "supports", inference: "randomized-subgroup",
        applicability: { subgroup: "BRAF status was a stratification factor, so the arms are randomized within it; the 6.5-year abstract does not call the rates prespecified, and the 10-year report says its subgroup forest plots were.", analysis: "No interval or test is given for the two nivolumab arms; the rates are descriptive.", melanomaPrimary: CM067_PRIMARY } },
    ],
  },
  {
    id: "mel-nivo-ipi-toxicity",
    statement: "Treatment-related adverse events of grade 3 or 4 occurred in 55.0% with nivolumab plus ipilimumab against 16.3% with nivolumab and 27.3% with ipilimumab at CheckMate-067's first analysis.",
    kind: "safety",
    situation: MEL_ADVANCED_FIRST,
    intervention: ["ipilimumab", "nivolumab"],
    comparator: ["nivolumab"],
    evidence: [
      { result: "checkmate-067-grade3-4-trae-2015", direction: "supports", inference: "randomized-comparison",
        applicability: { immature: "The first analysis; the 10-year report says no new safety signals were observed since the 5-year analysis, and OnCo has not read a later grade 3 or 4 rate.", melanomaPrimary: CM067_PRIMARY } },
    ],
  },
  {
    id: "mel-relatlimab-pfs",
    statement: "Nivolumab plus relatlimab lengthened progression-free survival against nivolumab alone in untreated advanced melanoma (RELATIVITY-047 5-year analysis hazard ratio 0.77, 95% CI 0.65 to 0.92; primary analysis 0.75, 95% CI 0.62 to 0.92).",
    kind: "effect",
    situation: MEL_ADVANCED_FIRST,
    outcome: { endpoint: "progression-free-survival" },
    intervention: ["relatlimab-nivolumab"],
    comparator: ["nivolumab"],
    evidence: [
      { result: "relativity-047-pfs-hr-5y", direction: "supports", inference: "randomized-comparison", applicability: { melanomaPrimary: REL_PRIMARY } },
      { result: "relativity-047-pfs-hr-3y", direction: "supports", inference: "randomized-comparison", overlapNote: SAME_TRIAL,
        applicability: { superseded: "The 3-year cut, replaced by the 5-year analysis.", melanomaPrimary: REL_PRIMARY } },
      { result: "relativity-047-pfs-hr-2023", direction: "supports", inference: "randomized-comparison", overlapNote: SAME_TRIAL,
        applicability: { superseded: "The 2023 cut at a median follow-up of 19.3 months, replaced by the 3-year and 5-year analyses.", melanomaPrimary: REL_PRIMARY } },
      { result: "relativity-047-pfs-hr-2022", direction: "supports", inference: "randomized-comparison", overlapNote: SAME_TRIAL,
        applicability: { superseded: "The primary analysis, the one formally tested (P = 0.006).", melanomaPrimary: REL_PRIMARY } },
    ],
  },
  {
    id: "mel-relatlimab-os",
    statement: "RELATIVITY-047's formal test of overall survival missed its threshold (hazard ratio 0.80, 95% CI 0.64 to 1.01; P=0.059 against P≤0.043); later descriptive cuts gave 0.80 (95% CI 0.66 to 0.99) at 3 years, with 54.6% against 48.0% alive, and 0.78 (95% CI 0.64 to 0.95) at 5 years.",
    kind: "effect",
    situation: MEL_ADVANCED_FIRST,
    outcome: { endpoint: "overall-survival" },
    intervention: ["relatlimab-nivolumab"],
    comparator: ["nivolumab"],
    evidence: [
      { result: "relativity-047-os-hr-5y", direction: "supports", inference: "randomized-comparison",
        applicability: { analysis: "A prespecified 5-year analysis after the hierarchical test had been spent; the interval is not a test.", melanomaPrimary: REL_PRIMARY } },
      { result: "relativity-047-os-hr-3y", direction: "supports", inference: "randomized-comparison", overlapNote: SAME_TRIAL,
        applicability: { superseded: "The 3-year descriptive cut.", melanomaPrimary: REL_PRIMARY } },
      { result: "relativity-047-os-3y", direction: "supports", inference: "randomized-comparison", overlapNote: SAME_TRIAL, applicability: { melanomaPrimary: REL_PRIMARY } },
      { result: "relativity-047-os-hr-2023", direction: "supports", inference: "randomized-comparison", overlapNote: SAME_TRIAL,
        applicability: { superseded: "The analysis at which overall survival was formally tested; later cuts are descriptive.", imprecise: "The tested interval includes no effect, and P = 0.059 missed the threshold of 0.043; the claim says so.", melanomaPrimary: REL_PRIMARY } },
    ],
  },
  {
    id: "mel-relatlimab-toxicity",
    statement: "Grade 3 or 4 treatment-related adverse events occurred in 21.1% with nivolumab plus relatlimab against 11.1% with nivolumab in RELATIVITY-047.",
    kind: "safety",
    situation: MEL_ADVANCED_FIRST,
    intervention: ["relatlimab-nivolumab"],
    comparator: ["nivolumab"],
    evidence: [{ result: "relativity-047-grade3-4-trae-2023", direction: "supports", inference: "randomized-comparison", applicability: { melanomaPrimary: REL_PRIMARY } }],
  },
  {
    id: "mel-relatlimab-vs-ipi-nivo-cross-trial",
    statement: "Whether nivolumab plus relatlimab matches nivolumab plus ipilimumab rests on two trials that share a nivolumab arm, not on a comparison between them: each added drug was measured against nivolumab alone, in different trials, with different eligibility and follow-up.",
    kind: "translation",
    situation: MEL_ADVANCED_FIRST,
    intervention: ["relatlimab-nivolumab"],
    comparator: ["ipilimumab", "nivolumab"],
    premises: ["mel-relatlimab-os", "mel-nivo-ipi-vs-nivo", "mel-no-rct-relatlimab-vs-ipi-nivo"],
    assumption: "That nivolumab alone did the same in CheckMate 067 and RELATIVITY-047, so each trial's difference from it can be set beside the other's. The trials enrolled years apart, RELATIVITY-047 gave nivolumab at a fixed dose every 4 weeks, and only RELATIVITY-047 excluded uveal melanoma explicitly in the sources read.",
  },
];
