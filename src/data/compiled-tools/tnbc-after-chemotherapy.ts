/** Thin Convex-backed facade for the TNBC after-chemotherapy compiled config (`compiled-tool/tnbc-residual-adjuvant-decision`). */
import type { Answers } from "@/lib/decision-tool-core";
import type { CardSpec, CompileConfig } from "@/lib/reasoning/decision-compiler";
import { loadCompiledToolConfig } from "./_convex";

/** Where a compiled meaning departs from the reference's, so that it prints no figure the graph does not carry. */
export const TNBC_REWORDED: Record<string, { from: string; to: string }> = {
  capecitabine: { from: "about 79 in 100 with capecitabine and 70 in 100 without it", to: "78.8% with capecitabine and 70.3% without it" },
  "no-pembro": { from: "or treatment before December 2022", to: "or treatment before NICE recommended it" },
};

const io = (a: Answers): string => (a.pembro === "yes" ? "given" : a.response === "pcr" ? "pcr-without-io" : "not-given");

export const tnbcAfterChemotherapyCompiledConfig: CompileConfig = loadCompiledToolConfig("tnbc-residual-adjuvant-decision", {
  io,
});

export const TNBC_AFTER_CHEMOTHERAPY_CARDS: CardSpec[] = tnbcAfterChemotherapyCompiledConfig.cards!;
