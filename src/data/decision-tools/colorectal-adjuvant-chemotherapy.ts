/** Thin Convex-backed facade for the colorectal adjuvant chemotherapy aid (`decision-tool/colorectal-adjuvant-chemotherapy`). */
import type { DecisionTool } from "@/lib/decision-tool-core";
import { extractQuotedRows, loadHandDecisionTool } from "./_convex";

export const colorectalAdjuvantChemotherapyTool: DecisionTool = loadHandDecisionTool("colorectal-adjuvant-chemotherapy");

export const QUOTED_COLORECTAL_ROWS: Record<string, string> = extractQuotedRows(colorectalAdjuvantChemotherapyTool, [
  "Stage I and low-risk stage II colon cancer",
  "High-risk stage II colon cancer",
  "Stage III colon cancer, mismatch-repair proficient",
]);
