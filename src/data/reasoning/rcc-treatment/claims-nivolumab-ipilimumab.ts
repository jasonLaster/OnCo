import type { ClaimInput } from "@/lib/reasoning/argument";
import { FIRST_LINE, FIRST_LINE_FAVORABLE, FIRST_LINE_INTERMEDIATE_POOR } from "./situations";

/**
 * First-line nivolumab plus ipilimumab against sunitinib (CheckMate 214, open-label): three data cuts, 2018, 2024 and 2026,
 * with intermediate- or poor-risk disease the coprimary population and favourable-risk disease an exploratory one. The
 * favourable-risk group is where the trial's overall result and its subgroup part ways, so it has claims of its own.
 */
const SAME_TRIAL = "The same randomized trial: a second view of one comparison, not a second trial.";
const FAV_SUBGROUP = "Favorable risk was reported as an exploratory population and is not stated as prespecified for this comparison.";
const FAV_ANALYSIS = "Exploratory analysis of the favorable-risk group, reported separately from the coprimary intermediate- and poor-risk population.";

export const nivolumabIpilimumabClaims: ClaimInput[] = [
  {
    id: "rcc-1l-nivolumab-ipilimumab-os-intermediate-poor",
    statement: "In IMDC intermediate- or poor-risk disease, nivolumab plus ipilimumab lowered the hazard of death compared with sunitinib, and the benefit has lasted: the hazard ratio was 0.63 at 25.2 months and 0.69 (95% CI 0.59 to 0.81) after a median 9.3 years, when 108-month overall survival was 30.2% against 18.7%.",
    kind: "effect",
    situation: FIRST_LINE_INTERMEDIATE_POOR,
    outcome: { endpoint: "overall-survival" },
    intervention: ["nivolumab", "ipilimumab"],
    comparator: ["sunitinib"],
    evidence: [
      { result: "cm214-os-hr-ip-2026", direction: "supports", inference: "randomized-comparison", applicability: {} },
      { result: "cm214-os-108m-ip-2026", direction: "supports", inference: "randomized-comparison", applicability: {}, overlapNote: SAME_TRIAL },
      { result: "cm214-os-hr-ip-2018", direction: "supports", inference: "randomized-comparison",
        applicability: { superseded: "Cited for the 25.2-month starting point only; the 8-year and 9.3-year reports supersede it." }, overlapNote: SAME_TRIAL },
    ],
  },
  {
    id: "rcc-1l-nivolumab-ipilimumab-os-favorable",
    statement: "In IMDC favourable-risk disease, a survival advantage of nivolumab plus ipilimumab over sunitinib has not been shown: after a median 9.3 years the hazard ratio was 0.80 (95% CI 0.59 to 1.09) in an exploratory subgroup, with 108-month overall survival of 35.3% against 21.8%.",
    kind: "effect",
    situation: FIRST_LINE_FAVORABLE,
    outcome: { endpoint: "overall-survival" },
    intervention: ["nivolumab", "ipilimumab"],
    comparator: ["sunitinib"],
    evidence: [
      { result: "cm214-os-hr-fav-2026", direction: "supports", inference: "randomized-subgroup",
        applicability: {
          subgroup: FAV_SUBGROUP, analysis: FAV_ANALYSIS,
          imprecise: "The interval includes no effect: the subgroup is too small to show a benefit or to rule one out.",
        } },
      { result: "cm214-os-108m-fav-2026", direction: "supports", inference: "randomized-subgroup",
        applicability: { subgroup: FAV_SUBGROUP, analysis: FAV_ANALYSIS }, overlapNote: SAME_TRIAL },
    ],
  },
  {
    id: "rcc-1l-nivolumab-ipilimumab-pfs-favorable",
    statement: "In IMDC favourable-risk disease, progression-free survival with nivolumab plus ipilimumab was no better than with sunitinib in the long-term analyses: 12.7% against 17.0% at 90 months and 12.5% against 11.3% at 96 months (final analysis), exploratory estimates printed without intervals.",
    kind: "effect",
    situation: FIRST_LINE_FAVORABLE,
    outcome: { endpoint: "progression-free-survival" },
    intervention: ["nivolumab", "ipilimumab"],
    comparator: ["sunitinib"],
    evidence: [
      { result: "cm214-pfs-96m-fav-2026", direction: "supports", inference: "randomized-subgroup", applicability: { subgroup: FAV_SUBGROUP, analysis: FAV_ANALYSIS } },
      { result: "cm214-pfs-90m-fav-2024", direction: "supports", inference: "randomized-subgroup", applicability: { subgroup: FAV_SUBGROUP, analysis: FAV_ANALYSIS }, overlapNote: SAME_TRIAL },
    ],
  },
  {
    id: "rcc-1l-nivolumab-ipilimumab-lower-grade34-trae",
    statement: "Grade 3 or 4 treatment-related adverse events were less frequent with nivolumab plus ipilimumab than with sunitinib in CheckMate-214 (48.6% against 64.1%).",
    kind: "safety",
    situation: FIRST_LINE,
    outcome: { endpoint: "adverse-event" },
    intervention: ["nivolumab", "ipilimumab"],
    comparator: ["sunitinib"],
    evidence: [
      { result: "cm214-grade34-trae-2026", direction: "supports", inference: "randomized-comparison", applicability: {} },
    ],
  },
];
