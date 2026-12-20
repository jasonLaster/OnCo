import type { PaperInput, TrialInput } from "@/lib/schema";

export const trialsPool629: TrialInput[] = [
  {
    "asOf": "2026-12-20",
    "tldr": "Researchers followed people who received one of two versions of trastuzumab with paclitaxel. The survival estimates leave room for a difference in either direction.",
    "summary": "This follow-up compared survival and side effects with a trastuzumab biosimilar and European reference trastuzumab. Both groups started with paclitaxel.",
    "cancers": [
      "breast-cancer"
    ],
    "drugs": [
      "trastuzumab",
      "paclitaxel"
    ],
    "kind": "trial",
    "id": "reflections-b327-02",
    "name": "REFLECTIONS B327-02",
    "nct": "NCT01989676",
    "phase": "3",
    "setting": "first-line HER2-positive metastatic breast cancer",
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT01989676"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8847243/"
      }
    ],
    "keyPapers": [
      "paper-reflections-b327-02-long-term-2022"
    ]
  },
  {
    "asOf": "2026-12-20",
    "tldr": "A small group stayed on avelumab for at least two years. Some continued even after scans showed the cancer had grown.",
    "summary": "The authors pooled first-line and previously treated groups. They described responses among patients who received avelumab for at least two years.",
    "cancers": [
      "nsclc"
    ],
    "drugs": [
      "avelumab"
    ],
    "kind": "trial",
    "id": "javelin-solid-tumor",
    "name": "JAVELIN Solid Tumor",
    "nct": "NCT01772004",
    "phase": "1",
    "setting": "advanced non-small-cell lung cancer",
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT01772004"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9066292/"
      }
    ],
    "keyPapers": [
      "paper-javelin-solid-tumor-long-term-nsclc-2022"
    ]
  }
];

