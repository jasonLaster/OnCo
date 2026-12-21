import type { PaperInput } from "@/lib/schema";

const url = "https://pmc.ncbi.nlm.nih.gov/articles/PMC12449285/";

export const papers712: PaperInput[] = [{
  kind: "paper", id: "paper-mao-cd8teff-tnbc",
  name: "Single-cell RNA sequencing identifies CD8Teff cell activation as a predictive biomarker in triple-negative breast cancer immunotherapy",
  authors: "Mao L et al.", year: 2025, journal: "Molecular Biomedicine",
  pmid: "40971094", doi: "10.1186/s43556-025-00306-2",
  paperType: "translational", studyRole: "primary-report", cancers: ["tnbc"],
  asOf: "2026-12-20",
  reading: { version: "published", source: "PubMed Central", pmcid: "PMC12449285", url, accessed: "2026-12-20" },
  links: [{ label: "Full text and supplementary tables", url }],
  tldr: "Researchers found more immune cells called CD8 effector T cells in the breast tumour that responded to treatment. Only two people provided tumour samples.",
  summary: "Mao and colleagues studied CD8 effector T cells in triple-negative breast cancer. They analysed tumour tissue from people with early disease and blood from those with advanced disease. In separate breast cancer analyses, higher levels of these cells were associated with longer progression-free survival in The Cancer Genome Atlas and longer overall survival at Sun Yat-Sen Memorial Hospital.",
  cohorts: [{
    name: "Sun Yat-Sen Memorial Hospital prospective cohort", n: 4, role: "study-cohort",
    regimen: "Camrelizumab with chemotherapy",
    subgroups: [{ label: "Early disease, tumour tissue", n: 2 }, { label: "Advanced disease, blood", n: 2 }],
  }, { name: "Independent single-cell datasets", role: "validation", n: 18, from: "GSE176078 and GSE161892" }],
  findings: [
    "One of two people with early disease had a pathological complete response after treatment before surgery. One of two people with advanced disease responded to first-line treatment.",
    "The pathology model classified tumours by CD8 effector T cell content. The area under the curve was 0.823 in training and 0.805 in validation.",
  ],
  whatItMeans: "The study raises the question of whether these immune cells could help identify who benefits from immunotherapy. The image model measured immune cell patterns, so its accuracy cannot tell a patient how likely treatment is to work.",
  caveats: ["The prospective cohort had no comparison group receiving chemotherapy alone. The authors defined response differently across disease stages.", "The survival analyses used separate datasets. The quoted comparisons do not establish the size of a treatment benefit or specify when follow-up began."],
}];
