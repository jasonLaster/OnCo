import type { PaperInput, TrialInput } from "@/lib/schema";

export const trialsPool622: TrialInput[] = [
  {
    "kind": "trial",
    "id": "jasper",
    "name": "JASPER",
    "nct": "NCT03308942",
    "asOf": "2026-12-20",
    "phase": "2",
    "sponsor": "Tesaro, Inc.",
    "status": "completed",
    "setting": "Advanced non-small cell lung cancer",
    "tldr": "JASPER studied niraparib alone and in combinations for advanced lung cancer.",
    "summary": "The first two groups received niraparib with pembrolizumab as their first treatment. Researchers assessed tumour response separately by PD-L1 level.",
    "result": "Some people with advanced non-small cell lung cancer responded to first-line niraparib plus pembrolizumab.",
    "cancers": [
      "nsclc"
    ],
    "drugs": [
      "niraparib",
      "pembrolizumab"
    ],
    "keyPapers": [
      "paper-jasper-niraparib"
    ],
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9293160/"
      },
      {
        "label": "ClinicalTrials.gov NCT03308942",
        "url": "https://clinicaltrials.gov/study/NCT03308942"
      },
      {
        "label": "Journal",
        "url": "https://doi.org/10.1002/cncr.33885"
      }
    ]
  },
  {
    "kind": "trial",
    "id": "critics",
    "name": "CRITICS",
    "nct": "NCT00407186",
    "asOf": "2026-12-20",
    "phase": "3",
    "sponsor": "Dutch Colorectal Cancer Group",
    "setting": "Resectable gastric or gastro-oesophageal junction cancer",
    "tldr": "CRITICS compared two treatment plans around stomach cancer surgery.",
    "summary": "Both groups started with chemotherapy. After surgery the planned treatments were chemotherapy alone or chemotherapy with radiation.",
    "result": "Higher blood tumour markers before treatment were linked to shorter survival in resectable stomach or junction cancer.",
    "cancers": [
      "gastric"
    ],
    "drugs": [],
    "keyPapers": [
      "paper-critics-tumor-markers"
    ],
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8882113/"
      },
      {
        "label": "ClinicalTrials.gov NCT00407186",
        "url": "https://clinicaltrials.gov/study/NCT00407186"
      },
      {
        "label": "Journal",
        "url": "https://doi.org/10.1007/s10120-021-01258-6"
      }
    ]
  }
];

