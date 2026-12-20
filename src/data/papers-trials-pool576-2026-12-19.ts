import type { PaperInput, TrialInput } from "@/lib/schema";

export const trialsPool576: TrialInput[] = [
  {
    "kind": "trial",
    "id": "parikh-mss-radiation",
    "name": "Radiation with nivolumab and ipilimumab in colorectal and pancreatic cancer",
    "phase": "2",
    "nct": "NCT03104439",
    "keyPapers": [
      "paper-parikh-mss-radiation-2021"
    ],
    "setting": "Metastatic microsatellite-stable colorectal or pancreatic cancer",
    "tldr": "Some people with metastatic colorectal or pancreatic cancer had disease control on a study of two immunotherapies with planned radiation.",
    "summary": "The study counted everyone who started immunotherapy, including those who stopped before radiation. Disease control included stable disease as well as tumour shrinkage.",
    "result": "Disease control occurred in 10 of 40 people with colorectal cancer and 5 of 25 with pancreatic cancer.",
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT03104439"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8809884/"
      }
    ],
    "asOf": "2026-12-19",
    "cancers": [
      "colorectal",
      "pancreatic"
    ],
    "drugs": [
      "nivolumab",
      "ipilimumab"
    ]
  },
  {
    "kind": "trial",
    "id": "castle-01",
    "name": "CASTLE-01",
    "phase": "2",
    "nct": "NCT05010668",
    "keyPapers": [
      "paper-castle-01-2026"
    ],
    "setting": "advanced intrahepatic cholangiocarcinoma after chemotherapy",
    "tldr": "Tumours outside the frozen area shrank in many people with advanced bile duct cancer who also received two medicines.",
    "summary": "After chemotherapy stopped working, participants had a tumour frozen and then received sintilimab and lenvatinib. Investigators assessed response outside the frozen area.",
    "result": "Investigators confirmed an objective response in 75% of 28 participants.",
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT05010668"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC12858403/"
      }
    ],
    "asOf": "2026-12-19",
    "cancers": [
      "cholangiocarcinoma"
    ],
    "drugs": [
      "sintilimab",
      "lenvatinib"
    ]
  },
  {
    "kind": "trial",
    "id": "mooradian-cryo",
    "name": "Cryoablation during checkpoint inhibition after progression in melanoma and lung cancer",
    "phase": "2",
    "nct": "NCT03290677",
    "keyPapers": [
      "paper-mooradian-cryo-2024"
    ],
    "setting": "Metastatic melanoma or lung cancer progressing on checkpoint inhibition",
    "tldr": "Some melanoma deposits shrank after doctors froze a growing tumour and continued immunotherapy.",
    "summary": "This report covers the melanoma cohort. Doctors froze a growing metastasis while patients were on checkpoint inhibitors and assessed response in other lesions.",
    "result": "Among 17 patients who continued immunotherapy, four had a partial response and three had stable disease.",
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT03290677"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11349953/"
      }
    ],
    "asOf": "2026-12-19",
    "cancers": [
      "melanoma"
    ],
    "drugs": [
      "nivolumab",
      "pembrolizumab"
    ]
  },
  {
    "kind": "trial",
    "id": "wang-nkg2d",
    "name": "NKG2D CAR-NK cells for metastatic colorectal cancer",
    "phase": "1",
    "nct": "NCT05213195",
    "keyPapers": [
      "paper-wang-nkg2d-2025"
    ],
    "setting": "heavily pretreated metastatic colorectal cancer",
    "tldr": "Researchers tested engineered natural killer cells in people with metastatic colorectal cancer.",
    "summary": "In the expansion stage, patients received chemotherapy to lower lymphocyte counts before infusions of engineered natural killer cells. One cohort also received a checkpoint inhibitor.",
    "result": "All six patients had a grade 3 or 4 treatment-related adverse event. The authors attributed blood count changes to preparatory chemotherapy.",
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT05213195"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC12540238/"
      }
    ],
    "asOf": "2026-12-19",
    "cancers": [
      "colorectal"
    ],
    "drugs": []
  }
];

