import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-20";
const registry = (nct: string) => ({ label: "ClinicalTrials.gov " + nct, url: "https://clinicaltrials.gov/study/" + nct });
const article = (pmcid: string) => ({ label: "PubMed Central", url: "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/" });

function report(id: string, pmid: string, pmcid: string, doi: string, trial: string, nct: string, year: number) {
  return {
    kind: "paper", id, pmid, doi, asOf, year, trials: [trial],
    reading: { version: "published", source: "PubMed Central", pmcid, url: article(pmcid).url, accessed: asOf },
    links: [article(pmcid), registry(nct), { label: "Journal article", url: "https://doi.org/" + doi }],
    registrations: [{ registry: "ClinicalTrials.gov", id: nct, url: registry(nct).url, statedIn: "multiple" }],
  } satisfies Partial<PaperInput>;
}

export const papersPool680: PaperInput[] = [
  {
    ...report("paper-bringhen-emn01-updated-myeloma-2020", "31582542", "PMC7327625", "10.3324/haematol.2019.226407", "trial-emn01", "NCT01093196", 2020),
    name: "EMN01: updated lenalidomide-based induction and maintenance outcomes in elderly newly diagnosed multiple myeloma",
    journal: "Haematologica", authors: "Bringhen S, D'Agostino M, Paris L, Ballanti S, Pescosta N, et al.",
    paperType: "rct", studyRole: "updated-analysis", participants: 654,
    cancers: ["multiple-myeloma"], drugs: ["lenalidomide", "dexamethasone", "melphalan", "cyclophosphamide", "prednisone"],
    analysisTiming: { dataCutoff: "2017-10-31", medianFollowUpMonths: 71, population: "Surviving patients from enrolment (62 months from randomisation to maintenance)" },
    tldr: "At 71 months of median follow-up in the EMN01 phase 3 trial of 654 transplant-ineligible newly diagnosed multiple myeloma patients, melphalan-prednisone-lenalidomide induction yielded longer progression-free survival than cyclophosphamide-prednisone-lenalidomide without an overall survival difference, and adding prednisone to lenalidomide maintenance did not significantly improve progression-free or overall survival.",
    summary: "EMN01 (NCT01093196) was a multicentre phase 3 trial in 58 Italian and 9 Czech centres that enrolled 662 newly diagnosed transplant-ineligible multiple myeloma patients and randomised 654 evaluable patients (1:1:1) to nine cycles of lenalidomide-dexamethasone (Rd, n = 217), melphalan-prednisone-lenalidomide (MPR, n = 217) or cyclophosphamide-prednisone-lenalidomide (CPR, n = 220), followed by randomisation of 402 patients completing induction to continuous maintenance with lenalidomide plus prednisone (RP, n = 198) or lenalidomide alone (R, n = 204). This updated report (data cut-off 31 October 2017) evaluates long-term induction and maintenance outcomes and presents a post hoc analysis stratified by the International Myeloma Working Group Frailty Score.",
    findings: [
      "After a median follow-up of 71 months from enrolment, median progression-free survival was 22.2 months with MPR versus 18.9 months with CPR (hazard ratio 0.78, 95% CI 0.63 to 0.96; P = 0.02) and 18.6 months with Rd (MPR versus Rd hazard ratio 0.84, 95% CI 0.68 to 1.04; P = 0.11); median overall survival did not differ across arms (65.2, 66.4 and 61.5 months).",
      "In a post hoc frailty analysis, fit patients (n = 284) had longer progression-free survival with MPR than with Rd (hazard ratio 0.72, 95% CI 0.52 to 0.99; P = 0.04) or CPR (hazard ratio 0.72, 95% CI 0.52 to 1.00; P = 0.05), whereas intermediate-fit (n = 205) and frail (n = 165) patients showed no advantage for any regimen.",
      "Among 402 patients randomised to maintenance (median follow-up 62 months from maintenance randomisation), median progression-free survival was 22.2 months with RP versus 18.6 months with R (hazard ratio 0.85, 95% CI 0.68 to 1.06; P = 0.14) and overall survival did not differ (hazard ratio 1.21, 95% CI 0.89 to 1.64; P = 0.22); grade 3 or higher neutropenia was lower with RP than R (10% versus 21%; P = 0.001).",
    ],
    whatItMeans: "In older transplant-ineligible patients with newly diagnosed multiple myeloma, alkylator triplets did not improve overall survival over lenalidomide-dexamethasone in the overall population, and adding prednisone to lenalidomide maintenance did not significantly extend survival despite lower severe neutropenia.",
    caveats: [
      "The frailty subgroup analysis using the International Myeloma Working Group Frailty Score was post hoc and not powered for formal interaction testing across the three induction arms.",
      "After the first 120 patients, the CPR induction dose was amended upward for patients aged 65 to 75 years because of low toxicity in early enrolment.",
      "Tables 1 to 4 in the PubMed Central XML deposit are embedded as images without machine-readable table cells, so structured extraction uses the verified Results prose.",
    ],
  },
  {
    ...report("paper-ilson-tags-gastrectomy-gastric-2020", "31600365", "PMC6802061", "10.1001/jamaoncol.2019.3531", "trial-tags", "NCT02500043", 2020),
    name: "TAGS: trifluridine/tipiracil efficacy and safety in previously treated metastatic gastric cancer by prior gastrectomy",
    journal: "JAMA Oncology", authors: "Ilson DH, Tabernero J, Prokharau A, Arkenau HT, Ghidini M, et al.",
    paperType: "rct", studyRole: "secondary-analysis", participants: 507,
    cancers: ["gastric"], drugs: ["trifluridine-tipiracil"],
    analysisTiming: { dataCutoff: "2018-03-31" },
    tldr: "In a preplanned subgroup analysis of the phase 3 TAGS trial (507 patients with previously treated metastatic gastric or gastro-oesophageal junction cancer), trifluridine/tipiracil was associated with longer overall and progression-free survival than placebo in patients with prior gastrectomy (HR 0.57 and 0.48) and a progression-free survival benefit without prior gastrectomy (OS HR 0.80, PFS HR 0.65), with more grade 3 or higher neutropenia after gastrectomy.",
    summary: "This preplanned subgroup analysis of the global, double-blind, placebo-controlled phase 3 TAGS trial (NCT02500043; 507 randomised patients, data cut-off 31 March 2018) evaluated oral trifluridine/tipiracil plus best supportive care versus placebo plus best supportive care in patients who had undergone prior gastrectomy (n = 221: 147 trifluridine/tipiracil, 74 placebo) and those who had not (n = 286: 190 trifluridine/tipiracil, 96 placebo). The subanalysis was not powered for statistical significance and reported hazard ratios with 95% confidence intervals without formal p values or interaction tests.",
    findings: [
      "In the prior gastrectomy subgroup (n = 221), median overall survival was 6.0 versus 3.4 months (hazard ratio 0.57, 95% CI 0.41 to 0.79) and median progression-free survival was 2.2 versus 1.8 months (hazard ratio 0.48, 95% CI 0.35 to 0.65).",
      "In the no prior gastrectomy subgroup (n = 286), median overall survival was 5.6 versus 3.8 months (hazard ratio 0.80, 95% CI 0.60 to 1.06) and median progression-free survival was 1.9 versus 1.8 months (hazard ratio 0.65, 95% CI 0.49 to 0.85).",
      "Among trifluridine/tipiracil-treated patients, grade 3 or higher neutropenia occurred in 64 of 145 (44.1%) with prior gastrectomy versus 50 of 190 (26.3%) without prior gastrectomy, while treatment discontinuation due to adverse events occurred in 15 of 145 (10.3%) versus 28 of 190 (14.7%).",
    ],
    whatItMeans: "Prior gastrectomy did not diminish the clinical activity of oral trifluridine/tipiracil in heavily pretreated metastatic gastric or gastro-oesophageal junction cancer, though haematologic toxicity and dose modifications were more frequent after gastrectomy and required closer monitoring.",
    caveats: [
      "Although preplanned, the gastrectomy subgroup analyses were not powered for inferential testing, did not adjust for multiplicity, and did not report p values or formal interaction tests.",
      "Baseline characteristics differed between gastrectomy and no-gastrectomy subgroups, including fewer patients with three or more metastatic sites (42.5% versus 65.0%) and more prior neoadjuvant or adjuvant regimens (52.5% versus 1.4%) after gastrectomy.",
      "Pharmacokinetic parameters were not measured, and time-to-event origins are referenced to the protocol supplement rather than defined in the main text.",
    ],
  },
  {
    ...report("paper-tomita-checkmate-214-japanese-rcc-2020", "31633185", "PMC6978670", "10.1093/jjco/hyz132", "checkmate-214", "NCT02231749", 2020),
    name: "CheckMate 214: extended follow-up of nivolumab plus ipilimumab versus sunitinib in Japanese patients with advanced renal cell carcinoma",
    journal: "Japanese Journal of Clinical Oncology", authors: "Tomita Y, Kondo T, Kimura G, Inoue T, Wakumoto Y, et al.",
    paperType: "rct", studyRole: "secondary-analysis", participants: 72,
    cancers: ["rcc", "clear-cell-rcc"], drugs: ["nivolumab", "ipilimumab", "sunitinib"],
    analysisTiming: { medianFollowUpMonths: 32.4, spread: { type: "range", lower: 0, upper: 44 }, population: "All treated Japanese patients in CheckMate 214 (minimum follow-up 30 months)" },
    tldr: "With 30 months minimum follow-up among 72 Japanese patients in CheckMate 214 (60 IMDC intermediate/poor-risk), nivolumab plus ipilimumab showed wide confidence intervals crossing no effect for overall survival (HR 0.56 in intermediate/poor-risk) and progression-free survival (HR 1.17), with fewer grade 3 to 4 treatment-related adverse events than sunitinib (58% versus 91%).",
    summary: "This exploratory regional subgroup analysis of the phase 3 CheckMate 214 trial (NCT02231749) reports efficacy and safety with a minimum of 30 months of follow-up (median 32.4 months) in 72 Japanese patients with previously untreated advanced clear-cell renal cell carcinoma randomised to nivolumab plus ipilimumab (n = 38; 31 IMDC intermediate/poor-risk) or sunitinib (n = 34; 29 IMDC intermediate/poor-risk). Progression and objective response were assessed per investigator rather than independent radiology review in this extended follow-up.",
    findings: [
      "In Japanese IMDC intermediate/poor-risk patients (31 nivolumab plus ipilimumab, 29 sunitinib), the overall survival hazard ratio was 0.56 (95% CI 0.19 to 1.59; P = 0.2670) with 24-month overall survival of 84% versus 76%, and the investigator-assessed progression-free survival hazard ratio was 1.17 (95% CI 0.62 to 2.20; P = 0.6220).",
      "Investigator-assessed confirmed objective response rate in Japanese IMDC intermediate/poor-risk patients was 12 of 31 (39%) with nivolumab plus ipilimumab versus 9 of 29 (31%) with sunitinib (P = 0.6968), including 2 (6%) versus 1 (3%) complete responses.",
      "In the Japanese intent-to-treat safety population (38 versus 34 patients), grade 3 to 4 treatment-related adverse events occurred in 22 of 38 (58%) with nivolumab plus ipilimumab versus 31 of 34 (91%) with sunitinib, while treatment-related discontinuations occurred in 12 of 38 (32%) versus 8 of 34 (24%); one treatment-related death (haemophagocytic syndrome) occurred with nivolumab plus ipilimumab.",
    ],
    whatItMeans: "In this small Japanese subgroup of CheckMate 214, safety findings favoured nivolumab plus ipilimumab for grade 3 to 4 treatment-related adverse events, while small sample sizes produced wide survival and response intervals that cannot establish subgroup-specific differences on their own.",
    caveats: [
      "CheckMate 214 was not powered for the Japanese subgroup (72 intent-to-treat and 60 IMDC intermediate/poor-risk patients), resulting in wide confidence intervals and baseline imbalances in poor-risk status, liver metastases and prior nephrectomy.",
      "Objective response and progression-free survival in this extended follow-up were assessed by investigators rather than independent central radiology review.",
      "Subsequent systemic therapy was received by 55% of nivolumab plus ipilimumab patients and 59% of sunitinib patients, including subsequent nivolumab in 29% of the sunitinib arm.",
    ],
  },
  {
    ...report("paper-elsayed-plsc6-pediatric-aml-2020", "31645648", "PMC7135934", "10.1038/s41375-019-0604-8", "nct00136084", "NCT00136084", 2020),
    name: "pLSC6: a six-gene leukemic stem cell score for risk stratification in pediatric acute myeloid leukaemia",
    journal: "Leukemia", authors: "Elsayed AH, Rafiee R, Cao X, Raimondi S, Downing JR, et al.",
    paperType: "translational", studyRole: "biomarker-substudy", participants: 368,
    cancers: ["aml"], drugs: ["cytarabine", "daunorubicin", "etoposide"],
    links: [
      article("PMC7135934"),
      registry("NCT00136084"),
      registry("NCT00372593"),
      registry("NCT00070174"),
      { label: "Journal article", url: "https://doi.org/10.1038/s41375-019-0604-8" },
      { label: "Correction (Leukemia 2020, PMID 32300185)", url: "https://doi.org/10.1038/s41375-020-0822-0" },
    ],
    registrations: [
      { registry: "ClinicalTrials.gov", id: "NCT00136084", url: registry("NCT00136084").url, statedIn: "multiple" },
      { registry: "ClinicalTrials.gov", id: "NCT00372593", url: registry("NCT00372593").url, statedIn: "methods" },
      { registry: "ClinicalTrials.gov", id: "NCT00070174", url: registry("NCT00070174").url, statedIn: "methods" },
    ],
    tldr: "A six-gene pediatric leukemic stem cell expression score (pLSC6) developed in 163 AML02 patients and validated in 205 TARGET pediatric AML patients strongly predicted inferior event-free and overall survival independently of induction 1 minimal residual disease and molecular risk group.",
    summary: "Using LASSO Cox regression with leave-10%-out cross-validation on diagnostic bone marrow U133A microarray data from 163 pediatric patients in the AML02 trial (NCT00136084), Elsayed and colleagues derived a six-gene leukemic stem cell score (pLSC6: DNMT3B, GPR56, CD34, SOCS2, SPINK2 and FAM30A) and validated it using diagnostic RNA-seq data from 205 pediatric AML patients in the TARGET database (Children's Oncology Group protocols AAML0531 and AAML03P1). Recursive partitioning dichotomised each cohort into low-pLSC6 (60%) and high-pLSC6 (40%) groups.",
    findings: [
      "In the AML02 discovery cohort (n = 163), five-year event-free survival was 78.3% (95% CI 70.5 to 86.9) with low pLSC6 (n = 97) versus 34.5% (95% CI 24.7 to 48.2) with high pLSC6 (n = 66; hazard ratio 4.14, 95% CI 2.46 to 6.98; P < 0.0001), and overall survival hazard ratio was 5.18 (95% CI 2.67 to 10.1; P < 0.0001).",
      "In the TARGET validation cohort (n = 205), five-year event-free survival was 49.2% (95% CI 41.1 to 58.9) with low pLSC6 (n = 126) versus 13.7% (95% CI 7.85 to 23.95) with high pLSC6 (n = 79; hazard ratio 2.86, 95% CI 2.02 to 4.04; P < 0.0001), and overall survival hazard ratio was 2.81 (95% CI 1.85 to 4.28; P < 0.0001).",
      "High pLSC6 remained independently associated with worse event-free and overall survival after adjusting for induction 1 minimal residual disease in both AML02 (EFS HR 2.67, OS HR 3.31) and TARGET (EFS HR 2.38, OS HR 2.72); in non-randomised transplant comparisons, transplant was associated with better EFS in low-pLSC6 patients (TARGET HR 0.14, P = 0.002; AML02 HR 0.18, P = 0.12) but not in high-pLSC6 patients (AML02 HR 1.22; TARGET HR 1.08).",
    ],
    whatItMeans: "The pLSC6 expression signature identifies a high-risk subset of pediatric AML patients who experience poor outcomes even within standard-risk or MRD-negative groups, though prospective assay standardisation and clinical validation are required before using it to guide transplant referral.",
    caveats: [
      "The TARGET validation cohort (n = 205) was enriched for patients with poor outcomes and used RNA-seq rather than the Affymetrix U133A microarray platform used in AML02, requiring separate recursive-partitioning cut-offs.",
      "Comparisons of stem-cell transplant versus chemotherapy alone within pLSC6 strata were non-randomised observational analyses subject to confounding by indication and immortal-time bias.",
      "Methods prints the AAML03P1 registration as NCT0070174 (missing a leading zero); the verified ClinicalTrials.gov identifier is NCT00070174.",
      "A published correction (Leukemia 2020;34:2821, PMID 32300185, doi:10.1038/s41375-020-0822-0) amended a Discussion sentence to clarify that pLSC6 shared five genes (DNMT3B, GPR56, CD34, FAM30A and SOCS2) with LSC17 and added one new gene (SPINK2), rather than four shared and two new.",
    ],
  },
];

