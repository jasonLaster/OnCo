import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const kidney = { pmid: "39815637", pmcid: "PMC12042800", doi: "10.1093/jjco/hyae182", nct: "NCT02853331" };
const advanced = { pmid: "39820749", pmcid: "PMC11739584", doi: "10.1038/s41467-025-56096-2", nct: "NCT05054751" };
const early = { pmid: "39838118", pmcid: "PMC11835735", doi: "10.1038/s41591-024-03414-8", nct: "NCT04109066" };
const fullText = (pmcid: string) => `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
const links = ({ pmcid, nct, doi }: typeof early) => [
  { label: "Full text", url: fullText(pmcid) },
  { label: "Journal article", url: `https://doi.org/${doi}` },
  { label: `ClinicalTrials.gov ${nct}`, url: `https://clinicaltrials.gov/study/${nct}` },
];
function paper(source: typeof early, trial: string) {
  const { pmid, pmcid, doi, nct } = source;
  return {
    kind: "paper" as const, paperType: "rct" as const, asOf, year: 2025, pmid, doi, links: links(source),
    trials: [trial], registrations: [{ registry: "ClinicalTrials.gov", id: nct, url: `https://clinicaltrials.gov/study/${nct}` }],
    reading: { version: "published" as const, source: "PubMed Central", pmcid, url: fullText(pmcid), accessed: asOf },
  };
}

export const papersPool505: PaperInput[] = [
  {
    ...paper(kidney, "keynote-426"), id: "chung-keynote-426-east-asia", studyRole: "secondary-analysis",
    name: "KEYNOTE-426 in East Asia for untreated metastatic clear cell kidney cancer",
    authors: "Chung HJ, Kondoh C, Bae WK, et al.", journal: "Japanese Journal of Clinical Oncology",
    cancers: ["rcc", "clear-cell-rcc"], drugs: ["pembrolizumab", "axitinib", "sunitinib"], participants: 130,
    tldr: "Among people enrolled in East Asia, kidney cancer took longer to progress with pembrolizumab and axitinib than with sunitinib. The effect on overall survival was uncertain.",
    summary: "Chung and colleagues studied 130 participants from Japan, South Korea and Taiwan in KEYNOTE-426. The trial assigned 62 to pembrolizumab with axitinib and 68 to sunitinib. One person assigned to sunitinib did not start treatment, so the safety analysis included 67 people in that group.",
    analysisTiming: { dataCutoff: "2021-01-11", medianFollowUpMonths: 42.1, population: "Whole trial, from randomisation to data cutoff" },
    findings: [
      "Median progression-free survival was 20.6 months with the combination and 10.0 months with sunitinib.",
      "The hazard ratio for death was 0.85 (95% confidence interval 0.50 to 1.44).",
      "Grade 3 or 4 treatment-related side effects affected 43 of 62 and 50 of 67 people respectively.",
    ],
    whatItMeans: "The difference in time without progression was clearer than the difference in how long people lived.",
    caveats: ["The researchers did not plan this regional analysis in advance or adjust for multiple comparisons. The small groups differed at baseline.", "The supplementary document was unavailable for verification."],
  },
  {
    ...paper(advanced, "leonarda-1"), id: "xu-leonarda-1", studyRole: "primary-report",
    name: "LEONARDA-1 and lerociclib with fulvestrant after endocrine therapy",
    authors: "Xu B, Zhang Q, Luo Y, et al.", journal: "Nature Communications", participants: 275,
    cancers: ["breast-cancer"], drugs: ["lerociclib", "fulvestrant"],
    tldr: "Adding lerociclib to fulvestrant delayed progression of advanced breast cancer after earlier hormone treatment. More people had severe side effects.",
    summary: "LEONARDA-1 enrolled people in China with hormone receptor-positive, HER2-negative advanced breast cancer that had returned or grown after endocrine therapy. Investigators assessed progression, and a separate blinded review also found a longer time without progression with lerociclib.",
    analysisTiming: { dataCutoff: "2022-12-02", arms: [
      { name: "Lerociclib plus fulvestrant", medianFollowUpMonths: 7.36 },
      { name: "Placebo plus fulvestrant", medianFollowUpMonths: 7.33 },
    ] },
    findings: [
      "Median progression-free survival was 11.07 months with lerociclib and 5.49 months with placebo. Both groups received fulvestrant.",
      "Grade 3 or higher adverse events affected 79 of 137 people with lerociclib and 21 of 138 with placebo.",
      "At a later, unplanned analysis after a median of 23 months, the hazard ratio for death was 0.649 (95% confidence interval 0.410 to 1.028).",
    ],
    whatItMeans: "The trial found a delay in progression. Whether people lived longer remained uncertain.",
    caveats: ["The study excluded people who had taken fulvestrant or a CDK4/6 inhibitor. All centres were in China.", "Overall survival was immature at the first analysis. The March 2024 update was unplanned."],
  },
  {
    ...paper(early, "checkmate-7fl"), id: "loi-checkmate-7fl", studyRole: "primary-report",
    name: "CheckMate 7FL and nivolumab before surgery for high-risk oestrogen receptor-positive breast cancer",
    authors: "Loi S, Salgado R, Curigliano G, et al.", journal: "Nature Medicine", participants: 521,
    cancers: ["breast-cancer"], drugs: ["nivolumab", "paclitaxel", "cyclophosphamide"],
    tldr: "More people had no invasive cancer left in the breast or lymph nodes at surgery when nivolumab was added to chemotherapy. The trial could not establish whether this prevented recurrence.",
    summary: "CheckMate 7FL tested nivolumab before surgery for high-risk, early oestrogen receptor-positive, HER2-negative breast cancer. Enrolment ended early. The investigators changed the primary outcome to pathological complete response alone and made event-free survival exploratory.",
    sampleFlow: [{ stage: "Screened", n: 830 }, { stage: "Randomised", n: 521 },
      { stage: "Modified intention to treat", n: 510, excluded: [{ reason: "Insufficient follow-up after sites in Russia closed", n: 11 }] }],
    biomarkerDefinitions: [{ name: "PD-L1 on tumour-infiltrating immune cells", method: "VENTANA SP142 immunohistochemistry", positivity: "At least 1% immune cells", cutoffBasis: "prespecified", reader: "central" }],
    findings: [
      "At surgery, 63 of 257 people assigned nivolumab and 35 of 253 assigned placebo had a pathological complete response.",
      "At 18 months, estimated event-free survival was 89.1% with nivolumab and 91.7% with placebo.",
      "Among 517 treated participants, investigators attributed two deaths to study drug toxicity with nivolumab and none with placebo.",
    ],
    whatItMeans: "The surgical findings show an effect on the amount of cancer left after treatment. Longer follow-up would be needed to judge recurrence.",
    caveats: ["The abstract describes 510 people as randomised. The full text reports 521 randomised and 510 included in the response analysis after 11 exclusions.", "Early closure left too few events for a reliable survival comparison. The secondary and exploratory comparisons had no adjustment for multiple testing."],
  },
];

