/** Thin Convex-backed facade for the incidental gallbladder compiled config (`compiled-tool/incidental-gallbladder-decision`). */
import type { CardSpec, CompileConfig } from "@/lib/reasoning/decision-compiler";
import { loadCompiledToolConfig } from "./_convex";

export const incidentalGallbladderCompiledConfig: CompileConfig = loadCompiledToolConfig("incidental-gallbladder-decision");

export const INCIDENTAL_GALLBLADDER_CARDS: CardSpec[] = incidentalGallbladderCompiledConfig.cards!;
