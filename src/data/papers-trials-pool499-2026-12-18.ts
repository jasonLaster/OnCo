import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const octansDrugs = ["daratumumab", "bortezomib", "melphalan", "prednisone"];
const octansDesign = {
  allocation: { method: "randomized", ratio: "2:1", masking: "open-label", stratifiedBy: ["Age", "International Staging System stage"] },
  arms: [
    { name: "D-VMP", role: "experimental", n: 146, description: "Daratumumab with bortezomib, melphalan and prednisone, then daratumumab alone" },
    { name: "VMP", role: "active-comparator", n: 74, description: "Bortezomib, melphalan and prednisone" },
  ],
} satisfies NonNullable<PaperInput["studyDesign"]>;

function sources(pmid: string, pmcid: string, doi: string, id: string, extraLinks: { label: string; url: string }[] = []) {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  const registry = `https://clinicaltrials.gov/study/${id}`;
  return {
    asOf, pmid, doi, year: 2025,
    registrations: [{ registry: "ClinicalTrials.gov", id, url: registry }],
    reading: { version: "published", source: "PubMed Central", pmcid, url, accessed: asOf },
    links: [
      { label: "Full text", url },
      { label: "Journal article", url: `https://doi.org/${doi}` },
      { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` },
      { label: id, url: registry },
      ...extraLinks,
    ],
  } satisfies Partial<PaperInput>;
}

export const trials499: TrialInput[] = [{
  id: "octans", kind: "trial", name: "OCTANS", asOf, nct: "NCT03217812", phase: "3",
  sponsor: "Janssen Research & Development, LLC", enrolled: 220, status: "positive",
  setting: "First treatment for Asian adults with multiple myeloma who could not have a stem cell transplant",
  tldr: "More people had a deep response when doctors added daratumumab to three other medicines for myeloma.",
  summary: "OCTANS compared bortezomib, melphalan and prednisone with or without daratumumab. The main question was how often the myeloma responded at least as well as a very good partial response. Patients in the daratumumab group could continue it after the other medicines ended.",
  result: "At the final analysis, 80.1% had a very good partial response or better with daratumumab and 47.3% without it. The difference in overall survival remained uncertain.",
  ...octansDesign, cancers: ["multiple-myeloma"], drugs: octansDrugs, keyPapers: ["paper-octans-final", "paper-octans-quality-of-life"],
  links: [{ label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT03217812" }, { label: "Final analysis", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11868237/" }],
}];

export const papers499: PaperInput[] = [
  {
    ...sources("38875119", "PMC11825481", "10.1097/HEP.0000000000000965", "NCT04066491"),
    id: "paper-bintrafusp-gemcis", kind: "paper", name: "Bintrafusp alfa with chemotherapy for advanced biliary tract cancer",
    journal: "Hepatology", authors: "Oh DY, Ikeda M, et al.", paperType: "rct", studyRole: "primary-report",
    participants: 309, cancers: ["biliary-tract-cancer"], drugs: ["gemcitabine", "cisplatin"],
    analysisTiming: { dataCutoff: "2021-05-20", population: "Overall survival in the interim efficacy group", arms: [
      { name: "Bintrafusp alfa plus GemCis", medianFollowUpMonths: 8.4 }, { name: "Placebo plus GemCis", medianFollowUpMonths: 7.6 },
    ] },
    studyDesign: {
      allocation: { method: "randomized", ratio: "1:1", masking: "double-blind" },
      arms: [
        { name: "Bintrafusp alfa plus GemCis", role: "experimental", n: 148 },
        { name: "Placebo plus GemCis", role: "placebo-comparator", n: 149 },
      ],
    },
    sampleFlow: [{ stage: "Open safety run-in", n: 12 }, { stage: "Randomised", n: 297 }, { stage: "Treated in the randomised phase", n: 295 }, { stage: "Interim efficacy analysis", n: 150 }],
    tldr: "Adding bintrafusp alfa to chemotherapy did not clearly help people live longer. Bleeding was more common with the added drug.",
    summary: "After a safety study, researchers gave gemcitabine and cisplatin with bintrafusp alfa or a placebo as first treatment for locally advanced or metastatic biliary tract cancer. They assessed benefit in the first 150 people who had not taken antibiotics during screening. The trial stopped before expanding to phase 3.",
    findings: ["Median survival was 11.5 months in both groups. The hazard ratio for death was 1.23 (95% confidence interval 0.66 to 2.28).", "Among treated patients, 28.8% had bleeding with bintrafusp alfa and 7.4% with placebo."],
    whatItMeans: "More tumours shrank with bintrafusp alfa, but this did not translate into a clear delay in cancer growth.",
    caveats: ["The survival data were early. The authors report 41 deaths among 151 people when describing maturity, although the two efficacy groups total 150. The safety table covers 295 treated people, while the discussion refers to all 297 randomised patients.", "The report and supplementary text do not specify when the survival analyses started."],
  },
  {
    ...sources("39227450", "PMC11868237", "10.1007/s00277-024-05958-8", "NCT03217812"),
    id: "paper-octans-final", kind: "paper", name: "Daratumumab for newly diagnosed myeloma in Asia (OCTANS final analysis)",
    journal: "Annals of Hematology", authors: "Fu W, Bang SM, et al.", paperType: "rct", studyRole: "updated-analysis",
    participants: 220, trials: ["octans"], cancers: ["multiple-myeloma"], drugs: octansDrugs, studyDesign: octansDesign,
    analysisTiming: { dataCutoff: "2022-12-23", medianFollowUpMonths: 41.2 },
    sampleFlow: [{ stage: "Randomised and included in the efficacy analysis", n: 220 }, { stage: "Received treatment", n: 215 }],
    tldr: "Adding daratumumab kept myeloma under control for longer. Serious side effects and infections were more common in that group.",
    summary: "OCTANS studied Asian adults with newly diagnosed myeloma who could not have a transplant. Both groups received bortezomib, melphalan and prednisone. One group also received daratumumab and could continue it alone. Median follow-up was 41.2 months.",
    findings: ["A very good partial response or better occurred in 80.1% with daratumumab and 47.3% without it.", "Median time without progression was 38.7 versus 19.2 months. Neither group reached median overall survival.", "Severe or life-threatening infections affected 46.5% versus 31.0%."],
    whatItMeans: "The deeper responses came with longer control of myeloma. Whether people lived longer remains uncertain.",
    caveats: ["The final analysis included 146 and 74 people for efficacy. The counts of 144 and 71 in the abstract match those who received treatment. Patients knew which treatment they received and exposure lasted longer with daratumumab.", "Some subgroup estimates appear only in plots. The text gives two percentages for severe pneumonia in the control group. Table 2 reports 13 of 71 (18.3%)."],
  },
  {
    ...sources("39250535", "PMC11771353", "10.1200/JCO-24-01544", "NCT04656652", [
      { label: "TROPION-Lung01 protocol, version 5, sections 9.5.1.1 and 9.5.1.2", url: "https://cdn.clinicaltrials.gov/large-docs/52/NCT04656652/Prot_SAP_000.pdf#page=128" },
    ]),
    id: "paper-tropion-lung01", kind: "paper", name: "Datopotamab deruxtecan versus docetaxel after prior lung cancer treatment (TROPION-Lung01)",
    journal: "Journal of Clinical Oncology", authors: "Ahn MJ, Tanaka K, et al.", paperType: "rct", studyRole: "primary-report",
    trials: ["tropion-lung01"], cancers: ["nsclc"], drugs: ["datopotamab-deruxtecan", "docetaxel"],
    analysisTiming: { dataCutoff: "2024-03-01", medianFollowUpMonths: 23.1, population: "Overall survival in both groups" },
    studyDesign: { allocation: { method: "randomized", ratio: "1:1", masking: "open-label" }, arms: [
      { name: "Dato-DXd", role: "experimental", n: 299, description: "Datopotamab deruxtecan" }, { name: "Docetaxel", role: "active-comparator", n: 305 },
    ] },
    tldr: "Datopotamab deruxtecan delayed lung cancer growth slightly compared with docetaxel. The trial did not show a clear improvement in overall survival.",
    summary: "TROPION-Lung01 compared the drugs after earlier treatment for advanced non-small-cell lung cancer. Independent reviewers assessed progression without knowing which drug people received. The delay in progression was concentrated in people with non-squamous tumours.",
    findings: ["Median time without progression was 4.4 months with datopotamab deruxtecan and 3.7 months with docetaxel. Median overall survival was 12.9 and 11.8 months respectively.", "Severe treatment-related side effects were less frequent with datopotamab deruxtecan, but drug-related lung inflammation was more frequent."],
    whatItMeans: "The results differed by tumour type. In people with squamous tumours, the trial found no clear delay in progression.",
    caveats: ["This open trial lacked power to settle survival differences within tumour types. The authors describe planned subgroups and also report a later analysis using histology from case report forms.", "The researchers analysed progression earlier than survival. The public protocol counts both from randomisation and response duration from the first documented response. We could not compare this copy with the journal’s protocol attachment."],
  },
  {
    ...sources("39315857", "PMC11934017", "10.1111/jdv.20357", "NCT01728805"),
    id: "paper-mavoric-baseline", kind: "paper", name: "Quality of life before treatment for cutaneous T-cell lymphoma in MAVORIC",
    journal: "Journal of the European Academy of Dermatology and Venereology", authors: "Ortiz Romero PL, Kim YH, et al.",
    paperType: "observational", studyRole: "secondary-analysis", trials: ["mavoric"], participants: 372, cancers: ["cutaneous-t-cell-lymphoma"],
    tldr: "People with mycosis fungoides or Sézary syndrome often described itching, poor sleep and worries about their skin before starting trial treatment.",
    summary: "This post hoc study examined three questionnaires from adults whose lymphoma had returned or persisted after treatment. It looked at symptoms and daily life before participants received either trial drug.",
    findings: ["On the skin questionnaire, 78% reported frequent or constant itching. On the itch questionnaire, 51% reported frequent or constant effects on sleep.", "No single factor consistently tracked with worse scores across every domain and the total score on the general cancer questionnaire."],
    whatItMeans: "Asking about itch, sleep and worry can reveal different ways the disease affects daily life.",
    caveats: ["These baseline associations cannot show what caused symptoms or how either drug worked. The questionnaires had not been validated specifically for cutaneous T-cell lymphoma.", "The questionnaire samples numbered 352, 369 and 366. The regression tables give smaller samples of 343, 357 and 357 respectively."],
  },
];