export const trialsPool505: TrialInput[] = [
  {
    kind: "trial", id: "leonarda-1", name: "LEONARDA-1", nct: advanced.nct, asOf, phase: "3", status: "positive",
    allocation: { method: "randomized", ratio: "1:1", masking: "double-blind", sites: 53 },
    sponsor: "Genor Biopharma Co., Ltd.", enrolled: 275, yearReported: 2025, links: links(advanced), keyPapers: ["xu-leonarda-1"],
    cancers: ["breast-cancer"], drugs: ["lerociclib", "fulvestrant"],
    setting: "Hormone receptor-positive, HER2-negative locally advanced or metastatic breast cancer after endocrine therapy",
    tldr: "Adding lerociclib to fulvestrant gave people more time before advanced breast cancer progressed.",
    summary: "In this double-blind trial at 53 centres in China, all participants received fulvestrant. Random assignment determined who also took lerociclib or a placebo. The main outcome was time from randomisation to progression or death, assessed by the investigators. Severe side effects were more frequent with lerociclib.",
    result: "Median progression-free survival was 11.07 months with lerociclib and 5.49 months with placebo. Overall survival remained uncertain.",
    arms: [{ name: "Lerociclib plus fulvestrant", role: "experimental", n: 137 }, { name: "Placebo plus fulvestrant", role: "placebo-comparator", n: 138 }],
    outcomes: [{ endpoint: "Investigator-assessed progression-free survival", primary: true, unit: "months", dataCutoff: "2022-12-02",
      arms: [{ name: "Lerociclib plus fulvestrant", n: 137, value: 11.07 }, { name: "Placebo plus fulvestrant", n: 138, value: 5.49 }],
      hr: 0.451, ci: [0.311, 0.656], p: "0.000016", source: fullText(advanced.pmcid) }],
  },
  {
    kind: "trial", id: "checkmate-7fl", name: "CheckMate 7FL", nct: early.nct, asOf, phase: "3", status: "positive",
    allocation: { method: "randomized", ratio: "1:1", masking: "double-blind", sites: 221 },
    sponsor: "Bristol-Myers Squibb", enrolled: 521, yearReported: 2025, links: links(early), keyPapers: ["loi-checkmate-7fl"],
    cancers: ["breast-cancer"], drugs: ["nivolumab", "paclitaxel", "cyclophosphamide"],
    setting: "Before surgery for high-risk, early oestrogen receptor-positive, HER2-negative breast cancer",
    tldr: "Adding nivolumab to chemotherapy increased the chance of clearing invasive breast cancer before surgery.",
    summary: "The trial compared nivolumab and placebo alongside chemotherapy before surgery. The investigators stopped enrolment early and made pathological complete response the sole primary outcome. They assessed response in 510 of 521 randomised people. The trial had too few events to establish an effect on event-free survival. Two deaths in the nivolumab group were attributed to study drug toxicity.",
    result: "At surgery, 24.5% with nivolumab and 13.8% with placebo had no invasive cancer left in the breast or lymph nodes.",
    arms: [{ name: "Nivolumab plus neoadjuvant chemotherapy", role: "experimental", n: 263 }, { name: "Placebo plus neoadjuvant chemotherapy", role: "placebo-comparator", n: 258 }],
    outcomes: [{ endpoint: "Pathological complete response", primary: true, unit: "percent", analysis: { n: 510, label: "Modified intention to treat" },
      arms: [{ name: "Nivolumab plus neoadjuvant chemotherapy", n: 257, value: 24.5 }, { name: "Placebo plus neoadjuvant chemotherapy", n: 253, value: 13.8 }],
      p: "0.0021", source: fullText(early.pmcid) }],
  },
];
