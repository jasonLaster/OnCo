import type { PaperInput } from "@/lib/schema";

export const papers608: PaperInput[] = [
  {
    "id": "paper-nyqvist-streng-residual-ki67",
    "kind": "paper",
    "name": "Changes in Ki67 after chemotherapy for triple-negative breast cancer",
    "aka": [
      "The prognostic value of changes in Ki67 following neoadjuvant chemotherapy in residual triple-negative breast cancer: a Swedish nationwide registry-based study"
    ],
    "asOf": "2026-12-20",
    "cancers": [
      "tnbc"
    ],
    "drugs": [],
    "paperType": "observational",
    "studyRole": "primary-report",
    "authors": "Nyqvist-Streng J, Helou M, Helou K, et al.",
    "journal": "Breast cancer research and treatment",
    "year": 2025,
    "pmid": "39799529",
    "doi": "10.1007/s10549-025-07610-z",
    "participants": 809,
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11953087/"
      },
      {
        "label": "Journal article",
        "url": "https://doi.org/10.1007/s10549-025-07610-z"
      }
    ],
    "tldr": "Women whose tumours stayed in the same Ki67 category had lower five-year survival than those whose tumours moved to a lower category.",
    "summary": "Nyqvist-Streng and colleagues used Swedish registry records to compare a marker of cell division before chemotherapy and at surgery. They measured survival from diagnosis.",
    "whatItMeans": "After accounting for age and the amount of cancer left in the breast and lymph nodes, the association with Ki67 was uncertain.",
    "caveats": [
      "The survival comparison excluded patients whose Ki67 category rose. Some patients lacked a score for residual disease."
    ]
  },
  {
    "id": "paper-claassens-dcis-tnbc",
    "kind": "paper",
    "name": "In situ disease after chemotherapy for triple-negative breast cancer",
    "aka": [
      "The effect of neoadjuvant chemotherapy on ductal carcinoma in situ in triple-negative breast cancer patients: A nationwide analysis"
    ],
    "asOf": "2026-12-20",
    "cancers": [
      "tnbc"
    ],
    "drugs": [],
    "paperType": "observational",
    "studyRole": "primary-report",
    "authors": "Claassens EL, Ploumen RAW, Kooreman LFS, et al.",
    "journal": "Breast (Edinburgh, Scotland)",
    "year": 2025,
    "pmid": "39983436",
    "doi": "10.1016/j.breast.2025.104425",
    "participants": 4494,
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11889370/"
      },
      {
        "label": "Journal article",
        "url": "https://doi.org/10.1016/j.breast.2025.104425"
      }
    ],
    "tldr": "In just over half of women whose biopsy showed ductal carcinoma in situ alongside invasive cancer, surgery found no remaining in situ disease.",
    "summary": "Claassens and colleagues linked Dutch cancer registry records to pathology reports. They assessed the invasive and in situ components separately after chemotherapy.",
    "whatItMeans": "A complete response in the invasive cancer could still leave in situ disease in the breast.",
    "caveats": [
      "Biopsies can miss in situ disease. Several regression comparisons cover fewer women than the response table. Missing data kept calcifications and comedonecrosis out of the adjusted analysis."
    ]
  },
  {
    "id": "paper-toli-ki67-dynamics",
    "kind": "paper",
    "name": "Changes in Ki-67 and survival after chemotherapy before breast surgery",
    "aka": [
      "Prognostic significance of tumour Ki-67 dynamics during neoadjuvant treatment in patients with breast cancer: a population-based cohort study"
    ],
    "asOf": "2026-12-20",
    "cancers": [
      "breast-cancer"
    ],
    "drugs": [],
    "paperType": "observational",
    "studyRole": "primary-report",
    "authors": "Toli MA, Liu X, Massa D, et al.",
    "journal": "The Lancet regional health. Europe",
    "year": 2025,
    "pmid": "40980814",
    "doi": "10.1016/j.lanepe.2025.101432",
    "participants": 2494,
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC12444493/"
      },
      {
        "label": "Journal article",
        "url": "https://doi.org/10.1016/j.lanepe.2025.101432"
      }
    ],
    "tldr": "The link between Ki-67 in remaining cancer and breast cancer survival varied by tumour subtype.",
    "summary": "Toli and colleagues studied a marker of cell division in breast biopsies and surgical samples. They measured survival from surgery and checked their triple-negative breast cancer thresholds in a separate cohort.",
    "whatItMeans": "The study found a link with breast cancer survival in triple-negative disease. The association was uncertain in cancers that tested positive for HER2.",
    "caveats": [
      "The researchers selected thresholds using survival data. The comparison with complete response cannot establish equivalent survival or identify who can omit further treatment."
    ]
  },
  {
    "id": "paper-sung-her2-discordance",
    "kind": "paper",
    "name": "Changes in HER2 status between breast biopsy and surgery",
    "aka": [
      "Alteration of HER2 Status Following Neoadjuvant Chemotherapy in Breast Cancer: A Clinicopathological Analysis Focusing on HER2-Low Status"
    ],
    "asOf": "2026-12-20",
    "cancers": [
      "breast-cancer"
    ],
    "drugs": [],
    "paperType": "observational",
    "studyRole": "primary-report",
    "authors": "Sung HJ, Kwon HJ, Bai K, et al.",
    "journal": "Cancer research and treatment",
    "year": 2026,
    "pmid": "40968607",
    "doi": "10.4143/crt.2025.761",
    "participants": 1063,
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC13680079/"
      },
      {
        "label": "Journal article",
        "url": "https://doi.org/10.4143/crt.2025.761"
      }
    ],
    "tldr": "In about one in five patients with cancer left after chemotherapy, the HER2 category differed between biopsy and surgery.",
    "summary": "Sung and colleagues compared paired samples at a Korean hospital. The most common change was from HER2-zero to HER2-low.",
    "whatItMeans": "A change in category was associated with shorter disease-free survival overall. The study could not show whether changing treatment based on repeat testing helps.",
    "caveats": [
      "Only patients with residual disease could provide paired samples. The hormone receptor subgroups had different results, which alone cannot establish that the association differs between them."
    ]
  }
];
