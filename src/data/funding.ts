import { siteContentData } from "@/lib/convex-site";

/**
 * Where the money in the war on cancer comes from. Every row has a source URL and the year
 * the figure refers to. Figures are as published by the funder; currencies are not converted.
 * If a figure cannot be sourced it is not here.
 */
export type FundingRow = {
  id: string;
  funder: string;
  type: "government" | "charity" | "eu" | "industry";
  country: string;
  amount: string;
  what: string;
  year: string;
  source: string;
  /** OnCo entity ids to link. */
  refs: string[];
  note?: string;
};

const _data = siteContentData<{
  funding: FundingRow[];
}>("catalog/funding");

export const funding: FundingRow[] = _data.funding;
