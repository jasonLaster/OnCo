import type { PaperInput } from "@/lib/schema";

export const papersWave83Pool459: PaperInput[] = [
  {
    id: "paper-arnold-globocan-breast-burden-2022",
    kind: "paper",
    name: "Current and future burden of breast cancer: Global statistics for 2020 and 2040",
    authors: "Arnold M, Morgan E, Rumgay H, et al.",
    journal: "The Breast",
    year: 2022,
    doi: "10.1016/j.breast.2022.08.010",
    pmid: "36084384",
    asOf: "2026-12-18",
    cancers: ["breast-cancer"],
    paperType: "observational",
    studyRole: "secondary-analysis",
    studyDesign: {
      allocation: { method: "non-randomized", sampling: "population-based", period: "2020", assignmentNote: "Uncontrolled analysis of national estimates for 185 countries and territories." },
    },
    cohorts: [
      { name: "Female population in 185 countries and territories", role: "reanalysis", from: "GLOBOCAN 2020", period: "2020", description: "Primary invasive breast cancer, with separate estimates for women under 50 and those aged 50 or older." },
    ],
    tldr: "The authors estimated how many women developed or died from breast cancer worldwide. They also estimated how population growth and ageing could change those numbers by 2040.",
    summary: "The researchers used national estimates of new breast cancers and deaths in women from GLOBOCAN, the global cancer database. They adjusted rates for age to help compare places with different age distributions. To project the number of cases and deaths in 2040, they applied the 2020 rates to the projected population.",
    findings: [
      "Table 1 gives an estimated 2,261,419 new cases and 684,996 deaths worldwide in 2020. The age-standardised rates were 47.8 new cases and 13.6 deaths per 100,000 women.",
      "The model projects about 3 million new cases and 1 million deaths worldwide in 2040 if the 2020 rates stay the same.",
    ],
    whatItMeans: "Health services may need to care for more people with breast cancer even if the risk at each age stays the same.",
    caveats: [
      "The quality and coverage of cancer records vary by country. The model allows for population growth and ageing but cannot tell us how rates will change.",
      "The abstract puts new cases above 2.3 million. The lower estimate in Table 1 agrees with the combined age groups in Table 2.",
    ],
    dataAvailability: "public-repository",
    competingInterests: { status: "none-declared" },
    links: [{ label: "Full paper and tables", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9465273/" }],
  },
  {
    id: "paper-adalsteinsson-cfdna-metastatic-exomes-2017",
    kind: "paper",
    name: "Scalable whole-exome sequencing of cell-free DNA reveals high concordance with metastatic tumors",
    authors: "Adalsteinsson VA, Ha G, Freeman SS, et al.",
    journal: "Nature Communications",
    year: 2017,
    doi: "10.1038/s41467-017-00965-y",
    pmid: "29109393",
    asOf: "2026-12-18",
    cancers: ["breast-cancer", "prostate"],
    technologies: ["liquid-biopsy"],
    people: ["viktor-adalsteinsson"],
    paperType: "methods",
    studyRole: "primary-report",
    participants: 520,
    studyDesign: {
      allocation: { method: "non-randomized", designType: "cohort", assignmentNote: "Uncontrolled study of prospectively collected samples. The researchers selected patients with enough tumour DNA in blood for comparison with a metastatic biopsy." },
    },
    registrations: [
      "NCT01738438", "NCT02207504", "NCT01792687", "NCT01393730", "NCT01942837", "NCT02025010",
    ].map(id => ({
      registry: "ClinicalTrials.gov", id, url: `https://clinicaltrials.gov/study/${id}`,
      statedIn: "methods" as const, relation: "parent-trial" as const,
      note: "One of the enrolment protocols listed in the methods. The paper reports the sequencing analysis across cohorts.",
    })),
    cohorts: [
      { name: "Blood sample screening", role: "study-cohort", n: 520, unit: "patients", description: "The researchers screened 1,439 blood samples for tumour DNA.", subgroups: [{ label: "Metastatic breast cancer", n: 391 }, { label: "Metastatic prostate cancer", n: 129 }] },
      { name: "Paired blood and metastatic biopsy exomes", role: "comparison", n: 41, unit: "patients", description: "Selected patients with at least 10% tumour DNA in plasma.", subgroups: [{ label: "Metastatic breast cancer", n: 27 }, { label: "Metastatic prostate cancer", n: 14 }] },
      { name: "Second blood draw for exome sequencing", role: "comparison", n: 18, unit: "patients", description: "A subset of the paired cohort provided a second sample 2 to 6 weeks later." },
    ],
    tldr: "Blood samples revealed many of the same genetic changes as tumour biopsies when enough tumour DNA was present. About a third of patients had enough in the first sample for this test.",
    summary: "Researchers used a method called ichorCNA to estimate how much of the DNA circulating in blood came from a tumour. In selected people with metastatic breast or prostate cancer, they then compared the protein-coding regions of DNA from blood and a tumour biopsy. This is called whole-exome sequencing.",
    findings: [
      "In the first sample from each of 520 patients, 34% had enough tumour DNA for standard whole-exome sequencing. The study used a threshold of 10%.",
      "Among 41 selected patients, blood testing confirmed an average of 88% of single-letter changes found in nearly all cancer cells in the biopsy and 47% of those found in a smaller fraction of cells.",
      "For changes in the number of copies of DNA segments, the corresponding averages were 80% and 77%.",
    ],
    whatItMeans: "A blood sample can reveal genetic changes from more than one tumour site. A change that appears in a biopsy can still be missed in blood.",
    caveats: [
      "The agreement figures describe changes in DNA across selected pairs of samples. They do not tell us how often a blood test detects cancer in people undergoing screening.",
      "The timing and site of a biopsy and the amount of DNA released by each tumour can affect agreement. The study did not establish how well this approach works in earlier disease.",
    ],
    dataAccess: { accessions: ["phs001417.v1.p1"] },
    links: [{ label: "Full paper and methods", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5673918/" }],
  },
];
