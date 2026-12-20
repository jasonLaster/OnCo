import type { PaperInput, TrialInput } from "@/lib/schema";

export const papersPool670: PaperInput[] = [
  {
    kind: "paper",
    id: "paper-salem-imbrave150-response-2021",
    asOf: "2026-12-20",
    name: "Characterization of response to atezolizumab + bevacizumab versus sorafenib for hepatocellular carcinoma: Results from the IMbrave150 trial",
    authors: "Salem R, Li D, Sommer N, et al.",
    journal: "Cancer Medicine",
    year: 2021,
    pmid: "34189869",
    doi: "10.1002/cam4.4090",
    paperType: "rct",
    studyRole: "secondary-analysis",
    participants: 485,
    changedPractice: false,
    tldr: "In exploratory analyses of IMbrave150, atezolizumab plus bevacizumab produced higher objective and complete response rates and deeper tumour shrinkage than sorafenib across baseline liver lesion sizes and prior locoregional therapy subgroups.",
    summary: "This exploratory analysis of the phase 3 IMbrave150 trial (updated clinical cutoff August 31, 2020) characterised objective response rate, depth of response, time to response, and complete responders by blinded independent central review per RECIST 1.1 (326 atezolizumab plus bevacizumab, 159 sorafenib with measurable disease) and HCC-modified RECIST (325 versus 158). Objective response rates were 30% versus 11% per RECIST 1.1 and 35% versus 14% per mRECIST, with complete responses in 8% versus 0.6% per RECIST 1.1 and 12% versus 3% per mRECIST. Mean minimum percentage change in sum of longest diameters was -27.3% versus -6.1% per RECIST 1.1 and -38.1% versus -14.2% per mRECIST. Among complete responders on atezolizumab plus bevacizumab, six-month event-free duration of response was 96% per RECIST 1.1 and 97% per mRECIST.",
    whatItMeans: "Responses to atezolizumab plus bevacizumab in unresectable hepatocellular carcinoma were deeper and more durable than with sorafenib, including in patients with large liver tumours or prior chemoembolisation.",
    caveats: [
      "Subgroup response analyses by baseline liver lesion size and prior locoregional therapy, depth of response, and complete-responder characterisations were exploratory without formal alpha control.",
      "Analyses restricted to complete responders examine a post-randomisation subset with very small sorafenib control numbers (1 patient per RECIST 1.1 and 4 patients per mRECIST).",
      "Exact subgroup objective response counts by lesion size and prior locoregional therapy are printed in Figure 1 rather than in the main text tables."
    ],
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC8366100",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8366100/",
      accessed: "2026-12-20"
    },
    cohorts: [
      { name: "IMbrave150 ITT with measurable disease (RECIST 1.1)", n: 485, role: "study-cohort" },
      { name: "IMbrave150 ITT with measurable disease (mRECIST)", n: 483, role: "study-cohort" }
    ],
    cancers: ["hcc", "hcc-advanced"],
    drugs: ["atezolizumab", "bevacizumab", "sorafenib"],
    trials: ["imbrave150"],
    links: [
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8366100/" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/34189869/" },
      { label: "DOI", url: "https://doi.org/10.1002/cam4.4090" },
      { label: "ClinicalTrials.gov (NCT03434379)", url: "https://clinicaltrials.gov/study/NCT03434379" }
    ],
    registrations: [
      { registry: "ClinicalTrials.gov", id: "NCT03434379", url: "https://clinicaltrials.gov/study/NCT03434379", relation: "parent-trial" }
    ],
    sampleFlow: [
      { stage: "IMbrave150 ITT measurable disease (RECIST 1.1)", n: 485 },
      { stage: "IMbrave150 ITT measurable disease (mRECIST)", n: 483 }
    ]
  },
  {
    kind: "paper",
    id: "paper-damico-adt-rt-docetaxel-prostate-2021",
    asOf: "2026-12-20",
    name: "Radiation and Androgen Deprivation Therapy With or Without Docetaxel in the Management of Nonmetastatic Unfavorable-Risk Prostate Cancer: A Prospective Randomized Trial",
    authors: "D'Amico AV, Xie W, McMahon E, et al.",
    journal: "Journal of Clinical Oncology",
    year: 2021,
    pmid: "34197181",
    doi: "10.1200/JCO.21.00596",
    paperType: "rct",
    studyRole: "primary-report",
    participants: 350,
    changedPractice: false,
    tldr: "In a phase 3 randomised trial of 350 men with nonmetastatic unfavourable-risk prostate cancer, adding docetaxel to six months of hormone therapy and radiation did not improve overall survival after a median 10.2 years of follow-up, though fewer radiation-induced second cancers occurred.",
    summary: "This multicentre phase 3 trial (NCT00116142) randomly assigned 350 men with nonmetastatic T1c to T4N0M0 unfavourable-risk prostate cancer (175 per arm) to six months of androgen deprivation therapy plus radiotherapy with or without ten cycles of docetaxel. After a median follow-up of 10.2 years and 89 deaths (44 versus 45), overall survival did not differ significantly (hazard ratio 0.99, 95% confidence interval 0.65 to 1.51; P = 0.98; ten-year survival 72% versus 74%; ten-year restricted mean survival time difference 0.29 years, P = 0.22). Radiation-induced second cancers were less frequent in the docetaxel arm (1 versus 8 events; ten-year cumulative incidence 0.61% versus 4.90%; age-adjusted hazard ratio 0.13, 95% confidence interval 0.02 to 0.97; P = 0.046), whereas other second cancers did not differ (hazard ratio 0.89, P = 0.70). In an exploratory subgroup of 27 men with baseline PSA below 4 ng/mL, prostate cancer deaths were 0 of 13 versus 4 of 14. Acute grade 4 adverse events occurred in 8.77% versus 1.72% and late grade 3 or 4 events in 14.62% versus 10.34%.",
    whatItMeans: "Adding docetaxel to short-course hormone therapy and radiation did not extend overall survival in unfavourable-risk localised prostate cancer and caused more acute grade 4 toxicity, so it is not supported as a routine standard; the lower radiation-induced second-cancer rate and the small low-PSA subgroup signal remain hypothesis-generating.",
    caveats: [
      "The trial missed its primary overall survival endpoint (hazard ratio 0.99, P = 0.98), so secondary and exploratory subgroup findings cannot establish clinical benefit.",
      "The baseline PSA below 4 ng/mL subgroup was exploratory and very small (27 men total: 13 versus 14).",
      "Six months of androgen deprivation therapy was used in both arms rather than longer-term hormone therapy now standard for high-risk disease.",
      "Tables 1 to 3 in the PubMed Central XML are image-only without machine-readable cell text; all extracted figures come verbatim from the published Results text."
    ],
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC8425842",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8425842/",
      accessed: "2026-12-20"
    },
    cohorts: [
      { name: "NCT00116142 ITT population", n: 350, role: "study-cohort" },
      { name: "NCT00116142 protocol-treated safety population", n: 345, role: "study-cohort" }
    ],
    cancers: ["prostate", "prostate-high-risk", "prostate-intermediate-risk"],
    drugs: ["docetaxel"],
    trials: ["nct00116142"],
    links: [
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8425842/" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/34197181/" },
      { label: "DOI", url: "https://doi.org/10.1200/JCO.21.00596" },
      { label: "ClinicalTrials.gov (NCT00116142)", url: "https://clinicaltrials.gov/study/NCT00116142" }
    ],
    registrations: [
      { registry: "ClinicalTrials.gov", id: "NCT00116142", url: "https://clinicaltrials.gov/study/NCT00116142", relation: "primary-study" }
    ],
    sampleFlow: [
      { stage: "Randomised ITT population", n: 350 },
      { stage: "Protocol-treated safety population", n: 345 }
    ]
  },
  {
    kind: "paper",
    id: "paper-cortes-cpx351-qtwist-2021",
    asOf: "2026-12-20",
    name: "Quality-adjusted Time Without Symptoms of disease or Toxicity (Q-TWiST) analysis of CPX-351 versus 7 + 3 in older adults with newly diagnosed high-risk/secondary AML",
    authors: "Cortes JE, Lin TL, Uy GL, et al.",
    journal: "Journal of Hematology & Oncology",
    year: 2021,
    pmid: "34256819",
    doi: "10.1186/s13045-021-01119-w",
    paperType: "rct",
    studyRole: "secondary-analysis",
    participants: 309,
    changedPractice: false,
    tldr: "In a post hoc five-year Q-TWiST analysis of CPX-351 Study 301, older adults with newly diagnosed high-risk or secondary AML gained 197 more quality-adjusted days (a 53.6% relative gain) with CPX-351 than with 7 + 3 chemotherapy.",
    summary: "This post hoc Quality-adjusted Time Without Symptoms of disease or Toxicity (Q-TWiST) analysis evaluated five-year follow-up from the phase 3 CPX-351 Study 301 trial (NCT01696084; 153 randomised to CPX-351, 156 to conventional 7 + 3 chemotherapy). Using base-case literature utility weights (TWiST 1.0, TOX 0.5, REL 0.5), mean Q-TWiST was 468 days with CPX-351 versus 271 days with 7 + 3 (mean difference 197 days, 95% confidence interval 76 to 319 days; relative Q-TWiST gain 53.6%). Mean TWiST duration was 356 versus 174 days (difference 183 days, 95% confidence interval 60 to 306), TOX was 192 versus 185 days (difference 7 days, 95% confidence interval -63 to 78), and REL was 31 versus 9 days (difference 22 days, 95% confidence interval 5 to 38). Among the 73 CPX-351 and 52 control patients achieving CR or CRi, mean Q-TWiST was 820 versus 572 days (difference 248 days, 95% confidence interval -1 to 496; relative gain 39.8%).",
    whatItMeans: "The longer overall survival previously seen with CPX-351 in older adults with high-risk or secondary AML translated into more time spent in remission without severe toxicity rather than merely prolonged survival with severe side effects.",
    caveats: [
      "This was a post hoc analysis of an open-label phase 3 trial.",
      "Health-state utility weights were assigned from published oncology literature conventions rather than directly measured from patient-reported quality-of-life questionnaires in the trial.",
      "The analysis restricted to patients achieving CR or CRi examines a post-randomisation responder subgroup, and its 95% confidence interval (-1 to 496 days) crosses no effect."
    ],
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC8276472",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8276472/",
      accessed: "2026-12-20"
    },
    cohorts: [
      { name: "CPX-351 Study 301 ITT population", n: 309, role: "study-cohort" },
      { name: "CPX-351 Study 301 CR or CRi responders", n: 125, role: "study-cohort" }
    ],
    cancers: ["aml", "aml-secondary"],
    drugs: ["cpx-351", "cytarabine", "daunorubicin"],
    trials: ["cpx-351-301"],
    links: [
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8276472/" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/34256819/" },
      { label: "DOI", url: "https://doi.org/10.1186/s13045-021-01119-w" },
      { label: "ClinicalTrials.gov (NCT01696084)", url: "https://clinicaltrials.gov/study/NCT01696084" }
    ],
    registrations: [
      { registry: "ClinicalTrials.gov", id: "NCT01696084", url: "https://clinicaltrials.gov/study/NCT01696084", relation: "parent-trial" }
    ],
    sampleFlow: [
      { stage: "Randomised ITT population", n: 309 },
      { stage: "Patients achieving CR or CRi", n: 125 }
    ]
  },
  {
    kind: "paper",
    id: "paper-giustozzi-caravaggio-incidental-vte-2021",
    asOf: "2026-12-20",
    name: "Clinical characteristics and outcomes of incidental venous thromboembolism in cancer patients: Insights from the Caravaggio study",
    authors: "Giustozzi M, Connors JM, Ruperez Blanco AB, et al.",
    journal: "Journal of Thrombosis and Haemostasis",
    year: 2021,
    pmid: "34260816",
    doi: "10.1111/jth.15461",
    paperType: "rct",
    studyRole: "secondary-analysis",
    participants: 1155,
    changedPractice: false,
    tldr: "In a predefined sub-analysis of the Caravaggio trial, cancer patients with incidental versus symptomatic blood clots had numerically lower clot recurrence and numerically higher major bleeding over six months, with consistent effects for apixaban versus dalteparin in both groups.",
    summary: "This predefined sub-analysis of the phase 3 Caravaggio trial (NCT03045406) evaluated 1,155 patients with cancer-associated venous thromboembolism randomised to six months of apixaban or dalteparin, including 230 (20%) with incidental VTE and 925 (80%) with symptomatic VTE. Over six months, recurrent VTE occurred in 10 of 230 (4.3%) patients with incidental VTE versus 68 of 925 (7.4%) with symptomatic VTE (hazard ratio 0.57, 95% confidence interval 0.29 to 1.10; adjusted hazard ratio 0.60, 95% confidence interval 0.30 to 1.19). Major bleeding occurred in 12 (5.2%) versus 33 (3.6%) patients (hazard ratio 1.43, 95% confidence interval 0.74 to 2.77; adjusted hazard ratio 1.31, 95% confidence interval 0.65 to 2.61), and all-cause death in 61 (26.5%) versus 227 (24.5%) patients (hazard ratio 1.05, 95% confidence interval 0.79 to 1.39). Comparing apixaban with dalteparin, hazard ratios for recurrent VTE were 0.41 in incidental VTE and 0.73 in symptomatic VTE (P for interaction 0.42), and for major bleeding were 0.96 and 0.93 (P for interaction 0.96).",
    whatItMeans: "Incidental cancer-associated blood clots carry substantial recurrence, bleeding, and mortality risks comparable to symptomatic clots, supporting guideline recommendations to anticoagulate both presentations with similar apixaban versus dalteparin balance.",
    caveats: [
      "Comparisons between incidental and symptomatic VTE are observational across baseline presentation strata rather than randomised comparisons.",
      "Protocol enrolment of incidental VTE was capped at 20% of the trial population (230 patients), limiting statistical power for subgroup and interaction tests.",
      "Several subgroup percentage cells in Table 3 of the published article contain minor arithmetic printing discrepancies (for example, 1/20 printed as 0.5% and 1/25 printed as 0.4%)."
    ],
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC9290511",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9290511/",
      accessed: "2026-12-20"
    },
    cohorts: [
      { name: "Caravaggio incidental vs symptomatic VTE analysis set", n: 1155, role: "study-cohort" },
      { name: "Incidental VTE stratum", n: 230, role: "study-cohort" },
      { name: "Symptomatic VTE stratum", n: 925, role: "study-cohort" }
    ],
    cancers: ["metastatic-cancer"],
    drugs: ["apixaban", "dalteparin"],
    links: [
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9290511/" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/34260816/" },
      { label: "DOI", url: "https://doi.org/10.1111/jth.15461" },
      { label: "ClinicalTrials.gov (NCT03045406)", url: "https://clinicaltrials.gov/study/NCT03045406" }
    ],
    registrations: [
      { registry: "ClinicalTrials.gov", id: "NCT03045406", url: "https://clinicaltrials.gov/study/NCT03045406", relation: "parent-trial" }
    ],
    sampleFlow: [
      { stage: "Caravaggio analysis set", n: 1155 },
      { stage: "Incidental VTE stratum", n: 230 },
      { stage: "Symptomatic VTE stratum", n: 925 }
    ]
  }
];

