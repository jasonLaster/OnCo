import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registry = (id: string) => ({ label: "ClinicalTrials.gov " + id, url: "https://clinicaltrials.gov/study/" + id });
const article = (pmcid: string) => ({ label: "Full text at PubMed Central", url: "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/" });

export const trialsPool535: TrialInput[] = [
  {
    id: "bms-986205-nivolumab-hcc", kind: "trial", name: "BMS-986205 and nivolumab as first-line therapy in liver cancer", nct: "NCT03695250", phase: "1/2", status: "historic",
    asOf, sponsor: "Edward Kim", enrolled: 8, cancers: ["hcc"], drugs: ["nivolumab"], keyPapers: ["paper-bms-986205-nivolumab-hcc-phase-1-2"],
    setting: "Untreated unresectable or metastatic hepatocellular carcinoma with Child-Pugh A liver function",
    tldr: "A small trial tested an experimental IDO inhibitor with nivolumab as first treatment for liver cancer. The registry lists it as terminated.",
    summary: "This open-label phase 1 and 2 trial paired the oral IDO inhibitor BMS-986205 with nivolumab. The published report covers the dose-escalation phase in 8 patients. It does not report the planned phase 2 expansion.",
    result: "No dose-limiting toxicities occurred among the 6 patients who could be assessed. One of 8 patients had a partial response.",
    links: [registry("NCT03695250"), article("PMC10891185")],
  },
  {
    id: "agent-arfolitixorin", kind: "trial", name: "AGENT", nct: "NCT03750786", phase: "3", status: "completed",
    asOf, sponsor: "Isofol Medical AB", enrolled: 490, cancers: ["colorectal"], drugs: ["leucovorin", "fluorouracil", "oxaliplatin", "bevacizumab"], keyPapers: ["paper-agent-arfolitixorin-leucovorin"],
    setting: "Previously untreated metastatic colorectal cancer that could not be removed by surgery",
    tldr: "Arfolitixorin did not beat leucovorin for the share of patients whose tumours shrank. Survival and side effects were similar.",
    summary: "This randomised trial added either arfolitixorin or leucovorin to fluorouracil, oxaliplatin and bevacizumab. Independent reviewers who did not know the assignments judged response on scans.",
    result: "Response rates were close in the two arms, so the trial missed its primary goal of showing superiority for arfolitixorin.",
    links: [registry("NCT03750786"), article("PMC10765772")],
  },
  {
    id: "castor", kind: "trial", name: "CASTOR", nct: "NCT02136134", phase: "3", status: "completed",
    asOf, sponsor: "Janssen Research & Development, LLC", enrolled: 498, cancers: ["multiple-myeloma"], drugs: ["daratumumab", "bortezomib", "dexamethasone"], keyPapers: ["paper-castor-pollux-early-late-relapse"],
    setting: "Relapsed or refractory multiple myeloma after at least 1 prior line of therapy",
    tldr: "Adding daratumumab to bortezomib and dexamethasone helped people whose myeloma had come back after earlier treatment.",
    summary: "This open-label trial randomised patients with relapsed or refractory myeloma to bortezomib and dexamethasone with or without daratumumab. A later post hoc paper pooled patients with 1 prior line of therapy from this trial and POLLUX and split them by how soon the myeloma returned.",
    result: "In the pooled post hoc analysis, progression-free survival was longer with daratumumab regimens in both early and late relapse.",
    links: [registry("NCT02136134"), article("PMC10820288")],
  },
  {
    id: "pollux", kind: "trial", name: "POLLUX", nct: "NCT02076009", phase: "3", status: "completed",
    asOf, sponsor: "Janssen Research & Development, LLC", enrolled: 569, cancers: ["multiple-myeloma"], drugs: ["daratumumab", "lenalidomide", "dexamethasone"], keyPapers: ["paper-castor-pollux-early-late-relapse", "paper-dimopoulos-pollux-final-os-jco-2023"],
    setting: "Relapsed or refractory multiple myeloma after at least 1 prior line of therapy",
    tldr: "Adding daratumumab to lenalidomide and dexamethasone helped people whose myeloma had come back after earlier treatment.",
    summary: "This open-label trial randomised patients with relapsed or refractory myeloma to lenalidomide and dexamethasone with or without daratumumab. A later post hoc paper pooled patients with 1 prior line of therapy from this trial and CASTOR and split them by how soon the myeloma returned. At the final overall survival analysis (median follow-up 79.7 months), adding daratumumab improved overall survival despite control patients being offered daratumumab after progression.",
    result: "In the pooled post hoc analysis, progression-free survival was longer with daratumumab regimens in both early and late relapse. At the final overall survival analysis (median follow-up 79.7 months), median overall survival was 67.6 versus 51.8 months (HR 0.73, 95% CI 0.58 to 0.91; P = 0.0044).",
    links: [registry("NCT02076009"), article("PMC10820288"), article("PMC10022849")],
  },
];

