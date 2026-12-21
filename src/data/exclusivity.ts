import { siteContentData } from "@/lib/convex-site";

/**
 * Patent and regulatory exclusivity expiry per product, with biosimilar and generic entrants.
 *
 * Rules: `patent` rows are the expiry year of the key compound or composition patent as the marketing
 * company discloses it in its annual report or Form 10-K (supplementary protection certificates and patent
 * term extensions included where the company states them). `regulatory` rows are computed from the first
 * approval date: US biologics get 12 years of reference-product exclusivity (BPCIA), US new chemical
 * entities 5 years (Hatch-Waxman), EU products 8 years of data plus 2 years of market protection. Regulatory
 * dates are therefore deterministic and can be checked against the FDA Purple Book, the Orange Book and
 * the EMA product page linked from each row. Entrant dates are as reported by the entrant or regulator.
 * Later-expiring secondary patents (formulation, method of use) often extend practical exclusivity; the
 * rows here are floors, not forecasts. Where a figure is not public the row is omitted.
 */
export type ExRegion = "US" | "EU" | "JP";

export type ExclusivityRow = { region: ExRegion; kind: "patent" | "regulatory"; year: number; note?: string; source: string };

export type Entrant = { name: string; type: "biosimilar" | "generic"; region: ExRegion; date: string; status: "launched" | "approved" | "filed" | "phase-3" | "settled"; source?: string; note?: string };

export type DrugExclusivity = { drugId: string; rows: ExclusivityRow[]; entrants: Entrant[]; note?: string };

const _data = siteContentData<{
  PURPLE_BOOK: string;
  ORANGE_BOOK: string;
  exclusivity: DrugExclusivity[];
}>("guideline/exclusivity");

export const PURPLE_BOOK: string = _data.PURPLE_BOOK;
export const ORANGE_BOOK: string = _data.ORANGE_BOOK;
export const exclusivity: DrugExclusivity[] = _data.exclusivity;

export const exclusivityFor = (drugId: string) => exclusivity.find((e) => e.drugId === drugId);

/** Earliest exclusivity end across all rows for a product, or undefined when only entrants are recorded. */
export function earliestExpiry(e: DrugExclusivity): number | undefined {
  return e.rows.length ? Math.min(...e.rows.map((r) => r.year)) : undefined;
}
