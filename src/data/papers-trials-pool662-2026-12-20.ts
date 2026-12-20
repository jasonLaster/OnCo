import type { PaperInput } from "@/lib/schema";

export const papersPool662: PaperInput[] = [
  {
    id: "paper-tourmaline-mm2-ixazomib-rd-myeloma",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Oral ixazomib, lenalidomide, and dexamethasone for transplant-ineligible patients with newly diagnosed multiple myeloma",
    journal: "Blood",
    authors: "Facon T, Venner CP, Bahlis NJ, Offner F, et al.",
    year: 2021,
    pmid: "33763699",
    doi: "10.1182/blood.2020008787",
    paperType: "rct",
    studyRole: "primary-report",
    participants: 705,
    cancers: ["multiple-myeloma"],
    drugs: ["ixazomib", "lenalidomide", "dexamethasone"],
    trials: [],
    registrations: [
      {
        id: "NCT01850524",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT01850524",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8462404/",
      },
    ],
    tldr: "In the phase 3 TOURMALINE-MM2 trial in transplant-ineligible newly diagnosed multiple myeloma, adding oral ixazomib to lenalidomide and dexamethasone did not reach statistical significance for progression-free survival (35.3 versus 21.8 months; hazard ratio 0.830, 95% CI 0.676 to 1.018; P = 0.073).",
    summary:
      "TOURMALINE-MM2 was a double-blind, placebo-controlled phase 3 trial that randomly assigned 705 transplant-ineligible adults with newly diagnosed multiple myeloma to oral ixazomib plus lenalidomide and dexamethasone (n = 351) or placebo plus lenalidomide and dexamethasone (n = 354), with dexamethasone stopped after 18 cycles and reduced-dose maintenance continued until progression or unacceptable toxicity.",
    whatItMeans:
      "Although median progression-free survival was numerically longer and complete response rates were higher with ixazomib-Rd, the trial did not meet its primary progression-free survival endpoint, overall survival showed no difference (hazard ratio 0.998), and grade 3 or higher adverse events and regimen discontinuations were more frequent with ixazomib-Rd.",
    caveats: [
      "The primary progression-free survival endpoint did not reach the prespecified two-sided alpha threshold of 0.04 (P = 0.073), so sequential formal testing of overall survival, complete response rate, and pain response stopped and all secondary and subgroup P values are non-inferential.",
      "The safety population (354 ixazomib-Rd, 349 placebo-Rd) differed slightly from the intention-to-treat population (351 ixazomib-Rd, 354 placebo-Rd), and overall survival remained immature with median not reached in either arm at approximately 58 months median follow-up.",
      "This extraction covers the main article; supplementary tables and figures are outside its scope.",
    ],
    analysisTiming: {
      medianFollowUpMonths: 53.3,
    },
    findings: [
      "Independent review committee-assessed median progression-free survival was 35.3 months with ixazomib-Rd versus 21.8 months with placebo-Rd (hazard ratio 0.830, 95% CI 0.676 to 1.018; P = 0.073; 169 versus 209 events; median follow-up 53.3 and 55.8 months).",
      "Median overall survival was not reached in either arm after approximately 58 months of follow-up (hazard ratio 0.998, 95% CI 0.790 to 1.261; 136 versus 148 deaths).",
      "Complete response rates were 25.6% (90 of 351) versus 14.1% (50 of 354; nominal P < 0.001), grade 3 or higher treatment-emergent adverse events occurred in 88.1% (312 of 354) versus 81.4% (284 of 349), and adverse events leading to full-regimen discontinuation occurred in 35.0% (124 of 354) versus 26.9% (94 of 349).",
    ],
  },
  {
    id: "paper-monaleesa-pam50-intrinsic-subtypes-prat-jco",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Correlative Biomarker Analysis of Intrinsic Subtypes and Efficacy Across the MONALEESA Phase III Studies",
    journal: "Journal of Clinical Oncology",
    authors: "Prat A, Chaudhury A, Solovieff N, Paré L, et al.",
    year: 2021,
    pmid: "33769862",
    doi: "10.1200/JCO.20.02977",
    paperType: "rct",
    studyRole: "biomarker-substudy",
    participants: 1160,
    cancers: ["breast-hr-positive"],
    drugs: ["ribociclib", "letrozole", "fulvestrant", "tamoxifen", "goserelin"],
    trials: [],
    registrations: [
      {
        id: "NCT01958021",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT01958021",
      },
      {
        id: "NCT02422615",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT02422615",
      },
      {
        id: "NCT02278120",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT02278120",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8196091/",
      },
      {
        label: "JCO Erratum (2021, PMID 34706213)",
        url: "https://doi.org/10.1200/JCO.21.02277",
      },
      {
        label: "JCO Erratum (2023, PMID 36827621)",
        url: "https://doi.org/10.1200/JCO.23.00175",
      },
    ],
    tldr: "In a retrospective PAM50 biomarker analysis of 1,160 tumours pooled from MONALEESA-2, -3, and -7, ribociclib plus endocrine therapy was associated with longer progression-free survival across luminal A, luminal B, HER2-enriched, and normal-like subtypes, whereas the small basal-like subgroup (n = 30) showed no clear benefit (hazard ratio 1.15, 95% CI 0.46 to 2.83).",
    summary:
      "This retrospective exploratory analysis profiled 1,160 archived tumour samples (672 ribociclib, 488 placebo) across three phase 3 trials (MONALEESA-2, MONALEESA-3, and MONALEESA-7) in hormone receptor-positive, HER2-negative advanced breast cancer using PAM50 gene expression to evaluate prognostic and predictive associations with progression-free survival and objective response.",
    whatItMeans:
      "PAM50 intrinsic subtype was independently associated with prognosis and showed a nominal treatment-by-subtype interaction (P = 0.045), with the largest relative progression-free survival reduction in HER2-enriched tumours and no evidence of benefit in the 30 basal-like tumours; prospective validation is needed.",
    caveats: [
      "This is a retrospective, exploratory pooled biomarker analysis across three trials with different endocrine partners and menopausal populations; all P values are descriptive and unadjusted for multiplicity.",
      "Two published Journal of Clinical Oncology errata (PMID 34706213, DOI 10.1200/JCO.21.02277; and PMID 36827621, DOI 10.1200/JCO.23.00175) updated text, tables, and figures; full text of those errata was not available in PMC XML to verify directly, so extracted values reflect the PMC8196091 XML prose.",
      "Tables 1 and 2 are empty in the PMC8196091 XML, so only prose-reported estimates are extracted; the basal-like subgroup was small (n = 30) with a wide confidence interval.",
    ],
    findings: [
      "Compared with placebo plus endocrine therapy, ribociclib was associated with progression-free survival hazard ratios of 0.39 (95% CI 0.25 to 0.60; P < 0.001) in HER2-enriched (n = 147), 0.52 (95% CI 0.38 to 0.72; P < 0.001) in luminal B (n = 278), 0.63 (95% CI 0.49 to 0.83; P < 0.001) in luminal A (n = 542), and 0.47 (95% CI 0.30 to 0.72; P < 0.001) in normal-like (n = 163) subtypes.",
      "In the basal-like subgroup (n = 30), the progression-free survival hazard ratio was 1.15 (95% CI 0.46 to 2.83; P = 0.77); the PAM50-by-treatment interaction P value was 0.045.",
      "Objective response rates were higher with ribociclib in HER2-enriched (40.0% versus 9.6%; P < 0.001) and luminal B (51.9% versus 29.8%; P < 0.001) subtypes.",
    ],
  },
  {
    id: "paper-imscin001-part1-sc-atezolizumab-nsclc",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Results of a Dose-Finding Phase 1b Study of Subcutaneous Atezolizumab in Patients With Locally Advanced or Metastatic Non-Small Cell Lung Cancer",
    journal: "Clinical Pharmacology in Drug Development",
    authors: "Felip E, Burotto M, Zvirbule Z, Herraez-Baranda LA, et al.",
    year: 2021,
    pmid: "33788415",
    doi: "10.1002/cpdd.936",
    paperType: "nonrandomized-trial",
    studyRole: "primary-report",
    participants: 67,
    cancers: ["nsclc"],
    drugs: ["atezolizumab"],
    trials: [],
    registrations: [
      {
        id: "NCT03735121",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT03735121",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8518371/",
      },
    ],
    tldr: "In Part 1 of IMscin001 (n = 67), subcutaneous atezolizumab coformulated with hyaluronidase achieved cycle 1 trough concentrations comparable to intravenous dosing when injected into the thigh, with grade 3 or 4 adverse events in 20.9% of patients and treatment-related grade 3 or 4 events in 11.9%.",
    summary:
      "IMscin001 Part 1 was a global, open-label, phase 1b dose-finding study in 67 immunotherapy-naive patients with platinum-pretreated locally advanced or metastatic non-small-cell lung cancer across three subcutaneous atezolizumab dosing cohorts (1800 mg thigh once, 1200 mg thigh every 2 weeks for 3 cycles, or 1800 mg abdomen then thigh every 3 weeks for 3 cycles), followed by intravenous atezolizumab 1200 mg every 3 weeks.",
    whatItMeans:
      "Subcutaneous thigh administration produced higher exposure than abdominal injection and supported selecting subcutaneous atezolizumab 1875 mg every 3 weeks for the phase 3 Part 2 study, with mostly grade 1 injection-site reactions and no new safety signals.",
    caveats: [
      "IMscin001 Part 1 was a small, open-label, non-comparative phase 1b pharmacokinetic and safety study (N = 67; 57 evaluable for noncompartmental PK) with no randomised control arm and no efficacy endpoints reported.",
      "All cohorts transitioned to intravenous atezolizumab 1200 mg every 3 weeks after cycles 1 to 3 of subcutaneous dosing, so overall safety counts reflect both subcutaneous and subsequent intravenous exposure.",
      "This extraction covers the main article; supplementary tables are outside its scope.",
    ],
    findings: [
      "Cycle 1 geometric mean serum trough concentrations were 121 ug/mL (CV 42.8%; n = 13) for 1800 mg thigh, 83.2 ug/mL (CV 43.1%; n = 14) for 1200 mg thigh every 2 weeks, and 97.3 ug/mL (CV 43.0%; n = 30) for 1800 mg abdomen.",
      "Across all 67 safety-evaluable patients, 14 (20.9%) experienced grade 3 or 4 adverse events, 8 (11.9%) had treatment-related grade 3 or 4 adverse events, and 4 (6.0%) had grade 5 adverse events (none treatment-related).",
      "Three patients (0 in cohort 1, 1 of 15 [6.7%] in cohort 2, 2 of 39 [5.1%] in cohort 3) discontinued atezolizumab due to an adverse event, including 1 (1.5%) during subcutaneous administration.",
    ],
  },
  {
    id: "paper-rationale-307-tislelizumab-sq-nsclc",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Tislelizumab Plus Chemotherapy vs Chemotherapy Alone as First-line Treatment for Advanced Squamous Non-Small-Cell Lung Cancer",
    journal: "JAMA Oncology",
    authors: "Wang J, Lu S, Yu X, Hu Y, et al.",
    year: 2021,
    pmid: "33792623",
    doi: "10.1001/jamaoncol.2021.0366",
    paperType: "rct",
    studyRole: "primary-report",
    participants: 360,
    cancers: ["nsclc"],
    drugs: ["tislelizumab", "paclitaxel", "nab-paclitaxel", "carboplatin"],
    trials: [],
    registrations: [
      {
        id: "NCT03594747",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT03594747",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8017481/",
      },
    ],
    tldr: "In the phase 3 RATIONALE 307 trial in first-line advanced squamous non-small-cell lung cancer, adding tislelizumab to paclitaxel plus carboplatin (hazard ratio 0.524) or nab-paclitaxel plus carboplatin (hazard ratio 0.478) significantly prolonged progression-free survival compared with chemotherapy alone.",
    summary:
      "RATIONALE 307 was an open-label phase 3 randomised trial conducted at 46 sites in China that assigned 360 patients with untreated stage IIIB or IV squamous non-small-cell lung cancer (1:1:1) to tislelizumab plus paclitaxel and carboplatin (arm A, n = 120), tislelizumab plus nab-paclitaxel and carboplatin (arm B, n = 119), or paclitaxel and carboplatin alone (arm C, n = 121); 355 received treatment.",
    whatItMeans:
      "Both tislelizumab-chemotherapy combinations improved independent review committee-assessed progression-free survival and objective response rates across PD-L1 strata, while overall survival remained immature at 8.6 months median follow-up and serious adverse events and discontinuations were higher with combination therapy, particularly in the nab-paclitaxel arm.",
    caveats: [
      "The trial was open label, conducted exclusively in China, and allowed crossover from chemotherapy alone to tislelizumab monotherapy upon confirmed progression (54 of 121 patients in arm C crossed over).",
      "Median follow-up was 8.6 months (95% CI 8.1 to 9.0 months), overall survival data were not mature, and primary log-rank P values were one-sided (prespecified boundary 0.01).",
      "While 360 patients were randomised (intention-to-treat), 355 received study treatment (safety set: 120 arm A, 118 arm B, 117 arm C). This extraction covers the main article; supplementary tables and figures are outside its scope.",
    ],
    analysisTiming: {
      medianFollowUpMonths: 8.6,
    },
    findings: [
      "Median independent review committee-assessed progression-free survival was 7.6 months in arm A (95% CI 6.0 to 9.8) and 7.6 months in arm B (95% CI 5.8 to 11.0) versus 5.5 months in arm C (95% CI 4.2 to 5.7), with stratified hazard ratios of 0.524 (95% CI 0.370 to 0.742; one-sided P < 0.001) for arm A versus C and 0.478 (95% CI 0.336 to 0.679; one-sided P < 0.001) for arm B versus C.",
      "Confirmed objective response rates were 73% (arm A; 95% CI 63.6 to 80.3) and 75% (arm B; 95% CI 66.0 to 82.3) versus 50% (arm C; 95% CI 40.4 to 58.8).",
      "Grade 3 or higher treatment-related adverse events occurred in 85.8% (103 of 120), 83.9% (99 of 118), and 80.3% (94 of 117) of patients in arms A, B, and C, and adverse events leading to discontinuation of any treatment occurred in 12.5% (15 of 120), 29.7% (35 of 118), and 15.4% (18 of 117).",
    ],
  },
];
