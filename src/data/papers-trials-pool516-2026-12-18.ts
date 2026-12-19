import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registry = (id: string) => ({ label: "ClinicalTrials.gov " + id, url: "https://clinicaltrials.gov/study/" + id });
function article(pmid: string, pmcid: string, doi: string, trial: string, nct: string, ...otherRegistries: string[]) {
  const url = "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/";
  return {
    kind: "paper" as const, year: 2025, asOf, pmid, doi, trials: [trial],
    reading: { version: "published" as const, source: "PubMed Central", pmcid, url, accessed: asOf },
    registrations: [{ id: nct, registry: "ClinicalTrials.gov", url: registry(nct).url }],
    links: [{ label: "Full text and appendices", url }, { label: "Journal article", url: "https://doi.org/" + doi }, registry(nct), ...otherRegistries.map(registry)],
  };
}

const jiao = "paper-jiao-oesophageal-nivolumab-2025";
const zhou = "paper-zhou-impower151-2025";
const malhan = "paper-malhan-mamoc-circadian-2025";
const chemo = ["cisplatin", "paclitaxel", "nivolumab"];
const lung = ["atezolizumab", "bevacizumab", "carboplatin", "pemetrexed", "paclitaxel"];

export const papersPool516: PaperInput[] = [
  {
    ...article("40374989", "PMC12546376", "10.1007/s00428-025-04065-x", "colopec", "NCT02231086"),
    id: "paper-zwanenburg-colopec-pathology-2025", name: "Surgical margins and peritoneal spread on pathology review in COLOPEC",
    journal: "Virchows Archiv", authors: "Zwanenburg ES, Wisselink DD, et al.", participants: 199,
    paperType: "observational", studyRole: "secondary-analysis", cancers: ["colon-cancer"],
    tldr: "A second look at tissue from colon cancer surgery found more cases with cancer cells at the cut edge or on the lining of the abdomen.",
    summary: "A pathologist reviewed slides from 199 people in COLOPEC without knowing their outcomes. The researchers compared the findings with the original reports and looked for links to later spread to the lining of the abdomen.",
    findings: [
      "The reviewer found cancer at a surgical margin in 28 of 199 cases. The original reports recorded five.",
      "Of 11 cases with nearby peritoneal deposits at surgery, nine went unrecognised or were misclassified.",
      "The five-year estimates of later peritoneal spread were 33.6% with involved margins and 23.3% with clear margins. The unadjusted test gave p = 0.179. After adjustment the hazard ratio was 2.38 (95% confidence interval 1.12 to 5.04).",
    ],
    whatItMeans: "Details from the operation can help a pathologist interpret a torn surface or an area where the surgeon separated two tissues.",
    caveats: ["One reviewer used a new classification of involved margins. The associations cannot tell us whether heated chemotherapy prevents recurrence.", "The analysis gives a five-year horizon without specifying the start date or the number in the fitted model."],
  },
  {
    ...article("40375301", "PMC12079821", "10.1186/s12943-025-02332-8", "ca209-6kp", "NCT05213312"),
    id: jiao, name: "Nivolumab before surgery and tumour DNA monitoring in oesophageal squamous cell cancer",
    journal: "Molecular Cancer", authors: "Jiao H, Lin S, et al.", participants: 90,
    paperType: "rct", studyRole: "primary-report", cancers: ["esophageal"], drugs: chemo,
    tldr: "Adding nivolumab to chemotherapy before surgery did not clearly increase the chance of finding no living cancer cells in the removed tissue.",
    summary: "In this phase 2 study, 90 people with locally advanced squamous cell cancer of the oesophagus received cisplatin and paclitaxel with nivolumab or placebo before surgery. People with residual cancer in either group could receive nivolumab afterwards.",
    findings: [
      "Nine of 60 people assigned nivolumab and four of 30 controls had a complete response in the surgical specimen and lymph nodes.",
      "At two years, estimated overall survival was 83.32% with nivolumab and 79.4% with placebo. The hazard ratio for death was 0.82 (95% confidence interval 0.29 to 2.31).",
      "Among 43 people with serial blood tests after surgery, cancer returned in 10 of 13 with detectable tumour DNA at any point and one of 30 who stayed negative.",
    ],
    whatItMeans: "Blood tests may help identify people at higher risk of recurrence. The study did not test whether changing treatment based on these results helps people live longer.",
    caveats: ["Five people assigned nivolumab did not have surgery. Blood samples were available for only some participants.", "Several reported p-values differ from two-sided Fisher tests on the published counts. The abstract and main text also disagree on the p-value for tumour DNA clearance.", "The appendix gives conflicting counts for treatment-related side effects after surgery. Some subgroup intervals are inconsistent with the printed rates."],
  },
  {
    ...article("40379995", "PMC12283377", "10.1038/s41591-025-03658-y", "impower151", "NCT04194203", "NCT02366143"),
    registrations: [{ registry: "ClinicalTrials.gov", id: "NCT04194203", statedIn: "methods", conflictsWith: "NCT02366143", note: "The last registration line of the abstract names IMpower150. The methods, opening abstract sentence and study registry identify IMpower151." }],
    id: zhou, name: "Adding atezolizumab to bevacizumab and chemotherapy for metastatic lung cancer in IMpower151",
    journal: "Nature Medicine", authors: "Zhou C, Dong X, et al.", participants: 305,
    paperType: "rct", studyRole: "primary-report", cancers: ["nsclc"], drugs: lung,
    tldr: "Adding atezolizumab did not clearly delay growth or spread of the cancer in this trial in China.",
    summary: "Researchers compared atezolizumab with placebo alongside bevacizumab, carboplatin and either pemetrexed or paclitaxel in metastatic nonsquamous non-small-cell lung cancer. The main analysis counted progression or death from randomisation.",
    findings: [
      "Median time without progression was 9.5 months with atezolizumab and 7.1 months with placebo. The hazard ratio was 0.84 (95% confidence interval 0.65 to 1.09).",
      "In the exploratory survival update, median survival was 22.5 and 18.3 months respectively. The hazard ratio for death was 0.79 (95% confidence interval 0.59 to 1.05).",
      "Side effects led 35 of 152 people on atezolizumab and 23 of 153 on placebo to stop at least one study treatment.",
    ],
    whatItMeans: "The difference between the medians leaves uncertainty about whether adding atezolizumab helps people live longer.",
    caveats: ["The study lacked power to establish differences between subgroups. The mutation group included people with ALK rearrangements.", "Sites closed at different times. The final survival update was exploratory. Some additional subgroup estimates appear only in figures.", "The last registration number in the abstract belongs to IMpower150. The methods identify IMpower151."],
  },
  {
    ...article("40382284", "PMC12173083", "10.1016/j.ebiom.2025.105764", "mamoc", "NCT04227522"),
    id: malhan, name: "Body clock changes and side effects during rucaparib maintenance in MAMOC",
    journal: "EBioMedicine", authors: "Malhan D, Hesse J, et al.", participants: 42,
    paperType: "translational", studyRole: "biomarker-substudy", cancers: ["ovarian"], drugs: ["rucaparib", "bevacizumab"],
    tldr: "People taking rucaparib reported more fatigue. In a small group who gave saliva samples, changes in body clock signals tracked with some symptoms.",
    summary: "After bevacizumab maintenance for advanced ovarian, fallopian tube or primary peritoneal cancer, 28 people received rucaparib and 14 received placebo. Researchers compared symptom questionnaires with daily patterns of gene activity in saliva from 15 participants.",
    findings: ["Four of the 42 participants stopped treatment because of adverse events.", "Among people taking rucaparib who gave saliva samples, larger daily swings in PER2 activity correlated with more frequent fatigue."],
    whatItMeans: "The researchers used a model to explore dose timing. A trial comparing schedules would be needed to find out whether changing the time of a dose reduces side effects.",
    caveats: ["Only ten people on rucaparib and five on placebo gave saliva samples. The researchers tested many associations.", "This report does not give the main trial result for progression. The supplementary spreadsheet of individual side effects could not be verified."],
  },
];

