import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-19";
function sources(pmid: string, pmcid: string, doi: string, nct: string, relation: "primary-study" | "parent-trial" = "parent-trial") {
  const url = "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/";
  const registry = "https://clinicaltrials.gov/study/" + nct;
  return {
    asOf, pmid, doi, year: 2024,
    reading: { version: "published" as const, source: "PubMed Central", pmcid, url, accessed: asOf },
    registrations: [{ registry: "ClinicalTrials.gov", id: nct, url: registry, relation }],
    links: [
      { label: "Full report and supplements", url },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/" },
      { label: "Journal article", url: "https://doi.org/" + doi },
      { label: "ClinicalTrials.gov " + nct, url: registry },
    ],
  };
}

const soldSources = sources("39186271", "PMC12507463", "10.1001/jamanetworkopen.2024.29772", "NCT00593697", "parent-trial");
const lustreSources = sources("39298144", "PMC11413752", "10.1001/jamaoncol.2024.3089", "NCT01968941", "primary-study");
const panHeroicSources = sources("39300077", "PMC11412970", "10.1038/s41392-024-01948-4", "NCT05074589", "primary-study");

export const trialsPool552: TrialInput[] = [
  {
    kind: "trial", asOf, id: "sold", name: "SOLD (Synergism Or Long Duration)",
    nct: "NCT00593697", phase: "3", design: "non-inferiority", status: "negative",
    started: "2008-01", yearReported: 2024, sponsor: "Finnish Breast Cancer Group",
    enrolled: 2176, enrolledBasis: "randomised",
    enrolledNote: "ClinicalTrials.gov lists 2,168 participants (actual), whereas the 2024 long-term analysis records 2,176 patients enrolled and 2,174 analysed after excluding 2 patients with distant metastases on the date of randomisation.",
    setting: "Localised HER2-positive early breast cancer after surgery: 9 weeks versus 1 year of adjuvant trastuzumab given with docetaxel followed by fluorouracil, epirubicin, and cyclophosphamide",
    tldr: "SOLD compared 9 weeks with 1 year of adjuvant trastuzumab alongside chemotherapy for early HER2-positive breast cancer and did not show non-inferiority: at 8.1 years of follow-up, disease-free survival was shorter with 9 weeks and overall survival remained inconclusive.",
    summary: "SOLD (NCT00593697) was an open-label, multicentre, phase 3 non-inferiority randomised trial conducted across 65 centres in Belgium, Finland, Iceland, New Zealand, Serbia, Sweden, and the United Kingdom. Women with localised HER2-positive early breast cancer (59.6% node-negative, 66.0% oestrogen receptor-positive) received three cycles of docetaxel (80 mg/m2 or 100 mg/m2) concurrently with trastuzumab followed by three cycles of fluorouracil, epirubicin, and cyclophosphamide, and were randomised 1:1 to stop trastuzumab at 9 weeks or continue for 14 additional doses over 1 year. The trial was originally designed for superiority and amended to non-inferiority with a relative hazard ratio margin of 1.3 (one-sided 95% confidence limit, corresponding to a two-sided 90% confidence interval).",
    result: "In the post hoc long-term analysis at 8.1 years median follow-up (2,174 analysed), 9-week trastuzumab had shorter disease-free survival than 1-year trastuzumab (hazard ratio 1.36, 90% CI 1.14 to 1.62; exploratory two-sided p = 0.004). Overall survival did not differ significantly (hazard ratio 1.20, 90% CI 0.94 to 1.54; p = 0.22), but the confidence interval crosses both 1 and the 1.3 non-inferiority margin and does not establish equivalence.",
    cancers: ["breast-her2-positive", "breast-cancer"],
    drugs: ["trastuzumab", "docetaxel", "fluorouracil", "epirubicin", "cyclophosphamide"],
    keyPapers: ["paper-sold-long-term-joensuu-2024"],
    links: soldSources.links,
  },
  {
    kind: "trial", asOf, id: "lustre", name: "LUSTRE",
    nct: "NCT01968941", phase: "3", design: "superiority", status: "negative",
    started: "2014-05-07", startedType: "actual", yearReported: 2024,
    sponsor: "Ontario Clinical Oncology Group (OCOG)",
    enrolled: 233, enrolledBasis: "randomised",
    enrolledNote: "ClinicalTrials.gov still lists the planned target enrolment of 324 (estimated), whereas the trial closed early to slow accrual under data and safety monitoring committee advisement after randomising 233 patients.",
    setting: "Medically inoperable stage I (T1 or T2a N0M0, up to 5 cm) non-small-cell lung cancer, peripheral or central: stereotactic body radiotherapy (48 Gy in 4 fractions peripheral; 60 Gy in 8 fractions central) versus hypofractionated conformal radiotherapy (60 Gy in 15 fractions)",
    tldr: "LUSTRE compared stereotactic body radiotherapy with 15-fraction hypofractionated radiotherapy for medically inoperable stage I non-small-cell lung cancer; the trial closed early with 233 of 324 planned patients and did not show a statistically significant difference in 3-year local control.",
    summary: "LUSTRE (NCT01968941) was an unblinded, multicentre Canadian phase 3 randomised trial across 16 centres comparing stereotactic body radiotherapy (48 Gy in 4 alternate-day fractions for peripheral tumours; risk-adapted 60 Gy in 8 daily fractions for central tumours) against hypofractionated conformal radiotherapy (60 Gy in 15 daily fractions) in a 2:1 ratio. Eligible patients had medically inoperable T1 or T2a N0M0 non-small-cell lung cancer up to 5 cm, diagnosed histologically (49%) or by CT and FDG-PET when biopsy carried high risk (51%). The trial closed early to slow accrual after randomising 233 of 324 planned patients and observed 34 of 59 planned local control events.",
    result: "Three-year local control was 87.6% with stereotactic body radiotherapy versus 81.2% with hypofractionated radiotherapy (hazard ratio 0.61, 95% CI 0.31 to 1.20; p = 0.15). Event-free survival (hazard ratio 1.02) and overall survival (hazard ratio 1.18) did not differ significantly, while late grade 3 to 5 toxicity was higher in central tumours treated with stereotactic body radiotherapy (6 of 45, including 1 possible grade 5 haemoptysis).",
    cancers: ["nsclc"],
    technologies: ["sbrt"],
    keyPapers: ["paper-lustre-sbrt-crt-swaminath-2024"],
    links: lustreSources.links,
  },
  {
    kind: "trial", asOf, id: "pan-heroic-1", name: "PAN-HEROIC-1", aka: ["HR-IRI-APC"],
    nct: "NCT05074589", phase: "3", design: "superiority", status: "positive",
    started: "2018-01-25", startedType: "actual", yearReported: 2024,
    sponsor: "Jiangsu HengRui Medicine Co., Ltd.",
    enrolled: 298,
    setting: "Unresectable locally advanced or metastatic pancreatic ductal adenocarcinoma after prior gemcitabine-based therapy in China: liposomal irinotecan HR070803 plus 5-fluorouracil and leucovorin versus placebo plus 5-fluorouracil and leucovorin",
    tldr: "PAN-HEROIC-1 found that adding the liposomal irinotecan product HR070803 to fluorouracil and leucovorin lengthened overall survival and progression-free survival compared with placebo plus fluorouracil and leucovorin in Chinese patients with advanced pancreatic cancer after gemcitabine.",
    summary: "PAN-HEROIC-1 (NCT05074589; protocol HR-IRI-APC) was a randomised, double-blind, parallel-controlled phase 3 trial at 54 sites across China in 298 adults with unresectable locally advanced (3.4% and 4.0%) or metastatic pancreatic ductal adenocarcinoma who progressed on or were intolerant to first-line gemcitabine-based therapy. Patients were randomised 1:1 to intravenous HR070803 (60 mg/m2 anhydrous irinotecan hydrochloride, reduced to 50 mg/m2 in cycle 1 for UGT1A1*28 or *6 homozygotes) or matching placebo plus leucovorin (200 mg/m2) and 5-fluorouracil (2000 mg/m2 over 46 hours) every 2 weeks. HR070803 (irinotecan liposome [II], Jiangsu HengRui Medicine) is a distinct product from Onivyde and has not been compared head-to-head with it.",
    result: "At the prespecified interim analysis (228 of 253 planned deaths; median follow-up 12.8 months), median overall survival was 7.4 months with HR070803 plus fluorouracil and leucovorin versus 5.0 months with placebo plus fluorouracil and leucovorin (hazard ratio 0.63, 95% CI 0.48 to 0.84; two-sided p = 0.0019), and median progression-free survival was 4.2 versus 1.5 months (hazard ratio 0.36, 95% CI 0.27 to 0.48).",
    cancers: ["pancreatic"],
    drugs: ["hr070803", "fluorouracil", "leucovorin"],
    companies: ["hengrui"],
    keyPapers: ["paper-pan-heroic-1-cui-2024"],
    links: panHeroicSources.links,
  },
];

