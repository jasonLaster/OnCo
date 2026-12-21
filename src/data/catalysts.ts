import { siteContentData } from "@/lib/convex-site";

/**
 * Company catalysts for investors and business development: dated regulatory decisions, expected readouts,
 * advisory committees, label decisions, filings and deal closings, each tied to company and product ids.
 *
 * Rules mirror `calendar.ts`: `confirmed` needs a source that states the date; `expected` is our editorial
 * estimate from trial registrations and sponsor statements and can slip by quarters. Dates may be a day
 * (YYYY-MM-DD), a month (YYYY-MM), a quarter (YYYY-Qn) or a year (YYYY). Events already in `calendar.ts`
 * are not repeated here; the /catalysts/ page merges both lists.
 */
export type CatalystKind = "pdufa" | "readout" | "adcom" | "label-decision" | "patent-ruling" | "filing" | "deal-close";

export type Catalyst = {
  id: string;
  date: string;
  kind: CatalystKind;
  title: string;
  /** Company ids with a stake in the outcome. */
  companies: string[];
  /** Product ids the catalyst is about. */
  drugs: string[];
  /** Other entity ids to link (cancers, targets, trials). */
  refs: string[];
  confidence: "confirmed" | "expected";
  note: string;
  source: string;
};

const _data = siteContentData<{
  catalysts: Catalyst[];
}>("guideline/catalysts");

export const catalysts: Catalyst[] = _data.catalysts;
