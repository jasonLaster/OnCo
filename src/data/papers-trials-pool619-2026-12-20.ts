import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-20";

function sources(
  pmid: string,
  pmcid: string,
  doi: string,
  nct: string,
  year: number,
  relation: "primary-study" | "parent-trial" = "primary-study",
) {
  const url = "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/";
  const registry = "https://clinicaltrials.gov/study/" + nct;
  return {
    asOf,
    pmid,
    doi,
    year,
    reading: { version: "published" as const, source: "PubMed Central", pmcid, url, accessed: asOf },
    registrations: [{ registry: "ClinicalTrials.gov", id: nct, url: registry, relation }],
    links: [
      { label: "Full text (PMC)", url },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/" },
      { label: "Journal article", url: "https://doi.org/" + doi },
      { label: "ClinicalTrials.gov " + nct, url: registry },
    ],
  };
}

const rationale301Sources = sources("37796513", "PMC10557031", "10.1001/jamaoncol.2023.4003", "NCT03412773", 2023, "primary-study");
const dfci05043Sources = sources("37801315", "PMC10559177", "10.1001/jamanetworkopen.2023.36390", "NCT00116142", 2023, "parent-trial");
const impower010AssaySources = sources("37903590", "PMC10619123", "10.1136/jitc-2023-007047", "NCT02486718", 2023, "parent-trial");
const philaPrimarySources = sources("37907210", "PMC10616786", "10.1136/bmj-2023-076065", "NCT03863223", 2023, "primary-study");

export const trialsPool619: TrialInput[] = [
  {
    kind: "trial",
    asOf,
    id: "dfci-05-043",
    name: "DFCI 05-043",
    nct: "NCT00116142",
    phase: "3",
    status: "completed",
    started: "2005-09-21",
    startedType: "actual",
    enrolled: 350,
    enrolledBasis: "randomised",
    sponsor: "Dana-Farber Cancer Institute",
    allocation: {
      method: "randomized",
      ratio: "1:1",
      masking: "open-label",
    },
    setting: "Nonmetastatic unfavorable-risk prostate cancer (clinical stage T1b to T4N0M0): six months of androgen deprivation therapy and external-beam radiation therapy with or without ten cycles of docetaxel",
    tldr: "This phase 3 trial randomly assigned 350 men with nonmetastatic unfavorable-risk prostate cancer to hormone suppression and radiotherapy with or without docetaxel. A secondary analysis identified baseline clinical factors linked to early biochemical recurrence.",
    summary: "DFCI 05-043 enrolled 350 men with nonmetastatic unfavorable-risk prostate cancer across academic and community centres in the United States, Australia, and New Zealand between September 2005 and January 2015. Participants were randomly assigned 1:1 to six months of androgen deprivation therapy plus 73.7 Gy radiotherapy alone or with ten cycles of docetaxel. The 2023 JAMA Network Open secondary analysis evaluated baseline clinical predictors of time to prostate-specific antigen failure across the 350-patient cohort.",
    cancers: ["prostate", "prostate-high-risk", "prostate-intermediate-risk"],
    drugs: ["docetaxel"],
    yearReported: 2021,
    result: "Primary endpoint overall survival was negative: 89 deaths (44 versus 45), hazard ratio 0.99 (95% CI 0.65 to 1.51; P = 0.98), ten-year OS 72% versus 74%.",
    keyPapers: [
      "paper-sayan-dfci-05-043-psa-failure-jama-netw-open-2023",
      "paper-damico-adt-rt-docetaxel-prostate-2021",
    ],
    links: [
      { label: "ClinicalTrials.gov NCT00116142", url: "https://clinicaltrials.gov/study/NCT00116142" },
      { label: "Primary overall survival report (J Clin Oncol 2021)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8425842/" },
      { label: "Secondary PSA failure analysis, JAMA Network Open", url: "https://doi.org/10.1001/jamanetworkopen.2023.36390" },
    ],
    arms: [
      {
        name: "ADT + RT + docetaxel",
        role: "experimental",
        description: "Six months of androgen deprivation therapy plus external beam radiotherapy (73.7 Gy) plus 10 cycles of docetaxel (three cycles at 60 mg/m2 every 3 weeks before RT and seven weekly cycles at 20 mg/m2 during RT).",
        n: 175,
      },
      {
        name: "ADT + RT",
        role: "active-comparator",
        description: "Six months of androgen deprivation therapy plus external beam radiotherapy (73.7 Gy).",
        n: 175,
      },
    ],
  },
];

