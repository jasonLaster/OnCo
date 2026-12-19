import type { PaperInput } from "@/lib/schema";
import type { Spike } from "./spikes";

// Europe PMC abstracts and registry records checked on 2026-12-11.
function paper(nct: string, p: Omit<PaperInput, "kind" | "asOf" | "links">): PaperInput {
  return {
    ...p, kind: "paper", asOf: "2026-12-11", tags: ["reasoning-pilot"],
    registrations: [{ registry: "ClinicalTrials.gov", id: nct, url: "https://clinicaltrials.gov/study/" + nct, relation: "primary-study" }],
    links: [
      { label: p.journal, url: "https://doi.org/" + p.doi },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + p.pmid + "/" },
      { label: "ClinicalTrials.gov " + nct, url: "https://clinicaltrials.gov/study/" + nct },
    ],
  };
}

const update = paper("NCT02563002", {
  id: "paper-keynote-177-ann-oncol-2025", name: "KEYNOTE-177 five-year follow-up of pembrolizumab versus chemotherapy in metastatic colorectal cancer with deficient mismatch repair",
  authors: "André T, Shiu KK, Kim TW, et al.", year: 2025, journal: "Annals of Oncology",
  doi: "10.1016/j.annonc.2024.11.012", pmid: "39631622", paperType: "rct", studyRole: "updated-analysis",
  participants: 307, cancers: ["colorectal"], trials: ["keynote-177"], drugs: ["pembrolizumab"],
  tldr: "More people who started with pembrolizumab were alive at five years. Many who started with chemotherapy later had immunotherapy.",
  summary: "After median follow-up of 73.3 months, estimated five-year survival was 54.8% with pembrolizumab and 44.2% with chemotherapy. Of those assigned chemotherapy, 57 switched to pembrolizumab on study and 39 received a checkpoint inhibitor outside the study.",
  whatItMeans: "The comparison follows people according to their starting treatment, including those who later switched.",
  caveats: ["This abstract reports extended follow-up of the same people. The planned final survival test had already taken place."],
});

const tribe = paper("NCT02339116", {
  id: "paper-tribe2-lancet-oncol-2020", name: "TRIBE2 upfront FOLFOXIRI and reintroduction versus sequential doublets with bevacizumab for metastatic colorectal cancer",
  authors: "Cremolini C, Antoniotti C, Rossini D, et al.", year: 2020, journal: "Lancet Oncology",
  doi: "10.1016/S1470-2045(19)30862-9", pmid: "32164906", paperType: "rct", studyRole: "primary-report",
  participants: 679, cancers: ["colorectal"], trials: ["tribe2"], drugs: ["folfoxiri", "folfox", "folfiri", "bevacizumab"],
  tldr: "Starting with three chemotherapy drugs and using them again later delayed a second progression. Severe diarrhoea and low white blood cell counts were more common during initial treatment.",
  summary: "Both groups received bevacizumab. The trial compared FOLFOXIRI with planned reintroduction against modified FOLFOX followed by FOLFIRI. Median time from randomisation to progression on subsequent treatment or death was 19.2 versus 16.4 months.",
  whatItMeans: "The endpoint follows both treatment steps, so it cannot tell us how much each step contributed.",
  caveats: ["The abstract reports an open-label trial in selected patients with untreated, unresectable disease."],
});

const raise = paper("NCT01183780", {
  id: "paper-raise-lancet-oncol-2015", name: "RAISE second-line ramucirumab with FOLFIRI after progression on bevacizumab, oxaliplatin and a fluoropyrimidine",
  authors: "Tabernero J, Yoshino T, Cohn AL, et al.", year: 2015, journal: "Lancet Oncology",
  doi: "10.1016/S1470-2045(15)70127-0", pmid: "25877855", paperType: "rct", studyRole: "primary-report",
  participants: 1072, cancers: ["colorectal"], trials: ["raise"], drugs: ["ramucirumab", "folfiri"],
  tldr: "Adding ramucirumab to second-line chemotherapy helped people live longer. Severe falls in white blood cell counts were more common.",
  summary: "Median survival was 13.3 months with ramucirumab and FOLFIRI and 11.7 months with placebo and FOLFIRI. Severe neutropenia occurred in 38% and 23% respectively.",
  whatItMeans: "The trial tested adding ramucirumab after the cancer grew during or soon after a particular first treatment.",
  caveats: ["The abstract describes progression during treatment or within six months of the last dose. Other first-line regimens were outside this comparison."],
});

const spike: Spike = {
  cancerId: "colorectal", entities: [update, tribe, raise],
  patch: { keyPapers: [update.id, tribe.id, raise.id] },
  supplements: [
    { id: "raise", keyPapers: [raise.id] },
    { id: "keynote-177", keyPapers: [update.id, "paper-yoshino-keynote-177-asia-cancer-sci-2023"] },
    { id: "tribe2", keyPapers: [tribe.id] },
  ],
};
export default spike;
