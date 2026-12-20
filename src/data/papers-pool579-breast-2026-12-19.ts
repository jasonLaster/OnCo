import type { PaperInput, TrialInput } from "@/lib/schema";

export const breast579: (TrialInput | PaperInput)[] = [
  {
    "id": "gupta-carboplatin-tnbc",
    "kind": "trial",
    "name": "Gupta carboplatin trial",
    "phase": "3",
    "status": "completed",
    "setting": "Chemotherapy before surgery for nonmetastatic triple-negative breast cancer",
    "keyPapers": [
      "paper-gupta-carboplatin-tnbc"
    ],
    "registrations": [
      {
        "registry": "Clinical Trials Registry of India",
        "id": "CTRI/2012/07/002802",
        "relation": "primary-study"
      }
    ],
    "asOf": "2026-12-19",
    "cancers": [
      "breast-cancer",
      "tnbc"
    ],
    "drugs": [
      "carboplatin",
      "paclitaxel",
      "cyclophosphamide"
    ],
    "tldr": "Adding carboplatin gave no clear improvement in event-free survival.",
    "summary": "The trial compared paclitaxel followed by an anthracycline and cyclophosphamide with the same chemotherapy plus carboplatin during paclitaxel. More patients in the carboplatin group had no invasive cancer left at surgery. Severe low neutrophil counts were also more frequent.",
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC12736403/"
      },
      {
        "label": "PubMed",
        "url": "https://pubmed.ncbi.nlm.nih.gov/41115255/"
      }
    ]
  },
  {
    "id": "bellini-tnbc",
    "kind": "trial",
    "name": "BELLINI",
    "phase": "2",
    "status": "completed",
    "setting": "Immunotherapy before surgery in early triple-negative breast cancer",
    "keyPapers": [
      "paper-bellini-tnbc"
    ],
    "nct": "NCT03815890",
    "asOf": "2026-12-19",
    "cancers": [
      "breast-cancer",
      "tnbc"
    ],
    "drugs": [
      "nivolumab",
      "ipilimumab"
    ],
    "tldr": "Some patients with lymphocyte-rich tumours had no cancer left at surgery after immunotherapy alone.",
    "summary": "The first cohorts tested immune activation after nivolumab with or without ipilimumab. A later cohort received both drugs before surgery and included only patients with high levels of tumour-infiltrating lymphocytes and no involved nodes.",
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11564107/"
      },
      {
        "label": "PubMed",
        "url": "https://pubmed.ncbi.nlm.nih.gov/39284953/"
      },
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT03815890"
      }
    ]
  },
  {
    "id": "opbc-07-micronac",
    "kind": "trial",
    "name": "OPBC-07/microNAC",
    "phase": "observational",
    "status": "completed",
    "setting": "Breast cancer with residual nodal micrometastases after neoadjuvant chemotherapy",
    "keyPapers": [
      "paper-opbc-07-micronac"
    ],
    "nct": "NCT06529302",
    "asOf": "2026-12-19",
    "cancers": [
      "breast-cancer"
    ],
    "drugs": [],
    "tldr": "Axillary recurrence was uncommon with or without further lymph node surgery.",
    "summary": "The researchers compared women who had an axillary dissection with women who did not. The overall comparison showed no clear difference. In the triple-negative subgroup, recurrence in the armpit was more frequent without dissection.",
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC12883204/"
      },
      {
        "label": "PubMed",
        "url": "https://pubmed.ncbi.nlm.nih.gov/41449148/"
      },
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT06529302"
      }
    ]
  },
  {
    "id": "paper-gupta-carboplatin-tnbc",
    "kind": "paper",
    "name": "Addition of Carboplatin to Sequential Taxane-Anthracycline Neoadjuvant Chemotherapy in Triple-Negative Breast Cancer: A Phase III Randomized Controlled Trial",
    "authors": "Gupta S, Nair N, Hawaldar RW, et al.",
    "journal": "Journal of Clinical Oncology",
    "year": 2026,
    "pmid": "41115255",
    "doi": "10.1200/jco-25-01023",
    "paperType": "rct",
    "studyRole": "primary-report",
    "trials": [
      "gupta-carboplatin-tnbc"
    ],
    "registrations": [
      {
        "registry": "Clinical Trials Registry of India",
        "id": "CTRI/2012/07/002802",
        "relation": "primary-study",
        "statedIn": "methods"
      }
    ],
    "whatItMeans": "Overall survival favoured carboplatin in a secondary analysis. The primary event-free survival comparison remained inconclusive.",
    "caveats": [
      "The analysis took place with fewer events than planned. The secondary and subgroup tests were nominal. The analysis excluded patients with eligibility violations."
    ],
    "asOf": "2026-12-19",
    "cancers": [
      "breast-cancer",
      "tnbc"
    ],
    "drugs": [
      "carboplatin",
      "paclitaxel",
      "cyclophosphamide"
    ],
    "tldr": "Adding carboplatin gave no clear improvement in event-free survival.",
    "summary": "The trial compared paclitaxel followed by an anthracycline and cyclophosphamide with the same chemotherapy plus carboplatin during paclitaxel. More patients in the carboplatin group had no invasive cancer left at surgery. Severe low neutrophil counts were also more frequent.",
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC12736403/"
      },
      {
        "label": "PubMed",
        "url": "https://pubmed.ncbi.nlm.nih.gov/41115255/"
      },
      {
        "label": "Editorial by Yadav and Miller",
        "url": "https://doi.org/10.1200/JCO-25-02336"
      }
    ]
  },
  {
    "id": "paper-ispy22-rilvegostomig",
    "kind": "paper",
    "name": "Rilvegostomig Plus Trastuzumab-Deruxtecan for Early-Stage Breast Cancer: The I-SPY2.2 Randomized Clinical Trial",
    "authors": "I-SPY2 Trial Investigators and Advocates, O'Sullivan CC, Kalinsky KM, et al.",
    "journal": "JAMA Oncology",
    "year": 2026,
    "pmid": "42911610",
    "doi": "10.1001/jamaoncol.2026.4258",
    "paperType": "rct",
    "studyRole": "primary-report",
    "trials": [
      "i-spy-2-2",
      "i-spy-2"
    ],
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT01042379",
        "relation": "primary-study",
        "url": "https://clinicaltrials.gov/study/NCT01042379",
        "statedIn": "abstract"
      }
    ],
    "whatItMeans": "A complete response after the initial combination could allow some patients to proceed straight to surgery. Lung inflammation prompted pauses for safety review.",
    "caveats": [
      "The analysis excluded patients who did not start assigned treatment. The model estimates response in small subgroups.",
      "The block A table labels the hormone receptor-negative signature as HER2-positive despite the eligibility criteria and Results. In the hormone receptor-negative, immune-negative subgroup the strategy table and text disagree on the control estimate. The table supplies the model estimates here."
    ],
    "asOf": "2026-12-19",
    "cancers": [
      "breast-cancer"
    ],
    "drugs": [
      "rilvegostomig",
      "trastuzumab-deruxtecan"
    ],
    "tldr": "The initial combination met the response threshold in immune-positive tumours.",
    "summary": "Patients began with rilvegostomig and trastuzumab deruxtecan. Subsequent treatment depended on response and tumour subtype. Across all blocks the strategy did not meet the threshold for superiority over concurrent controls.",
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC13691915/"
      },
      {
        "label": "PubMed",
        "url": "https://pubmed.ncbi.nlm.nih.gov/42911610/"
      },
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT01042379"
      }
    ]
  },
  {
    "id": "paper-bellini-tnbc",
    "kind": "paper",
    "name": "Neoadjuvant nivolumab or nivolumab plus ipilimumab in early-stage triple-negative breast cancer: a phase 2 adaptive trial",
    "authors": "Nederlof I, Isaeva OI, de Graaf M, et al.",
    "journal": "Nature Medicine",
    "year": 2024,
    "pmid": "39284953",
    "doi": "10.1038/s41591-024-03249-3",
    "paperType": "nonrandomized-trial",
    "studyRole": "primary-report",
    "trials": [
      "bellini-tnbc"
    ],
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT03815890",
        "relation": "primary-study",
        "url": "https://clinicaltrials.gov/study/NCT03815890",
        "statedIn": "abstract"
      }
    ],
    "whatItMeans": "The study cannot establish whether patients can safely omit chemotherapy. Some patients needed ongoing hormone replacement after treatment.",
    "caveats": [
      "The cohorts were small and nonrandomised. Eligibility and the primary outcome changed for the later cohort."
    ],
    "asOf": "2026-12-19",
    "cancers": [
      "breast-cancer",
      "tnbc"
    ],
    "drugs": [
      "nivolumab",
      "ipilimumab"
    ],
    "tldr": "Some patients with lymphocyte-rich tumours had no cancer left at surgery after immunotherapy alone.",
    "summary": "The first cohorts tested immune activation after nivolumab with or without ipilimumab. A later cohort received both drugs before surgery and included only patients with high levels of tumour-infiltrating lymphocytes and no involved nodes.",
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11564107/"
      },
      {
        "label": "PubMed",
        "url": "https://pubmed.ncbi.nlm.nih.gov/39284953/"
      },
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT03815890"
      }
    ]
  },
  {
    "id": "paper-opbc-07-micronac",
    "kind": "paper",
    "name": "Oncological outcomes with and without axillary lymph node dissection in patients with residual micrometastases after neoadjuvant chemotherapy (OPBC-07/microNAC): an international, retrospective cohort study",
    "authors": "Montagna G, Alvarado M, Myers S, et al.",
    "journal": "The Lancet Oncology",
    "year": 2026,
    "pmid": "41449148",
    "doi": "10.1016/s1470-2045(25)00598-4",
    "paperType": "observational",
    "studyRole": "primary-report",
    "trials": [
      "opbc-07-micronac"
    ],
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT06529302",
        "relation": "primary-study",
        "url": "https://clinicaltrials.gov/study/NCT06529302",
        "statedIn": "abstract"
      }
    ],
    "whatItMeans": "The comparison cannot establish whether omitting surgery changes recurrence risk. Most women received nodal radiotherapy.",
    "caveats": [
      "Treatment selection and differences between groups complicate interpretation. Short follow-up made the planned five-year estimates exploratory.",
      "The manuscript abstract gives a lower overall axillary recurrence estimate than the Results. The indexed abstract agrees with the Results."
    ],
    "asOf": "2026-12-19",
    "cancers": [
      "breast-cancer"
    ],
    "drugs": [],
    "tldr": "Axillary recurrence was uncommon with or without further lymph node surgery.",
    "summary": "The researchers compared women who had an axillary dissection with women who did not. The overall comparison showed no clear difference. In the triple-negative subgroup, recurrence in the armpit was more frequent without dissection.",
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC12883204/"
      },
      {
        "label": "PubMed",
        "url": "https://pubmed.ncbi.nlm.nih.gov/41449148/"
      },
      {
        "label": "Comment by Rizk and colleagues",
        "url": "https://pubmed.ncbi.nlm.nih.gov/42180933/"
      },
      {
        "label": "Comment by Noguchi and colleagues",
        "url": "https://pubmed.ncbi.nlm.nih.gov/42299279/"
      },
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT06529302"
      }
    ]
  }
];
