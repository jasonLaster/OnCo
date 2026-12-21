import { siteContentData } from "@/lib/convex-site";

/**
 * Deal and licensing map: the licences, acquisitions and co-development agreements that moved oncology
 * assets between companies.
 *
 * Rules: dates are the announcement date at the finest resolution we can source (YYYY-MM-DD, YYYY-MM or
 * YYYY). Money is as stated in the announcement: `upfront` is cash paid at signing (plus any stated
 * non-contingent payments), `total` is the headline "up to" figure including milestones. Where a number is
 * not public the field is left empty; nothing is estimated. Parties are company ids when the company is in
 * the corpus, otherwise a name with an ISO country code so the flow diagram can place it. `assets` are
 * product ids in the corpus; `assetText` names the assets in words for deals whose products are not (yet)
 * objects here.
 */
export type DealType = "licence" | "acquisition" | "co-development" | "option";

export type Party = { id?: string; name: string; /** ISO 3166-1 alpha-2, used when the party is not a corpus company. */ country?: string };

export type Deal = {
  id: string;
  date: string;
  type: DealType;
  /** Seller, licensor or acquired company. */
  from: Party;
  /** Buyer, licensee or acquirer. */
  to: Party;
  assets: string[];
  assetText: string;
  upfront?: string;
  total?: string;
  territories: string;
  refs?: string[];
  note?: string;
  source: string;
  status?: "announced" | "closed" | "terminated";
};

const _data = siteContentData<{
  deals: Deal[];
  DEAL_TYPE_LABEL: Record<DealType, string>;
}>("catalog/deals");

export const deals: Deal[] = _data.deals;
export const DEAL_TYPE_LABEL: Record<DealType, string> = _data.DEAL_TYPE_LABEL;

export const dealsFor = (id: string) => deals.filter((d) => d.from.id === id || d.to.id === id || d.assets.includes(id));
