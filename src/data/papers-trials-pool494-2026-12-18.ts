import type { PaperInput, TrialInput } from "@/lib/schema";

export const trialsPool494: TrialInput[] = [
  {
    "id": "astrum-002",
    "kind": "trial",
    "name": "ASTRUM-002",
    "nct": "NCT03952403",
    "phase": "3",
    "setting": "First treatment for inoperable stage IIIB, IIIC or IV nonsquamous non-small cell lung cancer without sensitising EGFR mutations or ALK or ROS1 rearrangements.",
    "sponsor": "Shanghai Henlius Biotech",
    "enrolled": 636,
    "asOf": "2026-12-18",
    "cancers": [
      "nsclc"
    ],
    "drugs": [
      "serplulimab",
      "bevacizumab",
      "carboplatin",
      "pemetrexed"
    ],
    "enrolledBasis": "randomised",
    "enrolledNote": "The registry lists 643 participants across the study. The paper reports 636 randomised participants and describes a separate safety run-in of six people, leaving one participant unexplained.",
    "tldr": "People with advanced lung cancer lived longer with serplulimab plus chemotherapy than with chemotherapy alone. Adding a version of bevacizumab gave no clear further benefit.",
    "summary": "In China, ASTRUM-002 randomly assigned 636 people to carboplatin and pemetrexed with two placebos, serplulimab and a placebo, or serplulimab and the bevacizumab biosimilar HLX04. Independent reviewers assessed progression-free survival. Overall survival was a key secondary outcome.",
    "keyPapers": [
      "paper-astrum-002-final-2026"
    ],
    "links": [
      {
        "label": "Cancer Communications (2026)",
        "url": "https://doi.org/10.34133/cancomm.0034"
      },
      {
        "label": "ClinicalTrials.gov (NCT03952403)",
        "url": "https://clinicaltrials.gov/study/NCT03952403"
      }
    ]
  },
  {
    "id": "pathway-breast",
    "kind": "trial",
    "name": "PATHWAY",
    "nct": "NCT03423199",
    "phase": "3",
    "setting": "Women in Asia with locally advanced or metastatic hormone receptor-positive, HER2-negative breast cancer.",
    "sponsor": "National Cancer Center, Japan",
    "enrolled": 184,
    "asOf": "2026-12-18",
    "cancers": [
      "breast-cancer"
    ],
    "drugs": [
      "palbociclib",
      "tamoxifen"
    ],
    "enrolledBasis": "randomised",
    "enrolledNote": "The registry estimates 180 participants. The paper reports the actual count of 184 women randomised.",
    "tldr": "Women who added palbociclib to tamoxifen reported similar overall quality of life to women who added a placebo.",
    "summary": "PATHWAY randomly assigned 184 women with advanced hormone receptor-positive, HER2-negative breast cancer. The secondary analysis compared questionnaire scores at cycles four and seven and at the end of treatment. It required a baseline response and at least one later assessment.",
    "keyPapers": [
      "paper-pathway-quality-of-life-2026"
    ],
    "links": [
      {
        "label": "Breast Cancer (2026)",
        "url": "https://doi.org/10.1007/s12282-026-01865-0"
      },
      {
        "label": "ClinicalTrials.gov (NCT03423199)",
        "url": "https://clinicaltrials.gov/study/NCT03423199"
      }
    ]
  }
];

