import type { PaperInput, TrialInput } from "@/lib/schema";

export const ctong1104: TrialInput = {
  "kind": "trial",
  "id": "ctong1104",
  "name": "ADJUVANT-CTONG1104",
  "phase": "3",
  "nct": "NCT01405079",
  "status": "completed",
  "enrolled": 222,
  "setting": "Adjuvant therapy after complete resection of stage II to IIIA EGFR-mutant non-small-cell lung cancer with nodal involvement",
  "keyPapers": [
    "paper-ctong1104-final-os-2021"
  ],
  "asOf": "2026-12-20",
  "tldr": "After surgery, median disease-free survival was longer with gefitinib than with chemotherapy. The trial did not establish a difference in overall survival.",
  "summary": "The trial randomly assigned people in China with completely removed, node-positive non-small-cell lung cancer to gefitinib or vinorelbine plus cisplatin. Median disease-free survival was 30.8 versus 19.8 months. At five years, 22.6% versus 23.2% were alive without recurrence.",
  "cancers": [
    "nsclc",
    "egfr-mutant-nsclc"
  ],
  "drugs": [
    "gefitinib",
    "vinorelbine",
    "cisplatin"
  ],
  "links": [
    {
      "label": "Full report",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8078324/"
    },
    {
      "label": "ClinicalTrials.gov",
      "url": "https://clinicaltrials.gov/study/NCT01405079"
    },
    {
      "label": "PubMed",
      "url": "https://pubmed.ncbi.nlm.nih.gov/33332190/"
    }
  ]
};

