import type { PaperInput, TrialInput } from "@/lib/schema";

export const trialsPool644: TrialInput[] = [
  {
    "id": "nct03722147",
    "kind": "trial",
    "name": "AK105-201",
    "phase": "1/2",
    "setting": "AK105-201, adults with relapsed or refractory classical Hodgkin lymphoma",
    "nct": "NCT03722147",
    "keyPapers": [
      "paper-ak105-201-penpulimab"
    ],
    "asOf": "2026-12-20",
    "cancers": [
      "hodgkin-lymphoma"
    ],
    "drugs": [
      "penpulimab"
    ],
    "tldr": "In AK105-201, 76 of 85 people assessed had a response to penpulimab. There was no comparison group.",
    "summary": "The study enrolled 94 people. Central review excluded nine from the efficacy analysis because of pathology or eligibility criteria. Of the 85 assessed, 40 had a complete response and 36 had a partial response.",
    "links": [
      {
        "label": "NCT03722147",
        "url": "https://clinicaltrials.gov/study/NCT03722147"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9301139/"
      }
    ]
  },
  {
    "id": "nct02752035",
    "kind": "trial",
    "name": "Gilteritinib and azacitidine for newly diagnosed FLT3-mutated acute myeloid leukaemia",
    "phase": "3",
    "setting": "Wang and colleagues, newly diagnosed FLT3-mutated acute myeloid leukaemia in adults ineligible for intensive induction chemotherapy",
    "nct": "NCT02752035",
    "keyPapers": [
      "paper-wang-gilteritinib-azacitidine"
    ],
    "asOf": "2026-12-20",
    "cancers": [
      "aml"
    ],
    "drugs": [
      "gilteritinib",
      "azacitidine"
    ],
    "tldr": "Adding gilteritinib to azacitidine did not show a clear overall survival benefit. The trial stopped early for futility.",
    "summary": "Median survival was 9.82 months with the combination and 8.87 months with azacitidine alone. More people had a composite complete remission with the combination, but that measure includes people whose blood counts had not fully recovered.",
    "links": [
      {
        "label": "NCT02752035",
        "url": "https://clinicaltrials.gov/study/NCT02752035"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10653009/"
      }
    ]
  }
];

