import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";
import { siteContentCategory } from "@/lib/convex-site";

/**
 * Authored decision report narratives for all 77 decision models, backed by the
 * pinned Convex `siteContent` dataset (`category: "decision-report"`).
 */
export const DECISION_REPORT_NARRATIVES: Record<string, DecisionReportNarrative> = Object.fromEntries(
  siteContentCategory<DecisionReportNarrative>("decision-report").map((row) => [
    row.slug.replace(/^decision-report\//, ""),
    row.data,
  ]),
);
