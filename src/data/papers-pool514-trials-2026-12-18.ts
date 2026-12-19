import type { PaperInput, TrialInput } from "@/lib/schema";

export const rialtoTrial: TrialInput = {
  id: "nct01678430",
  kind: "trial",
  name: "RIAltO",
  nct: "NCT01678430",
  phase: "3",
  asOf: "2026-12-18",
  sponsor: "University of Liverpool",
  cancers: [
    "cll"
  ],
  drugs: [
    "ofatumumab",
    "bendamustine",
    "chlorambucil"
  ],
  keyPapers: [
    "paper-lim-rialto"
  ],
  setting: "First treatment for chronic lymphocytic leukaemia in people unsuitable for intensive chemoimmunotherapy",
  tldr: "This trial compared two chemotherapy drugs given with ofatumumab to people starting treatment for chronic lymphocytic leukaemia.",
  summary: "The trial randomly assigned patients to bendamustine or chlorambucil alongside ofatumumab. A subset also received idelalisib or placebo. Researchers used blood samples from the trial to study immune cells and later clinical events.",
  links: [
    {
      label: "Full text on PubMed Central",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12043603/"
    },
    {
      label: "ClinicalTrials.gov NCT01678430",
      url: "https://clinicaltrials.gov/study/NCT01678430"
    }
  ]
};

