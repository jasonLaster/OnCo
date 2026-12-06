/**
 * Shared constants for the DIPG evidence files (dipg-evidence*.ts), facet C of the deep dive on diffuse intrinsic
 * pontine glioma and diffuse midline glioma, 30 November 2026. Not a deep-dive entry point: it exports no `Spike`.
 *
 * How the numbers were obtained. Every ClinicalTrials.gov field (registry id, status, phase, start date, enrolment,
 * sponsor, reason for stopping) was read from the ClinicalTrials.gov v2 API on 30 November 2026 and cached before
 * anything was written. The other registries were read the same day where they answer a program: ISRCTN through its
 * query API, the EU Clinical Trials Register through its search pages, and the EU Clinical Trials Information System
 * through its public search endpoint. Every paper was resolved through the Europe PMC REST API by title or by the
 * PubMed id the registry itself cites, and the figures quoted come from the indexed abstract of the record that came
 * back, read as raw text, not from memory.
 *
 * Where a trial or a paper already had a record in the corpus it is referenced by id and supplemented, never
 * written a second time.
 */
export const asOf = "2026-11-30";

export const ct = (nct: string) => ({ label: `ClinicalTrials.gov ${nct}`, url: `https://clinicaltrials.gov/study/${nct}` });
export const isrctn = (n: string) => ({ label: `ISRCTN registry ${n}`, url: `https://www.isrctn.com/${n}` });
export const euctr = (n: string) => ({ label: `EU Clinical Trials Register ${n}`, url: `https://www.clinicaltrialsregister.eu/ctr-search/search?query=${n}` });
export const ctis = (n: string) => ({ label: `EU Clinical Trials Information System ${n}`, url: `https://euclinicaltrials.eu/search-for-clinical-trials/?lang=en&EUCT=${n}` });
export const doi = (d: string, label: string) => ({ label, url: `https://doi.org/${d}` });
export const pubmed = (pmid: string) => ({ label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });
export const epmc = (pmid: string) => ({ label: "Europe PMC", url: `https://europepmc.org/article/MED/${pmid}` });
export const link = (label: string, url: string) => ({ label, url });

/** The cancer records this facet links to. All four existed in the corpus on 30 November 2026; facet A owns any new one. */
export const CX = {
  dipg: "dipg-dmg",
  phgg: "paediatric-high-grade-glioma",
  gbm: "glioblastoma",
  brain: "brain-tumours",
} as const;

export const DIPG_ROADMAP = "dipg-roadmap";
