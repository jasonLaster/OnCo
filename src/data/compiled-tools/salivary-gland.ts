/** Thin Convex-backed facade for the salivary gland compiled config (`compiled-tool/salivary-gland-decision`). */
import type { CompileConfig } from "@/lib/reasoning/decision-compiler";
import { loadCompiledToolConfig } from "./_convex";

export const salivaryGlandConfig: CompileConfig = loadCompiledToolConfig("salivary-gland-decision");