function trialLinks(paperId: string) {
  return papersPool516.find(paper => paper.id === paperId)?.links?.slice(0, 3);
}

export const trialsPool516: TrialInput[] = [
  {
    id: "ca209-6kp", kind: "trial", name: "CA209-6KP", nct: "NCT05213312", phase: "2", asOf, enrolled: 90, yearReported: 2025, status: "negative",
    cancers: ["esophageal"], drugs: chemo, keyPapers: [jiao],
    setting: "Resectable, locally advanced squamous cell cancer of the oesophagus",
    tldr: "The trial tested whether nivolumab added to chemotherapy before surgery could clear all living cancer cells from the tumour and nearby lymph nodes.",
    summary: "The phase 2 report describes randomisation to nivolumab or placebo with cisplatin and paclitaxel. Both groups could receive nivolumab after surgery for residual disease. The registry lists phases 2 and 3.",
    result: "Complete pathological response occurred in 9 of 60 people assigned nivolumab and 4 of 30 assigned placebo.",
    links: trialLinks(jiao),
  },
  {
    id: "impower151", kind: "trial", name: "IMpower151", nct: "NCT04194203", phase: "3", asOf, enrolled: 305, yearReported: 2025, status: "negative",
    cancers: ["nsclc"], drugs: lung, keyPapers: [zhou],
    setting: "First chemotherapy for metastatic nonsquamous non-small-cell lung cancer in China",
    tldr: "The trial did not show a clear delay in cancer progression when doctors added atezolizumab to bevacizumab and chemotherapy.",
    summary: "Both groups received bevacizumab and carboplatin with pemetrexed or paclitaxel. Researchers randomly assigned people to also receive atezolizumab or placebo.",
    result: "Median progression-free survival was 9.5 months with atezolizumab and 7.1 months with placebo (hazard ratio 0.84, 95% confidence interval 0.65 to 1.09).",
    links: trialLinks(zhou),
  },
  {
    id: "mamoc", kind: "trial", name: "MAMOC", nct: "NCT04227522", phase: "3", asOf, enrolled: 42,
    cancers: ["ovarian"], drugs: ["bevacizumab", "rucaparib"], keyPapers: [malhan],
    setting: "Maintenance after first-line chemotherapy and bevacizumab for advanced ovarian, fallopian tube or primary peritoneal cancer",
    tldr: "The trial tested whether taking rucaparib after bevacizumab could delay the cancer getting worse.",
    summary: "Researchers randomly assigned participants to rucaparib or placebo. A study within the trial examined body clock changes and side effects. It did not report the main result for progression-free survival.",
    links: trialLinks(malhan),
  },
];