export const papersPool494: PaperInput[] = [
  {
    "id": "paper-altair-ctdna-2026",
    "kind": "paper",
    "name": "Post-adjuvant chemotherapy in ctDNA-positive patients with resected colorectal cancer: a randomized phase 3 trial",
    "authors": "Bando H, Watanabe J, et al.",
    "journal": "Nature Medicine",
    "year": 2026,
    "pmid": "42260101",
    "doi": "10.1038/s41591-026-04428-0",
    "paperType": "rct",
    "studyRole": "primary-report",
    "trials": [
      "altair"
    ],
    "asOf": "2026-12-18",
    "cancers": [
      "colorectal"
    ],
    "drugs": [
      "trifluridine-tipiracil"
    ],
    "participants": 243,
    "sampleFlow": [
      {
        "stage": "Randomised, treated and included in efficacy and safety analyses",
        "n": 243
      }
    ],
    "analysisTiming": {
      "dataCutoff": "2024-07-18",
      "medianFollowUpMonths": 23.29
    },
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC13375530",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC13375530/",
      "accessed": "2026-12-18"
    },
    "pubmedIndex": {
      "pmid": "42260101",
      "doi": "10.1038/s41591-026-04428-0",
      "pmcid": "PMC13375530",
      "registrations": [
        "NCT04457297"
      ],
      "publicationTypes": [
        "Clinical Trial, Phase III",
        "Randomized Controlled Trial",
        "Journal Article"
      ]
    },
    "tldr": "After colorectal cancer surgery, starting chemotherapy when tumour DNA appeared in blood did not clearly delay recurrence or death.",
    "summary": "ALTAIR compared six months of trifluridine/tipiracil with placebo in 243 people with circulating tumour DNA and no cancer visible on scans. The main analysis used the treating investigators’ assessments of disease-free survival.",
    "findings": [
      "Median disease-free survival was 9.30 months with treatment and 5.55 months with placebo. The hazard ratio was 0.79 (95% confidence interval 0.60 to 1.05, P = 0.107).",
      "Over the first 23.69 months, the estimated difference in average time alive and disease-free was 1.93 months (95% confidence interval −0.95 to 4.82).",
      "Grade 3 or higher adverse events affected 89 of 122 people on treatment and 4 of 121 on placebo."
    ],
    "whatItMeans": "The gap between the groups narrowed over time. A separate review of scans after the analysis plan was set cannot establish that starting treatment earlier helped.",
    "caveats": [
      "The stage comparisons were exploratory and had no adjustment for multiple testing.",
      "Only 24 deaths had occurred. The effect on overall survival remains uncertain.",
      "The abstract calls the severe events blood disorders. Table 3 reports the same percentages for severe adverse events overall."
    ],
    "links": [
      {
        "label": "Nature Medicine (2026)",
        "url": "https://doi.org/10.1038/s41591-026-04428-0"
      },
      {
        "label": "ClinicalTrials.gov (NCT04457297)",
        "url": "https://clinicaltrials.gov/study/NCT04457297"
      },
      {
        "label": "PubMed",
        "url": "https://pubmed.ncbi.nlm.nih.gov/42260101/"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC13375530/"
      }
    ]
  },
  {
    "id": "paper-astrum-002-final-2026",
    "kind": "paper",
    "name": "Serplulimab Plus Chemotherapy, with or without HLX04, versus Chemotherapy as First-Line Treatment for Nonsquamous NSCLC: Final Survival Analysis of the Phase III ASTRUM-002 Study",
    "authors": "Hao X, Wang L, et al.",
    "journal": "Cancer Communications",
    "year": 2026,
    "pmid": "42282892",
    "doi": "10.34133/cancomm.0034",
    "paperType": "rct",
    "studyRole": "updated-analysis",
    "trials": [
      "astrum-002"
    ],
    "asOf": "2026-12-18",
    "cancers": [
      "nsclc"
    ],
    "drugs": [
      "serplulimab",
      "bevacizumab",
      "carboplatin",
      "pemetrexed"
    ],
    "participants": 636,
    "sampleFlow": [
      {
        "stage": "Randomised",
        "n": 636
      },
      {
        "stage": "Received study drugs and entered the safety analysis",
        "n": 634
      }
    ],
    "analysisTiming": {
      "dataCutoff": "2025-08-07",
      "arms": [
        {
          "name": "Serplulimab, HLX04 and chemotherapy",
          "medianFollowUpMonths": 48.4
        },
        {
          "name": "Serplulimab and chemotherapy",
          "medianFollowUpMonths": 45.4
        },
        {
          "name": "Chemotherapy alone",
          "medianFollowUpMonths": 45.7
        }
      ]
    },
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC13250280",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC13250280/",
      "accessed": "2026-12-18"
    },
    "pubmedIndex": {
      "pmid": "42282892",
      "doi": "10.34133/cancomm.0034",
      "pmcid": "PMC13250280",
      "registrations": [
        "NCT03952403"
      ],
      "publicationTypes": [
        "Clinical Trial, Phase III",
        "Multicenter Study",
        "Randomized Controlled Trial",
        "Journal Article"
      ]
    },
    "tldr": "People with advanced lung cancer lived longer with serplulimab plus chemotherapy than with chemotherapy alone. Adding a version of bevacizumab gave no clear further benefit.",
    "summary": "In China, ASTRUM-002 randomly assigned 636 people to carboplatin and pemetrexed with two placebos, serplulimab and a placebo, or serplulimab and the bevacizumab biosimilar HLX04. Independent reviewers assessed progression-free survival. Overall survival was a key secondary outcome.",
    "findings": [
      "Median overall survival was 26.8 months with serplulimab and chemotherapy versus 20.3 months with chemotherapy alone (hazard ratio 0.66, 95% confidence interval 0.52 to 0.83).",
      "With HLX04 added, median survival was 23.7 months versus 26.8 months without it (hazard ratio 1.12, 95% confidence interval 0.88 to 1.42)."
    ],
    "whatItMeans": "The final analysis separates the benefit of adding serplulimab from the more uncertain effect of adding HLX04.",
    "caveats": [
      "After progression, 79 people on chemotherapy alone switched to serplulimab and HLX04. Estimates that adjust for switching rely on model assumptions.",
      "The subgroup comparisons were exploratory."
    ],
    "links": [
      {
        "label": "Cancer Communications (2026)",
        "url": "https://doi.org/10.34133/cancomm.0034"
      },
      {
        "label": "ClinicalTrials.gov (NCT03952403)",
        "url": "https://clinicaltrials.gov/study/NCT03952403"
      },
      {
        "label": "PubMed",
        "url": "https://pubmed.ncbi.nlm.nih.gov/42282892/"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC13250280/"
      }
    ]
  },
  {
    "id": "paper-pathway-quality-of-life-2026",
    "kind": "paper",
    "name": "Quality of life with palbociclib plus tamoxifen in hormone receptor-positive, HER2-negative advanced breast cancer: results from PATHWAY, an Asian international, double-blind, randomized phase 3 trial",
    "authors": "Yamanaka T, Sohn J, et al.",
    "journal": "Breast Cancer",
    "year": 2026,
    "pmid": "42340618",
    "doi": "10.1007/s12282-026-01865-0",
    "paperType": "rct",
    "studyRole": "secondary-analysis",
    "trials": [
      "pathway-breast"
    ],
    "asOf": "2026-12-18",
    "cancers": [
      "breast-cancer"
    ],
    "drugs": [
      "palbociclib",
      "tamoxifen"
    ],
    "participants": 184,
    "sampleFlow": [
      {
        "stage": "Randomised",
        "n": 184
      },
      {
        "stage": "Evaluable for patient-reported outcomes",
        "n": 181
      }
    ],
    "analysisTiming": {
      "dataCutoff": "2022-09-15"
    },
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC13522070",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC13522070/",
      "accessed": "2026-12-18"
    },
    "pubmedIndex": {
      "pmid": "42340618",
      "doi": "10.1007/s12282-026-01865-0",
      "pmcid": "PMC13522070",
      "registrations": [
        "NCT03423199"
      ],
      "publicationTypes": [
        "Clinical Trial, Phase III",
        "Multicenter Study",
        "Randomized Controlled Trial",
        "Journal Article"
      ]
    },
    "tldr": "Women who added palbociclib to tamoxifen reported similar overall quality of life to women who added a placebo.",
    "summary": "PATHWAY randomly assigned 184 women with advanced hormone receptor-positive, HER2-negative breast cancer. The secondary analysis compared questionnaire scores at cycles four and seven and at the end of treatment. It required a baseline response and at least one later assessment.",
    "findings": [
      "At the end of treatment the difference in change in global quality of life was −5.19 points (95% confidence interval −11.64 to 1.26).",
      "Pain worsened in 40 of 88 women taking palbociclib and 40 of 93 taking placebo. The hazard ratio was 0.729 (95% confidence interval 0.467 to 1.138)."
    ],
    "whatItMeans": "The combined measure included cancer progression and death. A delay on that measure leaves uncertainty about how long women felt well.",
    "caveats": [
      "Questionnaire completion varied by visit and group. The authors made no adjustment for multiple comparisons.",
      "The full text gives no explicit starting date for the deterioration analyses. The online resources were unavailable in the article XML."
    ],
    "links": [
      {
        "label": "Breast Cancer (2026)",
        "url": "https://doi.org/10.1007/s12282-026-01865-0"
      },
      {
        "label": "ClinicalTrials.gov (NCT03423199)",
        "url": "https://clinicaltrials.gov/study/NCT03423199"
      },
      {
        "label": "PubMed",
        "url": "https://pubmed.ncbi.nlm.nih.gov/42340618/"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC13522070/"
      }
    ]
  },
  {
    "id": "paper-ma-32-ca15-3-2026",
    "kind": "paper",
    "name": "Association of cancer antigen 15-3 with distant recurrence in immunohistochemically defined breast cancer subtypes in Canadian Cancer Trials Group MA.32",
    "authors": "Goodwin PJ, Chen BE, et al.",
    "journal": "JNCI Cancer Spectrum",
    "year": 2026,
    "pmid": "42360727",
    "doi": "10.1093/jncics/pkag068",
    "paperType": "observational",
    "studyRole": "biomarker-substudy",
    "trials": [
      "ma-32"
    ],
    "asOf": "2026-12-18",
    "cancers": [
      "breast-cancer"
    ],
    "drugs": [],
    "participants": 2740,
    "sampleFlow": [
      {
        "stage": "Randomised in MA.32",
        "n": 3649
      },
      {
        "stage": "Blood at study entry",
        "n": 3263
      },
      {
        "stage": "Paired measurements at entry and six months",
        "n": 2740
      }
    ],
    "analysisTiming": {
      "medianFollowUpMonths": 96
    },
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC13570677",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC13570677/",
      "accessed": "2026-12-18"
    },
    "pubmedIndex": {
      "pmid": "42360727",
      "doi": "10.1093/jncics/pkag068",
      "pmcid": "PMC13570677",
      "registrations": [
        "NCT01101438"
      ],
      "publicationTypes": [
        "Randomized Controlled Trial",
        "Journal Article"
      ]
    },
    "tldr": "A rising blood marker was linked to a higher risk of distant recurrence or death in some breast cancer groups. The test missed most events.",
    "summary": "MA.32 compared metformin with placebo after breast cancer surgery. This analysis combined both groups to study the blood marker CA 15-3. Researchers measured change in people who remained on study treatment without a cancer event at six months.",
    "findings": [
      "At study entry the marker showed no clear association with distant recurrence-free survival in any of the three subtypes.",
      "For each 25% rise over six months the hazard ratio was 1.41 for luminal disease, 1.35 for triple-negative disease and 0.96 for HER2-positive disease."
    ],
    "whatItMeans": "The study cannot tell us whether acting on a blood test improves survival. A normal result could miss a later recurrence.",
    "caveats": [
      "The abstract lists 1,589, 655 and 464 people by subtype. Table 2 lists 1,613, 660 and 467 with paired measurements. The fitted model sizes are unclear. The authors describe a six-month landmark analysis without specifying the date from which they counted survival.",
      "The abstract gives nodal stages N0 to N1. The methods include N0 to N3 and Table 1 includes people with N2 and N3 disease.",
      "Predictive values assume a 5% event prevalence. The association with a newly elevated marker varied over time."
    ],
    "links": [
      {
        "label": "JNCI Cancer Spectrum (2026)",
        "url": "https://doi.org/10.1093/jncics/pkag068"
      },
      {
        "label": "ClinicalTrials.gov (NCT01101438)",
        "url": "https://clinicaltrials.gov/study/NCT01101438"
      },
      {
        "label": "PubMed",
        "url": "https://pubmed.ncbi.nlm.nih.gov/42360727/"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC13570677/"
      }
    ]
  }
];
