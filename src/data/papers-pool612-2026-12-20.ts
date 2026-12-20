import type { PaperInput } from "@/lib/schema";

function source(pmcid: string, doi: string) {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  const asOf = "2026-12-20";
  return {
    asOf,
    doi,
    reading: { version: "published" as const, source: "PubMed Central", pmcid, url, accessed: asOf },
    links: [
      { label: "Full text", url },
      { label: "Journal article", url: `https://doi.org/${doi}` },
    ],
  };
}

export const papersPool612: PaperInput[] = [
  {
    kind: "paper",
    id: "paper-zhou-astris-china-osimertinib-2023",
    name: "Real-world evidence of osimertinib in Chinese patients with EGFR T790M-positive non-small-cell lung cancer (ASTRIS Chinese subgroup)",
    ...source("PMC10423102", "10.1007/s00432-023-04923-8"),
    authors: "Zhou Q, Zhang HL, Jiang LY, Shi YK, et al.",
    journal: "Journal of Cancer Research and Clinical Oncology",
    year: 2023,
    pmid: "37316692",
    paperType: "nonrandomized-trial",
    studyRole: "secondary-analysis",
    cancers: ["nsclc"],
    drugs: ["osimertinib"],
    participants: 1350,
    registrations: [
      {
        registry: "ClinicalTrials.gov",
        id: "NCT02474355",
        relation: "primary-study",
        statedIn: "abstract",
        url: "https://clinicaltrials.gov/study/NCT02474355",
      },
    ],
    cohorts: [
      { name: "ASTRIS Chinese full analysis set (EGFR T790M-positive advanced NSCLC treated with osimertinib)", role: "study-cohort", n: 1350 },
      { name: "Response evaluable set with at least one documented investigator response assessment", role: "study-cohort", n: 1322 },
      { name: "T790M-positive by tissue testing", role: "study-cohort", n: 783 },
      { name: "T790M-positive by plasma testing", role: "study-cohort", n: 567 },
      { name: "Patients with central nervous system metastases at baseline", role: "study-cohort", n: 341 },
      { name: "Patients without central nervous system metastases at baseline", role: "study-cohort", n: 433 },
    ],
    tldr: "In the Chinese subgroup of the open-label, single-arm ASTRIS real-world study (1,350 patients with EGFR T790M-positive advanced non-small-cell lung cancer after prior EGFR inhibitor therapy), once-daily osimertinib achieved a 55.7% investigator-assessed response rate and a median progression-free survival of 11.7 months, with grade 3 or higher protocol-defined adverse events in 22.8%.",
    summary: "Zhou and colleagues reported the Chinese subgroup of ASTRIS (NCT02474355), an open-label, single-arm, multinational real-world study of oral osimertinib 80 mg once daily in adults with stage IIIB or IV EGFR T790M-positive non-small-cell lung cancer who had received prior EGFR tyrosine kinase inhibitor therapy. Between September 2016 and September 2017, 1,350 Chinese patients received at least one dose of osimertinib; 783 (58%) had T790M detected on tissue and 567 (42%) on blood plasma, and 341 (25.3%) had baseline brain or leptomeningeal metastases while 576 (42.7%) had no baseline brain scan. Because 349 patients (25.9%) transitioned to commercial osimertinib after national reimbursement and were censored at transition, follow-up was incomplete and overall survival data were too immature to report.",
    findings: [
      "Among 1,350 patients in the full analysis set, 1,059 (78.4%) had disease progression or death, with a median progression-free survival of 11.7 months (95% confidence interval 11.1 to 12.5). Median progression-free survival was 13.1 months (95% confidence interval 12.5 to 13.8) with tissue testing versus 10.0 months (95% confidence interval 9.5 to 11.0) with plasma testing, and 11.0 months (95% confidence interval 9.7 to 12.4) with baseline central nervous system metastases versus 12.5 months (95% confidence interval 10.7 to 13.8) without.",
      "Among 1,322 response-evaluable patients, 736 (55.7%, 95% confidence interval 52.9 to 58.4) had an investigator-assessed response. Response rates were 60.4% (95% confidence interval 56.9 to 63.9) with tissue testing, 48.9% (95% confidence interval 44.6 to 53.2) with plasma testing, 58.2% (95% confidence interval 52.7 to 63.6) with baseline central nervous system metastases, and 57.9% (95% confidence interval 53.0 to 62.6) without.",
      "Median time to treatment discontinuation was 13.9 months (95% confidence interval 13.1 to 15.2) after censoring 349 patients (25.9%) who transitioned to commercial osimertinib; 1,001 patients (74.1%) discontinued, chiefly for disease progression (695 of 1,001, 69.4%).",
      "Protocol-defined adverse events occurred in 389 of 1,350 patients (28.8%), grade 3 or higher adverse events in 308 (22.8%), serious adverse events in 297 (22.0%; 52 [3.9%] possibly treatment-related), discontinuations due to adverse events in 95 (7.0%), and deaths due to adverse events in 92 (6.8%; 14 [1.0%] possibly treatment-related). Interstitial lung disease or pneumonitis-like events occurred in 3 patients (0.2%) and QTc prolongation events in 59 patients (4.4%).",
    ],
    whatItMeans: "In routine clinical practice in China, osimertinib produced response and progression-free survival outcomes consistent with the global ASTRIS cohort and randomised AURA3 data, including in patients with asymptomatic or stable brain metastases. However, the single-arm design, selective collection of protocol-defined adverse events, censoring of patients who switched to commercial drug, and unmatured overall survival limit causal inference.",
    caveats: [
      "Open-label, single-arm real-world subgroup analysis with no concurrent comparator arm and investigator-assessed responses per institutional standards.",
      "Overall survival data in Chinese patients were of low maturity and were not reported; 349 patients (25.9%) were censored upon transitioning to commercial osimertinib after national reimbursement, leaving follow-up incomplete.",
      "Safety collection was restricted to protocol-defined adverse events (serious adverse events, events leading to dose modification, discontinuation or death, and interstitial lung disease or QTc prolongation events), so lower-grade adverse events were not captured.",
      "Baseline brain imaging was not performed in 576 of 1,350 patients (42.7%), and time origins for progression-free survival and time to treatment discontinuation were not explicitly stated.",
    ],
  },
  {
    kind: "paper",
    id: "paper-fallon-tanezumab-bone-metastasis-pain-2023",
    name: "Randomised placebo-controlled phase 3 trial of tanezumab in patients with cancer pain due to bone metastasis",
    ...source("PMC10712717", "10.1093/oncolo/oyad188"),
    authors: "Fallon M, Sopata M, Dragon E, Brown MT, et al.",
    journal: "The Oncologist",
    year: 2023,
    pmid: "37343145",
    paperType: "rct",
    studyRole: "primary-report",
    cancers: ["metastatic-cancer"],
    participants: 156,
    registrations: [
      {
        registry: "ClinicalTrials.gov",
        id: "NCT02609828",
        relation: "primary-study",
        statedIn: "abstract",
        url: "https://clinicaltrials.gov/study/NCT02609828",
      },
    ],
    cohorts: [
      { name: "Randomised participants across 15 countries (cancer pain due to bone metastasis on background opioids)", role: "study-cohort", n: 156 },
      { name: "Safety population (received at least one dose across placebo, tanezumab 10 mg, 10/20 mg, and 20 mg)", role: "study-cohort", n: 155 },
      { name: "Modified intent-to-treat efficacy population (placebo n = 73, tanezumab 20 mg n = 72)", role: "study-cohort", n: 145 },
    ],
    tldr: "In a double-blind phase 3 randomised trial of 145 patients with cancer pain due to bone metastasis receiving background opioids, subcutaneous tanezumab 20 mg every 8 weeks reduced daily average pain intensity at week 8 more than placebo (least squares mean difference minus 0.78 on a 0 to 10 scale, P = 0.0381), though differences did not persist beyond week 8 and pathologic fractures occurred in 2 of 72 tanezumab patients.",
    summary: "Fallon and colleagues conducted a phase 3, randomised, double-blind, placebo-controlled trial (NCT02609828) across 15 countries evaluating subcutaneous tanezumab 20 mg every 8 weeks for 24 weeks (followed by 24 weeks of safety follow-up) versus placebo in adults with moderate-to-severe cancer pain predominantly due to bone metastasis (including breast, prostate, lung, and other solid tumours or multiple myeloma) receiving optimised background opioid therapy. An initial tanezumab 10 mg arm was discontinued by protocol amendment (9 patients received 10 mg and 1 switched from 10 to 20 mg), leaving 73 placebo and 72 tanezumab 20 mg patients in the modified intent-to-treat efficacy population. The primary endpoint was change from baseline to week 8 in daily average pain at the index bone metastasis site on a 0 to 10 numeric rating scale.",
    findings: [
      "Tanezumab 20 mg met the primary endpoint at week 8: least squares mean change in daily average pain was minus 2.03 (standard error 0.35) with tanezumab 20 mg (n = 72) versus minus 1.25 (standard error 0.35) with placebo (n = 73), a difference of minus 0.78 (95% confidence interval minus 1.52 to minus 0.04; two-sided P = 0.0381 against an interim-adjusted alpha of 0.0478). Average pain differences were not statistically significant beyond week 8.",
      "At week 8, more patients achieved at least 50% improvement with tanezumab 20 mg than placebo for daily average pain (25.4% versus 12.3%; odds ratio 2.55, 95% confidence interval 1.04 to 6.22, P = 0.0405) and daily worst pain (22.5% versus 9.6%; odds ratio 2.69, 95% confidence interval 1.02 to 7.12, P = 0.0457). At week 24, at least 30% worst-pain improvement favoured tanezumab 20 mg (odds ratio 2.99, 95% confidence interval 1.33 to 6.76, P = 0.0083). Patient global assessment and background opioid consumption did not differ significantly between groups.",
      "During the 24-week treatment period, treatment-emergent adverse events occurred in 53 of 72 (73.6%) patients on tanezumab 20 mg versus 50 of 73 (68.5%) on placebo, severe events in 30 (41.7%) versus 24 (32.9%), serious events in 29 (40.3%) versus 22 (30.1%), and treatment discontinuations due to adverse events in 4 (5.6%) versus 5 (6.8%). Through end of study (Supplemental Table 3), severe events occurred in 38 of 72 (52.8%) versus 31 of 73 (42.5%) and serious events in 39 of 72 (54.2%) versus 28 of 73 (38.4%).",
      "Over the full 48-week study period, adjudicated composite joint safety events occurred in 2 of 72 (2.8%) patients on tanezumab 20 mg (both pathologic fractures near pre-existing bone metastases, 1 leading to hip replacement) versus 0 of 73 on placebo; no rapidly progressive osteoarthritis, osteonecrosis, or subchondral insufficiency fracture occurred. Overall, 46 deaths occurred (21 on tanezumab 20 mg, 23 on placebo, 1 on 10 mg, 1 on 10/20 mg), none considered treatment-related.",
    ],
    whatItMeans: "Blocking nerve growth factor with tanezumab 20 mg provided modest short-term reduction in metastatic bone pain at 8 weeks on top of background opioids, without reducing background opioid use or global disease impact. High attrition, unrestricted standard-of-care analgesia after week 8, and joint safety events limit conclusions on long-term benefit and clinical adoption.",
    caveats: [
      "The trial was not designed to evaluate durability beyond week 8; standard-of-care analgesia (excluding NSAIDs and intra-articular corticosteroids) was allowed after week 8 without weekly capture, and only about half of patients completed the 24-week treatment period (49.3% placebo, 50.0% tanezumab 20 mg).",
      "Baseline sex distribution was imbalanced (63.9% male on tanezumab 20 mg versus 46.6% on placebo), and a protocol amendment discontinued the tanezumab 10 mg arm during recruitment.",
      "Table 2 prints tanezumab 20 mg column header N = 72, whereas responder percentages correspond to a denominator of 71 (consistent with Table 1 footnote a, N = 71 for baseline PGA-CP).",
      "Multiple secondary endpoints were tested without reported multiplicity adjustment; only the primary week 8 endpoint used an O'Brien-Fleming alpha-spent threshold (alpha = 0.0478).",
    ],
  },
];
