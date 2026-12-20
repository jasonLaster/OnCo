import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registry = (id: string) => ({ label: "ClinicalTrials.gov", url: `https://clinicaltrials.gov/study/${id}` });
const tasuki = ["nivolumab", "carboplatin", "paclitaxel", "bevacizumab"];
const lungSource = "https://pmc.ncbi.nlm.nih.gov/articles/PMC13045390/";

export const tasukiTrial: TrialInput = {
  kind: "trial", id: "tasuki-52", name: "TASUKI-52", nct: "NCT03117049", asOf,
  phase: "3", status: "positive", sponsor: "Ono Pharmaceutical Co., Ltd.", enrolled: 550,
  enrolledBasis: "randomised", cancers: ["nsclc"], drugs: tasuki,
  keyPapers: ["paper-tasuki-52-four-years", "paper-tasuki-52-updated-os"],
  setting: "First treatment for advanced or recurrent non-squamous non-small-cell lung cancer",
  tldr: "Adding nivolumab to chemotherapy and bevacizumab delayed cancer growth. More people were alive four years later.",
  summary: "TASUKI-52 randomly assigned 550 people in Japan, South Korea and Taiwan to nivolumab or placebo with carboplatin, paclitaxel and bevacizumab. Participants had stage IIIB, stage IV or recurrent disease unsuitable for definitive radiotherapy. The trial excluded sensitising EGFR, ALK and ROS1 alterations. Independent reviewers assessed progression for the primary endpoint. They stopped reviewing scans after three years. The final update used the investigators’ assessments.",
  result: "At four years, estimated overall survival was 34.7% with nivolumab and 22.1% with placebo.",
  outcomes: [{
    endpoint: "Overall survival at four years", unit: "%", dataCutoff: "2023-12-04",
    arms: [{ name: "Nivolumab with carboplatin, paclitaxel and bevacizumab", n: 275, value: 34.7 },
      { name: "Placebo with carboplatin, paclitaxel and bevacizumab", n: 275, value: 22.1 }],
    source: lungSource,
  }],
  links: [registry("NCT03117049"), { label: "Final analysis in Cancer Science", url: lungSource }],
};

