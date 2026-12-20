import type { PaperInput } from "@/lib/schema";

function cohort(pmcid: string, name: string, n: number) {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  return {
    kind: "paper", paperType: "observational", studyRole: "primary-report",
    asOf: "2026-12-19", cancers: ["breast-cancer"], participants: n,
    reading: { version: "published", source: "PubMed Central", pmcid, url, accessed: "2026-12-19" },
    links: [{ label: "Full text at PubMed Central", url }],
    cohorts: [{ name, n, role: "study-cohort" }],
  } satisfies Partial<PaperInput>;
}

export const papersPool592: PaperInput[] = [
  {
    ...cohort("PMC13812062", "Neo-Real participants with baseline stromal lymphocyte scores", 248),
    id: "neo-real-stromal-tils", cancers: ["tnbc"], studyRole: "biomarker-substudy",
    name: "Role of tumor-infiltrating lymphocytes in early-stage triple-negative breast cancer treated with KEYNOTE-522 in real-world setting",
    authors: "Colombo Bonadio R, Cavalcanti Balint F, et al.", journal: "npj Breast Cancer", year: 2026,
    pmid: "43099099", doi: "10.1038/s41523-026-01031-x",
    tldr: "People with more immune cells around the tumour more often had no invasive cancer left at surgery after pembrolizumab and chemotherapy.",
    summary: "Researchers in Brazil and Argentina reviewed records of people with early triple-negative breast cancer. They compared the proportion of tumour tissue around the cancer occupied by lymphocytes before treatment with the response in the breast and lymph nodes.",
    sampleFlow: [{stage: "Neo-Real cohort", n: 726}, {stage: "Baseline lymphocyte score available", n: 248}],
    findings: ["Complete response rates were 59%, 65.6% and 91.4% across the groups from lowest to highest lymphocyte score. The survival comparisons within response groups were less clear."],
    whatItMeans: "Everyone received pembrolizumab. These data cannot tell us who would do just as well without it.",
    caveats: ["Only a subset had a baseline score. Few events occurred during follow-up.", "The Methods and abstract use a Ki-67 cut-off of 50%, while Table 2 and the Results use 20%. The intended cut-off for the regression is uncertain."],
  },
  {
    ...cohort("PMC12331548", "Peking University Cancer Hospital liver biopsy cohort", 542),
    id: "yan-liver-metastasis-subtypes",
    name: "Long-term survival outcomes and subtype variations between primary breast cancer and liver metastases in 542 patients with advanced breast cancer: insights from a real-world analysis",
    authors: "Yan Y, Gui X, et al.", journal: "Discover Oncology", year: 2025,
    pmid: "40773118", doi: "10.1007/s12672-025-03342-0",
    tldr: "In nearly a quarter of paired samples, the breast tumour and the liver metastasis had different breast cancer subtypes.",
    summary: "Researchers compared receptor tests on the original breast tumour and a liver biopsy. They also looked at survival by the subtype found in the liver. The Methods count survival from the original diagnosis.",
    findings: ["Of 542 people with liver biopsies, 453 had receptor results from both sites. Subtype differed in 23.6% of these pairs."],
    whatItMeans: "A liver biopsy can give different information about receptors from the original breast sample. The study cannot establish whether changing treatment on that basis extends life.",
    caveats: ["This retrospective study included only people who had a liver biopsy. The groups differed in other ways that could affect survival."],
  },
  {
    ...cohort("PMC13076604", "Memorial Sloan Kettering prospective blood sampling cohort", 20),
    id: "marra-breast-ctdna-response",
    name: "Tracking response to neoadjuvant systemic therapy through circulating tumor DNA analysis in breast cancer",
    authors: "Marra A, Kim SH, et al.", journal: "npj Breast Cancer", year: 2026,
    pmid: "41781399", doi: "10.1038/s41523-026-00921-4",
    tldr: "Blood tests could pick up tumour DNA before chemotherapy in most people tested. Losing that signal did not guarantee a complete response at surgery.",
    summary: "Researchers followed people with breast cancer in nearby lymph nodes through treatment before surgery. They used mutations from each tumour to look for circulating tumour DNA in blood.",
    findings: ["The personalised blood test found tumour DNA before treatment in 15 of 18 people. Distant relapse occurred in 5 of those 15 and in none of the 3 with a negative baseline test."],
    whatItMeans: "The group was too small to tell how reliably a negative test predicts what will happen after treatment.",
    caveats: ["Two tumours had no mutation the team could track. The abstract reports clearance in 13 of 13 people with follow-up samples, while the Results describe clearance in all 15 who tested positive at baseline."],
  },
];
