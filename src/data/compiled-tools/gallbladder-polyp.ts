/** Thin Convex-backed facade for the gallbladder polyp compiled config (`compiled-tool/gallbladder-polyp-decision`). */
import type { Answers } from "@/lib/decision-tool-core";
import type { CardSpec, CompileConfig } from "@/lib/reasoning/decision-compiler";
import { loadCompiledToolConfig } from "./_convex";

/** The guideline's rule: any one of the four named factors. With none, an unreported shape leaves it uncertain. */
export const polypRiskOf = (a: Answers) =>
  a.age === "gt60" || a.psc === "yes" || a.asian === "yes" || a.shape === "sessile"
    ? "one-or-more"
    : a.shape === "unknown"
      ? "uncertain"
      : "none";

/** The model's growth course from the size now and the comparison with earlier scans. Reaching 10 mm outranks growth. */
export const polypGrowthOf = (a: Answers) => {
  const ge10 = a.size === "ge10";
  return ({ first: "first", stable: ge10 ? "stable-large" : "stable", grew: ge10 ? "reached" : "grew", gone: "gone" } as Record<string, string>)[a.course];
};

export const gallbladderPolypConfig: CompileConfig = loadCompiledToolConfig("gallbladder-polyp-decision", {
  risk: polypRiskOf,
  growth: polypGrowthOf,
});

export const GALLBLADDER_POLYP_CARDS: CardSpec[] = gallbladderPolypConfig.cards!;
