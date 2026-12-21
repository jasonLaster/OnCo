/** Thin Convex-backed facade for the TNBC after-chemotherapy aid (`decision-tool/tnbc-after-chemotherapy`). */
import type { DecisionTool } from "@/lib/decision-tool-core";
import { extractQuotedRows, loadHandDecisionTool } from "./_convex";

export const tnbcAfterChemotherapyTool: DecisionTool = loadHandDecisionTool("tnbc-after-chemotherapy");

export const QUOTED_TNBC_ROWS: Record<string, string> = extractQuotedRows(tnbcAfterChemotherapyTool, [
  "Stage II-III",
]);