export const trialsPool680: TrialInput[] = [
  {
    id: "trial-emn01",
    nct: "NCT01093196",
    kind: "trial",
    name: "EMN01",
    phase: "3",
    status: "completed",
    yearReported: 2020,
    sponsor: "European Myeloma Network",
    enrolled: 662,
    enrolledBasis: "registered",
    enrolledNote: "662 transplant-ineligible newly diagnosed multiple myeloma patients were enrolled; 654 evaluable patients were randomised 1:1:1 to Rd (217), MPR (217) or CPR (220) induction, and 402 were subsequently randomised to RP (198) or R (204) maintenance.",
    drugs: ["lenalidomide", "dexamethasone", "melphalan", "cyclophosphamide", "prednisone"],
    cancers: ["multiple-myeloma"],
    setting: "Newly diagnosed transplant-ineligible multiple myeloma: nine cycles of lenalidomide-dexamethasone (Rd) versus melphalan-prednisone-lenalidomide (MPR) versus cyclophosphamide-prednisone-lenalidomide (CPR) induction, followed by continuous lenalidomide-prednisone (RP) versus lenalidomide (R) maintenance",
    asOf,
    keyPapers: ["paper-bringhen-emn01-updated-myeloma-2020"],
    links: [registry("NCT01093196"), article("PMC7327625")],
    tldr: "Phase 3 European Myeloma Network trial comparing lenalidomide-dexamethasone doublet with melphalan or cyclophosphamide lenalidomide triplets for induction, followed by lenalidomide with or without prednisone maintenance in elderly transplant-ineligible multiple myeloma.",
    summary: "EMN01 (NCT01093196) enrolled 662 elderly or comorbidity-ineligible patients with newly diagnosed multiple myeloma across 58 Italian and 9 Czech centres (654 randomised to induction; 402 randomised to maintenance). Updated 71-month follow-up showed no overall survival difference among the three induction regimens and no significant progression-free or overall survival benefit from adding prednisone to lenalidomide maintenance.",
  },
];
