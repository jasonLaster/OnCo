import type { PaperInput } from "@/lib/schema";

export const papersPool718: PaperInput[] = [
  {
    kind: "paper",
    id: "paper-desilets-cryovate-2024",
    name: "CRYOVATE: A Pilot Study of Lung Cancer Cryoactivation in Combination With Immunotherapy in Advanced NSCLC",
    journal: "JTO Clinical and Research Reports",
    authors: "Desilets A, Pinheiro G, Belkaid W, et al.",
    year: 2024,
    pmid: "39624249",
    doi: "10.1016/j.jtocrr.2024.100737",
    asOf: "2026-12-20",
    paperType: "nonrandomized-trial",
    studyRole: "primary-report",
    participants: 8,
    cancers: ["nsclc"],
    drugs: ["pembrolizumab"],
    links: [
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11609556/" },
      { label: "ClinicalTrials.gov (NCT04793815)", url: "https://clinicaltrials.gov/study/NCT04793815" },
    ],
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC11609556",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11609556/",
      accessed: "2026-12-20",
    },
    pubmedIndex: {
      pmid: "39624249",
      doi: "10.1016/j.jtocrr.2024.100737",
      publicationTypes: ["Clinical Trial, Phase I", "Journal Article"],
      registrations: ["NCT04793815"],
      pmcid: "PMC11609556",
    },
    tldr: "In the CRYOVATE single-arm pilot trial of eight people with previously untreated advanced non-small-cell lung cancer and high PD-L1 expression, freezing a tumour site before starting pembrolizumab caused no severe side effects, but only two of eight patients had a partial response and the trial stopped early for futility.",
    summary: "Eight patients with previously untreated unresectable or metastatic non-small-cell lung cancer and high PD-L1 expression (without targetable EGFR, ALK, ROS1, or BRAF alterations) underwent tumour cryoactivation using a carbon-dioxide cryoprobe followed five days later by pembrolizumab. Four patients had mild grade 1 procedure complications and three had grade 1 or 2 immune-related side effects, with no grade 3 or higher adverse events and no pembrolizumab interruptions for immune-related toxicity. Two of eight patients had a confirmed partial response (25%), missing the trial's 35% first-stage objective response rate target.",
    findings: [
      "Confirmed objective response rate was 25% (two of eight patients had a partial response and none had a complete response), so accrual stopped at the first-stage futility boundary.",
      "With a median follow-up of 30.9 months, median progression-free survival was 3.8 months and median overall survival was 13.0 months, with five deaths from cancer progression.",
      "No grade 3 or higher adverse events occurred; four patients had grade 1 cryoactivation complications (neck oedema, lymph node pain, asymptomatic pneumothorax, and asymptomatic pneumoperitoneum) and three had grade 1 or 2 immune-related adverse events (thyroiditis and skin rash).",
      "In five patients with paired baseline and four-week tumour biopsies, exploratory immunohistochemistry showed higher post-treatment CD8-positive T-cell infiltration in patients with clinical benefit than in those without (p = 0.02 in Results; p = 0.03 in the Abstract).",
    ],
    whatItMeans: "Tumour cryoactivation before first-line pembrolizumab was feasible and well tolerated in this small pilot study, but response and survival outcomes did not show evidence of added benefit over historical pembrolizumab monotherapy cohorts.",
    caveats: [
      "Single-arm phase 1 pilot study with eight enrolled patients and no concurrent pembrolizumab-alone control arm, stopped early for futility.",
      "One patient withdrew consent after one dose of pembrolizumab due to worsening respiratory symptoms without radiographic progression and was conservatively counted as progressive disease.",
      "Paired biopsy immunohistochemistry was available for only five of eight patients, and the abstract and results text print different p values (0.03 versus 0.02) for post-treatment CD8-positive T-cell enrichment.",
    ],
  },
];
