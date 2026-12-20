import type { PaperInput, TrialInput } from "@/lib/schema";

export const trialsPool636: TrialInput[] = [
  {
    "asOf": "2026-12-20",
    "cancers": [
      "prostate"
    ],
    "drugs": [
      "enzalutamide"
    ],
    "tldr": "Enzalutamide delayed a rise in the blood marker PSA compared with placebo. The trial also tracked survival separately.",
    "summary": "Chemotherapy-naïve Asian men with metastatic castration-resistant prostate cancer progressing despite androgen deprivation. Median time to PSA progression was 8.31 months with enzalutamide and 2.86 months with placebo. The double-blind phase stopped early. The later survival analysis included additional patients and allowed placebo recipients to switch to enzalutamide.",
    "links": [
      {
        "label": "Full report",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9123068/"
      },
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT02294461"
      }
    ],
    "id": "prevail-asia",
    "name": "PREVAIL Asia",
    "kind": "trial",
    "phase": "3",
    "setting": "Chemotherapy-naïve Asian men with metastatic castration-resistant prostate cancer progressing despite androgen deprivation",
    "nct": "NCT02294461",
    "keyPapers": [
      "paper-prevail-asia-enzalutamide"
    ],
    "allocation": {
      "method": "randomized",
      "masking": "double-blind",
      "ratio": "1:1"
    },
    "arms": [
      {
        "name": "Enzalutamide",
        "role": "experimental",
        "n": 198
      },
      {
        "name": "Placebo",
        "role": "placebo-comparator",
        "n": 190
      }
    ]
  },
  {
    "asOf": "2026-12-20",
    "cancers": [
      "hcc"
    ],
    "drugs": [
      "pembrolizumab"
    ],
    "tldr": "Some liver tumours shrank with pembrolizumab. All confirmed responses on the main scan review were partial.",
    "summary": "Advanced hepatocellular carcinoma without prior systemic therapy in KEYNOTE-224 cohort 2. Central review found a response in 8 of 51 patients. One patient died of myocarditis attributed to treatment. This small open-label cohort had no comparison arm. It cannot show how pembrolizumab compares with another treatment.",
    "links": [
      {
        "label": "Full report",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9784157/"
      },
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT02702414"
      }
    ],
    "id": "keynote-224",
    "name": "KEYNOTE-224",
    "kind": "trial",
    "phase": "2",
    "setting": "Advanced hepatocellular carcinoma, including previously treated and untreated cohorts",
    "nct": "NCT02702414",
    "keyPapers": [
      "paper-keynote-224-first-line"
    ],
    "allocation": {
      "method": "non-randomized",
      "masking": "open-label"
    },
    "arms": [
      {
        "name": "Pembrolizumab",
        "role": "single-arm"
      }
    ]
  },
  {
    "asOf": "2026-12-20",
    "cancers": [
      "esophageal"
    ],
    "drugs": [
      "sintilimab"
    ],
    "tldr": "People who received sintilimab with chemotherapy had longer median survival at the interim analysis than those who received placebo with chemotherapy.",
    "summary": "First-line treatment of unresectable locally advanced, recurrent or metastatic oesophageal squamous cell carcinoma in ORIENT-15. Median overall survival was 16.7 months with sintilimab and chemotherapy and 12.5 months with placebo and chemotherapy. This was an interim analysis. Most participants were enrolled in China and received cisplatin with paclitaxel. The smaller fluorouracil subgroup had wide confidence intervals.",
    "links": [
      {
        "label": "Full report",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9016493/"
      },
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT03748134"
      }
    ],
    "id": "orient-15",
    "name": "ORIENT-15",
    "kind": "trial",
    "phase": "3",
    "setting": "First-line treatment of unresectable locally advanced, recurrent or metastatic oesophageal squamous cell carcinoma in ORIENT-15",
    "nct": "NCT03748134",
    "keyPapers": [
      "paper-orient-15-interim"
    ],
    "allocation": {
      "method": "randomized",
      "masking": "double-blind",
      "ratio": "1:1"
    },
    "arms": [
      {
        "name": "Sintilimab plus chemotherapy",
        "role": "experimental",
        "n": 327
      },
      {
        "name": "Placebo plus chemotherapy",
        "role": "placebo-comparator",
        "n": 332
      }
    ]
  }
];

