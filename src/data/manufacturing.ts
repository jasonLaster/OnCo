import { siteContentData } from "@/lib/convex-site";

/**
 * Manufacturing capacity map: where ADCs are conjugated, viral vectors and cell therapies are made, and
 * medical radioisotopes are produced. Contract manufacturers (CDMOs) and in-house sites.
 *
 * Rules: every site has a source (the operator's own facility page or announcement). `capacity` is a plain
 * statement of what the operator says the site does; quantities appear only when the operator has published
 * them. `customers` are corpus company ids for publicly announced relationships only. Coordinates are the
 * city, not the plant gate. Isotope supply status lives in `isotopes.ts`; this file is about sites.
 */
export type Capability = "adc-conjugation" | "payload-linker" | "antibody-drug-substance" | "viral-vector" | "cell-therapy" | "plasmid-mrna" | "radioisotope" | "radiopharmaceutical" | "fill-finish";

export type SiteOwnership = "cdmo" | "in-house" | "public";

export type ManufacturingSite = {
  id: string;
  name: string;
  operatorId?: string;
  operator: string;
  ownership: SiteOwnership;
  city: string;
  country: string;
  lat: number;
  lng: number;
  capabilities: Capability[];
  capacity: string;
  customers: string[];
  /** Products made at the site, when public. */
  drugs?: string[];
  /** Bottleneck this capacity relieves, when one exists in the corpus. */
  bottleneckId?: string;
  source: { label: string; url: string };
  asOf: string;
};

const _data = siteContentData<{
  CAPABILITY_LABEL: Record<Capability, string>;
  CAPABILITY_COLOR: Record<Capability, string>;
  manufacturingSites: ManufacturingSite[];
}>("catalog/manufacturing");

export const CAPABILITY_LABEL: Record<Capability, string> = _data.CAPABILITY_LABEL;
export const CAPABILITY_COLOR: Record<Capability, string> = _data.CAPABILITY_COLOR;
export const manufacturingSites: ManufacturingSite[] = _data.manufacturingSites;

const asOf = "2026-09-09";

export const sitesFor = (companyId: string) => manufacturingSites.filter((s) => s.operatorId === companyId || s.customers.includes(companyId));
