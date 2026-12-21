/** Thin Convex-backed facade for the GTN compiled config (`compiled-tool/gtn-treatment-decision`). */
import type { CompileConfig } from "@/lib/reasoning/decision-compiler";
import { loadCompiledToolConfig } from "./_convex";

export const gtnTreatmentConfig: CompileConfig = loadCompiledToolConfig("gtn-treatment-decision");