export const papersPool514: PaperInput[] = [
  {
    id: "paper-jarugula-prevapix",
    kind: "paper",
    name: "Apixaban exposure in children receiving asparaginase in PREVAPIX",
    asOf: "2026-12-18",
    journal: "Clinical pharmacology and therapeutics",
    year: 2025,
    authors: "Jarugula P, Ajavon-Hartmann T, Obianom O, et al.",
    doi: "10.1002/cpt.3616",
    pmid: "40302153",
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC12272317",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12272317/",
      accessed: "2026-12-18"
    },
    paperType: "translational",
    studyRole: "secondary-analysis",
    participants: 224,
    cancers: [
      "all-leukemia"
    ],
    drugs: [
      "apixaban"
    ],
    registrations: [
      {
        registry: "ClinicalTrials.gov",
        id: "NCT02369653",
        url: "https://clinicaltrials.gov/study/NCT02369653",
        relation: "parent-trial"
      }
    ],
    links: [
      {
        label: "Full text on PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12272317/"
      },
      {
        label: "ClinicalTrials.gov NCT02369653",
        url: "https://clinicaltrials.gov/study/NCT02369653"
      },
      {
        label: "Journal article",
        url: "https://doi.org/10.1002/cpt.3616"
      }
    ],
    summary: "The researchers added 431 apixaban concentrations from 224 children with acute lymphoblastic leukaemia or lymphoblastic lymphoma to an existing model. They used the model to compare exposure across weight groups and with adults. A separate analysis matched drug levels to measurements of factor Xa inhibition.",
    findings: [
      "The model estimated a 52.4% lower absorption rate constant in these children than in adults and an 81.1% lower rate than in other children at risk of blood clots.",
      "The final analysis of factor Xa inhibition used 151 measurements from 130 children. The estimated slope was 0.839, with a 95% confidence interval of 0.817 to 0.861."
    ],
    whatItMeans: "The model helps explain how weight and illness affect drug levels. It cannot establish how many blood clots apixaban prevents.",
    caveats: [
      "The model combined trial measurements with earlier data. The simulations include younger children than those enrolled in PREVAPIX.",
      "Table 5 gives 62.4 ng/mL for the lowest weight group. The Results give 62.7 as the lower end of the range."
    ],
    tldr: "Researchers used blood samples from children taking apixaban during chemotherapy to estimate how quickly their bodies absorbed the medicine.",
    cohorts: [
      {
        name: "Children with drug concentrations",
        role: "study-cohort",
        n: 224,
        from: "PREVAPIX"
      },
      {
        name: "Children with paired activity and concentration measurements",
        role: "reanalysis",
        n: 130,
        from: "PREVAPIX"
      }
    ]
  },
  {
    id: "paper-abedin-bmt-ctn-1703",
    kind: "paper",
    name: "Preventing graft-versus-host disease in older adults in BMT CTN 1703",
    asOf: "2026-12-18",
    journal: "Blood advances",
    year: 2025,
    authors: "Abedin S, Martens MJ, Bolaños-Meade J, et al.",
    doi: "10.1182/bloodadvances.2025015964",
    pmid: "40305657",
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC12274666",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12274666/",
      accessed: "2026-12-18"
    },
    paperType: "rct",
    studyRole: "secondary-analysis",
    participants: 96,
    cancers: [
      "aml",
      "all-leukemia",
      "cll"
    ],
    drugs: [
      "cyclophosphamide",
      "methotrexate"
    ],
    registrations: [
      {
        registry: "ClinicalTrials.gov",
        id: "NCT03959241",
        url: "https://clinicaltrials.gov/study/NCT03959241",
        relation: "parent-trial"
      }
    ],
    links: [
      {
        label: "Full text on PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12274666/"
      },
      {
        label: "ClinicalTrials.gov NCT03959241",
        url: "https://clinicaltrials.gov/study/NCT03959241"
      },
      {
        label: "Journal article",
        url: "https://doi.org/10.1182/bloodadvances.2025015964"
      }
    ],
    summary: "This post hoc analysis covered 96 adults aged 70 or older with blood cancers. The trial compared cyclophosphamide after transplant plus tacrolimus and mycophenolate with tacrolimus and methotrexate. The main outcome counted severe acute graft-versus-host disease, chronic disease requiring systemic immune suppression, relapse or progression, or death.",
    findings: [
      "At one year, an estimated 67.1% in the cyclophosphamide group and 29.5% in the comparison group were alive without these events after adjustment. The hazard ratio was 0.27, with a 95% confidence interval of 0.13 to 0.55.",
      "Among those who received a transplant, adjusted one-year survival was 94.3% and 60.2%, respectively."
    ],
    whatItMeans: "These estimates describe the older participants. The study was too small to tell whether age changed the treatment effect.",
    caveats: [
      "The main analysis included 43 and 53 people by assignment. Secondary analyses included 43 and 51 transplant recipients.",
      "The toxicity table labels the comparison group as 51, but its maximum grade counts add to 53. The text reports four deaths as 8% and the supplement gives 9.3%.",
      "The abstract reports P = .001 for the main outcome. The Results report P < .001 for the adjusted hazard ratio."
    ],
    tldr: "Researchers looked back at older adults in a donor transplant trial. More people in the group assigned cyclophosphamide were alive a year later without relapse or serious graft-versus-host disease.",
    terms: [
      "gvhd"
    ],
    studyDesign: {
      allocation: {
        method: "randomized",
        assignmentNote: "Post hoc analysis by age at randomisation."
      },
      arms: [
        {
          name: "PTCy/Tac/MMF",
          role: "experimental",
          n: 43,
          description: "Cyclophosphamide after transplant, tacrolimus and mycophenolate mofetil"
        },
        {
          name: "Tac/MTX",
          role: "active-comparator",
          n: 53,
          description: "Tacrolimus and methotrexate"
        }
      ]
    },
    cohorts: [
      {
        name: "Age 70 or older at randomisation",
        role: "study-cohort",
        n: 96,
        from: "BMT CTN 1703",
        subgroups: [
          {
            label: "PTCy/Tac/MMF",
            n: 43
          },
          {
            label: "Tac/MTX",
            n: 53
          }
        ]
      }
    ]
  },
  {
    id: "paper-lim-rialto",
    kind: "paper",
    name: "T-cell patterns before first treatment for chronic lymphocytic leukaemia in RIAltO",
    asOf: "2026-12-18",
    journal: "Frontiers in immunology",
    year: 2025,
    authors: "Lim YJ, Duckworth AD, Clarke K, et al.",
    doi: "10.3389/fimmu.2025.1528405",
    pmid: "40313965",
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC12043603",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12043603/",
      accessed: "2026-12-18"
    },
    paperType: "translational",
    studyRole: "biomarker-substudy",
    participants: 138,
    cancers: [
      "cll"
    ],
    drugs: [
      "ofatumumab",
      "bendamustine",
      "chlorambucil"
    ],
    registrations: [
      {
        registry: "ClinicalTrials.gov",
        id: "NCT01678430",
        url: "https://clinicaltrials.gov/study/NCT01678430",
        relation: "parent-trial"
      }
    ],
    links: [
      {
        label: "Full text on PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12043603/"
      },
      {
        label: "ClinicalTrials.gov NCT01678430",
        url: "https://clinicaltrials.gov/study/NCT01678430"
      },
      {
        label: "Journal article",
        url: "https://doi.org/10.3389/fimmu.2025.1528405"
      }
    ],
    summary: "Researchers measured T cells before chemoimmunotherapy in 79 people and checked selected patterns in another 59. They compared the frequency of specific cells with later infections, second cancers and deaths.",
    findings: [
      "In the validation group, people with a higher proportion of the selected helper cells had a lower rate of severe infection over time. The hazard ratio was 0.245, with a 95% confidence interval of 0.061 to 0.981.",
      "Only two people in the validation group developed a severe second cancer, too few to check that association.",
      "For survival in the validation group, the hazard ratio was 0.352. Its 95% confidence interval of 0.123 to 1.005 includes no difference despite a log-rank P value of 0.042."
    ],
    whatItMeans: "These associations do not show that changing the number of T cells prevents infections or helps people live longer.",
    caveats: [
      "The trial assigned treatments. The researchers compared naturally occurring differences in cells.",
      "The validation group all received bendamustine and ofatumumab. The results may differ with newer treatments.",
      "The supplement reports a link between the T7 cluster and progression in a continuous model. The comparison above and below the median did not confirm it."
    ],
    tldr: "In people starting treatment for chronic lymphocytic leukaemia, some immune cell patterns in blood samples were linked to later infections or a second cancer.",
    trials: [
      "nct01678430"
    ],
    cohorts: [
      {
        name: "Discovery",
        role: "discovery",
        n: 79,
        from: "RIAltO"
      },
      {
        name: "Validation",
        role: "validation",
        n: 59,
        from: "RIAltO",
        regimen: "Bendamustine and ofatumumab"
      },
      {
        name: "Cell stimulation subset",
        role: "reanalysis",
        n: 30,
        from: "RIAltO discovery cohort"
      }
    ],
    biomarkerDefinitions: [
      {
        name: "T-cell subpopulations expressing T-bet",
        method: "Mass cytometry with FlowSOM clustering and Boolean gating",
        specimen: "Peripheral blood",
        timepoint: "Before treatment",
        panelSize: 37,
        cutoffBasis: "cohort-percentile"
      }
    ]
  },
  {
    id: "paper-saperstein-osprey",
    kind: "paper",
    name: "Hormone therapy and prostate cancer scan accuracy in OSPREY cohort B",
    asOf: "2026-12-18",
    journal: "The Prostate",
    year: 2025,
    authors: "Saperstein L, Rowe SP, Gorin MA, et al.",
    doi: "10.1002/pros.24909",
    pmid: "40320701",
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC12211537",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12211537/",
      accessed: "2026-12-18"
    },
    paperType: "observational",
    studyRole: "secondary-analysis",
    participants: 93,
    cancers: [
      "prostate"
    ],
    drugs: [
      "pylarify"
    ],
    registrations: [
      {
        registry: "ClinicalTrials.gov",
        id: "NCT02981368",
        url: "https://clinicaltrials.gov/study/NCT02981368",
        relation: "parent-trial"
      }
    ],
    links: [
      {
        label: "Full text on PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12211537/"
      },
      {
        label: "ClinicalTrials.gov NCT02981368",
        url: "https://clinicaltrials.gov/study/NCT02981368"
      },
      {
        label: "Journal article",
        url: "https://doi.org/10.1002/pros.24909"
      }
    ],
    summary: "Three independent readers assessed piflufolastat scans in men with suspected recurrent or metastatic prostate cancer. Of 117 men scanned, 93 had biopsy results for comparison. The researchers grouped these men by ongoing hormone therapy and separately by testosterone level.",
    findings: [
      "Median sensitivity across readers was 96.4% with hormone therapy and 95.3% without it in Table 3. Median positive predictive value was 90.0% and 77.4%, respectively."
    ],
    whatItMeans: "The scans detected most biopsy-confirmed cancers in both groups. This comparison cannot determine whether stopping hormone therapy would improve a scan.",
    caveats: [
      "This post hoc analysis included 32 men on hormone therapy and 61 off it. The groups differed at baseline. The authors did not formally test equivalence.",
      "The abstract gives 95.4% sensitivity without hormone therapy. The Results and Table 3 give 95.3%. For low testosterone, the text gives 85.2% positive predictive value and Table 4 gives 85.4% for the middle reader estimate.",
      "The authors did not assess specificity or negative predictive value because there were no true negatives."
    ],
    tldr: "Researchers compared prostate cancer scans with biopsies. The scans found most cancers in men taking hormone therapy and in men who were not.",
    trials: [
      "nct02981368"
    ],
    sampleFlow: [
      {
        stage: "Cohort B scanned",
        n: 117
      },
      {
        stage: "Scan and biopsy available",
        n: 93
      }
    ],
    cohorts: [
      {
        name: "Men with evaluable pathology",
        role: "study-cohort",
        n: 93,
        from: "OSPREY cohort B",
        subgroups: [
          {
            label: "Concurrent hormone therapy",
            n: 32
          },
          {
            label: "No concurrent hormone therapy",
            n: 61
          }
        ]
      }
    ]
  }
];
