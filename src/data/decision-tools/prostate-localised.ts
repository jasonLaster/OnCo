/** Thin Convex-backed facade for the localised prostate cancer aid (`decision-tool/prostate-localised`). */
import type { DecisionTool } from "@/lib/decision-tool-core";
import { loadHandDecisionTool } from "./_convex";

export const prostateLocalisedTool: DecisionTool = loadHandDecisionTool("prostate-localised");