export const papersPool636: PaperInput[] = [
  {
    "asOf": "2026-12-20",
    "cancers": [
      "prostate"
    ],
    "drugs": [
      "enzalutamide"
    ],
    "tldr": "Enzalutamide delayed a rise in the blood marker PSA compared with placebo. The trial also tracked survival separately.",
    "summary": "Chemotherapy-naïve Asian men with metastatic castration-resistant prostate cancer progressing despite androgen deprivation. Median time to PSA progression was 8.31 months with enzalutamide and 2.86 months with placebo. The double-blind phase stopped early. The later survival analysis included additional patients and allowed placebo recipients to switch to enzalutamide.",
    "links": [
      {
        "label": "Full report",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9123068/"
      },
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT02294461"
      }
    ],
    "id": "paper-prevail-asia-enzalutamide",
    "kind": "paper",
    "name": "Enzalutamide in Chemotherapy-Naïve Metastatic Castration-Resistant Prostate Cancer: An Asian Multiregional, Randomized Study",
    "journal": "Advances in Therapy",
    "year": 2022,
    "pmid": "35397772",
    "doi": "10.1007/s12325-022-02140-2",
    "authors": "Pu YS, Ahn H, Han W, et al.",
    "paperType": "rct",
    "studyRole": "primary-report",
    "trials": [
      "prevail-asia"
    ],
    "registrations": [
      {
        "id": "NCT02294461",
        "registry": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT02294461",
        "relation": "primary-study"
      }
    ],
    "whatItMeans": "Enzalutamide delayed a rise in the blood marker PSA compared with placebo. The trial also tracked survival separately.",
    "findings": [
      "Median time to PSA progression was 8.31 months with enzalutamide and 2.86 months with placebo."
    ],
    "caveats": [
      "The double-blind phase stopped early. The later survival analysis included additional patients and allowed placebo recipients to switch to enzalutamide."
    ],
    "participants": 388,
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC9123068",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9123068/",
      "accessed": "2026-12-20"
    },
    "analysisTiming": {
      "dataCutoff": "2020-11-04"
    }
  },
  {
    "asOf": "2026-12-20",
    "cancers": [
      "hcc"
    ],
    "drugs": [
      "pembrolizumab"
    ],
    "tldr": "Some liver tumours shrank with pembrolizumab. All confirmed responses on the main scan review were partial.",
    "summary": "Advanced hepatocellular carcinoma without prior systemic therapy in KEYNOTE-224 cohort 2. Central review found a response in 8 of 51 patients. One patient died of myocarditis attributed to treatment. This small open-label cohort had no comparison arm. It cannot show how pembrolizumab compares with another treatment.",
    "links": [
      {
        "label": "Full report",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9784157/"
      },
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT02702414"
      }
    ],
    "id": "paper-keynote-224-first-line",
    "kind": "paper",
    "name": "Pembrolizumab Monotherapy for Previously Untreated Advanced Hepatocellular Carcinoma: Data from the Open-Label, Phase II KEYNOTE-224 Trial",
    "journal": "Clinical Cancer Research",
    "year": 2022,
    "pmid": "35421228",
    "doi": "10.1158/1078-0432.ccr-21-3807",
    "authors": "Verset G, Borbath I, Karwal M, et al.",
    "paperType": "nonrandomized-trial",
    "studyRole": "primary-report",
    "trials": [
      "keynote-224"
    ],
    "registrations": [
      {
        "id": "NCT02702414",
        "registry": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT02702414",
        "relation": "primary-study"
      }
    ],
    "whatItMeans": "Some liver tumours shrank with pembrolizumab. All confirmed responses on the main scan review were partial.",
    "findings": [
      "Central review found a response in 8 of 51 patients. One patient died of myocarditis attributed to treatment."
    ],
    "caveats": [
      "This small open-label cohort had no comparison arm. It cannot show how pembrolizumab compares with another treatment."
    ],
    "participants": 51,
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC9784157",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9784157/",
      "accessed": "2026-12-20"
    },
    "analysisTiming": {
      "dataCutoff": "2021-01-19",
      "medianFollowUpMonths": 27,
      "population": "Time from first dose to cutoff for cohort 2"
    }
  },
  {
    "asOf": "2026-12-20",
    "cancers": [
      "esophageal"
    ],
    "drugs": [
      "sintilimab"
    ],
    "tldr": "People who received sintilimab with chemotherapy had longer median survival at the interim analysis than those who received placebo with chemotherapy.",
    "summary": "First-line treatment of unresectable locally advanced, recurrent or metastatic oesophageal squamous cell carcinoma in ORIENT-15. Median overall survival was 16.7 months with sintilimab and chemotherapy and 12.5 months with placebo and chemotherapy. This was an interim analysis. Most participants were enrolled in China and received cisplatin with paclitaxel. The smaller fluorouracil subgroup had wide confidence intervals.",
    "links": [
      {
        "label": "Full report",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9016493/"
      },
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT03748134"
      }
    ],
    "id": "paper-orient-15-interim",
    "kind": "paper",
    "name": "Sintilimab versus placebo in combination with chemotherapy as first line treatment for locally advanced or metastatic oesophageal squamous cell carcinoma (ORIENT-15): multicentre, randomised, double blind, phase 3 trial",
    "journal": "The BMJ",
    "year": 2022,
    "pmid": "35440464",
    "doi": "10.1136/bmj-2021-068714",
    "authors": "Lu Z, Wang J, Shu Y, et al.",
    "paperType": "rct",
    "studyRole": "primary-report",
    "trials": [
      "orient-15"
    ],
    "registrations": [
      {
        "id": "NCT03748134",
        "registry": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT03748134",
        "relation": "primary-study"
      }
    ],
    "whatItMeans": "People who received sintilimab with chemotherapy had longer median survival at the interim analysis than those who received placebo with chemotherapy.",
    "findings": [
      "Median overall survival was 16.7 months with sintilimab and chemotherapy and 12.5 months with placebo and chemotherapy."
    ],
    "caveats": [
      "This was an interim analysis. Most participants were enrolled in China and received cisplatin with paclitaxel. The smaller fluorouracil subgroup had wide confidence intervals."
    ],
    "participants": 659,
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC9016493",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9016493/",
      "accessed": "2026-12-20"
    },
    "analysisTiming": {
      "dataCutoff": "2021-04-09",
      "arms": [
        {
          "name": "Sintilimab plus chemotherapy",
          "medianFollowUpMonths": 16
        },
        {
          "name": "Placebo plus chemotherapy",
          "medianFollowUpMonths": 16.9
        }
      ],
      "population": "Overall survival"
    }
  }
];