export const papersPool655: PaperInput[] = [
  {
    "kind": "paper",
    "id": "paper-archer-1050-updated-os-2021",
    "name": "ARCHER 1050 extended survival follow-up of dacomitinib versus gefitinib",
    "asOf": "2026-12-20",
    "pmid": "33331989",
    "doi": "10.1007/s40265-020-01441-6",
    "year": 2021,
    "authors": "Mok TS, Cheng Y, Zhou X, et al.",
    "journal": "Drugs",
    "paperType": "rct",
    "studyRole": "updated-analysis",
    "participants": 452,
    "cancers": [
      "nsclc",
      "egfr-mutant-nsclc"
    ],
    "drugs": [
      "dacomitinib",
      "gefitinib"
    ],
    "trials": [
      "nct01774721"
    ],
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC7932969",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC7932969/",
      "accessed": "2026-12-20"
    },
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT01774721",
        "url": "https://clinicaltrials.gov/study/NCT01774721",
        "relation": "parent-trial"
      }
    ],
    "links": [
      {
        "label": "Full report",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC7932969/"
      },
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT01774721"
      },
      {
        "label": "PubMed",
        "url": "https://pubmed.ncbi.nlm.nih.gov/33331989/"
      }
    ],
    "tldr": "Median survival was 34.1 months with dacomitinib and 27.0 months with gefitinib in previously untreated advanced EGFR-mutant lung cancer.",
    "summary": "ARCHER 1050 randomly assigned people with advanced non-small-cell lung cancer and an activating EGFR mutation to either drug. After a median follow-up of 47.9 months, 133 of 227 people assigned dacomitinib and 152 of 225 assigned gefitinib had died. The survival curves crossed early.",
    "whatItMeans": "The response comparison failed the earlier statistical test, so the trial could not formally establish a survival advantage. People whose dose fell during treatment were a selected group. The Asian subgroup P value has an ambiguous separator in the text.",
    "caveats": [
      "The response comparison failed the earlier statistical test, so the trial could not formally establish a survival advantage. People whose dose fell during treatment were a selected group. The Asian subgroup P value has an ambiguous separator in the text."
    ],
    "findings": [
      "Median survival was 34.1 months with dacomitinib and 27.0 months with gefitinib in previously untreated advanced EGFR-mutant lung cancer."
    ]
  },
  {
    "kind": "paper",
    "id": "paper-ctong1104-final-os-2021",
    "name": "ADJUVANT-CTONG1104 final survival after surgery for EGFR-mutant lung cancer",
    "asOf": "2026-12-20",
    "pmid": "33332190",
    "doi": "10.1200/jco.20.01820",
    "year": 2021,
    "authors": "Zhong WZ, Zhong WZ, Wang Q, et al.",
    "journal": "Journal of Clinical Oncology",
    "paperType": "rct",
    "studyRole": "updated-analysis",
    "participants": 222,
    "cancers": [
      "nsclc",
      "egfr-mutant-nsclc"
    ],
    "drugs": [
      "gefitinib",
      "vinorelbine",
      "cisplatin"
    ],
    "trials": [
      "ctong1104"
    ],
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC8078324",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8078324/",
      "accessed": "2026-12-20"
    },
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT01405079",
        "url": "https://clinicaltrials.gov/study/NCT01405079",
        "relation": "parent-trial"
      }
    ],
    "links": [
      {
        "label": "Full report",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8078324/"
      },
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT01405079"
      },
      {
        "label": "PubMed",
        "url": "https://pubmed.ncbi.nlm.nih.gov/33332190/"
      }
    ],
    "tldr": "After surgery, median disease-free survival was longer with gefitinib than with chemotherapy. The trial did not establish a difference in overall survival.",
    "summary": "The trial randomly assigned people in China with completely removed, node-positive non-small-cell lung cancer to gefitinib or vinorelbine plus cisplatin. Median disease-free survival was 30.8 versus 19.8 months. At five years, 22.6% versus 23.2% were alive without recurrence.",
    "whatItMeans": "The sample size was chosen for disease-free survival. Later treatments were not randomly assigned. The registry defines disease-free survival from randomisation.",
    "caveats": [
      "The sample size was chosen for disease-free survival. Later treatments were not randomly assigned. The registry defines disease-free survival from randomisation."
    ],
    "findings": [
      "After surgery, median disease-free survival was longer with gefitinib than with chemotherapy. The trial did not establish a difference in overall survival."
    ]
  },
  {
    "kind": "paper",
    "id": "paper-papp-psma-pet-mri-2021",
    "name": "PET/MRI models for lesion risk and recurrence in primary prostate cancer",
    "asOf": "2026-12-20",
    "pmid": "33341915",
    "doi": "10.1007/s00259-020-05140-y",
    "year": 2021,
    "authors": "Papp L, Spielvogel CP, Grubm\u00fcller B, et al.",
    "journal": "European Journal of Nuclear Medicine and Molecular Imaging",
    "paperType": "observational",
    "studyRole": "secondary-analysis",
    "participants": 52,
    "cancers": [
      "prostate"
    ],
    "drugs": [],
    "trials": [],
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC8113201",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8113201/",
      "accessed": "2026-12-20"
    },
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT02659527",
        "url": "https://clinicaltrials.gov/study/NCT02659527",
        "relation": "parent-trial"
      }
    ],
    "links": [
      {
        "label": "Full report",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8113201/"
      },
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT02659527"
      },
      {
        "label": "PubMed",
        "url": "https://pubmed.ncbi.nlm.nih.gov/33341915/"
      }
    ],
    "tldr": "A model using prostate scans classified lesion risk with 81% accuracy in internal testing.",
    "summary": "Papp and colleagues compared scans before surgery with tissue from the removed prostate. They also tested models for a rise in prostate-specific antigen after surgery and for a broader measure that included cancer in lymph nodes or distant sites.",
    "whatItMeans": "The team repeatedly split the same single-centre pilot sample for training and testing. Performance in a separate population remains uncertain.",
    "caveats": [
      "The Results text says 36 patients had biochemical recurrence. Table 1 lists 9 with recurrence, 27 without and 16 with unknown status. The recurrence rate is therefore left unresolved."
    ],
    "findings": [
      "A model using prostate scans classified lesion risk with 81% accuracy in internal testing."
    ]
  },
  {
    "kind": "paper",
    "id": "paper-rainbow-japan-qol-2021",
    "name": "RAINBOW quality of life and performance status at Japanese sites",
    "asOf": "2026-12-20",
    "pmid": "33355909",
    "doi": "10.1007/s40261-020-00979-3",
    "year": 2021,
    "authors": "Yamaguchi K, Shimada Y, Hironaka S, et al.",
    "journal": "Clinical Drug Investigation",
    "paperType": "rct",
    "studyRole": "secondary-analysis",
    "participants": 140,
    "cancers": [
      "gastric"
    ],
    "drugs": [
      "ramucirumab",
      "paclitaxel"
    ],
    "trials": [
      "rainbow"
    ],
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC7815617",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC7815617/",
      "accessed": "2026-12-20"
    },
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT01170663",
        "url": "https://clinicaltrials.gov/study/NCT01170663",
        "relation": "parent-trial"
      }
    ],
    "links": [
      {
        "label": "Full report",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC7815617/"
      },
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT01170663"
      },
      {
        "label": "PubMed",
        "url": "https://pubmed.ncbi.nlm.nih.gov/33355909/"
      }
    ],
    "tldr": "In Japan, the RAINBOW analysis found no clear difference between groups in how quickly quality of life worsened.",
    "summary": "People with previously treated advanced stomach or gastro-oesophageal junction cancer received paclitaxel with ramucirumab or placebo. All 15 confidence intervals for time to worsening included no difference. The hazard ratio for worsening performance status was 0.64 in Japan and 0.88 in the non-Asian subgroup.",
    "whatItMeans": "These regional analyses were exploratory. The best score during treatment can miss later worsening. The two performance status estimates in the text lack interval bounds there.",
    "caveats": [
      "These regional analyses were exploratory. The best score during treatment can miss later worsening. The two performance status estimates in the text lack interval bounds there."
    ],
    "findings": [
      "In Japan, the RAINBOW analysis found no clear difference between groups in how quickly quality of life worsened."
    ]
  }
];
