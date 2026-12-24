import type { TranslationWave } from "@/lib/reasoning/translation-wave";
import { translationWave1Pilot } from "./translation-wave-1-pilot-2026-12";
import { translationWave2 } from "./translation-wave-2-2026-12";
import { translationWave3 } from "./translation-wave-3-2026-12";
import { translationWave4 } from "./translation-wave-4-2026-12";
import { translationWave5cHaem } from "./translation-wave-5c-haem-2026-12";
import { translationWave5dGuGyn } from "./translation-wave-5d-gu-gyn-2026-12";
import { translationWave5bGi } from "./translation-wave-5b-gi-2026-12";
import { translationWave5eThoracicNeuroSkinSarcoma } from "./translation-wave-5e-thoracic-neuro-skin-sarcoma-2026-12";
import { translationWave5aBreast } from "./translation-wave-5a-breast-2026-12";
import { translationWave6aEnvelope } from "./translation-wave-6a-envelope-2026-12";
import { translationWave6bEnvelope } from "./translation-wave-6b-envelope-2026-12";
import { translationWave6cEnvelope } from "./translation-wave-6c-envelope-2026-12";
import { translationWave6dEnvelope } from "./translation-wave-6d-envelope-2026-12";
import { translationWave6eEnvelope } from "./translation-wave-6e-envelope-2026-12";
import { translationWave6fEnvelope } from "./translation-wave-6f-envelope-2026-12";
import { translationWave6gEnvelope } from "./translation-wave-6g-envelope-2026-12";
import { translationWave6hEnvelope } from "./translation-wave-6h-envelope-2026-12";
import { translationWave7aPairs } from "./translation-wave-7a-pairs-2026-12";
import { translationWave7bPairs } from "./translation-wave-7b-pairs-2026-12";
import { translationWave7cPairs } from "./translation-wave-7c-pairs-2026-12";
import { translationWave7dPairs } from "./translation-wave-7d-pairs-2026-12";
import { translationWave7ePairs } from "./translation-wave-7e-pairs-2026-12";
import { translationWave6iEnvelope } from "./translation-wave-6i-envelope-2026-12";
import { translationWave8aAnchored } from "./translation-wave-8a-anchored-2026-12";
import { translationWave8bAnchored } from "./translation-wave-8b-anchored-2026-12";
import { translationWave8cAnchored } from "./translation-wave-8c-anchored-2026-12";
import { translationWave8dAnchored } from "./translation-wave-8d-anchored-2026-12";

/**
 * Append-only registry of typed translation waves overlaid onto materialized Convex slices
 * in `src/data/reasoning/index.ts`. Waves stay idempotent once promoted into a newer Convex edition.
 */
export const TRANSLATION_WAVES: readonly TranslationWave[] = [
  translationWave1Pilot,
  translationWave2,
  translationWave3,
  translationWave4,
  translationWave5cHaem,
  translationWave5dGuGyn,
  translationWave5bGi,
  translationWave5eThoracicNeuroSkinSarcoma,
  translationWave5aBreast,
  translationWave6aEnvelope,
  translationWave6bEnvelope,
  translationWave6cEnvelope,
  translationWave6dEnvelope,
  translationWave6eEnvelope,
  translationWave6fEnvelope,
  translationWave6gEnvelope,
  translationWave6hEnvelope,
  translationWave7aPairs,
  translationWave7bPairs,
  translationWave7cPairs,
  translationWave7dPairs,
  translationWave7ePairs,
  translationWave6iEnvelope,
  translationWave8aAnchored,
  translationWave8bAnchored,
  translationWave8cAnchored,
  translationWave8dAnchored,
];
