import type { PaperInput } from "@/lib/schema";

function source(pmid: string, pmcid: string, doi: string, manuscript = false) {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  return {
    kind: "paper", paperType: "observational", studyRole: "primary-report", pmid, doi, asOf: "2026-12-19",
    reading: { version: manuscript ? "accepted-manuscript" : "published", source: "PubMed Central", pmcid, url, accessed: "2026-12-19" },
    links: [{ label: "Full text at PubMed Central", url }, { label: "Journal article", url: `https://doi.org/${doi}` }],
  } satisfies Partial<PaperInput>;
}

const vaccine = source("41125896", "PMC12611756", "10.1038/s41586-025-09655-y");
export const papersPool595: PaperInput[] = [
  {
    ...vaccine, id: "grippin-vaccination-checkpoint-survival", cancers: ["nsclc", "melanoma"],
    name: "SARS-CoV-2 mRNA vaccines sensitize tumours to immune checkpoint blockade",
    authors: "Grippin AJ, et al.", journal: "Nature", year: 2025,
    links: [...vaccine.links, { label: "Author correction", url: "https://doi.org/10.1038/s41586-026-10974-x" }],
    tldr: "People vaccinated against COVID-19 near the start of immunotherapy lived longer in two hospital cohorts. The study cannot tell whether vaccination caused the difference.",
    summary: "Researchers reviewed records of people with lung cancer or metastatic melanoma who received immune checkpoint inhibitors. They compared people who received an mRNA vaccine within 100 days of starting treatment with people who had no COVID-19 vaccine.",
    findings: ["Survival was longer in the vaccinated groups after adjustment for differences in patient characteristics."],
    whatItMeans: "These records cannot establish the best time to vaccinate someone receiving immunotherapy.",
    caveats: ["Survival started at the treatment start closest to vaccination for vaccinated patients and at the first treatment start for others. The authors corrected figure keys, exposure wording and data cutoffs. Only human clinical outcomes are included here."],
  },
  {
    ...source("43085830", "PMC13810002", "10.1136/jitc-2026-015526"), id: "saad-il7-checkpoint-toxicity",
    name: "Association of IL7 germline variants with immune-related adverse events in patients with cancer treated with immune checkpoint inhibitors",
    authors: "Saad E, et al.", journal: "Journal for ImmunoTherapy of Cancer", year: 2026,
    cancers: ["rcc", "nsclc"], trials: ["checkmate-025"], studyRole: "biomarker-substudy",
    registrations: ["NCT01668784", "NCT03631706"].map(id => ({ registry: "ClinicalTrials.gov", id, relation: "parent-trial" as const, statedIn: "methods" as const, url: `https://clinicaltrials.gov/study/${id}` })),
    tldr: "People with certain inherited variants near IL7 were more likely to have immune side effects during some forms of immunotherapy.",
    summary: "Researchers compared carriers and non-carriers within treatment groups in kidney and lung cancer trials. They also studied people with several cancers treated in South Korea.",
    findings: ["The association appeared with nivolumab and pembrolizumab. The researchers found no clear link to survival or treatment response."],
    whatItMeans: "More research is needed before a genetic test could guide monitoring for side effects.",
    caveats: ["The trials assigned treatment by chance. They could not assign genetic variants. The lung cancer analysis used a related variant as a proxy."],
  },
  {
    ...source("39038258", "PMC11600405", "10.1200/JCO.23.01488", true), id: "elkrief-escherichia-lung-immunotherapy", cancers: ["nsclc"],
    name: "Intratumoral Escherichia Is Associated With Improved Survival to Single-Agent Immune Checkpoint Inhibition in Patients With Advanced Non-Small-Cell Lung Cancer",
    authors: "Elkrief A, et al.", journal: "Journal of Clinical Oncology", year: 2024,
    tldr: "In advanced lung cancer, people whose tumours had traces of Escherichia DNA lived longer on immunotherapy alone.",
    summary: "Researchers looked for bacterial DNA in tumour sequencing data from two groups of people with advanced non-small-cell lung cancer. They examined immunotherapy alone and immunotherapy with chemotherapy separately.",
    findings: ["Both groups showed the survival association with immunotherapy alone. There was no clear association with combined treatment."],
    whatItMeans: "This study cannot show whether bacteria changed how well treatment worked.",
    caveats: ["The two groups used different thresholds to detect bacterial DNA. The abstract and manuscript give different P values for adjusted survival in the discovery group. The manuscript also gives inconsistent validation totals and an invalid confidence interval for progression-free survival."],
  },
  {
    ...source("38190580", "PMC11795512", "10.1200/JCO.23.01071", true), id: "morganti-chip-breast-cancer", cancers: ["tnbc", "breast-cancer"], participants: 380,
    name: "Prevalence, Dynamics, and Prognostic Role of Clonal Hematopoiesis of Indeterminate Potential in Patients With Breast Cancer",
    authors: "Morganti S, et al.", journal: "Journal of Clinical Oncology", year: 2024,
    tldr: "In early breast cancer, researchers found no clear difference in new blood cell clones meeting the usual CHIP threshold after chemotherapy or hormone therapy alone.",
    summary: "Clonal haematopoiesis of indeterminate potential (CHIP) means that a group of blood cells shares an acquired genetic change. Researchers tested blood before and after treatment for early breast cancer and examined survival separately in metastatic triple-negative breast cancer.",
    findings: ["At a lower threshold, new clones were more common after chemotherapy. There was no clear association between CHIP and survival in the metastatic group."],
    whatItMeans: "The future health consequences of the smaller clones remain uncertain.",
    caveats: ["Treatment groups differed in age and disease characteristics. The analysis of smaller clones was exploratory. The survival time origin remains unverified."],
  },
];

export const linksPool595: Record<string, string[]> = {
  melanoma: ["grippin-vaccination-checkpoint-survival"],
  "checkmate-025": ["saad-il7-checkpoint-toxicity"],
  nsclc: ["elkrief-escherichia-lung-immunotherapy"],
  tnbc: ["morganti-chip-breast-cancer"],
};
