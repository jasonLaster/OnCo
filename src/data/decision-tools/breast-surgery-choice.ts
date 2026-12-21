/** Thin Convex-backed facade for the breast surgery choice decision aid (`decision-tool/breast-surgery-choice`). */
import type { DecisionTool } from "@/lib/decision-tool-core";
import { loadHandDecisionTool } from "./_convex";

export const breastSurgeryChoiceTool: DecisionTool = loadHandDecisionTool("breast-surgery-choice");
