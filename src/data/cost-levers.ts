/**
 * Getting the cost of cancer care down: the data behind /costs/.
 *
 * Solution first. Each cost driver is paired with what is already being done (with the document that says so
 * and the year) and what could be done next, pointing at idea records in src/data/ideas-waves/wave-costs.ts.
 * Savings figures appear only as the cited report states them. UK spelling; no invented numbers.
 */
import { siteContentData } from "@/lib/convex-site";
import type { Src, Fact } from "./coverage-rankings";

export type CostDriver = {
  id: string;
  /** The driver, named plainly. */
  name: string;
  /** One or two sentences on the mechanism: why this raises the bill. */
  mechanism: string;
  /** What is already happening, each with year and source. */
  beingDone: Fact[];
  /** Ids of idea records (kind "idea") that attack this driver. */
  ideas: string[];
  /** Ids of bottleneck records this driver sits in. */
  bottlenecks: string[];
  /** Further reading. */
  links?: Src[];
};

const _data = siteContentData<{
  COST_DRIVERS: CostDriver[];
}>("catalog/cost-levers");

export const COST_DRIVERS: CostDriver[] = _data.COST_DRIVERS;
