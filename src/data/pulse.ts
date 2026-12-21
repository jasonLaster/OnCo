import { siteContentData } from "@/lib/convex-site";

export type Sentiment = "promising" | "cautious" | "negative" | "neutral";

export type PulseItem = { sourceId: string; title: string; oneLine: string; url: string; date: string; refs: string[]; sentiment: Sentiment };

export type PulseTheme = { id: string; title: string; synthesis: string; sourceIds: string[]; refs: string[]; heat: 1 | 2 | 3 | 4 | 5 };

const _data = siteContentData<{
  pulseAsOf: string;
  pulseItems: PulseItem[];
  pulseThemes: PulseTheme[];
}>("catalog/pulse");

/**
 * Research pulse: what the leading sources are saying right now, and the cross-source themes.
 * Every item links to a real page read on the date shown. Refs are OnCo entity ids.
 * Rebuild this file when the field moves; the page shows `pulseAsOf`.
 */
export const pulseAsOf: string = _data.pulseAsOf;
export const pulseItems: PulseItem[] = _data.pulseItems;
export const pulseThemes: PulseTheme[] = _data.pulseThemes;
