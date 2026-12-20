import type { PaperInput, TrialInput } from "@/lib/schema";

const registry = "https://clinicaltrials.gov/study/NCT02872025";
const pilot = "https://pmc.ncbi.nlm.nih.gov/articles/PMC8149838/";
const links = [{ label: "ClinicalTrials.gov", url: registry }, { label: "Full text", url: pilot }];

export const trial593: TrialInput = {
  kind: "trial", id: "time-dcis", nct: "NCT02872025", phase: "1",
  name: "Immunotherapy in high-risk ductal carcinoma in situ",
  setting: "High-risk ductal carcinoma in situ before surgery",
  keyPapers: ["paper-glencer-dcis-2021"], drugs: ["pembrolizumab"], cancers: ["breast-cancer"], terms: ["dcis"],
  result: "The nine participants in the dose-escalation pilot reported only brief, mild discomfort at the injection site.",
  tldr: "Researchers tested whether they could give pembrolizumab directly into abnormal breast tissue before surgery.",
  summary: "The pilot tested three doses in sequence. Researchers compared tissue from the original biopsy with tissue removed at surgery. There was no untreated group.",
  links, asOf: "2026-12-19",
};

export const papers593: PaperInput[] = [
  {
    kind: "paper", id: "paper-glencer-dcis-2021", pmid: "34035311", doi: "10.1038/s41523-021-00267-z",
    name: "Modulation of the immune microenvironment of high-risk ductal carcinoma in situ by intralesional pembrolizumab injection",
    journal: "NPJ Breast Cancer", authors: "Glencer AC, Wong JM, Hylton NM, et al.", year: 2021,
    paperType: "nonrandomized-trial", studyRole: "primary-report", trials: ["time-dcis"],
    registrations: [{registry: "ClinicalTrials.gov", id: "NCT02872025", url: registry}],
    drugs: ["pembrolizumab"], cancers: ["breast-cancer"], terms: ["dcis"],
    tldr: "After pembrolizumab injections, most participants had more immune cells around the affected breast ducts.",
    summary: "Nine people with high-risk ductal carcinoma in situ received two injections before surgery. The researchers saw more T cells mainly in tissue surrounding the ducts. They found no clear change in markers of tumour cell death or in tumour volume on scans.",
    findings: ["T cell infiltration rose in seven of nine cases.", "Brief, mild pain at the injection site was the only reported side effect."],
    caveats: ["The pilot had no control group. Only seven participants had scans both before and after treatment."],
    whatItMeans: "This pilot cannot tell us whether the injections prevent invasive breast cancer.",
    links, asOf: "2026-12-19",
  },
  {
    kind: "paper", id: "paper-guirao-blood-response-2026", pmid: "41838228", doi: "10.1007/s10549-026-07928-2",
    name: "Unlocking the predictive value of post-neoadjuvant immune biomarkers in breast cancer: neutrophil-to-lymphocyte ratio (NLR) and systemic immune-inflammation index (SII)",
    journal: "Breast Cancer Research and Treatment", authors: "Guirao García ME, Marín Rodríguez P, Servet Pérez de Lema CM, et al.", year: 2026,
    paperType: "observational", studyRole: "primary-report", cancers: ["breast-cancer"], terms: ["pcr"],
    tldr: "Two blood measures after chemotherapy were linked to the chance of finding no invasive breast cancer at surgery.",
    summary: "Researchers studied 801 women who had chemotherapy before surgery for early breast cancer. They measured the ratio of neutrophils to lymphocytes and an inflammation index that also includes platelets. Higher values after chemotherapy were associated with lower odds of a complete response. The link was unclear before treatment.",
    findings: ["Surgeons found no residual invasive cancer in the breast or underarm nodes in 249 of 801 women.", "Neither measure showed a clear association with survival among the 454 women with long-term follow-up."],
    caveats: ["Survival data came from one hospital. The researchers lacked consistent records of infections and medicines that could affect blood counts."],
    whatItMeans: "It remains unclear how much these tests add to other ways of assessing response.",
    links: [{ label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12992397/" }], asOf: "2026-12-19",
  },
];
