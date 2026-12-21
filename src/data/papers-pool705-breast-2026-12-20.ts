import type { PaperInput } from "@/lib/schema";

export const papers705: PaperInput[] = [
  {
    "id": "paper-mohamed-artemis-mri-response",
    "kind": "paper",
    "name": "Multiparametric MRI-based radiomic models for early prediction of response to neoadjuvant systemic therapy in triple-negative breast cancer",
    "asOf": "2026-12-20",
    "pmid": "38992094",
    "doi": "10.1038/s41598-024-66220-9",
    "authors": "Mohamed RM, Panthi B, Adrada BE, et al.",
    "year": 2024,
    "journal": "Scientific reports",
    "paperType": "translational",
    "studyRole": "biomarker-substudy",
    "cancers": [
      "tnbc"
    ],
    "tldr": "Changes on breast MRI after two cycles of treatment helped predict who would have no invasive cancer left at surgery.",
    "summary": "In ARTEMIS, 78 of 163 people with stage I to III triple-negative breast cancer had a pathologic complete response. The model using relative changes after two cycles had an area under the receiver operating characteristic curve of 0.905 in training and 0.802 in testing.",
    "whatItMeans": "The scans provided an early estimate of response. Surgery and examination of the breast and lymph nodes established the actual response.",
    "caveats": [
      "Both groups came from one centre. The study did not test whether changing treatment based on the prediction helps patients.",
      "The study allowed hormone receptor staining below ten percent."
    ],
    "findings": [
      "In ARTEMIS, 78 of 163 people with stage I to III triple-negative breast cancer had a pathologic complete response. The model using relative changes after two cycles had an area under the receiver operating characteristic curve of 0.905 in training and 0.802 in testing."
    ],
    "participants": 163,
    "cohorts": [
      {
        "name": "ARTEMIS training set",
        "n": 109,
        "role": "training",
        "unit": "patients"
      },
      {
        "name": "ARTEMIS testing set",
        "n": 54,
        "role": "validation",
        "unit": "patients"
      }
    ],
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11239818/"
      },
      {
        "label": "PubMed",
        "url": "https://pubmed.ncbi.nlm.nih.gov/38992094/"
      },
      {
        "label": "Journal article",
        "url": "https://doi.org/10.1038/s41598-024-66220-9"
      }
    ],
    "aka": [
      "ARTEMIS"
    ],
    "registrations": [
      {
        "id": "NCT02276443",
        "registry": "ClinicalTrials.gov",
        "relation": "parent-trial",
        "statedIn": "methods",
        "url": "https://clinicaltrials.gov/study/NCT02276443"
      }
    ]
  },
  {
    "id": "paper-gao-methylation-tnbc-plasma",
    "kind": "paper",
    "name": "Genome-wide discovery of circulating cell-free DNA methylation signatures for the differential diagnosis of triple-negative breast cancer",
    "asOf": "2026-12-20",
    "pmid": "40860669",
    "doi": "10.7717/peerj.19888",
    "authors": "Gao L, Li Y, Qu C, et al.",
    "year": 2025,
    "journal": "PeerJ",
    "paperType": "translational",
    "studyRole": "primary-report",
    "cancers": [
      "breast-cancer",
      "tnbc"
    ],
    "tldr": "A blood test based on chemical marks on DNA identified just over half of triple-negative cases among people with breast cancer.",
    "summary": "In plasma from 33 patients with triple-negative breast cancer and 80 with other subtypes, the two-marker score had 54.5% sensitivity and 82.5% specificity. The separate eight-marker tissue score had an area under the curve of 0.875 in the external tissue dataset.",
    "whatItMeans": "The blood test missed many triple-negative cancers. The stronger performance of the tissue score cannot be assumed for blood samples.",
    "caveats": [
      "The survival association in the Cancer Genome Atlas did not reach statistical significance in the external cohort or pooled analysis.",
      "Supplementary tables S8 and S10 name GSE72251 in their titles and GSE75067 in the rows. The external hazard ratios are omitted because the cohort identity and comparison direction are unclear.",
      "The tissue sample count does not establish how many patients contributed to each survival model."
    ],
    "findings": [
      "In plasma from 33 patients with triple-negative breast cancer and 80 with other subtypes, the two-marker score had 54.5% sensitivity and 82.5% specificity. The separate eight-marker tissue score had an area under the curve of 0.875 in the external tissue dataset."
    ],
    "participants": 113,
    "cohorts": [
      {
        "name": "Plasma cohort with triple-negative disease",
        "n": 33,
        "role": "study-cohort",
        "unit": "patients"
      },
      {
        "name": "Plasma cohort with other subtypes",
        "n": 80,
        "role": "comparison",
        "unit": "patients"
      }
    ],
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC12374692/"
      },
      {
        "label": "PubMed",
        "url": "https://pubmed.ncbi.nlm.nih.gov/40860669/"
      },
      {
        "label": "Journal article",
        "url": "https://doi.org/10.7717/peerj.19888"
      }
    ]
  },
  {
    "id": "paper-yadav-hereditary-breast-pam50",
    "kind": "paper",
    "name": "Landscape of somatic genetic alterations and PAM50 intrinsic subtypes in breast cancer associated with germline pathogenic variants in DNA-repair genes",
    "asOf": "2026-12-20",
    "pmid": "41832987",
    "doi": "10.1093/jnci/djag070",
    "authors": "Yadav S, Reid S, Yilma B, et al.",
    "year": 2026,
    "journal": "Journal of the National Cancer Institute",
    "paperType": "observational",
    "studyRole": "primary-report",
    "cancers": [
      "breast-cancer",
      "tnbc"
    ],
    "tldr": "Breast cancers with the same hormone receptor status sometimes had different patterns of gene activity depending on the inherited variant a woman carried.",
    "summary": "Among 4988 women with breast cancer, the researchers compared tumour profiles by inherited variant. In hormone receptor-positive, ERBB2-negative disease, 45.5% of tumours in BRCA1 carriers had a basal gene expression pattern compared with 11.4% of sporadic tumours.",
    "whatItMeans": "The study describes differences in tumour biology. It cannot show which treatment works best for a particular inherited variant.",
    "caveats": [
      "The retrospective cohort included only women whose tumours underwent profiling. The sporadic comparison group included some carriers of variants in other genes.",
      "Survival analyses were exploratory and limited to advanced disease. Both reported CHEK2 intervals include no association."
    ],
    "findings": [
      "Among 4988 women with breast cancer, the researchers compared tumour profiles by inherited variant. In hormone receptor-positive, ERBB2-negative disease, 45.5% of tumours in BRCA1 carriers had a basal gene expression pattern compared with 11.4% of sporadic tumours."
    ],
    "participants": 4988,
    "cohorts": [
      {
        "name": "Tempus breast cancer cohort",
        "n": 4988,
        "role": "study-cohort",
        "unit": "patients"
      }
    ],
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC13453545/"
      },
      {
        "label": "PubMed",
        "url": "https://pubmed.ncbi.nlm.nih.gov/41832987/"
      },
      {
        "label": "Journal article",
        "url": "https://doi.org/10.1093/jnci/djag070"
      }
    ]
  }
];
