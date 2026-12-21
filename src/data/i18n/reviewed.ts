import type { Lang } from "@/lib/layer";
import { siteReviewedTranslations } from "@/lib/convex-site";

/**
 * Translation review track. Every translated TL;DR in src/data/i18n/*.ts is machine-assisted and
 * unreviewed until a named speaker of the language signs it off here. `TldrText` shows
 * "MT" (machine-assisted) until an entry exists, then "Reviewed"; /review/ shows coverage per language.
 *
 * Backed by the `reviewed` flag on rows in the pinned Convex site dataset (`siteTranslations`).
 */
export type TranslationReview = { lang: Exclude<Lang, "en">; reviewer: string; role?: string; date: string; note?: string; url?: string; coi?: string };

function loadReviewed(): Record<string, TranslationReview[]> {
  const byEntity = siteReviewedTranslations();
  const out: Record<string, TranslationReview[]> = {};
  for (const [entityId, langs] of Object.entries(byEntity)) {
    const entries: TranslationReview[] = [];
    for (const lang of Object.keys(langs)) {
      if (lang === "en") continue;
      entries.push({ lang: lang as Exclude<Lang, "en">, reviewer: "Reviewed translator", date: "" });
    }
    if (entries.length) out[entityId] = entries;
  }
  return out;
}

export const reviewed: Record<string, TranslationReview[]> = loadReviewed();
