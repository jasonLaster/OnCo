import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const yin = "paper-culmerciclib-fulvestrant-interim";
const ginzac = "paper-meqapag-melatonin-quality-of-life";
const breast = ["breast-cancer"];
const solid = ["breast-cancer", "lung-cancer", "prostate", "colorectal"];
const drugs = ["tqb3616", "fulvestrant"];
const yinUrl = "https://pmc.ncbi.nlm.nih.gov/articles/PMC12714862/";
const ginzacUrl = "https://pmc.ncbi.nlm.nih.gov/articles/PMC12836914/";
const registry = (id: string) => ({ registry: "ClinicalTrials.gov", id, url: "https://clinicaltrials.gov/study/" + id });
const yinLinks = [{ label: "Yin and colleagues, 2025", url: yinUrl }, { label: "ClinicalTrials.gov", url: registry("NCT05375461").url }];
const ginzacLinks = [{ label: "Ginzac and colleagues, 2025", url: ginzacUrl }, { label: "ClinicalTrials.gov", url: registry("NCT02454855").url }];
const fulvestrant = { agent: "Fulvestrant", drugId: "fulvestrant", dose: "500 mg", route: "intramuscular", schedule: "Days 1 and 15 of the first cycle, then day 1 of each cycle" };

export const trialsPool531: TrialInput[] = [
  {
    id: "tqb3616-iii-01", kind: "trial", name: "TQB3616-III-01", nct: "NCT05375461", phase: "3", status: "positive",
    asOf, yearReported: 2025, enrolled: 293, drugs, cancers: breast, keyPapers: [yin], links: yinLinks,
    setting: "Locally recurrent or metastatic hormone receptor-positive, HER2-negative breast cancer after endocrine therapy",
    tldr: "Adding culmerciclib to fulvestrant delayed breast cancer progression. It also raised the risk of severe side effects.",
    summary: "Women whose breast cancer had returned or grown despite hormone treatment took culmerciclib or a matching placebo alongside fulvestrant. The trial measured time from randomisation until cancer progression or death.",
    result: "At the planned interim analysis, median progression-free survival was 16.6 months with culmerciclib and 7.5 months with placebo. It was too early to tell whether women lived longer.",
    allocation: { method: "randomized", ratio: "2:1", masking: "double-blind", designType: "parallel", stratifiedBy: ["Visceral metastatic disease", "Menopausal status", "Sensitivity to previous endocrine therapy"] },
    arms: [
      { name: "Culmerciclib plus fulvestrant", role: "experimental", n: 194, regimen: [{ agent: "Culmerciclib", drugId: "tqb3616", dose: "180 mg", route: "oral", schedule: "Once daily in four-week cycles" }, fulvestrant] },
      { name: "Placebo plus fulvestrant", role: "placebo-comparator", n: 99, regimen: [{ agent: "Placebo" }, fulvestrant] },
    ],
    outcomes: [{ endpoint: "Investigator-assessed progression-free survival", primary: true, dataCutoff: "2024-01-16", medianFollowUpMonths: 13.8,
      unit: "months", arms: [{ name: "Culmerciclib plus fulvestrant", n: 194, value: 16.6 }, { name: "Placebo plus fulvestrant", n: 99, value: 7.5 }],
      hr: 0.36, ci: [0.26, 0.51], p: "<0.001", source: yinUrl }],
  },
  {
    id: "meqapag", kind: "trial", name: "MEQAPAG", nct: "NCT02454855", phase: "3", status: "negative",
    asOf, yearReported: 2025, enrolled: 123, cancers: solid, keyPapers: [ginzac], links: ginzacLinks,
    setting: "Adults aged 70 or older starting a new course of systemic therapy for advanced or metastatic solid tumours",
    tldr: "The trial found no clear improvement in quality of life with melatonin. Few participants completed both questionnaires.",
    summary: "Researchers compared daily melatonin with placebo alongside cancer treatment. They stopped the trial early because the planned review suggested little chance of detecting a meaningful difference.",
    result: "Of 123 people enrolled, 97 were randomised and 55 completed both questionnaires in the analysis of change over three months.",
    allocation: { method: "randomized", ratio: "1:1", masking: "double-blind", designType: "parallel", stratifiedBy: ["Performance status", "Cancer type", "Centre"] },
    arms: [
      { name: "Melatonin", role: "experimental", n: 51, regimen: [{ agent: "Sustained-release melatonin", dose: "2 mg", route: "oral", schedule: "Once daily before bedtime", duration: "90 days" }] },
      { name: "Placebo", role: "placebo-comparator", n: 46, regimen: [{ agent: "Placebo" }] },
    ],
  },
];

