/** Thin Convex-backed facade for the early-stage lung cancer aid (`decision-tool/lung-early-stage`). */
import type { DecisionTool } from "@/lib/decision-tool-core";
import { loadHandDecisionTool } from "./_convex";

export const lungEarlyStageTool: DecisionTool = loadHandDecisionTool("lung-early-stage");
