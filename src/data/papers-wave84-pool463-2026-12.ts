import type { PaperInput } from "@/lib/schema";

export const papersWave84Pool463: PaperInput[] = [
  {
    id: "paper-hancock-bre09-146-residual-tnbc-2019",
    kind: "paper",
    name: "Tumour changes and recurrence in triple-negative breast cancer after chemotherapy",
    asOf: "2026-12-18",
    authors: "Hancock BA, Chen YH, Solzak JP, et al.",
    journal: "Breast Cancer Research",
    year: 2019,
    doi: "10.1186/s13058-019-1171-7",
    pmid: "31383035",
    paperType: "translational",
    studyRole: "biomarker-substudy",
    trials: ["nct01074970"],
    registrations: [{ registry: "ClinicalTrials.gov", id: "NCT01074970", relation: "parent-trial", statedIn: "multiple", url: "https://clinicaltrials.gov/study/NCT01074970" }],
    cancers: ["breast-cancer", "tnbc"],
    tldr: "In a small study of triple-negative breast cancer left after chemotherapy, people whose tumours had several changes affecting the TP53 gene tended to have shorter disease-free survival.",
    summary: "Hancock and colleagues studied tumour samples from the BRE09-146 trial. They combined the treatment groups and excluded people with hormone receptor-positive cancer. They looked for changes in tumour genes that might help explain why some cancers came back. For the TP53 analysis they used samples taken before chemotherapy or at surgery. They also studied extra copies of a region containing the SMAD4 gene in tissue left at surgery.",
    cohorts: [
      { name: "Tumour DNA and follow-up", role: "study-cohort", from: "BRE09-146", n: 75, unit: "patients",
        subgroups: [{ label: "Paired diagnostic and surgical DNA profiles", n: 18 }, { label: "SMAD4 survival analysis", n: 51 }] },
      { name: "Tumour RNA", role: "study-cohort", from: "BRE09-146", n: 84, unit: "patients",
        subgroups: [{ label: "Paired diagnostic and surgical RNA profiles", n: 24 }] },
    ],
    findings: [
      "Among 75 patients, 40 had a TP53 mutation along with another change affecting the gene. They had shorter disease-free and overall survival than the other 35.",
      "Among 51 patients, the 19 whose tumours had extra copies of the SMAD4 region had shorter disease-free survival. The difference in overall survival was inconclusive.",
      "The researchers found no clear survival difference by MYC amplification alone, or consistent link between changes in tumour cell populations during chemotherapy and recurrence.",
      "The proportion of lymphocytes fell after chemotherapy in paired samples. The researchers found no clear link between lymphocyte levels and recurrence.",
    ],
    whatItMeans: "These findings suggest questions for larger studies. They cannot tell an individual whether the cancer will return or which treatment would help.",
    caveats: [
      "The DNA and RNA groups overlap. The researchers selected samples with a high proportion of tumour cells, which tended to come from people with more cancer left after treatment.",
      "The comparisons were exploratory. The trial assigned treatments, but the tumour findings were observed. The authors did not specify when they started counting survival time in this analysis.",
      "Figure 4 lists the TP53 copy groups and their sizes in opposite orders. The text identifies 22 patients with copy loss. For overall survival the interval crosses no effect despite the reported log-rank test.",
    ],
    links: [
      { label: "Full text and figures", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6683504/" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/31383035/" },
      { label: "Breast Cancer Research", url: "https://doi.org/10.1186/s13058-019-1171-7" },
    ],
  },
];
