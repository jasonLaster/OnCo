import _raw from "../../.convex-edition/client/content/spread.json";

/**
 * Metastatic spread patterns: where each cancer usually goes when it spreads, ranked by frequency tier,
 * with the sources behind the ranking. Tiers are used rather than precise percentages because the numbers
 * depend on the series (autopsy, registry at diagnosis, or over the disease course); a `pct` string is
 * given only where a source states it. Ids in `cancer` are cancer entities; `region` keys are body-map
 * regions (src/data/body-regions.ts) or the extra anchors in SPREAD_ANCHORS. Checked by spread.test.ts.
 *
 * Sources used across entries:
 *  - Disibio G, French SW. Metastatic patterns of cancers: results from a large autopsy study. Arch Pathol Lab Med 2008.
 *  - Budczies J et al. The landscape of metastatic progression patterns across major human cancers. Oncotarget 2015.
 *  - Riihimäki M et al. Metastatic sites and survival in lung cancer. Lung Cancer 2014; Patterns of metastasis in colon and rectal cancer. Sci Rep 2016; Clinical landscape of cancer metastases. Cancer Med 2018.
 *  - Coleman RE. Clinical features of metastatic bone disease and risk of skeletal morbidity. Clin Cancer Res 2006.
 *  - Aupérin A et al. Prophylactic cranial irradiation for patients with small-cell lung cancer in complete remission. NEJM 1999.
 */
export type SpreadTier = "most common" | "common" | "less common" | "rare";

export type SpreadSite = { site: string; region: string; tier: SpreadTier; pct?: string; note?: string };

export type Spread = {
  cancer: string;
  primary: string;
  sites: SpreadSite[];
  sources: string[];
  note?: string;
  /** One line, from this cancer's own records, on what treats advanced disease; shown above every map. */
  whatHelps: string;
};

const _data = _raw as unknown as {
  SPREAD_LABELS: { readonly title: "Where advanced disease reaches, and what treats it"; readonly short: "Advanced disease and what treats it"; readonly fold: "where advanced disease can reach, and what treats it"; readonly why: "The sites decide which scans are done at staging and follow-up, and every site listed has a treatment approach."; readonly reassurance: "Most people reading this do not have advanced disease. The map describes what can happen over the whole course of the illness, across autopsy and registry series; today's staging scans find spread earlier, and each site has treatments, from focused radiotherapy for a few spots to drugs that reach the brain."; readonly caption: "Arrow weight follows how often a site is involved across series; not to scale."; };
  SPREAD_ANCHORS: Record<string, { label: string; at: [number, number] }>;
  SPREAD: Spread[];
  SPREAD_CANCER_IDS: string[];
};

/** Reader-facing labels for the maps. Advanced disease is framed by what treats it, not by where it goes. */
export const SPREAD_LABELS: { readonly title: "Where advanced disease reaches, and what treats it"; readonly short: "Advanced disease and what treats it"; readonly fold: "where advanced disease can reach, and what treats it"; readonly why: "The sites decide which scans are done at staging and follow-up, and every site listed has a treatment approach."; readonly reassurance: "Most people reading this do not have advanced disease. The map describes what can happen over the whole course of the illness, across autopsy and registry series; today's staging scans find spread earlier, and each site has treatments, from focused radiotherapy for a few spots to drugs that reach the brain."; readonly caption: "Arrow weight follows how often a site is involved across series; not to scale."; } = _data.SPREAD_LABELS;
/** Anchors (400 × 980 body-map space) for sites that are not body-map regions. */
export const SPREAD_ANCHORS: Record<string, { label: string; at: [number, number] }> = _data.SPREAD_ANCHORS;
export const SPREAD: Spread[] = _data.SPREAD;
export const SPREAD_CANCER_IDS: string[] = _data.SPREAD_CANCER_IDS;

export function spreadFor(cancerId: string): Spread | undefined { return SPREAD.find((s) => s.cancer === cancerId); }
