import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registry = (id: string) => ({ label: "ClinicalTrials.gov " + id, url: "https://clinicaltrials.gov/study/" + id });
const report = (pmid: string, doi: string, pmcid: string, nct: string, secondary = false) => ({
  kind: "paper", asOf, year: 2026, pmid, doi, paperType: "rct", changedPractice: false,
  studyRole: secondary ? "secondary-analysis" : "primary-report",
  registrations: [{
    registry: "ClinicalTrials.gov", id: nct, url: registry(nct).url,
    relation: secondary ? "parent-trial" : "primary-study", statedIn: "abstract",
  }],
  links: [
    { label: "Journal article", url: "https://doi.org/" + doi },
    { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/" },
    { label: "Full text and supplements", url: "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/" },
    registry(nct),
  ],
} satisfies Partial<PaperInput>);

const lung = report("42129521", "10.1038/s43018-026-01161-y", "PMC13400306", "NCT04026412");
const lungArms = [
  { name: "Nivolumab plus ipilimumab", role: "experimental" as const, n: 287 },
  { name: "Nivolumab", role: "experimental" as const, n: 320 },
  { name: "Durvalumab", role: "active-comparator" as const, n: 318 },
];
const lungDrugs = ["nivolumab", "ipilimumab", "durvalumab"];

export const checkmate73l: TrialInput = {
  kind: "trial", asOf, id: "checkmate-73l", name: "CheckMate 73L", nct: "NCT04026412",
  phase: "3", status: "negative", sponsor: "Bristol-Myers Squibb", enrolled: 925,
  started: "2019-10-08", startedType: "actual", yearReported: 2026,
  setting: "Previously untreated stage III non-small cell lung cancer that could not be removed by surgery",
  tldr: "Starting nivolumab during chemotherapy and radiotherapy and then adding ipilimumab did not clearly delay lung cancer progression compared with giving durvalumab afterwards.",
  summary: "All three groups had chemotherapy and radiotherapy together. Two groups also started nivolumab at that point and continued it afterwards, with or without ipilimumab. The comparison group started durvalumab after chemoradiotherapy. Randomisation took place before this first phase of treatment.\n\nThe main comparison tested the strategy that included ipilimumab against the strategy with durvalumab. Median time until progression or death was 16.7 and 15.6 months respectively. The difference was uncertain. Lung inflammation occurred more often with both nivolumab strategies.",
  result: "The trial missed its primary endpoint. The investigators therefore did not formally test overall survival.",
  cancers: ["nsclc"], drugs: lungDrugs, keyPapers: ["paper-checkmate-73l-nat-cancer-2026"], links: lung.links,
};

export const phaseThreeReports493: PaperInput[] = [
  {
    ...lung, id: "paper-checkmate-73l-nat-cancer-2026",
    name: "CheckMate 73L: nivolumab during chemoradiotherapy for unresectable stage III non-small cell lung cancer",
    journal: "Nature Cancer", authors: "Peters S, Tan DSW, Gerber DE, et al.", participants: 925,
    tldr: "Adding nivolumab during chemoradiotherapy and continuing it with ipilimumab did not clearly delay lung cancer growth or death compared with durvalumab after chemoradiotherapy.",
    summary: "CheckMate 73L assigned 925 adults with previously untreated lung cancer to three treatment plans. All included chemotherapy and radiotherapy given together. Two added nivolumab during that treatment, followed by nivolumab with or without ipilimumab. The third used durvalumab after chemoradiotherapy.\n\nAt a median follow-up of 30.5 months, independent reviewers found no clear difference in progression-free survival between the plan that included ipilimumab and the durvalumab plan. The other nivolumab plan also showed no clear advantage. Both nivolumab groups had more lung inflammation.",
    analysisTiming: { dataCutoff: "2024-03-22", medianFollowUpMonths: 30.5 },
    sampleFlow: [{ stage: "Screened", n: 1787 }, { stage: "Randomised", n: 925 }],
    studyDesign: { allocation: { method: "randomized", masking: "open-label", ratio: "1:1:1", stratifiedBy: ["Age", "Disease stage", "Tumour PD-L1 expression"] }, arms: lungArms },
    endpoints: [
      { name: "Progression-free survival with the ipilimumab strategy versus durvalumab", role: "primary", endpointType: "clinical", clockStart: "Randomisation", definition: "First progression on blinded independent central review or death from any cause." },
      { name: "Overall survival", role: "secondary", endpointType: "clinical", clockStart: "Randomisation" },
      { name: "Progression-free survival with nivolumab alone after chemoradiotherapy versus durvalumab", role: "secondary", endpointType: "clinical" },
      { name: "Objective response", role: "secondary", endpointType: "clinical" },
      { name: "Adverse events", role: "secondary", endpointType: "safety" },
    ],
    findings: [
      "Median progression-free survival was 16.7 months with the ipilimumab strategy and 15.6 months with durvalumab. The hazard ratio was 0.95 with a 96% confidence interval of 0.77 to 1.19.",
      "Median overall survival in those groups was 34.6 and 40.2 months. The hazard ratio was 1.12 with a 95% confidence interval of 0.87 to 1.43.",
      "Grade 3 or 4 treatment-related side effects affected 57% with ipilimumab, 54% with nivolumab alone after chemoradiotherapy and 49% with durvalumab.",
    ],
    whatItMeans: "The trial tested starting immunotherapy during chemoradiotherapy. It cannot answer whether to switch medicines in someone who has already completed chemoradiotherapy.",
    caveats: [
      "The final progression analysis missed its target, so the planned sequence of tests stopped before overall survival. The comparison of nivolumab alone with durvalumab for progression was descriptive.",
      "Investigators judged the cause of lung inflammation. The main safety table ends at 30 days after consolidation or earlier retreatment. The authors also report fatal lung inflammation later, between days 31 and 100.",
    ],
    trials: ["checkmate-73l"], drugs: lungDrugs, cancers: ["nsclc"], terms: ["pfs", "os"],
  },
  {
    ...report("42223137", "10.1200/jco-26-00788", "PMC13641261", "NCT03656536"),
    id: "paper-fight-302-pemigatinib-jco-2026", name: "FIGHT-302: first-line pemigatinib for advanced bile duct cancer with an FGFR2 rearrangement",
    journal: "Journal of Clinical Oncology", authors: "Bekaii-Saab TS, Melisi D, Wilmink H, et al.", participants: 167,
    tldr: "In an early-closed trial of advanced bile duct cancer with an FGFR2 rearrangement, people starting pemigatinib went longer before progression or death than those starting chemotherapy.",
    summary: "FIGHT-302 compared pemigatinib with gemcitabine and cisplatin as first treatment for locally advanced or metastatic bile duct cancer with a rearrangement of the FGFR2 gene. The trial closed early after a change in standard care. Of 167 people randomly assigned, 83 started pemigatinib and 73 of the 84 assigned chemotherapy started it.\n\nIndependent review found a median of 8.3 months before progression or death with pemigatinib and 6.8 months with chemotherapy. Tumours shrank enough to count as a response in 39 of 83 and 13 of 84 people respectively. After progression, 42 people crossed over from chemotherapy to pemigatinib.",
    sampleFlow: [{ stage: "Prescreened", n: 4563 }, { stage: "Screened", n: 196 }, { stage: "Randomised", n: 167 }],
    studyDesign: {
      allocation: { method: "randomized", masking: "open-label", ratio: "1:1", stratifiedBy: ["Prior chemotherapy cycle", "Region", "Tumour burden"] },
      arms: [{ name: "Pemigatinib", role: "experimental", n: 83 }, { name: "Gemcitabine/cisplatin", role: "active-comparator", n: 84 }],
    },
    endpoints: [
      { name: "Progression-free survival", role: "primary", endpointType: "clinical", clockStart: "Randomisation", definition: "Progression on independent central review or death from any cause." },
      { name: "Overall survival", role: "secondary", endpointType: "clinical", clockStart: "Randomisation" },
      { name: "Objective response", role: "secondary", endpointType: "clinical" },
      { name: "Duration of response", role: "secondary", endpointType: "clinical", clockStart: "First complete or partial response" },
      { name: "Disease control", role: "secondary", endpointType: "clinical" },
    ],
    findings: [
      "The hazard ratio for progression or death was 0.58 with a 95% confidence interval of 0.39 to 0.87. The authors report a nominal p value of 0.0078.",
      "Median overall survival was 24.4 months with pemigatinib and 25.0 months with chemotherapy.",
      "Side effects of grade 3 or higher occurred in 65 of 83 people taking pemigatinib and 49 of 73 taking chemotherapy.",
    ],
    whatItMeans: "The trial suggests pemigatinib delayed progression compared with chemotherapy alone. It leaves open how starting pemigatinib compares with adding immunotherapy to chemotherapy.",
    caveats: [
      "Early closure meant fewer patients and events than planned. Switching to targeted therapy after chemotherapy complicates the survival comparison.",
      "Eleven people assigned chemotherapy withdrew before treatment. The safety analysis excluded them. The subgroup forest plot has no readable numerical text layer.",
    ],
    trials: ["fight-302"], drugs: ["pemigatinib", "gemcitabine-cisplatin"], cancers: ["cholangiocarcinoma"], terms: ["pfs", "os"],
  },
  {
    ...report("42234958", "10.1182/bloodadvances.2026019937", "PMC13495367", "NCT03652064", true),
    id: "paper-cepheus-mrd-blood-adv-2026", name: "CEPHEUS: depth and duration of response with daratumumab for newly diagnosed myeloma",
    journal: "Blood Advances", authors: "Zweegman S, Facon T, Hungria V, et al.", participants: 395,
    tldr: "More people with newly diagnosed myeloma who were ineligible for transplant or deferred it had no detectable disease in their bone marrow for at least a year when treatment included daratumumab.",
    summary: "This expanded analysis of CEPHEUS followed 395 people for a median of 58.7 months. Both groups received bortezomib, lenalidomide and dexamethasone, then continued lenalidomide and dexamethasone. One group also received daratumumab throughout.\n\nThe main measure required a complete response or better and no measurable residual disease in bone marrow at a sensitivity of one cell in 100,000. The researchers counted missing or indeterminate responses as positive for residual disease. They also looked for longer responses and repeated the analysis with a more sensitive test.",
    analysisTiming: { dataCutoff: "2024-05-07", medianFollowUpMonths: 58.7 },
    studyDesign: {
      allocation: { method: "randomized", masking: "open-label", ratio: "1:1", stratifiedBy: ["Disease stage", "Age and transplant eligibility"] },
      arms: [{ name: "D-VRd", role: "experimental", n: 197 }, { name: "VRd", role: "active-comparator", n: 198 }],
    },
    endpoints: [
      { name: "Complete response or better with undetectable residual disease at one cell in 100,000", role: "primary", endpointType: "surrogate", assessmentWindow: "After randomisation and before progression or further myeloma treatment" },
      { name: "Progression-free survival by residual disease status", role: "exploratory", endpointType: "clinical" },
    ],
    findings: [
      "At the main sensitivity threshold, 60.9% with daratumumab and 39.4% without it met the response criteria. The corresponding rates for responses lasting at least a year were 49.2% and 27.3%.",
      "At a sensitivity of one cell in a million, 46.2% and 27.3% met the criteria. Responses lasting at least a year occurred in 34.0% and 16.2%.",
    ],
    whatItMeans: "Adding daratumumab increased the chance of a sustained deep response. Among people who reached a deep response, the comparisons leave uncertainty about how much longer each group went without progression.",
    caveats: [
      "The overall response and progression results repeat the earlier trial analysis. Comparisons by response select patients after randomisation and the authors report nominal tests.",
      "The trial excluded people aged 80 or older and those with a frailty score of 2 or higher. In the small group with high-risk chromosome changes, more people taking daratumumab missed a marrow test.",
      "The report does not state the starting point for the overall progression clock or give all subgroup sizes in the text.",
    ],
    trials: ["cepheus"], cancers: ["multiple-myeloma"], drugs: ["daratumumab", "bortezomib", "lenalidomide", "dexamethasone"], terms: ["mrd-negativity-myeloma", "pfs"],
  },
];