export const papersPool622: PaperInput[] = [
  {
    "kind": "paper",
    "id": "paper-jasper-niraparib",
    "name": "JASPER: Phase 2 trial of first-line niraparib plus pembrolizumab in patients with advanced non-small cell lung cancer",
    "authors": "Ramalingam SS, Thara E, Awad MM, Dowlati A, Haque B, Stinchcombe TE, Dy GK, Spigel DR, Lu S, Iyer Singh N, Tang Y, Teslenko I, Iannotti N.",
    "journal": "Cancer",
    "year": 2022,
    "asOf": "2026-12-20",
    "doi": "10.1002/cncr.33885",
    "pmid": "34478166",
    "paperType": "nonrandomized-trial",
    "studyRole": "primary-report",
    "participants": 38,
    "changedPractice": false,
    "trials": [
      "jasper"
    ],
    "cancers": [
      "nsclc"
    ],
    "drugs": [
      "niraparib",
      "pembrolizumab"
    ],
    "tldr": "Some people with advanced non-small cell lung cancer responded to first-line niraparib plus pembrolizumab.",
    "summary": "JASPER grouped patients by how much PD-L1 their tumour cells displayed. Investigators confirmed responses in both groups. Serious side effects included a death from brain dysfunction considered possibly related to pembrolizumab.",
    "whatItMeans": "Everyone in these groups received both drugs, so the study cannot tell us what niraparib added.",
    "caveats": [
      "The abstract lists NCT04475939, which belongs to the ZEAL-1L maintenance trial. The phase 2 registry linked here describes both JASPER cohorts and cites this paper."
    ],
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9293160/"
      },
      {
        "label": "ClinicalTrials.gov NCT03308942",
        "url": "https://clinicaltrials.gov/study/NCT03308942"
      },
      {
        "label": "Journal",
        "url": "https://doi.org/10.1002/cncr.33885"
      },
      {
        "label": "ZEAL-1L registration printed in the abstract",
        "url": "https://clinicaltrials.gov/study/NCT04475939"
      }
    ],
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC9293160",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9293160/",
      "accessed": "2026-12-20"
    },
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT03308942",
        "url": "https://clinicaltrials.gov/study/NCT03308942",
        "relation": "primary-study"
      }
    ]
  },
  {
    "kind": "paper",
    "id": "paper-celestial-albi",
    "name": "Efficacy and safety of cabozantinib for patients with advanced hepatocellular carcinoma based on albumin-bilirubin grade",
    "authors": "Kelley RK, Miksad R, Cicin I, Chen Y, Klümpen HJ, Kim S, Lin ZZ, Youkstetter J, Hazra S, Sen S, Cheng AL, El-Khoueiry AB, Meyer T, Abou-Alfa GK.",
    "journal": "Br J Cancer",
    "year": 2022,
    "asOf": "2026-12-20",
    "doi": "10.1038/s41416-021-01532-5",
    "pmid": "34621044",
    "paperType": "rct",
    "studyRole": "secondary-analysis",
    "participants": 703,
    "changedPractice": false,
    "trials": [
      "celestial"
    ],
    "cancers": [
      "hcc"
    ],
    "drugs": [
      "cabozantinib"
    ],
    "tldr": "Researchers looked at how people with advanced liver cancer fared on cabozantinib or placebo according to their liver function.",
    "summary": "After prior sorafenib, CELESTIAL participants received cabozantinib or placebo. Researchers grouped them using albumin and bilirubin measured before treatment. The survival estimate was less precise in the group with poorer liver function.",
    "whatItMeans": "These results cannot establish that liver function changes the benefit of cabozantinib.",
    "caveats": [
      "Researchers calculated the liver scores retrospectively and excluded the small group with the highest grade."
    ],
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8854685/"
      },
      {
        "label": "ClinicalTrials.gov NCT01908426",
        "url": "https://clinicaltrials.gov/study/NCT01908426"
      },
      {
        "label": "Journal",
        "url": "https://doi.org/10.1038/s41416-021-01532-5"
      }
    ],
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC8854685",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8854685/",
      "accessed": "2026-12-20"
    },
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT01908426",
        "url": "https://clinicaltrials.gov/study/NCT01908426",
        "relation": "parent-trial"
      }
    ],
    "studyDesign": {
      "arms": [
        {
          "name": "Cabozantinib",
          "role": "experimental"
        },
        {
          "name": "Placebo",
          "role": "placebo-comparator"
        }
      ]
    }
  },
  {
    "kind": "paper",
    "id": "paper-petal-glucose-genotypes",
    "name": "Impact of germline polymorphisms in genes regulating glucose uptake on positron emission tomography findings and outcome in diffuse large B-cell lymphoma: results from the PETAL trial",
    "authors": "Broecker-Preuss M, Becher-Boveleth N, Müller SP, Hüttmann A, Hanoun C, Grafe H, Richter J, Klapper W, Rekowski J, Bockisch A, Dührsen U.",
    "journal": "J Cancer Res Clin Oncol",
    "year": 2022,
    "asOf": "2026-12-20",
    "doi": "10.1007/s00432-021-03796-z",
    "pmid": "34708297",
    "paperType": "translational",
    "studyRole": "biomarker-substudy",
    "participants": 342,
    "changedPractice": false,
    "trials": [
      "petal"
    ],
    "cancers": [
      "dlbcl"
    ],
    "drugs": [],
    "tldr": "Inherited differences in genes involved in glucose use were linked to outcomes in some people with diffuse large B-cell lymphoma.",
    "summary": "PETAL researchers tested blood samples and compared genetic variants with scan findings and survival. One variant in the glucose transporter gene SLC2A1 remained associated with survival after statistical adjustment.",
    "whatItMeans": "The results need confirmation in another group before they could help guide care.",
    "caveats": [
      "Only a subset provided blood for genetic testing. The model selected factors using the same data."
    ],
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9470686/"
      },
      {
        "label": "ClinicalTrials.gov NCT00554164",
        "url": "https://clinicaltrials.gov/study/NCT00554164"
      },
      {
        "label": "Journal",
        "url": "https://doi.org/10.1007/s00432-021-03796-z"
      }
    ],
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC9470686",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9470686/",
      "accessed": "2026-12-20"
    },
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT00554164",
        "url": "https://clinicaltrials.gov/study/NCT00554164",
        "relation": "parent-trial"
      }
    ]
  },
  {
    "kind": "paper",
    "id": "paper-critics-tumor-markers",
    "name": "Prognostic value of tumor markers and ctDNA in patients with resectable gastric cancer receiving perioperative treatment: results from the CRITICS trial",
    "authors": "Slagter AE, Vollebergh MA, Caspers IA, van Sandick JW, Sikorska K, Lind P, Nordsmark M, Putter H, Braak JPBM, Meershoek-Klein Kranenbarg E, van de Velde CJH, Jansen EPM, Cats A, van Laarhoven HWM, van Grieken NCT, Verheij M.",
    "journal": "Gastric Cancer",
    "year": 2022,
    "asOf": "2026-12-20",
    "doi": "10.1007/s10120-021-01258-6",
    "pmid": "34714423",
    "paperType": "translational",
    "studyRole": "biomarker-substudy",
    "participants": 788,
    "changedPractice": false,
    "trials": [
      "critics"
    ],
    "cancers": [
      "gastric"
    ],
    "drugs": [],
    "tldr": "Higher blood tumour markers before treatment were linked to shorter survival in resectable stomach or junction cancer.",
    "summary": "CRITICS researchers looked back at blood tests taken before chemotherapy. Fewer people with both markers raised had surgery intended to remove all cancer. A small analysis found no clear link between the markers and circulating tumour DNA.",
    "whatItMeans": "These associations do not show which treatment to choose.",
    "caveats": [
      "The survival model excluded people with missing information. The abstract and the main results disagree on the P value for CEA."
    ],
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8882113/"
      },
      {
        "label": "ClinicalTrials.gov NCT00407186",
        "url": "https://clinicaltrials.gov/study/NCT00407186"
      },
      {
        "label": "Journal",
        "url": "https://doi.org/10.1007/s10120-021-01258-6"
      }
    ],
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC8882113",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8882113/",
      "accessed": "2026-12-20"
    },
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT00407186",
        "url": "https://clinicaltrials.gov/study/NCT00407186",
        "relation": "parent-trial"
      }
    ]
  }
];