export const papersPool619: PaperInput[] = [
  {
    kind: "paper",
    id: "paper-qin-rationale-301-jama-oncol-2023",
    name: "Tislelizumab vs Sorafenib as First-Line Treatment for Unresectable Hepatocellular Carcinoma: A Phase 3 Randomized Clinical Trial",
    authors: "Qin S, Kudo M, Meyer T, et al.",
    journal: "JAMA Oncology",
    paperType: "rct",
    studyRole: "primary-report",
    ...rationale301Sources,
    trials: ["rationale-301"],
    cancers: ["hcc"],
    drugs: ["tislelizumab", "sorafenib"],
    analysisTiming: { dataCutoff: "2022-07-11" },
    tldr: "In the phase 3 RATIONALE-301 trial in first-line unresectable liver cancer, single-agent tislelizumab met non-inferiority for overall survival against sorafenib without proving superiority, produced more responses, and caused fewer severe treatment-related side effects.",
    summary: "RATIONALE-301 randomly assigned 674 systemic therapy-naive adults with unresectable hepatocellular carcinoma (BCLC stage B or C, Child-Pugh class A, ECOG performance status 0 to 1) to tislelizumab 200 mg intravenously every three weeks (342 patients) or sorafenib 400 mg orally twice daily (332 patients). At the July 11, 2022 data cutoff with a minimum follow-up of 33 months, 242 patients in the tislelizumab arm and 255 in the sorafenib arm had died.",
    findings: [
      "Primary overall survival non-inferiority was met: median overall survival was 15.9 months (95% confidence interval 13.2 to 19.7) with tislelizumab versus 14.1 months (12.6 to 17.4) with sorafenib, hazard ratio 0.85 (95.003% confidence interval 0.71 to 1.02; non-inferiority margin upper limit below 1.08). Superiority was not met (one-sided P = 0.04 against a prespecified threshold of 0.0223).",
      "Median progression-free survival by blinded independent review committee was 2.1 months with tislelizumab versus 3.4 months with sorafenib (hazard ratio 1.11, 95% confidence interval 0.92 to 1.33).",
      "Confirmed objective response rate by blinded independent review committee was 14.3% (49 of 342) with tislelizumab versus 5.4% (18 of 332) with sorafenib, with median duration of response 36.1 versus 11.0 months.",
      "Grade 3 or higher treatment-related adverse events occurred in 75 of 338 patients (22.2%) with tislelizumab and 173 of 324 (53.4%) with sorafenib; treatment-related discontinuations occurred in 21 (6.2%) versus 33 (10.2%).",
    ],
    whatItMeans: "Single-agent tislelizumab offers an immunotherapy option for first-line unresectable hepatocellular carcinoma with non-inferior overall survival and fewer severe treatment-related toxicities than sorafenib, though it did not establish superiority and was not compared directly against modern combination standards such as atezolizumab plus bevacizumab.",
    caveats: [
      "The trial was open label, and 26.2% of patients in the sorafenib arm received post-study immunotherapy versus 9.6% in the tislelizumab arm, which may have affected overall survival.",
      "Because overall survival superiority was not met, sequential formal testing did not establish statistical superiority for secondary endpoints.",
      "The subgroup forest plot (eFigure 2 in Supplement 1) is an image without a verifiable text layer, and its caption states all subgroups were predefined whereas the main text describes them as nonprespecified.",
    ],
  },
  {
    kind: "paper",
    id: "paper-sayan-dfci-05-043-psa-failure-jama-netw-open-2023",
    name: "Risk of Short-Term Prostate-Specific Antigen Recurrence and Failure in Patients With Prostate Cancer: A Secondary Analysis of a Randomized Clinical Trial",
    authors: "Sayan M, Huang J, Xie W, et al.",
    journal: "JAMA Network Open",
    paperType: "rct",
    studyRole: "secondary-analysis",
    ...dfci05043Sources,
    trials: ["dfci-05-043"],
    cancers: ["prostate"],
    drugs: ["docetaxel"],
    tldr: "In a secondary analysis of 350 men with nonmetastatic unfavorable-risk prostate cancer treated with hormone suppression and radiotherapy, younger age, baseline prostate-specific antigen of 10 ng/mL or higher, and biopsy Gleason score 8 to 10 identified a high-risk group with much higher early biochemical recurrence.",
    summary: "This secondary prognostic analysis of the DFCI 05-043 phase 3 randomised trial evaluated 350 men with nonmetastatic unfavorable-risk prostate cancer treated with six months of androgen deprivation therapy and external-beam radiotherapy with or without docetaxel. After a median follow-up of 10.2 years (interquartile range 8.0 to 11.4 years), the authors used Fine and Gray competing-risks regression stratified by region and randomisation arm to identify baseline predictors of time to prostate-specific antigen failure.",
    findings: [
      "In multivariable competing-risks regression, baseline PSA 10 to 20 ng/mL (subdistribution hazard ratio 1.98, 95% confidence interval 1.28 to 3.07; P = 0.002), baseline PSA above 20 ng/mL (3.44, 2.25 to 5.26; P < 0.001), and biopsy Gleason score 8 to 10 (2.55, 1.63 to 3.99; P < 0.001) were associated with shorter time to PSA failure, whereas older age per five-year increment was associated with lower risk (0.82, 0.72 to 0.93; P = 0.002).",
      "A composite high-risk category (age younger than 70 years, PSA 10 ng/mL or higher, and Gleason score 8 to 10; 72 of 350 men) was associated with shorter time to PSA failure (subdistribution hazard ratio 2.69, 95% confidence interval 1.84 to 3.93; P < 0.001).",
      "Five-year cumulative incidence of PSA failure was 60.5% (95% confidence interval 47.6% to 71.2%) in the high-risk category versus 29.0% (23.6% to 34.5%) in the low-risk category (Gray test P < 0.001); three-year cumulative incidence in the high-risk category was 43.8% (31.8% to 55.2%).",
    ],
    whatItMeans: "These prognostic factors can help select men with nonmetastatic unfavorable-risk prostate cancer for future treatment-escalation trials, but this secondary analysis does not compare randomised treatment arms or test whether intensifying therapy improves survival.",
    caveats: [
      "This is a secondary, hypothesis-generating prognostic analysis derived and evaluated within the same 350-patient trial cohort without external validation.",
      "The cohort was predominantly White (77.4%) with ECOG performance status 0 (94.3%) and treated with six months of androgen deprivation therapy plus radiotherapy, limiting generalisability to other regimens or postoperative settings.",
      "Table 2 contains a journal printing error that lists 10-20 as the reference category for baseline PSA instead of 4 to <10 ng/mL (as defined in Methods and Supplement 1 eTable 2).",
    ],
  },
  {
    kind: "paper",
    id: "paper-zhou-impower010-sp263-22c3-jitc-2023",
    name: "Comparison of SP263 and 22C3 immunohistochemistry PD-L1 assays for clinical efficacy of adjuvant atezolizumab in non-small cell lung cancer: results from the randomized phase III IMpower010 trial",
    authors: "Zhou C, Srivastava MK, Xu H, et al.",
    journal: "Journal for Immunotherapy of Cancer",
    paperType: "rct",
    studyRole: "secondary-analysis",
    ...impower010AssaySources,
    trials: ["nct02486718"],
    cancers: ["nsclc"],
    drugs: ["atezolizumab"],
    analysisTiming: { dataCutoff: "2021-01-21" },
    tldr: "In a retrospective biomarker analysis of stage II to IIIA resected non-small-cell lung cancer from IMpower010, the SP263 and 22C3 PD-L1 assays agreed on 82.6% of tumours at the 1% cutoff and 91.8% at the 50% cutoff, and showed similar disease-free survival hazard ratios for adjuvant atezolizumab.",
    summary: "This retrospective biomarker analysis of the phase 3 IMpower010 trial compared VENTANA SP263 and Dako 22C3 immunohistochemistry PD-L1 assays among 882 patients with completely resected stage II to IIIA non-small-cell lung cancer after adjuvant platinum-based chemotherapy. In total, 527 patients were evaluable by 22C3 (22C3-BEP), 524 by both 22C3 and SP263 (combined-BEP), and 335 by SP263 only (non-22C3-BEP), at the January 21, 2021 data cutoff.",
    findings: [
      "In the stage II to IIIA combined biomarker-evaluable population (524 patients), overall concordance between SP263 and 22C3 was 82.6% (433 of 524) at the PD-L1 1% or higher cutoff and 91.8% (481 of 524) at the 50% or higher cutoff.",
      "For PD-L1 1% or higher, unstratified disease-free survival hazard ratios for adjuvant atezolizumab versus best supportive care were 0.58 (95% confidence interval 0.40 to 0.85) with SP263 (272 patients) and 0.65 (0.45 to 0.95) with 22C3 (306 patients).",
      "For PD-L1 50% or higher, unstratified disease-free survival hazard ratios were 0.27 (95% confidence interval 0.14 to 0.53) with SP263 (128 patients) and 0.31 (0.16 to 0.60) with 22C3 (123 patients).",
    ],
    notes: [
      "Unstratified disease-free survival hazard ratios were 0.94 (95% confidence interval 0.58 to 1.54) for SP263 TC 1% to 49% versus 1.03 (0.64 to 1.66) for 22C3 TPS 1% to 49%, and 0.97 (0.67 to 1.40) for SP263 TC below 1% versus 0.85 (0.58 to 1.24) for 22C3 TPS below 1%. In the non-22C3-BEP (335 patients), SP263 hazard ratios were 0.76 (0.49 to 1.16) for TC 1% or higher and 0.71 (0.37 to 1.37) for TC 50% or higher.",
    ],
    whatItMeans: "Both SP263 and 22C3 identify largely overlapping PD-L1 subgroups with comparable exploratory disease-free survival estimates in early-stage resected non-small-cell lung cancer.",
    caveats: [
      "This was a retrospective exploratory subgroup analysis using unstratified and unadjusted Cox models at the January 21, 2021 interim cutoff.",
      "The 22C3 biomarker-evaluable population excluded the China cohort because the regulatory exploratory application was not in place at the time of testing, and 20 patients were non-evaluable by both assays.",
      "This manuscript does not state the disease-free survival time origin or overall survival follow-up duration, and supplementary files could not be fetched from Europe PMC (HTTP 503).",
    ],
  },
  {
    kind: "paper",
    id: "paper-ma-phila-primary-bmj-2023",
    name: "Pyrotinib versus placebo in combination with trastuzumab and docetaxel as first line treatment in patients with HER2 positive metastatic breast cancer (PHILA): randomised, double blind, multicentre, phase 3 trial",
    authors: "Ma F, Yan M, Li W, et al.",
    journal: "BMJ",
    paperType: "rct",
    studyRole: "primary-report",
    ...philaPrimarySources,
    links: [
      ...philaPrimarySources.links,
      { label: "BMJ Erratum (author affiliation, PMID 37973164)", url: "https://doi.org/10.1136/bmj.p2665" },
    ],
    trials: ["phila"],
    cancers: ["breast-her2-positive"],
    drugs: ["pyrotinib", "trastuzumab", "docetaxel"],
    analysisTiming: { dataCutoff: "2022-05-25", medianFollowUpMonths: 15.5 },
    tldr: "At the prespecified interim analysis of the phase 3 PHILA trial in untreated HER2-positive metastatic breast cancer, adding pyrotinib to trastuzumab and docetaxel extended progression-free survival while increasing grade 3 or higher treatment-related adverse events, notably diarrhoea.",
    summary: "PHILA was a randomised, double-blind, placebo-controlled phase 3 trial across 40 centres in China enrolling 590 women with untreated HER2-positive metastatic breast cancer without central nervous system metastases. Patients received oral pyrotinib (297) or placebo (293) with intravenous trastuzumab and docetaxel. At the prespecified interim analysis (data cutoff May 25, 2022; median follow-up 15.5 months; 277 progression-free survival events), the efficacy boundary was crossed.",
    findings: [
      "Investigator-assessed median progression-free survival was 24.3 months (95% confidence interval 19.1 to 33.0) with pyrotinib versus 10.4 months (9.3 to 12.3) with placebo (hazard ratio 0.41, 95% confidence interval 0.32 to 0.53; stratified one-sided P < 0.001; prespecified interim alpha 0.0064). Independent review committee progression-free survival was 33.0 versus 10.4 months (hazard ratio 0.35, 0.27 to 0.46; one-sided P < 0.001).",
      "Objective response rate was 83% (246 of 297) versus 71% (207 of 293) by investigator assessment and 88% (262 of 297) versus 73% (213 of 293) by independent review committee (both stratified one-sided P < 0.001).",
      "Overall survival was immature at interim cutoff, with 30 deaths (10%) in the pyrotinib group and 31 (11%) in the placebo group.",
      "Grade 3 or higher treatment-related adverse events occurred in 267 of 297 patients (90%) with pyrotinib and 224 of 293 (76%) with placebo, including grade 3 diarrhoea in 138 (46%) versus 9 (3%); no treatment-related deaths occurred with pyrotinib and 1 occurred with placebo.",
    ],
    whatItMeans: "This primary interim report established progression-free survival superiority for pyrotinib plus trastuzumab and docetaxel over trastuzumab and docetaxel alone. Its interim investigator progression-free survival, response, and safety cuts are superseded by the 2026 long-term PHILA follow-up report (PMID 41839514).",
    caveats: [
      "The control group received trastuzumab and docetaxel without pertuzumab, only 15% had prior neoadjuvant or adjuvant trastuzumab, HER2 status was not centrally confirmed, and women with central nervous system metastases were excluded.",
      "Investigator-assessed progression-free survival, objective response, deaths, and main safety counts from this May 2022 interim cut are superseded by the later 2026 PHILA follow-up report (PMID 41839514).",
      "A BMJ erratum published on 16 November 2023 (PMID 37973164, DOI 10.1136/bmj.p2665) corrected an affiliation error for author Tao Sun and did not alter study results.",
    ],
  },
];
