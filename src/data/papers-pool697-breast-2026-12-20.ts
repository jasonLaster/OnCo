import type { PaperInput } from "@/lib/schema";

const mei = "paper-mei-b7h3-pdl1-tnbc";
const glemarec = "paper-glemarec-oligometastatic-breast-ablation";
export const linksPool697: Record<string, string[]> = {
  b7h3: [mei],
  "thermal-ablation": [glemarec],
};

export const papersPool697: PaperInput[] = [
  {
    kind: "paper", id: mei, asOf: "2026-12-20",
    name: "High B7-H3 expression with low PD-L1 expression identifies armored-cold tumors in triple-negative breast cancer",
    authors: "Mei J, Cai Y, Zhu H, et al.", journal: "NPJ Breast Cancer", year: 2024,
    pmid: "38280882", doi: "10.1038/s41523-024-00618-6",
    paperType: "translational", studyRole: "primary-report", cancers: ["tnbc"], targets: ["b7h3"],
    reading: { version: "published", source: "PubMed Central", pmcid: "PMC10821876", accessed: "2026-12-20" },
    links: [{ label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10821876/" }],
    tldr: "In triple-negative breast cancer, tumours with high B7-H3 and low PD-L1 had fewer immune cells and more collagen. Patients with this pattern had the lowest response to chemotherapy before surgery in a small study.",
    summary: "Mei and colleagues examined breast tumour samples and public datasets. A separate group of 30 patients had tumour tissue collected before chemotherapy and response assessed after eight cycles using RECIST. The researchers also saw the lowest response in the high B7-H3 and low PD-L1 group in three public treatment cohorts.",
    findings: ["High B7-H3 staining occurred in 56 of 80 triple-negative samples and 59 of 83 other breast cancer samples."],
    cohorts: [
      { name: "Breast tumour tissue microarrays", role: "study-cohort", n: 163, subgroups: [{ label: "Triple-negative", n: 80 }, { label: "Other breast cancers", n: 83 }] },
      { name: "Triple-negative breast cancer before neoadjuvant chemotherapy", role: "study-cohort", n: 30 },
    ],
    biomarkerDefinitions: [
      { name: "B7-H3", method: "Immunohistochemistry", positivity: "Combined positive score-like measure of at least 50 in triple-negative tissue samples" },
      { name: "PD-L1", method: "Immunohistochemistry", positivity: "Combined positive score of at least 10 in triple-negative tissue samples" },
    ],
    whatItMeans: "The staining pattern may help researchers study why some tumours respond poorly. This study cannot establish which treatment a patient should receive.",
    caveats: ["The article gives conflicting percentages for high B7-H3 expression. The non-triple-negative percentage also disagrees with the fraction. The counts are retained.", "Response comparisons are qualitative here. The investigators tested the B7-H3 antibody in mice."],
  },
  {
    kind: "paper", id: glemarec, asOf: "2026-12-20",
    name: "Systemic treatment with or without ablative therapies in oligometastatic breast cancer: A single institution analysis of patient outcomes",
    authors: "Glemarec G, Lacaze JL, Cabarrou B, et al.", journal: "The Breast", year: 2023,
    pmid: "36709639", doi: "10.1016/j.breast.2022.12.035",
    paperType: "observational", studyRole: "primary-report", participants: 102,
    cancers: ["tnbc", "breast-her2-positive", "breast-hr-positive"], technologies: ["thermal-ablation"],
    reading: { version: "published", source: "PubMed Central", pmcid: "PMC9982270", accessed: "2026-12-20" },
    links: [
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9982270/" },
      { label: "Publisher correction to the tables", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10300574/" },
    ],
    tldr: "People with breast cancer that had spread to a few sites had longer observed survival when they also had treatment aimed at those sites. Differences between the groups could explain the association.",
    summary: "This retrospective study compared systemic treatment alone with systemic treatment plus surgery, radiotherapy or ablation for up to five metastases. The main outcome was time from first treatment to progression or death. The researchers accounted for when local treatment began and also compared people still eligible at three and six months.",
    sampleFlow: [{ stage: "Screened", n: 160 }, { stage: "Included", n: 102 }],
    cohorts: [{ name: "Oligometastatic breast cancer", role: "study-cohort", n: 102, subgroups: [{ label: "Additional local treatment", n: 40 }, { label: "Systemic treatment alone", n: 62 }] }],
    analysisTiming: { medianFollowUpMonths: 50.4 },
    findings: ["Median progression-free survival was 27.6 months across the cohort. Median overall survival had yet to be reached.", "The three-month landmark confidence intervals included no association for both outcomes. At six months the interval included no association for overall survival.", "One patient had a grade 3 pneumothorax after radiofrequency ablation."],
    whatItMeans: "The study cannot establish whether adding local treatment caused people to live longer. Treatment choices and hormone receptor status differed between groups.",
    caveats: ["The publisher corrected shifted table rows. The original text and Table 3 give an unadjusted progression-free survival hazard ratio of 0.39 for local treatment, while the correction prints 0.3. The original estimate is retained. The adjusted estimate agrees across tables.", "The corrected table still contains inconsistent entries, including a negative liver hazard ratio. Liver estimates here come from the original table. The unadjusted overall survival estimate for multiple metastases falls outside its interval and is omitted.", "The five-year progression-free survival percentage differs slightly across the abstract, Results and Table 4. The Results value is used."],
  },
];
