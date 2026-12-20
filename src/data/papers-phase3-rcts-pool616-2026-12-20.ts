import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-20";
const registry = (id: string) => ({ label: "ClinicalTrials.gov", url: `https://clinicaltrials.gov/study/${id}` });

export const monaleesa3Trial: TrialInput = {
  kind: "trial",
  id: "monaleesa-3",
  name: "MONALEESA-3",
  nct: "NCT02422615",
  asOf,
  phase: "3",
  status: "positive",
  sponsor: "Novartis",
  enrolled: 726,
  enrolledBasis: "randomised",
  cancers: ["breast-cancer"],
  drugs: ["ribociclib", "fulvestrant"],
  keyPapers: ["paper-monaleesa-3-updated-os"],
  setting: "First-line or second-line endocrine therapy for postmenopausal hormone-receptor-positive, HER2-negative advanced breast cancer",
  tldr: "Adding ribociclib to fulvestrant lengthened overall survival in postmenopausal women with hormone-receptor-positive, HER2-negative advanced breast cancer.",
  summary: "MONALEESA-3 randomly assigned 726 postmenopausal women with hormone-receptor-positive, HER2-negative advanced breast cancer 2:1 to ribociclib plus fulvestrant or placebo plus fulvestrant in the first-line or second-line setting. At extended exploratory follow-up (median 70.8 months), overall survival favoured ribociclib in the overall trial population and in the first-line subgroup.",
  result: "At a median follow-up of 70.8 months, median overall survival was 52.2 versus 41.5 months in the overall population (HR 0.75) and 67.6 versus 51.8 months in the first-line subgroup (HR 0.67).",
  outcomes: [
    {
      endpoint: "Overall survival (overall trial population)",
      unit: "months",
      dataCutoff: "2022-01-12",
      arms: [
        { name: "Ribociclib plus fulvestrant", n: 484, value: 52.2 },
        { name: "Placebo plus fulvestrant", n: 242, value: 41.5 },
      ],
      hr: 0.75,
      ci: [0.62, 0.92],
      source: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10469877/",
    },
  ],
  links: [
    registry("NCT02422615"),
    { label: "Extended follow-up in Breast Cancer Research", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10469877/" },
  ],
};

function publication(
  pmid: string,
  pmcid: string,
  doi: string,
  trial: string,
  nct: string,
  year: number,
  studyRole: NonNullable<PaperInput["studyRole"]>,
) {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  return {
    kind: "paper" as const,
    paperType: "rct" as const,
    asOf,
    year,
    pmid,
    doi,
    trials: [trial],
    studyRole,
    registrations: [{ id: nct, registry: "ClinicalTrials.gov", url: registry(nct).url, relation: "parent-trial" as const }],
    reading: { source: "PubMed Central", version: "published" as const, pmcid, url, accessed: asOf },
    links: [
      { label: "Full text", url },
      { label: "Journal article", url: `https://doi.org/${doi}` },
      { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` },
      registry(nct),
    ],
  } satisfies Partial<PaperInput>;
}

export const pool616Papers: PaperInput[] = [
  {
    ...publication("37604981", "PMC10539167", "10.1038/s41375-023-02001-z", "nct03416179", "NCT03416179", 2023, "primary-report"),
    id: "paper-bright-aml-1019",
    name: "Glasdegib with intensive or non-intensive chemotherapy in untreated acute myeloid leukaemia (BRIGHT AML 1019)",
    authors: "Sekeres MA, Montesinos P, Novak J, et al.",
    journal: "Leukemia",
    participants: 729,
    cancers: ["aml"],
    drugs: ["glasdegib", "cytarabine", "daunorubicin", "azacitidine"],
    tldr: "Adding glasdegib to intensive chemotherapy or azacitidine did not improve overall survival in untreated acute myeloid leukaemia.",
    summary: "BRIGHT AML 1019 ran two randomised, double-blind, placebo-controlled phase 3 studies in 729 adults with untreated acute myeloid leukaemia: an intensive study combining glasdegib or placebo with cytarabine and daunorubicin (404 randomised) and a non-intensive study combining glasdegib or placebo with azacitidine (325 randomised). Neither study met its primary endpoint of overall survival.",
    findings: [
      "In the intensive study (404 randomised), overall survival did not differ between glasdegib and placebo (HR 1.05, 95% confidence interval 0.782 to 1.408, two-sided P = 0.749).",
      "In the non-intensive study (325 randomised), overall survival did not differ between glasdegib and placebo (HR 0.99, 95% confidence interval 0.768 to 1.289, two-sided P = 0.969).",
      "Maximum grade 3 or 4 treatment-emergent adverse events occurred in 87.4% versus 84.1% of treated patients in the intensive study and 65.4% versus 62.5% in the non-intensive study.",
    ],
    whatItMeans: "Adding glasdegib to standard intensive induction or azacitidine did not extend survival in newly diagnosed acute myeloid leukaemia.",
    caveats: [
      "Both studies missed the primary overall survival endpoint, and secondary or subgroup P values were not adjusted for multiple comparisons.",
      "Median overall survival estimates were not printed in the main article text; overall survival hazard ratios were reported as unstratified estimates.",
      "Subgroup analyses in the intensive study favoured placebo in intermediate ELN risk and Asian subgroups without multiplicity control.",
    ],
  },
  {
    ...publication("37641544", "PMC10501244", "10.1002/cam4.6348", "tasuki-52", "NCT03117049", 2023, "updated-analysis"),
    id: "paper-tasuki-52-updated-os",
    name: "Updated overall survival with nivolumab, paclitaxel, carboplatin and bevacizumab in TASUKI-52",
    authors: "Kim HR, Sugawara S, Lee JS, et al.",
    journal: "Cancer Medicine",
    participants: 550,
    cancers: ["nsclc"],
    drugs: ["nivolumab", "paclitaxel", "carboplatin", "bevacizumab"],
    analysisTiming: { dataCutoff: "2021-02-10" },
    tldr: "With at least 19.4 months of follow-up in TASUKI-52, adding nivolumab to paclitaxel, carboplatin and bevacizumab lengthened overall survival in advanced non-squamous non-small-cell lung cancer.",
    summary: "This updated survival analysis of the phase 3 TASUKI-52 trial in 550 East Asian patients with treatment-naive advanced or recurrent non-squamous non-small-cell lung cancer lacking EGFR, ALK or ROS1 alterations reports overall survival at the 10 February 2021 data cutoff (minimum follow-up 19.4 months). A later four-year final analysis (PMID 41611341) supersedes the overall survival hazard ratio from this cut.",
    findings: [
      "Median overall survival was 30.8 months with nivolumab versus 24.7 months with placebo (HR 0.74, 95% confidence interval 0.58 to 0.94; 120 of 275 versus 150 of 275 deaths).",
      "Estimated overall survival was 81.3% versus 76.3% at 12 months and 69.0% versus 61.9% at 18 months.",
      "Unstratified overall survival hazard ratios across tumour PD-L1 subgroups were 0.84 (<1% or indeterminate), 0.59 (1% to 49%) and 0.83 (50% or higher).",
    ],
    whatItMeans: "This earlier follow-up cut showed a survival advantage for adding nivolumab to paclitaxel, carboplatin and bevacizumab, which was later confirmed at four years.",
    caveats: [
      "Only overall survival was updated at this cutoff; progression-free survival and safety were not updated.",
      "The trial enrolled patients in Japan, South Korea and Taiwan only, and the overall survival hazard ratio is superseded by the later four-year cut (PMID 41611341).",
      "Subgroup hazard ratios by tumour PD-L1 expression were unstratified and no interaction test was reported.",
    ],
  },
  {
    ...publication("37651676", "PMC10602507", "10.1200/JCO.23.00172", "nct03635983", "NCT03635983", 2023, "primary-report"),
    id: "paper-pivot-io-001",
    name: "Bempegaldesleukin plus nivolumab versus nivolumab in untreated advanced melanoma (PIVOT IO 001)",
    authors: "Diab A, Gogas H, Sandhu S, et al.",
    journal: "Journal of Clinical Oncology",
    participants: 783,
    cancers: ["melanoma", "advanced-melanoma"],
    drugs: ["bempegaldesleukin", "nivolumab"],
    analysisTiming: { dataCutoff: "2022-02-01" },
    tldr: "Adding bempegaldesleukin to nivolumab did not improve response, progression-free survival or overall survival in untreated advanced melanoma, and caused more severe side effects.",
    summary: "PIVOT IO 001 was a randomised, open-label phase 3 trial comparing bempegaldesleukin plus nivolumab (391 patients) with nivolumab monotherapy (392 patients) in previously untreated unresectable or metastatic melanoma. The trial missed all three primary endpoints (objective response rate, progression-free survival and overall survival) and increased grade 3 or 4 treatment-related adverse events and discontinuations.",
    findings: [
      "Objective response rate by blinded independent central review was 27.7% with bempegaldesleukin plus nivolumab versus 36.0% with nivolumab (odds ratio 0.66, 99.9% confidence interval 0.35 to 1.24, two-sided P = 0.0311; missed the one-sided alpha of 0.001).",
      "Median progression-free survival was 4.17 versus 4.99 months (HR 1.09, 97% confidence interval 0.88 to 1.35, P = 0.3988) and interim median overall survival was 29.67 versus 28.88 months (HR 0.94, 99.929% confidence interval 0.59 to 1.48, P = 0.6361).",
      "Grade 3 or 4 treatment-related adverse events occurred in 21.7% versus 11.5% of treated patients, and treatment-related adverse events led to discontinuation in 39 of 387 (10.1%) versus 26 of 382 (6.8%) patients.",
    ],
    whatItMeans: "Bempegaldesleukin added toxicity without improving outcomes over nivolumab alone in first-line advanced melanoma, ending further development of the combination.",
    caveats: [
      "The trial was open-label and stopped further overall survival analyses after the first interim cut because objective response rate and progression-free survival failed.",
      "The PubMed Central XML omits table cell data for Tables 1 to 3 and A1 to A3, so the exact objective response population denominators and subgroup counts were not available in the machine-readable text.",
      "Exact time-origin definitions for progression-free and overall survival were deferred to the online protocol.",
    ],
  },
  {
    ...publication("37653397", "PMC10469877", "10.1186/s13058-023-01701-9", "monaleesa-3", "NCT02422615", 2023, "updated-analysis"),
    id: "paper-monaleesa-3-updated-os",
    name: "Extended overall survival follow-up in MONALEESA-3 for postmenopausal HR+/HER2- advanced breast cancer",
    authors: "Neven P, Fasching PA, Chia S, et al.",
    journal: "Breast Cancer Research",
    participants: 726,
    cancers: ["breast-cancer"],
    drugs: ["ribociclib", "fulvestrant"],
    analysisTiming: { dataCutoff: "2022-01-12" },
    tldr: "At a median follow-up of 70.8 months in MONALEESA-3, ribociclib plus fulvestrant maintained longer overall survival than fulvestrant alone, including a median of 67.6 versus 51.8 months in first-line patients.",
    summary: "This exploratory extended follow-up analysis of the phase 3 MONALEESA-3 trial (data cutoff 12 January 2022, median follow-up 70.8 months) updates overall survival in 726 postmenopausal women with hormone-receptor-positive, HER2-negative advanced breast cancer, focusing on the 365 patients treated in the first-line setting (de novo or late relapse) where median overall survival was now reached.",
    findings: [
      "In the overall trial population (726 patients), median overall survival was 52.2 months with ribociclib plus fulvestrant versus 41.5 months with placebo plus fulvestrant (HR 0.75, 95% confidence interval 0.62 to 0.92).",
      "In the first-line subgroup (365 patients), median overall survival was 67.6 versus 51.8 months (HR 0.67, 95% confidence interval 0.50 to 0.90) and five-year survival was 56.5% versus 42.1%.",
      "In the first-line safety set, grade 3 or 4 neutropenia occurred in 60.3% versus 1.6% of patients, and adverse events led to treatment discontinuation in 23 of 237 (9.7%) versus 5 of 128 (3.9%) patients.",
    ],
    whatItMeans: "Extended follow-up confirms durable survival benefit for adding ribociclib to fulvestrant in postmenopausal hormone-receptor-positive, HER2-negative advanced breast cancer, with manageable haematological toxicity.",
    caveats: [
      "This extended 70.8-month update and its first-line, endocrine-naive, late-relapse, second-line, PFS2 and chemotherapy-free survival analyses were exploratory, with no formal hypothesis testing or multiplicity adjustment.",
      "The text prints the upper 95% confidence limit for the first-line overall survival hazard ratio as 0.90 in the main Results section and Abstract, but as 0.89 in the Subsequent therapy section.",
      "After discontinuation in the first-line subgroup, 35.0% of placebo patients versus 16.7% of ribociclib patients received a subsequent CDK4/6 inhibitor, and 2 placebo patients crossed over to ribociclib.",
    ],
  },
];
