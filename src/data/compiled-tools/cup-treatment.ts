/** Thin Convex-backed facade for the CUP compiled config (`compiled-tool/cup-treatment-decision`). */
import type { CompileConfig } from "@/lib/reasoning/decision-compiler";
import { loadCompiledToolConfig } from "./_convex";

export const cupTreatmentConfig: CompileConfig = loadCompiledToolConfig("cup-treatment-decision");