export const papersPool531: PaperInput[] = [
  {
    id: yin, kind: "paper", name: "Culmerciclib with fulvestrant after endocrine therapy for advanced breast cancer",
    authors: "Yin Y, Zhang Q, Sun T, et al.", journal: "Signal Transduction and Targeted Therapy", year: 2025,
    doi: "10.1038/s41392-025-02475-6", pmid: "41413016", paperType: "rct", studyRole: "primary-report", participants: 293,
    asOf, drugs, cancers: breast, trials: ["tqb3616-iii-01"], registrations: [registry("NCT05375461")], links: yinLinks,
    reading: { version: "published", source: "PubMed Central", pmcid: "PMC12714862", url: yinUrl, accessed: asOf },
    analysisTiming: { dataCutoff: "2024-01-16", medianFollowUpMonths: 13.8 },
    tldr: "Women taking culmerciclib with fulvestrant went longer before their cancer grew or they died. More women had severe side effects.",
    summary: "This planned interim report covers women with hormone receptor-positive, HER2-negative breast cancer that had returned locally or spread after hormone treatment. Both groups took fulvestrant. Investigators compared culmerciclib with placebo.",
    findings: [
      "Median time to progression or death was 16.6 months with culmerciclib and 7.5 months with placebo.",
      "Grade 3 or worse adverse events occurred in 119 of 194 women taking culmerciclib and 20 of 99 taking placebo.",
    ],
    whatItMeans: "The combination delayed progression. Longer follow-up is needed to assess overall survival.",
    caveats: [
      "The trial excluded women who had already received CDK4/6 inhibitors. The primary analysis was interim. The subgroup estimates overlap and cannot establish who benefits most. Some appear only in a figure.",
      "The text gives 258 people with measurable disease. The response analysis and baseline table give 168 and 85 by arm.",
    ],
  },
  {
    id: ginzac, kind: "paper", name: "Melatonin and quality of life in older adults with advanced cancer in MEQAPAG",
    authors: "Ginzac A, Bourbouloux E, Rivoirard R, et al.", journal: "BMC Geriatrics", year: 2025,
    doi: "10.1186/s12877-025-06899-1", pmid: "41421991", paperType: "rct", studyRole: "primary-report", participants: 123,
    asOf, cancers: solid, trials: ["meqapag"], registrations: [registry("NCT02454855")], links: ginzacLinks,
    reading: { version: "published", source: "PubMed Central", pmcid: "PMC12836914", url: ginzacUrl, accessed: asOf },
    sampleFlow: [{ stage: "Enrolled", n: 123 }, { stage: "Randomised and included in safety analyses", n: 97 }, { stage: "Took at least two months of supplementation", n: 59 }, { stage: "Completed both quality-of-life questionnaires", n: 55 }],
    tldr: "Older adults taking melatonin during cancer treatment reported a similar change in quality of life to those taking placebo.",
    summary: "MEQAPAG compared three months of melatonin with placebo as people aged 70 or older began a new treatment for advanced solid tumours. The main analysis compared changes in overall quality of life among participants who took at least two months of tablets.",
    findings: ["Of 97 people randomised, 59 met the adherence rule and 55 completed both questionnaires. The study found no clear difference in change in global quality of life."],
    whatItMeans: "The trial leaves uncertainty about whether melatonin helps people starting treatment for advanced cancer.",
    caveats: [
      "The trial stopped early for futility. Restricting the analysis to people who kept taking tablets can undermine the original randomisation.",
      "The interim description refers to a hundred treated patients, while the paper reports 97 randomised. The survival analysis included only 59 people.",
    ],
  },
];
