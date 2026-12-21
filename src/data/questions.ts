import { siteContentData } from "@/lib/convex-site";

/**
 * Hand-written "questions to ask your oncologist", keyed by cancer id.
 * Generic questions for any cancer are generated in src/lib/questions.ts.
 * Settings are free text but should match the cancer's standardOfCare settings where possible.
 */
export type Question = { setting: string; question: string; why: string };

const _data = siteContentData<{
  questions: Record<string, Question[]>;
}>("clinical-guide/questions");

export const questions: Record<string, Question[]> = _data.questions;
