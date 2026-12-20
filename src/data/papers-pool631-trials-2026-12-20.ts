import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-20";
const registry = (nct: string) => ({ label: "ClinicalTrials.gov " + nct, url: "https://clinicaltrials.gov/study/" + nct });
const article = (pmcid: string) => ({ label: "PubMed Central", url: "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/" });

function report(id: string, pmid: string, pmcid: string, doi: string, trials: string[], ncts: string[], year: number) {
  return {
    kind: "paper", id, pmid, doi, asOf, year, trials,
    reading: { version: "published", source: "PubMed Central", pmcid, url: article(pmcid).url, accessed: asOf },
    links: [article(pmcid), ...ncts.map(registry), { label: "Journal article", url: "https://doi.org/" + doi }],
    registrations: ncts.map(nct => ({ registry: "ClinicalTrials.gov", id: nct, url: registry(nct).url, statedIn: "multiple" })),
  } satisfies Partial<PaperInput>;
}

export const papersPool631: PaperInput[] = [
  {
    ...report("paper-abuhelwa-sorafenib-hfs-hcc-2022", "35226112", "PMC8956540", "10.1007/s00280-022-04411-9", ["nct00699374"], ["NCT00699374"], 2022),
    name: "Clinical scoring tool validated with machine learning for predicting severe hand-foot syndrome from sorafenib in hepatocellular carcinoma",
    journal: "Cancer Chemotherapy and Pharmacology", authors: "Abuhelwa AY, Badaoui S, Yuen HY, et al.",
    paperType: "observational", studyRole: "secondary-analysis", participants: 542,
    cancers: ["hcc"], drugs: ["sorafenib"],
    analysisTiming: { medianFollowUpMonths: 22, population: "Sorafenib arm of phase 3 trial NCT00699374 (n = 542)" },
    tldr: "In a secondary analysis of 542 patients with advanced hepatocellular carcinoma receiving sorafenib in phase 3 trial NCT00699374, 116 (21%) developed grade 3 or higher hand-foot syndrome, and a three-variable score (female sex, haemoglobin 130 g/L or higher, and lower bilirubin) stratified 365-day risk from 14% to 40% with modest discrimination (c-statistic 0.63).",
    summary: "Using individual participant data from the sorafenib arm (400 mg twice daily; n = 542) of phase 3 trial NCT00699374 via Project Data Sphere, investigators built a multivariable Cox prediction model and integer risk score for grade 3 or higher hand-foot syndrome occurring within the first 365 days of sorafenib therapy, with internal validation by repeated five-fold cross-validated random forest.",
    findings: [
      "Over a median follow-up of 22 months (95% confidence interval 21 to 24), 116 of 542 patients (21%) experienced grade 3 or higher hand-foot syndrome, with 78% of events occurring within the first 30 days.",
      "In the final multivariable Cox model (c-statistic 0.64), higher risk of grade 3 or higher hand-foot syndrome was associated with lower baseline bilirubin (10 to under 20 versus 20 umol/L or higher: hazard ratio 2.16, 95% confidence interval 1.27 to 3.68; under 10 versus 20 umol/L or higher: hazard ratio 3.12, 95% confidence interval 1.71 to 5.68; p < 0.001), haemoglobin 130 g/L or higher (hazard ratio 2.05, 95% confidence interval 1.36 to 3.08; p < 0.001) and female sex (hazard ratio 1.94, 95% confidence interval 1.22 to 3.07; p = 0.005).",
      "The integer risk tool achieved a c-statistic of 0.63 (95% confidence interval 0.58 to 0.67), outperforming the Dranitsaris renal cell carcinoma tool (c-statistic 0.50, 95% confidence interval 0.45 to 0.56; p < 0.001); repeated cross-validated random forest discrimination was 0.61 (95% confidence interval 0.59 to 0.63). Estimated 365-day probabilities of grade 3 or higher hand-foot syndrome were 40% (95% confidence interval 28% to 50%) for high risk (score 3 or more), 27% (19% to 33%) for intermediate risk (score 2) and 14% (9% to 18%) for low risk (score 0 to 1).",
    ],
    whatItMeans: "Baseline sex, haemoglobin and bilirubin can stratify the risk of severe sorafenib-related hand-foot syndrome in advanced hepatocellular carcinoma, though overall discrimination is modest and requires external validation.",
    caveats: [
      "This is a secondary prognostic analysis of a single trial arm (NCT00699374 sorafenib arm) with internal cross-validation only and no external validation cohort.",
      "Overall discrimination of the clinical risk tool was modest (c-statistic 0.63; cross-validated random forest 0.61), and subgroup sample sizes for the three risk categories are not printed in the main text.",
      "Baseline bilirubin was missing for 4 patients (under 1%), and the fitted complete-case sample size for the final multivariable Cox table is not printed.",
    ],
  },
  {
    ...report("paper-profound-asian-subset-jjco-2022", "35229141", "PMC9071396", "10.1093/jjco/hyac015", ["profound"], ["NCT02987543"], 2022),
    name: "PROfound Asian subset analysis: olaparib versus abiraterone or enzalutamide in metastatic castration-resistant prostate cancer with HRR alterations",
    journal: "Japanese Journal of Clinical Oncology", authors: "Matsubara N, Nishimura K, Kawakami S, et al.",
    paperType: "rct", studyRole: "secondary-analysis", participants: 101,
    cancers: ["prostate"], drugs: ["olaparib", "abiraterone", "enzalutamide"],
    analysisTiming: { medianFollowUpMonths: 18.8, population: "PROfound Asian subset (olaparib arm median OS follow-up 18.8 months, control arm 17.5 months)" },
    tldr: "In an exploratory post hoc analysis of 101 Asian patients in PROfound, olaparib gave numerically longer radiographic progression-free survival than abiraterone or enzalutamide in Cohort A (7.2 versus 4.5 months, hazard ratio 0.58) and Cohorts A + B (5.75 versus 3.52 months, hazard ratio 0.69), with the largest estimate in BRCA-altered disease (hazard ratio 0.17) and wide confidence intervals for overall survival amid high control-arm crossover.",
    summary: "This exploratory post hoc analysis evaluated efficacy and safety among 101 Asian men (Japan n = 57, South Korea n = 29, Taiwan n = 15) randomised 2:1 to olaparib (n = 66) or physician's choice of abiraterone or enzalutamide (n = 35) in the phase 3 PROfound trial (NCT02987543). Analyses were unpowered and not alpha-controlled, using the 4 June 2019 cut-off for radiographic progression-free survival and objective response and the 20 March 2020 cut-off for final overall survival, crossover and safety.",
    findings: [
      "In Asian patients in Cohort A (BRCA1, BRCA2 or ATM; n = 59), median radiographic progression-free survival was 7.2 versus 4.5 months (hazard ratio 0.58, 95% confidence interval 0.29 to 1.21; nominal p = 0.14) and median overall survival was 23.4 versus 17.8 months (hazard ratio 0.81, 95% confidence interval 0.40 to 1.74; nominal p = 0.57).",
      "In the overall Asian subset (Cohorts A + B; n = 101), median radiographic progression-free survival was 5.75 versus 3.52 months (hazard ratio 0.69, 95% confidence interval 0.42 to 1.16; nominal p = 0.13) and median overall survival was 18.6 versus 16.2 months (hazard ratio 0.96, 95% confidence interval 0.56 to 1.70; nominal p = 0.9). In Asian patients with BRCA alterations (n = 34; 25 olaparib, 9 control), median radiographic progression-free survival was 9.33 versus 3.48 months (hazard ratio 0.17, 95% confidence interval 0.06 to 0.49; nominal p = 0.0003) and median overall survival was 26.8 versus 14.3 months (hazard ratio 0.62, 95% confidence interval 0.24 to 1.79; nominal p = 0.34).",
      "Confirmed objective response rates in evaluable Asian patients were 36.8% (7 of 19) versus 0% (0 of 6) in Cohort A, 22.2% (8 of 36) versus 0% (0 of 14) in Cohorts A + B and 50.0% (7 of 14) versus 0% (0 of 4) in BRCA-altered disease. Grade 3 or higher adverse events occurred in 37 of 66 (56.1%) olaparib patients versus 10 of 35 (28.6%) control patients, and adverse event discontinuations occurred in 8 of 66 (12.1%) versus 2 of 35 (5.7%), with no treatment-related deaths in either arm.",
    ],
    whatItMeans: "Directional efficacy and safety in Asian PROfound participants were broadly consistent with the global trial, especially in BRCA-altered disease, though small subgroup sizes and high crossover to olaparib leave individual subgroup survival estimates imprecise.",
    caveats: [
      "All Asian subset analyses were post hoc, exploratory, unpowered and without multiplicity control; p values are nominal only.",
      "High crossover from the control arm to olaparib after confirmed imaging progression (61% in Cohort A, 69% in Cohorts A + B and 67% in BRCA-altered patients) confounds overall survival comparisons, and median treatment duration was more than twice as long on olaparib (8.7 versus 4.1 months).",
      "Per-arm sample sizes for Asian Cohort A (total n = 59) are not printed in the main text, and the abstract prints rounded 1-decimal medians (5.8 versus 3.5 months for Cohorts A + B; 9.3 versus 3.5 months for BRCA) whereas Results prose prints 2-decimal values.",
    ],
  },
  {
    ...report("paper-troika-hd201-primary-jama-oncol-2022", "35238873", "PMC8895313", "10.1001/jamaoncol.2021.8171", ["troika"], ["NCT03013504"], 2022),
    links: [
      article("PMC8895313"),
      registry("NCT03013504"),
      { label: "Journal article", url: "https://doi.org/10.1001/jamaoncol.2021.8171" },
      { label: "Erratum (author surname correction, JAMA Oncol 2022)", url: "https://doi.org/10.1001/jamaoncol.2022.0909" },
    ],
    name: "TROIKA primary analysis: HD201 versus referent trastuzumab in neoadjuvant ERBB2-positive early breast cancer",
    journal: "JAMA Oncology", authors: "Pivot X, Georgievich MA, Shamrai V, et al.",
    paperType: "rct", studyRole: "primary-report", participants: 502,
    cancers: ["breast-cancer"], drugs: ["trastuzumab", "docetaxel", "epirubicin", "cyclophosphamide"],
    analysisTiming: { medianFollowUpMonths: 31, population: "TROIKA modified full analysis set (n = 502) after completion of adjuvant phase" },
    tldr: "In the phase 3 TROIKA equivalence trial of 502 women with operable ERBB2-positive early breast cancer (474 per-protocol), the trastuzumab biosimilar HD201 met equivalence to referent trastuzumab on locally assessed total pathological complete response (45.0% versus 48.7%; difference -3.8%, 95% confidence interval -12.8% to 5.4%, within the plus or minus 15% margin), with similar overall safety.",
    summary: "TROIKA (NCT03013504) was a double-blind, international, phase 3 equivalence trial randomising women with operable clinical stage II to III ERBB2-positive early breast cancer 1:1 to neoadjuvant HD201 or European Union-sourced referent trastuzumab for 8 cycles with docetaxel followed by epirubicin and cyclophosphamide, surgery, and 10 adjuvant cycles. The primary endpoint was locally assessed total pathological complete response (ypT0/is, ypN0) in the per-protocol set (n = 474), with equivalence defined as the 95% confidence interval of the absolute difference falling within -15% to 15%.",
    findings: [
      "In the per-protocol set (HD201 n = 238, referent trastuzumab n = 236), locally assessed total pathological complete response was 45.0% (107 of 238; 95% confidence interval 38.5% to 51.5%) with HD201 versus 48.7% (115 of 236; 95% confidence interval 42.2% to 55.3%) with referent trastuzumab. The unadjusted difference was -3.8% (95% confidence interval -12.8% to 5.4%) and the adjusted difference was -2.1% (95% confidence interval -10.9% to 6.7%), both within the prespecified -15% to 15% equivalence margins; unadjusted and adjusted ratios were 0.92 (95% confidence interval 0.76 to 1.12) and 0.90 (95% confidence interval 0.75 to 1.07).",
      "Supportive endpoints in the per-protocol set aligned with equivalence: centrally assessed total pathological complete response was 49.8% versus 51.9% (difference -2.1%, 95% confidence interval -11.6% to 7.5%), locally assessed breast pathological complete response was 52.9% (126 of 238) versus 53.8% (127 of 236; difference -0.9%, 95% confidence interval -10.0% to 8.2%) and overall response at the end of neoadjuvant treatment was 91.2% (217 of 238) versus 89.0% (210 of 236; difference 2.2%, 95% confidence interval -6.7% to 11.3%).",
      "Across the entire treatment period (safety set: HD201 n = 250, referent trastuzumab n = 252), grade 3 or higher treatment-emergent adverse events occurred in 86 (34.4%) versus 70 (27.8%), serious adverse events in 24 (9.6%) versus 17 (6.7%), adverse event discontinuations in 16 (6.4%) versus 12 (4.8%), cardiotoxic effects in 92 (36.8%) versus 87 (34.5%), and left ventricular ejection fraction below 50% in 9 (3.7%) versus 3 (1.2%). Four cardiovascular-related deaths occurred in the HD201 arm (3 unrelated, 1 unlikely related), all in patients with prior controlled cardiovascular disease.",
    ],
    whatItMeans: "HD201 met the prespecified pathological complete response equivalence criteria compared with referent trastuzumab in early ERBB2-positive breast cancer; three-year event-free and overall survival were reported separately in the final TROIKA follow-up.",
    caveats: [
      "The primary equivalence analysis used the per-protocol set (474 of 502 treated patients) with a wide plus or minus 15 percentage point margin; secondary endpoints were not adjusted for multiplicity.",
      "At this report (median follow-up 31 months), survival data were immature with only 8 event-free survival events and 6 overall survival events; three-year survival was reported later in the final TROIKA report (PMID 36721174).",
      "A published erratum (JAMA Oncol 2022;8(5):784, PMID 35389424) corrected an author surname and did not alter study data. Denominators for centrally assessed pathological complete response in Table 2 are smaller than the full per-protocol set and are detailed in Supplement 3.",
    ],
  },
  {
    ...report("paper-murayama-br-rrdlbcl-ann-hematol-2022", "35244756", "PMC8993776", "10.1007/s00277-022-04801-2", ["nct03372837"], ["NCT03372837", "NCT04354402"], 2022),
    name: "Bendamustine plus rituximab in Japanese patients with relapsed or refractory diffuse large B-cell lymphoma",
    journal: "Annals of Hematology", authors: "Murayama K, Kiguchi T, Izutsu K, et al.",
    paperType: "nonrandomized-trial", studyRole: "primary-report", participants: 38,
    cancers: ["dlbcl"], drugs: ["bendamustine", "rituximab"],
    analysisTiming: { medianFollowUpMonths: 19.5, population: "Efficacy and safety set (n = 38; 7.8 months for PFS/DOR cut-off, 19.5 months including long-term OS survey)" },
    tldr: "In a Japanese single-arm phase 3 trial of 38 transplant-ineligible patients with relapsed DLBCL (median age 74 years), bendamustine plus rituximab achieved a 76.3% overall response rate (47.4% complete response), median progression-free survival of 11.9 months and median overall survival of 29.2 months, alongside universal grade 3 or higher haematologic toxicity and 44.7% treatment discontinuation for adverse events.",
    summary: "This single-arm, multicentre Japanese phase 3 study (NCT03372837) and its long-term survival survey (NCT04354402) evaluated rituximab 375 mg/m^2 on day 1 plus bendamustine 120 mg/m^2/day on days 2 and 3 every 21 days for up to 6 cycles in 38 autologous stem cell transplantation-ineligible patients with relapsed or refractory DLBCL who had received up to two prior chemotherapy regimens. The primary endpoint was overall response rate against a 35% threshold.",
    findings: [
      "The primary endpoint was met with an overall response rate of 76.3% (29 of 38; 95% confidence interval 59.8% to 88.6%), exceeding the 35% threshold, and a complete response rate of 47.4% (18 of 38; 95% confidence interval 31.0% to 64.2%).",
      "At a median follow-up of 7.8 months (range 1.3 to 16.7), median progression-free survival was 11.9 months (95% confidence interval 5.0 to not evaluable) and median duration of response was not reached (95% confidence interval 4.2 to not evaluable). Including the long-term follow-up survey (median follow-up 19.5 months, range 1.3 to 31.7), median overall survival was 29.2 months (95% confidence interval 10.0 to not evaluable).",
      "Exploratory subgroup overall response rates were higher with longer time from first-line therapy initiation (at least 12 months: 93.8% [15 of 16] versus under 12 months: 42.9% [3 of 7]; Fisher p = 0.017), lower baseline lactate dehydrogenase (under 240 IU/L: 88.0% [22 of 25] versus 240 IU/L or higher: 53.8% [7 of 13]; p = 0.040) and lower International Prognostic Index score (under 3: 86.2% [25 of 29] versus 3 or higher: 44.4% [4 of 9]; p = 0.020).",
      "All 38 patients (100.0%) experienced grade 3 or higher treatment-emergent adverse events (grade 4 haematologic events in 92.1%, including decreased lymphocytes 81.6%, decreased CD4 lymphocytes 52.6% and decreased neutrophils 26.3%). Serious adverse events occurred in 13 of 38 (34.2%), adverse events led to treatment discontinuation in 17 of 38 (44.7%; grade 3 to 5 adverse events in 13 of 38, 34.2%), opportunistic infections occurred in 5 of 38 (13.2%) and 1 patient (2.6%) died of grade 5 cytomegalovirus enterocolitis during follow-up.",
    ],
    whatItMeans: "Bendamustine plus rituximab produced high response rates in older transplant-ineligible Japanese patients with relapsed DLBCL, particularly in late relapse and lower-risk disease, but carried heavy haematologic toxicity, lymphopenia and opportunistic infection risk requiring close monitoring.",
    caveats: [
      "This was a small (n = 38), single-arm Japanese study with no randomised comparator arm; all enrolled treated patients had relapsed rather than primary refractory DLBCL.",
      "Forty-seven patients gave informed consent, 9 were excluded before dosing, and 38 received treatment; 27 of 38 (71.1%) discontinued bendamustine plus rituximab early (17 for adverse events including 13 for grade 3 to 5 adverse events).",
      "Median follow-up was short for progression-free survival and duration of response (7.8 months) with non-estimable upper confidence bounds for all time-to-event medians.",
    ],
  },
];

