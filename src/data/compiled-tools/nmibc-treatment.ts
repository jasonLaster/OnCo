/** Thin Convex-backed facade for the NMIBC compiled config (`compiled-tool/nmibc-treatment-decision`). */
import type { CompileConfig } from "@/lib/reasoning/decision-compiler";
import { loadCompiledToolConfig } from "./_convex";

export const nmibcTreatmentConfig: CompileConfig = loadCompiledToolConfig("nmibc-treatment-decision");
