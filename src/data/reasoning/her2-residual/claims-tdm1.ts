import type { ClaimInput } from "@/lib/reasoning/argument";
import { KADCYLA_DISCONTINUATION, KADCYLA_PERTUZUMAB } from "./quotes";
import { RESIDUAL_HER2, RESIDUAL_HER2_AFTER_DUAL } from "./situations";

/**
 * T-DM1 after surgery against trastuzumab: KATHERINE, read at its first analysis (2019), its final invasive
 * disease-free survival and second interim survival analysis (2025), and its exploratory subgroup paper (2021). The
 * hazard ratio of 2019 is superseded by that of 2025; each claim cites the latest and keeps the first for its
 * 3-year rate, which the later report does not repeat.
 */
const SAME_TRIAL = "Another estimate from the same randomized patients: it adds a time point or a data cut, not a second trial.";
const FIRST_CUT = "The interim analysis of 2019; the final analysis of 2025 reports the same comparison with longer follow-up.";

export const tdm1Claims: ClaimInput[] = [
  {
    id: "her2-tdm1-idfs-residual",
    statement: "For HER2-positive residual disease after neoadjuvant chemotherapy with trastuzumab, T-DM1 after surgery lowered the hazard of invasive disease or death against trastuzumab (KATHERINE final analysis hazard ratio 0.54, 95% CI 0.44 to 0.66; 7-year invasive disease-free survival 80.8% against 67.1%), as the first analysis had shown (0.50, 95% CI 0.39 to 0.64; 3-year 88.3% against 77.0%).",
    kind: "effect",
    situation: RESIDUAL_HER2,
    outcome: { endpoint: "invasive-disease-free-survival" },
    intervention: ["trastuzumab-emtansine"],
    comparator: ["trastuzumab"],
    evidence: [
      { result: "katherine-idfs-hr-itt-2025", direction: "supports", inference: "randomized-comparison" },
      { result: "katherine-idfs-7y-itt-2025", direction: "supports", inference: "randomized-comparison", overlapNote: SAME_TRIAL },
      { result: "katherine-idfs-hr-itt-2019", direction: "supports", inference: "randomized-comparison",
        applicability: { superseded: FIRST_CUT, immature: FIRST_CUT }, overlapNote: SAME_TRIAL },
      { result: "katherine-idfs-3y-itt-2019", direction: "supports", inference: "randomized-comparison",
        applicability: { immature: "A 3-year rate at the interim analysis; the 2025 report gives 7-year rates and does not repeat the 3-year figure." }, overlapNote: SAME_TRIAL },
    ],
  },
  {
    id: "her2-tdm1-os-residual",
    statement: "In KATHERINE (residual HER2-positive early breast cancer), adjuvant T-DM1 lowered the hazard of death versus trastuzumab (hazard ratio 0.66, 95% CI 0.51 to 0.87; 7-year overall survival 89.1% versus 84.4%) at the second interim analysis of overall survival, after a median follow-up of 8.4 years.",
    kind: "effect",
    situation: RESIDUAL_HER2,
    outcome: { endpoint: "overall-survival" },
    intervention: ["trastuzumab-emtansine"],
    comparator: ["trastuzumab"],
    evidence: [
      { result: "katherine-os-hr-itt-2025", direction: "supports", inference: "randomized-comparison",
        applicability: { immature: "The second interim analysis of overall survival, which crossed its boundary (P = 0.003); no final survival analysis has been read." } },
      { result: "katherine-os-7y-itt-2025", direction: "supports", inference: "randomized-comparison",
        applicability: { immature: "Rates from the same interim survival analysis." }, overlapNote: SAME_TRIAL },
    ],
  },
  {
    id: "her2-tdm1-effect-after-dual-blockade",
    statement: "After neoadjuvant trastuzumab with pertuzumab, the case for T-DM1 rests on KATHERINE, in which about one in five had a second HER2 agent before surgery (94% of them pertuzumab) and whose estimate for that group OnCo has not read, and on one observational cohort that found fewer invasive events with T-DM1 than with trastuzumab plus pertuzumab (adjusted hazard ratio 0.17, 95% CI 0.04 to 0.75; 2 events against 19).",
    kind: "effect",
    situation: RESIDUAL_HER2_AFTER_DUAL,
    outcome: { endpoint: "invasive-disease-free-survival" },
    intervention: ["trastuzumab-emtansine"],
    comparator: ["trastuzumab"],
    premises: ["her2-no-rct-tdm1-vs-dual-adjuvant-blockade"],
    evidence: [
      { result: "katherine-idfs-hr-itt-2025", direction: "supports", inference: "randomized-comparison",
        applicability: { neoadjuvantHer2Therapy: "The whole trial: the US label says 20% had another HER2-targeted agent with trastuzumab before surgery, 94% of them pertuzumab. The estimate for that stratum is in the trial report's subgroup figure, which OnCo has not read." } },
      { quote: KADCYLA_PERTUZUMAB, direction: "supports", inference: "regulatory" },
      { result: "jia-idfs-hr-tdm1-vs-hp-residual-adjusted", direction: "supports", inference: "observational-comparison",
        applicability: { comparator: "Compared with adjuvant trastuzumab plus pertuzumab, the usual alternative after dual blockade, not with trastuzumab alone.",
          confounded: "Treatment was chosen, not assigned; the multivariable Cox model and the authors' weighting and matching sensitivity analyses adjust only for what was recorded, and there were 21 events in all." } },
    ],
  },
  {
    id: "her2-tdm1-consistent-by-neoadjuvant-chemotherapy",
    statement: "KATHERINE's benefit from T-DM1 held whether the neoadjuvant chemotherapy contained an anthracycline (hazard ratio 0.51, 95% CI 0.38 to 0.67) or not (0.43, 95% CI 0.22 to 0.82), in exploratory analyses.",
    kind: "effect",
    situation: RESIDUAL_HER2,
    outcome: { endpoint: "invasive-disease-free-survival" },
    intervention: ["trastuzumab-emtansine"],
    comparator: ["trastuzumab"],
    evidence: [
      { result: "katherine-idfs-hr-anthracycline-nact", direction: "supports", inference: "randomized-subgroup",
        applicability: { subgroup: "Split by the chemotherapy given before randomization; the paper does not say the split was planned.", analysis: "The authors call these additional exploratory analyses." } },
      { result: "katherine-idfs-hr-non-anthracycline-nact", direction: "supports", inference: "randomized-subgroup",
        applicability: { subgroup: "Split by the chemotherapy given before randomization; the paper does not say the split was planned.", analysis: "The authors call these additional exploratory analyses." } },
    ],
  },
  {
    id: "her2-tdm1-toxicity",
    statement: "T-DM1 brought more grade 3 or higher adverse events than trastuzumab (26.1% against 15.7%), 18% stopped it for an adverse reaction against 2.1% who stopped trastuzumab, and after neoadjuvant platinum grade 3 to 4 thrombocytopenia on T-DM1 was 13.5% against 3.8% without platinum.",
    kind: "safety",
    situation: RESIDUAL_HER2,
    intervention: ["trastuzumab-emtansine"],
    comparator: ["trastuzumab"],
    evidence: [
      { result: "katherine-grade3-ae-2025", direction: "supports", inference: "randomized-comparison" },
      { quote: KADCYLA_DISCONTINUATION, direction: "supports", inference: "regulatory" },
      { result: "katherine-tdm1-grade3-4-thrombocytopenia-by-prior-platinum", direction: "supports", inference: "observational-comparison",
        applicability: { comparator: "Within the T-DM1 arm, by platinum given before surgery; not against trastuzumab.", analysis: "Exploratory." },
        overlapNote: "The T-DM1 arm of the same trial, split by neoadjuvant platinum: it adds who is at risk of low platelets, not a second estimate of toxicity." },
    ],
  },
  {
    id: "her2-tdm1-cns-first-site",
    statement: "The brain was the site of first recurrence more often with T-DM1 than with trastuzumab (5.9% against 4.3%), while the overall risk of a brain recurrence did not differ, in an exploratory analysis.",
    kind: "rate",
    situation: RESIDUAL_HER2,
    intervention: ["trastuzumab-emtansine"],
    comparator: ["trastuzumab"],
    evidence: [
      { result: "katherine-cns-first-recurrence", direction: "supports", inference: "randomized-comparison",
        applicability: { analysis: "Exploratory. The abstract does not say whether the percentages are of all patients or of those who had a recurrence." } },
    ],
  },
];