export const papersPool644: PaperInput[] = [
  {
    "id": "paper-columbus-five-year",
    "kind": "paper",
    "name": "COLUMBUS 5-Year Update: A Randomized, Open-Label, Phase III Trial of Encorafenib Plus Binimetinib Versus Vemurafenib or Encorafenib in Patients With <i>BRAF</i> V600-Mutant Melanoma",
    "authors": "Dummer R, Flaherty KT, Robert C, Arance A, de Groot JWB, Garbe C, Gogas HJ, Gutzmer R, Krajsová I, Liszkay G, Loquai C, Mandalà M, Schadendorf D, Yamazaki N, di Pietro A, Cantey-Kiser J, Edwards M, Ascierto PA.",
    "journal": "Journal of clinical oncology : official journal of the American Society of Clinical Oncology",
    "year": 2022,
    "pmid": "35862871",
    "doi": "10.1200/jco.21.02659",
    "paperType": "rct",
    "studyRole": "updated-analysis",
    "trials": [
      "columbus"
    ],
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT01909453",
        "url": "https://clinicaltrials.gov/study/NCT01909453",
        "relation": "parent-trial"
      }
    ],
    "participants": 577,
    "whatItMeans": "The survival estimates depend on which single drug the combination is compared with.",
    "caveats": [
      "The testing plan makes these updated comparisons descriptive. The encorafenib dose differed between combination therapy and monotherapy. The journal correction concerns an author credit."
    ],
    "findings": [
      "In COLUMBUS, 35% of people taking encorafenib with binimetinib were alive at five years, compared with 21% taking vemurafenib and 35% taking encorafenib alone."
    ],
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC9916040",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9916040/",
      "accessed": "2026-12-20"
    },
    "asOf": "2026-12-20",
    "cancers": [
      "melanoma"
    ],
    "drugs": [
      "encorafenib",
      "binimetinib",
      "vemurafenib"
    ],
    "tldr": "In COLUMBUS, 35% of people taking encorafenib with binimetinib were alive at five years, compared with 21% taking vemurafenib and 35% taking encorafenib alone.",
    "summary": "Median time without progression was 14.9 months with encorafenib plus binimetinib, 7.3 months with vemurafenib and 9.6 months with encorafenib alone. The trial included people with previously untreated advanced melanoma and people whose disease progressed after immunotherapy.",
    "links": [
      {
        "label": "NCT01909453",
        "url": "https://clinicaltrials.gov/study/NCT01909453"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9916040/"
      },
      {
        "label": "Journal correction",
        "url": "https://doi.org/10.1200/JCO.23.00385"
      }
    ],
    "analysisTiming": {
      "dataCutoff": "2020-09-15",
      "medianFollowUpMonths": 70.4,
      "population": "Overall survival"
    }
  },
  {
    "id": "paper-ak105-201-penpulimab",
    "kind": "paper",
    "name": "Penpulimab for Relapsed or Refractory Classical Hodgkin Lymphoma: A Multicenter, Single-Arm, Pivotal Phase I/II Trial (AK105-201)",
    "authors": "Song Y, Zhou K, Jin C, Qian Z, Hou M, Fan L, Li F, Ding K, Zhou H, Li X, Chen B, Sun X, Song X, Jiang M, Zhang Q, Liu L, Yu G, Hu Y, Zhao Z, Liu L, Xue H, Luo J, He B, Jin X, Zhao M, Li B, Xia Y, Zhu J.",
    "journal": "Frontiers in oncology",
    "year": 2022,
    "pmid": "35875118",
    "doi": "10.3389/fonc.2022.925236",
    "paperType": "nonrandomized-trial",
    "studyRole": "primary-report",
    "trials": [
      "nct03722147"
    ],
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT03722147",
        "url": "https://clinicaltrials.gov/study/NCT03722147",
        "relation": "primary-study"
      }
    ],
    "participants": 94,
    "whatItMeans": "A response shows that lymphoma shrank or disappeared on scans. This study cannot tell us how penpulimab compares with another treatment.",
    "caveats": [
      "The safety table caption says 95, while the abstract and results use 94. The overall safety rates here follow the abstract and results."
    ],
    "findings": [
      "In AK105-201, 76 of 85 people assessed had a response to penpulimab. There was no comparison group."
    ],
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC9301139",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9301139/",
      "accessed": "2026-12-20"
    },
    "asOf": "2026-12-20",
    "cancers": [
      "hodgkin-lymphoma"
    ],
    "drugs": [
      "penpulimab"
    ],
    "tldr": "In AK105-201, 76 of 85 people assessed had a response to penpulimab. There was no comparison group.",
    "summary": "The study enrolled 94 people. Central review excluded nine from the efficacy analysis because of pathology or eligibility criteria. Of the 85 assessed, 40 had a complete response and 36 had a partial response.",
    "links": [
      {
        "label": "NCT03722147",
        "url": "https://clinicaltrials.gov/study/NCT03722147"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9301139/"
      }
    ],
    "analysisTiming": {
      "medianFollowUpMonths": 15.8
    }
  },
  {
    "id": "paper-wang-gilteritinib-azacitidine",
    "kind": "paper",
    "name": "Phase 3 trial of gilteritinib plus azacitidine vs azacitidine for newly diagnosed FLT3mut+ AML ineligible for intensive chemotherapy",
    "authors": "Wang ES, Montesinos P, Minden MD, Lee JH, Heuser M, Naoe T, Chou WC, Laribi K, Esteve J, Altman JK, Havelange V, Watson AM, Gambacorti-Passerini C, Patkowska E, Liu S, Wu R, Philipose N, Hill JE, Gill SC, Rich ES, Tiu RV.",
    "journal": "Blood",
    "year": 2022,
    "pmid": "35917453",
    "doi": "10.1182/blood.2021014586",
    "paperType": "rct",
    "studyRole": "primary-report",
    "trials": [
      "nct02752035"
    ],
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT02752035",
        "url": "https://clinicaltrials.gov/study/NCT02752035",
        "relation": "primary-study"
      }
    ],
    "participants": 123,
    "whatItMeans": "The higher composite remission rate did not establish that people lived longer.",
    "caveats": [
      "Follow-up was shorter with the combination. More people received subsequent treatment in the azacitidine arm. For any adverse event on azacitidine, the text reports 95.7% but Table 3 reports 43 of 47 (91.5%)."
    ],
    "findings": [
      "Adding gilteritinib to azacitidine did not show a clear overall survival benefit. The trial stopped early for futility."
    ],
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC10653009",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10653009/",
      "accessed": "2026-12-20"
    },
    "asOf": "2026-12-20",
    "cancers": [
      "aml"
    ],
    "drugs": [
      "gilteritinib",
      "azacitidine"
    ],
    "tldr": "Adding gilteritinib to azacitidine did not show a clear overall survival benefit. The trial stopped early for futility.",
    "summary": "Median survival was 9.82 months with the combination and 8.87 months with azacitidine alone. More people had a composite complete remission with the combination, but that measure includes people whose blood counts had not fully recovered.",
    "links": [
      {
        "label": "NCT02752035",
        "url": "https://clinicaltrials.gov/study/NCT02752035"
      },
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10653009/"
      }
    ],
    "analysisTiming": {
      "dataCutoff": "2020-08-26",
      "arms": [
        {
          "name": "Gilteritinib plus azacitidine",
          "medianFollowUpMonths": 9.76
        },
        {
          "name": "Azacitidine",
          "medianFollowUpMonths": 17.97
        }
      ]
    }
  }
];
