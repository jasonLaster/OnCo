import type { PaperInput, TrialInput } from "@/lib/schema";

export const trialsPool649: TrialInput[] = [
  {
    asOf: "2026-12-20",
    cancers: ["prostate"],
    drugs: ["ipatasertib", "abiraterone", "prednisone"],
    tldr: "Phase 3 trial testing ipatasertib added to abiraterone and prednisone or prednisolone in previously untreated metastatic castration-resistant prostate cancer.",
    summary: "IPATential150 randomly assigned men with asymptomatic or mildly symptomatic, previously untreated metastatic castration-resistant prostate cancer to ipatasertib or placebo, each with abiraterone and prednisone or prednisolone. The exposure-response analysis evaluated radiographic progression-free survival and selected adverse events across 1,101 participants, including 521 with PTEN-loss tumours.",
    links: [
      { label: "Full report", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9637074/" },
      { label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT03072238" }
    ],
    id: "ipatential150",
    name: "IPATential150",
    kind: "trial",
    phase: "3",
    setting: "First-line metastatic castration-resistant prostate cancer",
    nct: "NCT03072238",
    keyPapers: ["paper-ipatential150-exposure-response"],
    allocation: { method: "randomized", masking: "double-blind", ratio: "1:1" },
    arms: [
      { name: "Ipatasertib plus abiraterone and prednisone or prednisolone", role: "experimental", n: 547 },
      { name: "Placebo plus abiraterone and prednisone or prednisolone", role: "placebo-comparator", n: 554 }
    ]
  },
  {
    asOf: "2026-12-20",
    cancers: ["colorectal"],
    drugs: ["oxaliplatin"],
    tldr: "Phase 3 trial of calmangafodipir versus placebo during adjuvant oxaliplatin chemotherapy for colorectal cancer; stopped early for hypersensitivity reactions and failed to prevent neuropathy.",
    summary: "POLAR-A randomly assigned patients with resected stage II or III colorectal cancer receiving adjuvant mFOLFOX6 to calmangafodipir or placebo to prevent oxaliplatin-induced peripheral neuropathy. Both POLAR trials were terminated early because of unexpected serious hypersensitivity reactions, and month-nine moderate-to-severe neuropathy was higher with calmangafodipir than with placebo.",
    links: [
      { label: "Full report", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9678401/" },
      { label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT04034355" }
    ],
    id: "polar-a",
    name: "POLAR-A",
    kind: "trial",
    phase: "3",
    setting: "Adjuvant oxaliplatin-based chemotherapy for stage II or III colorectal cancer",
    nct: "NCT04034355",
    keyPapers: ["paper-polar-a-polar-m-calmangafodipir"],
    allocation: { method: "randomized", masking: "double-blind", ratio: "1:1" },
    arms: [
      { name: "Calmangafodipir 5 μmol/kg plus mFOLFOX6", role: "experimental", n: 147 },
      { name: "Placebo plus mFOLFOX6", role: "placebo-comparator", n: 150 }
    ]
  },
  {
    asOf: "2026-12-20",
    cancers: ["colorectal"],
    drugs: ["oxaliplatin"],
    tldr: "Phase 3 trial of two calmangafodipir doses versus placebo during first-line oxaliplatin chemotherapy for metastatic colorectal cancer; stopped early for hypersensitivity reactions.",
    summary: "POLAR-M randomly assigned patients with unresectable metastatic colorectal cancer starting first-line mFOLFOX6 to calmangafodipir 5 μmol/kg, calmangafodipir 2 μmol/kg, or placebo. The study terminated early after unexpected serious hypersensitivity reactions and did not meet the combined primary neuropathy-prevention endpoint.",
    links: [
      { label: "Full report", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9678401/" },
      { label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT03654729" }
    ],
    id: "polar-m",
    name: "POLAR-M",
    kind: "trial",
    phase: "3",
    setting: "First-line oxaliplatin-based chemotherapy for metastatic colorectal cancer",
    nct: "NCT03654729",
    keyPapers: ["paper-polar-a-polar-m-calmangafodipir"],
    allocation: { method: "randomized", masking: "double-blind", ratio: "1:1:1" },
    arms: [
      { name: "Calmangafodipir 5 μmol/kg plus mFOLFOX6", role: "experimental", n: 93 },
      { name: "Calmangafodipir 2 μmol/kg plus mFOLFOX6", role: "experimental", n: 96 },
      { name: "Placebo plus mFOLFOX6", role: "placebo-comparator", n: 96 }
    ]
  },
  {
    asOf: "2026-12-20",
    cancers: ["nsclc"],
    drugs: ["sintilimab", "docetaxel"],
    tldr: "Open-label phase 3 trial in China showing longer overall survival with sintilimab than with docetaxel after platinum chemotherapy in squamous non-small-cell lung cancer.",
    summary: "ORIENT-3 randomly assigned 290 Chinese patients with stage IIIB, IIIC or IV squamous non-small-cell lung cancer after first-line platinum chemotherapy to sintilimab or docetaxel. In the full analysis set of 280 patients, median overall survival was 11.79 months with sintilimab versus 8.25 months with docetaxel, and grade 3 or higher treatment-related adverse events were less frequent with sintilimab.",
    links: [
      { label: "Full report", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9759762/" },
      { label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT03150875" }
    ],
    id: "orient-3",
    name: "ORIENT-3",
    kind: "trial",
    phase: "3",
    setting: "Second-line advanced or metastatic squamous non-small-cell lung cancer after platinum-based chemotherapy",
    nct: "NCT03150875",
    keyPapers: ["paper-orient-3-sintilimab-sqnsclc"],
    allocation: { method: "randomized", masking: "open-label", ratio: "1:1" },
    arms: [
      { name: "Sintilimab", role: "experimental", n: 145 },
      { name: "Docetaxel", role: "active-comparator", n: 145 }
    ]
  }
];

export const papersPool649: PaperInput[] = [
  {
    asOf: "2026-12-20",
    cancers: ["prostate"],
    drugs: ["ipatasertib", "abiraterone", "prednisone"],
    journals: ["cancer-chemotherapy-and-pharmacology"],
    tldr: "Higher model-predicted ipatasertib exposure was associated with longer radiographic progression-free survival in PTEN-loss tumours and with higher rates of serious adverse events, discontinuations and hyperglycaemia.",
    summary: "Secondary exposure-response analysis of 1,101 men with metastatic castration-resistant prostate cancer in IPATential150 (521 with PTEN-loss tumours). In the reduced Cox model, higher steady-state ipatasertib exposure was associated with lower hazard of radiographic progression or death in PTEN-loss tumours (HR 0.92 per 1000 ng h/mL AUCSS), whereas in the intention-to-treat population ipatasertib treatment itself had HR 0.84 without a separate exposure slope. Higher exposure was associated with increased odds of serious adverse events, treatment discontinuation and grade 2 or higher hyperglycaemia, while treatment assignment was associated with dose reductions, grade 3 or higher diarrhoea and grade 2 or higher rash.",
    links: [
      { label: "Full report", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9637074/" },
      { label: "DOI", url: "https://doi.org/10.1007/s00280-022-04488-2" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/36305957/" },
      { label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT03072238" }
    ],
    id: "paper-ipatential150-exposure-response",
    kind: "paper",
    name: "Characterization of exposure-response relationships of ipatasertib in patients with metastatic castration-resistant prostate cancer in the IPATential150 study",
    journal: "Cancer Chemotherapy and Pharmacology",
    year: 2022,
    pmid: "36305957",
    doi: "10.1007/s00280-022-04488-2",
    authors: "Kotani N, Wilkins JJ, Wade JR, et al.",
    paperType: "rct",
    studyRole: "secondary-analysis",
    trials: ["ipatential150"],
    registrations: [
      { id: "NCT03072238", registry: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT03072238", relation: "primary-study" }
    ],
    whatItMeans: "Only one ipatasertib dose was tested in IPATential150, so exposure-response slopes rely on pharmacokinetic modelling rather than randomised dose levels. Higher exposure correlated with both efficacy in PTEN-loss disease and key toxicities such as hyperglycaemia and discontinuations.",
    findings: [
      "In PTEN-loss mCRPC (n = 521), higher ipatasertib AUCSS was associated with lower radiographic progression-free survival hazard (HR 0.92 per 1000 ng h/mL, 95% CI 0.87 to 0.98; P = 0.011).",
      "Serious adverse events occurred in 39.6% (218) of active-arm patients versus 22.7% (124) of placebo-arm patients, and adverse events leading to discontinuation occurred in 21.1% (116) versus 5.13% (28)."
    ],
    caveats: [
      "Secondary pharmacokinetic exposure-response modelling from a single-dose phase 3 trial; exposure was simulated at nominal 400 mg daily dosing and cannot substitute for randomised dose comparison."
    ],
    participants: 1101,
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC9637074",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9637074/",
      accessed: "2026-12-20"
    }
  },
  {
    asOf: "2026-12-20",
    cancers: ["colorectal"],
    drugs: ["oxaliplatin"],
    journals: ["jnci-cancer-spectrum"],
    tldr: "Both phase 3 POLAR trials stopped early for serious hypersensitivity reactions, and calmangafodipir increased rather than prevented moderate-to-severe oxaliplatin neuropathy at nine months.",
    summary: "POLAR-A (adjuvant stage II or III colorectal cancer, 301 randomised) and POLAR-M (first-line metastatic colorectal cancer, 291 randomised) tested calmangafodipir versus placebo alongside mFOLFOX6 to prevent chemotherapy-induced peripheral neuropathy. Both trials were terminated early after unexpected serious hypersensitivity reactions (12 of 336 with calmangafodipir versus 2 of 246 with placebo). In the combined modified intention-to-treat primary analysis of 351 patients with month-nine data, moderate-to-severe neuropathy was more common with calmangafodipir 5 μmol/kg than with placebo (RR 1.37, 95% CI 1.01 to 1.86; P = 0.045), driven by POLAR-A (RR 1.52).",
    links: [
      { label: "Full report", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9678401/" },
      { label: "DOI", url: "https://doi.org/10.1093/jncics/pkac075" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/36308441/" },
      { label: "ClinicalTrials.gov POLAR-A", url: "https://clinicaltrials.gov/study/NCT04034355" },
      { label: "ClinicalTrials.gov POLAR-M", url: "https://clinicaltrials.gov/study/NCT03654729" }
    ],
    id: "paper-polar-a-polar-m-calmangafodipir",
    kind: "paper",
    name: "Calmangafodipir for Prevention of Oxaliplatin-Induced Peripheral Neuropathy: Two Placebo-Controlled, Randomized Phase 3 Studies (POLAR-A/POLAR-M)",
    journal: "JNCI Cancer Spectrum",
    year: 2022,
    pmid: "36308441",
    doi: "10.1093/jncics/pkac075",
    authors: "Pfeiffer P, Lustberg M, Näsström J, et al.",
    paperType: "rct",
    studyRole: "primary-report",
    trials: ["polar-a", "polar-m"],
    registrations: [
      { id: "NCT04034355", registry: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT04034355", relation: "primary-study" },
      { id: "NCT03654729", registry: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT03654729", relation: "primary-study" }
    ],
    whatItMeans: "Calmangafodipir failed to prevent oxaliplatin-induced peripheral neuropathy in colorectal cancer and was associated with higher month-nine neuropathy risk and more serious hypersensitivity reactions.",
    findings: [
      "In the combined month-nine primary analysis (n = 351), moderate-to-severe CIPN occurred in 54.3% with calmangafodipir 5 μmol/kg versus 40.3% with placebo (adjusted RR 1.37, 95% CI 1.01 to 1.86; P = 0.045).",
      "Serious hypersensitivity reactions occurred in 12 of 336 patients receiving calmangafodipir versus 2 of 246 receiving placebo."
    ],
    caveats: [
      "Both studies terminated early before full accrual or protocol completion, requiring a combined modified intention-to-treat primary analysis and limiting long-term efficacy and safety follow-up."
    ],
    participants: 592,
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC9678401",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9678401/",
      accessed: "2026-12-20"
    }
  },
  {
    asOf: "2026-12-20",
    cancers: ["nsclc"],
    drugs: ["sintilimab", "docetaxel"],
    journals: ["cancer-communications"],
    tldr: "In ORIENT-3, sintilimab prolonged overall survival and progression-free survival compared with docetaxel as second-line therapy for squamous non-small-cell lung cancer.",
    summary: "Open-label phase 3 trial randomising 290 Chinese patients with stage IIIB, IIIC or IV squamous non-small-cell lung cancer after platinum chemotherapy to sintilimab or docetaxel. In the full analysis set of 280 patients (after excluding 10 docetaxel-arm patients who received anti-PD-1 or PD-L1 therapy before documented progression), median overall survival was 11.79 versus 8.25 months (HR 0.74, 95% CI 0.56 to 0.96; P = 0.025) and median progression-free survival was 4.30 versus 2.79 months (HR 0.52, 95% CI 0.39 to 0.68; P < 0.001). Grade 3 or higher treatment-related adverse events occurred in 26 of 144 patients on sintilimab versus 47 of 130 on docetaxel.",
    links: [
      { label: "Full report", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9759762/" },
      { label: "DOI", url: "https://doi.org/10.1002/cac2.12385" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/36336841/" },
      { label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT03150875" }
    ],
    id: "paper-orient-3-sintilimab-sqnsclc",
    kind: "paper",
    name: "Sintilimab versus docetaxel as second-line treatment in advanced or metastatic squamous non-small-cell lung cancer: an open-label, randomized controlled phase 3 trial (ORIENT-3)",
    journal: "Cancer Communications",
    year: 2022,
    pmid: "36336841",
    doi: "10.1002/cac2.12385",
    authors: "Shi Y, Wu L, Yu X, et al.",
    paperType: "rct",
    studyRole: "primary-report",
    trials: ["orient-3"],
    registrations: [
      { id: "NCT03150875", registry: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT03150875", relation: "primary-study" }
    ],
    whatItMeans: "Sintilimab improved survival, tumour shrinkage and severe treatment-related toxicity compared with docetaxel in previously treated squamous non-small-cell lung cancer, though the trial was open-label and enrolled exclusively in China.",
    findings: [
      "Median overall survival in the full analysis set (n = 280) was 11.79 months with sintilimab versus 8.25 months with docetaxel (HR 0.74, 95% CI 0.56 to 0.96; P = 0.025).",
      "Grade 3 or higher treatment-related adverse events occurred in 26 of 144 patients (18.1%) with sintilimab versus 47 of 130 (36.2%) with docetaxel."
    ],
    caveats: [
      "Open-label trial conducted in China; 10 patients allocated to docetaxel were excluded from the primary full analysis set for receiving anti-PD-1/PD-L1 therapy prior to documented progression, and 15 docetaxel-arm patients never received study drug."
    ],
    participants: 290,
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC9759762",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9759762/",
      accessed: "2026-12-20"
    },
    analysisTiming: {
      dataCutoff: "2020-07-31",
      medianFollowUpMonths: 23.56,
      population: "Full analysis set"
    }
  },
  {
    asOf: "2026-12-20",
    cancers: ["breast-cancer"],
    drugs: ["palbociclib", "letrozole", "fulvestrant"],
    journals: ["the-breast"],
    tldr: "Post hoc subgroup analyses of PALOMA-2 and PALOMA-3 report progression-free survival and time to first subsequent chemotherapy with palbociclib plus endocrine therapy across clinical subgroups.",
    summary: "Post hoc analyses of PALOMA-2 (666 postmenopausal women on first-line palbociclib or placebo plus letrozole; median follow-up 38 months) and PALOMA-3 (521 women after prior endocrine therapy on palbociclib or placebo plus fulvestrant; median follow-up 73.3 months). Previously reported progression-free survival hazard ratios favoured palbociclib across subgroups (ITT HR 0.56 in PALOMA-2 and 0.50 in PALOMA-3), and time to first subsequent chemotherapy estimates were longer with palbociclib across visceral, nonvisceral, disease-free interval and prior-chemotherapy subgroups, though several PALOMA-2 subgroup confidence intervals crossed 1.",
    links: [
      { label: "Full report", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9720565/" },
      { label: "DOI", url: "https://doi.org/10.1016/j.breast.2022.11.005" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/36463643/" },
      { label: "ClinicalTrials.gov PALOMA-2", url: "https://clinicaltrials.gov/study/NCT01740427" },
      { label: "ClinicalTrials.gov PALOMA-3", url: "https://clinicaltrials.gov/study/NCT01942135" }
    ],
    id: "paper-paloma-2-paloma-3-ttc-subgroups",
    kind: "paper",
    name: "Effect of palbociclib plus endocrine therapy on time to chemotherapy across subgroups of patients with hormone receptor-positive/human epidermal growth factor receptor 2-negative advanced breast cancer: Post hoc analyses from PALOMA-2 and PALOMA-3",
    journal: "The Breast",
    year: 2022,
    pmid: "36463643",
    doi: "10.1016/j.breast.2022.11.005",
    authors: "Rugo HS, Im SA, Joy AA, et al.",
    paperType: "rct",
    studyRole: "secondary-analysis",
    trials: ["paloma-2", "paloma-3"],
    registrations: [
      { id: "NCT01740427", registry: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT01740427", relation: "primary-study" },
      { id: "NCT01942135", registry: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT01942135", relation: "primary-study" }
    ],
    whatItMeans: "These exploratory post hoc subgroup analyses describe progression-free survival and time to first subsequent chemotherapy in PALOMA-2 and PALOMA-3 without formal multiplicity control.",
    findings: [
      "In PALOMA-2 (n = 666), ITT progression-free survival HR was 0.56 (95% CI 0.46 to 0.69), and visceral-disease TTC HR was 0.63 (95% CI 0.47 to 0.85) while nonvisceral TTC HR was 0.87 (95% CI 0.62 to 1.21).",
      "In PALOMA-3 (n = 521), ITT progression-free survival HR was 0.50 (95% CI 0.40 to 0.62), and visceral-disease TTC HR was 0.58 (95% CI 0.44 to 0.76)."
    ],
    caveats: [
      "Exploratory post hoc subgroup analyses using unstratified Cox models without multiplicity adjustment; PFS figures re-report previously published cuts, and the abstract/discussion print 56.2% for PALOMA-3 subsequent chemotherapy whereas the Results text prints 56.6%."
    ],
    participants: 1187,
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC9720565",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9720565/",
      accessed: "2026-12-20"
    },
    analysisTiming: {
      dataCutoff: "2020-08-17"
    }
  }
];
