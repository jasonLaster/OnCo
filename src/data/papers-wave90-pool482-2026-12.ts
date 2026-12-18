import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registry = (nct: string) => ({ label: "ClinicalTrials.gov", url: `https://clinicaltrials.gov/study/${nct}` });
const fullText = (pmcid: string) => ({ label: "Full text", url: `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/` });
function report(pmid: string, pmcid: string, doi: string, trial: string, nct: string, parent = false) {
  return {
    kind: "paper", paperType: "rct", year: 2026, asOf, pmid, doi, trials: [trial],
    registrations: [{ registry: "ClinicalTrials.gov", id: nct, url: registry(nct).url, relation: parent ? "parent-trial" : "primary-study" }],
    reading: { version: "published", source: "PubMed Central", pmcid, accessed: asOf, url: fullText(pmcid).url },
    links: [fullText(pmcid), registry(nct)],
  } satisfies Partial<PaperInput>;
}

export const papersWave90Pool482: PaperInput[] = [
  {
    ...report("41450200", "PMC12741647", "10.1002/cam4.71343", "aramis", "NCT02200614", true),
    id: "paper-aramis-prior-local-therapy", name: "Prior prostate surgery or radiotherapy and outcomes with darolutamide in ARAMIS",
    journal: "Cancer Medicine", authors: "Saar M, Fizazi K, Shore ND, et al.", studyRole: "secondary-analysis",
    cancers: ["prostate-nmcrpc", "prostate"], drugs: ["darolutamide"],
    tldr: "Darolutamide delayed the spread of prostate cancer or death both for men who had already had surgery or radiotherapy and for men who had neither.",
    summary: "In ARAMIS, men whose prostate cancer was growing despite hormone treatment continued that treatment and received darolutamide or placebo. This later analysis grouped men by earlier surgery or radiotherapy. It used the primary analysis for spread or death and the final follow-up for other measures.",
    findings: [
      "For spread or death, the hazard ratio for darolutamide against placebo was 0.36 with prior local treatment and 0.46 without it.",
      "For death alone, the corresponding hazard ratios were 0.80 and 0.67. The test for a difference between subgroups was inconclusive.",
    ],
    whatItMeans: "The study found no clear evidence that earlier local treatment changed the effect of darolutamide.",
    caveats: [
      "The researchers chose these comparisons after the trial began. Earlier local treatment was not assigned at random.",
      "For men without earlier local therapy, the abstract puts the darolutamide survival estimate outside its own interval. The Results give a different interval.",
      "The quality of life measures also counted metastasis, death or stopping treatment. A longer time to one of these events cannot show how much symptoms alone changed.",
    ],
    sampleFlow: [{ stage: "Randomised", n: 1509 }, { stage: "Assigned darolutamide", n: 955 }, { stage: "Received darolutamide", n: 954 }],
  },
  {
    ...report("41490111", "PMC12771256", "10.1001/jamanetworkopen.2025.50307", "sichuan-escc", "NCT06775652"),
    id: "paper-sichuan-escc-survival", name: "Survival after chemoradiotherapy before surgery or planned treatment after surgery for oesophageal squamous cell cancer",
    journal: "JAMA Network Open", authors: "He W, Li Z, Xie Q, et al.", studyRole: "primary-report",
    cancers: ["esophageal"], drugs: ["carboplatin", "paclitaxel"],
    tldr: "At five years, about the same proportion of people were alive in each group. The trial was too small to rule out differences that could matter to patients.",
    summary: "At Sichuan Cancer Hospital, people with locally advanced squamous cell cancer of the oesophagus were assigned to chemoradiotherapy before surgery or surgery with planned treatment afterwards. The researchers measured overall survival from randomisation and disease-free survival from surgery with clear margins.",
    findings: [
      "Five-year overall survival was 59.2% with preoperative treatment and 59.6% with surgery first. The hazard ratio for death was 1.01 (95% confidence interval 0.67 to 1.51).",
      "After preoperative treatment, 34 of 118 people had no viable cancer in the surgical specimen or removed lymph nodes.",
    ],
    analysisTiming: { medianFollowUpMonths: 59.1, method: "survivors-only", spread: { type: "iqr", lower: 54.4, upper: 65.9 } },
    sampleFlow: [{ stage: "Assessed for eligibility", n: 254 }, { stage: "Randomised", n: 245 }, { stage: "Included after surgery", n: 230 }],
    whatItMeans: "A greater proportion of people with a complete response were alive at five years, but that response could only be identified after treatment and surgery.",
    caveats: [
      "The abstract describes 254 people as enrolled. The Results say 254 were screened and 245 randomised. Despite the stated intention to treat, the analysis excluded people after randomisation.",
      "Only 46 of 112 people in the surgery-first group finished the planned chemoradiotherapy. The safety table uses a smaller group who started adjuvant therapy.",
      "The protocol starts disease-free survival at randomisation. The published analysis starts at surgery and includes only people with clear margins.",
    ],
  },
  {
    ...report("41490515", "PMC13077477", "10.1182/blood.2025030722", "amlsg-21-13", "NCT02013648"),
    id: "paper-amlsg-dasatinib-cbf", name: "Adding dasatinib to intensive chemotherapy for core-binding factor acute myeloid leukaemia",
    journal: "Blood", authors: "Döhner H, Späth D, Saadati M, et al.", studyRole: "primary-report",
    cancers: ["aml"], drugs: ["dasatinib", "cytarabine", "daunorubicin"],
    tldr: "Adding dasatinib did not clearly extend the time people lived without a setback in their leukaemia treatment. More people had serious side effects with dasatinib.",
    summary: "Adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. The dasatinib group was also offered maintenance treatment. The main analysis counted failure to reach remission, relapse, persistent or returning molecular evidence of leukaemia, or death.",
    findings: [
      "There were 114 events in the main analysis. The hazard ratio was 0.92 (95% confidence interval 0.63 to 1.33). Excluding molecular events gave a hazard ratio of 1.06.",
      "Serious adverse events affected 64% with dasatinib and 36% with chemotherapy alone. Adverse events led 27 and 4 people respectively to leave the study.",
    ],
    sampleFlow: [{ stage: "Enrolled", n: 204 }, { stage: "Included in the intention-to-treat analysis", n: 202 }, { stage: "Reached remission after induction", n: 189 }],
    analysisTiming: { medianFollowUpMonths: 63.4, method: "reverse-kaplan-meier", spread: { type: "confidence-interval", lower: 56.8, upper: 68.1 } },
    whatItMeans: "The trial did not establish a survival benefit from adding dasatinib, including when the researchers looked separately at people with a KIT mutation.",
    caveats: [
      "The study was open label. The authors treated secondary outcomes as exploratory. Only people who reached remission contributed to relapse-free survival.",
      "The text and the supplementary plots disagree on some subgroup tests. The sex totals in the baseline table also differ from the sums of the arm counts.",
    ],
  },
  {
    ...report("41492073", "PMC12869000", "10.1002/ajh.70160", "daunodouble", "NCT02140242", true),
    id: "paper-daunodouble-cardiac-monitoring", name: "Early heart function and cardiac markers with two doses of daunorubicin in DaunoDouble",
    journal: "American Journal of Hematology", authors: "Dendorfer SM, Schmidt-Brücken K, Kramer M, et al.", studyRole: "secondary-analysis",
    cancers: ["aml"], drugs: ["daunorubicin", "cytarabine"],
    tldr: "During the first course of leukaemia treatment, a blood marker of heart muscle injury was higher after treatment in the higher-dose group. The study found no clear difference in how well the heart pumped between the two doses.",
    summary: "This final analysis of the initial DaunoDouble cohort compared heart tests before induction and on day 15. People with acute myeloid leukaemia received cytarabine with one of two randomly assigned doses of daunorubicin. The main heart measure was the fraction of blood pumped out of the left ventricle with each beat.",
    findings: [
      "On day 15, median ejection fraction was 63% at the lower dose and 60% at the higher dose. Only 128 of 317 people had a measurement after induction.",
      "Median high-sensitivity troponin T was 7 and 9.5 ng/L respectively among 140 people with measurements after induction.",
    ],
    analysisTiming: { medianFollowUpMonths: 23, population: "Initial randomised cohort, mortality follow-up" },
    sampleFlow: [{ stage: "Randomised between doses", n: 317 }, { stage: "Started induction", n: 309 }],
    whatItMeans: "The early blood test difference leaves open whether either dose changes the long-term risk of heart problems.",
    caveats: [
      "Many people lacked repeat tests. The numbers available differ across measures, and the authors give inconsistent totals for changes in ejection fraction.",
      "The troponin comparison has different P values in the abstract and Results. The dose groups in the subgroup table also add up to fewer people than the main comparison.",
    ],
  },
];

