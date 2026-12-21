/**
 * How second opinions work, region by region: who refers, whether you can self-refer, what records to
 * bring, remote-review services, cost and timing. Plain language, each region with checkable sources.
 * Used by /second-opinion/. Costs are qualitative unless a linked page states a figure.
 */
import { siteContentData } from "@/lib/convex-site";
import type { Region } from "@/data/regional-approvals";

export type RemoteReview = { name: string; url: string; note: string; /** Only when the linked page publishes a price. */ cost?: string };

export type SourceLink = { label: string; url: string };

export type ReferralRoute = {
  region: Region;
  title: string;
  /** Plain steps: who refers, whether self-referral is possible, what to send. */
  howItWorks: string[];
  remoteReview: RemoteReview[];
  cost: string;
  timeline?: string;
  sources: SourceLink[];
  asOf: string;
};

const _data = siteContentData<{
  REGION_COUNTRIES: Record<Region, string[]>;
  referralRoutes: ReferralRoute[];
}>("clinical-guide/referral-routes");

/** ISO 3166-1 alpha-2 codes that fall under each region switcher value. */
export const REGION_COUNTRIES: Record<Region, string[]> = _data.REGION_COUNTRIES;
export const referralRoutes: ReferralRoute[] = _data.referralRoutes;

export function regionForCountry(iso2: string): Region | undefined {
  for (const [r, list] of Object.entries(REGION_COUNTRIES) as Array<[Region, string[]]>) if (list.includes(iso2)) return r;
  return undefined;
}

export function referralRouteFor(region: Region): ReferralRoute | undefined {
  return referralRoutes.find((r) => r.region === region);
}
