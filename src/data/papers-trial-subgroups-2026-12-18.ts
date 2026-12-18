import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registry = (id: string) => ({ label: "ClinicalTrials.gov", url: `https://clinicaltrials.gov/study/${id}` });
const fullText = (id: string) => ({ label: "Full text", url: `https://pmc.ncbi.nlm.nih.gov/articles/${id}/` });
const eia = ["etoposide", "ifosfamide", "doxorubicin"];

export const subgroupTrials: TrialInput[] = [
  {
    kind: "trial", id: "eortc-62961", name: "EORTC 62961-ESHO 95", nct: "NCT00003052", asOf,
    phase: "3", status: "completed", sponsor: "European Organisation for Research and Treatment of Cancer",
    cancers: ["sarcoma"], drugs: eia, technologies: ["hyperthermia"], enrolled: 341, enrolledBasis: "randomised",
    enrolledNote: "The registry estimated 340 participants and the Sarculator report describes 341 in the trial.",
    setting: "Localised high-risk soft tissue sarcoma in adults",
    keyPapers: ["paper-issels-lancet-oncol", "paper-sarculator-hyperthermia"],
    tldr: "This trial tested whether heating the tumour area during chemotherapy helped control high-risk soft tissue sarcoma.",
    summary: "Participants received etoposide, ifosfamide and doxorubicin with or without regional heating before and after surgery. The main outcome was survival without local progression. A later analysis examined risk scores in people with a first sarcoma in an arm or leg.",
    links: [registry("NCT00003052"), fullText("PMC13110853")],
  },
  {
    kind: "trial", id: "mistral", name: "MISTRAL", nct: "NCT02948309", asOf,
    phase: "3", status: "negative", design: "superiority", sponsor: "Karolinska University Hospital",
    cancers: ["pancreatic"], enrolled: 290, keyPapers: ["paper-mistral-quality-of-life"],
    setting: "Advanced pancreatic cancer at diagnosis or relapse",
    tldr: "Adding mistletoe extract to standard care showed no improvement in survival or quality of life.",
    summary: "Nine Swedish centres randomly assigned people to injections of mistletoe extract or saline placebo for up to nine months. Both groups received care to manage symptoms, with or without chemotherapy. The trial measured overall survival as its main outcome.",
    result: "Of 290 participants, 241 completed questionnaires at baseline and at least once during follow-up. No quality-of-life measure favoured mistletoe extract significantly.",
    links: [registry("NCT02948309"), fullText("PMC13323928")],
  },
];