function publication(pmid: string, pmcid: string, doi: string, trial: string, id: string, studyRole: NonNullable<PaperInput["studyRole"]>) {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  return {
    kind: "paper", paperType: "rct", asOf, year: 2026, pmid, doi, trials: [trial], studyRole,
    registrations: [{ id, registry: "ClinicalTrials.gov", url: registry(id).url, relation: "parent-trial" }],
    reading: { source: "PubMed Central", version: "published", pmcid, url, accessed: asOf },
    links: [{ label: "Full text", url }, { label: "Journal article", url: `https://doi.org/${doi}` },
      { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` }, registry(id)],
  } satisfies Partial<PaperInput>;
}

export const phaseThreeFollowUpPapers: PaperInput[] = [
  {
    ...publication("41611341", "PMC13045390", "10.1111/cas.70330", "tasuki-52", "NCT03117049", "updated-analysis"),
    id: "paper-tasuki-52-four-years", name: "Nivolumab for non-squamous lung cancer at four years in TASUKI-52",
    authors: "Lee JS, Sugawara S, Kang JH, et al.", journal: "Cancer Science", participants: 550,
    cancers: ["nsclc"], drugs: tasuki, analysisTiming: { dataCutoff: "2023-12-04" },
    tldr: "More people were alive at four years when nivolumab was added to chemotherapy and bevacizumab. Serious side effects were also more common.",
    summary: "The final TASUKI-52 report followed people with advanced or recurrent non-squamous non-small-cell lung cancer for at least 53.1 months. Both groups received carboplatin, paclitaxel and bevacizumab. The researchers compared adding nivolumab with adding placebo. They also looked back at the characteristics of people who survived at least four years.",
    findings: [
      "Estimated four-year survival was 34.7% with nivolumab and 22.1% with placebo. The hazard ratio for death was 0.71 (95% confidence interval 0.58 to 0.88).",
      "Investigators estimated that 13.7% and 3.3% respectively were alive without progression at four years.",
      "Among people who received treatment, 124 of 273 and 75 of 275 respectively had a serious treatment-related adverse event.",
    ],
    whatItMeans: "The follow-up shows how often the cancer stayed under control for several years and how often people had serious side effects.",
    caveats: [
      "The four-year analysis was post hoc. Independent review of progression ended after three years. The trial enrolled people in three East Asian countries.",
      "Selecting survivors can distort comparisons. Several baseline comparisons in Table 3 reproduce with Fisher’s exact test although the footnote names a chi-square test.",
      "The paper reports arm counts by tumour PD-L1 expression but gives no separate sample sizes for the subgroup hazard models.",
    ],
  },
  {
    ...publication("41617395", "PMC12863367", "10.1136/jitc-2025-013546", "checkmate-9er", "NCT03141177", "secondary-analysis"),
    id: "paper-checkmate-9er-partitioned-survival", name: "Time on and off treatment for kidney cancer in CheckMate 9ER",
    authors: "Viray H, M Mantia C, Jegede OA, et al.", journal: "Journal for ImmunoTherapy of Cancer",
    cancers: ["rcc"], drugs: ["nivolumab", "cabozantinib", "sunitinib"], participants: 651,
    analysisTiming: { medianFollowUpMonths: 55.6 },
    tldr: "People who started nivolumab and cabozantinib spent more time on their first treatment and more time off treatment before another drug or death.",
    summary: "This secondary analysis followed 651 people randomised to nivolumab plus cabozantinib or sunitinib for untreated advanced clear-cell kidney cancer. It divided the first 48 months after randomisation into time on the first treatment, time off treatment before the next systemic treatment or death, and time alive after starting another treatment.",
    findings: [
      "Mean time on the first treatment was 22.6 months with nivolumab and cabozantinib and 14.1 months with sunitinib.",
      "Mean treatment-free survival was 7.0 and 4.6 months respectively. The difference was 2.4 months (95% confidence interval 0.8 to 3.9).",
      "Excluding days with treatment-related side effects of grade 2 or higher reduced this difference to 0.7 months (95% confidence interval −0.4 to 1.8).",
    ],
    whatItMeans: "Time off treatment can include days when side effects continue. The difference in time off treatment without these side effects remains uncertain.",
    caveats: ["Patients and doctors chose when to start the next treatment. Some people died before starting another treatment. The analysis cannot compare how well later treatments worked."],
  },
  {
    ...publication("41620988", "PMC12861989", "10.1007/s11136-025-04109-4", "keynote-590", "NCT03189719", "secondary-analysis"),
    id: "paper-keynote-590-qtwist", name: "Quality-adjusted survival with pembrolizumab in KEYNOTE-590",
    authors: "Zhang Y, Diez Garcia M, Shah S, et al.", journal: "Quality of Life Research",
    cancers: ["esophageal"], drugs: ["pembrolizumab", "cisplatin", "fluorouracil"], participants: 749,
    analysisTiming: { dataCutoff: "2020-07-02" },
    tldr: "Adding pembrolizumab to chemotherapy increased average survival after allowing for quality of life. People also spent longer with severe side effects.",
    summary: "This post hoc analysis covered the first 30 months of KEYNOTE-590 in untreated advanced oesophageal or Siewert type I junction cancer. Both groups received cisplatin and fluorouracil. The researchers weighted time before progression with and without severe side effects and time after progression using participants’ health questionnaires.",
    findings: [
      "Mean quality-adjusted survival was 11.98 months with pembrolizumab and 9.75 months with placebo. The difference was 2.23 months (95% confidence interval 1.25 to 3.26), a relative gain of 17.86%.",
      "Before progression, time with adverse events of grade 3 or higher averaged 3.69 and 2.12 months respectively. Counting all grades reduced the quality-adjusted difference to 1.32 months.",
    ],
    whatItMeans: "The estimated extra time depends on how much weight people give to side effects and to living with cancer after it grows.",
    caveats: ["Some questionnaires were missing, especially after treatment stopped. The authors did not plan formal hypothesis tests or adjust for multiple comparisons.",
      "The first three blocks of Table 1 have inconsistent footnote markers. The Results text identifies the pooled and fixed weights."],
  },
  {
    ...publication("41628350", "PMC13133533", "10.1182/bloodadvances.2025019378", "cpx-351-301", "NCT01696084", "biomarker-substudy"),
    id: "paper-cpx-351-molecular-subgroups", name: "Molecular subgroups and survival with CPX-351 in high-risk acute myeloid leukaemia",
    authors: "Shimony S, Murdock HM, Keating J, et al.", journal: "Blood Advances",
    cancers: ["aml"], drugs: ["cpx-351", "cytarabine-7-3"], participants: 184,
    analysisTiming: { medianFollowUpMonths: 60.2, method: "survivors-only", population: "Survivors" },
    sampleFlow: [{ stage: "Randomised", n: 309 }, { stage: "Diagnostic samples available", n: 184 }],
    tldr: "In a genetic analysis of stored samples, the survival difference between two chemotherapy regimens varied across groups of people with high-risk leukaemia.",
    summary: "The researchers sequenced diagnostic samples from 184 of 309 people aged 60 to 75 in the CPX-351 trial. They used the final five-year follow-up to compare CPX-351 with conventional cytarabine and daunorubicin (7+3) in four molecular groups. They classified TP53 first, then DDX41, then myelodysplasia-related mutations, with the remaining cases grouped separately.",
    findings: [
      "The overall test for a difference in treatment effects across molecular groups gave p = 0.0004. In the myelodysplasia-related group, median survival was 9.7 months with CPX-351 and 6.8 months with 7+3. The hazard ratio for death was 0.61 (95% confidence interval 0.39 to 0.98).",
      "After stratifying by age and clinical subtype, the hazard ratio in that group was 0.67 (95% confidence interval 0.41 to 1.08). The interval crosses no effect.",
      "The other groups had no clear survival difference between treatments. Across treatments, median survival was 7.0 months with single-hit TP53 and 3.8 months with multihit TP53.",
      "In the myelodysplasia-related group the model accounting for age and transplant over time gave hazard ratios of 0.60 for CPX-351 (95% confidence interval 0.38 to 0.97) and 0.23 for transplant (0.11 to 0.48).",
    ],
    whatItMeans: "The findings raise a question about which patients benefit most. The estimates changed when researchers accounted for other patient characteristics.",
    caveats: ["This was a post hoc analysis of patients with available samples. Only ten people had DDX41-associated disease. The trial did not randomise transplant decisions.",
      "The paper gives no separate fitted sample size for the model with transplant. Early death percentages by TP53 allelic state do not match the full group sizes."],
  },
];
