import type { PaperInput } from "@/lib/schema";

export const papersPool659: PaperInput[] = [
  {
    id: "paper-columba-asian-subgroup",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Subcutaneous daratumumab in Asian patients with heavily pretreated multiple myeloma: subgroup analyses of the noninferiority, phase 3 COLUMBA study",
    journal: "Annals of Hematology",
    authors: "Iida S, Ishikawa T, Min CK, et al.",
    year: 2021,
    pmid: "33599794",
    doi: "10.1007/s00277-021-04405-2",
    paperType: "rct",
    studyRole: "secondary-analysis",
    participants: 67,
    cancers: ["multiple-myeloma"],
    drugs: ["daratumumab"],
    trials: [],
    registrations: [
      {
        id: "NCT03277105",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT03277105",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7960612/",
      },
    ],
    tldr: "In a post hoc analysis of 67 Asian participants in COLUMBA, response rates were 66.7% with subcutaneous daratumumab and 43.2% with intravenous daratumumab. The confidence interval for the relative risk included no difference.",
    summary:
      "This post hoc subgroup report examined Asian participants and the nested Japanese cohort from the phase 3 COLUMBA trial of subcutaneous versus intravenous daratumumab in heavily pretreated relapsed or refractory multiple myeloma. Response rates and drug exposure were broadly consistent with the global trial, while infusion-related reactions were numerically lower and grade 3 or 4 neutropenia was numerically higher with subcutaneous dosing.",
    whatItMeans:
      "Subcutaneous daratumumab appeared consistent with the global COLUMBA findings in Asian patients with lower body weight, though subgroup sample sizes were small and confidence intervals were wide.",
    caveats: [
      "The authors analysed this small subgroup after the fact without formal control for multiple testing. Confidence intervals for progression-free survival and infusion-related reactions cross no effect.",
      "This extraction covers the main article. Supplementary tables and figures are outside its scope.",
    ],
    analysisTiming: {
      medianFollowUpMonths: 13.7,
    },
    findings: [
      "In the Asian subgroup, overall response rate was 66.7% with subcutaneous daratumumab and 43.2% with intravenous daratumumab.",
      "Median progression-free survival in the Asian subgroup was 11.1 months with subcutaneous daratumumab versus 6.6 months with intravenous daratumumab (hazard ratio 0.62, 95% CI 0.32 to 1.22).",
    ],
  },
  {
    id: "paper-rocs-oesophageal-stent-rt",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Palliative radiotherapy after oesophageal cancer stenting (ROCS): a multicentre, open-label, phase 3 randomised controlled trial",
    journal: "The Lancet Gastroenterology & Hepatology",
    authors: "Adamson D, Byrne A, Porter C, et al.",
    year: 2021,
    pmid: "33610215",
    doi: "10.1016/S2468-1253(21)00004-2",
    paperType: "rct",
    studyRole: "primary-report",
    participants: 220,
    cancers: ["esophageal"],
    drugs: [],
    trials: [],
    registrations: [
      {
        id: "NCT01915693",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT01915693",
      },
      {
        id: "ISRCTN12376468",
        registry: "ISRCTN",
        url: "https://www.isrctn.com/ISRCTN12376468",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7955283/",
      },
      {
        label: "Published correction notice (Lancet Gastroenterol Hepatol 2021)",
        url: "https://doi.org/10.1016/S2468-1253(21)00069-8",
      },
    ],
    tldr: "Adding palliative external beam radiotherapy after oesophageal stent insertion did not reduce dysphagia deterioration or prolong overall survival in advanced oesophageal cancer.",
    summary:
      "ROCS was a UK multicentre open-label phase 3 randomised trial comparing palliative external beam radiotherapy plus usual care against usual care alone after self-expanding metal stent insertion for incurable oesophageal cancer. Adding radiotherapy did not reduce dysphagia deterioration or death by 12 weeks and did not improve overall survival, though time to first upper gastrointestinal bleeding event was longer in a secondary analysis.",
    whatItMeans:
      "Routine palliative radiotherapy after oesophageal stenting did not improve swallowing outcomes or survival and increased early fatigue and vomiting; any potential bleeding reduction came from a secondary analysis after a negative primary endpoint.",
    caveats: [
      "The trial missed its primary endpoint of dysphagia deterioration or death by 12 weeks, and complete-case primary data were available for only a subset of the modified intention-to-treat population.",
      "A published erratum exists for this article in The Lancet Gastroenterology & Hepatology (PubMed record 33714372); its full text was not available via PubMed XML.",
      "This extraction covers the main article. Supplementary appendix tables and figures are outside its scope.",
    ],
    findings: [
      "Dysphagia deterioration or death by 12 weeks occurred in 45% with radiotherapy versus 49% with usual care alone (adjusted odds ratio 0.82, 95% CI 0.40 to 1.68).",
      "Median overall survival was 18.9 weeks with radiotherapy versus 19.7 weeks with usual care alone (adjusted hazard ratio 1.06, 95% CI 0.78 to 1.45).",
    ],
  },
  {
    id: "paper-robust-abc-dlbcl",
    kind: "paper",
    asOf: "2026-12-20",
    name: "ROBUST: A Phase III Study of Lenalidomide Plus R-CHOP Versus Placebo Plus R-CHOP in Previously Untreated Patients With ABC-Type Diffuse Large B-Cell Lymphoma",
    journal: "Journal of Clinical Oncology",
    authors: "Nowakowski GS, Chiappella A, Gascoyne RD, et al.",
    year: 2021,
    pmid: "33621109",
    doi: "10.1200/JCO.20.01366",
    paperType: "rct",
    studyRole: "primary-report",
    participants: 570,
    cancers: ["dlbcl"],
    drugs: ["lenalidomide", "rituximab", "cyclophosphamide", "doxorubicin", "vincristine", "prednisone"],
    trials: [],
    registrations: [
      {
        id: "NCT02285062",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT02285062",
      },
      {
        id: "2013-004054-21",
        registry: "EudraCT",
        url: "https://www.clinicaltrialsregister.eu/ctr-search/search?query=2013-004054-21",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8078325/",
      },
    ],
    tldr: "Adding lenalidomide to R-CHOP did not improve progression-free survival over placebo plus R-CHOP in previously untreated activated B-cell-like diffuse large B-cell lymphoma.",
    summary:
      "ROBUST was a global phase 3 randomised, double-blind trial comparing lenalidomide plus R-CHOP against placebo plus R-CHOP in patients with previously untreated, centrally confirmed activated B-cell-like diffuse large B-cell lymphoma. The trial did not meet its primary endpoint of progression-free survival or its key secondary endpoint of event-free survival, while haematologic grade 3 or 4 toxicities and adverse-event discontinuations were higher with lenalidomide.",
    whatItMeans:
      "Adding lenalidomide to standard R-CHOP did not improve disease control in untreated activated B-cell-like diffuse large B-cell lymphoma and increased neutropenia and treatment discontinuations.",
    caveats: [
      "The trial missed its primary endpoint of progression-free survival, and overall survival data were immature at the time of analysis.",
      "The PubMed Central XML for this article omits structured table cells; extracted results are verified directly against the main article prose.",
    ],
    analysisTiming: {
      medianFollowUpMonths: 27.1,
    },
    findings: [
      "Progression-free survival hazard ratio for lenalidomide plus R-CHOP versus placebo plus R-CHOP was 0.85 (95% CI 0.63 to 1.14; P = 0.29).",
      "Grade 3 or higher treatment-emergent adverse events occurred in 78% with lenalidomide plus R-CHOP versus 71% with placebo plus R-CHOP.",
    ],
  },
  {
    id: "paper-moxetumomab-hcl-long-term",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Moxetumomab pasudotox in heavily pre-treated patients with relapsed/refractory hairy cell leukemia (HCL): long-term follow-up from the pivotal trial",
    journal: "Journal of Hematology & Oncology",
    authors: "Kreitman RJ, Dearden C, Zinzani PL, et al.",
    year: 2021,
    pmid: "33627164",
    doi: "10.1186/s13045-020-01004-y",
    paperType: "nonrandomized-trial",
    studyRole: "updated-analysis",
    participants: 80,
    cancers: ["hairy-cell-leukemia"],
    drugs: ["moxetumomab-pasudotox"],
    trials: ["nct01829711"],
    registrations: [
      {
        id: "NCT01829711",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT01829711",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7905554/",
      },
    ],
    tldr: "In long-term follow-up of the single-arm pivotal trial, moxetumomab pasudotox achieved a 36% durable complete response rate and high minimal residual disease negativity in heavily pretreated hairy cell leukaemia.",
    summary:
      "This long-term follow-up of the single-arm, multicentre pivotal trial evaluated moxetumomab pasudotox in heavily pretreated adults with relapsed or refractory hairy cell leukaemia. At a median follow-up of 24.6 months, blinded independent central review confirmed durable complete responses and prolonged remission durability, with generally reversible haemolytic uraemic syndrome and capillary leak syndrome.",
    whatItMeans:
      "Moxetumomab pasudotox produced durable complete responses without a randomised comparator, though haemolytic uraemic syndrome and capillary leak syndrome required monitoring and caused treatment discontinuations.",
    caveats: [
      "Single-arm trial with no concurrent control arm; efficacy was evaluated against a historical control threshold.",
      "Median duration of response and complete response estimates were reached at the last event with very few patients remaining at risk.",
      "This extraction covers the main article. Supplementary files are outside its scope.",
    ],
    analysisTiming: {
      medianFollowUpMonths: 24.6,
    },
    findings: [
      "Durable complete response lasting more than 180 days by blinded independent central review was 36% (29 of 80 patients; 95% CI 26% to 48%).",
      "Treatment-related adverse events led to study drug discontinuation in 10% (8 of 80 patients), including haemolytic uraemic syndrome and capillary leak syndrome.",
    ],
  },
];
