/** Thin Convex-backed facade for the colorectal adjuvant compiled config (`compiled-tool/colon-adjuvant-decision`). */
import type { Answers } from "@/lib/decision-tool-core";
import type { CardSpec, CompileConfig } from "@/lib/reasoning/decision-compiler";
import { loadCompiledToolConfig } from "./_convex";

const stage3 = (a: Answers): string => {
  if (a.stage !== "stage3") return "not-stage3";
  if (a.site !== "rectum") return "colon";
  return a.preop === "chemoradiotherapy" ? "rectal-crt" : "rectal-short";
};

export const colorectalAdjuvantChemotherapyCompiledConfig: CompileConfig = loadCompiledToolConfig("colon-adjuvant-decision", {
  stage3,
});

export const COLORECTAL_ADJUVANT_CARDS: CardSpec[] = colorectalAdjuvantChemotherapyCompiledConfig.cards!;
