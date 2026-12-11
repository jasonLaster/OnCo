import type { ClaimInput, Cohort, Defeater, ModelInputInput, ResultBindingInput } from "@/lib/reasoning/argument";
import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { bindings } from "./bindings";
import { claims } from "./claims";
import { cohorts } from "./cohorts";
import { decisions } from "./decision";
import { defeaters } from "./defeaters";
import { inputs } from "./inputs";

/**
 * PILOT SLICE: treatment around surgery for resected stage IB to IIIA non-small-cell lung cancer, by biomarker. The
 * claims are the ones a plan rests on: what osimertinib, alectinib, checkpoint antibodies before and after surgery,
 * and cisplatin-based chemotherapy do, for whom, and at which data cut; and which questions no trial has answered.
 * Many of these trials reported disease-free survival before overall survival, and several later cuts changed the
 * conclusion, so every later estimate names the one it replaces. See docs/REASONING.md.
 */
export const nsclcResected: {
  claims: ClaimInput[];
  defeaters: Defeater[];
  bindings: ResultBindingInput[];
  cohorts: Cohort[];
  consumers: { tool: string; card: string; claims: string[] }[];
  inputs: ModelInputInput[];
  decisions: DecisionModelInput[];
} = {
  claims,
  inputs,
  decisions,
  defeaters,
  bindings,
  cohorts,
  /** The cards of the decision tool for early-stage lung cancer that show a number or rest on trial evidence. */
  consumers: [
    { tool: "lung-early-stage", card: "perioperative-treatment", claims: [
      "nsclc-ng122-neoadjuvant-immunotherapy", "nsclc-ng122-adjuvant-chemotherapy", "nsclc-ng122-trimodality-timing", "nsclc-ng122-adjuvant-osimertinib",
      "nsclc-ng122-adjuvant-alectinib", "nsclc-ng122-adjuvant-atezolizumab", "nsclc-perioperative-pembrolizumab-os", "nsclc-neoadjuvant-nivolumab-os",
      "nsclc-perioperative-durvalumab-efs", "nsclc-perioperative-durvalumab-os", "nsclc-cisplatin-adjuvant-os", "nsclc-osimertinib-os-egfr", "nsclc-osimertinib-dfs-after-chemotherapy",
      "nsclc-alectinib-dfs-alk", "nsclc-no-rct-osimertinib-instead-of-chemotherapy", "nsclc-no-rct-adjuvant-checkpoint-in-egfr-alk",
    ] },
    { tool: "lung-early-stage", card: "chemoradiotherapy-if-declining-surgery", claims: ["nsclc-ng122-durvalumab-after-chemoradiotherapy"] },
    { tool: "lung-early-stage", card: "chemoradiotherapy-then-durvalumab", claims: ["nsclc-ng122-durvalumab-after-chemoradiotherapy"] },
    { tool: "lung-early-stage", card: "radical-radiotherapy-alternative", claims: ["nsclc-ng122-radiotherapy-schedules"] },
    { tool: "lung-early-stage", card: "predicted-postop-low", claims: ["nsclc-ng122-lung-function-thresholds"] },
    { tool: "lung-early-stage", card: "lung-function-tests", claims: ["nsclc-ng122-lung-function-thresholds"] },
    { tool: "lung-early-stage", card: "thoracoscore-consent", claims: ["nsclc-ng122-cardiac-thresholds"] },
  ],
};
