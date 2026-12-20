import type { PaperInput, TrialInput } from "@/lib/schema";

export const trialsPool630: TrialInput[] = [
  {
    "kind": "trial",
    "id": "nct02459457-paclitaxel-crt-escc",
    "name": "Paclitaxel plus fluorouracil, cisplatin, or carboplatin with definitive chemoradiotherapy in locally advanced ESCC",
    "nct": "NCT02459457",
    "asOf": "2026-12-20",
    "phase": "3",
    "sponsor": "Fudan University",
    "status": "completed",
    "setting": "Locally advanced oesophageal squamous cell carcinoma (stages IIa to IVa)",
    "tldr": "This three-arm Chinese trial compared paclitaxel combined with fluorouracil, cisplatin, or carboplatin alongside definitive radiotherapy for locally advanced oesophageal squamous cell carcinoma.",
    "summary": "Three hundred twenty-one patients across 11 Chinese centres were randomly assigned equally to paclitaxel plus fluorouracil, paclitaxel plus cisplatin, or paclitaxel plus carboplatin with 61.2 Gy definitive radiotherapy.",
    "result": "Paclitaxel plus fluorouracil did not show superior overall survival over paclitaxel plus cisplatin or paclitaxel plus carboplatin, while toxicity patterns differed across regimens.",
    "cancers": [
      "esophageal"
    ],
    "drugs": [
      "paclitaxel",
      "fluorouracil",
      "cisplatin",
      "carboplatin"
    ],
    "keyPapers": [
      "paper-ai-paclitaxel-crt-escc-2022"
    ],
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8861838/"
      },
      {
        "label": "ClinicalTrials.gov NCT02459457",
        "url": "https://clinicaltrials.gov/study/NCT02459457"
      },
      {
        "label": "Journal",
        "url": "https://doi.org/10.1001/jamanetworkopen.2022.0120"
      }
    ]
  },
  {
    "kind": "trial",
    "id": "yang-t-ecrp-mie-2022",
    "name": "Tailored, Early Comprehensive Rehabilitation Program (t-ECRP) after minimally invasive oesophagectomy",
    "asOf": "2026-12-20",
    "phase": "2",
    "sponsor": "Affiliated Cancer Hospital of Zhengzhou University",
    "status": "completed",
    "setting": "Oesophageal cancer undergoing minimally invasive oesophagectomy",
    "tldr": "This single-centre Chinese randomised pilot trial compared a tailored perioperative rehabilitation programme based on enhanced recovery after surgery against routine care after minimally invasive oesophagectomy.",
    "summary": "Two hundred fifty patients with oesophageal cancer were randomly assigned to the tailored rehabilitation programme or routine care, with 215 included in the final discharge-day analysis.",
    "result": "Patients analysed in the tailored rehabilitation group had shorter times to first flatus and bowel movement, better discharge-day physical function scores, higher readiness for discharge, and shorter postoperative hospital stays.",
    "cancers": [
      "esophageal"
    ],
    "drugs": [],
    "keyPapers": [
      "paper-yang-t-ecrp-mie-2022"
    ],
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9046291/"
      },
      {
        "label": "Journal",
        "url": "https://doi.org/10.1007/s00520-022-06924-8"
      },
      {
        "label": "Unrelated NCT01998230 printed in the paper",
        "url": "https://clinicaltrials.gov/study/NCT01998230"
      }
    ]
  },
  {
    "kind": "trial",
    "id": "exelox",
    "name": "EXELOX",
    "nct": "NCT02395640",
    "asOf": "2026-12-20",
    "phase": "3",
    "sponsor": "Fudan University",
    "status": "completed",
    "setting": "Previously untreated advanced gastric cancer",
    "tldr": "EXELOX was a multicentre Chinese phase 3 non-inferiority trial comparing first-line doublet XELOX chemotherapy against triplet EOX chemotherapy in advanced gastric cancer.",
    "summary": "Four hundred forty-eight patients with previously untreated advanced gastric cancer were randomly assigned to oxaliplatin plus capecitabine (XELOX) or epirubicin, oxaliplatin, plus capecitabine (EOX).",
    "result": "XELOX met its non-inferiority criterion for progression-free survival compared with EOX, showed similar overall survival, and caused fewer grade 3 or 4 adverse events.",
    "cancers": [
      "gastric"
    ],
    "drugs": [
      "oxaliplatin",
      "capecitabine",
      "epirubicin"
    ],
    "keyPapers": [
      "paper-zhu-exelox-gastric-2022"
    ],
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9017757/"
      },
      {
        "label": "ClinicalTrials.gov NCT02395640",
        "url": "https://clinicaltrials.gov/study/NCT02395640"
      },
      {
        "label": "Journal",
        "url": "https://doi.org/10.1002/cac2.12278"
      }
    ]
  }
];

