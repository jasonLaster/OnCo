import type { ClaimInput } from "@/lib/reasoning/argument";
import { FIRST_LINE, FIRST_LINE_FAVORABLE, FIRST_LINE_INTERMEDIATE_POOR } from "./situations";

/**
 * First-line immune checkpoint inhibitor plus VEGFR inhibitor against sunitinib: CheckMate 9ER (nivolumab plus
 * cabozantinib), KEYNOTE-426 (pembrolizumab plus axitinib) and CLEAR (lenvatinib plus pembrolizumab), all open-label.
 * Each trial enrolled every IMDC risk group; the intermediate- and poor-risk and favourable-risk estimates are
 * subgroups, and only CheckMate 9ER and CLEAR print them in text a reader can check.
 */
const SAME_TRIAL = "The same randomized trial: a second view of one comparison, not a second trial.";
const NO_PRESPEC = "IMDC risk was a stratification factor in CheckMate 9ER, but these hazard ratios are described as additional subgroup analyses and are not stated as prespecified.";

export const ioTkiClaims: ClaimInput[] = [
  {
    id: "rcc-1l-nivolumab-cabozantinib-os-intermediate-poor",
    statement: "In IMDC intermediate- or poor-risk disease, nivolumab plus cabozantinib lowered the hazard of death compared with sunitinib at a median 44.0 months (hazard ratio 0.65, 95% CI 0.51 to 0.83), for intermediate risk alone (0.75, 95% CI 0.56 to 1.00) and for poor risk alone (0.46, 95% CI 0.30 to 0.72).",
    kind: "effect",
    situation: FIRST_LINE_INTERMEDIATE_POOR,
    outcome: { endpoint: "overall-survival" },
    intervention: ["nivolumab", "cabozantinib"],
    comparator: ["sunitinib"],
    evidence: [
      { result: "cm9er-os-hr-ip-2024", direction: "supports", inference: "randomized-subgroup", applicability: { subgroup: NO_PRESPEC } },
      { result: "cm9er-os-hr-int-2024", direction: "supports", inference: "randomized-subgroup", applicability: { subgroup: NO_PRESPEC },
        overlapNote: "Intermediate risk lies inside the intermediate- or poor-risk group: the same patients, divided." },
      { result: "cm9er-os-hr-poor-2024", direction: "supports", inference: "randomized-subgroup", applicability: { subgroup: NO_PRESPEC },
        overlapNote: "Poor risk lies inside the intermediate- or poor-risk group: the same patients, divided." },
    ],
  },
  {
    id: "rcc-1l-nivolumab-cabozantinib-os-favorable",
    statement: "In IMDC favourable-risk disease, a survival advantage of nivolumab plus cabozantinib over sunitinib was not seen at a median 44.0 months (hazard ratio 1.07, 95% CI 0.63 to 1.79), while progression-free survival showed a trend toward benefit (0.72, 95% CI 0.49 to 1.05).",
    kind: "effect",
    situation: FIRST_LINE_FAVORABLE,
    outcome: { endpoint: "overall-survival" },
    intervention: ["nivolumab", "cabozantinib"],
    comparator: ["sunitinib"],
    evidence: [
      { result: "cm9er-os-hr-fav-2024", direction: "supports", inference: "randomized-subgroup",
        applicability: { subgroup: NO_PRESPEC, imprecise: "The interval includes no effect: the subgroup is too small to show a benefit or to rule one out." } },
      { result: "cm9er-pfs-hr-fav-2024", direction: "supports", inference: "randomized-subgroup",
        applicability: {
          subgroup: NO_PRESPEC, endpoint: "Counts progression-free survival by blinded independent central review, not overall survival; cited for the trend only.",
          imprecise: "The interval includes no effect: the subgroup is too small to show a benefit or to rule one out.",
        }, overlapNote: SAME_TRIAL },
    ],
  },
  {
    id: "rcc-1l-nivolumab-cabozantinib-os-narrowing",
    statement: "Nivolumab plus cabozantinib lowered the hazard of death compared with sunitinib in all IMDC risk groups combined, but the margin narrowed with follow-up, from a hazard ratio of 0.60 at 18.1 months to 0.79 (95% CI 0.65 to 0.96) after a median 67.6 months, when 60-month overall survival was 40.9% against 35.4%.",
    kind: "effect",
    situation: FIRST_LINE,
    outcome: { endpoint: "overall-survival" },
    intervention: ["nivolumab", "cabozantinib"],
    comparator: ["sunitinib"],
    evidence: [
      { result: "cm9er-os-hr-itt-2026", direction: "supports", inference: "randomized-comparison", applicability: {} },
      { result: "cm9er-os-60m-itt-2026", direction: "supports", inference: "randomized-comparison", applicability: {}, overlapNote: SAME_TRIAL },
      { result: "cm9er-os-hr-fav-2024", direction: "disputes", inference: "randomized-subgroup",
        applicability: { subgroup: NO_PRESPEC },
        overlapNote: "The earlier report included these favourable-risk patients in the overall estimate. Their interval includes benefit and harm." },
      { result: "cm9er-os-hr-itt-2021", direction: "supports", inference: "randomized-comparison",
        applicability: { superseded: "Cited for the 18.1-month starting point only; later reports supersede it." }, overlapNote: SAME_TRIAL },
    ],
  },
  {
    id: "rcc-1l-nivolumab-cabozantinib-higher-grade34-trae",
    statement: "Grade 3 or 4 treatment-related adverse events were more frequent with nivolumab plus cabozantinib than with sunitinib in CheckMate-9ER (67.8% against 55.0%).",
    kind: "safety",
    situation: FIRST_LINE,
    outcome: { endpoint: "adverse-event" },
    intervention: ["nivolumab", "cabozantinib"],
    comparator: ["sunitinib"],
    evidence: [
      { result: "cm9er-grade34-trae-2026", direction: "supports", inference: "randomized-comparison", applicability: {} },
    ],
  },
  {
    id: "rcc-1l-pembrolizumab-axitinib-os-trend",
    statement: "Pembrolizumab plus axitinib lowered the hazard of death compared with sunitinib in all IMDC risk groups combined, with the estimate moving toward no effect as follow-up lengthened: hazard ratio 0.53 (95% CI 0.38 to 0.74) at 12.8 months, 0.68 at 30.6 months, 0.73 at 43 months and 0.84 (95% CI 0.71 to 0.99) in the five-year report.",
    kind: "effect",
    situation: FIRST_LINE,
    outcome: { endpoint: "overall-survival" },
    intervention: ["pembrolizumab", "axitinib"],
    comparator: ["sunitinib"],
    evidence: [
      { result: "kn426-os-hr-itt-2025", direction: "supports", inference: "randomized-comparison", applicability: {} },
      { result: "kn426-os-hr-itt-2023", direction: "supports", inference: "randomized-comparison",
        applicability: { superseded: "Cited for the trajectory only; the five-year report supersedes it." }, overlapNote: SAME_TRIAL },
      { result: "kn426-os-hr-itt-2020", direction: "supports", inference: "randomized-comparison",
        applicability: { superseded: "Cited for the trajectory only; later reports supersede it." }, overlapNote: SAME_TRIAL },
      { result: "kn426-os-hr-itt-2019", direction: "supports", inference: "randomized-comparison",
        applicability: {
          superseded: "Cited for the trajectory only; later reports supersede it.",
          immature: "Protocol-specified first interim analysis, at a median follow-up of 12.8 months.",
        }, overlapNote: SAME_TRIAL },
    ],
  },
  {
    id: "rcc-1l-lenvatinib-pembrolizumab-os",
    statement: "Lenvatinib plus pembrolizumab lowered the hazard of death compared with sunitinib in all IMDC risk groups combined at the final prespecified analysis (hazard ratio 0.79, 95% CI 0.63 to 0.99, against 0.66, 95% CI 0.49 to 0.88 at the primary analysis); median survival was 53.7 months with lenvatinib plus pembrolizumab and 54.3 with sunitinib, and 36-month overall survival was 66.4% against 60.2%.",
    kind: "effect",
    situation: FIRST_LINE,
    outcome: { endpoint: "overall-survival" },
    intervention: ["lenvatinib", "pembrolizumab"],
    comparator: ["sunitinib"],
    evidence: [
      { result: "clear-os-hr-itt-2024", direction: "supports", inference: "randomized-comparison", applicability: {} },
      { result: "clear-os-36m-itt-2024", direction: "supports", inference: "randomized-comparison", applicability: {}, overlapNote: SAME_TRIAL },
      { result: "clear-os-hr-itt-2021", direction: "supports", inference: "randomized-comparison",
        applicability: { superseded: "Cited for the primary-analysis estimate only; the final prespecified analysis supersedes it." }, overlapNote: SAME_TRIAL },
    ],
  },
  {
    id: "rcc-1l-lenvatinib-pembrolizumab-os-intermediate-poor",
    statement: "In IMDC intermediate- plus poor-risk disease, lenvatinib plus pembrolizumab lowered the hazard of death compared with sunitinib at the final prespecified analysis (hazard ratio 0.74, 95% CI 0.57 to 0.96); IMDC risk was not a stratification factor in CLEAR.",
    kind: "effect",
    situation: FIRST_LINE_INTERMEDIATE_POOR,
    outcome: { endpoint: "overall-survival" },
    intervention: ["lenvatinib", "pembrolizumab"],
    comparator: ["sunitinib"],
    evidence: [
      { result: "clear-os-hr-ip-2024", direction: "supports", inference: "randomized-subgroup",
        applicability: { subgroup: "IMDC risk was not a stratification factor; its data were derived programmatically and the analysis is described as descriptive with nominal P values." } },
    ],
  },
];
