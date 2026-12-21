/**
 * Thin Convex-backed facade for printed interval inconsistencies (`siteContent` row `"paper-inconsistencies"`).
 */
import { siteContentData } from "@/lib/convex-site";

export type PrintedIntervalInconsistency = {
  pmid: string;
  /** Where the interval sits in the result, as `storedIntervals` names it: `groups[0].confidenceInterval`. */
  path: string;
  /** The estimate and interval as printed, exactly as the result's source or context quote holds them. */
  printed: string;
};

type PaperInconsistenciesPayload = {
  sourceFile: string;
  items: PrintedIntervalInconsistency[];
};

export const printedIntervalInconsistencies: PrintedIntervalInconsistency[] =
  siteContentData<PaperInconsistenciesPayload>("paper-inconsistencies").items;
