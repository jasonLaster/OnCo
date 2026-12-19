import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const study = (id: string, label: string) => ({ label, url: `https://clinicaltrials.gov/study/${id}` });
const article = (pmcid: string) => ({ label: "Full article", url: `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/` });
const hlx = study("NCT03084237", "HLX02-BC01 registration");
const hlxPaper = article("PMC11875137");
const breast = ["breast-her2-positive", "breast-cancer"];

export const trialsPool507: TrialInput[] = [{
  kind: "trial", id: "hlx02-bc01", name: "HLX02-BC01", asOf,
  phase: "3", design: "equivalence", status: "positive", nct: "NCT03084237",
  sponsor: "Shanghai Henlius Biotech", enrolled: 649, enrolledBasis: "randomised",
  enrolledNote: "The registry lists 652 participants. Xu and colleagues report 649 randomised patients in the intention-to-treat analysis.",
  setting: "First treatment of metastatic HER2-positive breast cancer with docetaxel and either the trastuzumab biosimilar HLX02 or European reference trastuzumab.",
  tldr: "Tumours shrank in about the same proportion of people who took either version of trastuzumab with docetaxel for breast cancer that had spread.",
  summary: "The double-blind trial compared two versions of trastuzumab with the same chemotherapy. Independent reviewers assessed the best tumour response through week 24. The trial defined equivalent response rates as a difference whose confidence interval stayed within 13.5 percentage points in either direction.\n\nThe observed difference was -0.1 percentage points, with a 95% confidence interval from -7.0 to 6.9. This test applied to tumour response. The trial assessed survival separately.",
  result: "The response rates met the trial's criteria for equivalence.",
  outcomes: [{ endpoint: "Best objective response through week 24", primary: true, unit: "%",
    arms: [{ name: "HLX02 and docetaxel", n: 324, value: 71.3 }, { name: "European reference trastuzumab and docetaxel", n: 325, value: 71.4 }],
    source: hlxPaper.url }],
  links: [hlx, hlxPaper], cancers: breast, drugs: ["trastuzumab", "docetaxel"],
  keyPapers: ["paper-hlx02-bc01-follow-up-2025"],
}];

