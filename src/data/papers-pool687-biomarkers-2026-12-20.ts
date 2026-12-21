import type { PaperInput } from "@/lib/schema";

export const papersPool687: PaperInput[] = [
  {
    "kind": "paper",
    "id": "paper-gan-breast-brain-metastasis-architecture",
    "name": "Distinct tumor architectures and microenvironments for the initiation of breast cancer metastasis in the brain",
    "journal": "Cancer cell",
    "year": 2024,
    "doi": "10.1016/j.ccell.2024.08.015",
    "pmid": "39270646",
    "authors": "Gan S, Macalinao DG, et al.",
    "asOf": "2026-12-20",
    "paperType": "translational",
    "studyRole": "primary-report",
    "cancers": [
      "tnbc",
      "breast-her2-positive"
    ],
    "tldr": "In brain tissue from people with breast cancer, researchers saw different patterns of growth around blood vessels.",
    "summary": "At rapid autopsy, triple-negative breast cancer cells often wrapped around vessels. Clusters touching vessels were more common in HER2-positive samples. In larger surgically removed deposits, immune cells mixed more closely with triple-negative cancer cells.",
    "whatItMeans": "The tissue findings describe how cancer cells and nearby brain cells are arranged.",
    "caveats": [
      "The rapid autopsy series included only two patients of each subtype. Experiments on the mechanisms used mouse models."
    ],
    "cohorts": [
      {
        "name": "Rapid autopsy brain specimens",
        "n": 4,
        "role": "study-cohort"
      }
    ],
    "reading": {
      "version": "accepted-manuscript",
      "source": "PubMed Central",
      "pmcid": "PMC12093277",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC12093277/",
      "accessed": "2026-12-20"
    }
  },
  {
    "kind": "paper",
    "id": "paper-pagadala-germline-tumor-immunity",
    "name": "Germline modifiers of the tumor immune microenvironment implicate drivers of cancer risk and immunotherapy response",
    "journal": "Nature communications",
    "year": 2023,
    "doi": "10.1038/s41467-023-38271-5",
    "pmid": "37173324",
    "authors": "Pagadala M, Sears TJ, et al.",
    "asOf": "2026-12-20",
    "paperType": "translational",
    "studyRole": "primary-report",
    "cancers": [
      "melanoma"
    ],
    "tldr": "Inherited genetic differences helped researchers distinguish people who responded to immunotherapy in two groups with kidney or lung cancer.",
    "summary": "Researchers built a genetic score using melanoma studies. Responders had higher scores in two independent cohorts. No single variant passed the correction for multiple tests in the melanoma analysis.",
    "whatItMeans": "The score needs further testing before it can guide treatment choices.",
    "caveats": [
      "The study reused patient cohorts. The experiments testing inhibition of cathepsin S were in mice."
    ],
    "cohorts": [
      {
        "name": "Melanoma checkpoint blockade",
        "n": 279,
        "role": "training"
      },
      {
        "name": "Clear cell renal carcinoma",
        "n": 68,
        "role": "external-validation"
      },
      {
        "name": "Non-small cell lung cancer",
        "n": 34,
        "role": "external-validation"
      },
      {
        "name": "MD Anderson melanoma cases and controls",
        "n": 3029,
        "role": "validation"
      },
      {
        "name": "ELLIPSE prostate cancer cases and controls",
        "n": 91644,
        "role": "validation"
      }
    ],
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC10182072",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10182072/",
      "accessed": "2026-12-20"
    }
  },
  {
    "kind": "paper",
    "id": "paper-prat-plasma-dna-metastatic-breast",
    "name": "Circulating tumor DNA reveals complex biological features with clinical relevance in metastatic breast cancer",
    "journal": "Nature communications",
    "year": 2023,
    "doi": "10.1038/s41467-023-36801-9",
    "pmid": "36859416",
    "authors": "Prat A, Brasó-Maristany F, et al.",
    "asOf": "2026-12-20",
    "paperType": "translational",
    "studyRole": "primary-report",
    "cancers": [
      "breast-hr-positive"
    ],
    "tldr": "Patterns in tumour DNA in the blood were linked to how long metastatic breast cancer stayed under control during treatment.",
    "summary": "In hormone receptor-positive, HER2-negative disease, higher scores for a pattern of genetic losses were associated with earlier progression during endocrine therapy with a CDK4/6 inhibitor. Researchers also compared response and survival across four tumour DNA groups.",
    "whatItMeans": "These findings describe outcomes among people on the combination. They cannot show who benefits from adding the inhibitor.",
    "caveats": [
      "Plasma signature analyses required enough tumour DNA in the blood. The tissue analysis used a different assay. Figure-only estimates are outside this extraction."
    ],
    "cohorts": [
      {
        "name": "CDK-Validation-1",
        "n": 124,
        "role": "validation"
      },
      {
        "name": "CDK-Validation-2",
        "n": 121,
        "role": "validation"
      },
      {
        "name": "MSK tissue cohort",
        "n": 381,
        "role": "external-validation"
      }
    ],
    "reading": {
      "version": "published",
      "source": "PubMed Central",
      "pmcid": "PMC9977734",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9977734/",
      "accessed": "2026-12-20"
    }
  }
];

export const linksPool687: Record<string, string[]> = {
  "tnbc": [
    "paper-gan-breast-brain-metastasis-architecture"
  ],
  "breast-her2-positive": [
    "paper-gan-breast-brain-metastasis-architecture"
  ],
  "melanoma": [
    "paper-pagadala-germline-tumor-immunity"
  ],
  "breast-hr-positive": [
    "paper-prat-plasma-dna-metastatic-breast"
  ]
};
