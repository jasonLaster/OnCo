import type { ClaimInput } from "@/lib/reasoning/argument";
import { AFTER_CAR_T, INELIGIBLE_EARLY_FAILURE, INELIGIBLE_RELAPSED, THIRD_LINE_PLUS } from "./situations";

/**
 * CD20xCD3 bispecific antibodies. STARGLO is randomized, in people who cannot have a transplant; epcoritamab (EPCORE
 * NHL-1) and glofitamab (NCT03075696) were single-arm after two or more lines, so their response rates describe what
 * happened and cannot say what the drug caused or how it compares with a CAR T-cell product.
 */
const GLOFIT = ["glofitamab"];
const starglo = { intervention: GLOFIT, comparator: ["rituximab"] } satisfies Pick<ClaimInput, "intervention" | "comparator">;

export const bispecificClaims: ClaimInput[] = [
  {
    ...starglo, id: "dlbcl-starglo-os", kind: "effect", situation: INELIGIBLE_RELAPSED,
    statement: "For relapsed or refractory disease in people who cannot have a transplant, adding glofitamab to gemcitabine and oxaliplatin lengthened survival against rituximab with the same chemotherapy: hazard ratio 0.59 (95% CI 0.40 to 0.89) at the primary analysis, 0.62 (95% CI 0.43 to 0.88) at the update and 0.60 (95% CI 0.4 to 0.8) at 3 years, with median survival 25.5 against 12.5 months and 3-year survival 47.1% against 27.4%.",
    outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
    evidence: [
      { result: "starglo-os-hr-primary-2024", direction: "supports", inference: "randomized-comparison", applicability: { superseded: "Replaced by the updated and 3-year analyses, which the claim also states." } },
      { result: "starglo-os-hr-updated-2024", direction: "supports", inference: "randomized-comparison", overlapNote: "The same patients, followed for a median of 20.7 months.", applicability: { superseded: "Replaced by the 3-year analysis." } },
      { result: "starglo-os-hr-3y-2026", direction: "supports", inference: "randomized-comparison", overlapNote: "The same patients at a median of 35.1 months." },
      { result: "starglo-os-36m-3y-2026", direction: "supports", inference: "rate-description", overlapNote: "Absolute 3-year survival from the same cut." },
    ],
  },
  {
    ...starglo, id: "dlbcl-starglo-progression-response", kind: "effect", situation: INELIGIBLE_RELAPSED,
    statement: "At the latest update, glofitamab with gemcitabine and oxaliplatin also lengthened progression-free survival (hazard ratio 0.41, 95% CI 0.3 to 0.6) and gave a complete response in 58.5% of patients against 25.3% on rituximab with the same chemotherapy.",
    outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
    evidence: [
      { result: "starglo-pfs-hr-3y-2026", direction: "supports", inference: "randomized-comparison" },
      { result: "starglo-cr-3y-2026", direction: "supports", inference: "randomized-comparison", overlapNote: "Response measured at assessments during treatment in the same patients.", applicability: { endpoint: "A response rate, not the progression-free survival the claim leads with." } },
    ],
  },
  {
    ...starglo, id: "dlbcl-starglo-early-failure-second-line", kind: "effect", situation: INELIGIBLE_EARLY_FAILURE,
    statement: "In the second line, among people who were primary refractory or relapsed within a year of first-line treatment, survival at the latest update was 46.1% with glofitamab, gemcitabine and oxaliplatin against 16.5% with rituximab and the same chemotherapy, in an exploratory subgroup.",
    outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
    evidence: [
      { result: "starglo-os-36m-2l-early-failure-3y-2026", direction: "supports", inference: "randomized-subgroup", applicability: { subgroup: "The abstract does not state this subgroup as prespecified.", analysis: "The paper labels the subgroup analyses exploratory." } },
    ],
  },
  {
    ...starglo, id: "dlbcl-starglo-by-line", kind: "effect", situation: INELIGIBLE_RELAPSED,
    statement: "The 3-year survival difference was larger in the second line (54.6% against 30.8%) than in the third line or later (33.2% against 21.8%), in exploratory subgroups.",
    outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
    evidence: [
      { result: "starglo-os-36m-2l-3y-2026", direction: "supports", inference: "randomized-subgroup", applicability: { subgroup: "The abstract does not state this subgroup as prespecified.", analysis: "The paper labels the subgroup analyses exploratory." } },
      { result: "starglo-os-36m-3lplus-3y-2026", direction: "supports", inference: "randomized-subgroup", overlapNote: "The other half of the same trial's patients, split by number of previous lines.", applicability: { subgroup: "The abstract does not state this subgroup as prespecified.", analysis: "The paper labels the subgroup analyses exploratory." } },
    ],
  },
  {
    ...starglo, id: "dlbcl-starglo-safety", kind: "safety", situation: INELIGIBLE_RELAPSED, outcome: { endpoint: "adverse-event" },
    statement: "In STARGLO, cytokine release syndrome occurred in 76 of 172 glofitamab-exposed patients, and adverse events with a fatal outcome in 8.9% on glofitamab with gemcitabine and oxaliplatin against 4.5% on rituximab with the same chemotherapy.",
    evidence: [
      { result: "starglo-crs-2024", direction: "supports", inference: "rate-description" },
      { result: "starglo-fatal-ae-3y-2026", direction: "supports", inference: "rate-description", overlapNote: "Fatal events among the same safety population, at the later cut." },
    ],
  },
  {
    id: "dlbcl-glofitamab-single-arm", kind: "rate", situation: THIRD_LINE_PLUS, intervention: GLOFIT,
    statement: "After two or more lines of treatment, fixed-duration glofitamab gave a complete response in 39% of patients (95% CI 32 to 48), with 12-month progression-free survival of 37%, in a single-arm trial.",
    outcome: { endpoint: "complete-response" },
    evidence: [
      { result: "np30179-cr-2022", direction: "supports", inference: "single-arm" },
      { result: "np30179-pfs-12m-2022", direction: "supports", inference: "single-arm", overlapNote: "Progression-free survival in the same patients.", applicability: { endpoint: "Progression-free survival at 12 months, not the complete response rate the claim leads with." } },
    ],
  },
  {
    id: "dlbcl-epcoritamab-single-arm", kind: "rate", situation: THIRD_LINE_PLUS, intervention: ["epcoritamab"],
    statement: "After two or more lines of treatment, subcutaneous epcoritamab gave a response in 63.1% of patients (95% CI 55.0 to 70.6) and a complete response in 38.9% (95% CI 31.2 to 46.9) by independent review, and 59% and 41% by investigator assessment at 3 years, with median overall survival 18.5 months, in a single-arm trial.",
    outcome: { endpoint: "complete-response" },
    evidence: [
      { result: "epcore-orr-2023", direction: "supports", inference: "single-arm", applicability: { endpoint: "Overall response, not the complete response the claim leads with." } },
      { result: "epcore-cr-2023", direction: "supports", inference: "single-arm", overlapNote: "Complete response in the same patients as the response rate." },
      { result: "epcore-orr-3y-2026", direction: "supports", inference: "single-arm", overlapNote: "The same patients at 3 years, by investigator assessment instead of independent review.", applicability: { endpoint: "Overall response, not the complete response the claim leads with." } },
      { result: "epcore-cr-3y-2026", direction: "supports", inference: "single-arm", overlapNote: "Complete response at 3 years in the same patients, by investigator assessment." },
      { result: "epcore-os-median-3y-2026", direction: "supports", inference: "single-arm", overlapNote: "Survival in the same patients.", applicability: { endpoint: "Overall survival, not the complete response the claim leads with." } },
    ],
  },
  {
    id: "dlbcl-bispecific-after-car-t", kind: "rate", situation: AFTER_CAR_T, intervention: ["epcoritamab", "glofitamab"],
    statement: "After CAR T-cell therapy had failed, a complete response followed epcoritamab in 34.4% of patients (overall response 54.1%) and glofitamab in 35%, in prespecified or reported subgroups of two single-arm trials.",
    outcome: { endpoint: "complete-response" },
    evidence: [
      { result: "epcore-cr-prior-cart-2023", direction: "supports", inference: "single-arm" },
      { result: "epcore-orr-prior-cart-2023", direction: "supports", inference: "single-arm", overlapNote: "Overall response in the same prior-CAR-T patients.", applicability: { endpoint: "Overall response, not the complete response the claim leads with." } },
      { result: "np30179-cr-prior-cart-2022", direction: "supports", inference: "single-arm", applicability: { subgroup: "The abstract does not state whether this subgroup was prespecified." } },
    ],
  },
  {
    id: "dlbcl-bispecific-cytokine-release", kind: "safety", situation: THIRD_LINE_PLUS, intervention: ["epcoritamab", "glofitamab"], outcome: { endpoint: "adverse-event" },
    statement: "Cytokine release syndrome occurred in 49.7% of patients given epcoritamab (grade 3 in 2.5%) and 63% of patients given glofitamab (grade 3 or higher in 4%), and immune effector cell-associated neurotoxicity in 6.4% on epcoritamab, in single-arm trials.",
    evidence: [
      { result: "epcore-crs-any-2023", direction: "supports", inference: "rate-description", applicability: { intervention: "Reports epcoritamab only; the claim also states glofitamab's rates." } },
      { result: "epcore-crs-grade3-2023", direction: "supports", inference: "rate-description", overlapNote: "Grade 3 events among the same epcoritamab patients.", applicability: { intervention: "Reports epcoritamab only." } },
      { result: "epcore-icans-2023", direction: "supports", inference: "rate-description", overlapNote: "Neurotoxicity in the same epcoritamab patients.", applicability: { intervention: "Reports epcoritamab only." } },
      { result: "np30179-crs-any-2022", direction: "supports", inference: "rate-description", applicability: { intervention: "Reports glofitamab only; the claim also states epcoritamab's rates." } },
      { result: "np30179-crs-grade3plus-2022", direction: "supports", inference: "rate-description", overlapNote: "Grade 3 or higher events among the same glofitamab patients.", applicability: { intervention: "Reports glofitamab only." } },
    ],
  },
  {
    id: "dlbcl-bispecific-versus-car-t-indirect", kind: "translation", situation: THIRD_LINE_PLUS, intervention: ["epcoritamab", "glofitamab"],
    statement: "A reader weighing a CD20xCD3 bispecific antibody against CAR T-cell therapy has the bispecifics' single-arm response rates and the CAR T-cell products' randomized second-line results, which were measured in different people, so neither shows which is better.",
    premises: ["dlbcl-glofitamab-single-arm", "dlbcl-epcoritamab-single-arm", "dlbcl-zuma7-efs", "dlbcl-transform-efs", "dlbcl-no-car-t-vs-bispecific-randomized"],
    assumptions: [
      {
        id: "second-line-car-t-as-context",
        kind: "effect-homogeneity",
        statement: "Setting a single-arm response rate after two or more lines beside a randomized event-free survival result in second-line early failure assumes the two populations, endpoints and eras can be compared; they cannot be, which is why the claim stops at stating what each trial measured.",
        from: ["dlbcl-zuma7-efs", "dlbcl-transform-efs"],
        bridges: ["dlbclLine", "intervention"],
        carries: "direction-only",
        failsTo: "source-does-not-apply",
        untestedPer: "dlbcl-no-car-t-vs-bispecific-randomized",
      },
    ],
  },
];