export const papersPool507: PaperInput[] = [
  {
    kind: "paper", id: "paper-idea-france-greece-ctdna-immunoscore-2025", asOf,
    name: "Circulating tumour DNA and Immunoscore after surgery for stage III colon cancer in IDEA-France and HORG-IDEA-Greece",
    authors: "Taieb J, Souglakos J, Boukovinas I, et al.", journal: "Journal of Clinical Oncology", year: 2025,
    doi: "10.1200/JCO.24.00648", pmid: "39903903", paperType: "translational", studyRole: "biomarker-substudy",
    trials: ["idea-collaboration"], cancers: ["colorectal", "colon-cancer"], participants: 554,
    links: [article("PMC12054978"), study("NCT00958737", "IDEA-France registration (French cohort only)")],
    sampleFlow: [{ stage: "Enrolled across the French and Greek trials", n: 2717 }, { stage: "Consented to optional research", n: 2052 },
      { stage: "Had enough plasma for testing", n: 554 }, { stage: "Had both marker results", n: 421 }],
    cohorts: [{ name: "Postoperative plasma", role: "study-cohort", n: 554, subgroups: [{ label: "France", n: 422 }, { label: "Greece", n: 132 }] },
      { name: "Plasma and Immunoscore", role: "reanalysis", n: 421 }],
    tldr: "After surgery for stage III colon cancer, people with traces of tumour DNA in their blood were more likely to have the cancer return. The study could not establish whether the blood test could guide how long to continue chemotherapy.",
    summary: "Researchers tested stored blood taken before chemotherapy in two of the six IDEA trials. They looked for circulating tumour DNA using a test tailored to each person's tumour. They also measured immune cells in tumour tissue with Immunoscore.\n\nThe primary outcome of this post hoc analysis was time from randomisation to recurrence or death from colon cancer. After accounting for other factors, a positive blood test remained associated with this outcome and with shorter overall survival.",
    findings: [
      "The test detected tumour DNA in 109 of 554 people. At two years, 43.5% of those with detectable DNA and 88.1% of those without it were free of recurrence or death from colon cancer.",
      "The adjusted hazard ratio for recurrence or death from colon cancer was 5.21 (95% confidence interval 3.59 to 7.58) in 421 people. For death from any cause it was 4.84 (3.40 to 6.89) in 554 people.",
      "Among people with a negative blood test, time to recurrence differed between the high and low Immunoscore groups. The authors found no clear association in people with a positive blood test.",
    ],
    whatItMeans: "The blood test gave information about risk after surgery. Cancer still returned in some people with a negative test.",
    caveats: [
      "Only a subset had enough stored plasma. Researchers measured the markers after the trials and did not adjust for multiple tests.",
      "The results and discussion reverse the risk labels for two estimates after three months of chemotherapy. Table 2 and the text also differ slightly on the unadjusted survival interval. The table labels identify the adjusted Immunoscore estimates.",
    ],
  },
  {
    kind: "paper", id: "paper-maia-patient-reported-outcomes-2025", asOf,
    name: "Quality of life with daratumumab for newly diagnosed multiple myeloma in MAIA",
    authors: "Perrot A, Facon T, Plesner T, et al.", journal: "European Journal of Haematology", year: 2025,
    doi: "10.1111/ejh.14392", pmid: "39952901", paperType: "rct", studyRole: "secondary-analysis",
    trials: ["maia"], participants: 737, analysisTiming: { medianFollowUpMonths: 64.5 },
    drugs: ["daratumumab", "lenalidomide", "dexamethasone"], cancers: ["myeloma-transplant-ineligible", "multiple-myeloma"],
    registrations: [{ registry: "ClinicalTrials.gov", id: "NCT02252172", statedIn: "trial-registration", relation: "parent-trial" }],
    links: [article("PMC11976685"), study("NCT02252172", "MAIA registration")],
    tldr: "Among people with newly diagnosed myeloma who could not have a transplant, more reported improvements in general health, physical function and fatigue when they took daratumumab with lenalidomide and dexamethasone.",
    summary: "This final post hoc analysis examined questionnaires from a randomised, open-label trial. Participants answered questions about global health, physical function, pain and fatigue until their myeloma progressed. Median follow-up was 64.5 months.\n\nThe authors compared meaningful improvement at individual visits and separately measured time to the first worsening. The two analyses used different thresholds.",
    findings: [
      "At cycle 36, 54.6% reported a meaningful improvement in global health with daratumumab compared with 39.5% on lenalidomide and dexamethasone alone. At cycle 60 the figures were 52.6% and 50.0%.",
      "The odds ratio for pain improvement at cycle 36 was 1.41 (95% confidence interval 0.90 to 2.22). Median time to worsening pain was 71.5 months with daratumumab and 57.5 months without it.",
    ],
    whatItMeans: "A treatment can delay worsening pain even when the difference in pain relief at one visit remains uncertain.",
    caveats: ["Fewer people completed later questionnaires, especially in the group without daratumumab. People still receiving treatment may have been more likely to be responding.", "The authors assessed frailty retrospectively. The subgroup comparisons were descriptive."],
  },
  {
    kind: "paper", id: "paper-hlx02-bc01-follow-up-2025", asOf,
    name: "Longer follow-up of HLX02 and reference trastuzumab with docetaxel for metastatic HER2-positive breast cancer",
    authors: "Xu B, Zhang Q, Sun T, et al.", journal: "The Breast", year: 2025, pmid: "39954568", doi: "10.1016/j.breast.2025.104413",
    trials: ["hlx02-bc01"], paperType: "rct", studyRole: "updated-analysis", participants: 649,
    analysisTiming: { dataCutoff: "2021-09-28", medianFollowUpMonths: 35 },
    cancers: breast, drugs: ["trastuzumab", "docetaxel"], links: [hlxPaper, hlx],
    registrations: [
      { registry: "ClinicalTrials.gov", id: "NCT03084237", statedIn: "trial-registration" },
      { registry: "Chinadrugtrials.org", id: "CTR20160526", statedIn: "trial-registration" },
      { registry: "EudraCT", id: "2016-000206-10", statedIn: "trial-registration" },
    ],
    tldr: "With longer follow-up, researchers found no clear difference in survival between people who received two versions of trastuzumab with docetaxel for breast cancer that had spread.",
    summary: "The original comparison tested whether tumour response rates were equivalent. This update reported secondary outcomes after a median of 35 months, including survival, time without progression and side effects.\n\nThe authors monitored adverse events from the first dose until about a month after the last dose. They recorded cardiac events for up to a year from randomisation.",
    findings: [
      "By week 24, 231 of 324 people on HLX02 and 232 of 325 on reference trastuzumab had a complete or partial response.",
      "At three years, estimated survival was 57.5% with HLX02 and 54.0% with reference trastuzumab. The hazard ratio for death was 0.86 (95% confidence interval 0.68 to 1.10).",
      "Grade 3 or higher adverse events occurred in 85.8% and 86.4% respectively. Adverse events led to drug withdrawal in 10 and 11 people.",
    ],
    whatItMeans: "Both groups received docetaxel. The trial supports similar tumour response rates with either version of trastuzumab in this setting.",
    caveats: ["The survival analysis and abstract count 270 deaths. The participant disposition section lists 285 deaths as reasons for leaving the study. The report does not reconcile those counts.", "The update does not specify the starting points for the survival and response duration estimates. The equivalence margin tested tumour response only."],
  },
];
