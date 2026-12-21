import _raw from "../../.convex-edition/client/content/survival-map.json";

/**
 * Which SEER Cancer Stat Facts site stands for each OnCo cancer. SEER reports by anatomical site, so several
 * OnCo cancers share one site; `shared` says so in plain words and the page repeats it. Cancers with no
 * SEER fact sheet (mesothelioma, neuroendocrine tumours, most paediatric and rare cancers) are absent here
 * and listed as gaps on /survival/. Fact sheets: https://seer.cancer.gov/statfacts/
 */
export type SurvivalSite = { slug: string; seerLabel: string; shared?: string };

const _data = _raw as unknown as {
  SURVIVAL_SITES: Record<string, SurvivalSite>;
  INTERNATIONAL_SOURCES: { label: string; url: string; note: string; }[];
};

export const SURVIVAL_SITES: Record<string, SurvivalSite> = _data.SURVIVAL_SITES;
/** International sources the page points to. No numbers are copied from them; they are cited for readers who need non-US figures. */
export const INTERNATIONAL_SOURCES: { label: string; url: string; note: string; }[] = _data.INTERNATIONAL_SOURCES;
