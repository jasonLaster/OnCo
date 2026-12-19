import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const epaUrl = "https://clinicaltrials.gov/study/NCT02715596";
const epaPaper = "arribas-epa-head-neck";
const epaTrial = "epa-head-neck";
const epaFullText = "https://pmc.ncbi.nlm.nih.gov/articles/PMC12465153/";
const lungFullText = "https://pmc.ncbi.nlm.nih.gov/articles/PMC12487655/";

export const epaHeadNeckTrial: TrialInput = {
  id: epaTrial, kind: "trial", name: "Eicosapentaenoic acid during treatment for head and neck cancer",
  nct: "NCT02715596", phase: "3", status: "completed", sponsor: "Institut Català d'Oncologia",
  enrolled: 54, yearReported: 2025, asOf,
  setting: "Locally advanced head and neck squamous cell carcinoma treated with induction chemotherapy followed by radiation with cisplatin or cetuximab.",
  tldr: "In this small trial, people lost weight in both groups. The study could not show whether taking a fatty acid supplement helped people keep their weight or muscle.",
  summary: "Participants took eicosapentaenoic acid or a mineral oil placebo each day during treatment. Both groups received nutritional support. The trial measured changes in weight and body composition from before chemotherapy to two months after radiotherapy.",
  allocation: { method: "randomized", masking: "double-blind" },
  arms: [
    { name: "EPA", role: "experimental", n: 27, regimen: [{ agent: "Eicosapentaenoic acid", dose: "2.7 g daily", route: "oral" }] },
    { name: "Placebo", role: "placebo-comparator", n: 27, regimen: [{ agent: "Mineral oil", dose: "2.7 g daily", route: "oral" }] },
  ],
  result: "The estimated difference in percentage weight change was −2.73 percentage points (95% confidence interval −10.6 to 5.17).",
  cancers: ["head-and-neck"], keyPapers: [epaPaper],
  links: [{ label: "ClinicalTrials.gov", url: epaUrl }, { label: "Nutrition Journal", url: epaFullText }],
};

export const papersPool528: PaperInput[] = [
  {
    id: "perez-empower-lung-assays", kind: "paper", name: "Two PD-L1 tests and first-line cemiplimab in EMPOWER-Lung 1",
    journal: "JCO Precision Oncology", year: 2025, authors: "Perez J, Kerr KM, Baker B, et al.",
    pmid: "40991883", doi: "10.1200/PO-25-00177", asOf, paperType: "rct", studyRole: "biomarker-substudy",
    trials: ["empower-lung-1"], cancers: ["nsclc", "pdl1-high-nsclc"], drugs: ["cemiplimab"], terms: ["pd-l1-testing"],
    registrations: [{ registry: "ClinicalTrials.gov", id: "NCT03088540", relation: "parent-trial", statedIn: "multiple" }],
    reading: { version: "published", source: "PubMed Central", pmcid: "PMC12487655", url: lungFullText, accessed: asOf },
    tldr: "Two tests for a protein on lung cancer cells agreed in most samples. Among people whose tumours tested high on both, those assigned to cemiplimab lived longer than those assigned to chemotherapy.",
    summary: "EMPOWER-Lung 1 used the Dako 22C3 test to select people with advanced non-small cell lung cancer for first-line treatment. Researchers later used the VENTANA SP263 test on stored samples. The tests agreed on whether at least half of tumour cells expressed PD-L1 in 88% of the 768 samples with both results. This set included people who did not qualify for the trial.",
    findings: [
      "Among 324 people who tested high on both assays, median overall survival was 22.1 months with cemiplimab and 15.5 months with platinum doublet chemotherapy.",
      "Median progression-free survival in this group was 9.8 months with cemiplimab and 5.4 months with chemotherapy.",
    ],
    whatItMeans: "The survival comparison applies to people selected by both tests. For people who qualified only by the second test, the researchers had to model what might have happened.",
    cohorts: [
      { name: "Samples with paired tests", role: "comparison", n: 768, unit: "specimens" },
      { name: "Randomised with high PD-L1 by 22C3", role: "reanalysis", n: 563, subgroups: [{ label: "High by both tests", n: 324 }] },
    ],
    studyDesign: { arms: [{ name: "Cemiplimab", role: "experimental" }, { name: "Chemotherapy", role: "active-comparator", description: "Platinum doublet chemotherapy" }] },
    caveats: [
      "Only some stored samples were available for retesting. The comparison reuses the original trial analysis and overlaps with later follow-up.",
      "The article does not specify the survival time origin, event counts or follow-up duration for the retested group. The supplementary methods were unavailable for verification.",
    ],
    links: [{ label: "JCO Precision Oncology", url: "https://doi.org/10.1200/PO-25-00177" }, { label: "Full text", url: lungFullText }],
  },
  {
    id: epaPaper, kind: "paper", name: "Eicosapentaenoic acid, weight and muscle during head and neck cancer treatment",
    journal: "Nutrition Journal", year: 2025, authors: "Arribas L, Hurtós L, Esteve A, et al.",
    pmid: "41013487", doi: "10.1186/s12937-025-01203-8", asOf, paperType: "rct", studyRole: "primary-report",
    participants: 54, trials: [epaTrial], cancers: ["head-and-neck"],
    registrations: [{ registry: "ClinicalTrials.gov", id: "NCT02715596", relation: "primary-study", statedIn: "multiple", url: epaUrl }],
    reading: { version: "published", source: "PubMed Central and supplementary Table S1", pmcid: "PMC12465153", url: epaFullText, accessed: asOf },
    tldr: "People with locally advanced head and neck cancer lost weight during treatment. This small study found no clear difference in weight or muscle loss between a fatty acid supplement and placebo.",
    summary: "Researchers randomly assigned 54 people to daily eicosapentaenoic acid or mineral oil alongside nutritional support. They measured weight and body composition before chemotherapy and again two months after radiotherapy. The main analysis estimated missing measurements by assuming that people who stopped the supplement followed the placebo group's pattern after stopping.",
    findings: [
      "Mean weight fell by 7.88% with the supplement and 5.15% with placebo. The adjusted difference was −2.73 percentage points (95% confidence interval −10.6 to 5.17).",
      "Of 54 participants, 17 stopped because they could not tolerate the study product. Only 33 completed the intervention.",
    ],
    whatItMeans: "The range of plausible differences includes greater and smaller weight loss with the supplement. The trial leaves open whether the supplement helps preserve weight.",
    caveats: [
      "The groups were small and differed in nutrition at baseline. The analysis of people who completed treatment may reflect who could tolerate the product.",
      "The text and Table 2 disagree on the sign of the muscle index differences. The complete response counts disagree with the percentages by arm. Neither comparison establishes which group did better.",
      "Some rows in Table 2 and supplementary Table S1 reverse the order of the time points. Table S1 repeats the main percentage estimate for visceral and total fat. A split decimal obscures the absolute change in visceral fat in the supplement arm.",
    ],
    links: [{ label: "Nutrition Journal", url: "https://doi.org/10.1186/s12937-025-01203-8" }, { label: "Full text", url: epaFullText }],
  },
];
