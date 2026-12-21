/** Thin Convex-backed facade for the pancreatic first-treatment aid (`decision-tool/pancreatic-first-treatment`). */
import type { DecisionTool } from "@/lib/decision-tool-core";
import { extractQuotedRows, loadHandDecisionTool } from "./_convex";

export const pancreaticFirstTreatmentTool: DecisionTool = loadHandDecisionTool("pancreatic-first-treatment");

export const QUOTED_PANCREATIC_ROWS: Record<string, string> = extractQuotedRows(pancreaticFirstTreatmentTool, [
  "Resectable / borderline",
  "Metastatic, first line",
]);
