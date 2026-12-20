import type { PaperInput } from "@/lib/schema";

function cohort(pmcid: string, name: string, n: number, manuscript = false) {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  return {
    kind: "paper", paperType: "observational", studyRole: "primary-report",
    asOf: "2026-12-19", cancers: ["tnbc"], participants: n,
    reading: { version: manuscript ? "accepted-manuscript" : "published", source: "PubMed Central", pmcid, url, accessed: "2026-12-19" },
    links: [{ label: "Full text at PubMed Central", url }],
    cohorts: [{ name, n, role: "study-cohort", setting: "Neoadjuvant chemotherapy" }],
  } satisfies Partial<PaperInput>;
}

const spanish = cohort("PMC5995183", "GEICAM and four collaborating hospitals", 125);

export const papersPool585: PaperInput[] = [
  {
    ...spanish, id: "santonja-tnbc-subtype-response", studyRole: "pooled-analysis",
    name: "Triple negative breast cancer subtypes and pathologic complete response rate to neoadjuvant chemotherapy",
    authors: "Santonja A, Sánchez-Muñoz A, et al.", journal: "Oncotarget", year: 2018,
    doi: "10.18632/oncotarget.25413", pmid: "29899867",
    links: [...spanish.links, { label: "GEICAM/2006-03, a contributing trial", url: "https://clinicaltrials.gov/study/NCT00432172" }],
    tldr: "In this study of triple-negative breast cancer, the overall comparison found no clear link between tumour subtype and complete response to chemotherapy before surgery.",
    summary: "Researchers pooled samples from a trial and four hospitals. They used gene expression in biopsies taken before chemotherapy to classify tumours. A complete response meant no invasive cancer remained in the breast or lymph nodes at surgery.",
    sampleFlow: [{ stage: "Response assessed", n: 125 }, { stage: "Enough RNA for classification", n: 119 }],
    findings: ["At surgery, 46 of 125 patients had a complete response. Among those with a subtype result, 8 of 17 with basal-like 1 tumours and 2 of 14 with luminal androgen receptor tumours had a complete response."],
    whatItMeans: "The comparison among people who received carboplatin cannot establish whether adding it helps a particular subtype.",
    caveats: ["The groups were small and treatment varied. The researchers used preserved tissue, which may give different results from fresh tissue.", "The rates by carboplatin use in the text do not reconcile with the treatment group sizes in Table 1."],
  },
  {
    ...cohort("PMC3813597", "MD Anderson response cohort", 130, true), id: "masuda-tnbc-seven-subtypes",
    name: "Differential response to neoadjuvant chemotherapy among 7 triple-negative breast cancer molecular subtypes",
    authors: "Masuda H, Baggerly KA, et al.", journal: "Clinical Cancer Research", year: 2013,
    doi: "10.1158/1078-0432.ccr-13-0799", pmid: "23948975",
    tldr: "Complete response to chemotherapy before surgery varied by tumour subtype in this study of triple-negative breast cancer.",
    summary: "Researchers at MD Anderson compared gene expression before chemotherapy with what pathologists found at surgery. The association with response persisted after accounting for age, clinical stage, nuclear grade and treatment type.",
    sampleFlow: [{ stage: "Tumours profiled", n: 146 }, { stage: "Neoadjuvant chemotherapy and evaluable response", n: 130 }],
    analysisTiming: { medianFollowUpMonths: 68.1, population: "Follow-up from diagnosis" },
    findings: ["At surgery, 37 of 130 patients had no invasive cancer in the breast or underarm lymph nodes. The survival analysis found no clear association between subtype and either overall survival or survival without distant metastasis."],
    whatItMeans: "The response rates alone cannot tell someone how long they will live.",
    caveats: ["Some subtypes included very few patients. The authors called for prospective validation. The supplements describe the clustering method and list the gene expression datasets."],
  },
  {
    ...cohort("PMC8939918", "Pan-Pacific TNBC Consortium matched samples", 64), id: "masuda-tnbc-paired-subtypes",
    name: "Changes in triple-negative breast cancer molecular subtypes in patients without pathologic complete response after neoadjuvant systemic chemotherapy",
    authors: "Masuda H, Harano K, et al.", journal: "JCO Precision Oncology", year: 2022,
    doi: "10.1200/po.20.00368", pmid: "35294223",
    tldr: "In people with triple-negative breast cancer still present at surgery, the tumour often had a different molecular subtype from the original biopsy.",
    summary: "The Pan-Pacific consortium compared gene expression before chemotherapy and at surgery. It also measured changes in a score that tracks how closely tumour cells resemble mesenchymal cells.",
    sampleFlow: [{ stage: "Paired samples collected", n: 78 }, { stage: "Pairs passing quality checks", n: 64 }],
    analysisTiming: { medianFollowUpMonths: 41, population: "Patients with residual cancer, from diagnosis" },
    findings: ["Subtype changed in 36 of 64 pairs. Of 29 tumours initially classified as basal-like 1, 11 were mesenchymal at surgery."],
    whatItMeans: "The original biopsy may not describe the cancer that remains after chemotherapy. The study did not test whether choosing treatment based on a second sample helps patients.",
    caveats: ["Only people with residual disease and usable paired samples were included. Each subtype group was small and patient characteristics varied."],
  },
];
