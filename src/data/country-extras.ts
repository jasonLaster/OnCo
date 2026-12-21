import { siteContentData } from "@/lib/convex-site";

/**
 * Hand-curated country context for the research ranking. Every row carries its sources.
 *
 *  population        millions, World Bank 2024 estimates (rounded)
 *  incidence         GLOBOCAN 2024 age-standardised incidence rate, all cancers (C00-97, code 39), per 100,000 (both sexes).
 *                    Not "excluding non-melanoma skin", which this file said until 25 September 2026: GLOBOCAN's code 40
 *                    for that is null for every country here, so every value has always been the all-cancers one. It matters
 *                    most where a registry counts keratinocyte cancers heavily, which is why the Russia page names the code.
 *  mortality         GLOBOCAN 2024 age-standardised mortality rate, per 100,000 (both sexes)
 *                    On 3 November 2026 every incidence, mortality and population value was re-read against
 *                    public/globocan/countries.json (code 39) and the World Bank 2024 series; 28 rows had at least one value
 *                    that matched neither (Saudi Arabia incidence 122 against 87, Korea 300 against 235, China mortality 129
 *                    against 96) and were corrected. The same day the file moved from GLOBOCAN 2022 to GLOBOCAN 2024 (IARC,
 *                    September 2026) and every rate was re-read from the 2024 file. Some countries moved a long way between
 *                    the editions because IARC changed the sources and methods behind them, not because cancer changed:
 *                    Singapore mortality 111 to 71, Egypt incidence 166 to 138, France incidence 339 to 300.
 *  funder / budget   main public cancer-research funder and an approximate annual figure with year and source
 *  sources           where a row's funder and programmes were read, for the rows re-checked on 17 November 2026. That
 *                    day the unsourced funder and programme entries for Mexico, Iran, France and Taiwan were either
 *                    sourced here or removed: Mexico's named CONAHCYT and listed a hospital as a programme, Iran's named
 *                    NIMAD and a "National Cancer Control Programme", France's named Inserm, the ARC Foundation, Unicancer
 *                    and France Génomique, and Taiwan's named two funders and a "National Cancer Prevention Program".
 *                    None of those had a source on the row. What remains is what a source OnCo has read states. The
 *                    other rows' funders and programmes have not had this check. No page shows this field yet.
 *
 * Figures are approximate and for orientation; follow the source links for exact values.
 * Sources: World Bank population (https://data.worldbank.org/indicator/SP.POP.TOTL); IARC Global Cancer
 * Observatory country fact sheets (https://gco.iarc.who.int/today/en/fact-sheets-populations); funder sites.
 */
export type CountryExtra = {
  name: string;
  population: number;
  incidence?: number;
  mortality?: number;
  funder?: string;
  budget?: string;
  budgetSource?: string;
  programmes?: string[];
  /** Addresses where the funder and programmes on this row were read. */
  sources?: string[];
  gcoUrl?: string;
};

export const countryExtras: Record<string, CountryExtra> = siteContentData<Record<string, CountryExtra>>("country/_extras");