export const trialsWave90Pool482: TrialInput[] = [
  {
    id: "sichuan-escc", kind: "trial", name: "Sichuan trial of treatment before or after surgery for oesophageal squamous cell cancer",
    phase: "3", nct: "NCT06775652", status: "completed", asOf, enrolled: 254, sponsor: "Yongtao Han",
    setting: "Resectable locally advanced thoracic oesophageal squamous cell carcinoma",
    tldr: "This trial compared chemoradiotherapy before surgery with surgery first and treatment afterwards.",
    summary: "The trial measured overall survival at one hospital in China. The registry enrolment figure matches the number screened in the paper. The paper distinguishes those who entered randomisation from those who had surgery.",
    result: "The researchers found no clear difference in overall survival among people who underwent surgery.",
    drugs: ["paclitaxel", "carboplatin"], cancers: ["esophageal"], keyPapers: ["paper-sichuan-escc-survival"],
    links: [registry("NCT06775652"), fullText("PMC12771256")],
  },
  {
    id: "amlsg-21-13", kind: "trial", name: "AMLSG 21-13", nct: "NCT02013648", phase: "3", status: "completed", asOf,
    setting: "Newly diagnosed core-binding factor acute myeloid leukaemia", enrolled: 204, sponsor: "University of Ulm",
    tldr: "Researchers tested whether adding dasatinib to intensive chemotherapy could help keep leukaemia in remission.",
    summary: "Adults in Germany and Austria received induction and consolidation chemotherapy. The experimental group also received dasatinib during chemotherapy and as maintenance. The main outcome was event-free survival.",
    result: "The trial found no clear improvement in event-free survival and more serious adverse events with dasatinib.",
    cancers: ["aml"], drugs: ["daunorubicin", "cytarabine", "dasatinib"], keyPapers: ["paper-amlsg-dasatinib-cbf"],
    links: [registry("NCT02013648"), fullText("PMC13077477")],
  },
  {
    id: "daunodouble", kind: "trial", name: "DaunoDouble", nct: "NCT02140242", phase: "3", status: "completed", asOf,
    setting: "Induction therapy for adults with newly diagnosed acute myeloid leukaemia", enrolled: 721, sponsor: "Technische Universität Dresden",
    tldr: "The trial tested two doses of daunorubicin and whether people who responded well needed a second course of induction chemotherapy.",
    summary: "The trial measured early response and complete remission. The linked cardiac study covers only the initial group randomised between doses, when the protocol required repeat heart tests.",
    cancers: ["aml"], drugs: ["daunorubicin", "cytarabine"], keyPapers: ["paper-daunodouble-cardiac-monitoring"],
    links: [registry("NCT02140242"), fullText("PMC12869000")],
  },
];