export const papersPool576: PaperInput[] = [
  {
    "kind": "paper",
    "id": "paper-parikh-mss-radiation-2021",
    "name": "Radiation therapy enhances immunotherapy response in microsatellite stable colorectal and pancreatic adenocarcinoma in a phase II trial",
    "pmid": "35122060",
    "doi": "10.1038/s43018-021-00269-7",
    "year": 2021,
    "journal": "Nature Cancer",
    "authors": "Parikh AR, Szabolcs A, Allen JN, et al.",
    "paperType": "nonrandomized-trial",
    "studyRole": "primary-report",
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT03104439",
        "url": "https://clinicaltrials.gov/study/NCT03104439"
      }
    ],
    "trials": [
      "parikh-mss-radiation"
    ],
    "tldr": "Some people with metastatic colorectal or pancreatic cancer had disease control on a study of two immunotherapies with planned radiation.",
    "summary": "The study counted everyone who started immunotherapy, including those who stopped before radiation. Disease control included stable disease as well as tumour shrinkage.",
    "findings": [
      "Disease control occurred in 10 of 40 people with colorectal cancer and 5 of 25 with pancreatic cancer.",
      "Among those who received radiation, the corresponding counts were 10 of 27 and 5 of 17."
    ],
    "caveats": [
      "The study had no concurrent control group.",
      "The prose reports four toxicity withdrawals among radiation recipients. Table 2 lists one in each cancer cohort."
    ],
    "whatItMeans": "The subgroup that reached radiation excludes people who stopped earlier. These results cannot separate the contribution of radiation from that of the medicines.",
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT03104439"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8809884/"
      },
      {
        "label": "PubMed",
        "url": "https://pubmed.ncbi.nlm.nih.gov/35122060/"
      },
      {
        "label": "Journal",
        "url": "https://doi.org/10.1038/s43018-021-00269-7"
      }
    ],
    "asOf": "2026-12-19",
    "cancers": [
      "colorectal",
      "pancreatic"
    ],
    "drugs": [
      "nivolumab",
      "ipilimumab"
    ]
  },
  {
    "kind": "paper",
    "id": "paper-castle-01-2026",
    "name": "Cryoablation plus sintilimab and lenvatinib in advanced or metastatic intrahepatic cholangiocarcinoma: a phase 2 trial",
    "pmid": "41176543",
    "doi": "10.1038/s43018-025-01058-2",
    "year": 2026,
    "journal": "Nature Cancer",
    "authors": "Gu S, Luo Q, Zhang Y, et al.",
    "paperType": "nonrandomized-trial",
    "studyRole": "primary-report",
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT05010668",
        "url": "https://clinicaltrials.gov/study/NCT05010668"
      }
    ],
    "trials": [
      "castle-01"
    ],
    "tldr": "Tumours outside the frozen area shrank in many people with advanced bile duct cancer who also received two medicines.",
    "summary": "After chemotherapy stopped working, participants had a tumour frozen and then received sintilimab and lenvatinib. Investigators assessed response outside the frozen area.",
    "findings": [
      "Investigators confirmed an objective response in 75% of 28 participants.",
      "Median progression-free survival was 16.8 months from enrolment."
    ],
    "caveats": [
      "The study had no concurrent control group.",
      "The reported confidence interval for disease control has zero width despite the small sample."
    ],
    "whatItMeans": "The trial met its response target. Without a comparison group, the study cannot show how much freezing the tumour contributed.",
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT05010668"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC12858403/"
      },
      {
        "label": "PubMed",
        "url": "https://pubmed.ncbi.nlm.nih.gov/41176543/"
      },
      {
        "label": "Comment by Smith and colleagues",
        "url": "https://pubmed.ncbi.nlm.nih.gov/42871468/"
      },
      {
        "label": "Comment by Yamasaki and colleagues",
        "url": "https://pubmed.ncbi.nlm.nih.gov/42871856/"
      },
      {
        "label": "Journal",
        "url": "https://doi.org/10.1038/s43018-025-01058-2"
      }
    ],
    "asOf": "2026-12-19",
    "cancers": [
      "cholangiocarcinoma"
    ],
    "drugs": [
      "sintilimab",
      "lenvatinib"
    ]
  },
  {
    "kind": "paper",
    "id": "paper-mooradian-cryo-2024",
    "name": "Cryoablation and post-progression immune checkpoint inhibition in metastatic melanoma: a phase II trial",
    "pmid": "39191779",
    "doi": "10.1038/s41467-024-51722-x",
    "year": 2024,
    "journal": "Nature Communications",
    "authors": "Mooradian MJ, Fintelmann FJ, LaSalle TJ, et al.",
    "paperType": "nonrandomized-trial",
    "studyRole": "primary-report",
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT03290677",
        "url": "https://clinicaltrials.gov/study/NCT03290677"
      }
    ],
    "trials": [
      "mooradian-cryo"
    ],
    "tldr": "Some melanoma deposits shrank after doctors froze a growing tumour and continued immunotherapy.",
    "summary": "This report covers the melanoma cohort. Doctors froze a growing metastasis while patients were on checkpoint inhibitors and assessed response in other lesions.",
    "findings": [
      "Among 17 patients who continued immunotherapy, four had a partial response and three had stable disease.",
      "The procedure safety analysis included 18 people. One patient had severe pain and a bone infection."
    ],
    "caveats": [
      "The study had no concurrent control group.",
      "The authors reported no new severe immune-related adverse events. Table 2 grades a flare of existing adrenal insufficiency as grade 4, while the text reports no grade 4 or 5 events related to treatment or the procedure."
    ],
    "whatItMeans": "The study met its safety, feasibility and response criteria. It cannot show how often tumours would have shrunk with continued immunotherapy alone.",
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT03290677"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11349953/"
      },
      {
        "label": "PubMed",
        "url": "https://pubmed.ncbi.nlm.nih.gov/39191779/"
      },
      {
        "label": "Journal",
        "url": "https://doi.org/10.1038/s41467-024-51722-x"
      }
    ],
    "asOf": "2026-12-19",
    "cancers": [
      "melanoma"
    ],
    "drugs": [
      "nivolumab",
      "pembrolizumab"
    ]
  },
  {
    "kind": "paper",
    "id": "paper-wang-nkg2d-2025",
    "name": "NKG2D CAR-NK adoptive cellular immunotherapy combined with or without PD-1 blockade in the treatment of patients with metastatic colorectal cancer: an exploratory study",
    "pmid": "41117996",
    "doi": "10.1007/s00262-025-04196-9",
    "year": 2025,
    "journal": "Cancer Immunology, Immunotherapy",
    "authors": "Wang D, Li B, Shen G, et al.",
    "paperType": "nonrandomized-trial",
    "studyRole": "primary-report",
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT05213195",
        "url": "https://clinicaltrials.gov/study/NCT05213195"
      }
    ],
    "trials": [
      "wang-nkg2d"
    ],
    "tldr": "Researchers tested engineered natural killer cells in people with metastatic colorectal cancer.",
    "summary": "In the expansion stage, patients received chemotherapy to lower lymphocyte counts before infusions of engineered natural killer cells. One cohort also received a checkpoint inhibitor.",
    "findings": [
      "All six patients had a grade 3 or 4 treatment-related adverse event. The authors attributed blood count changes to preparatory chemotherapy.",
      "One patient had stable disease and five had progression."
    ],
    "caveats": [
      "The study had no concurrent control group.",
      "The two small cohorts cannot establish whether adding checkpoint blockade changed survival."
    ],
    "whatItMeans": "Stable disease was the best response observed. Later treatment and supportive care complicate interpretation of survival.",
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT05213195"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC12540238/"
      },
      {
        "label": "PubMed",
        "url": "https://pubmed.ncbi.nlm.nih.gov/41117996/"
      },
      {
        "label": "Journal",
        "url": "https://doi.org/10.1007/s00262-025-04196-9"
      }
    ],
    "asOf": "2026-12-19",
    "cancers": [
      "colorectal"
    ],
    "drugs": []
  }
];
