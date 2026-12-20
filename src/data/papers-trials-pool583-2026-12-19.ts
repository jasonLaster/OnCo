import type { PaperInput, TrialInput } from "@/lib/schema";

export const trialsPool583: TrialInput[] = [
  {
    "kind": "trial",
    "id": "cohen-diet",
    "name": "Ketogenic diet and physical function in ovarian and endometrial cancer",
    "phase": "not-applicable",
    "nct": "NCT03171506",
    "keyPapers": [
      "paper-cohen-diet-function-2018"
    ],
    "setting": "Women with ovarian or endometrial cancer",
    "result": "Of 73 women randomly assigned to a diet, 45 completed it.",
    "tldr": "Women who completed a ketogenic diet reported better physical function than those who completed a high-fibre diet in one adjusted analysis.",
    "summary": "The trial compared a ketogenic diet with American Cancer Society dietary guidance. The physical function result was less clear when researchers also accounted for fat loss. There was no clear difference in mental function.",
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT03171506"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC6163837/"
      }
    ],
    "asOf": "2026-12-19",
    "cancers": [
      "ovarian",
      "endometrial"
    ],
    "technologies": [
      "metabolic-therapy"
    ]
  },
  {
    "kind": "trial",
    "id": "amaral-ketogenic",
    "name": "Supervised ketogenic diet during chemoradiation for glioblastoma",
    "phase": "1",
    "nct": "NCT03451799",
    "keyPapers": [
      "paper-amaral-ketogenic-glioblastoma-2025"
    ],
    "setting": "Recently diagnosed glioblastoma during chemoradiation",
    "result": "All 17 evaluable participants met the weight safety goal.",
    "tldr": "None of the evaluable participants met the study definition of excessive weight loss during a supervised ketogenic diet.",
    "summary": "Participants received standard chemoradiation for newly diagnosed glioblastoma. The study assessed weight and body mass index weekly. Some participants experienced constipation, including one severe episode.",
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT03451799"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC12215994/"
      }
    ],
    "asOf": "2026-12-19",
    "cancers": [
      "glioblastoma"
    ],
    "technologies": [
      "ketogenic-diet-glioblastoma"
    ]
  },
  {
    "kind": "trial",
    "id": "dorff-fasting",
    "name": "Fasting around platinum chemotherapy",
    "phase": "not-applicable",
    "nct": "NCT00936364",
    "keyPapers": [
      "paper-dorff-platinum-fasting-2016"
    ],
    "setting": "Several solid tumours treated with platinum chemotherapy",
    "result": "The researchers reported no grade 3 or 4 toxicities attributed to fasting among 20 participants.",
    "tldr": "Researchers recorded mild or moderate symptoms during fasting around platinum chemotherapy.",
    "summary": "Successive groups fasted for longer periods. Symptoms attributed to fasting included fatigue, headache and dizziness. Severe falls in white blood cell counts occurred during chemotherapy in each group.",
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT00936364"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC4901417/"
      }
    ],
    "asOf": "2026-12-19",
    "cancers": [
      "metastatic-cancer"
    ],
    "technologies": [
      "fasting-mimicking-diet"
    ]
  }
];

