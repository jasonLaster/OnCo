import type { PaperInput, TrialInput } from "@/lib/schema";

export const trialsPool637: TrialInput[] = [
  {
    "kind": "trial",
    "id": "sm-88-pancreatic",
    "name": "SM-88 for previously treated pancreatic cancer",
    "nct": "NCT03512756",
    "phase": "2/3",
    "setting": "Metastatic pancreatic cancer after prior therapy",
    "asOf": "2026-12-20",
    "keyPapers": [
      "paper-sm-88-pancreatic-response"
    ],
    "cancers": [
      "pancreatic"
    ],
    "tldr": "This study tested two doses of an oral drug combination for pancreatic cancer that had spread.",
    "summary": "The randomised phase two study compared two daily doses of SM-88 with methoxsalen, phenytoin and sirolimus. The researchers assessed tumour response on scans. Neither dose produced a complete or partial response among evaluable participants.",
    "links": [
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT03512756"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9678093/"
      }
    ]
  }
];

export const papersPool637: PaperInput[] = [
  {
    "kind": "paper",
    "id": "paper-echelon-2-transplant",
    "name": "Role of stem cell transplant in CD30+ PTCL following frontline brentuximab vedotin plus CHP or CHOP in ECHELON-2",
    "year": 2022,
    "journal": "Blood advances",
    "authors": "Savage KJ, Horwitz SM, et al.",
    "pmid": "35470385",
    "doi": "10.1182/bloodadvances.2020003971",
    "asOf": "2026-12-20",
    "paperType": "rct",
    "studyRole": "secondary-analysis",
    "trials": [
      "echelon-2"
    ],
    "cancers": [
      "peripheral-t-cell-lymphoma"
    ],
    "registrations": [
      {
        "id": "NCT01777152",
        "registry": "ClinicalTrials.gov"
      }
    ],
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC9647727",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9647727/",
      "accessed": "2026-12-20"
    },
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9647727/"
      },
      {
        "label": "PubMed",
        "url": "https://pubmed.ncbi.nlm.nih.gov/35470385/"
      }
    ],
    "tldr": "Researchers asked whether a stem cell transplant after a complete response might help keep peripheral T-cell lymphoma under control.",
    "summary": "In ECHELON-2, people who received a transplant after brentuximab vedotin and chemotherapy tended to go longer without progression. The estimate after CHOP chemotherapy was less precise.",
    "findings": [
      "Among complete responders to brentuximab vedotin plus chemotherapy, the progression-free survival hazard ratio for transplant versus no transplant was 0.36 (95% confidence interval 0.17 to 0.77). After CHOP it was 0.63 (0.32 to 1.24)."
    ],
    "whatItMeans": "The comparison concerns people who had already responded completely to initial therapy.",
    "caveats": [
      "Doctors chose whether to offer transplant. Recipients tended to be younger and the trial did not randomly assign transplant."
    ],
    "participants": 211
  },
  {
    "kind": "paper",
    "id": "paper-sm-88-pancreatic-response",
    "name": "A randomized phase II study of SM-88 plus methoxsalen, phenytoin, and sirolimus in patients with metastatic pancreatic cancer treated in the second line and beyond",
    "year": 2022,
    "journal": "Cancer medicine",
    "authors": "Noel MS, Kim S, et al.",
    "pmid": "35499204",
    "doi": "10.1002/cam4.4768",
    "asOf": "2026-12-20",
    "paperType": "rct",
    "studyRole": "primary-report",
    "trials": [
      "sm-88-pancreatic"
    ],
    "cancers": [
      "pancreatic"
    ],
    "registrations": [
      {
        "id": "NCT03512756",
        "registry": "ClinicalTrials.gov"
      }
    ],
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC9678093",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9678093/",
      "accessed": "2026-12-20"
    },
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9678093/"
      },
      {
        "label": "PubMed",
        "url": "https://pubmed.ncbi.nlm.nih.gov/35499204/"
      }
    ],
    "tldr": "No tumours met the criteria for a complete or partial response to the study combination.",
    "summary": "Noel and colleagues compared two doses of SM-88 with methoxsalen, phenytoin and sirolimus after prior treatment for metastatic pancreatic cancer. Some people had stable disease.",
    "findings": [
      "None of the 37 evaluable participants had an objective response. Nine had stable disease. Median overall survival among all 49 participants was 3.4 months."
    ],
    "whatItMeans": "Stable disease means the cancer did not grow enough to count as progression or shrink enough to count as a response.",
    "caveats": [
      "Both groups received the combination. The response analysis excluded people who did not complete a cycle and included some without a follow-up scan. The methods give both first dose and randomisation as survival starting points."
    ],
    "participants": 49
  },
  {
    "kind": "paper",
    "id": "paper-aphinity-age",
    "name": "Impact of Age on Clinical Outcomes and Efficacy of Adjuvant Dual Anti-HER2 Targeted Therapy",
    "year": 2022,
    "journal": "Journal of the National Cancer Institute",
    "authors": "Lambertini M, Fielding S, et al.",
    "pmid": "35512402",
    "doi": "10.1093/jnci/djac096",
    "asOf": "2026-12-20",
    "paperType": "rct",
    "studyRole": "secondary-analysis",
    "trials": [
      "aphinity"
    ],
    "cancers": [
      "breast-her2-positive"
    ],
    "registrations": [
      {
        "id": "NCT01358877",
        "registry": "ClinicalTrials.gov"
      }
    ],
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC9360461",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9360461/",
      "accessed": "2026-12-20",
      "note": "The registered outcome definitions specify randomisation as the start of follow-up."
    },
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9360461/"
      },
      {
        "label": "PubMed",
        "url": "https://pubmed.ncbi.nlm.nih.gov/35512402/"
      },
      {
        "label": "Registered outcome definitions",
        "url": "https://clinicaltrials.gov/study/NCT01358877"
      }
    ],
    "tldr": "The researchers found no clear evidence that age changed the effect of adding pertuzumab after surgery.",
    "summary": "In APHINITY, researchers compared younger and older people with early HER2-positive breast cancer receiving chemotherapy and trastuzumab with pertuzumab or placebo. They studied invasive recurrence, a new invasive breast cancer or death.",
    "findings": [
      "The test for a difference in pertuzumab effect by age gave a P value of 0.61. At six years, invasive disease-free survival with pertuzumab versus placebo was 89% versus 87% in the younger group and 91% versus 88% in the older group."
    ],
    "whatItMeans": "The estimate in younger people leaves room for benefit or harm.",
    "caveats": [
      "The age analysis was unplanned. The abstract gives a different estimate for older people from the adjusted model in Results."
    ],
    "participants": 4804
  },
  {
    "kind": "paper",
    "id": "paper-ascent-initial-subtype",
    "name": "Analysis of patients without and with an initial triple-negative breast cancer diagnosis in the phase 3 randomized ASCENT study of sacituzumab govitecan in metastatic triple-negative breast cancer",
    "year": 2022,
    "journal": "Breast cancer research and treatment",
    "authors": "O'Shaughnessy J, Brufsky A, et al.",
    "pmid": "35545724",
    "doi": "10.1007/s10549-022-06602-7",
    "asOf": "2026-12-20",
    "paperType": "rct",
    "studyRole": "secondary-analysis",
    "trials": [
      "ascent"
    ],
    "cancers": [
      "tnbc-metastatic"
    ],
    "registrations": [
      {
        "id": "NCT02574455",
        "registry": "ClinicalTrials.gov"
      }
    ],
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC9374646",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9374646/",
      "accessed": "2026-12-20",
      "note": "The registered outcome definitions specify randomisation as the start of follow-up."
    },
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9374646/"
      },
      {
        "label": "PubMed",
        "url": "https://pubmed.ncbi.nlm.nih.gov/35545724/"
      },
      {
        "label": "Registered outcome definitions",
        "url": "https://clinicaltrials.gov/study/NCT02574455"
      }
    ],
    "tldr": "Some people with metastatic triple-negative breast cancer had a different breast cancer subtype when first diagnosed.",
    "summary": "In ASCENT, median survival was longer with sacituzumab govitecan than with single-agent chemotherapy in both initial diagnosis groups. The efficacy analysis excluded people with known brain metastases.",
    "findings": [
      "For people whose original diagnosis was another subtype, median overall survival was 12.4 months with sacituzumab govitecan and 6.7 months with chemotherapy. For people with triple-negative disease from diagnosis, the medians were 12.1 and 6.9 months."
    ],
    "whatItMeans": "The study looked at people whose cancer was triple-negative when they entered the trial. Earlier test results could differ.",
    "caveats": [
      "The researchers formed these subgroups after planning the trial. The comparisons cannot establish that treatment effects are identical across initial diagnoses. Safety included treated people with brain metastases."
    ],
    "participants": 529
  }
];
