import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-20";
const registry = (nct: string) => ({ label: "ClinicalTrials.gov " + nct, url: "https://clinicaltrials.gov/study/" + nct });
const isrctn = (id: string) => ({ label: "ISRCTN " + id, url: "https://www.isrctn.com/" + id });
const article = (pmcid: string) => ({ label: "PubMed Central", url: "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/" });

function report(id: string, pmid: string, pmcid: string, doi: string, trials: string[], ncts: string[], year: number) {
  return {
    kind: "paper", id, pmid, doi, asOf, year, trials,
    reading: { version: "published", source: "PubMed Central", pmcid, url: article(pmcid).url, accessed: asOf },
    links: [article(pmcid), ...ncts.map(registry), { label: "Journal article", url: "https://doi.org/" + doi }],
    registrations: ncts.map(nct => ({ registry: "ClinicalTrials.gov", id: nct, url: registry(nct).url, statedIn: "multiple" })),
  } satisfies Partial<PaperInput>;
}

export const papersPool633: PaperInput[] = [
  {
    ...report("paper-checkmate-274-hrqol-2022", "35288066", "PMC10062393", "10.1016/j.euo.2022.02.003", ["checkmate-274"], ["NCT02632409"], 2022),
    name: "CheckMate 274 health-related quality of life with adjuvant nivolumab after radical resection for high-risk muscle-invasive urothelial carcinoma",
    journal: "European Urology Oncology",
    authors: "Witjes JA, Galsky MD, Gschwend JE, et al.",
    paperType: "rct",
    studyRole: "secondary-analysis",
    participants: 645,
    cancers: ["muscle-invasive-bladder-cancer", "urothelial"],
    drugs: ["nivolumab"],
    tldr: "In the CheckMate 274 phase 3 trial of adjuvant nivolumab versus placebo after radical resection for high-risk muscle-invasive urothelial carcinoma, nivolumab was noninferior to placebo for overall change from baseline across all five prespecified health-related quality-of-life outcomes in 645 evaluable patients.",
    summary: "This secondary patient-reported outcome analysis of the double-blind, placebo-controlled phase 3 CheckMate 274 trial (NCT02632409) evaluated EORTC QLQ-C30 (n = 645: 324 nivolumab, 321 placebo; 251 with PD-L1 expression >= 1%) and EQ-5D-3L visual analog scale (n = 648) outcomes using linear mixed-effect models for repeated measures and Cox models for time to confirmed deterioration (data cutoff August 27, 2020).",
    findings: [
      "Across all five prespecified main outcomes in the overall evaluable population, adjuvant nivolumab met noninferiority to placebo on least-squares mean change from baseline: EORTC QLQ-C30 global health status/QoL difference 0.10 (95% CI -2.00 to 2.20; margin -4), physical functioning 0.58 (95% CI -1.11 to 2.26; margin -5), role functioning 0.87 (95% CI -1.64 to 3.37; margin -6), fatigue 0.22 (95% CI -2.02 to 2.46; margin +5), and EQ-5D-3L VAS 2.15 (95% CI -0.23 to 4.54; margin -7).",
      "Median time to confirmed deterioration was not reached in either arm for global health status/QoL, physical functioning, or role functioning. For fatigue, median time to confirmed deterioration was 41.0 weeks with nivolumab versus 44.3 weeks with placebo (HR 1.11, 95% CI 0.89 to 1.39); for EQ-5D-3L VAS, median was not reached with nivolumab versus 57.6 weeks with placebo (HR 0.78, 95% CI 0.61 to 1.00; PD-L1 >= 1% subgroup HR 0.63, 95% CI 0.42 to 0.93).",
      "In time-dependent Cox models, disease recurrence was associated with higher risk of confirmed HRQoL deterioration versus no recurrence across all main outcomes, especially distant recurrence (global health status/QoL adjusted HR 3.8, 95% CI 2.3 to 6.3; physical functioning HR 5.8, 95% CI 3.7 to 9.1).",
    ],
    whatItMeans: "Adjuvant nivolumab preserved health-related quality of life relative to placebo after radical surgery for high-risk muscle-invasive urothelial carcinoma, while distant recurrence was strongly associated with deterioration in functioning and quality of life.",
    caveats: [
      "HRQoL outcomes were exploratory endpoints in CheckMate 274 with no adjustment for multiple comparisons, and available data rates declined from 95.5% to 38.5% (nivolumab) and 93.8% to 36.2% (placebo) by week 49.",
      "In the PD-L1 >= 1% subgroup, noninferiority of nivolumab to placebo was not demonstrated for EORTC QLQ-C30 emotional functioning (95% CI lower bound -3.43 exceeded the prespecified margin of -3).",
      "Only two post-treatment follow-up HRQoL assessments were planned after recurrence, with high missingness, limiting capture of confirmed post-recurrence deterioration.",
    ],
  },
  {
    kind: "paper",
    id: "paper-trisst-seminoma-surveillance-2022",
    pmid: "35298280",
    doi: "10.1200/JCO.21.01199",
    asOf,
    year: 2022,
    trials: ["trisst"],
    reading: { version: "published", source: "PubMed Central", pmcid: "PMC7614664", url: article("PMC7614664").url, accessed: asOf },
    links: [article("PMC7614664"), isrctn("ISRCTN65987321"), { label: "Journal article", url: "https://doi.org/10.1200/JCO.21.01199" }],
    registrations: [{ registry: "ISRCTN", id: "ISRCTN65987321", url: isrctn("ISRCTN65987321").url, statedIn: "multiple" }],
    name: "TRISST: MRI versus CT and three versus seven scans in surveillance of stage I testicular seminoma",
    journal: "Journal of Clinical Oncology",
    authors: "Joffe JK, Cafferty FH, Murphy L, et al.",
    paperType: "rct",
    studyRole: "primary-report",
    participants: 669,
    cancers: ["seminoma", "testicular"],
    analysisTiming: { medianFollowUpMonths: 72, population: "TRISST intention-to-treat cohort (n = 669)" },
    tldr: "In the TRISST phase 3 factorial noninferiority trial of 669 men with stage I testicular seminoma on active surveillance (median follow-up 72 months), both MRI (versus CT) and three scans (versus seven scans) met prespecified noninferiority for 6-year stage >= IIC relapse, with zero tumour-related deaths and 5-year overall survival >= 98% in all groups.",
    summary: "TRISST (ISRCTN65987321) was a UK multicentre open-label 2x2 factorial phase 3 noninferiority trial randomising 669 men after orchiectomy for stage I testicular seminoma to seven CTs, three CTs, seven MRIs, or three MRIs over 5 years. The primary outcome was 6-year incidence of Royal Marsden Hospital stage >= IIC relapse (> 5 cm), with a noninferiority margin of 5.7 percentage points (one-sided alpha 0.05; 90% CI).",
    findings: [
      "At a median follow-up of 72 months, 82 of 669 patients (12%) relapsed and 10 (1.5%) had stage >= IIC relapse. MRI was noninferior to CT for 6-year stage >= IIC relapse (0.6% [2 events] versus 2.6% [8 events]; absolute difference -1.9 percentage points, 90% CI -3.5 to -0.3; per-protocol difference -1.9 percentage points, 90% CI -3.6 to -0.3).",
      "Three scans met statistical noninferiority to seven scans for 6-year stage >= IIC relapse, though numerically more advanced relapses occurred with three scans (2.8% [9 events] versus 0.3% [1 event]; absolute difference +2.5 percentage points, 90% CI 1.0 to 4.1, within the 5.7 percentage point margin; per-protocol difference +2.6 percentage points, 90% CI 1.0 to 4.1).",
      "Five-year disease-free survival was 88% with CT versus 86% with MRI (HR 1.12, 90% CI 0.79 to 1.59) and 89% with seven scans versus 85% with three scans (HR 1.38, 90% CI 0.97 to 1.97). Five-year overall survival was at least 98% in all groups with zero tumour-related deaths.",
    ],
    whatItMeans: "MRI surveillance can replace CT in stage I testicular seminoma to avoid ionising radiation without increasing advanced relapse, and a reduced three-scan schedule met noninferiority with excellent salvage outcomes, though with more stage >= IIC relapses in the three-CT arm.",
    caveats: [
      "The trial was open-label and 119 patients received unscheduled cancer-related imaging (187 scans, most commonly booked in error); 5-year per-protocol compliance was 80% for MRI and 86% for CT.",
      "Only 10 stage >= IIC relapse events occurred overall (8 of them in the three-CT arm), and the prespecified noninferiority margin of 5.7 percentage points was wide relative to the observed 1.5% overall event rate.",
      "In Table 3 of the published article, footnote letters a and b for the difference columns in panels A and B are printed swapped relative to the panel headings.",
    ],
  },
  {
    ...report("paper-rationale-304-hrqol-2022", "35333492", "PMC8974185", "10.1097/PPO.0000000000000583", ["rationale-304"], ["NCT03663205"], 2022),
    name: "RATIONALE 304 health-related quality of life with first-line tislelizumab plus chemotherapy in nonsquamous NSCLC",
    journal: "The Cancer Journal",
    authors: "Lu S, Yu Y, Barnes G, Qiu X, Bao Y, Tang B",
    paperType: "rct",
    studyRole: "secondary-analysis",
    participants: 332,
    cancers: ["nsclc"],
    drugs: ["tislelizumab", "pemetrexed", "carboplatin", "cisplatin"],
    analysisTiming: { medianFollowUpMonths: 9.8, population: "RATIONALE 304 randomised cohort (n = 334; HRQoL evaluable n = 332)" },
    tldr: "In the RATIONALE 304 phase 3 trial in 332 HRQoL-evaluable patients with previously untreated stage IIIB or IV nonsquamous NSCLC, adding tislelizumab to platinum-pemetrexed yielded a 5.7-point higher EORTC QLQ-C30 global health status/QoL least-squares mean change at week 18 (95% CI 1.0 to 10.5; nominal p = 0.0183) along with lower coughing and chest pain symptom scores.",
    summary: "This secondary patient-reported outcome analysis of the open-label phase 3 RATIONALE 304 trial (NCT03663205, 47 sites in China) evaluated EORTC QLQ-C30 global health status/QoL and QLQ-LC13 lung cancer symptom subscales in 332 treated patients (222 tislelizumab plus platinum-pemetrexed, 110 platinum-pemetrexed alone) at weeks 12 and 18 (data cutoff January 23, 2020; median follow-up 9.8 months).",
    findings: [
      "For EORTC QLQ-C30 global health status/QoL, between-group least-squares mean change difference for tislelizumab plus platinum-pemetrexed versus platinum-pemetrexed alone was 3.9 points at week 12 (95% CI -0.9 to 8.7; nominal p = 0.1069) and 5.7 points at week 18 (95% CI 1.0 to 10.5; nominal p = 0.0183).",
      "At week 18 on QLQ-LC13 symptom scales (negative differences favour tislelizumab plus chemotherapy), between-group least-squares mean differences were -5.9 for coughing (95% CI -11.6 to -0.1; nominal p = 0.0444), -6.2 for chest pain (95% CI -10.8 to -1.6; nominal p = 0.0082), and -3.8 for dyspnea (95% CI -7.8 to 0.1; nominal p = 0.0585).",
      "Median time to deterioration in QLQ-C30 global health status/QoL was not reached in either arm, with deterioration recorded in 37 patients (18.9%) on tislelizumab plus platinum-pemetrexed and 22 patients (22.2%) on platinum-pemetrexed alone.",
    ],
    whatItMeans: "Adding tislelizumab to first-line platinum-pemetrexed in advanced nonsquamous NSCLC did not worsen patient-reported quality of life and was associated with higher global health status and lower coughing and chest pain scores at week 18.",
    caveats: [
      "RATIONALE 304 was open-label, conducted solely in China, had a short median follow-up of 9.8 months, and had no formal power calculation or multiplicity adjustment for PRO endpoints (all p values are nominal).",
      "Questionnaire completion declined by week 18 (150 of 222 in the tislelizumab arm and 54 of 110 in the chemotherapy arm) due to treatment discontinuation, and assessments were collected only up to investigator-assessed progressive disease.",
      "The Results prose prints a sign typo for week 18 dyspnea CI in the chemotherapy arm (-1.3 to -5.7 instead of -1.3 to 5.7 as shown in Table 3), and Table 3 prints coughing week 12 LS mean change as 13.0 instead of -13.0.",
    ],
  },
  {
    ...report("paper-abcsg-18-statins-2022", "35334418", "PMC9058905", "10.1016/j.esmoop.2022.100426", ["abcsg-18"], ["NCT00556374"], 2022),
    name: "ABCSG-18 post hoc analysis of concomitant statin therapy in postmenopausal hormone receptor-positive early breast cancer",
    journal: "ESMO Open",
    authors: "Minichsdorfer C, Fuereder T, Leutner M, et al.",
    paperType: "rct",
    studyRole: "secondary-analysis",
    participants: 3420,
    cancers: ["breast-cancer"],
    drugs: ["denosumab"],
    tldr: "In a post hoc time-dependent analysis of 3,420 postmenopausal women with hormone receptor-positive early breast cancer in ABCSG-18, concomitant statin use was associated with worse disease-free survival in the primary model (HR 1.35, 95% CI 1.04 to 1.75; p = 0.023), driven by hydrophilic statins (HR 2.00, 95% CI 1.09 to 3.66), but the association attenuated after adjusting for confounders and excluding prevalent statin users.",
    summary: "This post hoc retrospective analysis of the double-blind phase 3 ABCSG-18 trial (NCT00556374; full analysis set n = 3,420: 1,711 denosumab, 1,709 placebo, all on adjuvant nonsteroidal aromatase inhibitor) examined whether concomitant statin therapy (hydrophilic or lipophilic) affected disease-free survival, time to first clinical fracture, or bone mineral density using time-dependent Cox and repeated-measures models.",
    findings: [
      "In the primary time-dependent Cox model across all 3,420 patients, statin use was associated with worse DFS (83 [10.1%] versus 224 [8.6%] events; HR 1.35, 95% CI 1.04 to 1.75; p = 0.023), with HR 2.00 (95% CI 1.09 to 3.66; p = 0.026) for hydrophilic statins and HR 1.30 (95% CI 0.99 to 1.72; p = 0.062) for lipophilic statins.",
      "In the denosumab arm (n = 1,711), hydrophilic statin use (n = 50) had a DFS HR of 2.63 (95% CI 1.21 to 5.68; p = 0.014; 7 [14%] versus 98 [7.5%] events), whereas in the placebo arm (n = 1,709) no significant DFS association was seen (any statin HR 1.27, 95% CI 0.89 to 1.81; hydrophilic HR 1.40, 95% CI 0.52 to 3.80).",
      "In sensitivity analyses adjusting for age, smoking status, and adjuvant chemotherapy, overall statin DFS HR attenuated to 1.22 (95% CI 0.94 to 1.59; p = 0.136) and after excluding prevalent users to 0.81 (95% CI 0.47 to 1.41; p = 0.454); for hydrophilic statins, confounder-adjusted HR was 1.93 (95% CI 1.05 to 3.55; p = 0.033) and after excluding prevalent users was 1.28 (95% CI 0.18 to 9.25; p = 0.806). Statins had no effect on clinical fracture risk (HR 0.91, 95% CI 0.67 to 1.24; p = 0.533).",
    ],
    whatItMeans: "Concomitant statin use did not improve breast cancer disease-free survival or reduce fracture risk in ABCSG-18; the exploratory signal of worse DFS with hydrophilic statins was based on small numbers and attenuated after confounder adjustment and exclusion of prevalent users.",
    caveats: [
      "This was a post hoc observational comparison of non-randomised concomitant statin exposure ascertained from concomitant medication files without adherence verification, and median follow-up is not printed.",
      "Hydrophilic statin numbers were very small (87 in the abstract, 88 in Results patient characteristics; 50 in the denosumab arm with 7 DFS events and 37 in the placebo arm with 4 DFS events), and the abstract counts 824 statin users before recurrence versus 829 total statin users at any time in Results.",
      "After adjusting for age, smoking, and adjuvant chemotherapy and excluding prevalent statin users, neither overall statin use nor hydrophilic statin use remained statistically significant for DFS.",
    ],
  },
];