function report(pmid: string, pmcid: string, doi: string, trials: string[], ncts: string[]) {
  return {
    kind: "paper", year: 2024, asOf, pmid, doi, trials,
    reading: { version: "published", source: "PubMed Central", pmcid, url: article(pmcid).url, accessed: asOf },
    registrations: ncts.map((id) => ({ id, registry: "ClinicalTrials.gov", url: registry(id).url })),
    links: [article(pmcid), { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/" }, ...ncts.map(registry)],
  } satisfies Partial<PaperInput>;
}

export const papersPool535: PaperInput[] = [
  {
    ...report("38038862", "PMC10891185", "10.1007/s10637-023-01416-w", ["bms-986205-nivolumab-hcc"], ["NCT03695250"]),
    id: "paper-bms-986205-nivolumab-hcc-phase-1-2", name: "BMS-986205 and nivolumab as first-line therapy in liver cancer",
    authors: "Huynh JC, Cho M, et al.", journal: "Investigational New Drugs", paperType: "nonrandomized-trial", studyRole: "primary-report",
    cancers: ["hcc"], drugs: ["nivolumab"], participants: 8,
    tldr: "No dose-limiting side effects appeared in the 6 people who could be assessed, but 2 of 8 had serious side effects, including pancreatitis that stopped treatment. One person's tumour shrank.",
    summary: "This open-label phase 1 and 2 study gave the oral IDO inhibitor BMS-986205 with nivolumab to adults with previously untreated liver cancer. The report covers the dose-escalation phase. Eight patients received the combination and every patient had liver function graded Child-Pugh A.",
    findings: [
      "No dose-limiting toxicities occurred among the 6 patients who could be assessed, and the maximum tolerated dose was not determined.",
      "One of 8 patients had a partial response by RECIST and 3 had stable disease, a disease control rate of 50%. Median progression-free survival was 8.5 weeks and median overall survival was not reached.",
    ],
    whatItMeans: "The combination looked tolerable in a few patients, but 8 patients without a comparison group cannot show whether it works better than standard treatment.",
    caveats: ["The trial had one arm and 8 patients. The report does not describe the planned phase 2 expansion. The paper does not say when progression-free survival or overall survival began.", "Four patients had progressive disease as their best response. ClinicalTrials.gov lists the trial as terminated."],
  },
  {
    ...report("38059497", "PMC10765772", "10.1158/2767-9764.CRC-23-0361", ["agent-arfolitixorin"], ["NCT03750786"]),
    id: "paper-agent-arfolitixorin-leucovorin", name: "Arfolitixorin versus leucovorin with fluorouracil, oxaliplatin and bevacizumab in AGENT",
    authors: "Tabernero J, Yoshino T, et al.", journal: "Cancer Research Communications", paperType: "rct", studyRole: "primary-report",
    cancers: ["colorectal"], drugs: ["leucovorin", "fluorouracil", "oxaliplatin", "bevacizumab"], participants: 490,
    analysisTiming: { dataCutoff: "2022-04-10" },
    tldr: "Arfolitixorin did not raise the share of patients whose tumours shrank compared with leucovorin. The study cannot say whether a different dose would work better.",
    summary: "AGENT randomised 490 patients with previously untreated metastatic colorectal cancer, 245 to each arm, to arfolitixorin or leucovorin with fluorouracil, oxaliplatin and bevacizumab. Independent reviewers judged response on scans. The primary question was whether arfolitixorin gave a higher overall response rate.",
    findings: [
      "Overall response was 48.2% with arfolitixorin and 49.4% with leucovorin, so superiority was not shown.",
      "Median progression-free survival was 12.8 months versus 11.6 months with a hazard ratio of 0.96 (95% confidence interval 0.74 to 1.25). Median overall survival was 23.8 months versus 28.0 months.",
      "Adverse events of grade 3 or higher occurred in 68.7% and 67.2% of treated patients.",
    ],
    whatItMeans: "Arfolitixorin at the dose tested gave no advantage over leucovorin. The authors suggest the dose may have been too low.",
    caveats: ["The primary analysis used a median follow-up of 266 days, which is short for survival. The per-protocol analysis covered fewer than two thirds of randomised patients because of protocol deviations.", "The paper does not state when overall survival is measured from. Survival curves split by gene expression appear only as figures. The methods describe two-sided tests, but the main P values for response, progression-free survival and duration of response are one-sided."],
  },
  {
    ...report("38048391", "PMC10820288", "10.1182/bloodadvances.2023010579", ["castor", "pollux"], ["NCT02136134", "NCT02076009"]),
    id: "paper-castor-pollux-early-late-relapse", name: "Daratumumab after early or late relapse in CASTOR and POLLUX",
    authors: "Spencer A, Moreau P, et al.", journal: "Blood Advances", paperType: "rct", studyRole: "pooled-analysis",
    cancers: ["multiple-myeloma"], drugs: ["daratumumab", "bortezomib", "lenalidomide", "dexamethasone"], participants: 530,
    tldr: "Adding daratumumab helped people with relapsed myeloma whether the cancer returned early or late after their first treatment.",
    summary: "This post hoc analysis pooled patients with 1 prior line of therapy from CASTOR and POLLUX. It split them by whether myeloma returned less than 24 months or 24 months or more after first treatment. In the pooled data, 240 patients had early relapse and 290 had late relapse.",
    findings: [
      "Median progression-free survival with daratumumab versus control was 27.9 versus 10.0 months with early relapse (hazard ratio 0.35) and 51.8 versus 14.4 months with late relapse (hazard ratio 0.35).",
      "Median overall survival was 65.0 versus 38.2 months with early relapse and was not reached versus 67.3 months with late relapse.",
    ],
    whatItMeans: "Patients who relapsed early still did worse than those who relapsed late, but progression-free survival was longer with daratumumab regimens in both groups.",
    caveats: ["The relapse subgroups were defined after the trials and were not randomisation strata. Comparisons within each subgroup keep the original randomised arms but were not powered or corrected for multiple testing.", "No safety data are reported in this paper, and the paper states no starting point for overall survival. Individual-study progression-free survival at the 18-month cutoff is shown only in Kaplan-Meier figures without printed hazard ratios or medians.", "A 2024 erratum corrected table footnotes about which P values came from which test. No result in the tables changed."],
  },
];
