import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";

function sources(nct: string, pmcid: string) {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  const registry = `https://clinicaltrials.gov/study/${nct}`;
  return {
    links: [{ label: "Full text", url }, { label: "ClinicalTrials.gov", url: registry }],
    reading: { version: "published", source: "PubMed Central", pmcid, url, accessed: asOf },
    registrations: [{ id: nct, registry: "ClinicalTrials.gov", url: registry, relation: "primary-study", statedIn: "methods" }],
  } satisfies Pick<PaperInput, "reading" | "registrations" | "links">;
}

const triplete = sources("NCT03231722", "PMC12879191");
const neoCARHP = sources("NCT04858529", "PMC13258097");
const nallc = sources("NCT01441752", "PMC12847656");

export const trialsWave90Pool483: TrialInput[] = [
  {
    id: "triplete", kind: "trial", name: "TRIPLETE", phase: "3", asOf,
    nct: "NCT03231722", links: triplete.links, keyPapers: ["paper-triplete-final"],
    cancers: ["colorectal"], drugs: ["panitumumab", "folfox", "folfoxiri"],
    arms: [
      { name: "Modified FOLFOXIRI plus panitumumab", role: "experimental", n: 218, regimen: [{ agent: "Modified FOLFOXIRI", drugId: "folfoxiri" }, { agent: "Panitumumab", drugId: "panitumumab" }] },
      { name: "Modified FOLFOX plus panitumumab", role: "active-comparator", n: 217, regimen: [{ agent: "Modified FOLFOX", drugId: "folfox" }, { agent: "Panitumumab", drugId: "panitumumab" }] },
    ],
    setting: "First treatment for unresectable metastatic colorectal cancer with wild-type RAS and BRAF",
    tldr: "This trial asked whether adding irinotecan to the first course of chemotherapy and panitumumab helped more people see their tumours shrink.",
    summary: "The researchers randomly assigned 435 people to modified FOLFOX or modified FOLFOXIRI, both with panitumumab. The main measure was objective response. They also followed how long people lived.",
    result: "Response rates were similar. Overall survival favoured the irinotecan group, which also had more severe diarrhoea.",
  },
  {
    id: "neocarhp", kind: "trial", name: "neoCARHP", phase: "3", design: "non-inferiority", asOf,
    nct: "NCT04858529", links: neoCARHP.links, keyPapers: ["paper-neocarhp-primary"],
    cancers: ["breast-her2-positive"], drugs: ["trastuzumab", "pertuzumab", "carboplatin"],
    arms: [
      { name: "THP", role: "experimental", n: 387, regimen: [{ agent: "Investigator-selected taxane" }, { agent: "Trastuzumab", drugId: "trastuzumab" }, { agent: "Pertuzumab", drugId: "pertuzumab" }] },
      { name: "TCbHP", role: "active-comparator", n: 387, regimen: [{ agent: "Investigator-selected taxane" }, { agent: "Carboplatin", drugId: "carboplatin" }, { agent: "Trastuzumab", drugId: "trastuzumab" }, { agent: "Pertuzumab", drugId: "pertuzumab" }] },
    ],
    setting: "Before surgery for stage II or III HER2-positive breast cancer",
    tldr: "Researchers tested whether leaving out carboplatin before breast cancer surgery would keep the chance of clearing invasive cancer close to that with carboplatin.",
    summary: "Women received a taxane, trastuzumab and pertuzumab with or without carboplatin. The trial set a limit of 10 percentage points on how much lower the response rate could be without carboplatin.",
    result: "The response at surgery met the trial's non-inferiority criterion. Longer follow-up is needed to compare survival.",
  },
  {
    id: "nallc", kind: "trial", name: "NALLC", phase: "3", asOf,
    nct: "NCT01441752", links: nallc.links, keyPapers: ["paper-nallc-survival"],
    cancers: ["nsclc"], drugs: ["vinorelbine", "cisplatin", "carboplatin"], technologies: ["traditional-chinese-herbal-medicine"],
    arms: [
      { name: "Chemotherapy plus Chinese herbal granules", role: "experimental", n: 167, description: "Vinorelbine with cisplatin or carboplatin and syndrome-matched herbal granules." },
      { name: "Chemotherapy plus placebo", role: "placebo-comparator", n: 167, description: "Vinorelbine with cisplatin or carboplatin and matched placebo." },
    ],
    setting: "After complete removal of stage Ib to IIIa non-small cell lung cancer",
    tldr: "This trial compared Chinese herbal granules with a matching placebo during chemotherapy after lung cancer surgery.",
    summary: "Both groups received vinorelbine with cisplatin or carboplatin. The main question concerned quality of life after chemotherapy. Researchers also tracked cancer recurrence and survival.",
    result: "The follow-up report found no clear difference in disease-free or overall survival across the study population.",
  },
];

