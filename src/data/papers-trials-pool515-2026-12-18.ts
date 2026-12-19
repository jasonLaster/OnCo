import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
function sources(pmid: string, pmcid: string, doi: string, nct: string) {
  const url = "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/";
  const registry = "https://clinicaltrials.gov/study/" + nct;
  return {
    asOf, pmid, doi, year: 2025,
    reading: { version: "published" as const, source: "PubMed Central", pmcid, url, accessed: asOf },
    registrations: [{ registry: "ClinicalTrials.gov", id: nct, url: registry, relation: "primary-study" as const }],
    links: [
      { label: "Full report and supplements", url },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/" },
      { label: "Journal article", url: "https://doi.org/" + doi },
      { label: "ClinicalTrials.gov " + nct, url: registry },
    ],
  };
}

const colorectal = sources("40328753", "PMC12056184", "10.1038/s41392-025-02229-4", "NCT03206151");
const cornea = sources("40338596", "PMC12062993", "10.1001/jamaophthalmol.2025.1008", "NCT04549363");
const folfiri = ["irinotecan", "fluorouracil", "leucovorin"];

export const trialsPool515: TrialInput[] = [
  {
    kind: "trial", asOf, id: "cmab009-folfiri", name: "Cetuximab beta with first-line FOLFIRI in metastatic colorectal cancer",
    nct: "NCT03206151", phase: "3", status: "completed", enrolled: 520, yearReported: 2025,
    setting: "First treatment for metastatic colorectal cancer without the tested RAS or BRAF mutations in China",
    tldr: "People who received cetuximab beta with chemotherapy lived longer before their cancer grew than those who received chemotherapy alone.",
    summary: "The trial compared adding cetuximab beta to FOLFIRI with FOLFIRI alone. Independent reviewers who did not know the treatment assignments assessed scans. The main analysis included the 505 people who started treatment.",
    result: "Median progression-free survival was 13.1 months with cetuximab beta and chemotherapy and 9.6 months with chemotherapy alone.",
    cancers: ["colorectal"], drugs: folfiri, keyPapers: ["paper-shi-cmab009-folfiri-2025"], links: colorectal.links,
  },
  {
    kind: "trial", asOf, id: "belantamab-corneal-changes", name: "Corneal changes after belantamab mafodotin for myeloma",
    nct: "NCT04549363", phase: "3", yearReported: 2025,
    setting: "Corneal sampling after belantamab mafodotin for relapsed or refractory multiple myeloma",
    tldr: "Researchers examined the surface of the eye in people who had already developed corneal changes during treatment for myeloma.",
    summary: "ClinicalTrials.gov lists 16 participants and says the study ended early for feasibility reasons. The report counts 16 screened, nine enrolled and six with samples suitable for microscopy.",
    result: "All six evaluable samples showed changes inside the cells lining the cornea.",
    cancers: ["multiple-myeloma"], drugs: ["belantamab-mafodotin"], keyPapers: ["paper-lee-belantamab-cornea-2025"], links: cornea.links,
  },
];

