import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-20";

function sources(nct: string, pmcid: string, doi: string, pmid: string) {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  const registry = `https://clinicaltrials.gov/study/${nct}`;
  return {
    doi,
    pmid,
    links: [
      { label: "Full text", url },
      { label: "DOI", url: `https://doi.org/${doi}` },
      { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` },
      { label: "ClinicalTrials.gov", url: registry },
    ],
    reading: { version: "published", source: "PubMed Central", pmcid, url, accessed: asOf },
    registrations: [{ id: nct, registry: "ClinicalTrials.gov", url: registry, relation: "primary-study", statedIn: "methods" }],
  } satisfies Pick<PaperInput, "doi" | "pmid" | "reading" | "registrations" | "links">;
}

const beaconQol = sources("NCT02928224", "PMC9271477", "10.1016/j.esmoop.2022.100477", "35653981");
const tripletePrimary = sources("NCT03231722", "PMC9426812", "10.1200/JCO.22.00839", "35666229");
const keynote590Japan = sources("NCT03189719", "PMC9436840", "10.1007/s10388-022-00920-x", "35668304");
const egofactOvarian = sources("NCT02518191", "PMC9194452", "10.1016/j.breast.2022.05.009", "35691250");

export const trialsPool640: TrialInput[] = [
  {
    id: "egofact",
    kind: "trial",
    name: "EGOFACT",
    phase: "3",
    asOf,
    nct: "NCT02518191",
    links: egofactOvarian.links,
    keyPapers: ["paper-egofact-ovarian-reserve"],
    cancers: ["breast-cancer"],
    arms: [
      { name: "Chemotherapy plus GnRHa", role: "experimental", n: 165, description: "Neoadjuvant or adjuvant chemotherapy with concurrent gonadotropin-releasing hormone analog." },
      { name: "Chemotherapy alone", role: "active-comparator", n: 165, description: "Neoadjuvant or adjuvant chemotherapy without gonadotropin-releasing hormone analog." },
    ],
    setting: "Premenopausal women with operable stage I to III breast cancer receiving neoadjuvant or adjuvant chemotherapy",
    tldr: "EGOFACT tested whether adding a gonadotropin-releasing hormone analog during chemotherapy helps protect ovarian reserve in premenopausal women with early breast cancer.",
    summary: "Researchers randomly assigned premenopausal women with operable stage I to III breast cancer to chemotherapy with or without a gonadotropin-releasing hormone analog and tracked serum anti-Müllerian hormone and premature ovarian insufficiency over 12 months after chemotherapy.",
    result: "In the secondary ovarian-reserve analysis of 330 women, adding a gonadotropin-releasing hormone analog was associated with lower odds of premature ovarian insufficiency at 12 months after chemotherapy and higher odds of anti-Müllerian hormone recovery.",
  },
];

export const papersPool640: PaperInput[] = [
  {
    id: "paper-beacon-crc-qol",
    kind: "paper",
    asOf,
    ...beaconQol,
    name: "Quality of life with encorafenib plus cetuximab with or without binimetinib in BEACON CRC",
    journal: "ESMO Open",
    year: 2022,
    authors: "Kopetz S, Grothey A, Van Cutsem E, et al.",
    paperType: "rct",
    studyRole: "secondary-analysis",
    trials: ["beacon-crc"],
    cancers: ["colorectal"],
    drugs: ["encorafenib", "binimetinib", "cetuximab", "irinotecan", "folfiri"],
    participants: 665,
    analysisTiming: { dataCutoff: "2019-02-11" },
    tldr: "In BEACON CRC, encorafenib plus cetuximab with or without binimetinib delayed a 10% decline in patient-reported quality of life compared with chemotherapy plus cetuximab in previously treated BRAF V600E-mutant metastatic colorectal cancer.",
    summary: "Secondary patient-reported outcome analysis of the open-label phase III BEACON CRC trial in 665 patients with previously treated BRAF V600E-mutant metastatic colorectal cancer, measuring time to definitive 10% deterioration on EORTC QLQ-C30 and FACT-C scales.",
    findings: [
      "Median time to definitive 10% deterioration in EORTC Global Health Status was 5.6 months with encorafenib, binimetinib and cetuximab, 6.2 months with encorafenib and cetuximab, and 2.8 months with control (HR 0.65, 95% CI 0.52 to 0.80; and HR 0.61, 95% CI 0.49 to 0.75).",
      "Median time to definitive 10% deterioration on the FACT-C colorectal cancer subscale was 5.9 months with the triplet, 6.5 months with the doublet, and 2.4 months with control (HR 0.58, 95% CI 0.47 to 0.71; and HR 0.53, 95% CI 0.43 to 0.66).",
      "On the EORTC emotional functioning subscale, median time to deterioration was 7.7 months with the triplet versus 5.9 months with the doublet (HR 0.76, 95% CI 0.60 to 0.95).",
    ],
    whatItMeans: "Both targeted regimens preserved patient-reported quality of life longer than irinotecan-based chemotherapy plus cetuximab, supporting the survival benefit reported in BEACON CRC.",
    caveats: [
      "Quality of life was a secondary endpoint in an open-label trial, where knowledge of treatment assignment can influence patient-reported scores.",
      "Fewer patients remained assessable in later treatment cycles, and detailed subscale medians appear only in figures.",
    ],
  },
  {
    id: "paper-triplete-primary",
    kind: "paper",
    asOf,
    ...tripletePrimary,
    name: "TRIPLETE primary report: upfront mFOLFOXIRI plus panitumumab versus FOLFOX plus panitumumab",
    journal: "Journal of Clinical Oncology",
    year: 2022,
    authors: "Rossini D, Antoniotti C, Lonardi S, et al.",
    paperType: "rct",
    studyRole: "primary-report",
    trials: ["triplete"],
    cancers: ["colorectal"],
    drugs: ["panitumumab", "folfox", "folfoxiri"],
    participants: 435,
    analysisTiming: { dataCutoff: "2022-03-07", medianFollowUpMonths: 26.5 },
    sampleFlow: [
      { stage: "Randomly assigned (intention-to-treat)", n: 435 },
      { stage: "Received at least one dose (safety population)", n: 431 },
    ],
    tldr: "In TRIPLETE, intensifying first-line chemotherapy from modified FOLFOX to modified FOLFOXIRI alongside panitumumab did not increase tumour response rates in RAS and BRAF wild-type metastatic colorectal cancer, and caused more severe diarrhoea and neutropenia.",
    summary: "Primary report of the open-label phase III TRIPLETE trial randomly assigning 435 patients with unresectable RAS and BRAF wild-type metastatic colorectal cancer at 57 Italian centres to modified FOLFOXIRI plus panitumumab or modified FOLFOX plus panitumumab.",
    findings: [
      "Objective response (primary endpoint) occurred in 160 of 218 patients (73%) with mFOLFOXIRI plus panitumumab versus 165 of 217 (76%) with FOLFOX plus panitumumab (odds ratio 0.87, 95% CI 0.56 to 1.34; P = 0.526).",
      "Median progression-free survival at 26.5 months median follow-up was 12.7 versus 12.3 months (HR 0.88, 95% CI 0.70 to 1.11; log-rank P = 0.277).",
      "Grade 3 to 4 adverse events affected 151 of 218 patients (69%) in the triplet group versus 121 of 213 (57%) in the doublet group, including grade 3 to 4 diarrhoea in 23% versus 7% and three treatment-related deaths versus none.",
    ],
    whatItMeans: "Modified FOLFOX plus panitumumab achieved a high response rate without the added gastrointestinal toxicity of upfront irinotecan in this predominantly left-sided population.",
    caveats: [
      "The trial did not meet its primary endpoint of improving objective response rate, and tumour responses were assessed by investigators without blinded central review.",
      "Overall survival was not yet mature at this primary cutoff (March 2022), and the proportional hazards assumption for progression-free survival was violated.",
    ],
  },
  {
    id: "paper-keynote-590-japan",
    kind: "paper",
    asOf,
    ...keynote590Japan,
    name: "First-line pembrolizumab plus chemotherapy in Japanese patients from KEYNOTE-590",
    journal: "Esophagus",
    year: 2022,
    authors: "Kojima T, Hara H, Tsuji A, et al.",
    paperType: "rct",
    studyRole: "secondary-analysis",
    trials: ["keynote-590"],
    cancers: ["esophageal"],
    drugs: ["pembrolizumab", "cisplatin", "fluorouracil"],
    participants: 141,
    analysisTiming: { dataCutoff: "2020-07-02", medianFollowUpMonths: 24.4 },
    tldr: "In the Japanese subgroup of KEYNOTE-590 (141 patients), first-line pembrolizumab plus chemotherapy showed estimates for overall survival, progression-free survival, and tumour response directionally consistent with the global trial, with more grade 3 to 5 treatment-related adverse events.",
    summary: "Protocol-specified regional subgroup analysis of 141 Japanese patients with treatment-naive advanced or metastatic oesophageal cancer randomly assigned to pembrolizumab or placebo plus cisplatin and fluorouracil in KEYNOTE-590.",
    findings: [
      "In all 141 Japanese patients, median overall survival was 17.6 months with pembrolizumab plus chemotherapy versus 11.7 months with placebo plus chemotherapy (HR 0.71, 95% CI 0.47 to 1.09; 12-month OS 73.0% versus 49.3%).",
      "Median progression-free survival was 6.3 versus 6.0 months (HR 0.58, 95% CI 0.40 to 0.84), and objective response rate was 56.8% (42/74) versus 38.8% (26/67).",
      "Grade 3 to 5 treatment-related adverse events occurred in 55 of 74 patients (74.3%) with pembrolizumab plus chemotherapy versus 41 of 67 (61.2%) with placebo plus chemotherapy, with treatment-related deaths in 2 (2.7%) versus 1 (1.5%).",
    ],
    whatItMeans: "Outcomes in Japanese patients aligned directionally with the overall KEYNOTE-590 results, though the regional subgroup was not powered for formal hypothesis testing.",
    caveats: [
      "The Japanese subgroup analysis was not controlled for multiplicity and had no alpha allocated to treatment comparisons.",
      "Subgroup sample sizes were small, 90% of Japanese patients had squamous cell carcinoma, and baseline ECOG performance status 1 and PD-L1 CPS 10 or higher were more common in the pembrolizumab arm.",
    ],
  },
  {
    id: "paper-egofact-ovarian-reserve",
    kind: "paper",
    asOf,
    ...egofactOvarian,
    name: "Ovarian reserve and premature ovarian insufficiency in premenopausal breast cancer from EGOFACT",
    journal: "The Breast",
    year: 2022,
    authors: "Zong X, Yu Y, Chen W, et al.",
    paperType: "rct",
    studyRole: "secondary-analysis",
    trials: ["egofact"],
    cancers: ["breast-cancer"],
    participants: 330,
    tldr: "In a secondary analysis of 330 premenopausal women from the EGOFACT trial, adding a gonadotropin-releasing hormone analog during breast cancer chemotherapy was associated with lower odds of premature ovarian insufficiency at 12 months and higher odds of ovarian reserve recovery, though anti-Müllerian hormone trends did not differ significantly in women younger than 35.",
    summary: "Secondary analysis of 330 premenopausal women with operable stage I to III breast cancer in the phase III EGOFACT trial evaluating serum anti-Müllerian hormone trajectories and multivariable predictors of premature ovarian insufficiency (AMH below 0.5 ng/mL) and recovery.",
    findings: [
      "In multivariable logistic regression at 12 months after chemotherapy, GnRHa co-treatment was associated with lower odds of premature ovarian insufficiency (OR 0.090, 95% CI 0.045 to 0.183; P < 0.001).",
      "Among 87 women with premature ovarian insufficiency at 6 months after chemotherapy, GnRHa co-treatment was associated with higher odds of anti-Müllerian hormone recovery (OR 18.487, 95% CI 3.630 to 94.161; P < 0.001).",
      "In repeated-measures ANOVA, serum anti-Müllerian hormone differed between arms overall (time-by-treatment interaction F = 34.991, P < 0.001) and in women older than 35 years (F = 35.048, P < 0.001), but not in women younger than 35 years (F = 1.180, P = 0.311).",
    ],
    whatItMeans: "GnRHa co-treatment was linked to better biochemical ovarian reserve preservation at 12 months, especially in women older than 35, while women with baseline AMH below 0.5 ng/mL rarely recovered.",
    caveats: [
      "Premature ovarian insufficiency was defined biochemically as AMH below 0.5 ng/mL; pregnancy and live-birth outcomes were not reported in this paper.",
      "The abstract prints baseline AMH higher than 0.5 ng/mL for OR 9.590, conflicting with Results section 3.4 which states baseline AMH lower than 0.5 ng/mL increased sustained premature ovarian insufficiency; also Methods states age 18 to 49 whereas the abstract states 25 to 49.",
      "The recovery analysis is restricted to 87 women who developed premature ovarian insufficiency at 6 months, a post-randomisation subset with wide confidence intervals.",
    ],
  },
];
