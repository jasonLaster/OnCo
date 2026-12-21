/** Thin Convex-backed facade for the incidental gallbladder cancer aid (`decision-tool/incidental-gallbladder-cancer`). */
import type { DecisionTool } from "@/lib/decision-tool-core";
import { extractQuotedRows, loadHandDecisionTool } from "./_convex";

export const incidentalGallbladderCancerTool: DecisionTool = loadHandDecisionTool("incidental-gallbladder-cancer");

export const QUOTED_ROWS: Record<string, string> = extractQuotedRows(incidentalGallbladderCancerTool, [
  "Incidental T1a cancer at cholecystectomy",
  "Incidental T1b, T2 or T3 cancer, no disseminated disease",
  "After resection (any stage from T1b, or node-positive)",
]);
