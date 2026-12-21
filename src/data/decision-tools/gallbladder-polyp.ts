/** Thin Convex-backed facade for the gallbladder polyp decision aid (`decision-tool/gallbladder-polyp`). */
import type { DecisionTool } from "@/lib/decision-tool-core";
import { loadHandDecisionTool } from "./_convex";

export const gallbladderPolypTool: DecisionTool = loadHandDecisionTool("gallbladder-polyp");