export const papersPool552: PaperInput[] = [
  {
    ...sources("39167766", "PMC11460446", "10.1182/bloodadvances.2024013746", "NCT02997202", "parent-trial"),
    kind: "paper", id: "paper-morpho-hrqol-hamilton-2024",
    name: "MORPHO health-related quality of life with post-transplant gilteritinib versus placebo in FLT3-ITD acute myeloid leukaemia",
    authors: "Hamilton BK, Pandya BJ, Ivanescu C, et al.", journal: "Blood Advances",
    paperType: "rct", studyRole: "secondary-analysis",
    trials: ["morpho"], cancers: ["aml-flt3", "aml"], drugs: ["gilteritinib"], participants: 356,
    sampleFlow: [
      { stage: "Randomised in MORPHO (ITT)", n: 356 },
      { stage: "FACT-BMT total change from baseline evaluable at month 24", n: 139 },
      { stage: "FACT-Leu total change from baseline evaluable at month 24", n: 141 },
      { stage: "EQ-5D-5L VAS change from baseline evaluable at month 24", n: 129 },
    ],
    tldr: "In the exploratory quality-of-life analysis of the MORPHO trial, no statistically significant differences in health-related quality of life were found between post-transplant gilteritinib and placebo, and side-effect bother was described as similar, though missing questionnaires were more frequent with gilteritinib and the analysis cannot prove equivalence.",
    summary: "This prespecified exploratory analysis of the phase 3, double-blind, placebo-controlled MORPHO trial (BMT CTN 1506; NCT02997202) evaluated patient-reported health-related quality of life over 24 months of post-transplant maintenance in 356 adults with FLT3-ITD-mutated acute myeloid leukaemia in first complete remission (178 gilteritinib, 178 placebo). Electronic questionnaires (FACT-BMT, FACT-Leu, and EQ-5D-5L) were collected before transplant, at randomisation (days 30 to 90 after transplant), day 29, months 3, 6, 12, 18, and 24, and end of treatment, and analysed using mixed models for repeated measures and stratified Cox models for time to first clinically meaningful improvement.",
    findings: [
      "No statistically significant differences were found between gilteritinib and placebo across longitudinal FACT-BMT, FACT-Leu or EQ-5D-5L scores, or across peri-transplant measurable residual disease subgroups. In the MRD-positive group the changes were higher with gilteritinib, though not significantly. Responses to the GP5 side-effect bother item were described as similar without a test.",
      "Time-to-first-improvement hazard ratios crossed no effect across all 12 reported scales (FACT-BMT total HR 0.99, 95% CI 0.74 to 1.33; FACT-Leu total HR 1.07, 95% CI 0.80 to 1.44; EQ-5D-5L visual analogue scale HR 0.77, 95% CI 0.56 to 1.07), and mean change from baseline at month 24 was 13.3 (SD 20.7, n = 66) versus 14.9 (SD 19.3, n = 73) on FACT-BMT total.",
      "Protocol maintenance completion at 24 months was 52.8% with gilteritinib versus 53.9% with placebo. Adjusted completion rates among patients remaining on study were 82.6% at baseline and above 74.4% thereafter for FACT-BMT and FACT-Leu with gilteritinib (87.6% and above 72.7% with placebo), and 78.7% and above 69.6% for EQ-5D-5L (83.1% and above 70.0% with placebo); missing data in FACT-BMT total scores occurred in 39.9% (71 of 178) with gilteritinib versus 29.8% (53 of 178) with placebo.",
    ],
    whatItMeans: "Among patients who remained on study and completed questionnaires, adding post-transplant gilteritinib did not produce a statistically significant deterioration in reported quality of life compared with placebo, but the exploratory design and differential missing data mean the two arms cannot be declared equivalent.",
    caveats: [
      "This was a prespecified exploratory analysis with nominal two-sided p values, no adjustment for multiple comparisons, and no non-inferiority or equivalence margin; finding no statistically significant difference does not establish equivalence between gilteritinib and placebo.",
      "Missing FACT-BMT total scores were more common with gilteritinib (39.9%, 71 of 178) than with placebo (29.8%, 53 of 178), and no quality-of-life data were collected after relapse or study withdrawal for toxicity or other reasons, which may have introduced selection bias and confounded the absence of observed differences.",
      "Quality of life was not analysed in relation to post-transplant events including graft-versus-host disease, and this paper does not report a median follow-up duration. In Supplementary Table 1 (page 5), the month 24 placebo actual score for Social Well-Being is printed as 29.9 (SD 6.0), which exceeds the 0 to 28 scale maximum and was not extracted.",
    ],
  },
  {
    ...soldSources,
    kind: "paper", id: "paper-sold-long-term-joensuu-2024",
    name: "SOLD long-term secondary analysis of 9 weeks versus 1 year of adjuvant trastuzumab in HER2-positive early breast cancer",
    authors: "Joensuu H, Fraser J, Wildiers H, et al.", journal: "JAMA Network Open",
    paperType: "rct", studyRole: "secondary-analysis",
    trials: ["sold"], cancers: ["breast-her2-positive", "breast-cancer"],
    drugs: ["trastuzumab", "docetaxel", "fluorouracil", "epirubicin", "cyclophosphamide"],
    participants: 2174,
    analysisTiming: {
      dataCutoff: "2022-12-31",
      additionalFollowUp: [{
        statistic: "median",
        value: 8.1,
        unit: "years",
        spread: { type: "iqr", lower: 8.0, upper: 8.9 },
        method: "not-stated",
        population: "Analysed ITT population (n = 2174)",
        source: {
          location: "Results › Patients and Follow-Up",
          text: "The median follow-up time of the study participants was 8.1 years (IQR, 8.0-8.9 years) after randomization; 3 were lost to follow-up.",
        },
      }],
    },
    sampleFlow: [
      { stage: "Enrolled in SOLD", n: 2176, excluded: [{ reason: "Distant metastases present on the date of randomisation", n: 2 }] },
      { stage: "Analysed ITT population", n: 2174 },
      { stage: "9-week trastuzumab group", n: 1085 },
      { stage: "1-year trastuzumab group", n: 1089 },
    ],
    tldr: "In a post hoc long-term analysis of the SOLD trial at 8.1 years of follow-up, 9 weeks of adjuvant trastuzumab resulted in shorter disease-free survival than 1 year for early HER2-positive breast cancer, while the overall survival confidence interval crossed both 1 and the non-inferiority margin and does not show equivalence.",
    summary: "This post hoc exploratory secondary analysis of the open-label phase 3 SOLD non-inferiority trial (NCT00593697) reports outcomes through the December 31, 2022 cutoff (median follow-up 8.1 years, IQR 8.0 to 8.9 years) in 2,174 analysed women with localised HER2-positive early breast cancer (1,085 assigned 9 weeks of trastuzumab and 1,089 assigned 1 year, all with three cycles of docetaxel and three cycles of fluorouracil, epirubicin, and cyclophosphamide). Univariable treatment hazard ratios compare 9 weeks against 1 year (values above 1 favour 1 year) with two-sided 90% confidence intervals matching the original one-sided 95% non-inferiority test (margin 1.3) and exploratory unadjusted two-sided log-rank p values.",
    findings: [
      "Disease-free survival was shorter with 9-week than with 1-year trastuzumab (357 events: 202 versus 155; HR 1.36, 90% CI 1.14 to 1.62; exploratory two-sided p = 0.004; 5-year rates 87.7% versus 90.7%; 10-year rates 78.6% versus 80.3%). Multivariable Cox regression gave a consistent treatment hazard ratio (HR 1.36, 95% CI 1.10 to 1.68; p = 0.005).",
      "Distant disease-free survival (HR 1.28, 90% CI 1.00 to 1.65; p = 0.10) and overall survival (176 deaths: 95 versus 81; HR 1.20, 90% CI 0.94 to 1.54; p = 0.22; 5-year OS 95.0% versus 95.9%; 10-year OS 89.1% versus 88.2%) did not differ significantly, but both 90% confidence intervals exceed the 1.3 non-inferiority margin and cross no effect.",
      "A significant interaction was observed between docetaxel starting dose (80 versus 100 mg/m2) and treatment group for disease-free survival (p = 0.007 for interaction), whereas no subgroup interactions were detected for overall survival. Cardiac deaths occurred in 4 of 2,174 patients (0.2%), 3 in the 9-week group.",
    ],
    whatItMeans: "Longer follow-up reinforces that 1 year of adjuvant trastuzumab gives better disease-free survival than 9 weeks in early HER2-positive breast cancer; although overall survival did not differ significantly, the wide 90% confidence interval (0.94 to 1.54) rules out claiming equivalence.",
    caveats: [
      "This long-term report is a post hoc exploratory analysis of an open-label trial with unadjusted exploratory p values, and univariable hazard ratios are reported with 90% rather than 95% confidence intervals.",
      "The overall survival hazard ratio of 1.20 (90% CI 0.94 to 1.54) crosses both 1 and the trial's 1.3 non-inferiority margin and does not show equivalence or non-inferiority of 9-week trastuzumab.",
      "Authors note that 8.1 years of follow-up may still be too short to capture all recurrences and breast cancer deaths, and 59.6% of participants had node-negative disease. The Abstract refers to '7 European countries' although Methods includes New Zealand among the 7 countries. The subgroup forest plots (eFigures 2 and 3 in Supplement 2) are images. Read from the page, they give a disease-free survival HR of 1.58 (90% CI 1.29 to 1.92) after docetaxel 80 mg/m2 and 0.76 (90% CI 0.51 to 1.13) after 100 mg/m2. These are exploratory subgroups and are not recorded as results.",
    ],
  },
  {
    ...lustreSources,
    kind: "paper", id: "paper-lustre-sbrt-crt-swaminath-2024",
    name: "LUSTRE phase 3 trial of stereotactic versus hypofractionated radiotherapy for inoperable stage I non-small-cell lung cancer",
    authors: "Swaminath A, Parpia S, Wierzbicki M, et al.", journal: "JAMA Oncology",
    paperType: "rct", studyRole: "primary-report",
    trials: ["lustre"], cancers: ["nsclc"], technologies: ["sbrt"], participants: 233,
    analysisTiming: {
      medianFollowUpMonths: 36.1,
      spread: { type: "iqr", lower: 26.4, upper: 52.8 },
      method: "not-stated",
    },
    sampleFlow: [
      { stage: "Randomised (ITT, closed early from 324 planned)", n: 233 },
      { stage: "SBRT arm (109 peripheral, 45 central incl. 23 ultracentral)", n: 154 },
      { stage: "Hypofractionated CRT arm (60 peripheral, 19 central incl. 7 ultracentral)", n: 79 },
    ],
    tldr: "In the LUSTRE phase 3 trial for medically inoperable stage I non-small-cell lung cancer, stereotactic body radiotherapy did not significantly improve 3-year local control over 15-fraction hypofractionated radiotherapy, though the trial closed early with 233 of 324 planned patients and central stereotactic radiotherapy carried higher late severe toxicity including one possible fatal bleed.",
    summary: "LUSTRE (ClinicalTrials.gov NCT01968941) was an unblinded Canadian phase 3 randomised trial across 16 centres comparing stereotactic body radiotherapy (48 Gy in 4 alternate-day fractions for peripheral tumours; 60 Gy in 8 daily fractions for central tumours) with hypofractionated conformal radiotherapy (60 Gy in 15 daily fractions) in a 2:1 ratio for medically inoperable stage I (T1 or T2a N0M0) non-small-cell lung cancer. The trial enrolled 233 of 324 planned patients (154 SBRT, 79 CRT; 169 peripheral, 64 central including 30 ultracentral) before closing early to slow accrual, with median follow-up of 36.1 months (IQR 26.4 to 52.8).",
    findings: [
      "Three-year local control was 87.6% (95% CI 81.9% to 93.4%) with SBRT versus 81.2% (95% CI 71.9% to 90.5%) with hypofractionated CRT (HR 0.61, 95% CI 0.31 to 1.20; p = 0.15; 34 local control events observed versus 59 planned). Competing-risk cumulative incidence of local failure gave a similar sub-distribution hazard ratio (0.59, 95% CI 0.30 to 1.14; p = 0.12).",
      "Three-year event-free survival was 49.1% versus 47.5% (HR 1.02, 95% CI 0.72 to 1.45; p = 0.87) and 3-year overall survival was 63.5% versus 68.4% (HR 1.18, 95% CI 0.80 to 1.76; p = 0.40).",
      "In peripheral tumours, late grade 3 or 4 toxicity occurred in 2 of 109 (1.8%) with SBRT versus 1 of 60 (2%) with CRT. In central tumours, late grade 3 or 4 toxicity occurred in 5 of 45 (11%) with SBRT versus 1 of 19 (5%) with CRT, plus 1 possible late grade 5 haemoptysis event in the central SBRT group (6 of 45 [13%] late grade 3 to 5); among 23 ultracentral SBRT patients, 4 developed late grade 3 or higher toxicity.",
    ],
    whatItMeans: "Because LUSTRE was underpowered after early closure and hypofractionated 60 Gy in 15 fractions achieved higher local control than expected, it did not confirm a local-control advantage for SBRT overall, and it reinforces caution when delivering stereotactic doses to central and ultracentral lung tumours.",
    caveats: [
      "Registration misprint: the published article and PubMed record print NCT03924869, which belongs to KEYNOTE-867 (a separate trial of SBRT with or without pembrolizumab). ClinicalTrials.gov registers LUSTRE as NCT01968941, which is the identifier linked here.",
      "The trial closed early to slow accrual under data and safety monitoring committee advisement with 233 of 324 planned patients and 34 of 59 planned local control events, leaving the primary comparison underpowered; in addition, 118 of 233 patients (51%) did not have biopsy-proven histology, and central radiological review of local control was not performed (though local failures were centrally adjudicated).",
      "Two internal reporting discrepancies appear in the paper: Results text describes 8 (5.2%) SBRT patients and 2 (3%) CRT patients as having grade 3 or 4 toxic effects, whereas the Main Table shows 7 late grade 3, 0 late grade 4, and 1 late grade 5 (8 late grade 3 to 5 total) in SBRT and 1 late grade 3 plus 1 late grade 4 in CRT; and for ultracentral SBRT, Results reports 4 of 23 patients (17.4% crude) with late grade 3 or higher toxicity whereas Discussion cites a 19% risk.",
    ],
  },
  {
    ...panHeroicSources,
    kind: "paper", id: "paper-pan-heroic-1-cui-2024",
    name: "PAN-HEROIC-1 phase 3 trial of liposomal irinotecan HR070803 plus fluorouracil and leucovorin in advanced pancreatic cancer",
    authors: "Cui J, Qin S, Zhou Y, et al.", journal: "Signal Transduction and Targeted Therapy",
    paperType: "rct", studyRole: "primary-report",
    trials: ["pan-heroic-1"], cancers: ["pancreatic"],
    drugs: ["hr070803", "fluorouracil", "leucovorin"], participants: 298,
    analysisTiming: {
      dataCutoff: "2021-11-18",
      medianFollowUpMonths: 12.8,
      spread: { type: "iqr", lower: 8.9, upper: 15.4 },
      method: "not-stated",
    },
    sampleFlow: [
      { stage: "Randomised (ITT)", n: 298 },
      { stage: "Safety analysis set (received >=1 dose)", n: 296, excluded: [{ reason: "Did not receive study drug in the HR070803 arm", n: 2 }] },
      { stage: "CA19-9 evaluable set (baseline CA19-9 > 30 U/mL)", n: 262 },
    ],
    tldr: "In the PAN-HEROIC-1 phase 3 trial in China, adding the liposomal irinotecan product HR070803 to fluorouracil and leucovorin improved overall survival and progression-free survival compared with placebo plus fluorouracil and leucovorin in advanced pancreatic cancer after gemcitabine, with more neutropenia and gastrointestinal side effects.",
    summary: "PAN-HEROIC-1 (NCT05074589) was a double-blind, placebo-controlled phase 3 trial across 54 Chinese sites randomising 298 adults with unresectable locally advanced or metastatic pancreatic ductal adenocarcinoma after prior gemcitabine-based therapy 1:1 to HR070803 (60 mg/m2 anhydrous irinotecan hydrochloride) or matching placebo plus leucovorin (200 mg/m2) and 5-fluorouracil (2000 mg/m2 over 46 hours) every 2 weeks. HR070803 (irinotecan liposome [II], Jiangsu HengRui Medicine) is a distinct formulation from Onivyde. This report presents the prespecified interim analysis at the November 18, 2021 cutoff (228 of 253 planned deaths, median follow-up 12.8 months, two-sided Lan-DeMets O'Brien-Fleming threshold 0.036).",
    findings: [
      "Median overall survival was 7.4 months (95% CI 6.1 to 8.4) with HR070803 plus 5-FU/LV versus 5.0 months (95% CI 4.3 to 6.0) with placebo plus 5-FU/LV (HR 0.63, 95% CI 0.48 to 0.84; two-sided p = 0.0019).",
      "Median progression-free survival was 4.2 months (95% CI 2.9 to 5.6) versus 1.5 months (95% CI 1.4 to 1.6; HR 0.36, 95% CI 0.27 to 0.48; two-sided p < 0.001), objective response rate was 12.8% (19 of 149) versus 0.7% (1 of 149), and EORTC QLQ-C30 scores at 6 and 12 weeks showed no clinically appreciable differences from baseline.",
      "In the safety set (147 HR070803 versus 149 placebo), grade 3 or higher adverse events occurred in 78 (53.1%) versus 69 (46.3%), treatment-related serious adverse events in 18 (12.2%) versus 6 (4.0%), adverse events leading to discontinuation in 6 (4.1%) versus 14 (9.4%), and treatment-related fatal adverse events in 0 versus 1 (abdominal infection). Grade 3 to 5 neutrophil count decreased occurred in 19 (12.9%) versus 0, and gamma-glutamyltransferase increased in 28 (19.1% in Table 2) versus 17 (11.4% in Table 2).",
    ],
    whatItMeans: "HR070803 plus fluorouracil and leucovorin lengthened survival over fluorouracil and leucovorin alone after gemcitabine in this Chinese cohort, though generalisability to non-Chinese populations and comparability with Onivyde (which uses 2400 mg/m2 fluorouracil in NAPOLI-1) were not directly tested.",
    caveats: [
      "This report is a prespecified interim analysis (228 of 253 planned deaths; no formal multiplicity hierarchy stated for secondary endpoints) conducted exclusively at 54 sites in China, with only 6 HR070803-treated patients homozygous for UGT1A1*28 or *6, and with a lower fluorouracil dose (2000 mg/m2) than NAPOLI-1 (2400 mg/m2) and no head-to-head comparison with Onivyde.",
      "Several internal discrepancies exist: Abstract prints 'two-sided p = 0.0019' for overall survival (matching Methods' two-sided alpha boundary of 0.036) whereas Results prints 'one-sided P = 0.002'; Abstract states 298 patients 'received' study drug whereas 2 HR070803 patients were untreated (safety set 147 vs 149); Table 2 prints grade 3 to 5 GGT increased as 19.1% and 11.4% whereas Results and Abstract print 19.0% and 11.6% (17/149 = 11.41%); and Discussion claims no discontinuations or serious events resulted from diarrhea whereas Tables S4 and S5 list serious diarrhea in 3 (2.0%) HR070803 and 1 (0.7%) placebo patients and discontinuation due to diarrhea in 1 (0.7%) HR070803 patient.",
      "Overall survival subgroup forest plots (Figure 2b) and EORTC QLQ-C30 bar charts (Supplementary Figure S1) are image-only, so subgroup hazard ratios and domain scores could not be extracted from verifiable text.",
    ],
  },
];