export const papersPool583: PaperInput[] = [
  {
    "kind": "paper",
    "id": "paper-voss-ergo2-diet-2022",
    "name": "Short-term fasting in glioma patients: analysis of diet diaries and metabolic parameters of the ERGO2 trial",
    "pmid": "34487222",
    "doi": "10.1007/s00394-021-02666-1",
    "year": 2022,
    "journal": "European Journal of Nutrition",
    "authors": "Voss M, Wenger KJ, von Mettenheim N, et al.",
    "paperType": "rct",
    "studyRole": "secondary-analysis",
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT01754350",
        "url": "https://clinicaltrials.gov/study/NCT01754350"
      }
    ],
    "trials": [
      "ergo2"
    ],
    "findings": [
      "Mean survival was 394 days with the diet and fasting and 374 days with standard advice."
    ],
    "caveats": [
      "People in the standard diet group ate fewer calories than expected. Tumour progression limited later cognitive assessments."
    ],
    "whatItMeans": "The comparison by blood sugar was unplanned. It cannot establish whether lowering blood sugar would delay progression.",
    "tldr": "ERGO2 found no clear difference in global quality of life between the diets during repeat radiation for recurrent glioma.",
    "summary": "The trial compared a calorie-restricted ketogenic diet and intermittent fasting with standard dietary advice. The longer follow-up confirmed the trial missed its main goal of delaying progression.",
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT01754350"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8783850/"
      }
    ],
    "asOf": "2026-12-19",
    "cancers": [
      "glioblastoma"
    ],
    "technologies": [
      "ketogenic-diet-glioblastoma"
    ]
  },
  {
    "kind": "paper",
    "id": "paper-cohen-diet-function-2018",
    "name": "Favorable Effects of a Ketogenic Diet on Physical Function, Perceived Energy, and Food Cravings in Women with Ovarian or Endometrial Cancer: A Randomized, Controlled Trial",
    "pmid": "30200193",
    "doi": "10.3390/nu10091187",
    "year": 2018,
    "journal": "Nutrients",
    "authors": "Cohen CW, Fontaine KR, Arend RC, et al.",
    "paperType": "rct",
    "studyRole": "secondary-analysis",
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT03171506",
        "url": "https://clinicaltrials.gov/study/NCT03171506"
      }
    ],
    "trials": [
      "cohen-diet"
    ],
    "findings": [
      "Of 73 women randomly assigned to a diet, 45 completed it."
    ],
    "caveats": [
      "The analysis of people who finished the diet may miss different experiences among those who left."
    ],
    "whatItMeans": "The energy finding came from a comparison over time within the ketogenic group without chemotherapy. The comparison between diets showed no clear difference in energy.",
    "tldr": "Women who completed a ketogenic diet reported better physical function than those who completed a high-fibre diet in one adjusted analysis.",
    "summary": "The trial compared a ketogenic diet with American Cancer Society dietary guidance. The physical function result was less clear when researchers also accounted for fat loss. There was no clear difference in mental function.",
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT03171506"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC6163837/"
      }
    ],
    "asOf": "2026-12-19",
    "cancers": [
      "ovarian",
      "endometrial"
    ],
    "technologies": [
      "metabolic-therapy"
    ]
  },
  {
    "kind": "paper",
    "id": "paper-amaral-ketogenic-glioblastoma-2025",
    "name": "A phase 1 safety and feasibility trial of a ketogenic diet plus standard of care for patients with recently diagnosed glioblastoma",
    "pmid": "40595067",
    "doi": "10.1038/s41598-025-06675-6",
    "year": 2025,
    "journal": "Scientific Reports",
    "authors": "Amaral LJ, Gresham G, Kim S, et al.",
    "paperType": "nonrandomized-trial",
    "studyRole": "primary-report",
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT03451799",
        "url": "https://clinicaltrials.gov/study/NCT03451799"
      }
    ],
    "trials": [
      "amaral-ketogenic"
    ],
    "findings": [
      "All 17 evaluable participants met the weight safety goal."
    ],
    "caveats": [
      "The analysis excluded early withdrawals. The text describes no clear survival associations, but the exploratory supplement reports nominal associations for age with overall survival and tumour MGMT methylation with progression-free survival."
    ],
    "whatItMeans": "This small study had no comparison group. It cannot show whether the diet changes survival.",
    "tldr": "None of the evaluable participants met the study definition of excessive weight loss during a supervised ketogenic diet.",
    "summary": "Participants received standard chemoradiation for newly diagnosed glioblastoma. The study assessed weight and body mass index weekly. Some participants experienced constipation, including one severe episode.",
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT03451799"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC12215994/"
      }
    ],
    "asOf": "2026-12-19",
    "cancers": [
      "glioblastoma"
    ],
    "technologies": [
      "ketogenic-diet-glioblastoma"
    ]
  },
  {
    "kind": "paper",
    "id": "paper-dorff-platinum-fasting-2016",
    "name": "Safety and feasibility of fasting in combination with platinum-based chemotherapy",
    "pmid": "27282289",
    "doi": "10.1186/s12885-016-2370-6",
    "year": 2016,
    "journal": "BMC Cancer",
    "authors": "Dorff TB, Groshen S, Garcia A, et al.",
    "paperType": "nonrandomized-trial",
    "studyRole": "primary-report",
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT00936364",
        "url": "https://clinicaltrials.gov/study/NCT00936364"
      }
    ],
    "trials": [
      "dorff-fasting"
    ],
    "findings": [
      "The researchers reported no grade 3 or 4 toxicities attributed to fasting among 20 participants."
    ],
    "caveats": [
      "The groups were small and received different chemotherapy regimens. Some participants had already had surgery."
    ],
    "whatItMeans": "Without random assignment or a group eating normally, the study cannot show whether fasting prevents chemotherapy side effects.",
    "tldr": "Researchers recorded mild or moderate symptoms during fasting around platinum chemotherapy.",
    "summary": "Successive groups fasted for longer periods. Symptoms attributed to fasting included fatigue, headache and dizziness. Severe falls in white blood cell counts occurred during chemotherapy in each group.",
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT00936364"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC4901417/"
      }
    ],
    "asOf": "2026-12-19",
    "cancers": [
      "metastatic-cancer"
    ],
    "technologies": [
      "fasting-mimicking-diet"
    ]
  }
];
