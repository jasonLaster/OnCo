/** Thin Convex-backed facade for the low-risk BCC compiled config (`compiled-tool/bcc-treatment-decision`). */
import type { Answers } from "@/lib/decision-tool-core";
import type { CompileConfig } from "@/lib/reasoning/decision-compiler";
import { loadCompiledToolConfig } from "./_convex";

const screen = ({ subtype, site, immune }: Answers): string =>
  subtype === "highrisk" || site === "hzone"
    ? "mohs"
    : immune === "yes"
      ? "immune"
      : site === "lowrisk"
        ? "trunk-limb"
        : "face";

const comparison = ({ priority }: Answers): string => (priority === "cure" ? "surgery" : "alternatives");

export const bccLowRiskTreatmentCompiledConfig: CompileConfig = loadCompiledToolConfig("bcc-treatment-decision", {
  screen,
  comparison,
});
