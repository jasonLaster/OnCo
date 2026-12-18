import type { PaperInput } from "@/lib/schema";

export const papersWave82Pool456: PaperInput[] = [
  {
    kind: "paper", asOf: "2026-12-18",
    id: "paper-tursky-ultradeep-clonal-haematopoiesis-2025",
    name: "Error-corrected ultradeep next-generation sequencing for detection of clonal haematopoiesis and haematological neoplasms – sensitivity, specificity and accuracy",
    authors: "Tursky ML, Artuz CM, Rapadas M, Wittert GA, Molloy TJ, Ma DD",
    journal: "PLOS One", year: 2025, doi: "10.1371/journal.pone.0318300", pmid: "40009600",
    paperType: "methods", studyRole: "primary-report",
    tldr: "Reading blood DNA many times revealed small groups of cells with shared genetic changes. A second test failed to confirm some of the smallest signals.",
    summary: "Tursky and colleagues checked how reliably a sequencing panel could find rare genetic changes in blood. They first tested DNA with known changes and samples from a clinical laboratory. They also studied blood from 383 men in the Florey Adelaide Male Aging Study.\n\nThe variant allele fraction is the share of DNA copies at a site that carry a change. At a fraction of at least 2%, the researchers found an average of 1.4 changes per man. Smaller signals were much more common. Some may reflect errors in reading or preparing the DNA.",
    cohorts: [
      { name: "Community sample", role: "study-cohort", from: "Florey Adelaide Male Aging Study", n: 383, description: "Men living in the community in Adelaide, Australia" },
      { name: "Clinical reference samples with reported variants", role: "validation", n: 16, unit: "specimens" },
      { name: "Clinical reference samples with no reported variants", role: "validation", n: 3, unit: "specimens" },
    ],
    findings: [
      "The panel reliably detected changes in the reference DNA at a variant allele fraction of 0.4% or more, with a higher limit of 3.1% for the ASXL1 change c.1934dup.",
      "The study reported blood cell clones of 2% to 5% in 120 of 383 men and clones above 5% in 36 of 383 men.",
      "When the researchers checked five rare changes with a second method, they detected three of them.",
    ],
    whatItMeans: "The size of a blood cell clone and the limits of the test both matter when interpreting a small signal. A blood cell clone alone does not establish a diagnosis of blood cancer.",
    caveats: [
      "This uncontrolled study tested one panel. Agreement with the clinical laboratory applied only to changes its panel covered above its detection limit.",
      "Supplementary table S5 lists 384 men with clones below 2% in a cohort of 383. That count is inconsistent. The clone size groups may overlap.",
    ],
    links: [
      { label: "Tursky et al., PLOS One", url: "https://doi.org/10.1371/journal.pone.0318300" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/40009600/" },
      { label: "Full text and supplementary tables", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11864513/" },
    ],
    pathways: ["clonal-haematopoiesis"], terms: ["ngs", "vaf"], technologies: ["mrd-testing"], sections: ["diagnostics"],
  },
];
