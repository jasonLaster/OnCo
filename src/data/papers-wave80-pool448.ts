import type { PaperInput } from "@/lib/schema";

export const papersWave80Pool448: PaperInput[] = [
  {
    kind: "paper", id: "paper-keynote-054-eggermont-jco-2020", asOf: "2026-12-17",
    name: "Longer Follow-Up Confirms Recurrence-Free Survival Benefit of Adjuvant Pembrolizumab in High-Risk Stage III Melanoma: Updated Results From the EORTC 1325-MG/KEYNOTE-054 Trial",
    authors: "Eggermont AMM, Blank CU, Mandala M, et al.", journal: "Journal of Clinical Oncology", year: 2020,
    doi: "10.1200/JCO.20.02110", pmid: "32946353", paperType: "rct", studyRole: "updated-analysis",
    participants: 1019, analysisTiming: { dataCutoff: "2019-09-30", medianFollowUpMonths: 36.6 },
    cancers: ["stage-iii-melanoma"], drugs: ["pembrolizumab"], trials: ["nct02362594"],
    tldr: "Three years after random assignment, more people were alive without melanoma coming back with pembrolizumab than with placebo.",
    summary: "After surgery for high-risk stage III skin melanoma, 1,019 people received a random assignment to pembrolizumab or placebo. At three years, an estimated 63.7% in the pembrolizumab group and 44.1% in the placebo group were alive without recurrence. The study counted both the return of melanoma and death from any cause.",
    findings: [
      "The hazard ratio for recurrence or death was 0.56 (95% confidence interval 0.47 to 0.68).",
      "The hazard ratio was 0.51 for BRAF V600E/K-mutant tumours and 0.66 for BRAF wild-type tumours. The test for a difference in treatment effect by BRAF status gave P = 0.32.",
      "Adverse events led 72 of 509 people who started pembrolizumab and 11 of 502 who started placebo to stop treatment.",
    ],
    whatItMeans: "Both BRAF groups had fewer recurrences or deaths over time with pembrolizumab. The trial did not establish that either group benefited more.",
    caveats: [
      "Overall survival data were still immature. This update follows the same people as the first report.",
      "Randomisation was stratified by stage and region. The article does not say whether the BRAF analysis was planned in advance. The data supplement was unavailable for verification.",
    ],
    links: [
      { label: "Journal of Clinical Oncology", url: "https://doi.org/10.1200/JCO.20.02110" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/32946353/" },
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7676886/" },
      { label: "ClinicalTrials.gov NCT02362594", url: "https://clinicaltrials.gov/study/NCT02362594" },
    ],
  },
  {
    kind: "paper", id: "paper-you-robotic-nipple-sparing-2025", asOf: "2026-12-17",
    name: "Comparison of Surgical Outcomes in Robot-Assisted Nipple Sparing Mastectomy with Conventional Open Nipple Sparing Mastectomy: A Single Center Experience",
    authors: "You JY, Kim YM, Lee ES, Lee H, Jung SP.", journal: "Journal of Clinical Medicine", year: 2025,
    doi: "10.3390/jcm14134608", pmid: "40648983", paperType: "observational", studyRole: "primary-report",
    participants: 57, cancers: ["breast-cancer"], terms: ["mastectomy"],
    tldr: "One hospital compared two ways of removing breast tissue while keeping the nipple. Too few people had robotic surgery to tell whether either approach was safer.",
    summary: "The researchers reviewed records for 57 women who had nipple-sparing mastectomy with immediate implant reconstruction. Eight had robot-assisted surgery and 49 had open surgery. The groups differed in cancer stage and treatment history.",
    findings: [
      "One of 8 women in the robotic group and 9 of 49 in the open group had a complication.",
      "Mean pain scores on the third day after surgery were 3.50 after robotic surgery and 3.54 after open surgery.",
    ],
    whatItMeans: "These early outcomes cannot establish whether the operations carry the same risk of complications or of cancer coming back.",
    caveats: [
      "The study looked back at records and did not randomly assign the operation. Only two surgeons performed the robotic operations.",
      "The abstract gives 2.92 days for the average stay after open surgery. Table 2 and the main text give 12.92 days. That discrepancy reverses the comparison with 10.75 days after robotic surgery.",
      "The authors describe follow-up as short and give no duration for tracking local recurrence.",
    ],
    links: [
      { label: "Journal of Clinical Medicine", url: "https://doi.org/10.3390/jcm14134608" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/40648983/" },
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12249881/" },
    ],
  },
];
