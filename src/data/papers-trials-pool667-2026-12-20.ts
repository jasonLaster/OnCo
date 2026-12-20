import type { PaperInput, TrialInput } from "@/lib/schema";

export const trialsPool667: TrialInput[] = [
  {
    asOf: "2026-12-20",
    cancers: ["multiple-myeloma"],
    drugs: ["selinexor", "bortezomib", "dexamethasone"],
    tldr: "Phase 3 trial comparing once-weekly selinexor plus bortezomib and dexamethasone against twice-weekly bortezomib and dexamethasone in multiple myeloma after one to three prior regimens.",
    summary: "BOSTON randomly assigned 402 adults with previously treated multiple myeloma after one to three prior regimens to once-weekly oral selinexor plus subcutaneous bortezomib and dexamethasone (XVd) or twice-weekly bortezomib and dexamethasone (Vd). Patients on Vd with confirmed progression could cross over to a selinexor-containing regimen. In prespecified cytogenetic risk subgroup analyses, XVd was associated with higher overall response rates and longer progression-free survival in standard-risk disease, with a similar direction of effect in high-risk cytogenetics and lower rates of grade 2 or higher peripheral neuropathy.",
    links: [
      { label: "Full text (cytogenetics analysis)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8457116/" },
      { label: "ClinicalTrials.gov (NCT03110562)", url: "https://clinicaltrials.gov/study/NCT03110562" }
    ],
    id: "boston",
    name: "BOSTON",
    kind: "trial",
    phase: "3",
    setting: "Previously treated multiple myeloma after one to three prior regimens",
    nct: "NCT03110562",
    keyPapers: ["paper-richard-boston-cytogenetics-2021"],
    allocation: { method: "randomized", masking: "open-label", ratio: "1:1" },
    arms: [
      { name: "Selinexor, bortezomib, and dexamethasone (XVd)", role: "experimental", n: 195 },
      { name: "Bortezomib and dexamethasone (Vd)", role: "active-comparator", n: 207 }
    ]
  },
  {
    asOf: "2026-12-20",
    cancers: ["multiple-myeloma"],
    drugs: ["daratumumab", "bortezomib", "melphalan", "prednisone"],
    tldr: "Phase 3 trial comparing daratumumab plus bortezomib, melphalan, and prednisone against bortezomib, melphalan, and prednisone in transplant-ineligible newly diagnosed multiple myeloma.",
    summary: "ALCYONE randomly assigned 706 adults with newly diagnosed multiple myeloma ineligible for autologous stem cell transplantation to daratumumab plus bortezomib, melphalan, and prednisone (D-VMP) or bortezomib, melphalan, and prednisone (VMP). Health-related quality of life analyses over the first 36 months showed early improvements in global health status and visual analog scale scores in both arms, with statistically significant between-group differences favoring D-VMP at month 3.",
    links: [
      { label: "Full text (HRQoL analysis)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8170980/" },
      { label: "ClinicalTrials.gov (NCT02195479)", url: "https://clinicaltrials.gov/study/NCT02195479" }
    ],
    id: "alcyone",
    name: "ALCYONE",
    kind: "trial",
    phase: "3",
    setting: "Transplant-ineligible newly diagnosed multiple myeloma",
    nct: "NCT02195479",
    keyPapers: ["paper-knop-alcyone-hrqol-2021", "paper-san-miguel-maia-alcyone-mrd-2022"],
    allocation: { method: "randomized", masking: "open-label", ratio: "1:1" },
    arms: [
      { name: "Daratumumab plus bortezomib, melphalan, and prednisone (D-VMP)", role: "experimental", n: 350 },
      { name: "Bortezomib, melphalan, and prednisone (VMP)", role: "active-comparator", n: 356 }
    ]
  }
];

