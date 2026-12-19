import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registry = (id: string) => ({ label: "ClinicalTrials.gov " + id, url: "https://clinicaltrials.gov/study/" + id });
const article = (pmcid: string) => ({ label: "Full text at PubMed Central", url: "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/" });

export const trialsPool526: TrialInput[] = [{
  id: "cinclare", kind: "trial", name: "CinClare", nct: "NCT02605265", phase: "3", status: "completed",
  asOf, sponsor: "Fudan University", enrolled: 356, cancers: ["rectal-cancer"],
  drugs: ["capecitabine", "irinotecan", "oxaliplatin"], keyPapers: ["paper-cinclare-five-year"],
  setting: "Preoperative chemoradiotherapy for locally advanced rectal adenocarcinoma",
  tldr: "More patients had no cancer left in the tissue removed at surgery with the irinotecan regimen. Severe side effects were more common.",
  summary: "This open-label trial compared two regimens before surgery. Both used pelvic radiotherapy with capecitabine. One added irinotecan at a dose based on UGT1A1 genotype and continued with irinotecan and capecitabine. The other continued with oxaliplatin and capecitabine. The five-year report describes 360 patients enrolled in its abstract and 356 in its modified intention-to-treat analysis. The registry lists 356.",
  result: "The five-year report restates the primary finding of pathological complete response in 53 of 178 versus 27 of 178 patients. The overall survival comparison remained uncertain.",
  links: [registry("NCT02605265"), article("PMC12629858")],
}];

