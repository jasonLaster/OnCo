import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-20";

export const papersWave90Pool726: PaperInput[] = [
  {
    kind: "paper", id: "paper-feng-her2-brain-relapse-2026",
    name: "Case Report: Pathological complete response yet early brain relapse in HER2-positive breast cancer: a case-based review",
    authors: "Feng J, Tong Y, Zhang Z, He Y", journal: "Frontiers in Immunology", year: 2026,
    pmid: "41562063", doi: "10.3389/fimmu.2025.1668995", asOf,
    paperType: "case-report", studyRole: "primary-report", participants: 1,
    cancers: ["breast-cancer"], drugs: ["docetaxel", "trastuzumab", "pertuzumab", "capecitabine"],
    reading: { version: "published", source: "PubMed Central", pmcid: "PMC12813026", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12813026/", accessed: asOf },
    links: [{ label: "Full case report", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12813026/" }],
    tldr: "Surgery found no remaining breast cancer after treatment in one woman, but doctors later found cancer in her brain.",
    summary: "A woman with stage IIIC HER2-positive breast cancer received docetaxel, trastuzumab and pertuzumab before surgery. The breast and the lymph nodes removed at surgery showed a complete pathological response. She then received chemotherapy, maintenance antibodies and radiotherapy. Headaches led to a brain scan in January 2025. Scans elsewhere showed no recurrence.",
    findings: [
      "All 10 axillary and 23 cervical lymph nodes were free of cancer at surgery.",
      "The patient developed grade 1 hand-foot syndrome on pyrotinib and capecitabine. At follow-up in November 2025 she was alive with stable disease in the brain and no new neurological symptoms.",
    ],
    whatItMeans: "A complete response in the breast and nearby nodes cannot rule out disease elsewhere. A single case cannot estimate the risk of brain relapse.",
    caveats: [
      "There was no baseline brain scan, so the timing of spread is uncertain.",
      "The abstract describes a year of maintenance therapy. The case history counts a year of total HER2 treatment and dates maintenance from March to November 2024.",
      "The report calls the April brain scan a six-week assessment, although the listed treatment start was in January.",
    ],
  },
  {
    kind: "paper", id: "paper-steen-ecotyper-dlbcl-2021",
    name: "The landscape of tumor cell states and ecosystems in diffuse large B cell lymphoma",
    authors: "Steen CB, Luca BA, Esfahani MS, et al.", journal: "Cancer Cell", year: 2021,
    pmid: "34597589", doi: "10.1016/j.ccell.2021.08.011", asOf,
    paperType: "translational", studyRole: "secondary-analysis",
    cancers: ["dlbcl"], trials: ["remodl-b"], drugs: ["bortezomib"],
    registrations: [{ registry: "ClinicalTrials.gov", id: "NCT01324596", relation: "parent-trial", note: "Matched by trial name and treatment on ClinicalTrials.gov. The manuscript names REMoDL-B without the identifier.", url: "https://clinicaltrials.gov/study/NCT01324596" }],
    reading: { version: "accepted-manuscript", source: "PubMed Central", pmcid: "PMC9205168", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9205168/", accessed: asOf },
    links: [
      { label: "Full manuscript", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9205168/" },
      { label: "Accompanying commentary", url: "https://pubmed.ncbi.nlm.nih.gov/34597590/" },
    ],
    tldr: "In diffuse large B-cell lymphoma, patterns of cells in tumour samples were linked to how long patients lived.",
    summary: "Steen and colleagues used gene activity to identify groups of cells that often appeared together. They called these groups lymphoma ecotypes. Across datasets, 8 of 9 ecotypes were associated with survival. The researchers also studied 928 tumour profiles from the REMoDL-B trial, which tested adding bortezomib to standard treatment.",
    findings: [
      "The ecotype called LE9 was associated with longer survival. LE5 was not prognostic.",
      "Of 44 cell states, CD8 T cell S1 ranked highest for potential benefit from bortezomib. The researchers ranked states using survival associations within each treatment arm.",
      "In a simulated selection of patients with high levels of that state, the bortezomib arm had longer overall and progression-free survival. The authors reported that the signal was confined to the activated B-cell subtype when they split patients by cell of origin.",
    ],
    whatItMeans: "This analysis suggests a marker to study in future trials. It does not establish who should receive bortezomib.",
    caveats: ["The original trial did not show an overall survival benefit. Researchers selected the marker retrospectively and simulated selection within the same trial. The ranking tests do not measure the size of a treatment effect."],
  },
];