export const trialsPool670: TrialInput[] = [
  {
    kind: "trial",
    id: "nct00116142",
    asOf: "2026-12-20",
    name: "NCT00116142 (ADT + RT with or without docetaxel in unfavourable-risk prostate cancer)",
    nct: "NCT00116142",
    phase: "3",
    status: "negative",
    yearReported: 2021,
    sponsor: "Dana-Farber Cancer Institute",
    enrolled: 350,
    enrolledBasis: "randomised",
    setting: "Nonmetastatic T1c to T4N0M0 unfavourable-risk prostate cancer: 6 months ADT + RT with or without 10 cycles of docetaxel",
    tldr: "Adding docetaxel to six months of hormone therapy and radiotherapy did not improve overall survival in 350 men with nonmetastatic unfavourable-risk prostate cancer after a median 10.2 years of follow-up.",
    summary: "NCT00116142 was a multicentre phase 3 randomised controlled trial sponsored by Dana-Farber Cancer Institute that assigned 350 men with nonmetastatic unfavourable-risk prostate cancer 1:1 to six months of androgen deprivation therapy and external beam radiotherapy with or without ten cycles of docetaxel. At a median follow-up of 10.2 years, overall survival did not differ significantly between arms (hazard ratio 0.99, P = 0.98; ten-year survival 72% versus 74%), though fewer radiation-induced second cancers occurred in the docetaxel arm (1 versus 8 events).",
    result: "Primary endpoint overall survival was negative: 89 deaths (44 versus 45), hazard ratio 0.99 (95% CI 0.65 to 1.51; P = 0.98), ten-year OS 72% versus 74%.",
    keyPapers: ["paper-damico-adt-rt-docetaxel-prostate-2021"],
    cancers: ["prostate", "prostate-high-risk", "prostate-intermediate-risk"],
    drugs: ["docetaxel"],
    links: [
      { label: "ClinicalTrials.gov (NCT00116142)", url: "https://clinicaltrials.gov/study/NCT00116142" },
      { label: "Full text (J Clin Oncol 2021)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8425842/" }
    ],
    arms: [
      {
        name: "ADT + RT + docetaxel",
        role: "experimental",
        description: "Six months of androgen deprivation therapy plus external beam radiotherapy (73.7 Gy) plus 10 cycles of docetaxel (three cycles at 60 mg/m2 every 3 weeks before RT and seven weekly cycles at 20 mg/m2 during RT).",
        n: 175
      },
      {
        name: "ADT + RT",
        role: "active-comparator",
        description: "Six months of androgen deprivation therapy plus external beam radiotherapy (73.7 Gy).",
        n: 175
      }
    ]
  }
];
