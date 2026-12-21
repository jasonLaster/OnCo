import { siteContentData } from "@/lib/convex-site";
import type { CollectionInput, ExternalLink } from "@/lib/schema";

/**
 * Free in oncology: programmes, services and organisations that give patients, families and researchers
 * something at no charge. Programmes and organisations are `collection` records (they get a page, search and
 * translations); `freeServices` is the typed list /free/ renders, grouped, with who is eligible and where.
 * Plain English, UK spelling, no figures beyond what the linked page states. Nothing here is medical advice.
 */
export type FreeGroup = "testing" | "screening" | "hpv" | "helplines" | "travel" | "second-opinion" | "trials" | "drugs" | "genetics" | "survivorship" | "wigs" | "data";

/** One free thing a person can get. `collection` is the OnCo record for the programme (a collection above, or an existing company record); `entityIds` are OnCo pages to show as pills. */
export type FreeService = {
  id: string;
  group: FreeGroup;
  name: string;
  /** Who is eligible, in plain words. */
  who: string;
  /** Country or region, short. */
  where: string;
  /** What you get. */
  what: string;
  url: string;
  /** Free phone number, when the service is a helpline. */
  phone?: string;
  collection?: string;
  entityIds?: string[];
  /** An OnCo page that goes deeper. */
  internal?: { href: string; label: string };
};

const _data = siteContentData<{
  FREE_GROUPS: Array<{ id: FreeGroup; title: string; blurb: string }>;
  freeCollections: CollectionInput[];
  freeServices: FreeService[];
}>("catalog/free-wave");

export const FREE_GROUPS: Array<{ id: FreeGroup; title: string; blurb: string }> = _data.FREE_GROUPS;
/** Collection records for the free programmes and organisations. Same-group records reference each other so every record has an inbound link. */
export const freeCollections: CollectionInput[] = _data.freeCollections;
export const freeServices: FreeService[] = _data.freeServices;
