import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const falconArms = [
  { name: "Fulvestrant", role: "experimental", n: 230 },
  { name: "Anastrozole", role: "active-comparator", n: 232 },
] satisfies TrialInput["arms"];

export const falconBreast: TrialInput = {
  id: "falcon-breast", kind: "trial", name: "FALCON (fulvestrant versus anastrozole)", asOf,
  nct: "NCT01602380", phase: "3", sponsor: "AstraZeneca", enrolled: 462, started: "2012-10-17",
  setting: "Postmenopausal women with hormone receptor-positive advanced breast cancer and no prior endocrine therapy",
  allocation: { method: "randomized", masking: "double-blind", designType: "parallel" }, arms: falconArms,
  cancers: ["breast-cancer"], drugs: ["fulvestrant", "anastrozole"],
  keyPapers: ["paper-falcon-final-survival-2025"],
  tldr: "Researchers compared two hormone treatments for advanced breast cancer in women who had never taken hormone therapy.",
  summary: "Women after menopause received fulvestrant or anastrozole. The main question was how long they lived without the cancer getting worse. The team also followed how long they lived overall.",
  result: "Fulvestrant improved progression-free survival. The final analysis found no clear difference in overall survival.",
  links: [
    { label: "ClinicalTrials.gov NCT01602380", url: "https://clinicaltrials.gov/study/NCT01602380" },
    { label: "Final survival report", url: "https://pubmed.ncbi.nlm.nih.gov/39772884/" },
  ],
};