function report(pmid: string, pmcid: string, doi: string, trial: string, nct: string) {
  return {
    kind: "paper", year: 2025, asOf, pmid, doi, trials: [trial],
    reading: { version: "published", source: "PubMed Central", pmcid, url: article(pmcid).url, accessed: asOf },
    registrations: [{ id: nct, registry: "ClinicalTrials.gov", url: registry(nct).url }],
    links: [article(pmcid), { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/" }, registry(nct)],
  } satisfies Partial<PaperInput>;
}

export const papersPool526: PaperInput[] = [
  {
    ...report("40891895", "PMC12475964", "10.1093/oncolo/oyaf269", "imbrave150", "NCT03434379"),
    id: "paper-imbrave150-temporary-interruptions", name: "Temporary treatment interruptions and survival in IMbrave150",
    authors: "Xu XQ, Li WM, et al.", journal: "The Oncologist", paperType: "observational", studyRole: "secondary-analysis",
    cancers: ["hcc"], drugs: ["atezolizumab", "bevacizumab"], participants: 251,
    tldr: "People who paused either drug for liver cancer went longer before the cancer grew or they died. The study cannot tell whether taking a break helped.",
    summary: "This post hoc analysis included 251 people with unresectable liver cancer who received atezolizumab and bevacizumab. A person had to survive long enough to miss a dose. To reduce this source of bias, the researchers tracked interruptions as they happened and adjusted for treatment duration and permanent discontinuation. Neither drug's interruptions showed a clear association with overall survival.",
    findings: [
      "Atezolizumab was interrupted in 79 of 251 patients and bevacizumab in 86 of 251.",
      "The adjusted hazard ratios for progression or death with versus without interruption were 0.56 for atezolizumab and 0.61 for bevacizumab. For death they were 1.57 and 0.50 respectively.",
    ],
    whatItMeans: "Patients who could resume treatment may have differed from those who could not. The analysis cannot establish the safety of a planned break.",
    caveats: ["Interruptions were not randomised. The data lacked reasons for interruptions and excluded patients with fatal adverse events. The authors report treatment duration without a median follow-up for this analysis.", "The subgroup tests had no correction for multiple comparisons."],
  },
  {
    ...report("40899645", "PMC12629858", "10.1002/cac2.70058", "cinclare", "NCT02605265"),
    id: "paper-cinclare-five-year", name: "CinClare five-year outcomes with genotype-guided irinotecan before rectal cancer surgery",
    authors: "Zhang Z, Sun X, et al.", journal: "Cancer Communications", paperType: "rct", studyRole: "updated-analysis",
    cancers: ["rectal-cancer"], drugs: ["capecitabine", "irinotecan", "oxaliplatin"], participants: 356,
    analysisTiming: { medianFollowUpMonths: 60, dataCutoff: "2023-06" },
    tldr: "Five years after treatment for rectal cancer, more people were alive in the irinotecan group. The study leaves uncertainty about how much difference the treatment made.",
    summary: "The abstract reports 360 patients enrolled. The five-year update analysed 356 patients with locally advanced rectal cancer. It compared capecitabine and radiation with or without genotype-guided irinotecan. The chemotherapy given after radiation also differed. The primary outcome was the previously reported pathological complete response.",
    findings: [
      "Five-year disease-free survival was 77.7% with the irinotecan regimen and 70.6% with the control regimen. The log-rank test gave P = 0.099 and the restricted mean survival time test gave P = 0.021.",
      "Five-year overall survival was 82.9% versus 76.1%. The hazard ratio was 0.726 (95% confidence interval 0.460 to 1.146).",
      "Grade 3 or 4 adverse events were more frequent with irinotecan in both genotype groups.",
    ],
    whatItMeans: "The two statistical tests ask different questions. One compares survival curves and the other compares average time without disease over five years.",
    caveats: ["The trial was open label. Genotype comparisons were exploratory and distant metastasis-free survival was added after the trial was designed.", "The text defines local control by pelvic failure after surgery without specifying the start of the time scale."],
  },
  {
    ...report("40902136", "PMC12509437", "10.1200/JCO-25-00272", "trilynx", "NCT04459715"),
    id: "paper-trilynx-xevinapant", name: "Xevinapant with chemoradiotherapy for unresected head and neck cancer in TrilynX",
    authors: "Bourhis J, Licitra LF, et al.", journal: "Journal of Clinical Oncology", paperType: "rct", studyRole: "primary-report",
    cancers: ["head-and-neck"], drugs: ["xevinapant", "cisplatin"], participants: 730,
    analysisTiming: { dataCutoff: "2024-04-08", medianFollowUpMonths: 18 },
    tldr: "Adding xevinapant to chemotherapy and radiation shortened the time before treatment failed, cancer progressed or another event occurred. Serious side effects were more common.",
    summary: "TrilynX compared xevinapant and placebo alongside cisplatin and radiation in locally advanced squamous cell cancer of the head and neck. At the planned interim analysis the trial crossed its stopping boundary for futility. The independent reviewers counted progression, treatment failure, relapse, qualifying second cancers and death.",
    findings: [
      "Median event-free survival was 19.4 months with xevinapant and 33.1 months with placebo. The hazard ratio was 1.33 (95% confidence interval 1.05 to 1.67).",
      "Grade 3 or worse adverse events occurred in 320 of 364 and 286 of 356 treated patients respectively. Two patients assigned placebo received xevinapant and counted in that safety group.",
    ],
    whatItMeans: "Adding xevinapant failed to improve the main outcome. The trial also found more events that led patients to stop part of their treatment.",
    caveats: ["The testing plan required a positive primary result before a formal overall survival test. The survival analysis lists 81 placebo deaths and the disposition paragraph lists 80.", "The online data supplement was unavailable for verification. The main text gives the clock for event-free survival and refers readers to the supplement for other endpoint definitions."],
  },
  {
    ...report("40921169", "PMC12479390", "10.1016/S1470-2045(25)00379-1", "portec-3", "NCT00411138"),
    id: "paper-portec-3-ten-year", name: "Ten-year survival and molecular subgroups after adjuvant treatment in PORTEC-3",
    authors: "Post CCB, de Boer SM, et al.", journal: "The Lancet Oncology", paperType: "rct", studyRole: "updated-analysis",
    cancers: ["endometrial"], drugs: ["cisplatin", "carboplatin", "paclitaxel"], participants: 660,
    analysisTiming: { dataCutoff: "2024-12-16", additionalFollowUp: [{
      statistic: "median", value: 10.1, unit: "years", method: "reverse-kaplan-meier", population: "Eligible and evaluable women",
      source: { location: "Results", text: "Median follow-up was 10·1 years (IQR 9·8–11·0)." },
    }] },
    tldr: "More women with high-risk endometrial cancer were alive after ten years when chemotherapy was added to pelvic radiation after surgery.",
    summary: "The planned long-term analysis included 660 eligible women after 26 of 686 randomised women were excluded. Median follow-up was 10.1 years. The investigators counted relapse or death from endometrial cancer for recurrence-free survival. They also looked back at outcomes by molecular class in 411 women.",
    findings: [
      "Ten-year overall survival was 74.4% with chemoradiotherapy and 67.3% with radiation alone. The adjusted hazard ratio for death was 0.73 (95% confidence interval 0.54 to 0.97).",
      "Ten-year recurrence-free survival was 72.8% versus 67.4%. In the subgroup with abnormal p53, overall survival at ten years was 52.7% versus 36.6%.",
    ],
    whatItMeans: "The trial supports a long-term survival benefit in the overall high-risk group. The smaller molecular groups cannot establish who benefits most.",
    caveats: ["The molecular analysis was post hoc and too small for a test of whether treatment effects differed by class. The authors censored events beyond eleven years.", "The text reports 199 recurrences but gives arm counts of 91 and 107. The printed interval for recurrence-free survival with radiation in oestrogen receptor-positive tumours without a specific molecular profile has reversed bounds.", "The appendix repeats earlier five-year safety data. Some subgroup estimates appear only in figures."],
  },
];
