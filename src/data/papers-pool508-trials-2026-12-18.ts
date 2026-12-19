import type { PaperInput } from "@/lib/schema";

// Publication types and trial accessions checked against PubMed XML.
function report({ pmid, doi, pmcid, registrations, publicationTypes, ...paper }: Omit<PaperInput, "kind" | "asOf" | "year" | "paperType" | "links" | "registrations"> & {
  pmid: string; doi: string; pmcid: string; registrations: string[]; publicationTypes: string[];
}): PaperInput {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  return {
    ...paper, kind: "paper", paperType: "rct", year: 2025, asOf: "2026-12-18", pmid, doi,
    registrations: registrations.map(id => ({
      id, registry: "ClinicalTrials.gov", url: `https://clinicaltrials.gov/study/${id}`,
      relation: paper.studyRole === "primary-report" ? "primary-study" as const : "parent-trial" as const,
      statedIn: "abstract" as const,
    })),
    pubmedIndex: { pmid, doi, pmcid, registrations, publicationTypes },
    reading: { source: "PubMed Central", version: "published", pmcid, url, accessed: "2026-12-18" },
    links: [
      { label: paper.journal, url: `https://doi.org/${doi}` },
      { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` },
      { label: "Full text", url },
      ...registrations.map(id => ({ label: `ClinicalTrials.gov ${id}`, url: `https://clinicaltrials.gov/study/${id}` })),
    ],
  };
}

export const papersPool508 = [
  report({
    id: "paper-romana-mgps-laird-2025",
    name: "Anamorelin Efficacy in Non-Small-Cell Lung Cancer Patients With Cachexia: Insights From ROMANA 1 and ROMANA 2",
    authors: "Laird BJA, Skipworth R, Bonomi PD, et al.", journal: "Journal of Cachexia, Sarcopenia and Muscle",
    pmid: "39992021", doi: "10.1002/jcsm.13732", pmcid: "PMC11848863",
    publicationTypes: ["Clinical Trial, Phase III", "Journal Article", "Multicenter Study", "Randomized Controlled Trial", "Research Support, Non-U.S. Gov't"],
    studyRole: "pooled-analysis", registrations: ["NCT01387269", "NCT01387282"], trials: ["romana-1-2"],
    cancers: ["nsclc"], technologies: ["cachexia-appetite-pharmacotherapy"],
    tldr: "People with lung cancer and muscle wasting gained more weight with anamorelin than with placebo across all three levels of inflammation.",
    summary: "Researchers combined two trials and looked back at changes over 12 weeks. They had inflammation scores for 795 people and information about body mass index and previous weight loss for 829. In the group with the highest inflammation score, the difference in weight change was 5.40 percentage points in favour of anamorelin.",
    whatItMeans: "Grip strength and appetite symptoms also improved relative to placebo in the group with the highest inflammation score. The researchers found no clear difference in these outcomes at the lower scores.",
    caveats: ["The researchers chose the groups after the trials. The results cannot establish whether inflammation changes how much someone benefits.", "The trials did not measure how much people ate. The authors did not analyse side effects by subgroup."],
    cohorts: [
      { name: "Baseline inflammation score available", role: "reanalysis", n: 795, subgroups: [{ label: "Score 0", n: 275 }, { label: "Score 1", n: 396 }, { label: "Score 2", n: 124 }] },
      { name: "Body mass index and weight loss available", role: "reanalysis", n: 829, subgroups: [{ label: "Body mass index below 20", n: 182 }, { label: "Weight loss of at least 10% in six months", n: 343 }] },
    ],
  }),
  report({
    id: "paper-enhance-2-blood-2025",
    name: "Magrolimab plus azacitidine vs physician’s choice for untreated TP53-mutated acute myeloid leukemia: the ENHANCE-2 study",
    authors: "Zeidner JF, Sallman DA, Récher C, et al.", journal: "Blood",
    pmid: "40009500", doi: "10.1182/blood.2024027408", pmcid: "PMC12824667",
    publicationTypes: ["Journal Article", "Randomized Controlled Trial", "Clinical Trial, Phase III", "Multicenter Study", "Comparative Study"],
    studyRole: "primary-report", registrations: ["NCT04778397"], trials: ["nct04778397"],
    cancers: ["aml"], drugs: ["magrolimab", "azacitidine", "venetoclax", "cytarabine", "daunorubicin", "idarubicin"],
    tldr: "For people with acute myeloid leukaemia with a change in the TP53 gene who could not have intensive treatment, magrolimab plus azacitidine did not show a survival advantage over venetoclax plus azacitidine.",
    summary: "ENHANCE-2 stopped early when an interim review showed that a survival benefit was unlikely. Among 205 people in the non-intensive group, final median survival was 4.4 months with magrolimab and 6.6 months with venetoclax. Both groups received azacitidine.",
    whatItMeans: "The trial separately compared magrolimab plus azacitidine with intensive chemotherapy in 52 people. The small group leaves uncertainty about the difference in survival.",
    caveats: ["Doctors decided who could receive intensive therapy before randomisation. The two groups had different comparison treatments.", "The report does not specify the starting point for overall survival. The supplementary plots for event-free survival and survival by TP53 mutation status have no verifiable text for the estimates."],
    sampleFlow: [{ stage: "Randomised", n: 257 }, { stage: "Received at least one dose", n: 244 }],
    analysisTiming: { dataCutoff: "2024-05-14", population: "Non-intensive therapy, overall survival", arms: [
      { name: "Magrolimab plus azacitidine", medianFollowUpMonths: 3.65 },
      { name: "Venetoclax plus azacitidine", medianFollowUpMonths: 4.07 },
    ] },
  }),
  report({
    id: "paper-keynote-859-china-qin-2025",
    name: "First-Line Pembrolizumab Plus Chemotherapy for HER2-Negative Advanced Gastric Cancer: China Subgroup Analysis of the Randomized Phase 3 KEYNOTE-859 Study",
    authors: "Qin S, Bai Y, Li J, et al.", journal: "Advances in Therapy",
    pmid: "40025394", doi: "10.1007/s12325-024-03069-4", pmcid: "PMC11929688",
    publicationTypes: ["Journal Article", "Randomized Controlled Trial", "Clinical Trial, Phase III", "Multicenter Study", "Research Support, Non-U.S. Gov't"],
    studyRole: "secondary-analysis", registrations: ["NCT03675737"], trials: ["keynote-859"],
    cancers: ["gastric"], drugs: ["pembrolizumab", "capox", "cisplatin", "fluorouracil"],
    tldr: "Among people in mainland China with advanced stomach or junction cancer, those who received pembrolizumab with chemotherapy lived longer on average than those who received placebo with chemotherapy.",
    summary: "KEYNOTE-859 enrolled 236 people in mainland China for first treatment of advanced HER2-negative cancer. Median survival was 15.9 months with pembrolizumab and 12.2 months with placebo. Of those who started treatment, 82 of 125 and 54 of 110 respectively had grade 3 to 5 side effects linked to treatment.",
    whatItMeans: "The researchers also looked at people with higher scores on a test for the protein PD-L1. The same people can appear in several groups, so these results cannot show how the benefit changes with each score.",
    caveats: ["The authors described the China subgroup without formal statistical testing.", "The text and supplementary table S3 give different counts for stopping any treatment because of adverse events, both overall and for events linked to treatment. Table S4 also gives an inconsistent count and percentage for severe treatment-related events in women receiving pembrolizumab."],
    sampleFlow: [{ stage: "Randomised worldwide", n: 1579 }, { stage: "Randomised in mainland China", n: 236 }, { stage: "Treated in mainland China", n: 235 }],
    analysisTiming: { dataCutoff: "2022-10-03", population: "Mainland China, randomisation to data cutoff", medianFollowUpMonths: 24.7, spread: { type: "range", lower: 15.3, upper: 38.9 } },
  }),
];
