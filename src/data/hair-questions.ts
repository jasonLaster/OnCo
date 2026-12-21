import { siteContentData } from "@/lib/convex-site";
import type { Question } from "./questions";

const _data = siteContentData<{
  BEFORE: string;
  COOLING: string;
  DURING: string;
  BROWS: string;
  AFTER: string;
  PERSISTENT: string;
  ENDOCRINE: string;
  RADIOTHERAPY: string;
  WIGS: string;
  LIFE: string;
  HAIR_QUESTION_SETTINGS: string[];
  hairQuestions: Question[];
}>("clinical-guide/hair-questions");

/**
 * QUESTIONS TO ASK ABOUT HAIR, BY SETTING. Written 2 October 2026.
 *
 * Hand-written in the shape the cancer question sets use (src/data/questions.ts: setting, question, why), but
 * keyed by the moment in treatment rather than by a cancer, because hair loss crosses every diagnosis and the
 * person reading may not know which regimen they are on yet. Rendered on /live/hair/ grouped by setting, and
 * checked by src/lib/tone.test.ts alongside the cancer sets.
 *
 * Every "why" names the source it rests on. Where the published evidence does not answer the question, the "why"
 * says that it does not, because a named gap is worth more than a confident guess: the two places this happens
 * are the per-regimen figure for anthracycline-containing chemotherapy, and whether persisting with a cold cap
 * after a poor first cycle changes anything.
 */
export const BEFORE: string = _data.BEFORE;
export const COOLING: string = _data.COOLING;
export const DURING: string = _data.DURING;
export const BROWS: string = _data.BROWS;
export const AFTER: string = _data.AFTER;
export const PERSISTENT: string = _data.PERSISTENT;
export const ENDOCRINE: string = _data.ENDOCRINE;
export const RADIOTHERAPY: string = _data.RADIOTHERAPY;
export const WIGS: string = _data.WIGS;
export const LIFE: string = _data.LIFE;
export const HAIR_QUESTION_SETTINGS: string[] = _data.HAIR_QUESTION_SETTINGS;
export const hairQuestions: Question[] = _data.hairQuestions;
