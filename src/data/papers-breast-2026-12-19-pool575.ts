import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-19";
function source(pmcid: string, doi: string, version: "published" | "accepted-manuscript" = "published") {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  return { asOf, doi, reading: { version, source: "PubMed Central", pmcid, url, accessed: asOf },
    links: [{ label: "Full text", url }, { label: "Journal article", url: `https://doi.org/${doi}` }] };
}

export const papers575: PaperInput[] = [
  {
    id: "ctrak-tn-paired-assays", kind: "paper", name: "Two blood tests for signs of triple-negative breast cancer after treatment",
    ...source("PMC10870111", "10.1158/1078-0432.CCR-23-2326"),
    pmid: "38078899", authors: "Coakley M, Villacampa G, Sritharan P, et al.", journal: "Clinical Cancer Research", year: 2024,
    paperType: "translational", studyRole: "biomarker-substudy", cancers: ["tnbc"], trials: ["c-trak-tn"], participants: 141,
    registrations: [{ registry: "ClinicalTrials.gov", id: "NCT03145961", relation: "parent-trial", statedIn: "methods", url: "https://clinicaltrials.gov/study/NCT03145961" }],
    tldr: "When both blood tests found tumour DNA, personalised sequencing found it either earlier or at the same visit as digital PCR.",
    summary: "The c-TRAK TN team used digital PCR to follow people after treatment for early triple-negative breast cancer. Researchers later tested stored blood from the same people with RaDaR, which tracks multiple changes in each tumour.",
    findings: ["The tests usually agreed on whether tumour DNA was present. Some people had a positive result on only one test."],
    whatItMeans: "Finding tumour DNA sooner can give more warning of a recurrence. This comparison cannot tell us whether acting on that warning helps people live longer.",
    caveats: ["The comparison included people with stored samples. The time available to observe a recurrence limits the estimate of how often a positive test was a false alarm."],
  },
  {
    id: "bae-stromal-lymphocytes-tnbc", kind: "paper", name: "Immune cells and response to chemotherapy with or without pembrolizumab before breast surgery",
    ...source("PMC11657785", "10.1186/s13058-024-01944-0"),
    pmid: "39695754", authors: "Bae SJ, Kim JH, Kim MJ, et al.", journal: "Breast Cancer Research", year: 2024,
    paperType: "real-world", studyRole: "primary-report", cancers: ["tnbc"], drugs: ["carboplatin", "pembrolizumab"], participants: 450,
    tldr: "At one hospital in Seoul, response rates varied with the chemotherapy regimen and the amount of immune cells around the tumour.",
    summary: "Researchers reviewed records of people with triple-negative breast cancer who had chemotherapy before surgery. They compared chemotherapy without carboplatin, chemotherapy with carboplatin and the combination of carboplatin chemotherapy and pembrolizumab. A complete response meant no invasive cancer remained in the breast or lymph nodes at surgery.",
    findings: ["Among people with many immune cells around the tumour, the small group who received pembrolizumab had the highest complete response rate."],
    whatItMeans: "These results leave open whether counting immune cells can guide the choice of treatment.",
    caveats: ["Treatment was not randomly assigned. Some biopsies lacked immune cell scores. The study did not assess survival.", "Some percentages disagree with the printed counts. The text also quotes the node-positive estimates from Table 3 when describing the wider group with lower immune cell scores."],
  },
  {
    id: "ispy2-axillary-surgery-patterns", kind: "paper", name: "Changes in underarm lymph node surgery after chemotherapy in I-SPY2",
    ...source("PMC11702681", "10.1245/s10434-023-13759-y", "accepted-manuscript"),
    pmid: "37380911", authors: "Boughey JC, Yu H, Dugan CL, et al.", journal: "Annals of Surgical Oncology", year: 2023,
    paperType: "observational", studyRole: "secondary-analysis", cancers: ["breast-cancer"], trials: ["i-spy-2"], participants: 1578,
    registrations: [{ registry: "ClinicalTrials.gov", id: "NCT01042379", relation: "parent-trial", url: "https://clinicaltrials.gov/study/NCT01042379" }],
    tldr: "Over time, more people in I-SPY2 had only their sentinel lymph nodes removed after chemotherapy.",
    summary: "Researchers studied how surgeons checked underarm lymph nodes after chemotherapy for high-risk breast cancer. They counted operations by year, by signs of cancer in the nodes at diagnosis and by what the pathologist found at surgery.",
    findings: ["The shift towards sentinel node surgery alone also occurred among people whose nodes still contained cancer at surgery."],
    whatItMeans: "The study describes changes in practice. It cannot tell us whether omitting a more extensive operation changes the risk of recurrence.",
    caveats: ["The trial did not assign the operation at random. Researchers lacked the reasons for each surgical decision and the findings from examination and imaging of the underarm after chemotherapy."],
  },
];
