import { siteContentData } from "@/lib/convex-site";
import type { TermInput } from "@/lib/schema";

export type LawJurisdiction = "us" | "eu" | "uk" | "de" | "fr" | "jp" | "cn" | "in" | "intl";

export type LawTheme = "approval" | "paying" | "testing" | "data" | "prevention";

export type LawInstrument = "statute" | "regulation" | "guidance" | "court ruling" | "scheme" | "treaty" | "declaration";

export type LawIndexRow = { id: string; jurisdiction: LawJurisdiction; year: number; instrument: LawInstrument; themes: LawTheme[] };

const _data = siteContentData<{
  LAW_JURISDICTIONS: Record<LawJurisdiction, string>;
  LAW_THEMES: Record<LawTheme, { label: string; blurb: string }>;
  LAW_INDEX: LawIndexRow[];
  lawTerms: TermInput[];
  tldrZh: Record<string, string>;
}>("catalog/law-wave");

export const LAW_JURISDICTIONS: Record<LawJurisdiction, string> = _data.LAW_JURISDICTIONS;
export const LAW_THEMES: Record<LawTheme, { label: string; blurb: string }> = _data.LAW_THEMES;
/** Every law on the /law/ page, including the pre-existing regulatory terms it groups alongside the new ones. */
export const LAW_INDEX: LawIndexRow[] = _data.LAW_INDEX;
export const lawTerms: TermInput[] = _data.lawTerms;
/** Simplified Chinese TL;DRs for the new law terms, to be merged into src/data/i18n/zh.ts by the i18n owner. */
export const tldrZh: Record<string, string> = _data.tldrZh;
