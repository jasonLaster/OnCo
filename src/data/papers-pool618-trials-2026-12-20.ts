import type { PaperInput, TrialInput } from "@/lib/schema";

export const papersPool618: PaperInput[] = [
  {
    "asOf": "2026-12-20",
    "cancers": [
      "prostate"
    ],
    "drugs": [
      "relugolix",
      "leuprolide"
    ],
    "tldr": "Most men taking heart or blood vessel medicines maintained low testosterone levels with either prostate cancer treatment.",
    "summary": "HERO compared daily relugolix with leuprolide injections for advanced prostate cancer. Researchers looked separately at men taking medicines for blood pressure, clotting or cholesterol. In each group, most men maintained testosterone below the study threshold from day 29 through week 48.",
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10567896/"
      },
      {
        "label": "Journal article",
        "url": "https://doi.org/10.1007/s12325-023-02634-7"
      },
      {
        "label": "ClinicalTrials.gov NCT03085095",
        "url": "https://clinicaltrials.gov/study/NCT03085095"
      }
    ],
    "kind": "paper",
    "id": "paper-hero-cardiovascular-therapies-2023",
    "name": "Impact of Concomitant Cardiovascular Therapies on Efficacy and Safety of Relugolix vs Leuprolide: Subgroup Analysis from HERO Study in Advanced Prostate Cancer",
    "authors": "Shore ND, Mehlhaff BA, Cookson MS, Saltzstein DR, Tutrone R, Brown B, Lu S, Fallick M, Hanson S, Saad F.",
    "journal": "Adv Ther",
    "year": 2023,
    "pmid": "37713020",
    "doi": "10.1007/s12325-023-02634-7",
    "paperType": "rct",
    "studyRole": "secondary-analysis",
    "trials": [
      "hero"
    ],
    "participants": 930,
    "changedPractice": false,
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC10567896",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10567896/",
      "accessed": "2026-12-20"
    },
    "whatItMeans": "These results cannot establish whether a particular heart medicine changes how well either treatment works.",
    "caveats": [
      "Researchers chose these overlapping groups after the trial and did not formally test differences between them."
    ],
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT03085095",
        "relation": "parent-trial"
      }
    ],
    "studyDesign": {
      "arms": [
        {
          "name": "Relugolix",
          "role": "experimental"
        },
        {
          "name": "Leuprolide",
          "role": "active-comparator"
        }
      ]
    }
  },
  {
    "asOf": "2026-12-20",
    "cancers": [
      "gastric",
      "esophageal"
    ],
    "drugs": [
      "nivolumab",
      "folfox",
      "capox"
    ],
    "tldr": "People with advanced stomach or oesophageal cancer who received nivolumab with chemotherapy generally reported stable or better quality of life during treatment.",
    "summary": "CheckMate 649 compared first treatments for advanced cancer of the stomach, oesophagus or their junction. Among people with a tumour PD-L1 combined positive score of at least five, stomach cancer questionnaire scores took longer to worsen with nivolumab plus chemotherapy than with chemotherapy alone.",
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10713185/"
      },
      {
        "label": "Journal article",
        "url": "https://doi.org/10.1200/jco.23.00170"
      },
      {
        "label": "ClinicalTrials.gov NCT02872116",
        "url": "https://clinicaltrials.gov/study/NCT02872116"
      }
    ],
    "kind": "paper",
    "id": "paper-checkmate-649-quality-of-life-2023",
    "name": "Health-Related Quality of Life With Nivolumab Plus Chemotherapy Versus Chemotherapy in Patients With Advanced Gastric/Gastroesophageal Junction Cancer or Esophageal Adenocarcinoma From CheckMate 649",
    "authors": "Moehler M, Xiao H, Blum SI, Elimova E, Cella D, Shitara K, Ajani JA, Janjigian YY, Garrido M, Shen L, Yamaguchi K, Liu T, Schenker M, Kowalyszyn R, Bragagnoli AC, Bruges R, Montesarchio V, Pazo-Cid R, Hunter S, Davenport E, Wang J, Kondo K, Li M, Wyrwicz L.",
    "journal": "J Clin Oncol",
    "year": 2023,
    "pmid": "37713657",
    "doi": "10.1200/jco.23.00170",
    "paperType": "rct",
    "studyRole": "secondary-analysis",
    "trials": [
      "checkmate-649"
    ],
    "participants": 1581,
    "changedPractice": false,
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC10713185",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10713185/",
      "accessed": "2026-12-20"
    },
    "whatItMeans": "The symptom analysis counted the first meaningful fall in scores during treatment. It cannot tell us how people felt after stopping treatment.",
    "caveats": [
      "Patients knew their treatment. Fewer patients completed questionnaires later in treatment and the comparisons were exploratory.",
      "The report gives the lowest and highest proportions by treatment group at different visits. These are not comparisons at the same time."
    ],
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT02872116",
        "relation": "parent-trial"
      }
    ],
    "studyDesign": {
      "arms": [
        {
          "name": "Nivolumab plus chemotherapy",
          "role": "experimental",
          "n": 789
        },
        {
          "name": "Chemotherapy",
          "role": "active-comparator",
          "n": 792
        }
      ]
    },
    "cohorts": [
      {
        "name": "CheckMate 649 randomised chemotherapy comparison",
        "role": "reanalysis",
        "n": 1581,
        "unit": "patients",
        "subgroups": [
          {
            "label": "PD-L1 combined positive score of at least five",
            "n": 955
          },
          {
            "label": "Baseline and follow-up questionnaire data",
            "n": 1360
          }
        ]
      }
    ]
  },
  {
    "asOf": "2026-12-20",
    "cancers": [
      "follicular-lymphoma",
      "marginal-zone-lymphoma"
    ],
    "drugs": [
      "ibrutinib",
      "bendamustine",
      "rituximab"
    ],
    "tldr": "Adding ibrutinib to chemotherapy and rituximab did not clearly delay lymphoma progression or death.",
    "summary": "SELENE compared ibrutinib with placebo alongside rituximab and chemotherapy for previously treated follicular or marginal zone lymphoma. Median time without progression was 40.5 months with ibrutinib and 23.8 months with placebo. The hazard ratio was 0.81 (95% confidence interval 0.63 to 1.04). The trial missed its primary endpoint.",
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10709678/"
      },
      {
        "label": "Journal article",
        "url": "https://doi.org/10.1182/bloodadvances.2023010298"
      },
      {
        "label": "ClinicalTrials.gov NCT01974440",
        "url": "https://clinicaltrials.gov/study/NCT01974440"
      }
    ],
    "kind": "paper",
    "id": "paper-selene-ibrutinib-2023",
    "name": "Phase 3 SELENE study: ibrutinib plus BR/R-CHOP in previously treated patients with follicular or marginal zone lymphoma",
    "authors": "Nastoupil LJ, Hess G, Pavlovsky MA, Danielewicz I, Freeman J, García-Sancho AM, Glazunova V, Grigg A, Hou JZ, Janssens A, Kim SJ, Masliak Z, McKay P, Merli F, Munakata W, Nagai H, Özcan M, Preis M, Wang T, Rowe M, Tamegnon M, Qin R, Henninger T, Curtis M, Caces DB, Thieblemont C, Salles G.",
    "journal": "Blood Adv",
    "year": 2023,
    "pmid": "37722354",
    "doi": "10.1182/bloodadvances.2023010298",
    "paperType": "rct",
    "studyRole": "primary-report",
    "trials": [
      "selene"
    ],
    "participants": 403,
    "changedPractice": false,
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC10709678",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10709678/",
      "accessed": "2026-12-20"
    },
    "whatItMeans": "The interval includes no effect. Severe or worse adverse events occurred in 85.6% with ibrutinib and 75.4% with placebo.",
    "caveats": [
      "Most participants had follicular lymphoma. The smaller marginal zone group gave an especially uncertain estimate."
    ],
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT01974440",
        "relation": "primary-study"
      }
    ],
    "studyDesign": {
      "arms": [
        {
          "name": "Ibrutinib plus chemoimmunotherapy",
          "role": "experimental",
          "n": 202
        },
        {
          "name": "Placebo plus chemoimmunotherapy",
          "role": "placebo-comparator",
          "n": 201
        }
      ]
    }
  },
  {
    "asOf": "2026-12-20",
    "cancers": [
      "her2-positive-early-breast-cancer"
    ],
    "drugs": [
      "trastuzumab"
    ],
    "tldr": "The trial could not show that nine weeks of trastuzumab worked as well as a year after breast cancer surgery.",
    "summary": "ShortHER compared two chemotherapy schedules with different durations of trastuzumab after surgery for HER2-positive breast cancer. At ten years, 78% in the short group and 77% in the long group were alive without disease. The confidence interval extended beyond the allowed margin for a loss of benefit.",
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10642895/"
      },
      {
        "label": "Journal article",
        "url": "https://doi.org/10.1200/jco.23.00790"
      },
      {
        "label": "ClinicalTrials.gov NCT00629278",
        "url": "https://clinicaltrials.gov/study/NCT00629278"
      }
    ],
    "kind": "paper",
    "id": "paper-short-her-ten-year-2023",
    "name": "Nine-Week Versus One-Year Trastuzumab for Early Human Epidermal Growth Factor Receptor 2-Positive Breast Cancer: 10-Year Update of the ShortHER Phase III Randomized Trial",
    "authors": "Conte P, Bisagni G, Piacentini F, Sarti S, Minichillo S, Anselmi E, Aieta M, Gebbia V, Schirone A, Musolino A, Garrone O, Beano A, Rimanti A, Giotta F, Turletti A, Miglietta F, Dieci MV, Vicini R, Balduzzi S, D'Amico R, Guarneri V.",
    "journal": "J Clin Oncol",
    "year": 2023,
    "pmid": "37748109",
    "doi": "10.1200/jco.23.00790",
    "paperType": "rct",
    "studyRole": "updated-analysis",
    "trials": [
      "short-her"
    ],
    "participants": 1254,
    "changedPractice": false,
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC10642895",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10642895/",
      "accessed": "2026-12-20"
    },
    "whatItMeans": "The authors retained one year as the standard duration. The results by lymph node status cannot establish which patients can safely shorten treatment.",
    "caveats": [
      "Slow recruitment led researchers to reduce the planned sample size. Chemotherapy schedules also differed between groups.",
      "Figure 1 measures survival from random assignment. The nodal groups are parts of the same trial."
    ],
    "studyDesign": {
      "arms": [
        {
          "name": "Nine weeks of trastuzumab",
          "role": "experimental",
          "n": 627
        },
        {
          "name": "One year of trastuzumab",
          "role": "active-comparator",
          "n": 627
        }
      ]
    }
  }
];

