import type { PaperInput, TrialInput } from "@/lib/schema";

export const kovHipecTrial: TrialInput = {
  "id": "kov-hipec-01",
  "name": "KOV-HIPEC-01",
  "kind": "trial",
  "phase": "2/3",
  "status": "completed",
  "nct": "NCT01091636",
  "setting": "Primary ovarian cancer undergoing cytoreductive surgery",
  "enrolled": 184,
  "cancers": [
    "ovarian"
  ],
  "asOf": "2026-12-20",
  "tldr": "Researchers tested adding heated chemotherapy in the abdomen during surgery for ovarian cancer.",
  "summary": "People with ovarian cancer reported no clear difference in overall quality of life between surgery with and without heated chemotherapy in the abdomen.",
  "links": [
    {
      "label": "Full text",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9250851/"
    },
    {
      "label": "Journal article",
      "url": "https://doi.org/10.3802/jgo.2022.33.e54"
    },
    {
      "label": "NCT01091636",
      "url": "https://clinicaltrials.gov/study/NCT01091636"
    },
    {
      "label": "Accompanying commentary",
      "url": "https://doi.org/10.3802/jgo.2022.33.e68"
    }
  ],
  "keyPapers": [
    "paper-kov-hipec-quality-of-life"
  ]
};

export const papers641: PaperInput[] = [
  {
    "kind": "paper",
    "id": "paper-cll14-venetoclax-exposure",
    "name": "Venetoclax exposure and outcomes in CLL14",
    "asOf": "2026-12-20",
    "tldr": "Among people taking venetoclax with obinutuzumab for chronic lymphocytic leukaemia, researchers found no clear link between drug exposure and time without disease progression.",
    "summary": "The drug concentration model drew on CLL14 and GP28331. The outcome analysis used only the combination arm of CLL14. Exposure was modelled and participants were not randomly assigned to different exposure levels.",
    "pmid": "35708885",
    "doi": "10.1007/s12325-022-02170-w",
    "authors": "Samineni D, Gibiansky L, Wang B, et al.",
    "journal": "Advances in therapy",
    "year": 2022,
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9309146/"
      },
      {
        "label": "Journal article",
        "url": "https://doi.org/10.1007/s12325-022-02170-w"
      },
      {
        "label": "NCT02242942",
        "url": "https://clinicaltrials.gov/study/NCT02242942"
      },
      {
        "label": "GP28331 (NCT02339181 is an alias)",
        "url": "https://clinicaltrials.gov/study/NCT01685892"
      }
    ],
    "trials": [
      "cll14"
    ],
    "cancers": [
      "cll"
    ],
    "paperType": "observational",
    "studyRole": "secondary-analysis",
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC9309146",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9309146/",
      "accessed": "2026-12-20"
    },
    "pubmedIndex": {
      "pmid": "35708885",
      "doi": "10.1007/s12325-022-02170-w",
      "pmcid": "PMC9309146",
      "publicationTypes": [
        "Clinical Trial, Phase I",
        "Journal Article",
        "Research Support, Non-U.S. Gov't"
      ],
      "registrations": [
        "NCT02242942",
        "NCT02339181"
      ]
    },
    "cohorts": [
      {
        "name": "Exposure and response",
        "n": 203,
        "role": "study-cohort"
      },
      {
        "name": "Pharmacokinetics across both studies",
        "n": 274,
        "role": "study-cohort"
      }
    ],
    "whatItMeans": "This study cannot tell us what would happen if the dose changed.",
    "caveats": [
      "Exposure was modelled and participants were not randomly assigned to different exposure levels."
    ],
    "participants": 274
  },
  {
    "kind": "paper",
    "id": "paper-kov-hipec-quality-of-life",
    "name": "Quality of life after ovarian cancer surgery in KOV-HIPEC-01",
    "asOf": "2026-12-20",
    "tldr": "People with ovarian cancer reported no clear difference in overall quality of life between surgery with and without heated chemotherapy in the abdomen.",
    "summary": "The study compared questionnaire scores over time after primary or interval surgery. Fewer people provided answers later on. The results cannot rule out a difference. The abstract and Results give different recruitment end dates.",
    "pmid": "35712968",
    "doi": "10.3802/jgo.2022.33.e54",
    "authors": "Kim JH, Lee DE, Lee Y, et al.",
    "journal": "Journal of gynecologic oncology",
    "year": 2022,
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9250851/"
      },
      {
        "label": "Journal article",
        "url": "https://doi.org/10.3802/jgo.2022.33.e54"
      },
      {
        "label": "NCT01091636",
        "url": "https://clinicaltrials.gov/study/NCT01091636"
      },
      {
        "label": "Accompanying commentary",
        "url": "https://doi.org/10.3802/jgo.2022.33.e68"
      }
    ],
    "trials": [
      "kov-hipec-01"
    ],
    "cancers": [
      "ovarian"
    ],
    "paperType": "rct",
    "studyRole": "secondary-analysis",
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC9250851",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9250851/",
      "accessed": "2026-12-20"
    },
    "pubmedIndex": {
      "pmid": "35712968",
      "doi": "10.3802/jgo.2022.33.e54",
      "pmcid": "PMC9250851",
      "publicationTypes": [
        "Journal Article",
        "Randomized Controlled Trial",
        "Research Support, Non-U.S. Gov't"
      ],
      "registrations": [
        "NCT01091636"
      ]
    },
    "cohorts": [
      {
        "name": "Randomised",
        "n": 184,
        "role": "study-cohort"
      },
      {
        "name": "Baseline questionnaires",
        "n": 165,
        "role": "study-cohort"
      }
    ],
    "whatItMeans": "The findings describe people who completed questionnaires during follow-up.",
    "caveats": [
      "The abstract and Results give different recruitment end dates."
    ],
    "participants": 184
  },
  {
    "kind": "paper",
    "id": "paper-oak-inflammation",
    "name": "Inflammation and survival in OAK",
    "asOf": "2026-12-20",
    "tldr": "People with a higher ratio of neutrophils to lymphocytes before treatment had shorter survival in both treatment groups.",
    "summary": "This post hoc analysis compared people with previously treated advanced non-small cell lung cancer within each treatment group. The overall interaction test did not establish that the blood count ratio could guide treatment choice. The combined marker analyses use different reference groups in the Results.",
    "pmid": "35727053",
    "doi": "10.1002/cncr.34348",
    "authors": "Cortellini A, Ricciuti B, Borghaei H, et al.",
    "journal": "Cancer",
    "year": 2022,
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11497250/"
      },
      {
        "label": "Journal article",
        "url": "https://doi.org/10.1002/cncr.34348"
      },
      {
        "label": "NCT02008227",
        "url": "https://clinicaltrials.gov/study/NCT02008227"
      }
    ],
    "trials": [
      "oak"
    ],
    "cancers": [
      "nsclc"
    ],
    "paperType": "observational",
    "studyRole": "biomarker-substudy",
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC11497250",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11497250/",
      "accessed": "2026-12-20"
    },
    "pubmedIndex": {
      "pmid": "35727053",
      "doi": "10.1002/cncr.34348",
      "pmcid": "PMC11497250",
      "publicationTypes": [
        "Clinical Trial, Phase III",
        "Journal Article",
        "Randomized Controlled Trial",
        "Research Support, Non-U.S. Gov't"
      ],
      "registrations": [
        "NCT02008227"
      ]
    },
    "cohorts": [
      {
        "name": "Randomised",
        "n": 1225,
        "role": "study-cohort"
      },
      {
        "name": "Atezolizumab with baseline blood counts",
        "n": 600,
        "role": "study-cohort"
      },
      {
        "name": "Docetaxel with baseline blood counts",
        "n": 575,
        "role": "study-cohort"
      }
    ],
    "whatItMeans": "The blood count ratio may help describe prognosis, but the study cannot tell an individual which drug to choose.",
    "caveats": [
      "The combined marker analyses use different reference groups in the Results."
    ],
    "participants": 1175
  },
  {
    "kind": "paper",
    "id": "paper-panther-pevonedistat",
    "name": "Pevonedistat with azacitidine in PANTHER",
    "asOf": "2026-12-20",
    "tldr": "Adding pevonedistat to azacitidine did not clearly extend the time people lived without a study event.",
    "summary": "The study enrolled people with higher-risk myelodysplastic syndromes, higher-risk chronic myelomonocytic leukaemia or acute myeloid leukaemia with a low blast percentage. Events included death and, for people without acute leukaemia at entry, transformation to acute myeloid leukaemia. The primary test missed its target, so subsequent survival tests are descriptive. Analyses based on cycles received select patients after treatment starts.",
    "pmid": "35728048",
    "doi": "10.1182/bloodadvances.2022007334",
    "authors": "Adès L, Girshova L, Doronin VA, et al.",
    "journal": "Blood advances",
    "year": 2022,
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9631625/"
      },
      {
        "label": "Journal article",
        "url": "https://doi.org/10.1182/bloodadvances.2022007334"
      },
      {
        "label": "NCT03268954",
        "url": "https://clinicaltrials.gov/study/NCT03268954"
      }
    ],
    "trials": [
      "nct03268954"
    ],
    "cancers": [
      "mds",
      "cmml",
      "aml"
    ],
    "paperType": "rct",
    "studyRole": "primary-report",
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC9631625",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9631625/",
      "accessed": "2026-12-20"
    },
    "pubmedIndex": {
      "pmid": "35728048",
      "doi": "10.1182/bloodadvances.2022007334",
      "pmcid": "PMC9631625",
      "publicationTypes": [
        "Clinical Trial, Phase III",
        "Journal Article",
        "Randomized Controlled Trial",
        "Research Support, Non-U.S. Gov't"
      ],
      "registrations": [
        "NCT03268954"
      ]
    },
    "cohorts": [
      {
        "name": "Randomised",
        "n": 454,
        "role": "study-cohort"
      },
      {
        "name": "Higher-risk MDS",
        "n": 324,
        "role": "study-cohort"
      },
      {
        "name": "Higher-risk CMML",
        "n": 27,
        "role": "study-cohort"
      },
      {
        "name": "Low-blast AML",
        "n": 103,
        "role": "study-cohort"
      }
    ],
    "whatItMeans": "The study did not establish a benefit from adding pevonedistat.",
    "caveats": [
      "Analyses based on cycles received select patients after treatment starts."
    ],
    "participants": 454
  }
];