export const papersWave90Pool483: PaperInput[] = [
  {
    id: "paper-triplete-final", kind: "paper", asOf, ...triplete,
    name: "TRIPLETE final survival results with panitumumab and doublet or triplet chemotherapy",
    journal: "Journal of Clinical Oncology", year: 2026, authors: "Conca V, Rossini D, Antoniotti C, et al.",
    doi: "10.1200/JCO-25-01337", pmid: "41505697", paperType: "rct", studyRole: "updated-analysis",
    trials: ["triplete"], cancers: ["colorectal"], participants: 435,
    analysisTiming: { dataCutoff: "2024-12-20", medianFollowUpMonths: 60.2 },
    tldr: "Median survival was longer for people who received irinotecan as part of their first treatment for metastatic colorectal cancer. More of them had severe diarrhoea.",
    summary: "TRIPLETE compared modified FOLFOXIRI with modified FOLFOX, each with panitumumab, in people with wild-type RAS and BRAF. The final report included 292 deaths among 435 people.",
    findings: [
      "Tumours responded in 75% of the triplet group and 78% of the doublet group.",
      "Median overall survival was 41.1 months with the triplet and 33.3 months with the doublet. The hazard ratio was 0.79 (95% confidence interval 0.63 to 0.99).",
      "After surgery that left no detectable tumour, the hazard ratio for relapse or death was 0.82 (95% confidence interval 0.55 to 1.23). For death it was 0.64 (95% confidence interval 0.37 to 1.11).",
      "Among 365 people alive at first progression, median survival from progression was 24.6 months with the triplet and 17.7 months with the doublet. The hazard ratio was 0.79 (95% confidence interval 0.62 to 1.01).",
      "Grade 3 or 4 diarrhoea affected 25% with the triplet and 8% with the doublet.",
    ],
    whatItMeans: "The longer survival came with more side effects. The trial did not find a clear difference in time before the cancer grew or the person died.",
    caveats: [
      "Overall survival was a secondary outcome. The trial was designed around tumour response and lacked a blinded central review.",
      "The authors did not collect patient reports of quality of life. The survival analyses after progression or surgery were retrospective and involved selected groups.",
      "Individual survival estimates from the subgroup plot were unavailable in the article text.",
    ],
  },
  {
    id: "paper-neocarhp-primary", kind: "paper", asOf, ...neoCARHP,
    name: "neoCARHP breast cancer response at surgery with or without carboplatin",
    journal: "Journal of Clinical Oncology", year: 2026, authors: "Gao HF, Ye GL, Lin Y, et al.",
    doi: "10.1200/JCO-25-02176", pmid: "41576297", paperType: "rct", studyRole: "primary-report",
    trials: ["neocarhp"], cancers: ["breast-her2-positive"], participants: 774,
    sampleFlow: [{ stage: "Screened", n: 809 }, { stage: "Randomly assigned", n: 774 }, { stage: "Received at least one dose and entered the primary analysis", n: 766 }],
    tldr: "About two thirds of women in each group had no invasive cancer left in the breast or underarm lymph nodes at surgery. Fewer women had severe side effects without carboplatin.",
    summary: "The trial assigned 774 women with stage II or III HER2-positive breast cancer to a taxane, trastuzumab and pertuzumab with or without carboplatin before surgery. The primary analysis included the 766 women who started treatment.",
    findings: [
      "A complete pathological response occurred in 245 of 382 women without carboplatin and 253 of 384 with it.",
      "The difference was -1.8 percentage points (95% confidence interval -8.5 to 5.0). The lower limit stayed above the trial's -10 percentage point margin.",
      "The authors reported no deaths related to treatment.",
      "Grade 3 or higher side effects affected 79 of 382 women without carboplatin and 133 of 384 with it.",
    ],
    whatItMeans: "The response at surgery met the trial's criterion for leaving out carboplatin. This report cannot establish whether the two groups live equally long.",
    caveats: [
      "Doctors chose the taxane and the docetaxel dose differed between groups. Both factors may affect side effects.",
      "The abstract reports severe neutropenia in 6.8% without carboplatin. Table 2 prints 6.9% for 26 of 382 women. Some subgroup results appear only in a figure.",
    ],
  },
  {
    id: "paper-nallc-survival", kind: "paper", asOf, ...nallc,
    name: "NALLC survival after lung cancer surgery and chemotherapy with herbal granules or placebo",
    journal: "Integrative Cancer Therapies", year: 2026, authors: "Wang Y, Jiao L, Chen Z, et al.",
    doi: "10.1177/15347354251409081", pmid: "41589575", paperType: "rct", studyRole: "updated-analysis",
    trials: ["nallc"], cancers: ["nsclc"], participants: 334,
    analysisTiming: { dataCutoff: "2023-07-31", medianFollowUpMonths: 116.87 },
    sampleFlow: [
      { stage: "Initially enrolled", n: 349, excluded: [{ n: 15, reason: "Only baseline randomisation records, without treatment or survival follow-up information" }] },
      { stage: "Included in the survival update", n: 334 },
    ],
    tldr: "After lung cancer surgery, the study found no clear survival difference between people who took Chinese herbal granules during chemotherapy and those who took a placebo.",
    summary: "The authors followed 334 people with completely removed stage Ib to IIIa non-small cell lung cancer. Survival was a secondary outcome. The original trial focused on quality of life.",
    findings: [
      "Median disease-free survival was 71.83 months with herbal granules and 43.60 months with placebo. The hazard ratio was 0.86 (95% confidence interval 0.64 to 1.15).",
      "In the subgroup who developed central nervous system metastases, the hazard ratio for death was 0.47 (95% confidence interval 0.23 to 0.96). This group formed after randomisation.",
      "In a post hoc model, later herbal treatment use was associated with a hazard ratio for recurrence or death of 0.42 (95% confidence interval 0.28 to 0.62). This comparison was observational.",
      "The study recorded 127 deaths. The hazard ratio for death was 0.83 (95% confidence interval 0.58 to 1.17).",
    ],
    whatItMeans: "Both intervals include no effect. The results for stage Ib alone cannot establish that the treatment works differently by stage.",
    caveats: [
      "The abstract describes 334 people as randomised. The Results section reports 349 initially enrolled and excludes 15 with only baseline randomisation records.",
      "Fewer deaths had occurred than planned for the final analysis. Some subgroup estimates appear only in figures.",
      "People chose whether to take herbal treatment after the trial. Later use was unknown for 49 people in the granules arm and 51 in the placebo arm, and users differed from non-users in disease stage.",
      "The report counts 181 recurrences or metastases, but the recurrence site table covers 180 people.",
    ],
  },
];
