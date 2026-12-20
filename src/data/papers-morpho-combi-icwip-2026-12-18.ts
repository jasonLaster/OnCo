import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registry = (id: string) => ({ label: "ClinicalTrials.gov", url: `https://clinicaltrials.gov/study/${id}` });
const article = (pmcid: string) => ({ label: "Full article", url: `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/` });

function report(pmid: string, pmcid: string, doi: string, trial: string, nct: string, studyRole: PaperInput["studyRole"]) {
  return {
    kind: "paper" as const, paperType: "rct" as const, year: 2026, asOf, pmid, doi, studyRole,
    trials: [trial], registrations: [{ registry: "ClinicalTrials.gov", id: nct, relation: "primary-study" as const }],
    reading: { version: "published" as const, source: "PubMed Central", pmcid, url: article(pmcid).url, accessed: asOf },
    links: [article(pmcid), { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` }, registry(nct)],
  };
}

export const trialOutcomePapers = [
  {
    ...report("42532509", "PMC13657373", "10.1182/bloodadvances.2026020327", "morpho", "NCT02997202", "secondary-analysis"),
    id: "paper-morpho-regions", name: "MORPHO: treatment before transplant and regional differences in gilteritinib outcomes",
    authors: "Levis MJ, Hamadani M, Logan BR, et al.", journal: "Blood Advances",
    cancers: ["aml", "aml-flt3"], drugs: ["gilteritinib"], participants: 341,
    sampleFlow: [{ stage: "Enrolled", n: 356 }, { stage: "With a marrow test for residual disease around transplant", n: 341 }],
    tldr: "In this leukaemia trial, the results of taking gilteritinib after transplant differed across regions. Earlier treatment and the timing of transplant may help explain why.",
    summary: "MORPHO compared gilteritinib with placebo after a donor transplant for acute myeloid leukaemia with a FLT3 internal tandem duplication in first remission. The overall trial missed its primary goal. This later analysis examined how care before transplant varied across countries.",
    findings: [
      "In the United States and Germany, the hazard ratio for relapse or death with gilteritinib versus placebo was 0.397 (95% confidence interval 0.220 to 0.718). The authors saw no clear benefit in the remaining countries.",
      "The median time from diagnosis to transplant was 119 days in the United States and Germany and 152.5 days elsewhere.",
    ],
    whatItMeans: "Where a person received care may reflect differences in treatment before transplant. The study cannot show that waiting longer for transplant would help.",
    caveats: ["The investigators chose these comparisons after the trial. People who relapsed before transplant could not enter the study.", "The text gives no analysis count for the combined regional survival estimate. Some supplementary model intervals and P values disagree."],
  },
  {
    ...report("42585631", "PMC13557475", "10.1200/JCO-26-00528", "combi-i", "NCT02967692", "updated-analysis"),
    id: "paper-combi-i-os", name: "COMBI-I: long-term survival with spartalizumab, dabrafenib and trametinib",
    authors: "Ribas A, Robert C, Schadendorf D, et al.", journal: "Journal of Clinical Oncology",
    cancers: ["melanoma"], drugs: ["spartalizumab", "dabrafenib", "trametinib"], participants: 532,
    analysisTiming: { dataCutoff: "2024-08-21", medianFollowUpMonths: 76.9 },
    cohorts: [{ name: "Full analysis set", role: "study-cohort", n: 532 }, { name: "Safety analysis set", role: "study-cohort", n: 531 }],
    tldr: "Median survival was longer for people with advanced melanoma who received spartalizumab alongside two targeted drugs. The trial could not confirm a survival benefit.",
    summary: "In advanced melanoma with a BRAF V600 mutation, COMBI-I compared spartalizumab with placebo alongside dabrafenib and trametinib. The trial missed its primary goal of delaying progression or death. The final survival analysis was exploratory.",
    findings: ["Median survival was 61.5 months with spartalizumab and 41.6 months with placebo. The hazard ratio for death was 0.760 (95% confidence interval 0.598 to 0.966).", "Grade 3 or higher treatment-related side effects occurred in 153 of 267 and 97 of 264 people respectively."],
    whatItMeans: "The survival difference is uncertain. More people had severe side effects with the three drugs.",
    caveats: ["The trial ended while many people were still alive. Later immunotherapy use differed between groups.", "The main text counts 97 placebo recipients alive at study termination. Appendix Table A1 counts 92. Both give 114 censored overall."],
  },
  {
    ...report("42605077", "PMC13537816", "10.1093/oncolo/oyag329", "checkmate-9er", "NCT03141177", "secondary-analysis"),
    id: "paper-checkmate-9er-symptoms", name: "CheckMate 9ER: symptoms and quality of life during treatment for advanced kidney cancer",
    authors: "Bergerot C, Yu S, Yang M, et al.", journal: "The Oncologist",
    cancers: ["rcc"], drugs: ["nivolumab", "cabozantinib", "sunitinib"], participants: 651,
    analysisTiming: { dataCutoff: "2020-09-10", medianFollowUpMonths: 23.5 },
    cohorts: [{ name: "CheckMate 9ER questionnaire analysis", role: "reanalysis", n: 651, composition: "323 assigned nivolumab with cabozantinib and 328 assigned sunitinib" }],
    tldr: "People who took nivolumab with cabozantinib reported a greater improvement in general health than people who took sunitinib. Less fatigue helped explain the difference.",
    summary: "This later analysis of first treatment for advanced kidney cancer used questionnaires through week 49. The researchers estimated how much changes in symptoms and worry contributed to changes in general health and daily functioning.",
    findings: ["The estimated difference in improvement was 0.08 points for general health (95% confidence interval 0.05 to 0.12) and 0.22 points for functional well-being (95% confidence interval -0.19 to 0.63).", "Fatigue accounted for 24.0% and 21.1% of the total modelled contributions to these two changes."],
    whatItMeans: "The difference in daily functioning remained uncertain. The model links fatigue to quality of life but cannot establish cause.",
    caveats: ["Participants knew which treatment they received. The analysis used available responses and left missing answers blank. Fewer people on sunitinib were still reporting by week 49."],
  },
  {
    ...report("42660909", "PMC13522608", "10.1038/s41392-026-02994-w", "icwip", "NCT02125240", "primary-report"),
    id: "paper-icwip", name: "ICWIP: icotinib after surgery and chemotherapy for lung adenocarcinoma",
    authors: "Liu YT, Tang L, Han XH, et al.", journal: "Signal Transduction and Targeted Therapy",
    cancers: ["nsclc"], drugs: ["icotinib"], participants: 141,
    sampleFlow: [{ stage: "Screened", n: 157 }, { stage: "Randomised", n: 141 }, { stage: "Treated and analysed", n: 135, excluded: [{ reason: "Received no study treatment", n: 6 }] }],
    analysisTiming: { dataCutoff: "2024-10-31", population: "Disease-free survival in the full analysis set", arms: [{ name: "Icotinib", medianFollowUpMonths: 78.3 }, { name: "Placebo", medianFollowUpMonths: 69.9 }] },
    tldr: "After surgery and chemotherapy for lung cancer with an EGFR mutation, people taking icotinib lived longer without the cancer returning. Whether they lived longer overall remains uncertain.",
    summary: "ICWIP compared icotinib with placebo in China after complete removal of stage II to IIIA lung adenocarcinoma and chemotherapy. An independent committee assessed recurrence. Of 141 people randomly assigned, 135 started treatment and entered the analysis.",
    findings: ["Median time to recurrence or death was 48.2 months with icotinib and 20.0 months with placebo. The hazard ratio was 0.54 (95% confidence interval 0.34 to 0.87).", "Each group had 16 deaths. The hazard ratio for death was 0.84 (95% confidence interval 0.39 to 1.81)."],
    whatItMeans: "The trial gives evidence that icotinib delayed recurrence or death compared with placebo. It did not compare icotinib with another targeted drug.",
    caveats: ["The protocol extended planned treatment from two to three years during enrolment. Participants could switch from placebo to icotinib at recurrence.", "The article starts follow-up at randomisation. The registry describes a different start at first dose. Supplementary files were unavailable for verification."],
  },
] satisfies PaperInput[];

export const trialOutcomeStudies = [
  {
    id: "combi-i", kind: "trial", name: "COMBI-I", nct: "NCT02967692", phase: "3", sponsor: "Novartis Pharmaceuticals", asOf,
    cancers: ["melanoma"], drugs: ["spartalizumab", "dabrafenib", "trametinib"], keyPapers: ["paper-combi-i-os", "paper-combi-i-primary-jco-2022"],
    setting: "Unresectable or metastatic cutaneous melanoma with a BRAF V600 mutation",
    tldr: "Adding spartalizumab to dabrafenib and trametinib did not clearly delay worsening of advanced melanoma.",
    summary: "The randomised part of COMBI-I compared spartalizumab with placebo alongside dabrafenib and trametinib. The trial missed its primary goal for progression-free survival. The final analysis suggested a possible survival benefit, with more severe treatment-related side effects.",
    result: "Median progression-free survival was 16.2 months with spartalizumab and 12 months with placebo. The difference missed the trial threshold.",
    links: [registry("NCT02967692"), article("PMC13557475")],
  },
  {
    id: "icwip", kind: "trial", name: "ICWIP", nct: "NCT02125240", phase: "3", sponsor: "Betta Pharmaceuticals Co., Ltd.", asOf, yearReported: 2026,
    cancers: ["nsclc"], drugs: ["icotinib"], keyPapers: ["paper-icwip"],
    setting: "Completely resected stage II to IIIA lung adenocarcinoma with a sensitising EGFR mutation after platinum chemotherapy",
    tldr: "People who took icotinib after surgery and chemotherapy for lung cancer went longer without the cancer returning than people who took a placebo.",
    summary: "ICWIP randomly assigned 141 people in China to icotinib or placebo. The researchers analysed the 135 people who started the assigned treatment. The protocol allowed a switch to icotinib when the cancer came back.",
    result: "Icotinib improved disease-free survival. Overall survival remained uncertain.",
    links: [registry("NCT02125240"), article("PMC13522608")],
  },
] satisfies TrialInput[];
