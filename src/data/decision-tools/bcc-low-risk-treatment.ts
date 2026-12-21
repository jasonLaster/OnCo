/** Thin Convex-backed facade for the low-risk BCC decision aid (`decision-tool/bcc-low-risk-treatment`). */
import type { DecisionTool } from "@/lib/decision-tool-core";
import { loadHandDecisionTool } from "./_convex";

export const bccLowRiskTreatmentTool: DecisionTool = loadHandDecisionTool("bcc-low-risk-treatment");