function sources(pmid: string, pmcid: string, doi: string, id: string) {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  return {
    kind: "paper", asOf, year: 2025, pmid, doi, paperType: "rct",
    registrations: [{ registry: "ClinicalTrials.gov", id, url: `https://clinicaltrials.gov/study/${id}`, relation: "parent-trial" }],
    reading: { version: "published", source: "PubMed Central", pmcid, url, accessed: asOf },
    links: [{ label: "Full text", url }, { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` }, { label: "Journal article", url: `https://doi.org/${doi}` }],
  } satisfies Partial<PaperInput>;
}

export const papers503: PaperInput[] = [
  {
    participants: 1065, ...sources("39754976", "PMC11758124", "10.1016/j.esmoop.2024.104085", "NCT00412022"),
    id: "paper-hoboe-ten-year-2025", name: "HOBOE at ten years: hormone treatment before menopause after breast cancer surgery",
    journal: "ESMO Open", authors: "Gravina A, Gargiulo P, De Laurentiis M, et al.",
    trials: ["nct00412022"], studyRole: "updated-analysis", cancers: ["breast-cancer"],
    drugs: ["triptorelin", "tamoxifen", "letrozole", "zoledronic-acid"],
    studyDesign: {
      allocation: { method: "randomized", ratio: "1:1:1", masking: "open-label", sites: 16, country: "Italy" },
      arms: [
        { name: "Tamoxifen plus triptorelin", role: "active-comparator", n: 354 },
        { name: "Letrozole plus triptorelin", role: "experimental", n: 356 },
        { name: "Zoledronic acid plus letrozole and triptorelin", role: "experimental", n: 355 },
      ],
    },
    analysisTiming: { dataCutoff: "2024-10-24", additionalFollowUp: [{ population: "Premenopausal efficacy cohort", statistic: "median", value: 9.2, unit: "years", source: { location: "Results", text: "The cut-off date for the present updated analysis was the 24 October 2024 with a median follow-up of 9.2 years (IQR 7.5-11.3 years)." } }] },
    endpoints: [
      { name: "Disease-free survival", role: "primary", definedBy: "amended", clockStart: "Randomisation", components: ["Recurrence", "Contralateral invasive breast cancer", "Ductal carcinoma in situ", "Other second malignancy", "Death from any cause"] },
      { name: "Overall survival", role: "secondary", clockStart: "Randomisation" },
      { name: "Safety", role: "secondary", endpointType: "safety" },
    ],
    tldr: "With treatment to suppress the ovaries, women taking letrozole lived longer without a breast cancer recurrence or another study event than women taking tamoxifen.",
    summary: "The amended study followed 1,065 premenopausal women after surgery for hormone receptor-positive early breast cancer. All received triptorelin. At ten years, estimated disease-free survival was 75.8% with tamoxifen, 83.8% with letrozole and 82.4% with letrozole plus zoledronic acid.",
    findings: ["Both letrozole groups had longer disease-free survival than the tamoxifen group. Adding zoledronic acid to letrozole showed no clear further improvement.", "The study found no clear difference in overall survival between the three groups."],
    whatItMeans: "The study counted new cancers and deaths as well as breast cancer returning. The result applies to women receiving ovarian suppression.",
    caveats: ["The abstract and Results give slightly different adjusted hazard ratios from Table 2. Both versions are retained. The appendix is labelled eight-year update and gives different joint pain counts from Table 3.", "The exploratory analysis by HER2 status included few women with HER2-positive tumours. Safety comparisons used treatment received."],
  },
  {
    participants: 462, ...sources("39772884", "PMC12054979", "10.1200/jco.24.00994", "NCT01602380"),
    id: "paper-falcon-final-survival-2025", name: "FALCON final survival results for fulvestrant and anastrozole in advanced breast cancer",
    authors: "Robertson JFR, Shao Z, Noguchi S, et al.", journal: "Journal of Clinical Oncology",
    trials: ["falcon-breast"], studyRole: "updated-analysis", cancers: ["breast-cancer"], drugs: ["fulvestrant", "anastrozole"],
    analysisTiming: { dataCutoff: "2022-07-11", medianFollowUpMonths: 37.1 },
    analysisStatus: { prespecified: true, interim: false, amendedAfterEnrolment: true, note: "The team amended the trigger for the final survival analysis after the primary analysis." },
    endpoints: [{ name: "Overall survival", role: "secondary", clockStart: "Randomisation (Figures 1 and 2)", stoppingRule: "At least 65% maturity and at least eight years after the last enrolment." }],
    tldr: "Women taking fulvestrant or anastrozole for advanced breast cancer lived for similar lengths of time in the final analysis.",
    summary: "The trial enrolled postmenopausal women with hormone receptor-positive, HER2-negative advanced breast cancer who had never received endocrine therapy. At the final analysis, 314 of 462 women had died. Median overall survival was 44.8 months with fulvestrant and 42.7 months with anastrozole.",
    findings: ["The confidence interval for overall survival included no effect. The earlier analysis found longer progression-free survival with fulvestrant.", "The apparent survival difference in women without visceral disease remained uncertain."],
    whatItMeans: "Delaying cancer progression did not translate into a clear difference in how long women lived.",
    caveats: ["The study lacked power to establish a survival benefit. The analyses were descriptive. Figure 1 reports a nominal two-sided P value. The one-sided threshold in the methods refers to the planned significance level.", "The within-treatment comparisons by site of disease were post hoc. The online data supplement was unavailable for verification."],
  },
  {
    participants: 341, ...sources("39775763", "PMC12105721", "10.1182/blood.2024025154", "NCT02997202"),
    id: "paper-morpho-residual-disease-2025", name: "MORPHO: residual leukaemia and relapse after transplant for FLT3-ITD acute myeloid leukaemia",
    authors: "Levis MJ, Hamadani M, Logan BR, et al.", journal: "Blood",
    studyRole: "biomarker-substudy", trials: ["morpho"], cancers: ["aml", "aml-flt3"], drugs: ["gilteritinib"],
    sampleFlow: [{ stage: "Randomised", n: 356 }, { stage: "Paired marrow samples available", n: 341, excluded: [{ reason: "Missing pre-transplant sample", n: 6 }, { reason: "Missing post-transplant sample", n: 9 }] }],
    analysisStatus: { note: "Post hoc study of paired samples from the randomised maintenance trial." },
    endpoints: [{ name: "Relapse-free survival by residual disease level", role: "post-hoc", clockStart: "Randomisation" }, { name: "Cumulative incidence of relapse by residual disease level", role: "post-hoc", clockStart: "Randomisation" }],
    tldr: "Tests of bone marrow around the time of transplant helped researchers understand whose leukaemia was more likely to return.",
    summary: "Researchers studied 341 adults in first remission with samples from before and after transplant. They looked for remaining leukaemia cells carrying a change in the FLT3 gene. In the placebo group, higher levels of residual disease were associated with shorter relapse-free survival.",
    findings: ["Leukaemia returned in some people even when neither sample showed residual disease.", "Estimates of how the effect of gilteritinib varied with residual disease depended on the statistical model."],
    whatItMeans: "The marrow tests provide information about the chance of relapse. They cannot establish an individual treatment threshold from this analysis alone.",
    caveats: ["This post hoc analysis excluded people with missing samples. The original trial counted missing results as negative.", "The abstract and Results differ on the relapse percentage with detectable disease. The Results exclude deaths in remission from that denominator. Supplementary Tables 3 and 8 use different post-transplant denominators."],
  },
  {
    participants: 221, ...sources("39778121", "PMC12005868", "10.1200/jco-24-02239", "NCT02998528"),
    id: "paper-checkmate-816-dual-immunotherapy-2025", name: "CheckMate 816: nivolumab plus ipilimumab before lung cancer surgery",
    authors: "Awad MM, Forde PM, Girard N, et al.", journal: "Journal of Clinical Oncology",
    trials: ["checkmate-816"], studyRole: "secondary-analysis", cancers: ["nsclc", "resectable-nsclc"], drugs: ["nivolumab", "ipilimumab"],
    analysisTiming: { dataCutoff: "2022-10-14", medianFollowUpMonths: 49.2 },
    studyDesign: { allocation: { method: "randomized", ratio: "1:1", masking: "open-label" }, arms: [
      { name: "Nivolumab plus ipilimumab", role: "experimental", n: 113 },
      { name: "Chemotherapy", role: "active-comparator", n: 108, description: "Platinum doublet" },
    ] },
    endpoints: [
      { name: "Event-free survival", role: "exploratory", clockStart: "Randomisation", components: ["Progression", "Recurrence", "Death"] },
      { name: "Overall survival", role: "exploratory" },
      { name: "Pathological complete response", role: "exploratory", endpointType: "surrogate" },
    ],
    tldr: "More people had no living cancer cells in the tissue removed at surgery after two immunotherapy drugs than after chemotherapy. More people also had early progression or death with immunotherapy.",
    summary: "This exploratory comparison included 221 people with stage IB to IIIA non-small cell lung cancer suitable for surgery. Researchers compared nivolumab plus ipilimumab with chemotherapy given before surgery. The event-free survival curves crossed at nine months.",
    findings: ["At three years, estimated event-free survival was 56% with the two immunotherapy drugs and 44% with chemotherapy. The hazard ratio remained compatible with no effect.", "Overall survival data were immature."],
    whatItMeans: "This analysis asks a different question from the main trial comparison of nivolumab plus chemotherapy with chemotherapy alone. A single average hazard ratio obscures the early events.",
    caveats: ["The trial lacked power for this exploratory comparison. The online data supplement was unavailable for verification.", "The abstract and Results report different percentages for surgery. The surgical safety footnote reverses the arm counts reported in Results."],
  },
];
