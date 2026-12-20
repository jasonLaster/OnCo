import type { PaperInput, TrialInput } from "@/lib/schema";

export const trialsPool599: TrialInput[] = [
  {
    "id": "nct03130439",
    "kind": "trial",
    "name": "Abemaciclib alone for previously treated retinoblastoma-positive metastatic triple-negative breast cancer",
    "nct": "NCT03130439",
    "phase": "2",
    "setting": "Abemaciclib alone for previously treated retinoblastoma-positive metastatic triple-negative breast cancer",
    "keyPapers": [
      "paper-goel-abemaciclib-tnbc"
    ],
    "yearReported": 2025,
    "asOf": "2026-12-19",
    "tldr": "No patient had a confirmed tumour response to abemaciclib alone.",
    "summary": "The study closed early because recruitment was slow. Two of the 27 patients could not be assessed for response. Median progression-free survival was 1.94 months and median overall survival was 8.44 months.",
    "cancers": [
      "tnbc"
    ],
    "drugs": [
      "abemaciclib"
    ],
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT03130439"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11995003/"
      }
    ]
  },
  {
    "id": "nct05348278",
    "kind": "trial",
    "name": "Urea cream to prevent hand-foot syndrome during capecitabine treatment for mixed solid tumours",
    "nct": "NCT05348278",
    "phase": "2/3",
    "setting": "Urea cream to prevent hand-foot syndrome during capecitabine treatment for mixed solid tumours",
    "keyPapers": [
      "paper-wongkraisri-urea-capecitabine"
    ],
    "yearReported": 2025,
    "asOf": "2026-12-19",
    "tldr": "The trial did not establish that adding urea cream prevented hand-foot syndrome.",
    "summary": "The trial assigned 109 people to usual care and 107 to usual care with urea cream. The abstract reports hand-foot syndrome in 68 and 60 patients respectively. The Results text gives 66 and 58, while Table 2 gives 70 and 60.",
    "cancers": [
      "colorectal",
      "breast-cancer"
    ],
    "drugs": [
      "capecitabine"
    ],
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT05348278"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11831840/"
      }
    ]
  },
  {
    "id": "nct04245722",
    "kind": "trial",
    "name": "FT596 with or without rituximab in relapsed or refractory B-cell lymphoma",
    "nct": "NCT04245722",
    "phase": "1",
    "setting": "FT596 with or without rituximab in relapsed or refractory B-cell lymphoma",
    "keyPapers": [
      "paper-ghobadi-ft596-lymphoma"
    ],
    "yearReported": 2025,
    "asOf": "2026-12-19",
    "tldr": "Some lymphomas shrank after FT596 with rituximab. Severe side effects were common in both treatment groups.",
    "summary": "Of 89 people enrolled in the report, 86 received treatment. In the group receiving rituximab with FT596, 37 of 68 had an objective response. One dose-limiting event was prolonged severe thrombocytopenia.",
    "cancers": [
      "non-hodgkin-lymphoma"
    ],
    "drugs": [
      "rituximab"
    ],
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT04245722"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11827677/"
      }
    ]
  },
  {
    "id": "nct02348320",
    "kind": "trial",
    "name": "Personalised DNA vaccination after chemotherapy and surgery for residual triple-negative breast cancer",
    "nct": "NCT02348320",
    "phase": "1",
    "setting": "Personalised DNA vaccination after chemotherapy and surgery for residual triple-negative breast cancer",
    "keyPapers": [
      "paper-zhang-tnbc-dna-vaccine"
    ],
    "yearReported": 2024,
    "asOf": "2026-12-19",
    "tldr": "Most vaccinated patients had an immune response. Whether vaccination prevents relapse remains uncertain.",
    "summary": "Of 35 people who consented, 18 received the vaccine. One severe episode of high blood pressure was recorded. Estimated recurrence-free survival at 36 months from the first vaccination was 87.5%.",
    "cancers": [
      "tnbc"
    ],
    "drugs": [],
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT02348320"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11562513/"
      }
    ]
  }
];

