import type { ClaimInput } from "@/lib/reasoning/argument";
import { FIRST_LINE_FAVORABLE, FIRST_LINE_INTERMEDIATE_POOR } from "./situations";

/**
 * Claims that set the trials side by side within one IMDC risk group. Each trial compares its own regimen with sunitinib,
 * so these claims describe what each separate comparison shows and what no comparison shows; none ranks one regimen
 * above another.
 */
const CLEAR_QUOTE = "OS was similar in the favorable-risk group; however, there were a low number of events in this subgroup and these analyses were not powered to detect such differences";
const KN426_QUOTE = "Consistent OS and PFS benefits with pembrolizumab plus axitinib compared to sunitinib were seen across subgroups, including International Metastatic Renal Cell Carcinoma Database Consortium (IMDC) risk favorable and intermediate-risk and poor-risk categories and PD-L1 combined positive score (CPS) cutoff values of <1 and ≥1 (Fig. 2c,d).";
const NOT_THIS_REGIMEN = (what: string) => `Tests ${what} alone against sunitinib; one of the regimens whose favourable-risk estimate is set side by side here.`;
const FAV_SUBGROUP = "Favorable risk is a subgroup of a trial that enrolled every IMDC risk group, and is not stated as prespecified for this comparison.";

export const riskClaims: ClaimInput[] = [
  {
    id: "rcc-1l-favorable-risk-os-benefit-not-shown",
    statement: "In IMDC favourable-risk disease, the two trials that print a survival hazard ratio against sunitinib show an interval that includes no effect, 0.80 (95% CI 0.59 to 1.09) for nivolumab plus ipilimumab and 1.07 (95% CI 0.63 to 1.79) for nivolumab plus cabozantinib; CLEAR calls survival similar with few events, and the five-year KEYNOTE-426 report states a consistent benefit in the favourable group without printing an estimate in its text.",
    kind: "effect",
    situation: FIRST_LINE_FAVORABLE,
    outcome: { endpoint: "overall-survival" },
    intervention: [],
    comparator: ["sunitinib"],
    evidence: [
      { result: "cm214-os-hr-fav-2026", direction: "supports", inference: "randomized-subgroup",
        applicability: {
          intervention: NOT_THIS_REGIMEN("nivolumab plus ipilimumab"), subgroup: FAV_SUBGROUP,
          analysis: "Exploratory analysis of the favorable-risk group, reported separately from the coprimary intermediate- and poor-risk population.",
          imprecise: "The interval includes no effect: the subgroup is too small to show a benefit or to rule one out.",
        } },
      { result: "cm9er-os-hr-fav-2024", direction: "supports", inference: "randomized-subgroup",
        applicability: {
          intervention: NOT_THIS_REGIMEN("nivolumab plus cabozantinib"), subgroup: FAV_SUBGROUP,
          imprecise: "The interval includes no effect: the subgroup is too small to show a benefit or to rule one out.",
        } },
      { quote: { label: "CLEAR final prespecified overall survival analysis, J Clin Oncol 2024 (PMID 38227898), Results", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11095851/", text: CLEAR_QUOTE, checkedOn: "2026-12-11" },
        direction: "supports", inference: "randomized-subgroup",
        applicability: {} },
      { quote: { label: "KEYNOTE-426 five-year survival and biomarker analyses, Nat Med 2025 (PMID 40750932), Results", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12532709/", text: KN426_QUOTE, checkedOn: "2026-12-11" },
        direction: "disputes", inference: "randomized-subgroup",
        applicability: {} },
    ],
  },
  {
    id: "rcc-1l-intermediate-poor-indirect-comparison",
    statement: "For IMDC intermediate- or poor-risk disease, nivolumab plus ipilimumab (hazard ratio 0.69), nivolumab plus cabozantinib (0.65) and lenvatinib plus pembrolizumab (0.74) each lowered the hazard of death against sunitinib in separate trials, which cannot establish which regimen prevents more deaths.",
    kind: "translation",
    situation: FIRST_LINE_INTERMEDIATE_POOR,
    intervention: ["nivolumab", "ipilimumab", "cabozantinib", "lenvatinib", "pembrolizumab"],
    premises: [
      "rcc-1l-nivolumab-ipilimumab-os-intermediate-poor", "rcc-1l-nivolumab-cabozantinib-os-intermediate-poor",
      "rcc-1l-lenvatinib-pembrolizumab-os-intermediate-poor", "rcc-no-checkpoint-tki-versus-checkpoint-pair-head-to-head",
    ],
    assumptions: [{
      id: "each-ratio-carries-to-same-person", kind: "effect-homogeneity",
      statement: "Setting the three hazard ratios side by side assumes each carries over to the same person despite differing eras, lengths of follow-up (44.0 months to 9.3 years), subgroup definitions and sunitinib control-arm outcomes; pembrolizumab plus axitinib is left out because its intermediate- and poor-risk estimate is not printed in the abstracts and open full texts checked here.",
      from: ["rcc-1l-nivolumab-ipilimumab-os-intermediate-poor", "rcc-1l-nivolumab-cabozantinib-os-intermediate-poor", "rcc-1l-lenvatinib-pembrolizumab-os-intermediate-poor"],
      bridges: ["intervention", "comparator"], carries: "relative-effect", failsTo: "unknown-direction",
      untestedPer: "rcc-no-checkpoint-tki-versus-checkpoint-pair-head-to-head",
    }],
  },
];
