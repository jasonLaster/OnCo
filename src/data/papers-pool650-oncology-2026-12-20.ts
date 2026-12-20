import type { PaperInput, TrialInput } from "@/lib/schema";

export const trialsPool650: TrialInput[] = [
  {
    "kind": "trial",
    "asOf": "2026-12-20",
    "id": "hu-cervical-nact",
    "name": "Hu cervical cancer neoadjuvant chemotherapy trial",
    "nct": "NCT03308591",
    "phase": "3",
    "status": "completed",
    "sponsor": "Huazhong University of Science and Technology",
    "enrolled": 774,
    "setting": "Bulky cervical cancer before primary treatment",
    "tldr": "Hu and colleagues found no clear survival difference between chemotherapy before surgery and primary surgery for bulky cervical cancer.",
    "summary": "The trial in China compared cisplatin and paclitaxel before surgery with primary surgery for stage IB3 or IIA2 cervical cancer. Of 774 enrolled patients, the report describes 369 and 368 randomly assigned to the two groups. The confidence intervals for both survival hazard ratios crossed no effect.",
    "result": "Hu and colleagues found no clear survival difference between chemotherapy before surgery and primary surgery for bulky cervical cancer.",
    "drugs": [
      "cisplatin",
      "paclitaxel"
    ],
    "cancers": [
      "locally-advanced-cervical-cancer"
    ],
    "links": [
      {
        "label": "Full report",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9724322/"
      },
      {
        "label": "NCT03308591",
        "url": "https://clinicaltrials.gov/study/NCT03308591"
      }
    ],
    "keyPapers": [
      "paper-hu-cervical-nact-surgery"
    ]
  },
  {
    "kind": "trial",
    "asOf": "2026-12-20",
    "id": "phedra",
    "name": "PHEDRA",
    "nct": "NCT03588091",
    "phase": "3",
    "status": "completed",
    "sponsor": "Jiangsu HengRui Medicine Co., Ltd.",
    "enrolled": 355,
    "setting": "Early or locally advanced HER2-positive breast cancer before surgery",
    "tldr": "Adding pyrotinib to trastuzumab and docetaxel before breast cancer surgery increased complete pathological responses and severe diarrhoea.",
    "summary": "PHEDRA enrolled women with early or locally advanced HER2-positive breast cancer in China. Central review found no residual invasive cancer in the breast or sampled lymph nodes in 41.0% with pyrotinib and 22.0% with placebo. Both groups also received trastuzumab and docetaxel.",
    "result": "Adding pyrotinib to trastuzumab and docetaxel before breast cancer surgery increased complete pathological responses and severe diarrhoea.",
    "drugs": [
      "pyrotinib",
      "trastuzumab",
      "docetaxel"
    ],
    "cancers": [
      "breast-cancer"
    ],
    "links": [
      {
        "label": "Full report",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9795751/"
      },
      {
        "label": "NCT03588091",
        "url": "https://clinicaltrials.gov/study/NCT03588091"
      }
    ],
    "keyPapers": [
      "paper-phedra-neoadjuvant"
    ]
  }
];