export const papersPool599: PaperInput[] = [
  {
    "id": "paper-goel-abemaciclib-tnbc",
    "kind": "paper",
    "name": "A Phase II Study of Abemaciclib for Patients with Retinoblastoma-Positive, Metastatic Triple-Negative Breast Cancer",
    "authors": "Goel S, Jovanović B, et al.",
    "journal": "Clinical cancer research : an official journal of the American Association for Cancer Research",
    "year": 2025,
    "pmid": "39908010",
    "doi": "10.1158/1078-0432.ccr-24-2647",
    "paperType": "nonrandomized-trial",
    "studyRole": "primary-report",
    "trials": [
      "nct03130439"
    ],
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT03130439",
        "url": "https://clinicaltrials.gov/study/NCT03130439",
        "relation": "primary-study"
      }
    ],
    "whatItMeans": "These results give little reason to expect tumour shrinkage with abemaciclib alone in this setting.",
    "caveats": [
      "The study had no control group and missed its response target. The survival caption in panel C of Figure 4 names PD-L1 but labels the estimates by androgen receptor status, so that comparison is omitted. The protocol starts both survival measures at registration in this single-arm study."
    ],
    "participants": 27,
    "findings": [
      "The study closed early because recruitment was slow. Two of the 27 patients could not be assessed for response. Median progression-free survival was 1.94 months and median overall survival was 8.44 months."
    ],
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC11995003",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11995003/",
      "accessed": "2026-12-19"
    },
    "asOf": "2026-12-19",
    "tldr": "No patient had a confirmed tumour response to abemaciclib alone.",
    "summary": "The study closed early because recruitment was slow. Two of the 27 patients could not be assessed for response. Median progression-free survival was 1.94 months and median overall survival was 8.44 months.",
    "cancers": [
      "tnbc"
    ],
    "drugs": [
      "abemaciclib"
    ],
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT03130439"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11995003/"
      }
    ]
  },
  {
    "id": "paper-wongkraisri-urea-capecitabine",
    "kind": "paper",
    "name": "Randomized controlled trial on the efficacy of topical urea-based cream in preventing capecitabine-associated hand-foot syndrome",
    "authors": "Wongkraisri C, Chusuwanrak K, et al.",
    "journal": "BMC cancer",
    "year": 2025,
    "pmid": "39962445",
    "doi": "10.1186/s12885-025-13684-1",
    "paperType": "rct",
    "studyRole": "primary-report",
    "trials": [
      "nct05348278"
    ],
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT05348278",
        "url": "https://clinicaltrials.gov/study/NCT05348278",
        "relation": "primary-study"
      }
    ],
    "whatItMeans": "The conflicting counts make the size of any preventive effect uncertain.",
    "caveats": [
      "The primary outcome was self-reported in an open study. Several percentages and Pearson test results do not match the counts. The registry target was 214 and the paper reports 216 randomised patients."
    ],
    "participants": 216,
    "findings": [
      "The trial assigned 109 people to usual care and 107 to usual care with urea cream. The abstract reports hand-foot syndrome in 68 and 60 patients respectively. The Results text gives 66 and 58, while Table 2 gives 70 and 60."
    ],
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC11831840",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11831840/",
      "accessed": "2026-12-19"
    },
    "asOf": "2026-12-19",
    "tldr": "The trial did not establish that adding urea cream prevented hand-foot syndrome.",
    "summary": "The trial assigned 109 people to usual care and 107 to usual care with urea cream. The abstract reports hand-foot syndrome in 68 and 60 patients respectively. The Results text gives 66 and 58, while Table 2 gives 70 and 60.",
    "cancers": [
      "colorectal",
      "breast-cancer"
    ],
    "drugs": [
      "capecitabine"
    ],
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT05348278"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11831840/"
      }
    ]
  },
  {
    "id": "paper-ghobadi-ft596-lymphoma",
    "kind": "paper",
    "name": "Induced pluripotent stem-cell-derived CD19-directed chimeric antigen receptor natural killer cells in B-cell lymphoma: a phase 1, first-in-human trial",
    "authors": "Ghobadi A, Bachanova V, et al.",
    "journal": "Lancet (London, England)",
    "year": 2025,
    "pmid": "39798981",
    "doi": "10.1016/s0140-6736(24)02462-0",
    "paperType": "nonrandomized-trial",
    "studyRole": "primary-report",
    "trials": [
      "nct04245722"
    ],
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT04245722",
        "url": "https://clinicaltrials.gov/study/NCT04245722",
        "relation": "primary-study"
      }
    ],
    "whatItMeans": "These early results cannot separate the contribution of the cells from that of rituximab and conditioning chemotherapy.",
    "caveats": [
      "The regimens were not randomly assigned. The registry lists 98 participants and defines survival from the first conditioning dose. The paper reports a smaller cohort. The preliminary recommended combination dose was three doses of 1.8 billion cells per cycle."
    ],
    "participants": 86,
    "findings": [
      "Of 89 people enrolled in the report, 86 received treatment. In the group receiving rituximab with FT596, 37 of 68 had an objective response. One dose-limiting event was prolonged severe thrombocytopenia.",
      "The appendix reports objective responses in 9 of 18 people receiving FT596 without rituximab (Table S9) and 46 of 86 across both groups (Table S8)."
    ],
    "reading": {
      "version": "accepted-manuscript",
      "source": "PubMed Central",
      "pmcid": "PMC11827677",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11827677/",
      "accessed": "2026-12-19"
    },
    "asOf": "2026-12-19",
    "tldr": "Some lymphomas shrank after FT596 with rituximab. Severe side effects were common in both treatment groups.",
    "summary": "Of 89 people enrolled in the report, 86 received treatment. In the group receiving rituximab with FT596, 37 of 68 had an objective response. One dose-limiting event was prolonged severe thrombocytopenia.",
    "cancers": [
      "non-hodgkin-lymphoma"
    ],
    "drugs": [
      "rituximab"
    ],
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT04245722"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11827677/"
      },
      {
        "label": "Supplementary appendix, Tables S8 and S9",
        "url": "https://ars.els-cdn.com/content/image/1-s2.0-S0140673624024620-mmc1.pdf"
      }
    ]
  },
  {
    "id": "paper-zhang-tnbc-dna-vaccine",
    "kind": "paper",
    "name": "Neoantigen DNA vaccines are safe, feasible, and induce neoantigen-specific immune responses in triple-negative breast cancer patients",
    "authors": "Zhang X, Goedegebuure SP, et al.",
    "journal": "Genome medicine",
    "year": 2024,
    "pmid": "39538331",
    "doi": "10.1186/s13073-024-01388-3",
    "paperType": "nonrandomized-trial",
    "studyRole": "primary-report",
    "trials": [
      "nct02348320"
    ],
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT02348320",
        "url": "https://clinicaltrials.gov/study/NCT02348320",
        "relation": "primary-study"
      }
    ],
    "whatItMeans": "A comparison with patients treated in earlier years cannot establish a survival benefit.",
    "caveats": [
      "The trial focused on safety. Historical controls had to remain relapse-free for four months after surgery and their follow-up started then. Patients who relapsed before vaccination could not enter the vaccinated group."
    ],
    "participants": 18,
    "findings": [
      "Of 35 people who consented, 18 received the vaccine. One severe episode of high blood pressure was recorded. Estimated recurrence-free survival at 36 months from the first vaccination was 87.5%."
    ],
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC11562513",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11562513/",
      "accessed": "2026-12-19"
    },
    "asOf": "2026-12-19",
    "tldr": "Most vaccinated patients had an immune response. Whether vaccination prevents relapse remains uncertain.",
    "summary": "Of 35 people who consented, 18 received the vaccine. One severe episode of high blood pressure was recorded. Estimated recurrence-free survival at 36 months from the first vaccination was 87.5%.",
    "cancers": [
      "tnbc"
    ],
    "drugs": [],
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT02348320"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11562513/"
      }
    ]
  }
];
