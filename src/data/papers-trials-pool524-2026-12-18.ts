import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const studies = {
  "sct-i10a-c301": ["NCT04560894", "hcc", "40769977", "PMC12329032", "10.1038/s41392-025-02333-5", "paper-zhao-finotonlimab-hcc"],
  "nrg-bn007": ["NCT04396860", "glioblastoma", "40779733", "PMC12440284", "10.1200/JCO-25-00618", "paper-lassman-bn007"],
  "echelon-2": ["NCT01777152", "peripheral-t-cell-lymphoma", "40829107", "PMC12686796", "10.1182/bloodadvances.2024015282", "paper-iyer-echelon-2-pet"],
  "myeloma-xi": ["NCT01554852", "multiple-myeloma", "40834881", "PMC12824701", "10.1182/blood.2025029987", "paper-beer-myeloma-xi-early-relapse"],
} as const;

function references(trial: keyof typeof studies) {
  const [nct, cancer, pmid, pmcid, doi, id] = studies[trial];
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  const links = [
    { label: "ClinicalTrials.gov", url: `https://clinicaltrials.gov/study/${nct}` },
    { label: "Full text", url },
    { label: "Journal article", url: `https://doi.org/${doi}` },
    { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` },
  ];
  const shared = { asOf, links, cancers: [cancer] };
  const registration = { registry: "ClinicalTrials.gov", id: nct, url: links[0].url };
  return {
    trial: { ...shared, kind: "trial", id: trial, nct, keyPapers: [id], registrations: [registration] } satisfies Partial<TrialInput>,
    paper: {
      ...shared, kind: "paper", id, pmid, doi, year: 2025, trials: [trial],
      reading: { version: "published", source: "PubMed Central", pmcid, url, accessed: asOf },
      registrations: [trial === "nrg-bn007"
        ? { ...registration, note: "The registry lists NRG-BN007 as a secondary identifier and links this publication." }
        : { ...registration, statedIn: "abstract" }],
    } satisfies Partial<PaperInput>,
  };
}

const liver = references("sct-i10a-c301");
const brain = references("nrg-bn007");
const myeloma = references("myeloma-xi");
const liverArms = [
  { name: "Finotonlimab plus SCT510", role: "experimental", n: 230 },
  { name: "Sorafenib", role: "active-comparator", n: 116 },
] satisfies TrialInput["arms"];
const brainArms = [
  { name: "Radiotherapy plus ipilimumab and nivolumab", role: "experimental", n: 79 },
  { name: "Radiotherapy plus temozolomide", role: "active-comparator", n: 80 },
] satisfies TrialInput["arms"];

export const trialsPool524: TrialInput[] = [
  {
    ...liver.trial, name: "SCT-I10A-C301", phase: "2/3", sponsor: "Sinocelltech Ltd.", status: "positive", yearReported: 2025,
    setting: "First systemic treatment for unresectable hepatocellular carcinoma", drugs: ["bevacizumab", "sorafenib"],
    tldr: "People who received finotonlimab with a version of bevacizumab had longer median survival than those who took sorafenib.",
    summary: "After a safety study without a comparison group, the trial randomly assigned 346 people in China to finotonlimab plus SCT510, a bevacizumab biosimilar, or sorafenib. Independent reviewers assessed when the cancer grew. The trial also measured how long people lived.",
    result: "Median progression-free survival was 7.1 months with the combination and 2.9 months with sorafenib. At the interim analysis, median overall survival was 22.1 and 14.2 months respectively.",
    allocation: { method: "randomized", ratio: "2:1", masking: "open-label", designType: "parallel", assignmentNote: "The arms describe phase III. Phase II was a separate single-arm safety study." },
    arms: liverArms,
  },
  {
    ...brain.trial, name: "NRG-BN007", phase: "2/3", sponsor: "National Cancer Institute", status: "negative", yearReported: 2025,
    setting: "Newly diagnosed glioblastoma with an unmethylated MGMT promoter", drugs: ["ipilimumab", "nivolumab", "temozolomide"],
    tldr: "Replacing temozolomide with two immunotherapy drugs during radiotherapy did not delay tumour growth or death.",
    summary: "The trial compared radiotherapy plus ipilimumab and nivolumab with radiotherapy plus temozolomide after surgery. The researchers planned to continue to phase III only if the first comparison showed enough promise.",
    result: "Median progression-free survival was 7.7 months with immunotherapy and 8.5 months with temozolomide. The study stopped after phase II.",
    allocation: { method: "randomized", ratio: "1:1", masking: "open-label", designType: "parallel", stratifiedBy: ["Recursive partitioning analysis class", "Intention to use tumour treating fields"] },
    arms: brainArms,
  },
  {
    ...myeloma.trial, name: "Myeloma XI", phase: "3", sponsor: "University of Leeds", aka: ["MyXI"],
    setting: "Initial and maintenance treatment for newly diagnosed multiple myeloma", drugs: ["lenalidomide", "thalidomide", "carfilzomib", "bortezomib"],
    tldr: "Myeloma XI compared treatments for people newly diagnosed with myeloma, including treatments to keep the disease under control after the first course.",
    summary: "The trial included several randomised comparisons of initial and maintenance treatments. A later study looked at early relapse among people who had a stem cell transplant and were assigned to lenalidomide maintenance. That study compared risk groups within one treatment group.",
  },
];

export const papersPool524: PaperInput[] = [
  {
    ...liver.paper, name: "Finotonlimab and a bevacizumab biosimilar for advanced liver cancer",
    authors: "Zhao C, Zhang Y, Wang G, et al.", journal: "Signal Transduction and Targeted Therapy", paperType: "rct", studyRole: "primary-report",
    tldr: "The combination delayed growth of advanced liver cancer and improved survival compared with sorafenib. More people had severe side effects with the combination.",
    summary: "The phase II safety study included 52 people. In phase III, 230 people received finotonlimab with SCT510 and 116 received sorafenib. The survival analyses included everyone who took at least one dose. The protocol measured survival from the first dose.\n\nAt the final analysis of progression-free survival, the median was 7.1 months with the combination and 2.9 months with sorafenib. The researchers assessed overall survival at the same time, after 173 deaths. Median survival was 22.1 and 14.2 months respectively.",
    whatItMeans: "The benefit extended to how long people lived. Severe adverse events and stopping a study drug because of an adverse event were more common with the combination.",
    caveats: [
      "The trial took place in China. Most participants had hepatitis B. Researchers and patients knew the treatment assignments.",
      "Overall survival was an interim result. Some people received other treatment after stopping sorafenib.",
      "The text and Table 2 give different response percentages for the combination. The response table includes 229 people in that group. The text and the supplement also disagree on the percentage of fatal events with sorafenib.",
      "The subgroup plots do not provide verifiable text for every estimate. The small subgroup with a Child-Pugh score of seven had wide intervals.",
    ],
    studyDesign: { allocation: trialsPool524[0].allocation },
    analysisTiming: { medianFollowUpMonths: 19.7, dataCutoff: "2023-11-02", population: "Phase III" },
    cohorts: [{ name: "Phase II safety study", role: "study-cohort", n: 52 }, { name: "Phase III treated population", role: "study-cohort", n: 346 }],
  },
  {
    ...brain.paper, name: "Immunotherapy or temozolomide with radiotherapy for MGMT-unmethylated glioblastoma",
    authors: "Lassman AB, Polley MC, Iwamoto FM, et al.", journal: "Journal of Clinical Oncology", paperType: "rct", studyRole: "primary-report",
    tldr: "In NRG-BN007, two immunotherapy drugs with radiotherapy did not improve the time people lived without their glioblastoma getting worse.",
    summary: "Researchers randomly assigned 159 adults with newly diagnosed glioblastoma and an unmethylated MGMT promoter. Both groups had radiotherapy. One group received ipilimumab and nivolumab and the other received temozolomide.\n\nThe planned phase II analysis found median progression-free survival of 7.7 months with immunotherapy and 8.5 months with temozolomide. Two people in the immunotherapy group died from events the investigators attributed to treatment.",
    whatItMeans: "The result fell short of the threshold for opening phase III. More than half the participants were still alive when the researchers compared overall survival.",
    caveats: ["The trial stopped after phase II. The early survival comparison cannot establish that the treatments have the same effect.", "Seven people never received study treatment and were excluded from the safety analysis."],
    studyDesign: { allocation: trialsPool524[1].allocation },
    analysisTiming: { medianFollowUpMonths: 12.9, population: "Progression-free survival", additionalFollowUp: [{ statistic: "median", value: 13.7, unit: "months", population: "Overall survival", source: { location: "Figure A1 caption", text: "Median follow-up for survival was 13.7 months (95% CI, 11.9 to 14.9)." } }] },
    sampleFlow: [{ stage: "Screened", n: 374 }, { stage: "Randomly assigned", n: 159 }],
  },
  {
    ...references("echelon-2").paper, name: "Interim PET scans and survival in peripheral T-cell lymphoma",
    authors: "Iyer S, Mehta-Shah N, Advani R, et al.", journal: "Blood Advances", paperType: "observational", studyRole: "biomarker-substudy",
    tldr: "People with a negative PET scan after four cycles of lymphoma treatment generally lived longer than those with a positive scan.",
    summary: "This exploratory analysis of ECHELON-2 compared scan results within each treatment group. Independent reviewers classified Deauville scores of one to three as negative and four or five as positive. They could assess scans for 194 people who received brentuximab vedotin with chemotherapy and 185 who received CHOP chemotherapy.\n\nIn both groups, people with negative scans more often had a complete response at the end of treatment. They also had longer progression-free and overall survival. The researchers saw a similar pattern in systemic anaplastic large cell lymphoma.",
    whatItMeans: "An interim scan may help estimate the outlook after treatment has started. This study did not test whether changing treatment in response to the scan helps people live longer.",
    caveats: ["The researchers chose this comparison after the trial began. Some people stopped treatment before the scan.", "The article does not specify the starting point for the survival estimates by scan result. The subtype analysis includes some of the same people."],
    analysisTiming: { medianFollowUpMonths: 66.8, population: "Overall trial" },
    studyDesign: { arms: [{ name: "BV-CHP", role: "experimental", n: 226 }, { name: "CHOP", role: "active-comparator", n: 226 }] },
    cohorts: [{ name: "ECHELON-2", role: "reanalysis", n: 452, subgroups: [{ label: "BV-CHP with evaluable scans", n: 194 }, { label: "CHOP with evaluable scans", n: 185 }] }],
  },
  {
    ...myeloma.paper, name: "Early relapse after transplant and lenalidomide maintenance in Myeloma XI",
    authors: "Beer SA, Cairns DA, Pawlyn C, et al.", journal: "Blood", paperType: "observational", studyRole: "biomarker-substudy",
    tldr: "Most people whose myeloma came back early had signs of higher risk at diagnosis when researchers examined several markers together.",
    summary: "Researchers studied 135 people with newly diagnosed myeloma who had a stem cell transplant and were assigned to lenalidomide maintenance. They compared a clinical and genetic risk classification with a test of gene activity. They measured survival from the maintenance treatment assignment.\n\nOf the 25 people who relapsed early, only two had none of the risk factors the researchers considered. People whom both tests classified as high risk had shorter overall survival than those whom both classified as standard risk.",
    whatItMeans: "The number of relapses that appear unexpected depends on which risk factors are checked. Everyone in this analysis received the same maintenance regimen, so it cannot show which treatment works best for a risk group.",
    caveats: ["The study selected people with both molecular profiles available. Only a subset had further testing for TP53 mutations.", "The abstract and the results section give different survival estimates for people classified as high risk by just one test. The figures here come from the results section."],
    analysisTiming: { medianFollowUpMonths: 88.3, population: "From maintenance randomisation after transplant" },
    sampleFlow: [{ stage: "Genetic information available", n: 897 }, { stage: "Transplant and maintenance assignment", n: 552 }, { stage: "Eligible for the risk analysis", n: 135 }],
    cohorts: [{ name: "Myeloma XI lenalidomide maintenance group with both profiles", role: "reanalysis", n: 135 }],
  },
];
