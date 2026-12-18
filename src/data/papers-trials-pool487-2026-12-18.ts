import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registry = (id: string) => ({ label: "ClinicalTrials.gov", url: `https://clinicaltrials.gov/study/${id}` });

function article(pmid: string, pmcid: string, doi: string, ncts: string[], details: Omit<PaperInput, "kind" | "asOf" | "year" | "paperType">): PaperInput {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  return {
    kind: "paper", pmid, doi, year: 2026, asOf, paperType: "rct", studyRole: "primary-report", ...details,
    reading: { version: "published", source: "PubMed Central", pmcid, url, accessed: asOf },
    registrations: ncts.map(id => ({ registry: "ClinicalTrials.gov", id, url: registry(id).url,
      relation: details.studyRole === "biomarker-substudy" ? "parent-trial" : "primary-study" })),
    links: [{ label: details.journal, url: `https://doi.org/${doi}` }, { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` },
      { label: "Full text", url }, ...ncts.map(registry)],
  };
}

const cll = article("41770817", "PMC13277654", "10.1182/blood.2025030630", ["NCT04285567"], {
  id: "paper-cristallo-veno-sharman-blood-2026",
  name: "Fixed-duration VenO vs FCR/BR in fit patients with untreated CLL: primary analysis of the phase 3 CRISTALLO trial",
  journal: "Blood", authors: "Sharman JP, Laurenti L, Ferrant E, et al.", participants: 166,
  trials: ["cristallo"], cancers: ["cll"], drugs: ["venetoclax", "obinutuzumab", "fludarabine", "cyclophosphamide", "rituximab", "bendamustine"],
  analysisTiming: { dataCutoff: "2024-03-19", medianFollowUpMonths: 31.6 },
  sampleFlow: [{ stage: "Randomised", n: 166 }, { stage: "Evaluable for safety", n: 162 }],
  tldr: "After 15 months, more people taking venetoclax and obinutuzumab had so little leukaemia left in their blood that the test could not detect it. It was too early to tell whether they lived longer.",
  summary: "CRISTALLO compared a fixed course of venetoclax and obinutuzumab with either of two chemotherapy regimens given with rituximab. Participants were fit enough for chemotherapy and had previously untreated chronic lymphocytic leukaemia without a deletion of 17p or a TP53 mutation. The primary test used sequencing to look for fewer than one leukaemia cell in 10,000 white blood cells.",
  findings: ["At month 15, 81.3% met the blood test threshold with venetoclax and obinutuzumab compared with 54.7% with chemoimmunotherapy.", "At the first interim analysis, 7 of 80 and 13 of 86 people respectively had progression or died.", "The researchers reported no clinical tumour lysis syndrome."],
  whatItMeans: "The antibody and venetoclax cleared more detectable leukaemia from the blood. Longer follow-up will show whether that translates into more time without the disease getting worse.",
  caveats: ["The primary outcome was a laboratory measure. The interim progression result was inconclusive, so the testing plan also precluded confirmatory claims about residual disease at the end of treatment.", "The abstract describes the randomised groups as treated. The safety table covers 77 and 85 people."],
});

const npc = article("41791006", "PMC13075787", "10.1200/JCO-25-02111", ["NCT03700476", "NCT03427827"], {
  id: "paper-continuum-dipper-metabolic-subtypes-huang-jco-2026",
  name: "Development of a Classifier for Metabolic Subtypes of Nasopharyngeal Carcinoma to Guide Personalized Immunotherapy Strategies: Biomarker Analysis of the Phase III CONTINUUM and DIPPER Trials",
  journal: "Journal of Clinical Oncology", authors: "Huang SW, Liang YL, Tao YL, et al.", participants: 407,
  trials: ["continuum", "dipper"], cancers: ["nasopharyngeal", "locoregionally-advanced-nasopharyngeal-carcinoma"],
  studyRole: "biomarker-substudy",
  cohorts: [{ name: "CONTINUUM", role: "discovery", n: 187 }, { name: "DIPPER", role: "validation", n: 220 }],
  tldr: "Researchers found a pattern in tumour samples that may help identify whose nasopharyngeal cancer is less likely to return after immunotherapy. The test still needs further study.",
  summary: "The researchers used tumour RNA from CONTINUUM to identify three metabolic subtypes and tested the classifier in DIPPER. They compared the time to relapse or death with and without an immune checkpoint inhibitor. CONTINUUM gave immunotherapy alongside chemoradiotherapy, while DIPPER gave it afterwards.",
  findings: ["In the first subtype, three-year event-free survival with and without immunotherapy was 90.2% and 69.6% in CONTINUUM and 92.5% and 74.3% in DIPPER.", "The pooled analysis found evidence that the treatment effect varied by subtype."],
  whatItMeans: "The same subtype stood out in a separate trial, which makes the finding worth testing in a study that uses the classifier to guide care.",
  caveats: ["Only participants with suitable samples contributed. The trials did not assign treatment based on the classifier, and the smaller groups cannot rule out benefit."],
});

const lung = article("41818162", "PMC12981368", "10.3322/caac.70071", ["NCT04500717"], {
  id: "paper-across2-aumolertinib-duan-ca-2026",
  name: "Aumolertinib with carboplatin–pemetrexed versus aumolertinib for nonsmall cell lung cancer with EGFR and concomitant tumor suppressor genes (ACROSS2): An open-label, multicenter, randomized phase 3 study",
  journal: "CA: A Cancer Journal for Clinicians", authors: "Duan JC, Zhong J, Sun BY, et al.", participants: 126,
  trials: ["across2"], cancers: ["nsclc"], drugs: ["aumolertinib", "carboplatin", "pemetrexed"],
  analysisTiming: { dataCutoff: "2025-08-08", medianFollowUpMonths: 25.3, population: "Progression-free survival" },
  sampleFlow: [{ stage: "Screened", n: 234 }, { stage: "Randomised", n: 126 }, { stage: "Received treatment", n: 118, excluded: [{ reason: "Did not start combination treatment", n: 8 }] }],
  tldr: "Adding chemotherapy to aumolertinib delayed lung cancer growth in people whose tumours had changes in both EGFR and a tumour suppressor gene. Too few people had died to know whether they lived longer.",
  summary: "ACROSS2 tested first treatment for locally advanced or metastatic non-small cell lung cancer in China. Investigators assessed progression in everyone assigned to aumolertinib with or without carboplatin and pemetrexed. Eight people assigned chemotherapy never started treatment.",
  findings: ["Median time to progression or death was 19.78 months with chemotherapy and 16.53 months without it.", "Among treated participants, 25.9% and 17.2% respectively had an adverse event of grade 3 or higher."],
  whatItMeans: "For this particular combination of gene changes, the delay in progression came with more severe side effects. The trial cannot yet tell us whether adding chemotherapy extends life.",
  caveats: ["The trial was open label. Only 4% had died at analysis, and the small genetic subgroups cannot establish which mutations change the effect.", "The text and safety table give different rates for anaemia with combination treatment. The table reports 30 of 54."],
});

const gastric = article("41819560", "PMC12980530", "10.1136/bmj-2025-086115", ["NCT03813784"], {
  id: "paper-camrelizumab-capox-maintenance-peng-bmj-2026",
  name: "Camrelizumab plus CAPOX with camrelizumab based maintenance versus CAPOX alone as initial treatment for gastric or gastro-oesophageal junction adenocarcinoma: randomised phase 3 trial",
  journal: "BMJ", authors: "Peng Z, Zhang Y, Xu H, et al.", participants: 885,
  trials: ["shr-1210-iii-311"], cancers: ["gastric"], drugs: ["camrelizumab", "capecitabine", "oxaliplatin", "rivoceranib"],
  analysisTiming: { dataCutoff: "2023-06-07", arms: [{ name: "Camrelizumab plus CAPOX then camrelizumab plus apatinib", medianFollowUpMonths: 13.5 }, { name: "CAPOX", medianFollowUpMonths: 12.1 }, { name: "Camrelizumab plus CAPOX then camrelizumab", medianFollowUpMonths: 13.7 }] },
  sampleFlow: [{ stage: "Randomised", n: 885 }, { stage: "Received at least one dose and entered the analysis", n: 878 }],
  tldr: "Median survival for people with advanced stomach or junction cancer was longer with camrelizumab and chemotherapy followed by camrelizumab and apatinib than with chemotherapy alone. Severe side effects were more common.",
  summary: "The trial enrolled people with untreated advanced HER2-negative cancer of the stomach or the junction with the oesophagus. Chemotherapy consisted of capecitabine and oxaliplatin (CAPOX). The researchers tested overall survival first in people with a PD-L1 combined positive score above one, then in everyone who received treatment.",
  findings: ["Median overall survival with camrelizumab plus CAPOX followed by camrelizumab and apatinib was 13.5 months, compared with 12.1 months with CAPOX alone.", "Grade 3 or higher treatment-related side effects affected 67.9% and 45.3% respectively."],
  whatItMeans: "The trial compared a whole treatment sequence with chemotherapy alone. It leaves open how much apatinib contributed to the result.",
  caveats: ["The trial added a group receiving camrelizumab alone as maintenance partway through enrolment. Exploratory comparisons did not establish whether adding apatinib improved survival.", "The analysis excluded people who never started treatment."],
});

export const papersPool487 = [cll, npc, lung, gastric];

function trial(paper: PaperInput, nct: string, name: string, setting: string, sponsor: string, started: string, startedType: "actual" | "estimated"): TrialInput {
  return {
    kind: "trial", id: paper.trials![0], name, nct, phase: "3", status: "positive", yearReported: 2026,
    sponsor, setting, started, startedType, asOf, enrolled: paper.participants, cancers: paper.cancers, drugs: paper.drugs,
    tldr: paper.tldr, summary: paper.summary, result: paper.findings![0], keyPapers: [paper.id],
    links: [registry(nct), { label: paper.journal, url: `https://doi.org/${paper.doi}` }],
  };
}

export const trialsPool487: TrialInput[] = [
  trial(cll, "NCT04285567", "CRISTALLO", "First treatment for fit adults with chronic lymphocytic leukaemia without del(17p) or TP53 mutation", "Hoffmann-La Roche", "2020-05-28", "actual"),
  {
    ...trial(lung, "NCT04500717", "ACROSS2", "First treatment for advanced non-small cell lung cancer with EGFR and tumour suppressor gene mutations", "Cancer Institute and Hospital, Chinese Academy of Medical Sciences", "2020-10", "estimated"),
    enrolledBasis: "randomised", enrolledNote: "The registry estimates 460 participants. The primary report counts 126 people randomised.",
  },
  trial(gastric, "NCT03813784", "SHR-1210-III-311", "First treatment for unresectable advanced HER2-negative gastric or gastro-oesophageal junction adenocarcinoma", "Jiangsu HengRui Medicine Co., Ltd.", "2019-03-07", "actual"),
];
