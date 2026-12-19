import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registry = (id: string) => ({ label: "ClinicalTrials.gov", url: `https://clinicaltrials.gov/study/${id}` });
const publication = (doi: string) => ({ label: "Published report", url: `https://doi.org/${doi}` });
const ictan = "10.1038/s41392-025-02358-w";
const ueno = "10.1530/ERC-24-0353";

export const trialsPool525: TrialInput[] = [
  {
    kind: "trial", id: "ictan", name: "ICTAN", aka: ["GASTO1002"], nct: "NCT01996098", phase: "3",
    sponsor: "Sun Yat-sen University", status: "positive", yearReported: 2025, enrolled: 251, asOf,
    setting: "Icotinib after surgery and chemotherapy for stage II to IIIA non-small cell lung cancer with an EGFR mutation",
    tldr: "People who took icotinib after chemotherapy lived longer without their cancer returning. The study could not establish how long to take it.",
    summary: "After surgery and platinum chemotherapy, patients received icotinib for six months or a year, or had follow-up alone. Both courses improved disease-free survival compared with follow-up alone. The trial closed early because recruitment was slow and other trial results became available.",
    result: "Median disease-free survival was 61.8 months with a year of icotinib, 63.2 months with six months and 23.7 months with observation.",
    outcomes: [
      { endpoint: "Disease-free survival", primary: true, unit: "months", arms: [{ name: "Icotinib for 12 months", n: 84, value: 61.8 }, { name: "Observation", n: 83, value: 23.7 }], hr: 0.40, ci: [0.27, 0.61], p: "<0.001", source: publication(ictan).url },
      { endpoint: "Disease-free survival", primary: true, unit: "months", arms: [{ name: "Icotinib for 6 months", n: 84, value: 63.2 }, { name: "Observation", n: 83, value: 23.7 }], hr: 0.41, ci: [0.27, 0.62], p: "<0.001", source: publication(ictan).url },
    ],
    cancers: ["nsclc"], drugs: ["icotinib"], keyPapers: ["ictan-adjuvant-icotinib"],
    links: [registry("NCT01996098"), publication(ictan)],
  },
  {
    kind: "trial", id: "ht-pab", name: "HT-PAB", aka: ["OOTR-N016/KBCRN-B-003/HT-PAB"], nct: "NCT03969121", phase: "3",
    sponsor: "Kyoto Breast Cancer Research Network", status: "negative", yearReported: 2025, enrolled: 141, asOf,
    setting: "Palbociclib or placebo with endocrine therapy before surgery for operable hormone receptor-positive, HER2-negative breast cancer",
    tldr: "Adding palbociclib to hormone treatment before surgery did not improve the first risk score the researchers tested.",
    summary: "The researchers compared risk categories in tissue collected at surgery. They found no clear shift in the preoperative endocrine prognostic index. Under the study plan that meant they could only describe the second score, EPclin.",
    result: "Among 126 patients with evaluable samples, the one-sided P value for the distribution of the first score was 0.563.",
    cancers: ["breast-cancer"], drugs: ["palbociclib", "letrozole", "tamoxifen"], keyPapers: ["ueno-neoadjuvant-palbociclib"],
    links: [registry("NCT03969121"), publication(ueno)],
  },
];

function article(pmid: string, pmcid: string, doi: string, trial: string, nct: string) {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  return {
    kind: "paper", asOf, year: 2025, paperType: "rct", pmid, doi, trials: [trial],
    registrations: [{ registry: "ClinicalTrials.gov", id: nct, url: registry(nct).url }],
    reading: { version: "published", source: "PubMed Central", pmcid, url, accessed: asOf },
    links: [publication(doi), { label: "Full text", url }, registry(nct)],
  } satisfies Partial<PaperInput>;
}

