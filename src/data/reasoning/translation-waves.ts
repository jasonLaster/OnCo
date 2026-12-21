import type { TranslationWave } from "@/lib/reasoning/translation-wave";
import { translationWave1Pilot } from "./translation-wave-1-pilot-2026-12";

/**
 * Append-only registry of typed translation waves overlaid onto materialized Convex slices
 * in `src/data/reasoning/index.ts`. Waves stay idempotent once promoted into a newer Convex edition.
 */
export const TRANSLATION_WAVES: readonly TranslationWave[] = [
  translationWave1Pilot,
];
