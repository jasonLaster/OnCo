/** Thin Convex-backed facade for the pancreatic first-treatment compiled config (`compiled-tool/pancreatic-first-decision`). */
import type { CompileConfig } from "@/lib/reasoning/decision-compiler";
import { loadCompiledToolConfig } from "./_convex";

export const pancreaticFirstTreatmentCompiledConfig: CompileConfig = loadCompiledToolConfig("pancreatic-first-decision");
