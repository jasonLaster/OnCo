/** Thin Convex-backed facade for the localised prostate compiled config (`compiled-tool/prostate-localised-decision`). */
import type { CardSpec, CompileConfig } from "@/lib/reasoning/decision-compiler";
import { loadCompiledToolConfig } from "./_convex";

export const prostateLocalisedCompiledConfig: CompileConfig = loadCompiledToolConfig("prostate-localised-decision");

export const PROSTATE_LOCALISED_CARDS: CardSpec[] = prostateLocalisedCompiledConfig.cards!;
