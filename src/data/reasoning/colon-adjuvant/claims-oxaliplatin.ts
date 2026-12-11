import type { ClaimInput } from "@/lib/reasoning/argument";
import { STAGE_II, STAGE_II_III, STAGE_II_III_OLDER, STAGE_III, STAGE_III_OLDER } from "./situations";

/**
 * Oxaliplatin added to a fluoropyrimidine: MOSAIC, and the ACCENT pooled analyses that include it. ACCENT pools MOSAIC
 * with NSABP C-07 and other trials; its estimates are not independent of MOSAIC's, and the notes say so because one
 * cohort cannot have two parents.
 */
const ADD = { intervention: ["oxaliplatin"], comparator: ["fluorouracil"] };
const MOSAIC_SUBGROUP = "A stage subgroup of MOSAIC; the paper does not state that it was prespecified.";
const ACCENT_HAS_MOSAIC = "ACCENT pools MOSAIC with NSABP C-07, so this estimate shares MOSAIC's patients.";

export const oxaliplatinClaims: ClaimInput[] = [
  {
    id: "colon-oxaliplatin-dfs-stage2-3",
    statement: "Adding oxaliplatin to fluorouracil and leucovorin improved disease-free survival in stage II and III colon cancer together in MOSAIC (hazard ratio 0.80, 95% CI 0.68 to 0.93; 5-year disease-free survival 73.3% against 67.4%), first reported at 3 years as 78.2% against 72.9% (hazard ratio 0.77).",
    kind: "effect",
    situation: STAGE_II_III,
    outcome: { endpoint: "disease-free-survival" },
    ...ADD,
    evidence: [
      { result: "mosaic-dfs-hr-itt-2009", direction: "supports", inference: "randomized-comparison", applicability: {} },
      { result: "mosaic-dfs-5y-itt-2009", direction: "supports", inference: "randomized-comparison", applicability: {},
        overlapNote: "The same patients' 5-year rates." },
      { result: "mosaic-dfs-3y-itt-2004", direction: "supports", inference: "randomized-comparison", applicability: {},
        overlapNote: "The first report of the same patients, cited because the card's figures come from it." },
      { result: "mosaic-dfs-hr-itt-2004", direction: "supports", inference: "randomized-comparison",
        applicability: { superseded: "The first report; the 2009 analysis replaces it." },
        overlapNote: "The first report of the same patients." },
      { result: "mosaic-dfs-hr-dmmr-2015", direction: "disputes", inference: "randomized-subgroup",
        applicability: { subgroup: "The MOSAIC update does not say whether the analysis by mismatch repair status was planned." },
        overlapNote: "The participants with mismatch repair deficiency are part of the same stage II and III population. Their disease-free survival interval includes no effect." },
    ],
  },
  {
    id: "colon-oxaliplatin-os-stage3",
    statement: "In stage III colon cancer, adding oxaliplatin improved overall survival: MOSAIC hazard ratio 0.80 at 6 years (95% CI 0.65 to 0.97; 72.9% against 68.7%) and 0.80 at 10 years (67.1% against 59.0%), and 0.82 (95% CI 0.73 to 0.92) with NSABP C-07 pooled in ACCENT.",
    kind: "effect",
    situation: STAGE_III,
    outcome: { endpoint: "overall-survival" },
    ...ADD,
    evidence: [
      { result: "mosaic-os-hr-stage3-2015", direction: "supports", inference: "randomized-subgroup", applicability: { subgroup: MOSAIC_SUBGROUP } },
      { result: "mosaic-os-10y-stage3-2015", direction: "supports", inference: "randomized-subgroup", applicability: { subgroup: MOSAIC_SUBGROUP },
        overlapNote: "The same patients' 10-year rates." },
      { result: "mosaic-os-6y-stage3-2009", direction: "supports", inference: "randomized-subgroup", applicability: { subgroup: MOSAIC_SUBGROUP },
        overlapNote: "The same patients at 6 years, the figure the card's row names." },
      { result: "mosaic-os-hr-stage3-2009", direction: "supports", inference: "randomized-subgroup",
        applicability: { subgroup: MOSAIC_SUBGROUP, superseded: "The 6-year estimate; the 10-year report replaces it." },
        overlapNote: "The same patients at 6 years." },
      { result: "accent-oxaliplatin-os-hr-stage3-2024", direction: "supports", inference: "randomized-comparison", applicability: {},
        overlapNote: ACCENT_HAS_MOSAIC },
    ],
  },
  {
    id: "colon-oxaliplatin-no-os-stage2",
    statement: "In stage II colon cancer, adding oxaliplatin did not improve overall survival: MOSAIC hazard ratio 1.00 at 10 years (78.4% with oxaliplatin against 79.5% without), and 1.03 (95% CI 0.82 to 1.29) with NSABP C-07 pooled in ACCENT; for high-risk stage II by current criteria the pooled hazard ratio was 0.86 (95% CI 0.63 to 1.18).",
    kind: "effect",
    situation: STAGE_II,
    outcome: { endpoint: "overall-survival" },
    ...ADD,
    evidence: [
      { result: "mosaic-os-hr-stage2-2015", direction: "supports", inference: "randomized-subgroup", applicability: { subgroup: MOSAIC_SUBGROUP } },
      { result: "mosaic-os-10y-stage2-2015", direction: "supports", inference: "randomized-subgroup", applicability: { subgroup: MOSAIC_SUBGROUP },
        overlapNote: "The same patients' 10-year rates." },
      { result: "accent-oxaliplatin-os-hr-stage2-2024", direction: "supports", inference: "randomized-comparison",
        applicability: { imprecise: "The interval includes no effect, which is what the claim states." },
        overlapNote: ACCENT_HAS_MOSAIC },
      { result: "accent-oxaliplatin-os-hr-high-risk-stage2-2024", direction: "disputes", inference: "randomized-subgroup",
        applicability: {
          subgroup: "High-risk stage II defined after the trials by the current clinicopathologic classification; not stated as prespecified." } },
    ],
  },
  {
    id: "colon-oxaliplatin-older",
    statement: "In people aged 70 or older with stage II or III colon cancer, adding oxaliplatin showed little benefit in ACCENT's pooled trials (disease-free survival hazard ratio 0.94, 95% CI 0.78 to 1.13; overall survival hazard ratio 1.04, 95% CI 0.85 to 1.27), although the test of interaction with age was not significant.",
    kind: "effect",
    situation: STAGE_II_III_OLDER,
    outcome: { endpoint: "overall-survival" },
    ...ADD,
    evidence: [
      { result: "accent-oxaliplatin-os-hr-age70-2013", direction: "supports", inference: "randomized-subgroup",
        applicability: { imprecise: "The interval includes no effect and a benefit of 15%; the claim is that no benefit is shown, not that none exists.",
          subgroup: "An age subgroup across three trials; not stated as prespecified." } },
      { result: "accent-oxaliplatin-dfs-hr-age70-2013", direction: "supports", inference: "randomized-subgroup",
        applicability: { endpoint: "Disease-free survival.", imprecise: "The interval includes no effect and a benefit.", subgroup: "An age subgroup; not stated as prespecified." },
        overlapNote: "The same patients' disease-free survival." },
      { result: "accent-oxaliplatin-age-interaction-os-2013", direction: "disputes", inference: "randomized-subgroup",
        applicability: { ageBand: "The interaction test spans all ages." } },
    ],
  },
  {
    id: "colon-older-prognosis-on-oxaliplatin",
    statement: "Among people given oxaliplatin-based adjuvant chemotherapy for stage III colon cancer in the ACCENT and IDEA trials, those aged 70 or older had a time to recurrence similar to younger people (hazard ratio 1.05, 95% CI 0.98 to 1.12).",
    kind: "prognosis",
    situation: STAGE_III,
    outcome: { endpoint: "time-to-recurrence" },
    intervention: ["oxaliplatin"],
    evidence: [
      { result: "accent-idea-ttr-hr-age70-2024", direction: "supports", inference: "prognostic-association", applicability: {} },
    ],
  },
  {
    id: "colon-capox-diarrhoea-older",
    statement: "With CAPOX, grade 3 or worse diarrhoea affected 14.2% of people aged 70 or older against 11.2% of younger people in the ACCENT and IDEA trials.",
    kind: "safety",
    situation: STAGE_III_OLDER,
    intervention: ["oxaliplatin", "capecitabine"],
    evidence: [
      { result: "accent-idea-grade3-diarrhoea-capox-by-age-2024", direction: "supports", inference: "observational-comparison",
        applicability: { ageBand: "The result compares people 70 or older with younger people; the claim states the older group's rate against it." } },
    ],
  },
  {
    id: "colon-oxaliplatin-neuropathy-persistence",
    statement: "In MOSAIC, grade 3 sensory neuropathy affected 12.4% of people given oxaliplatin during treatment, and grade 3 peripheral sensory neuropathy was 1.3% 12 months after treatment and 0.7% at 48 months.",
    kind: "safety",
    situation: STAGE_II_III,
    intervention: ["oxaliplatin", "fluorouracil"],
    evidence: [
      { result: "mosaic-grade3-neuropathy-on-treatment-2004", direction: "supports", inference: "rate-description", applicability: {} },
      { result: "mosaic-grade3-neuropathy-48m-2009", direction: "supports", inference: "rate-description", applicability: {},
        overlapNote: "The same patients followed after treatment." },
    ],
  },
];