function publication(pmid: string, pmcid: string, doi: string, trial: string, id: string, studyRole: NonNullable<PaperInput["studyRole"]>) {
  return {
    kind: "paper", paperType: "rct", asOf, year: 2026, pmid, doi, trials: [trial], studyRole,
    registrations: [{ id, registry: "ClinicalTrials.gov", url: registry(id).url, relation: "parent-trial" }],
    reading: { source: "PubMed Central", version: "published", pmcid, url: fullText(pmcid).url, accessed: asOf },
    links: [fullText(pmcid), { label: "Journal article", url: `https://doi.org/${doi}` },
      { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` }, registry(id),
      ...(trial === "keynote-590" ? [{ label: "Published correction", url: "https://doi.org/10.1007/s10388-026-01249-5" }] : [])],
  } satisfies Partial<PaperInput>;
}

export const trialSubgroupPapers: PaperInput[] = [
  {
    ...publication("42035475", "PMC13110853", "10.1002/cncr.70427", "eortc-62961", "NCT00003052", "secondary-analysis"),
    id: "paper-sarculator-hyperthermia", name: "Sarculator risk scores and regional heating for limb sarcoma in EORTC 62961",
    authors: "Albertsmeier M, Milani V, Lindner LH, et al.", journal: "Cancer",
    cancers: ["sarcoma"], drugs: eia, technologies: ["hyperthermia"], participants: 135,
    tldr: "A risk score did not clearly identify who benefited more from adding regional heating to chemotherapy for limb sarcoma.",
    summary: "Researchers revisited a randomised trial of chemotherapy with or without regional heating. They analysed 135 of 143 people with limb sarcoma after excluding eight with recurrent disease. They compared survival and distant spread across Sarculator scores after a median follow-up of 136 months.",
    findings: [
      "Five-year disease-specific survival was 75.2% with heating and 59.6% without it. The hazard ratio was 0.67 (95% confidence interval 0.39 to 1.17).",
      "By five years, distant spread had occurred in an estimated 29% with heating and 33% without it. Neither outcome showed a clear interaction with the risk score.",
    ],
    whatItMeans: "The survival estimates favour adding heat, but the uncertainty includes no difference. These data cannot establish a risk threshold for choosing treatment.",
    caveats: [
      "This was a small post hoc subgroup. The trial counted deaths from sarcoma or its treatment from randomisation. Sarculator predicts death from any cause starting at surgery.",
      "Table 2 reverses the comparison in its footnote and places the distant spread interval on the reference row. The Results text gives the comparison used here. The plots do not provide verifiable text for each risk decile.",
    ],
  },
  {
    ...publication("42044466", "PMC13313472", "10.1200/JCO-25-03051", "transform", "NCT03575351", "biomarker-substudy"),
    id: "paper-transform-ctdna", name: "Tumour DNA in blood after second-line treatment for large B-cell lymphoma in TRANSFORM",
    authors: "Stepan L, Ansari S, Abramson JS, et al.", journal: "Journal of Clinical Oncology",
    cancers: ["dlbcl"], drugs: ["lisocabtagene-maraleucel"], participants: 136,
    tldr: "People whose blood tests no longer detected lymphoma DNA tended to stay free of a disease event for longer in both treatment groups.",
    summary: "This planned exploratory analysis compared lisocabtagene maraleucel with chemotherapy followed by stem cell transplant in people whose lymphoma resisted first treatment or returned early. The researchers could track tumour DNA in 136 of 159 people with baseline blood samples. They compared blood tests with scans and clinical outcomes.",
    findings: [
      "The authors reported undetectable tumour DNA in 62% with cell therapy and 38% with standard care.",
      "Among people with both a complete scan response and undetectable tumour DNA on day 126, 4 of 25 had an event after cell therapy and 11 of 17 after transplant.",
    ],
    whatItMeans: "Blood tests added information about the chance of a later event even after accounting for scan results. The study did not test whether changing treatment based on a blood test improves outcomes.",
    caveats: [
      "People with little tumour DNA at baseline were harder to assess. Table 1 includes all 159 baseline samples. Only 136 had a trackable signal.",
      "Comparisons restricted to people who responded lose the protection of random assignment. Some group sizes and survival estimates appear only in plots.",
    ],
  },
  {
    ...publication("42047965", "PMC13319894", "10.1007/s10388-026-01200-8", "keynote-590", "NCT03189719", "updated-analysis"),
    id: "paper-keynote-590-japan-five-years", name: "Five-year follow-up of people in Japan with advanced oesophageal cancer in KEYNOTE-590",
    authors: "Kato K, Kojima T, Hara H, et al.", journal: "Esophagus",
    cancers: ["esophageal"], drugs: ["pembrolizumab", "cisplatin", "fluorouracil"], participants: 141,
    analysisTiming: { dataCutoff: "2023-07-10" },
    tldr: "In the Japanese subgroup, more people were alive at five years with pembrolizumab plus chemotherapy than with chemotherapy plus placebo.",
    summary: "The study assigned 74 people in Japan to pembrolizumab and 67 to placebo. Both groups received cisplatin and fluorouracil as first treatment for advanced oesophageal cancer. Median time from randomisation to the analysis was 60.6 months.",
    findings: [
      "Median survival was 17.7 months with pembrolizumab and 11.7 months with placebo. Estimated five-year survival was 24.0% and 8.5% respectively.",
      "Median time alive without progression was 6.3 and 6.0 months respectively. Tumours shrank enough to meet response criteria in 56.8% and 38.8%.",
      "In a post hoc comparison, the hazard ratio for death with pembrolizumab versus placebo was 0.31 with liver metastases (95% confidence interval 0.14 to 0.66) and 0.69 without them (0.45 to 1.05). The second interval includes no difference. These estimates cannot establish that liver spread changes the treatment effect.",
      "Treatment-related side effects of grade 3 or 4 affected 53 of 74 and 40 of 67 people respectively. Treatment-related side effects caused two deaths with pembrolizumab and one with placebo.",
    ],
    whatItMeans: "These estimates describe the participants in Japan. They cannot establish that the size of the benefit differs between countries.",
    caveats: [
      "The authors describe the Japanese analysis as post hoc. They set no threshold for statistical significance and made no adjustment for multiple comparisons.",
      "The report measures follow-up from randomisation. It does not specify when the survival or response duration analyses start.",
      "The published correction gives 749 participants worldwide and revises the safety results. These figures come from the corrected full text.",
    ],
  },
  {
    ...publication("42059487", "PMC13323928", "10.1177/02692163261437609", "mistral", "NCT02948309", "secondary-analysis"),
    id: "paper-mistral-quality-of-life", name: "Mistletoe extract and quality of life in advanced pancreatic cancer in MISTRAL",
    authors: "Wode K, Björ O, Klein R, et al.", journal: "Palliative Medicine",
    cancers: ["pancreatic"], participants: 290,
    tldr: "People who received mistletoe extract alongside standard care reported no overall improvement in quality of life compared with placebo.",
    summary: "This double-blind trial measured symptoms, daily activities and weight for up to nine months. It compared mistletoe injections with saline alongside chemotherapy or supportive care. The secondary analysis included 241 people with follow-up questionnaires and 257 with weight measurements.",
    findings: [
      "Loss of appetite improved less with mistletoe than with placebo. The difference was 6.5 points (95% confidence interval 0.9 to 12.2). The other questionnaire measures showed no clear difference.",
      "Estimated weight loss averaged 2.8 kg with mistletoe and 2.3 kg with placebo. The researchers found similar use of supportive services and did not calculate costs.",
      "In a smaller blood study, eosinophil counts rose with mistletoe without evidence of clinical benefit.",
    ],
    whatItMeans: "The study found no evidence that adding mistletoe improved symptoms or helped people keep their weight.",
    caveats: [
      "Fewer people provided follow-up data as the study continued. The analysis assumed that missing scores could be explained by observed data. The appetite finding was one of many comparisons.",
      "The arm totals in the footnote to supplementary Table 1 do not add up to 241. The main text gives 120 and 121. Each questionnaire item has its own counts.",
    ],
  },
];
