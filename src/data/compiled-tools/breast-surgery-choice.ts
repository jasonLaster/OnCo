/** Thin Convex-backed facade for the breast surgery compiled config (`compiled-tool/breast-surgery-decision`). */
import type { Answers } from "@/lib/decision-tool-core";
import type { CardSpec, CompileConfig } from "@/lib/reasoning/decision-compiler";
import { loadCompiledToolConfig } from "./_convex";

const plan = (a: Answers): string => {
  if (a.extent === "multiple") return "multiple";
  const omit = a.lowrisk === "yes" && a.nodes !== "biopsy-positive";
  if (a.radiotherapy === "cannot") return omit ? "prior-rt-omit" : "prior-rt";
  if (a.extent === "large-relative") return omit ? "large-omit" : "large";
  return omit ? "small-omit" : "small";
};

export const breastSurgeryChoiceCompiledConfig: CompileConfig = loadCompiledToolConfig("breast-surgery-decision", {
  plan,
});

export const BREAST_SURGERY_CHOICE_CARDS: CardSpec[] = breastSurgeryChoiceCompiledConfig.cards!;