export const papersPool650: PaperInput[] = [
  {
    "whatItMeans": "The trial leaves open whether chemotherapy before surgery changes survival. Later treatment choices among non-responders were not randomised.",
    "asOf": "2026-12-20",
    "kind": "paper",
    "id": "paper-hu-cervical-nact-surgery",
    "name": "Neoadjuvant chemotherapy for patients with international federation of gynecology and obstetrics stages IB3 and IIA2 cervical cancer: a multicenter prospective trial",
    "journal": "BMC cancer",
    "authors": "Hu Y, Han Y, Shen Y, et al.",
    "year": 2022,
    "pmid": "36471257",
    "doi": "10.1186/s12885-022-10355-3",
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC9724322",
      "accessed": "2026-12-20",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9724322/"
    },
    "paperType": "rct",
    "studyRole": "primary-report",
    "trials": [
      "hu-cervical-nact"
    ],
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT03308591",
        "url": "https://clinicaltrials.gov/study/NCT03308591"
      }
    ],
    "links": [
      {
        "label": "Full report",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9724322/"
      },
      {
        "label": "NCT03308591",
        "url": "https://clinicaltrials.gov/study/NCT03308591"
      }
    ],
    "cancers": [
      "locally-advanced-cervical-cancer"
    ],
    "drugs": [
      "cisplatin",
      "paclitaxel"
    ],
    "tldr": "Hu and colleagues found no clear survival difference between chemotherapy before surgery and primary surgery for bulky cervical cancer.",
    "summary": "The trial in China compared cisplatin and paclitaxel before surgery with primary surgery for stage IB3 or IIA2 cervical cancer. Of 774 enrolled patients, the report describes 369 and 368 randomly assigned to the two groups. The confidence intervals for both survival hazard ratios crossed no effect.",
    "caveats": [
      "Stage and tumour size differed at baseline. The registry uses IB2 where the report uses IB3.",
      "Response and subsequent treatment groups were observational. The authors label estimates from Cox models as odds ratios."
    ]
  },
  {
    "whatItMeans": "The questionnaires describe early changes among people who completed both assessments. Later scores reflect those still able to continue treatment.",
    "asOf": "2026-12-20",
    "kind": "paper",
    "id": "paper-invictus-quality-of-life",
    "name": "Patient-reported outcomes in individuals with advanced gastrointestinal stromal tumor treated with ripretinib in the fourth-line setting: analysis from the phase 3 INVICTUS trial",
    "journal": "BMC cancer",
    "authors": "Schöffski P, George S, Heinrich MC, et al.",
    "year": 2022,
    "pmid": "36514034",
    "doi": "10.1186/s12885-022-10379-9",
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC9746146",
      "accessed": "2026-12-20",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9746146/"
    },
    "paperType": "rct",
    "studyRole": "secondary-analysis",
    "trials": [
      "invictus"
    ],
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT03353753",
        "url": "https://clinicaltrials.gov/study/NCT03353753"
      }
    ],
    "links": [
      {
        "label": "Full report",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9746146/"
      },
      {
        "label": "NCT03353753",
        "url": "https://clinicaltrials.gov/study/NCT03353753"
      }
    ],
    "cancers": [
      "gist"
    ],
    "drugs": [
      "ripretinib"
    ],
    "tldr": "In INVICTUS, patients with advanced gastrointestinal stromal tumours who completed questionnaires reported stable physical function on ripretinib and a decline on placebo.",
    "summary": "Patients with advanced gastrointestinal stromal tumours completed questionnaires before treatment and at the start of the next cycle. Scores for physical and role function favoured ripretinib. In a separate analysis within the ripretinib group, the difference in quality of life by hair loss fell below the threshold for a meaningful change.",
    "caveats": [
      "Fewer placebo recipients completed the next assessment. The tests were nominal and the hair loss analysis was exploratory.",
      "Table 2 lists 85 ripretinib recipients while the patient population text describes 84 during double-blind treatment."
    ]
  },
  {
    "whatItMeans": "These results describe patients with sarcomatoid features. They cannot tell us whether those features change the benefit of immunotherapy.",
    "asOf": "2026-12-20",
    "kind": "paper",
    "id": "paper-checkmate-214-sarcomatoid-five-years",
    "name": "Long-term outcomes with nivolumab plus ipilimumab versus sunitinib in first-line treatment of patients with advanced sarcomatoid renal cell carcinoma",
    "journal": "Journal for immunotherapy of cancer",
    "authors": "Rini BI, Signoretti S, Choueiri TK, et al.",
    "year": 2022,
    "pmid": "36549781",
    "doi": "10.1136/jitc-2022-005445",
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC9791431",
      "accessed": "2026-12-20",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9791431/"
    },
    "paperType": "rct",
    "studyRole": "secondary-analysis",
    "trials": [
      "checkmate-214"
    ],
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT02231749",
        "url": "https://clinicaltrials.gov/study/NCT02231749"
      }
    ],
    "links": [
      {
        "label": "Full report",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9791431/"
      },
      {
        "label": "NCT02231749",
        "url": "https://clinicaltrials.gov/study/NCT02231749"
      }
    ],
    "cancers": [
      "rcc"
    ],
    "drugs": [
      "nivolumab",
      "ipilimumab",
      "sunitinib"
    ],
    "tldr": "In an exploratory CheckMate 214 subgroup with sarcomatoid kidney cancer, median survival was longer with nivolumab plus ipilimumab than with sunitinib.",
    "summary": "The analysis included 139 previously untreated patients with advanced kidney cancer, sarcomatoid features and intermediate or poor risk. After at least five years of follow-up, median overall survival was 48.6 months with nivolumab plus ipilimumab and 14.2 months with sunitinib.",
    "caveats": [
      "The sarcomatoid analysis was post hoc. The PD-L1 groups do not establish a difference in treatment effect.",
      "The text gives 71 as the upper confidence limit for the overall survival hazard ratio. Figure 1A shows 0.71."
    ]
  },
  {
    "whatItMeans": "More women had no invasive cancer at surgery with pyrotinib, but severe diarrhoea was also more common. Longer follow-up is needed to assess recurrence.",
    "asOf": "2026-12-20",
    "kind": "paper",
    "id": "paper-phedra-neoadjuvant",
    "name": "Neoadjuvant pyrotinib, trastuzumab, and docetaxel for HER2-positive breast cancer (PHEDRA): a double-blind, randomized phase 3 trial",
    "journal": "BMC medicine",
    "authors": "Wu J, Jiang Z, Liu Z, et al.",
    "year": 2022,
    "pmid": "36575513",
    "doi": "10.1186/s12916-022-02708-3",
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC9795751",
      "accessed": "2026-12-20",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9795751/"
    },
    "paperType": "rct",
    "studyRole": "primary-report",
    "trials": [
      "phedra"
    ],
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT03588091",
        "url": "https://clinicaltrials.gov/study/NCT03588091"
      }
    ],
    "links": [
      {
        "label": "Full report",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9795751/"
      },
      {
        "label": "NCT03588091",
        "url": "https://clinicaltrials.gov/study/NCT03588091"
      }
    ],
    "cancers": [
      "breast-cancer"
    ],
    "drugs": [
      "pyrotinib",
      "trastuzumab",
      "docetaxel"
    ],
    "tldr": "Adding pyrotinib to trastuzumab and docetaxel before breast cancer surgery increased complete pathological responses and severe diarrhoea.",
    "summary": "PHEDRA enrolled women with early or locally advanced HER2-positive breast cancer in China. Central review found no residual invasive cancer in the breast or sampled lymph nodes in 41.0% with pyrotinib and 22.0% with placebo. Both groups also received trastuzumab and docetaxel.",
    "caveats": [
      "Survival data were immature. A complete pathological response does not establish how long patients will live."
    ]
  }
];
