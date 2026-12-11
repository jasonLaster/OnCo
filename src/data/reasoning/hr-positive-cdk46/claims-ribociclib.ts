import type { ClaimInput } from "@/lib/reasoning/argument";
import { NODE_NEGATIVE, STAGE_II_III } from "./situations";

/**
 * Ribociclib 400 mg for three years with a nonsteroidal aromatase inhibitor: NATALEE, open-label, five reports from
 * the 2023 interim analysis to the 6-year report of 2026. Analyses after the final invasive disease-free survival
 * analysis are labelled exploratory or descriptive by their authors.
 */
const SAME_TRIAL = "The same randomized trial: a second view of one comparison, not a second trial.";
const AFTER_FINAL = "Reported after the protocol's final invasive disease-free survival analysis, as an exploratory follow-up.";

export const ribociclibClaims: ClaimInput[] = [
  {
    id: "hrpos-ribociclib-idfs-stage-ii-iii",
    statement: "In stage II or III disease, adding three years of ribociclib to an aromatase inhibitor lowered the hazard of invasive recurrence or death (NATALEE 6-year report, hazard ratio 0.741, 95% CI 0.646 to 0.849); invasive disease-free survival was 90.8% against 88.1% at 3 years and 88.5% against 83.6% at 4 years, and the absolute gain grew from 2.7 points at 3 years to 4.5 at 5 years and 5.3 at 6 years.",
    kind: "effect",
    situation: STAGE_II_III,
    outcome: { endpoint: "invasive-disease-free-survival" },
    intervention: ["ribociclib"],
    evidence: [
      { result: "natalee-idfs-hr-itt-6y", direction: "supports", inference: "randomized-comparison", applicability: {} },
      { result: "natalee-idfs-4y-itt", direction: "supports", inference: "randomized-comparison", applicability: { analysis: AFTER_FINAL }, overlapNote: SAME_TRIAL },
      { result: "natalee-idfs-3y-itt-4y-cut", direction: "supports", inference: "randomized-comparison", applicability: { analysis: AFTER_FINAL }, overlapNote: SAME_TRIAL },
      { result: "natalee-idfs-hr-itt-5y", direction: "supports", inference: "randomized-comparison",
        applicability: { superseded: "Cited for the 3- and 5-year differences it states; the 6-year report supersedes its hazard ratio." }, overlapNote: SAME_TRIAL },
    ],
  },
  {
    id: "hrpos-ribociclib-os-stage-ii-iii",
    statement: "Ribociclib's overall survival hazard ratio in NATALEE's 6-year analysis was 0.809 (95% CI 0.661 to 0.989, a 2.1-point absolute gain at 6 years), a result its authors call prespecified and descriptive.",
    kind: "effect",
    situation: STAGE_II_III,
    outcome: { endpoint: "overall-survival" },
    intervention: ["ribociclib"],
    evidence: [
      { result: "natalee-os-hr-itt-6y", direction: "supports", inference: "randomized-comparison", applicability: {} },
    ],
  },
  {
    id: "hrpos-ribociclib-idfs-node-negative",
    statement: "For node-negative disease admitted with other high-risk features, NATALEE's updated subgroup hazard ratio for invasive disease-free survival was 0.606 (95% CI 0.372 to 0.986).",
    kind: "effect",
    situation: NODE_NEGATIVE,
    outcome: { endpoint: "invasive-disease-free-survival" },
    intervention: ["ribociclib"],
    evidence: [
      { result: "natalee-idfs-hr-n0-5y", direction: "supports", inference: "randomized-subgroup",
        applicability: { subgroup: "Nodal-status subgroup from the 55.4-month follow-up; the text does not state formal alpha control for the N0-only contrast, and node-negative patients were eligible only with high-risk stage IIA or IIB features." } },
    ],
  },
  {
    id: "hrpos-ribociclib-liver-toxicity",
    statement: "Ribociclib raised grade 3 or worse liver-related events from 1.7% to 8.6% in NATALEE and caused 9.0% to stop for them (0.1% without it); grade 3 or worse neutropenia affected 44.4% against 0.9%, and 509 of 2526 stopped ribociclib for adverse events.",
    kind: "safety",
    situation: STAGE_II_III,
    intervention: ["ribociclib"],
    evidence: [
      { result: "natalee-liver-grade3plus-2024", direction: "supports", inference: "randomized-comparison", applicability: {} },
      { result: "natalee-liver-ae-discontinuation-2024", direction: "supports", inference: "randomized-comparison", applicability: {}, overlapNote: SAME_TRIAL },
      { result: "natalee-neutropenia-grade3plus-2024", direction: "supports", inference: "randomized-comparison", applicability: {}, overlapNote: SAME_TRIAL },
      { result: "natalee-ribociclib-ae-discontinuation-2024", direction: "supports", inference: "rate-description", applicability: {}, overlapNote: SAME_TRIAL },
    ],
  },
];