export const papersPool667: PaperInput[] = [
  {
    kind: "paper",
    id: "paper-rugo-paloma3-prognostic-2021",
    asOf: "2026-12-20",
    name: "Prognostic Factors for Overall Survival in Patients with Hormone Receptor-Positive Advanced Breast Cancer: Analyses From PALOMA-3",
    authors: "Rugo HS, Cristofanilli M, Loibl S, Harbeck N, DeMichele A, Iwata H, Park YH, Brufsky A, Theall KP, Huang X, McRoy L, Bananis E, Turner NC",
    journal: "The Oncologist",
    year: 2021,
    pmid: "34037282",
    doi: "10.1002/onco.13833",
    paperType: "rct",
    studyRole: "secondary-analysis",
    participants: 521,
    changedPractice: false,
    tldr: "Post hoc multivariable and subgroup analyses of PALOMA-3 identified endocrine sensitivity, nonvisceral disease, no prior chemotherapy for advanced breast cancer, and ECOG performance status 0 as prognostic for longer overall survival, with larger estimated overall survival differences for palbociclib plus fulvestrant in patients without prior advanced-setting chemotherapy.",
    summary: "This post hoc analysis of the phase 3 PALOMA-3 trial evaluated prognostic factors and subgroup efficacy for overall survival (cutoff April 13, 2018) and progression-free survival (cutoff October 23, 2015) across 521 patients with hormone receptor-positive, HER2-negative advanced breast cancer randomised 2:1 to palbociclib plus fulvestrant (n = 347) or placebo plus fulvestrant (n = 174). In a stepwise multivariable Cox model, sensitivity to prior hormonal therapy (HR 0.591, 95% CI 0.455 to 0.767), nonvisceral disease (HR 0.556, 95% CI 0.436 to 0.709), prior chemotherapy for advanced disease (HR 1.329, 95% CI 1.052 to 1.678), and baseline ECOG performance status 1 or higher (HR 1.439, 95% CI 1.147 to 1.805) were retained alongside treatment (HR 0.808, 95% CI 0.639 to 1.023), with no significant treatment-by-factor interactions. Progression-free survival favoured palbociclib plus fulvestrant across subgroups regardless of prior chemotherapy, visceral involvement, or menopausal status. For overall survival, estimated hazard ratios were 0.75 (95% CI 0.56 to 1.01; median 39.7 versus 29.5 months) without prior advanced-setting chemotherapy (n = 344) and 0.91 (95% CI 0.63 to 1.32; median 25.6 versus 26.2 months) with prior advanced-setting chemotherapy (n = 177).",
    whatItMeans: "In hormone receptor-positive, HER2-negative advanced breast cancer, patients who had not yet received chemotherapy in the advanced setting or who had prior endocrine sensitivity had longer overall survival and larger estimated survival differences with palbociclib plus fulvestrant, although these subgroup analyses are exploratory and PALOMA-3 did not reach statistical significance for overall survival in the overall population.",
    caveats: [
      "PALOMA-3 randomised 521 patients. The report does not give a separate count for the patients included in the multivariable survival model.",
      "All multivariable and subgroup analyses in this report are post hoc and exploratory, without multiplicity adjustment.",
      "In the overall PALOMA-3 population, the previously reported overall survival difference did not meet statistical significance (stratified HR 0.81, 95% CI 0.64 to 1.03, two-sided P = 0.09).",
      "No statistically significant interactions were observed between treatment assignment and any prognostic factor, so subgroup differences should not be interpreted as proven effect modification.",
      "Subgroup hazard ratios in Tables 3 and 4 were unstratified, and several nested subgroups (such as pre- or perimenopausal and nonvisceral subsets) had small sample sizes with wide confidence intervals crossing 1."
    ],
    cohorts: [
      { name: "PALOMA-3 overall randomized population", n: 521, role: "study-cohort" },
      { name: "Without prior chemotherapy for advanced breast cancer", n: 344, role: "study-cohort" },
      { name: "With prior chemotherapy for advanced breast cancer", n: 177, role: "study-cohort" }
    ],
    cancers: ["breast-cancer"],
    drugs: ["palbociclib", "fulvestrant"],
    trials: ["paloma-3"],
    links: [
      { label: "Full text (PMC8342589)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8342589/" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/34037282/" },
      { label: "Journal article", url: "https://doi.org/10.1002/onco.13833" },
      { label: "ClinicalTrials.gov (NCT01942135)", url: "https://clinicaltrials.gov/study/NCT01942135" }
    ],
    registrations: [
      { registry: "ClinicalTrials.gov", id: "NCT01942135", url: "https://clinicaltrials.gov/study/NCT01942135", relation: "parent-trial" }
    ],
    sampleFlow: [
      { stage: "Randomized overall population", n: 521 },
      { stage: "Without prior chemotherapy for advanced breast cancer", n: 344 },
      { stage: "With prior chemotherapy for advanced breast cancer", n: 177 }
    ]
  },
  {
    kind: "paper",
    id: "paper-richard-boston-cytogenetics-2021",
    asOf: "2026-12-20",
    name: "Selinexor, bortezomib, and dexamethasone versus bortezomib and dexamethasone in previously treated multiple myeloma: Outcomes by cytogenetic risk",
    authors: "Richard S, Chari A, Delimpasi S, Simonova M, Spicka I, Pour L, Kriachok I, Dimopoulos MA, Pylypenko H, Auner HW, Leleu X, Usenko G, Hajek R, Benjamin R, Dolai TK, Sinha DK, Venner CP, Garg M, Stevens DA, Quach H, Jagannath S, Moreau P, Levy M, Badros A, Anderson LD, Bahlis NJ, Facon T, Mateos MV, Cavo M, Chang H, Landesman Y, Chai Y, Arazy M, Shah J, Shacham S, Kauffman MG, Grosicki S, Richardson PG",
    journal: "American Journal of Hematology",
    year: 2021,
    pmid: "34062004",
    doi: "10.1002/ajh.26261",
    paperType: "rct",
    studyRole: "secondary-analysis",
    participants: 402,
    changedPractice: false,
    tldr: "In prespecified cytogenetic subgroup analyses of the phase 3 BOSTON trial in previously treated multiple myeloma, once-weekly selinexor plus bortezomib and dexamethasone (XVd) had higher response rates and longer progression-free survival than twice-weekly bortezomib and dexamethasone (Vd) in standard-risk disease, with a similar estimated direction in high-risk disease and less grade 2 or higher peripheral neuropathy.",
    summary: "This prespecified subgroup analysis of BOSTON (NCT03110562) evaluated once-weekly selinexor plus bortezomib and dexamethasone (XVd, n = 195) versus twice-weekly bortezomib and dexamethasone (Vd, n = 207) in 402 patients with multiple myeloma after one to three prior regimens, stratified by central FISH cytogenetic risk: high-risk (n = 141: XVd 70, Vd 71; del[17p], t[4;14], t[14;16], or 4 or more copies of 1q21) and standard-risk (n = 261: XVd 125, Vd 136). In high-risk disease, median progression-free survival was 12.91 versus 8.61 months (HR 0.73, 95% CI 0.47 to 1.14, one-sided P = 0.083) and overall response rate was 78.6% versus 57.7% (OR 2.68, 95% CI 1.28 to 5.62, one-sided P = 0.004). In standard-risk disease, median progression-free survival was 16.62 versus 9.46 months (HR 0.61, 95% CI 0.42 to 0.88, one-sided P = 0.004) and overall response rate was 75.2% versus 64.7% (OR 1.65, 95% CI 0.97 to 2.83, one-sided P = 0.033). Overall survival remained immature (median follow-up around 21 months; high-risk HR 0.87, 95% CI 0.52 to 1.46; standard-risk HR 0.75, 95% CI 0.46 to 1.23). Grade 3 or higher hematologic adverse events and discontinuations for adverse events were more frequent with XVd, whereas grade 2 or higher peripheral neuropathy was less frequent with XVd in both subgroups.",
    whatItMeans: "Adding once-weekly selinexor to bortezomib and dexamethasone increased response rates and progression-free survival estimates across standard-risk and high-risk cytogenetic subgroups of relapsed myeloma while reducing peripheral neuropathy compared with twice-weekly bortezomib, at the cost of more grade 3 or higher hematologic toxicity and treatment discontinuations.",
    caveats: [
      "BOSTON was not powered for cytogenetic subgroup analyses; all reported P values are one-sided and nominal without multiplicity adjustment.",
      "Patients assigned to Vd who developed confirmed progression were permitted to cross over to a selinexor-containing regimen, and overall survival follow-up was limited (median around 21 months).",
      "The abstract prints high-risk progression-free survival P = 0.082 and 95% CI (0.4673, 1.1406), whereas Results and Table 2 print one-sided P = 0.083 and 95% CI 0.47 to 1.14.",
      "The standard-risk group included patients with unknown baseline cytogenetics, and in Table 2 the row labelled >=CR is mutually exclusive with Stringent CR (summing sCR + >=CR + VGPR + PR equals the printed ORR in every arm)."
    ],
    cohorts: [
      { name: "BOSTON intent-to-treat population", n: 402, role: "study-cohort" },
      { name: "High-risk cytogenetics subgroup", n: 141, role: "study-cohort" },
      { name: "Standard-risk cytogenetics subgroup", n: 261, role: "study-cohort" }
    ],
    cancers: ["multiple-myeloma"],
    drugs: ["selinexor", "bortezomib", "dexamethasone"],
    trials: ["boston"],
    links: [
      { label: "Full text (PMC8457116)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8457116/" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/34062004/" },
      { label: "Journal article", url: "https://doi.org/10.1002/ajh.26261" },
      { label: "ClinicalTrials.gov (NCT03110562)", url: "https://clinicaltrials.gov/study/NCT03110562" }
    ],
    registrations: [
      { registry: "ClinicalTrials.gov", id: "NCT03110562", url: "https://clinicaltrials.gov/study/NCT03110562", relation: "parent-trial" }
    ],
    sampleFlow: [
      { stage: "Randomized ITT population", n: 402 },
      { stage: "High-risk cytogenetics (ITT)", n: 141 },
      { stage: "Standard-risk cytogenetics (ITT)", n: 261 },
      { stage: "Safety population (received >=1 dose)", n: 399 }
    ]
  },
  {
    kind: "paper",
    id: "paper-knop-alcyone-hrqol-2021",
    asOf: "2026-12-20",
    name: "Health-related quality of life in patients with newly diagnosed multiple myeloma ineligible for stem cell transplantation: results from the randomized phase III ALCYONE trial",
    authors: "Knop S, Mateos MV, Dimopoulos MA, Suzuki K, Jakubowiak A, Doyen C, Lucio P, Nagy Z, Usenko G, Pour L, Cook M, Grosicki S, Crepaldi A, Liberati AM, Campbell P, Shelekhova T, Yoon SS, Losava G, Fujisaki T, Garg M, Wang J, Wroblewski S, Kudva A, Gries KS, Fastenau J, San-Miguel J, Cavo M",
    journal: "BMC Cancer",
    year: 2021,
    pmid: "34078314",
    doi: "10.1186/s12885-021-08325-2",
    paperType: "rct",
    studyRole: "secondary-analysis",
    participants: 706,
    changedPractice: false,
    tldr: "In the phase 3 ALCYONE trial for transplant-ineligible newly diagnosed multiple myeloma, health-related quality of life improved early and persisted through 36 months with both D-VMP and VMP, with statistically significant between-group differences favoring D-VMP at month 3 on EORTC QLQ-C30 Global Health Status and EQ-5D-5L VAS.",
    summary: "This secondary patient-reported outcome analysis of the open-label phase 3 ALCYONE trial (NCT02195479) evaluated EORTC QLQ-C30 and EQ-5D-5L scores over the first 36 months in 706 transplant-ineligible patients with newly diagnosed multiple myeloma randomised to daratumumab plus bortezomib, melphalan, and prednisone (D-VMP, n = 350) or bortezomib, melphalan, and prednisone (VMP, n = 356). Baseline compliance exceeded 90% in both arms and remained above 76% during follow-up. Using a repeated-measures mixed-effects model, month-3 least squares mean improvement from baseline was larger with D-VMP than VMP for EORTC QLQ-C30 Global Health Status (7.3 versus 3.9; difference 3.4 points, P = 0.0240) and EQ-5D-5L VAS (7 versus 3.8; difference 3.1 points, P = 0.0160), and more D-VMP patients achieved a clinically meaningful improvement of at least 7 points on EQ-5D-5L VAS at month 3 (54.8% versus 41.3%, odds ratio 1.72, P = 0.0025). Between-group differences were not statistically significant at later time points. In pooled-arm exploratory analyses, deeper clinical response and minimal residual disease negativity were associated with longer time to worsening of Global Health Status and pain.",
    whatItMeans: "Adding daratumumab to bortezomib, melphalan, and prednisone did not worsen health-related quality of life in older or transplant-ineligible myeloma patients and produced a modest early advantage at month 3, while both regimens delivered sustained symptom and pain improvements for patients remaining on study.",
    caveats: [
      "ALCYONE was open-label, patient-reported outcomes were exploratory secondary endpoints with no multiplicity adjustment or imputation of missing data, and interim results cover the first 36 months.",
      "Between-group differences at month 3 (3.4 points on GHS and 3.1 points on VAS) were below the prespecified individual-level minimally important difference thresholds (10 points and 7 points), and differences at later time points were not statistically significant.",
      "Time-to-worsening comparisons by clinical response depth and minimal residual disease status (Table 3) pool both treatment arms and group patients by post-randomisation outcomes, without reporting subgroup sample sizes.",
      "Table 3 contains printed reporting anomalies that were not silently altered: constipation (s)CR versus VGPR/PR prints an impossible P value of 1.127, physical functioning SD versus VGPR/PR prints 95% CI 0.05 to 2.45 with P = 0.031, and fatigue MRD-negative versus MRD-positive prints HR 0.98 (95% CI 0.74 to 1.29) with P = 0.023."
    ],
    cohorts: [
      { name: "ALCYONE intent-to-treat population", n: 706, role: "study-cohort" }
    ],
    cancers: ["multiple-myeloma"],
    drugs: ["daratumumab", "bortezomib", "melphalan", "prednisone"],
    trials: ["alcyone"],
    links: [
      { label: "Full text (PMC8170980)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8170980/" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/34078314/" },
      { label: "Journal article", url: "https://doi.org/10.1186/s12885-021-08325-2" },
      { label: "ClinicalTrials.gov (NCT02195479)", url: "https://clinicaltrials.gov/study/NCT02195479" }
    ],
    registrations: [
      { registry: "ClinicalTrials.gov", id: "NCT02195479", url: "https://clinicaltrials.gov/study/NCT02195479", relation: "parent-trial" }
    ],
    sampleFlow: [
      { stage: "Randomized ITT population", n: 706 }
    ]
  }
];