export const papersPool525: PaperInput[] = [
  {
    ...article("40851062", "PMC12376434", "10.1186/s12885-025-14805-6", "orient-16", "NCT03745170"),
    id: "orient-16-zhejiang-immune-signatures", name: "The immune signatures predict gastric/gastroesophageal junction cancer response to first-line anti-PD-1 blockade or chemotherapy",
    authors: "Wu H, Shu W, Ding Y, et al.", journal: "BMC Cancer", studyRole: "biomarker-substudy",
    participants: 54, cancers: ["gastric"], drugs: ["sintilimab", "oxaliplatin", "capecitabine"],
    tldr: "At one hospital, researchers looked for immune markers that might help predict who benefits from adding sintilimab to chemotherapy for advanced stomach cancer.",
    summary: "This secondary analysis of ORIENT-16 included patients with cancer of the stomach or the junction with the oesophagus. The researchers compared survival by PD-L1 combined positive score and examined immune cells in 33 usable biopsies.",
    findings: ["At this centre, median overall survival was 15.63 months with sintilimab and chemotherapy and 12.03 months with placebo and chemotherapy.", "Table 1 counts 12 and 5 patients with a score of at least 10. The text gives 37 overall, which matches the lower score group in the table."],
    whatItMeans: "These small groups cannot establish whether a marker identifies who benefits more from treatment.",
    caveats: ["The higher score group has conflicting confidence intervals and P values. Some subgroup results appear only in plots. The appendix gives different dates for the response table and interim analysis and does not define the starting event for the survival estimates."],
    safetyReporting: { status: "in-supplement", note: "The table ends follow-up at the next treatment or 28 days after the last dose, whichever came first. The methods describe monitoring for 90 days after stopping." },
  },
  {
    ...article("40866342", "PMC12391381", ictan, "ictan", "NCT01996098"),
    id: "ictan-adjuvant-icotinib", name: "Adjuvant icotinib for resected EGFR-mutated stage II–IIIA non-small-cell lung cancer (ICTAN, GASTO1002): a randomized comparison study",
    authors: "Li N, Ou W, Cheng C, et al.", journal: "Signal Transduction and Targeted Therapy", studyRole: "primary-report",
    participants: 251, cancers: ["nsclc"], drugs: ["icotinib"],
    tldr: "After surgery and chemotherapy for lung cancer, people who took icotinib had a longer median time without the cancer returning.",
    summary: "ICTAN compared two courses of icotinib with observation in patients whose tumours had an EGFR exon 19 deletion or L858R mutation. Investigators counted a recurrence or death from the time of randomisation.",
    findings: ["Compared with observation, the hazard ratio for recurrence or death was 0.40 with a year of icotinib and 0.41 with six months.", "There were 73 deaths. Overall survival favoured each course over observation."],
    whatItMeans: "The direct comparison leaves open whether a longer course helps.",
    caveats: ["The trial stopped early with 135 of the planned 198 disease-free survival events. Several subgroup estimates appear only in figures. The authors deferred quality of life results."],
    analysisTiming: { dataCutoff: "2024-01-15", medianFollowUpMonths: 61.4, population: "All randomised patients" },
  },
  {
    ...article("40888443", "PMC12433830", ueno, "ht-pab", "NCT03969121"),
    id: "ueno-neoadjuvant-palbociclib", name: "Neoadjuvant palbociclib in women with operable, hormone receptor-positive breast cancer",
    authors: "Ueno T, Chow LWC, Han W, et al.", journal: "Endocrine-Related Cancer", studyRole: "primary-report",
    participants: 141, cancers: ["breast-cancer"], drugs: ["palbociclib", "letrozole", "tamoxifen"],
    tldr: "Adding palbociclib before breast surgery did not clearly change how many women fell into each risk group.",
    summary: "Women received endocrine therapy with palbociclib or placebo for 16 weeks. Of 141 women randomly assigned, 130 completed treatment and 126 had evaluable surgical samples. The first test compared the distribution of preoperative endocrine prognostic index scores.",
    findings: ["The low risk category included 10 of 66 women taking palbociclib and 8 of 60 taking placebo. The test across all categories gave a one-sided P value of 0.563.", "The investigators therefore did not formally test the second risk score, EPclin."],
    whatItMeans: "These scores cannot tell us whether adding palbociclib helps women live longer.",
    caveats: ["Recruitment fell short of the target. The reported complete response percentage does not match the stated randomised denominator. The safety section reports seven permanent stops with palbociclib while the patient flow text reports five treatment stops in that arm."],
  },
  {
    ...article("40888992", "PMC12474579", "10.1007/s10147-025-02852-9", "fresco-2", "NCT04322539"),
    id: "fresco-2-japan-fruquintinib", name: "Efficacy and safety of fruquintinib in patients with refractory metastatic colorectal cancer: a FRESCO-2 subgroup analysis of patients enrolled in Japan",
    authors: "Kotani D, Yoshino T, Masuishi T, et al.", journal: "International Journal of Clinical Oncology", studyRole: "secondary-analysis",
    participants: 56, cancers: ["colorectal"], drugs: ["fruquintinib"],
    tldr: "Researchers looked separately at people in Japan who joined a bowel cancer trial after other treatments had stopped working.",
    summary: "In this post hoc analysis of FRESCO-2, 40 people were assigned fruquintinib and 16 placebo. Both groups received supportive care. One person assigned fruquintinib took placebo, so safety counts use groups of 39 and 17.",
    findings: ["Median overall survival was 6.9 months with fruquintinib and 5.6 months with placebo. Median progression-free survival was 3.6 and 1.8 months respectively."],
    whatItMeans: "The small group in Japan cannot establish a separate survival benefit or show whether treatment works differently by country.",
    caveats: ["The analysis was unplanned. For overall survival the adjusted hazard ratio interval excludes one, while the stratified log-rank test gave P = 0.055. The authors treat the comparisons as descriptive."],
    analysisTiming: { dataCutoff: "2022-06-24", arms: [{ name: "Fruquintinib", medianFollowUpMonths: 9.2 }, { name: "Placebo", medianFollowUpMonths: 8.6 }] },
  },
];