export const trialsPool618: TrialInput[] = [
  {
    "asOf": "2026-12-20",
    "cancers": [
      "follicular-lymphoma",
      "marginal-zone-lymphoma"
    ],
    "drugs": [
      "ibrutinib",
      "bendamustine",
      "rituximab"
    ],
    "tldr": "Adding ibrutinib to chemotherapy and rituximab did not clearly delay lymphoma progression or death.",
    "summary": "SELENE compared ibrutinib with placebo alongside rituximab and chemotherapy for previously treated follicular or marginal zone lymphoma. Median time without progression was 40.5 months with ibrutinib and 23.8 months with placebo. The hazard ratio was 0.81 (95% confidence interval 0.63 to 1.04). The trial missed its primary endpoint.",
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10709678/"
      },
      {
        "label": "Journal article",
        "url": "https://doi.org/10.1182/bloodadvances.2023010298"
      },
      {
        "label": "ClinicalTrials.gov NCT01974440",
        "url": "https://clinicaltrials.gov/study/NCT01974440"
      }
    ],
    "kind": "trial",
    "id": "selene",
    "name": "SELENE",
    "nct": "NCT01974440",
    "phase": "3",
    "status": "negative",
    "design": "superiority",
    "sponsor": "Janssen Research & Development, LLC",
    "yearReported": 2023,
    "enrolled": 403,
    "keyPapers": [
      "paper-selene-ibrutinib-2023"
    ],
    "setting": "Relapsed or refractory follicular or marginal zone lymphoma after chemoimmunotherapy",
    "result": "The interval includes no effect. Severe or worse adverse events occurred in 85.6% with ibrutinib and 75.4% with placebo."
  },
  {
    "asOf": "2026-12-20",
    "cancers": [
      "her2-positive-early-breast-cancer"
    ],
    "drugs": [
      "trastuzumab"
    ],
    "tldr": "The trial could not show that nine weeks of trastuzumab worked as well as a year after breast cancer surgery.",
    "summary": "ShortHER compared two chemotherapy schedules with different durations of trastuzumab after surgery for HER2-positive breast cancer. At ten years, 78% in the short group and 77% in the long group were alive without disease. The confidence interval extended beyond the allowed margin for a loss of benefit.",
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10642895/"
      },
      {
        "label": "Journal article",
        "url": "https://doi.org/10.1200/jco.23.00790"
      },
      {
        "label": "ClinicalTrials.gov NCT00629278",
        "url": "https://clinicaltrials.gov/study/NCT00629278"
      }
    ],
    "kind": "trial",
    "id": "short-her",
    "name": "ShortHER",
    "nct": "NCT00629278",
    "phase": "3",
    "status": "negative",
    "design": "non-inferiority",
    "sponsor": "Azienda Ospedaliero-Universitaria di Modena",
    "yearReported": 2023,
    "enrolled": 1254,
    "keyPapers": [
      "paper-short-her-ten-year-2023"
    ],
    "setting": "Adjuvant treatment after surgery for HER2-positive early breast cancer",
    "result": "The authors retained one year as the standard duration. The results by lymph node status cannot establish which patients can safely shorten treatment.",
    "enrolledBasis": "randomised",
    "enrolledNote": "ClinicalTrials.gov gives an estimate of 2,500. The final publication reports 1,254 randomised after the sample size amendment."
  }
];
