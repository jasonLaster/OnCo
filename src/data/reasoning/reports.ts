import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";
import { report as her2ResidualReport } from "./her2-residual/report";
import { report as myelomaTreatmentReport } from "./myeloma-treatment/report";
import { report as nsclcEarlyLocalReport } from "./nsclc-early-local/report";
import { report as prostateLocalisedReport } from "./prostate-localised/report";
import { report as tnbcResidualReport } from "./tnbc-residual/report";

/**
 * Authored, citation-verified Decision Report narratives, keyed by decision-model id.
 * Models without an entry here automatically compile a verified deterministic baseline via `compileDecisionReport`.
 */
export const DECISION_REPORT_NARRATIVES: Record<string, DecisionReportNarrative> = {
  "tnbc-residual-adjuvant-decision": tnbcResidualReport,
  "myeloma-treatment-decision": myelomaTreatmentReport,
  "her2-residual-adjuvant-decision": her2ResidualReport,
  "prostate-localised-decision": prostateLocalisedReport,
  "nsclc-early-local-decision": nsclcEarlyLocalReport,
};
