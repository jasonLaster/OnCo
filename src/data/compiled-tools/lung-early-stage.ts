/** Thin Convex-backed facade for the early-stage lung compiled config (`compiled-tool/nsclc-early-local-decision`). */
import type { CardSpec, CompileConfig } from "@/lib/reasoning/decision-compiler";
import { loadCompiledToolConfig } from "./_convex";

export const lungEarlyStageCompiledConfig: CompileConfig = loadCompiledToolConfig("nsclc-early-local-decision");

export const LUNG_EARLY_STAGE_CARDS: CardSpec[] = lungEarlyStageCompiledConfig.cards!;
