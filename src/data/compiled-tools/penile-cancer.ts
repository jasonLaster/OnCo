/** Thin Convex-backed facade for the penile cancer compiled config (`compiled-tool/penile-cancer-decision`). */
import type { CompileConfig } from "@/lib/reasoning/decision-compiler";
import { loadCompiledToolConfig } from "./_convex";

export const penileCancerConfig: CompileConfig = loadCompiledToolConfig("penile-cancer-decision");
