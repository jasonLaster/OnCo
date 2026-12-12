import type { PaperInput } from "@/lib/schema";

export const sclcPapers: PaperInput[] = [
  {
    kind: "paper", id: "paper-impower133-jco-2021-update", asOf: "2026-12-11",
    name: "Updated Overall Survival and PD-L1 Subgroup Analysis of Patients With Extensive-Stage Small-Cell Lung Cancer Treated With Atezolizumab, Carboplatin, and Etoposide (IMpower133)",
    tldr: "With longer follow-up in IMpower133, the survival estimate continued to favour adding atezolizumab to carboplatin and etoposide.",
    summary: "The update follows the same extensive-stage population randomised at the start of first-line treatment. It reports updated overall survival and exploratory biomarker analyses.",
    pmid: "33439693", doi: "10.1200/jco.20.01055", journal: "Journal of Clinical Oncology", year: 2021, authors: "Liu SV, Reck M, Mansfield AS, et al.",
    paperType: "rct", studyRole: "updated-analysis", trials: ["impower133"], journals: ["jco"], cancers: ["sclc"],
    findings: [], whatItMeans: "With longer follow-up in IMpower133, the survival estimate continued to favour adding atezolizumab to carboplatin and etoposide.", caveats: ["The updated survival test is descriptive. The biomarker analyses were exploratory and tissue was unavailable for some participants."],
    links: [
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/33439693/" },
      { label: "Publication", url: "https://doi.org/10.1200/jco.20.01055" },
      { label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT02763579" },
    ],
  },
  {
    kind: "paper", id: "paper-caspian-esmo-open-2022-update", asOf: "2026-12-11",
    name: "Durvalumab, with or without tremelimumab, plus platinum-etoposide in first-line treatment of extensive-stage small-cell lung cancer: 3-year overall survival update from CASPIAN",
    tldr: "More patients were estimated to be alive at three years after durvalumab plus platinum and etoposide than after chemotherapy alone.",
    summary: "The follow-up re-estimated survival in the original extensive-stage CASPIAN arms.",
    pmid: "35279527", doi: "10.1016/j.esmoop.2022.100408", journal: "ESMO Open", year: 2022, authors: "Paz-Ares L, Chen Y, Reinmuth N, et al.",
    paperType: "rct", studyRole: "updated-analysis", trials: ["caspian"], journals: ["esmo-open"], cancers: ["sclc"],
    findings: [], whatItMeans: "More patients were estimated to be alive at three years after durvalumab plus platinum and etoposide than after chemotherapy alone.", caveats: ["The extended follow-up tests were nominal. They do not change the prespecified negative result for the tremelimumab combination."],
    links: [
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/35279527/" },
      { label: "Publication", url: "https://doi.org/10.1016/j.esmoop.2022.100408" },
      { label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT03043872" },
    ],
  },
  {
    kind: "paper", id: "paper-trigo-lurbinectedin-lancet-oncol-2020", asOf: "2026-12-11",
    name: "Lurbinectedin as second-line treatment for patients with small-cell lung cancer: a single-arm, open-label, phase 2 basket trial",
    tldr: "Lurbinectedin produced objective responses in a single treatment cohort after platinum chemotherapy.",
    summary: "The small-cell lung cancer cohort of this basket trial measured investigator-assessed response after one previous chemotherapy-containing line.",
    pmid: "32224306", doi: "10.1016/s1470-2045(20)30068-1", journal: "The Lancet Oncology", year: 2020, authors: "Trigo J, Subbiah V, Besse B, et al.",
    paperType: "nonrandomized-trial", studyRole: "primary-report", trials: ["lurbinectedin-basket-sclc"], journals: ["lancet-oncology"], cancers: ["sclc"],
    findings: [], whatItMeans: "Lurbinectedin produced objective responses in a single treatment cohort after platinum chemotherapy.", caveats: ["There was no comparator, and patients with brain metastases were excluded. The result does not establish a survival benefit."],
    links: [
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/32224306/" },
      { label: "Publication", url: "https://doi.org/10.1016/s1470-2045(20)30068-1" },
      { label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT02454972" },
    ],
  },
  {
    kind: "paper", id: "paper-dellphi-301-cancer-2025-safety", asOf: "2026-12-11",
    name: "Practical management of adverse events in patients receiving tarlatamab, a delta-like ligand 3-targeted bispecific T-cell engager immunotherapy, for previously treated small cell lung cancer",
    tldr: "An expanded safety analysis describes cytokine release syndrome and immune effector cell-associated neurotoxicity with tarlatamab.",
    summary: "This report describes adverse events in the lower-dose DeLLphi-301 safety cohort including participants in a substudy of monitoring.",
    pmid: "39876075", doi: "10.1002/cncr.35738", journal: "Cancer", year: 2025, authors: "Sands JM, Champiat S, Hummel HD, et al.",
    paperType: "nonrandomized-trial", studyRole: "updated-analysis", trials: ["nct05060016"], journals: ["cancer-wiley"], cancers: ["sclc"],
    findings: [], whatItMeans: "An expanded safety analysis describes cytokine release syndrome and immune effector cell-associated neurotoxicity with tarlatamab.", caveats: ["The neurotoxicity composite also includes associated neurological events. It is not the frequency of the syndrome alone."],
    links: [
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/39876075/" },
      { label: "Publication", url: "https://doi.org/10.1002/cncr.35738" },
      { label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT05060016" },
    ],
  },
  {
    kind: "paper", id: "paper-dellphi-304-ann-oncol-2026-update", asOf: "2026-12-11",
    name: "Extended follow-up of tarlatamab in patients with small-cell lung cancer after platinum-based chemotherapy in the randomized phase III DeLLphi-304 study",
    tldr: "Longer follow-up continued to favour tarlatamab over investigator-choice chemotherapy after first-line platinum.",
    summary: "The updated analysis followed the original randomised population and reports additional survival, response and safety follow-up.",
    pmid: "42933636", doi: "10.1016/j.annonc.2026.10.095", journal: "Annals of Oncology", year: 2026, authors: "Rudin CM, Ahn MJ, Schuler M, et al.",
    paperType: "rct", studyRole: "updated-analysis", trials: ["dellphi-304"], journals: ["annals-of-oncology"], cancers: ["sclc"],
    findings: [], whatItMeans: "Longer follow-up continued to favour tarlatamab over investigator-choice chemotherapy after first-line platinum.", caveats: ["The extended follow-up describes the same participants as the interim publication. Comparisons are against the pooled chemotherapy arm."],
    links: [
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/42933636/" },
      { label: "Publication", url: "https://doi.org/10.1016/j.annonc.2026.10.095" },
      { label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT05740566" },
    ],
  },
];
