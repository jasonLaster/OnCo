import type { EntityInput } from "@/lib/schema";

const common = {
  asOf: "2026-12-20", cancers: ["melanoma"], drugs: ["ipilimumab"], technologies: ["sbrt"],
  links: [
    { label: "Nature, full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4401634/" },
    { label: "RADVAX registration", url: "https://clinicaltrials.gov/study/NCT01497808" },
  ],
};

export const recordsPool694: EntityInput[] = [
  {
    ...common, kind: "trial", id: "radvax-melanoma", name: "RADVAX in metastatic melanoma",
    nct: "NCT01497808", phase: "1/2", setting: "Stage IV melanoma with multiple metastases",
    keyPapers: ["radvax-melanoma-phase-one"],
    tldr: "Researchers gave radiation to one tumour and then gave ipilimumab. They checked for serious side effects and watched what happened to tumours outside the radiation field.",
    summary: "The phase I study tested different radiation doses according to the site treated. Adults could have had previous treatment. People with current or previous brain or other central nervous system metastases were excluded.",
    arms: [{ name: "Radiotherapy followed by ipilimumab", role: "single-arm", regimen: [
      { agent: "Stereotactic body radiotherapy", schedule: "Two or three fractions to one lesion" },
      { agent: "Ipilimumab", drugId: "ipilimumab", schedule: "Every three weeks for four doses", timing: "Starting three to five days after radiotherapy" },
    ] }],
  },
  {
    ...common, kind: "paper", id: "radvax-melanoma-phase-one", name: "Radiotherapy followed by ipilimumab in metastatic melanoma",
    aka: ["Radiation and dual checkpoint blockade activate non-redundant immune mechanisms in cancer"],
    authors: "Twyman-Saint Victor C, Rech AJ, Maity A, et al.", year: 2015, journal: "Nature",
    doi: "10.1038/nature14292", pmid: "25754329", paperType: "nonrandomized-trial",
    studyRole: "primary-report", trials: ["radvax-melanoma"], participants: 22,
    registrations: [{ id: "NCT01497808", statedIn: "methods" }],
    reading: { version: "accepted-manuscript", source: "PubMed Central", pmcid: "PMC4401634", accessed: "2026-12-20" },
    tldr: "Some tumours outside the radiation field shrank. No side effect met the study’s definition of a dose-limiting toxicity, although serious side effects did occur.",
    summary: "The phase I trial tested radiation to one metastasis followed by ipilimumab. Researchers measured response in other lesions by CT scans. They also studied immune cells in blood and optional tumour samples.",
    findings: ["Among 22 patients, 18% had a partial response in unirradiated lesions.", "Median progression-free survival was 3.8 months and median overall survival was 10.7 months."],
    whatItMeans: "Everyone received both treatments, so the trial cannot tell us how much radiation added to ipilimumab.",
    caveats: ["The highest lung or bone dose group closed before reaching its planned size. The survival estimates have no verified starting point in the extracted text.", "Only some patients provided biopsies. The experiments adding a second checkpoint inhibitor were in mice."],
  },
];