function trial(id: string, nct: string, pmcid: string, paper: string) {
  return {
    id, nct, kind: "trial", phase: "3", status: "completed", asOf, keyPapers: [paper],
    links: [registry(nct), article(pmcid)],
  } satisfies Partial<TrialInput>;
}

export const trialsPool633: TrialInput[] = [
  {
    id: "trisst",
    kind: "trial",
    phase: "3",
    status: "completed",
    asOf,
    keyPapers: ["paper-trisst-seminoma-surveillance-2022"],
    links: [isrctn("ISRCTN65987321"), article("PMC7614664")],
    name: "TRISST",
    sponsor: "MRC Clinical Trials Unit at UCL",
    enrolled: 669,
    enrolledBasis: "randomised",
    cancers: ["seminoma", "testicular"],
    setting: "Stage I testicular seminoma after orchiectomy on active surveillance: MRI versus CT and three versus seven abdominal scans",
    tldr: "A UK phase 3 2x2 factorial noninferiority trial comparing MRI versus CT and three versus seven abdominal scans for active surveillance of stage I testicular seminoma.",
    summary: "TRISST (ISRCTN65987321) randomised 669 men with stage I testicular seminoma across 35 UK centres to seven CTs, three CTs, seven MRIs, or three MRIs over 5 years, evaluating 6-year incidence of stage >= IIC relapse as primary outcome.",
    result: "At 72 months median follow-up, both MRI versus CT (-1.9 percentage points, 90% CI -3.5 to -0.3) and three versus seven scans (+2.5 percentage points, 90% CI 1.0 to 4.1) met prespecified noninferiority (< 5.7 percentage point increase) for 6-year stage >= IIC relapse, with zero tumour-related deaths.",
  },
  {
    ...trial("rationale-304", "NCT03663205", "PMC8974185", "paper-rationale-304-hrqol-2022"),
    name: "RATIONALE 304",
    sponsor: "BeiGene",
    enrolled: 334,
    enrolledBasis: "randomised",
    drugs: ["tislelizumab", "pemetrexed", "carboplatin", "cisplatin"],
    cancers: ["nsclc"],
    setting: "First-line stage IIIB or IV nonsquamous NSCLC without EGFR or ALK alterations: tislelizumab plus platinum-pemetrexed versus platinum-pemetrexed alone",
    tldr: "A Chinese open-label phase 3 trial comparing first-line tislelizumab plus platinum-pemetrexed versus platinum-pemetrexed alone in stage IIIB or IV nonsquamous NSCLC.",
    summary: "RATIONALE 304 (NCT03663205) randomised 334 treatment-naive patients with stage IIIB or IV nonsquamous NSCLC (2:1) to tislelizumab plus carboplatin or cisplatin and pemetrexed versus platinum-pemetrexed alone across 47 centres in China.",
    result: "In the HRQoL analysis of 332 evaluable patients (median follow-up 9.8 months), tislelizumab plus platinum-pemetrexed improved week 18 EORTC QLQ-C30 global health status/QoL by 5.7 points (95% CI 1.0 to 10.5; nominal p = 0.0183) versus chemotherapy alone.",
  },
  {
    ...trial("abcsg-18", "NCT00556374", "PMC9058905", "paper-abcsg-18-statins-2022"),
    name: "ABCSG-18",
    sponsor: "Austrian Breast and Colorectal Cancer Study Group",
    enrolled: 3425,
    enrolledBasis: "randomised",
    enrolledNote: "3,425 patients enrolled; 5 prohibited data use, leaving a full analysis set of 3,420 patients (1,711 denosumab, 1,709 placebo).",
    drugs: ["denosumab"],
    cancers: ["breast-cancer"],
    setting: "Postmenopausal hormone receptor-positive early-stage breast cancer on adjuvant nonsteroidal aromatase inhibitor: denosumab versus placebo",
    tldr: "A double-blind phase 3 trial evaluating adjuvant denosumab versus placebo in postmenopausal women with hormone receptor-positive early breast cancer receiving aromatase inhibitor therapy.",
    summary: "ABCSG-18 (NCT00556374) randomised 3,425 postmenopausal patients with hormone receptor-positive early-stage breast cancer receiving adjuvant nonsteroidal aromatase inhibitor therapy (1:1) to subcutaneous denosumab 60 mg every 6 months or placebo across 58 centres in Austria and Sweden.",
    result: "In the post hoc concomitant statin analysis (n = 3,420), statin use did not improve DFS (primary HR 1.35, 95% CI 1.04 to 1.75; confounder-adjusted HR 1.22, 95% CI 0.94 to 1.59) or fracture risk (HR 0.91, 95% CI 0.67 to 1.24).",
  },
];