export const papersPool629: PaperInput[] = [
  {
    "asOf": "2026-12-20",
    "tldr": "People with different lengths of a genetic change in their leukaemia had different survival estimates. These comparisons cannot tell us who should receive gilteritinib.",
    "summary": "ADMIRAL compared gilteritinib with salvage chemotherapy. This analysis grouped patients by genetic changes at study entry and examined paired samples from people whose leukaemia returned on gilteritinib.",
    "cancers": [
      "aml"
    ],
    "drugs": [
      "gilteritinib"
    ],
    "kind": "paper",
    "id": "paper-admiral-molecular-profile-2022",
    "name": "Molecular profile of FLT3-mutated relapsed/refractory patients with AML in the phase 3 ADMIRAL study of gilteritinib",
    "pmid": "35130342",
    "doi": "10.1182/bloodadvances.2021006489",
    "journal": "Blood Advances",
    "year": 2022,
    "authors": "Smith CC et al.",
    "paperType": "rct",
    "studyRole": "biomarker-substudy",
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT02421939"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9006281/"
      },
      {
        "label": "DOI",
        "url": "https://doi.org/10.1182/bloodadvances.2021006489"
      },
      {
        "label": "Correction",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9681930/"
      }
    ],
    "trials": [
      "admiral"
    ],
    "whatItMeans": "Testing at relapse can reveal changes that were absent in the first sample. The study cannot identify which treatment to choose after relapse.",
    "caveats": [
      "The analysis did not adjust for multiple comparisons. The journal correction identifies the group discussed as having both DNMT3A and NPM1 mutations."
    ],
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC9006281",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9006281/",
      "accessed": "2026-12-20"
    },
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT02421939",
        "relation": "parent-trial",
        "statedIn": "abstract",
        "url": "https://clinicaltrials.gov/study/NCT02421939"
      }
    ]
  },
  {
    "asOf": "2026-12-20",
    "tldr": "Researchers followed people who received one of two versions of trastuzumab with paclitaxel. The survival estimates leave room for a difference in either direction.",
    "summary": "This follow-up compared survival and side effects with a trastuzumab biosimilar and European reference trastuzumab. Both groups started with paclitaxel.",
    "cancers": [
      "breast-cancer"
    ],
    "drugs": [
      "trastuzumab",
      "paclitaxel"
    ],
    "kind": "paper",
    "id": "paper-reflections-b327-02-long-term-2022",
    "name": "Long-Term Safety and Effectiveness of PF-05280014 (a Trastuzumab Biosimilar) Treatment in Patients with HER2-Positive Metastatic Breast Cancer: Updated Results of a Randomized, Double-Blind Study",
    "pmid": "35133617",
    "doi": "10.1007/s40259-021-00513-7",
    "journal": "BioDrugs",
    "year": 2022,
    "authors": "Li RK et al.",
    "paperType": "rct",
    "studyRole": "updated-analysis",
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT01989676"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8847243/"
      },
      {
        "label": "DOI",
        "url": "https://doi.org/10.1007/s40259-021-00513-7"
      }
    ],
    "trials": [
      "reflections-b327-02"
    ],
    "whatItMeans": "The survival analysis alone cannot establish that the two versions work equally well.",
    "caveats": [
      "The analysis of time to the last trastuzumab dose was added later. Safety after day 378 describes only people still in the study."
    ],
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC8847243",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8847243/",
      "accessed": "2026-12-20"
    },
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT01989676",
        "relation": "parent-trial",
        "statedIn": "trial-registration",
        "url": "https://clinicaltrials.gov/study/NCT01989676"
      },
      {
        "registry": "EudraCT",
        "id": "2013-001352-34",
        "statedIn": "trial-registration"
      }
    ]
  },
  {
    "asOf": "2026-12-20",
    "tldr": "Women who reported less fatigue tended to report better quality of life both at the start of rehabilitation and a year later.",
    "summary": "The researchers studied links between symptoms, mood and daily functioning. Fatigue and emotional functioning were closely linked to quality of life in the network analysis at one year.",
    "cancers": [
      "breast-cancer"
    ],
    "drugs": [],
    "kind": "paper",
    "id": "paper-brex-quality-of-life-network-2022",
    "name": "A graphical LASSO analysis of global quality of life, sub scales of the EORTC QLQ-C30 instrument and depression in early breast cancer",
    "pmid": "35136160",
    "doi": "10.1038/s41598-022-06138-2",
    "journal": "Scientific Reports",
    "year": 2022,
    "authors": "Poikonen-Saksela P et al.",
    "paperType": "observational",
    "studyRole": "secondary-analysis",
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT00639210"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8826362/"
      },
      {
        "label": "DOI",
        "url": "https://doi.org/10.1038/s41598-022-06138-2"
      }
    ],
    "trials": [
      "brex"
    ],
    "whatItMeans": "The findings give patients and clinicians a reason to discuss both tiredness and emotional health during recovery.",
    "caveats": [
      "Table 1 labels the scores as means, while the abstract calls the global score a median. Higher symptom and depression scores represent fewer symptoms. The associations cannot establish cause."
    ],
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC8826362",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8826362/",
      "accessed": "2026-12-20"
    },
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT00639210",
        "relation": "parent-trial",
        "statedIn": "abstract",
        "url": "https://clinicaltrials.gov/study/NCT00639210"
      }
    ]
  },
  {
    "asOf": "2026-12-20",
    "tldr": "A small group stayed on avelumab for at least two years. Some continued even after scans showed the cancer had grown.",
    "summary": "The authors pooled first-line and previously treated groups. They described responses among patients who received avelumab for at least two years.",
    "cancers": [
      "nsclc"
    ],
    "drugs": [
      "avelumab"
    ],
    "kind": "paper",
    "id": "paper-javelin-solid-tumor-long-term-nsclc-2022",
    "name": "Long-term avelumab in advanced non-small-cell lung cancer: summaries and post hoc analyses from JAVELIN Solid Tumor",
    "pmid": "35144482",
    "doi": "10.2217/fon-2021-0930",
    "journal": "Future Oncology",
    "year": 2022,
    "authors": "Hrinczenko B et al.",
    "paperType": "nonrandomized-trial",
    "studyRole": "secondary-analysis",
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT01772004"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9066292/"
      },
      {
        "label": "DOI",
        "url": "https://doi.org/10.2217/fon-2021-0930"
      },
      {
        "label": "JAVELIN Lung 200",
        "url": "https://clinicaltrials.gov/study/NCT02395172"
      }
    ],
    "trials": [
      "javelin-solid-tumor"
    ],
    "whatItMeans": "These results describe people who were able to stay on treatment. They cannot predict the chances of response for someone starting avelumab.",
    "caveats": [
      "Selection by time on treatment prevents estimating the effect of continuing therapy. The abstract lists NCT02395172, which registers JAVELIN Lung 200. JAVELIN Solid Tumor is NCT01772004."
    ],
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC9066292",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9066292/",
      "accessed": "2026-12-20"
    },
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT01772004",
        "relation": "parent-trial",
        "statedIn": "methods",
        "url": "https://clinicaltrials.gov/study/NCT01772004",
        "conflictsWith": "NCT02395172",
        "note": "The Methods identify JAVELIN Solid Tumor. The abstract lists the identifier for JAVELIN Lung 200."
      }
    ]
  }
];
