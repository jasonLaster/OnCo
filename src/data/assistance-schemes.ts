import { siteContentData } from "@/lib/convex-site";

/**
 * National and charitable schemes that help pay for cancer care, by country. Plain language, each with the
 * official page and a source. Figures are quoted only where the linked page states them; everything else is
 * qualitative. Complements drug.access[] (per-product reimbursement and manufacturer programmes) on /assistance/.
 */
export type AssistanceScheme = {
  id: string;
  /** ISO 3166-1 alpha-2, or "EU" for union-wide schemes. */
  country: string;
  name: string;
  /** Who it is for, in plain words. */
  who: string;
  /** What it gives. */
  what: string;
  /** How to get it: plain steps. */
  how: string[];
  url: string;
  source: { label: string; url: string };
  kind: "public" | "charity" | "manufacturer" | "legal";
  asOf: string;
};

const _data = siteContentData<{
  assistanceSchemes: AssistanceScheme[];
  ASSISTANCE_COUNTRIES: Record<string, string>;
}>("clinical-guide/assistance-schemes");

export const assistanceSchemes: AssistanceScheme[] = _data.assistanceSchemes;
/** Country labels for the assistance navigator's filter. */
export const ASSISTANCE_COUNTRIES: Record<string, string> = _data.ASSISTANCE_COUNTRIES;