export const papersPool515: PaperInput[] = [
  {
    ...colorectal, kind: "paper", id: "paper-shi-cmab009-folfiri-2025",
    name: "First-line cetuximab beta plus FOLFIRI for RAS and BRAF wild-type metastatic colorectal cancer",
    authors: "Shi Y, Ba Y, et al.", journal: "Signal Transduction and Targeted Therapy", paperType: "rct", studyRole: "primary-report",
    trials: ["cmab009-folfiri"], cancers: ["colorectal"], drugs: folfiri, participants: 520,
    analysisTiming: { dataCutoff: "2022-05-06", arms: [
      { name: "Cetuximab beta plus FOLFIRI", medianFollowUpMonths: 8.7, spread: { type: "confidence-interval", lower: 7.77, upper: 9.29 } },
      { name: "FOLFIRI", medianFollowUpMonths: 5.9, spread: { type: "confidence-interval", lower: 5.63, upper: 6.65 } },
    ] },
    sampleFlow: [{ stage: "Screened", n: 1440 }, { stage: "Randomised", n: 520 }, { stage: "Treated and included in the main analysis", n: 505 }],
    tldr: "Adding cetuximab beta to chemotherapy delayed cancer growth and increased severe side effects in this study in China.",
    summary: "The main analysis included 257 people who started cetuximab beta with FOLFIRI and 248 who started FOLFIRI alone. Median follow-up was 8.7 and 5.9 months respectively. Independent reviewers assessed progression without knowing which treatment people received.",
    findings: ["Median progression-free survival was 13.1 versus 9.6 months. Median overall survival was 28.3 versus 23.1 months.", "Grade 3 or worse adverse events occurred in 83.3% versus 66.9%."],
    whatItMeans: "The comparison tests the addition of this modified antibody. It cannot establish how it compares with other antibodies.",
    caveats: ["The analysis excluded people who never started treatment. Response percentages in Table 2 do not use the full arm sizes shown in its heading.", "The analysis by tumour side was post hoc. The plot contains subgroup estimates unavailable in the text."],
  },
  {
    ...sources("40334072", "PMC12391778", "10.1182/bloodadvances.2025016042", "NCT03106779"),
    kind: "paper", id: "paper-cml-ascembl-2025", name: "ASCEMBL molecular response and safety at week 156",
    authors: "Mauro MJ, Minami Y, et al.", journal: "Blood Advances", paperType: "rct", studyRole: "updated-analysis",
    trials: ["cml-ascembl"], cancers: ["cml", "cml-chronic-phase"], drugs: ["asciminib", "bosutinib"], participants: 233, analysisTiming: { dataCutoff: "2023-03-22" },
    tldr: "More people taking asciminib than bosutinib had a major fall in the leukaemia marker at three years.",
    summary: "ASCEMBL compared the drugs in chronic-phase chronic myeloid leukaemia after at least two previous kinase inhibitors. Median follow-up at the end of study treatment was 3.7 years. Survival follow-up continued.",
    findings: ["At week 156, 53 of 157 assigned asciminib and 8 of 76 assigned bosutinib had a major molecular response.", "Among treated patients, adverse events led to stopping treatment in 13 of 156 and 21 of 76 respectively."],
    whatItMeans: "The blood test measures disease control. The study has yet to show whether the difference translates into longer life.",
    caveats: ["The authors planned no formal hypothesis test at this cut. Survival estimates include people who switched from bosutinib to asciminib and lack follow-up for some who stopped bosutinib.", "Table 1 counts the main reason for stopping. Supplementary Table S9 counts adverse events leading to discontinuation. The report disagrees about whether one death of unknown cause was related to asciminib."],
  },
  {
    ...cornea, kind: "paper", id: "paper-lee-belantamab-cornea-2025", name: "Corneal cell changes in people treated with belantamab mafodotin for myeloma",
    authors: "Lee V, Hultcrantz M, et al.", journal: "JAMA Ophthalmology", paperType: "nonrandomized-trial", studyRole: "primary-report",
    trials: ["belantamab-corneal-changes"], cancers: ["multiple-myeloma"], drugs: ["belantamab-mafodotin"], participants: 9,
    sampleFlow: [{ stage: "Screened", n: 16 }, { stage: "Underwent corneal sampling", n: 9 }, { stage: "Evaluable tissue", n: 6 }],
    tldr: "In this small study of people with myeloma and eye changes after treatment, researchers found signs of cell death in five of six corneal samples.",
    summary: "An eye specialist had already seen small cyst-like changes in the cornea of each participant. Four samples from impression cytology and two from superficial keratectomy were suitable for microscopic examination.",
    findings: ["All six samples showed inclusions or granular material inside cells. Three showed inflammation.", "The researchers detected the antibody-drug conjugate in tears from five of seven people tested."],
    whatItMeans: "The findings describe what happened to cells on the surface of affected eyes.",
    caveats: ["This case series has no comparison group and cannot estimate how often corneal changes develop in everyone taking the drug. Only six of nine participants provided evaluable tissue."],
  },
  {
    ...sources("40349139", "PMC12065936", "10.1093/oncolo/oyaf048", "NCT03734029"),
    kind: "paper", id: "paper-destiny-breast04-pro-2025", name: "DESTINY-Breast04 quality of life and symptoms in HER2-low metastatic breast cancer",
    authors: "Ueno NT, Cottone F, et al.", journal: "The Oncologist", paperType: "rct", studyRole: "secondary-analysis",
    trials: ["destiny-breast04"], cancers: ["her2-low-metastatic-breast-cancer", "breast-hr-positive"], drugs: ["trastuzumab-deruxtecan"], participants: 557, analysisTiming: { dataCutoff: "2022-01-11" },
    tldr: "People with hormone receptor-positive breast cancer reported worsening quality of life later with trastuzumab deruxtecan than with standard chemotherapy. Nausea and vomiting worsened earlier.",
    summary: "The trial collected questionnaires after people learned which treatment they would receive. The main report focuses on the 494 people with hormone receptor-positive disease. The supplement also reports results for all participants and a smaller hormone receptor-negative group.",
    findings: ["In the hormone receptor-positive group, median time to lasting deterioration in global health was 11.4 versus 7.5 months. For nausea and vomiting it was 5.7 versus 9.3 months.", "Average global health scores changed little on either treatment through cycle 13."],
    whatItMeans: "Average scores among people still answering questionnaires and time to deterioration describe different aspects of daily life. The latter could also count an early death.",
    caveats: ["The tests did not adjust for multiple comparisons. Missing questionnaires differed between arms. The hormone receptor-negative table includes 40 and 18 people, and its estimates are imprecise."],
  },
];
