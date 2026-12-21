/** Thin Convex-backed facade for the neuroblastoma compiled config (`compiled-tool/neuroblastoma-treatment-decision`). */
import type { CompileConfig } from "@/lib/reasoning/decision-compiler";
import { loadCompiledToolConfig } from "./_convex";

export const neuroblastomaTreatmentConfig: CompileConfig = loadCompiledToolConfig("neuroblastoma-treatment-decision");
