import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registry = (id: string) => ({ registry: "ClinicalTrials.gov", id, url: `https://clinicaltrials.gov/study/${id}` });
const trialLink = (id: string) => ({ label: `ClinicalTrials.gov ${id}`, url: registry(id).url });
const article = (pmid: string, doi: string, pmcid: string, manuscript = false) => {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  return {
    kind: "paper" as const, asOf, year: 2026, pmid, doi,
    reading: { version: manuscript ? "accepted-manuscript" as const : "published" as const, source: "PubMed Central", pmcid, url, accessed: asOf },
    links: [
      { label: "Full text", url },
      { label: "Journal article", url: `https://doi.org/${doi}` },
      { label: `PubMed ${pmid}`, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` },
    ],
  };
};

export const trialsPool488: TrialInput[] = [
  {
    kind: "trial", asOf, id: "phila", name: "PHILA", nct: "NCT03863223", phase: "3", status: "positive",
    sponsor: "Jiangsu HengRui Medicine Co., Ltd.", enrolled: 590,
    setting: "First treatment for HER2-positive metastatic breast cancer",
    tldr: "Women who added pyrotinib to trastuzumab and docetaxel lived longer without their cancer getting worse. Severe diarrhoea was more common.",
    summary: "In this double-blind trial in China, women received pyrotinib or a placebo alongside trastuzumab and docetaxel. Investigators measured the time until the cancer grew or the patient died. The trial excluded women with cancer in the central nervous system.",
    result: "At the planned final analysis, median progression-free survival was 22.1 months with pyrotinib and 10.5 months with placebo.",
    outcomes: [{
      endpoint: "Investigator-assessed progression-free survival", primary: true, unit: "months", dataCutoff: "2024-04-30",
      arms: [{ name: "Pyrotinib with trastuzumab and docetaxel", n: 297, value: 22.1 }, { name: "Placebo with trastuzumab and docetaxel", n: 293, value: 10.5 }],
      hr: 0.44, ci: [0.36, 0.53], source: "https://doi.org/10.1136/bmj-2025-087259",
    }],
    drugs: ["pyrotinib", "trastuzumab", "docetaxel"], cancers: ["breast-her2-positive"],
    keyPapers: ["paper-ma-phila-long-term", "paper-ma-phila-primary-bmj-2023"], links: [trialLink("NCT03863223"), { label: "PHILA follow-up, BMJ", url: "https://doi.org/10.1136/bmj-2025-087259" }],
  },
  {
    kind: "trial", asOf, id: "abc-03", name: "ABC-03", nct: "NCT00939848", phase: "2/3",
    sponsor: "University College, London", enrolled: 124, setting: "Advanced biliary tract cancer",
    tldr: "The trial tested whether adding cediranib to cisplatin and gemcitabine could delay the growth of advanced biliary tract cancer.",
    summary: "Patients received cisplatin and gemcitabine with either cediranib or placebo. The registry lists progression-free survival as the primary outcome. A later analysis combined both arms with patients from earlier ABC trials to study outcomes by tumour site. It cannot tell us how much cediranib helped.",
    cancers: ["biliary-tract-cancer", "cholangiocarcinoma", "gallbladder"], drugs: ["cisplatin", "gemcitabine"],
    keyPapers: ["paper-lamarca-abc-biliary-sites"], links: [trialLink("NCT00939848"), { label: "Pooled analysis by tumour site", url: "https://doi.org/10.1016/j.jhepr.2026.101833" }],
  },
];

export const papersPool488: PaperInput[] = [
  {
    ...article("41839514", "10.1136/bmj-2025-087259", "PMC12990035"),
    id: "paper-ma-phila-long-term", name: "Pyrotinib or placebo in combination with trastuzumab and docetaxel for HER2 positive metastatic breast cancer: long term survival results from randomised phase 3 PHILA trial",
    authors: "Ma F, Yan M, Li W, et al.", journal: "BMJ", paperType: "rct", studyRole: "updated-analysis",
    trials: ["phila"], registrations: [registry("NCT03863223")], cancers: ["breast-her2-positive"], drugs: ["pyrotinib", "trastuzumab", "docetaxel"],
    analysisTiming: { dataCutoff: "2025-05-30", medianFollowUpMonths: 45.5 },
    tldr: "Adding pyrotinib to the first treatment for HER2-positive metastatic breast cancer delayed cancer growth. More women had severe diarrhoea.",
    summary: "PHILA randomly assigned 590 women in China to pyrotinib or placebo with trastuzumab and docetaxel. The planned final analysis of progression-free survival used data through April 2024. The researchers updated survival in May 2025 after a median of 45.5 months of follow-up.",
    findings: [
      "At the planned final analysis, median progression-free survival was 22.1 months with pyrotinib and 10.5 months with placebo.",
      "By May 2025, 85 of 297 women in the pyrotinib group and 108 of 293 in the placebo group had died. Neither group had reached median overall survival.",
      "Grade 3 diarrhoea affected 142 of 297 women with pyrotinib and 13 of 293 with placebo.",
    ],
    whatItMeans: "The study shows what adding pyrotinib did when both groups received trastuzumab and docetaxel. It leaves open how pyrotinib compares with pertuzumab.",
    caveats: ["The trial had already met its main goal at the interim analysis. The later tests were nominal and the team had planned no formal test of overall survival.", "Half the control group received pyrotinib after study treatment by the first cutoff. Women with central nervous system metastases were excluded."],
  },
  {
    ...article("41875364", "10.1093/ejcts/ezag028", "PMC13020334"),
    id: "paper-tsuboi-keynote-671-stage-ii", name: "A Subgroup Analysis of Perioperative Pembrolizumab in Clinical Stage II Non-Small-Cell Lung Cancer from the Randomized KEYNOTE-671 Study",
    authors: "Tsuboi M, Wakelee H, Garassino MC, et al.", journal: "European Journal of Cardio-Thoracic Surgery", paperType: "rct", studyRole: "secondary-analysis",
    trials: ["keynote-671"], registrations: [registry("NCT03425643")], cancers: ["nsclc", "resectable-nsclc"], drugs: ["pembrolizumab", "cisplatin"],
    analysisTiming: { dataCutoff: "2024-08-19", medianFollowUpMonths: 49.9 },
    tldr: "Among people with stage II lung cancer, fewer had their cancer progress or return, could no longer have surgery or died when they received pembrolizumab around surgery. Its effect on overall survival remains uncertain in this group.",
    summary: "Of 797 people in KEYNOTE-671, 239 had clinical stage II disease before treatment. Both groups had chemotherapy before planned surgery. One group also received pembrolizumab before and after surgery and the other received placebo.",
    findings: ["An event occurred in 40 of 118 people with pembrolizumab and 71 of 121 with placebo. The hazard ratio for event-free survival was 0.50 (95% confidence interval 0.34 to 0.74).", "The hazard ratio for death was 0.69 (95% confidence interval 0.43 to 1.11).", "Treatment-related side effects led 20 of 118 people with pembrolizumab and 9 of 121 with placebo to stop all study treatment."],
    notes: ["For event-free survival the hazard ratios were 0.56 (95% confidence interval 0.35 to 0.88) in node-negative disease and 0.39 (0.19 to 0.82) in node-positive disease. For overall survival they were 0.73 (0.42 to 1.25) and 0.58 (0.21 to 1.56), respectively. These comparisons do not establish that nodal status changes the benefit."],
    whatItMeans: "The stage II results support the trial’s finding on event-free survival. The study cannot separate the effects of pembrolizumab before and after surgery.",
    caveats: ["The protocol specified this subgroup. Its analysis was exploratory, with limited power and no adjustment for multiple comparisons.", "Clinical stage describes the cancer before treatment. The surgical results cover only people who had surgery."],
  },
  {
    ...article("41880608", "10.1056/NEJMoa2511781", "PMC7619680", true),
    id: "paper-langley-patch-locally-advanced", name: "Transdermal Estradiol Patches in Locally Advanced Prostate Cancer",
    authors: "Langley RE, Gilbert DC, Mangar S, et al.", journal: "New England Journal of Medicine", paperType: "rct", studyRole: "primary-report",
    trials: ["patch-transdermal-oestradiol", "stampede"], registrations: [registry("NCT00303784"), registry("NCT00268476")], cancers: ["prostate"],
    analysisTiming: { dataCutoff: "2025-02-27" },
    tldr: "For men with locally advanced prostate cancer, oestradiol patches met the trial’s target for survival without distant spread compared with hormone injections. Men using patches reported fewer hot flushes and more breast enlargement.",
    summary: "PATCH and STAMPEDE-1 enrolled 1,360 men without distant metastases. The trial tested whether patches could keep the chance of being alive without metastases at three years within four percentage points of the rate with a luteinising hormone-releasing hormone agonist. The analysis counted both confirmed metastases and deaths.",
    findings: ["The hazard ratio for metastasis or death was 0.96. The one-sided upper 95% confidence limit of 1.11 fell below the non-inferiority threshold of 1.31.", "Five-year overall survival was 81.1% with patches and 79.2% with injections."],
    notes: ["Among men who continued their assigned treatment, 85% in each group maintained testosterone below the castration threshold over the first year. Only PATCH sites contributed to this analysis."],
    whatItMeans: "The treatments had different side effects. The trial leaves uncertainty about whether either treatment extends life more than the other.",
    caveats: ["The published abstract reports three-year metastasis-free survival of 85.9% with injections. The accepted manuscript gives 85.6% in Results and rounds to 86% in its abstract. Both versions give 87.1% with patches in their detailed results.", "Men could switch from patches to injections. The trial excluded men with a significant history of cardiovascular disease.", "The manuscript counts 213 deaths from prostate cancer in Results and 217 in supplementary Table 2. Both give 501 deaths overall."],
  },
  {
    ...article("41887529", "10.1016/j.jhepr.2026.101833", "PMC13264047"),
    id: "paper-lamarca-abc-biliary-sites", name: "Advanced extrahepatic cholangiocarcinoma and gallbladder cancer: Post-hoc analysis of the ABC-01, -02 and -03 clinical trials",
    authors: "Lamarca A, Ross P, Wasan HS, et al.", journal: "JHEP Reports", paperType: "observational", studyRole: "pooled-analysis",
    trials: ["abc-02", "abc-03"], registrations: [registry("NCT00262769"), registry("NCT00939848")], cancers: ["biliary-tract-cancer", "cholangiocarcinoma", "gallbladder"], drugs: ["cisplatin", "gemcitabine"],
    tldr: "Researchers looked back at three trials to see how long people with different biliary tract cancers lived after starting the same chemotherapy combination.",
    summary: "The analysis included 117 people with extrahepatic bile duct cancer and 112 with gallbladder cancer who received first-line cisplatin and gemcitabine. It included both ABC-03 groups, so some people also received cediranib. Survival was measured from randomisation.",
    findings: ["Median overall survival was 12.76 months for extrahepatic bile duct cancer and 10.84 months for gallbladder cancer.", "Tumours shrank or disappeared on scans in 28 of 117 people with extrahepatic bile duct cancer and 30 of 112 with gallbladder cancer."],
    whatItMeans: "These estimates describe people who received chemotherapy without a checkpoint inhibitor. They can help researchers plan future studies.",
    caveats: ["The researchers grouped people by tumour site after the trials. Missing data reduced the numbers in adjusted analyses. No one received checkpoint inhibitors.", "The abstract and opening Results reverse the distal and perihilar counts compared with the tables. Table 3 gives smaller overall survival samples than the full cohorts. The text and Table 2 also give different progression-free survival estimates in the comparison across tumour sites."],
  },
];
