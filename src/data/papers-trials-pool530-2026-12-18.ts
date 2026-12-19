import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const respect = {
  asOf, cancers: ["breast-her2-positive"], drugs: ["trastuzumab"],
  links: [
    { label: "Nozawa et al., Trans-RESPECT", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12586486/" },
    { label: "RESPECT on ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT01104935" },
  ],
};
const prevention = {
  asOf, cancers: ["non-hodgkin-lymphoma"], drugs: ["tenofovir", "rituximab"],
  links: [
    { label: "Tabataba Vakili et al., hepatitis B prevention trial", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12674154/" },
    { label: "Trial registration", url: "https://clinicaltrials.gov/study/NCT02186574" },
  ],
};
const rectal = {
  asOf, cancers: ["rectal-cancer"], drugs: ["folfiri", "folfox", "fluorouracil", "leucovorin"],
  links: [
    { label: "Kam et al., final E3201 analysis", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12795601/" },
    { label: "E3201 on ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT00068692" },
  ],
};

export const trialsPool530: TrialInput[] = [
  {
    ...respect, kind: "trial", id: "respect-trastuzumab", name: "RESPECT breast cancer trial (trastuzumab with or without chemotherapy)", nct: "NCT01104935",
    phase: "3", design: "non-inferiority", setting: "Adjuvant treatment of HER2-positive early breast cancer in women aged 70 to 80",
    tldr: "After surgery for breast cancer, researchers asked whether older women could leave out chemotherapy and take trastuzumab alone.",
    summary: "RESPECT randomly assigned women with stage I to IIIA HER2-positive breast cancer to trastuzumab alone or with chemotherapy. The trial did not establish non-inferiority of trastuzumab alone. Trans-RESPECT studied tumour samples from a subset of the trial.",
    keyPapers: ["paper-nozawa-trans-respect-2025"],
  },
  {
    ...prevention, kind: "trial", id: "taf-hbv", name: "Tenofovir to prevent hepatitis B reactivation during lymphoma treatment", nct: "NCT02186574",
    phase: "3", setting: "Hepatitis B prevention during anti-CD20 treatment for non-Hodgkin lymphoma",
    tldr: "Researchers tested whether taking an antiviral could keep hepatitis B from becoming active again during lymphoma treatment.",
    summary: "Adults who tested negative for hepatitis B surface antigen and positive for core antibody received tenofovir alafenamide or placebo. The trial stopped early because recruitment was slow.",
    keyPapers: ["paper-vakili-taf-hbv-2025"],
  },
  {
    ...rectal, kind: "trial", id: "e3201", name: "E3201 (adjuvant chemotherapy for rectal cancer)", nct: "NCT00068692",
    phase: "3", setting: "Stage II or III rectal cancer with preoperative or postoperative chemoradiotherapy",
    tldr: "Researchers compared three chemotherapy regimens after surgery for rectal cancer. The trial closed too early to give a clear answer about survival.",
    summary: "E3201 tested adding irinotecan or oxaliplatin to fluorouracil and leucovorin. Overall survival was the primary endpoint. Of 225 people registered, 179 entered the randomised comparison.",
    keyPapers: ["paper-kam-e3201-2025"],
  },
];

export const papersPool530: PaperInput[] = [
  {
    ...respect, kind: "paper", id: "paper-nozawa-trans-respect-2025", name: "Trans-RESPECT (HER2DX and survival in older women with early breast cancer)",
    authors: "Nozawa K, Sawaki M, et al.", journal: "Nature Communications", year: 2025,
    doi: "10.1038/s41467-025-65599-x", pmid: "41188218", trials: ["respect-trastuzumab"], participants: 154,
    registrations: [{ id: "NCT01104935", relation: "parent-trial", statedIn: "multiple" }],
    paperType: "translational", studyRole: "biomarker-substudy",
    tldr: "Among older women, the share alive at ten years was higher in the low HER2DX risk group than in the high-risk group. The study leaves open whether the test can identify who benefits from chemotherapy.",
    summary: "Trans-RESPECT was a prespecified study of tumour samples from women who received trastuzumab with or without chemotherapy after surgery. Researchers compared survival by HER2DX risk and explored whether a separate score for the likelihood of a complete response predicted benefit from chemotherapy.",
    findings: [
      "Researchers obtained scores for 154 of 266 eligible women. During a median follow-up of 9.3 years, 30 women had a relapse-free survival event and 22 died.",
      "At 10 years, the authors reported overall survival of 85.9% in the low-risk group and 69.7% in the high-risk group. The hazard ratio was 0.34 (95% CI 0.15 to 0.80).",
      "The test for a difference in chemotherapy effect by complete response score gave P = 0.200 for relapse-free survival and P = 0.045 for overall survival.",
    ],
    whatItMeans: "A score can help estimate the chance of recurrence without telling an individual woman whether adding chemotherapy will help her.",
    caveats: [
      "Only a subset had usable tissue. Risk groups differed in tumour size and lymph node involvement. The exploratory treatment comparisons involved few deaths and multiple tests.",
      "The study design calls overall survival secondary, while the endpoint definitions call it co-primary. The sensitivity tables censor follow-up at specific years and give different estimates from the main text.",
      "In the high complete response score group the log-rank test gave P = 0.04, but the hazard ratio interval included no effect.",
      "In Table 2, the five-year and six-year survival intervals for the node-negative high-risk group sit unusually high around their estimates. The table may contain a misprint.",
    ],
  },
  {
    ...prevention, kind: "paper", id: "paper-vakili-taf-hbv-2025", name: "Tenofovir alafenamide and hepatitis B reactivation during lymphoma chemotherapy",
    authors: "Tabataba Vakili S, Hirode G, et al.", journal: "Hepatology Communications", year: 2025,
    doi: "10.1097/HC9.0000000000000859", pmid: "41335575", trials: ["taf-hbv"], participants: 42,
    registrations: [{ id: "NCT02186574", relation: "primary-study", statedIn: "multiple" }],
    paperType: "rct", studyRole: "primary-report",
    tldr: "In a small trial during lymphoma treatment, hepatitis B surface antigen reappeared in two people assigned to tenofovir and none assigned to placebo. Too few people joined to establish how well the antiviral worked.",
    summary: "The double-blind trial tested tenofovir alafenamide against placebo in people with previous hepatitis B infection receiving anti-CD20 chemotherapy. The primary outcome was a return of detectable hepatitis B surface antigen. Researchers tested stored samples for viral DNA after the trial.",
    findings: [
      "Surface antigen reappeared in 2 of 20 people assigned tenofovir and 0 of 22 assigned placebo. One episode occurred after tenofovir ended.",
      "Neither group had documented hepatitis or liver failure linked to hepatitis B. Median follow-up was 69.4 weeks.",
    ],
    whatItMeans: "The return of a blood marker and liver illness are different outcomes. The small number of events leaves substantial uncertainty about prevention.",
    caveats: ["The trial stopped early. It planned for 59 people per arm.", "The abstract and Results give different percentages for baseline surface antibody positivity. The main text reports 29 of 42."],
  },
  {
    ...rectal, kind: "paper", id: "paper-kam-e3201-2025", name: "E3201 (final survival and toxicity results after surgery for rectal cancer)",
    authors: "Kam AE, Zhao F, et al.", journal: "The Oncologist", year: 2025,
    doi: "10.1093/oncolo/oyaf416", pmid: "41397917", trials: ["e3201"], participants: 179,
    registrations: [{ id: "NCT00068692", relation: "primary-study", statedIn: "abstract" }],
    paperType: "rct", studyRole: "primary-report",
    tldr: "A trial comparing three chemotherapy regimens after rectal cancer surgery closed early. It could not establish whether adding irinotecan or oxaliplatin helped people live longer.",
    summary: "This first and final analysis compared FOLFIRI and FOLFOX separately with fluorouracil and leucovorin after surgery for stage II or III rectal cancer. Participants received chemoradiotherapy before or after surgery. Median follow-up was 9.7 years.",
    findings: [
      "Of 225 people registered, 179 entered the randomised comparison. The overall survival hazard ratios versus fluorouracil and leucovorin were 0.84 (95% CI 0.34 to 2.08) for FOLFIRI and 1.24 (95% CI 0.54 to 2.83) for FOLFOX.",
      "Among 173 people with toxicity data, 102 had a treatment-related adverse event of grade 3 or higher. Of 177 who started treatment, 132 completed it.",
    ],
    whatItMeans: "The wide intervals leave room for both longer and shorter survival with either combination.",
    caveats: ["The paper reports that 44 of 58 people completed FOLFIRI and prints 75.8%. The fraction rounds to 75.9%.", "The trial closed far short of its planned size. The researchers could not estimate treatment effects in the small group of participants recorded as non-White.", "Few people answered the later questionnaires. The quality of life table gives conflicting instructions for interpreting the sign of a change."],
  },
];
