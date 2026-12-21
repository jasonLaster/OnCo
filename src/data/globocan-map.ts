import _raw from "../../.convex-edition/client/content/globocan-map.json";

/**
 * Maps OnCo cancer ids to GLOBOCAN cancer codes (see public/globocan/countries.json → cancers). The codes are the
 * same in the 2022 and 2024 editions; the file holds GLOBOCAN 2024 since 3 November 2026.
 *
 * GLOBOCAN reports by anatomical site (ICD-10), not by molecular subtype or histology, so several OnCo
 * cancers share one site total and a few have no direct estimate at all. Every such case is stated in
 * `note` and surfaced on the page as a data gap rather than silently approximated.
 *
 *  codes: one code, or several codes that are summed (mutually exclusive ICD ranges, so counts and
 *         age-standardised rates add; cumulative risk does not and is left blank for sums).
 *  shared: true when the site total is shared with other OnCo cancers (subtype split unavailable).
 */
export type GlobocanMapping = { codes: number[]; label: string; note?: string; shared?: boolean };

const _data = _raw as unknown as {
  GLOBOCAN_MAP: Record<string, GlobocanMapping>;
  ALL_CANCERS_CODE: number;
};

export const GLOBOCAN_MAP: Record<string, GlobocanMapping> = _data.GLOBOCAN_MAP;
/** GLOBOCAN's "all cancers" code, C00-97, which includes non-melanoma skin cancer (code 40 excludes it). */
export const ALL_CANCERS_CODE: number = _data.ALL_CANCERS_CODE;