function trial(id: string, nct: string, pmcid: string, paper: string, status: TrialInput["status"] = "completed") {
  return {
    id, nct, kind: "trial", phase: "3", status, asOf, keyPapers: [paper],
    links: [registry(nct), article(pmcid)],
  } satisfies Partial<TrialInput>;
}

export const trialsPool631: TrialInput[] = [
  {
    ...trial("nct00699374", "NCT00699374", "PMC8956540", "paper-abuhelwa-sorafenib-hfs-hcc-2022", "completed"),
    name: "NCT00699374 (Sunitinib vs Sorafenib in HCC)", sponsor: "Pfizer",
    enrolled: 542, enrolledBasis: "analysed",
    enrolledNote: "The Abuhelwa et al. 2022 secondary analysis used individual participant data from 542 patients in the sorafenib arm of phase 3 trial NCT00699374 via Project Data Sphere.",
    drugs: ["sorafenib", "sunitinib"], cancers: ["hcc"],
    setting: "Locally advanced or metastatic inoperable hepatocellular carcinoma: sunitinib versus sorafenib",
    tldr: "A phase 3 randomised trial comparing sunitinib with sorafenib in inoperable hepatocellular carcinoma; individual participant data from 542 patients in the sorafenib arm were used to derive a clinical scoring tool for severe hand-foot syndrome.",
    summary: "NCT00699374 was a phase 3 study comparing sunitinib malate versus sorafenib in patients with inoperable hepatocellular carcinoma. In a secondary analysis of 542 sorafenib-treated patients hosted on Project Data Sphere, 116 (21%) developed grade 3 or higher hand-foot syndrome, and a three-variable score (sex, haemoglobin and bilirubin) stratified 365-day risk from 14% to 40%.",
    result: "In the sorafenib arm secondary analysis (n = 542), grade 3 or higher hand-foot syndrome occurred in 116 patients (21%), with 365-day predicted risk of 40%, 27% and 14% in high-, intermediate- and low-risk groups (c-statistic 0.63).",
  },
  {
    ...trial("nct03372837", "NCT03372837", "PMC8993776", "paper-murayama-br-rrdlbcl-ann-hematol-2022", "completed"),
    name: "SyB L-0501 (Bendamustine) + Rituximab in rrDLBCL (Japan Phase 3)", sponsor: "SymBio Pharmaceuticals",
    enrolled: 38, enrolledBasis: "treated",
    enrolledNote: "47 patients provided informed consent; 9 were excluded before dosing and 38 received bendamustine plus rituximab in NCT03372837 (with long-term survival follow-up in NCT04354402).",
    drugs: ["bendamustine", "rituximab"], cancers: ["dlbcl"],
    setting: "Transplant-ineligible relapsed or refractory diffuse large B-cell lymphoma in Japan: single-arm bendamustine plus rituximab",
    tldr: "A Japanese single-arm phase 3 study of bendamustine plus rituximab in 38 transplant-ineligible patients with relapsed DLBCL, achieving a 76.3% overall response rate and 29.2-month median overall survival with universal grade 3 or higher haematologic toxicity.",
    summary: "NCT03372837 (with long-term survival survey NCT04354402) evaluated up to 6 cycles of rituximab 375 mg/m^2 plus bendamustine 120 mg/m^2/day (days 2 and 3) every 21 days in 38 autologous stem cell transplantation-ineligible Japanese patients with relapsed DLBCL and up to two prior chemotherapy regimens.",
    result: "Overall response rate was 76.3% (29 of 38; complete response 47.4%), median progression-free survival was 11.9 months, and median overall survival was 29.2 months; grade 3 or higher adverse events occurred in all 38 patients (100.0%).",
  },
];
