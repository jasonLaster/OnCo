import { siteContentData } from "@/lib/convex-site";

const _data = siteContentData<{
  ISO3_TO_ISO2: Record<string, string>;
  CTGOV_COUNTRY: Record<string, string>;
  EU_MEMBERS: string[];
  PART_OF: Record<string, string>;
  DISPLAY_NAME: Record<string, string>;
}>("country/_codes");

/**
 * Country codes for the automatic country pages (/countries/<iso2>/, src/app/countries/[iso]/page.tsx).
 *
 * GLOBOCAN keys its countries by ISO 3166-1 alpha-3 and its numeric code; the corpus keys institutions and companies
 * by alpha-2, and the URL is alpha-2 as the deep dives are. Read on 11 November 2026 and kept as data so a page never
 * guesses a code:
 *
 * - ISO3_TO_ISO2: every country in public/globocan/countries.json. The alpha-2 code for each alpha-3 was read from
 *   the World Bank country API (https://api.worldbank.org/v2/country?format=json&per_page=400, fields `id` and
 *   `iso2Code`) and from the ISO 3166 table at https://github.com/lukes/ISO-3166-Countries-with-Regional-Codes
 *   (all/all.json), and GLOBOCAN's own numeric code (`isonum`) matched that table's numeric code for every one.
 *   The two sources agree on all 182 countries the World Bank lists. French Guiana (GF), Guadeloupe (GP),
 *   Martinique (MQ) and La Réunion (RE), which IARC reports apart from metropolitan France and the World Bank does
 *   not list, rest on the ISO table with GLOBOCAN's numeric code agreeing (254, 312, 474, 638).
 *   src/lib/country-pages.test.ts fails if GLOBOCAN gains a country that is not here.
 * - CTGOV_COUNTRY: the country names ClinicalTrials.gov writes in a study's locations, as captured in
 *   src/data/trial-participation.ts, to alpha-2. The test fails on any captured name that has no entry, so a new
 *   fetch cannot silently drop a country's trials.
 * - EU_MEMBERS: the 27 member states listed at https://european-union.europa.eu/principles-countries-history/eu-countries_en
 *   (read 11 November 2026). An EU centralised authorisation covers each of them, which is what the approvals
 *   sentence on an automatic page relies on.
 * - PART_OF: GLOBOCAN entries that do not get a page of their own. The owner decided on 11 November 2026 that France's
 *   overseas departments, which IARC reports apart from metropolitan France, belong on the France deep dive
 *   (/countries/fr/#overseas) rather than on four automatic pages.
 * - DISPLAY_NAME: a shorter reading name where IARC's name is the formal or inverted form ("Iran, Islamic Republic
 *   of"). The GLOBOCAN name is still printed beside the figures it labels.
 */
export const ISO3_TO_ISO2: Record<string, string> = _data.ISO3_TO_ISO2;
export const CTGOV_COUNTRY: Record<string, string> = _data.CTGOV_COUNTRY;
export const EU_MEMBERS: ReadonlySet<string> = new Set(_data.EU_MEMBERS);
export const PART_OF: Record<string, string> = _data.PART_OF;
export const DISPLAY_NAME: Record<string, string> = _data.DISPLAY_NAME;