export const papersPool630: PaperInput[] = [
  {
    "kind": "paper",
    "id": "paper-puig-exent-ms-myeloma-2022",
    "name": "Mass spectrometry vs immunofixation for treatment monitoring in multiple myeloma (PETHEMA/GEM2012MENOS65)",
    "authors": "Puig N, Contreras MT, Agulló C, Martínez-López J, Oriol A, Blanchard MJ, Ríos R, Martín J, Sureda A, Hernández MT, de la Rubia J, Krsnik I, Cabañas V, Palomera L, Bargay J, Mateos MV, Lahuerta JJ, Bladé J, San-Miguel JF, Paiva B.",
    "journal": "Blood Advances",
    "year": 2022,
    "asOf": "2026-12-20",
    "doi": "10.1182/bloodadvances.2021006762",
    "pmid": "35157768",
    "paperType": "translational",
    "studyRole": "secondary-analysis",
    "participants": 223,
    "changedPractice": false,
    "trials": [
      "pethema-gem2012menos65"
    ],
    "cancers": [
      "multiple-myeloma"
    ],
    "drugs": [
      "bortezomib",
      "lenalidomide",
      "dexamethasone"
    ],
    "tldr": "In a subset of newly diagnosed transplant-eligible multiple myeloma patients from PETHEMA/GEM2012MENOS65, serum mass spectrometry (EXENT&FLC-MS) detected residual M-protein more often than immunofixation and separated progression-free survival among immunofixation-negative patients after consolidation.",
    "summary": "Researchers tested stored serum samples from the first 223 of 458 patients enrolled in PETHEMA/GEM2012MENOS65 at baseline, after induction, after autologous stem-cell transplant, and after consolidation using both immunofixation electrophoresis and EXENT&FLC-MS mass spectrometry. After consolidation, immunofixation no longer separated progression-free survival, whereas EXENT&FLC-MS identified a subgroup of 21 immunofixation-negative patients with shorter median progression-free survival.",
    "whatItMeans": "Mass spectrometry on blood samples may detect residual myeloma protein that standard immunofixation misses, though this observational biomarker substudy did not compare blood mass spectrometry against bone-marrow minimal residual disease assays or test treatment changes based on the result.",
    "caveats": [
      "Evaluated the first 223 of 458 patients enrolled in PETHEMA/GEM2012MENOS65, with fewer samples available at follow-up time points (183 post-induction, 173 post-ASCT, and 173 post-consolidation).",
      "Prognostic biomarker analysis without randomised treatment modification based on assay status and without head-to-head comparison against bone-marrow minimal residual disease assays."
    ],
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9198943/"
      },
      {
        "label": "ClinicalTrials.gov NCT01916252",
        "url": "https://clinicaltrials.gov/study/NCT01916252"
      },
      {
        "label": "Journal",
        "url": "https://doi.org/10.1182/bloodadvances.2021006762"
      }
    ],
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC9198943",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9198943/",
      "accessed": "2026-12-20"
    },
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT01916252",
        "url": "https://clinicaltrials.gov/study/NCT01916252",
        "relation": "parent-trial"
      }
    ]
  },
  {
    "kind": "paper",
    "id": "paper-ai-paclitaxel-crt-escc-2022",
    "name": "Comparison of 3 Paclitaxel-Based Chemoradiotherapy Regimens for Patients With Locally Advanced Esophageal Squamous Cell Cancer",
    "authors": "Ai D, Ye J, Wei S, Li Y, Luo H, Cao J, Zhu Z, Wang G, Zhao Y, Liu M, Zhang Z, Zhao K.",
    "journal": "JAMA Network Open",
    "year": 2022,
    "asOf": "2026-12-20",
    "doi": "10.1001/jamanetworkopen.2022.0120",
    "pmid": "35188552",
    "paperType": "rct",
    "studyRole": "primary-report",
    "participants": 321,
    "changedPractice": false,
    "trials": [
      "nct02459457-paclitaxel-crt-escc"
    ],
    "cancers": [
      "esophageal"
    ],
    "drugs": [
      "paclitaxel",
      "fluorouracil",
      "cisplatin",
      "carboplatin"
    ],
    "tldr": "In this 321-patient Chinese phase 3 randomised trial in locally advanced oesophageal squamous cell carcinoma, paclitaxel plus fluorouracil with definitive radiotherapy did not improve overall survival over paclitaxel plus cisplatin or paclitaxel plus carboplatin.",
    "summary": "Patients with locally advanced oesophageal squamous cell carcinoma received 61.2 Gy definitive radiotherapy with paclitaxel plus fluorouracil, paclitaxel plus cisplatin, or paclitaxel plus carboplatin (107 per arm). Three-year overall survival was similar across arms, while cisplatin caused higher rates of severe neutropenia, thrombocytopenia, and vomiting, and fluorouracil and carboplatin caused higher rates of grade 2 or higher acute oesophagitis and pneumonitis.",
    "whatItMeans": "Because the trial tested superiority rather than non-inferiority and delivered 61.2 Gy radiotherapy, it does not prove equivalence between regimens, though it shows distinct side-effect trade-offs between haematologic toxicity with cisplatin and radiation-related oesophagitis and pneumonitis with fluorouracil or carboplatin.",
    "caveats": [
      "Designed as a superiority trial for paclitaxel plus fluorouracil over cisplatin or carboplatin rather than a non-inferiority trial, and quality of life was not collected.",
      "All arms received 61.2 Gy radiotherapy per Chinese practice rather than the 50.4 Gy dose commonly used in Western centres, and 23 enrolled patients were restaged to stage IVb on radiology review.",
      "Text and Table 2 contain minor count discrepancies: Results text prints 69 events (60.8%) for grade 3 or 4 neutropenia with cisplatin whereas Table 2 sums to 65 (19 grade 3 plus 46 grade 4), and prints 22 events (21.5%) for grade 2 or higher pneumonitis with carboplatin whereas Table 2 sums to 23 (21 grade 2 plus 2 grade 3)."
    ],
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8861838/"
      },
      {
        "label": "ClinicalTrials.gov NCT02459457",
        "url": "https://clinicaltrials.gov/study/NCT02459457"
      },
      {
        "label": "Journal",
        "url": "https://doi.org/10.1001/jamanetworkopen.2022.0120"
      }
    ],
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC8861838",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8861838/",
      "accessed": "2026-12-20"
    },
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT02459457",
        "url": "https://clinicaltrials.gov/study/NCT02459457",
        "relation": "primary-study"
      }
    ]
  },
  {
    "kind": "paper",
    "id": "paper-yang-t-ecrp-mie-2022",
    "name": "Tailored, Early Comprehensive Rehabilitation Program (t-ECRP) based on ERAS after minimally invasive oesophagectomy",
    "authors": "Yang F, Li L, Mi Y, Zou L, Chu X, Sun A, Sun H, Xing W, Yuan X.",
    "journal": "Supportive Care in Cancer",
    "year": 2022,
    "asOf": "2026-12-20",
    "doi": "10.1007/s00520-022-06924-8",
    "pmid": "35190895",
    "paperType": "rct",
    "studyRole": "primary-report",
    "participants": 250,
    "changedPractice": false,
    "trials": [
      "yang-t-ecrp-mie-2022"
    ],
    "cancers": [
      "esophageal"
    ],
    "drugs": [],
    "tldr": "In a single-centre Chinese randomised pilot trial of patients undergoing minimally invasive oesophagectomy, a tailored perioperative rehabilitation programme was associated with faster bowel recovery, better discharge-day physical function, higher discharge readiness, and shorter postoperative hospital stays among analysed completers.",
    "summary": "Two hundred fifty patients with oesophageal cancer undergoing minimally invasive oesophagectomy were randomly assigned to a tailored early comprehensive rehabilitation programme or routine care, and 215 (107 intervention, 108 control) were included in the final analysis on the day of discharge. Compared with routine care, analysed intervention patients had shorter times to first flatus and bowel movement, faster timed up and go performance, lower frailty scores, higher readiness for hospital discharge scores, and shorter postoperative hospital stays.",
    "whatItMeans": "A structured perioperative activity plan may aid short-term functional recovery after minimally invasive oesophagectomy, but excluding 35 randomised patients including those with severe postoperative complications and unblinded staff assessment limit confidence in the size of the effect.",
    "caveats": [
      "The paper prints ClinicalTrials.gov identifier NCT01998230, which on ClinicalTrials.gov belongs to a different 2014 to 2015 early oral feeding trial at the same hospital (280 patients) rather than this 2019 to 2020 rehabilitation trial; no separate matching registration was identified.",
      "The abstract states that 215 patients were enrolled and randomised, whereas the full text reports 250 patients were randomised and 35 (18 intervention, 17 control) were excluded after randomisation—including for severe postoperative complications—leaving 215 analysed without an intention-to-treat analysis.",
      "Single-centre pilot trial with unblinded research staff and short preoperative rehabilitation window (7 to 10 days); outcomes were assessed only up to hospital discharge."
    ],
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9046291/"
      },
      {
        "label": "Journal",
        "url": "https://doi.org/10.1007/s00520-022-06924-8"
      },
      {
        "label": "Unrelated NCT01998230 printed in the paper",
        "url": "https://clinicaltrials.gov/study/NCT01998230"
      }
    ],
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC9046291",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9046291/",
      "accessed": "2026-12-20"
    }
  },
  {
    "kind": "paper",
    "id": "paper-zhu-exelox-gastric-2022",
    "name": "EXELOX: XELOX doublet versus EOX triplet as first-line treatment for advanced gastric cancer",
    "authors": "Zhu XD, Huang MZ, Wang YS, Feng WJ, Chen ZY, He YF, Zhang XW, Wang CC, Sheng WQ, Huang D, Wang J, Liu TS, Li J.",
    "journal": "Cancer Communications",
    "year": 2022,
    "asOf": "2026-12-20",
    "doi": "10.1002/cac2.12278",
    "pmid": "35212487",
    "paperType": "rct",
    "studyRole": "primary-report",
    "participants": 448,
    "changedPractice": false,
    "trials": [
      "exelox"
    ],
    "cancers": [
      "gastric"
    ],
    "drugs": [
      "oxaliplatin",
      "capecitabine",
      "epirubicin"
    ],
    "tldr": "In the phase 3 EXELOX trial in previously untreated advanced gastric cancer, doublet XELOX was non-inferior to triplet EOX for progression-free survival with similar overall survival and substantially fewer grade 3 or 4 adverse events.",
    "summary": "Four hundred forty-eight patients with previously untreated advanced gastric cancer in China were randomly assigned to first-line XELOX (oxaliplatin plus capecitabine) or EOX (epirubicin, oxaliplatin, plus capecitabine). XELOX met the prespecified non-inferiority margin (hazard ratio below 1.30) for progression-free survival in both intention-to-treat and per-protocol analyses, overall survival did not differ significantly, and grade 3 or 4 adverse events were markedly lower with XELOX.",
    "whatItMeans": "Adding epirubicin to first-line oxaliplatin plus capecitabine increased severe haematologic and gastrointestinal toxicity without improving progression-free or overall survival in the overall advanced gastric cancer population, although modern first-line care often incorporates HER2-targeted or immune checkpoint therapy where eligible.",
    "caveats": [
      "Open-label trial conducted in China; modern first-line standard regimens for HER2-positive or PD-L1-positive advanced gastric cancer add targeted or immunotherapy agents not used in EXELOX.",
      "The abstract reports intention-to-treat objective response rates of 37.4% versus 45.1% (P = 0.291), whereas Results text prints 39.0% versus 47.4% (the per-protocol rates in Supplementary Table S4) while labelling them intention-to-treat.",
      "Printed chi-square P values for several 2x2 comparisons in Table 2 (including total grade 3 or 4 adverse events, printed P = 0.001) and objective response rate (printed P = 0.291) do not reproduce from simple 2x2 counts."
    ],
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9017757/"
      },
      {
        "label": "ClinicalTrials.gov NCT02395640",
        "url": "https://clinicaltrials.gov/study/NCT02395640"
      },
      {
        "label": "Journal",
        "url": "https://doi.org/10.1002/cac2.12278"
      }
    ],
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC9017757",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9017757/",
      "accessed": "2026-12-20"
    },
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT02395640",
        "url": "https://clinicaltrials.gov/study/NCT02395640",
        "relation": "primary-study"
      }
    ]
  }
];
