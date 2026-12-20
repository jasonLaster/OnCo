import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registry = (id: string) => ({ label: "ClinicalTrials.gov " + id, url: "https://clinicaltrials.gov/study/" + id });
const lung = ["tiragolumab", "atezolizumab", "pembrolizumab", "pemetrexed", "carboplatin", "cisplatin"];
const sky = "paper-skyscraper-06-primary";
const ma = "paper-ma-32-metabolic-predictors";

export const trialsPool492: TrialInput[] = [
  {
    id: "skyscraper-06", kind: "trial", name: "SKYSCRAPER-06", asOf, nct: "NCT04619797",
    phase: "2/3", sponsor: "Hoffmann-La Roche", status: "negative", yearReported: 2026,
    setting: "First treatment for unresectable locally advanced or metastatic nonsquamous non-small cell lung cancer",
    tldr: "The combination of tiragolumab and atezolizumab with chemotherapy did not improve survival compared with pembrolizumab and chemotherapy.",
    summary: "Patients received pemetrexed and a platinum drug with either tiragolumab and atezolizumab or placebo and pembrolizumab. After an early review the trial expanded to phase three. It excluded people whose tumours had an EGFR alteration or an ALK rearrangement.",
    result: "Neither primary endpoint met the trial threshold. Overall survival was still at its first interim analysis when the investigators reported the results.",
    drugs: lung, cancers: ["nsclc"], keyPapers: [sky],
    links: [registry("NCT04619797"), { label: "Primary report", url: "https://doi.org/10.1001/jamaoncol.2026.0818" }],
  },
  {
    id: "ma-32", kind: "trial", name: "MA.32", asOf, nct: "NCT01101438", phase: "3",
    sponsor: "Canadian Cancer Trials Group", status: "negative",
    setting: "Metformin or placebo after surgery for high-risk nonmetastatic breast cancer in people without diabetes",
    tldr: "Adding metformin to usual care after surgery did not improve survival free of invasive disease.",
    summary: "The trial compared metformin with an identical placebo alongside standard breast cancer care. The primary endpoint counted local, regional and distant recurrences, new primary cancers and deaths. A later analysis asked whether body size or blood tests could identify people more likely to benefit.",
    result: "The trial found no improvement in invasive disease-free survival by hormone receptor status. A possible benefit in HER2-positive disease was exploratory.",
    cancers: ["breast-cancer"], keyPapers: ["paper-goodwin-jama", ma, "paper-ma-32-ca15-3-2026", "paper-ma-32-new-cancers"],
    links: [registry("NCT01101438"), { label: "Secondary analysis and trial background", url: "https://doi.org/10.1093/jncics/pkag045" }],
  },
];

function citation(pmid: string, pmcid: string, doi: string, trial: string, nct: string) {
  const url = "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/";
  return {
    kind: "paper", asOf, year: 2026, pmid, doi, trials: [trial], paperType: "rct",
    registrations: [{ registry: "ClinicalTrials.gov", id: nct, url: registry(nct).url }],
    reading: { version: "published", source: "PubMed Central", pmcid, url, accessed: asOf },
    links: [{ label: "Full text", url }, { label: "Journal article", url: "https://doi.org/" + doi },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/" }, registry(nct)],
  } satisfies Partial<PaperInput>;
}

export const papersPool492: PaperInput[] = [
  {
    ...citation("42060297", "PMC13133723", "10.1001/jamaoncol.2026.0818", "skyscraper-06", "NCT04619797"),
    id: sky, studyRole: "primary-report", drugs: lung, cancers: ["nsclc"],
    name: "Tiragolumab Plus Atezolizumab and Chemotherapy for Advanced Nonsquamous Non-Small Cell Lung Cancer: The Phase 3 SKYSCRAPER-06 Randomized Clinical Trial",
    journal: "JAMA Oncology", authors: "Socinski MA, Stahel R, Lee DH, et al.", participants: 542,
    analysisTiming: { dataCutoff: "2024-04-19", medianFollowUpMonths: 11.8 },
    sampleFlow: [{ stage: "Randomised and included in efficacy analyses", n: 542 }, { stage: "Treated and evaluated for safety", n: 539 }],
    tldr: "People who received tiragolumab and atezolizumab with chemotherapy had no gain in time before their lung cancer grew or in overall survival.",
    summary: "SKYSCRAPER-06 compared two first-line regimens in advanced nonsquamous non-small cell lung cancer. Both included platinum chemotherapy and pemetrexed. The investigators compared tiragolumab and atezolizumab against placebo and pembrolizumab. Neither primary outcome met the planned threshold.",
    findings: ["Median time to progression or death was 8.3 versus 9.9 months. Median overall survival at the first interim analysis was 18.9 versus 23.1 months.",
      "Fatal adverse events occurred in 27 of 267 versus 16 of 272 treated patients. Investigators attributed 9 versus 7 to study treatment."],
    whatItMeans: "The trial found no advantage for the tiragolumab combination. The groups also received different companion immunotherapies, so the comparison cannot isolate the effect of tiragolumab.",
    caveats: ["The trial ended with overall survival still immature. The investigators reported one-sided tests and said neither the superiority nor inferiority boundary was crossed.",
      "The authors reported no benefit by PD-L1 status. The subgroup estimates in the supplementary plots could not be verified from the text layer."],
  },
  {
    ...citation("42063220", "PMC13456960", "10.1093/jncics/pkag045", "ma-32", "NCT01101438"),
    id: ma, studyRole: "secondary-analysis", cancers: ["breast-cancer", "tnbc"],
    name: "Exploration of body mass index and circulating metabolic factors as predictors of metformin benefit in the Canadian Cancer Trials Group MA.32",
    journal: "JNCI Cancer Spectrum", authors: "Goodwin PJ, Ennis M, Chen BE, et al.", participants: 3649,
    analysisTiming: { medianFollowUpMonths: 95.9 },
    cohorts: [{ name: "MA.32", role: "study-cohort", n: 3649, subgroups: [{ label: "Luminal", n: 2104 }, { label: "Triple-negative", n: 925 }, { label: "HER2-positive", n: 620 }] }],
    tldr: "Body size and blood tests did not reliably identify who would benefit from metformin after surgery for breast cancer.",
    summary: "This secondary analysis compared metformin with placebo in people without diabetes. Its prespecified main outcome was time to distant recurrence or death. Researchers tested whether the treatment comparison varied with body mass index or baseline levels of leptin, C-reactive protein, glucose, insulin or an insulin resistance measure.",
    findings: ["In luminal disease the comparison for distant recurrence or death varied with leptin, insulin and the insulin resistance measure. In triple-negative disease it varied with glucose. No such interaction emerged in HER2-positive disease.",
      "In triple-negative disease the hazard ratio for distant recurrence or death was 1.37 at a glucose level of 4.8 mmol/L and 0.79 at 5.6 mmol/L. Both confidence intervals included no effect."],
    whatItMeans: "A change in the estimated treatment effect across blood levels does not establish a threshold for choosing metformin.",
    caveats: ["The exploratory tests had no adjustment for multiple comparisons. Some measurements were missing. The paper does not give each model's sample size or an explicit survival time origin.",
      "The supplementary table labels the genetic variant rs11212617. One sentence in the results prints rs11212167. The table also separates people with at least one C allele from those with the AA genotype, where few events limited precision."],
  },
  {
    ...citation("42080361", "PMC13203033", "10.1080/14796694.2026.2664776", "napoli-3", "NCT04083235"),
    id: "paper-napoli-3-ugt1a1-safety", studyRole: "biomarker-substudy", cancers: ["pancreatic", "metastatic-pdac"], drugs: ["nalirifox", "gemcitabine-nab-paclitaxel"],
    name: "Impact of UGT1A1*28 polymorphism in patients with metastatic pancreatic ductal adenocarcinoma treated with NALIRIFOX in the NAPOLI 3 trial",
    journal: "Future Oncology", authors: "Abdelrahim M, Khan G, Hatoum H, et al.", participants: 770,
    sampleFlow: [{ stage: "Randomised", n: 770 }, { stage: "Treated", n: 749 }, { stage: "Treated with two copies of UGT1A1*28", n: 83 }],
    tldr: "Researchers examined side effects of first-line pancreatic cancer treatment in people with two copies of a gene variant that affects how the body handles irinotecan.",
    summary: "The prespecified exploratory analysis compared people carrying two copies of UGT1A1*28 with those carrying one or none. Everyone starting NALIRIFOX received the full starting dose of liposomal irinotecan. The paper reports safety separately for people given gemcitabine and nab-paclitaxel.",
    findings: ["Severe or worse events linked to liposomal irinotecan affected 24 of 39 people with two copies and 209 of 328 with other genotypes. Serious events linked to the drug affected 13 of 39 and 75 of 328 respectively."],
    whatItMeans: "The observed rates of severe side effects were close. The study was too small to rule out differences in rare harms or determine the right starting dose for an individual.",
    caveats: ["Genotype was measured before enrolment. The trial randomised treatment only. Three people taking NALIRIFOX and four taking the other regimen lacked genotype results.",
      "Table 4 prints 36 and 11.1% for stopping liposomal irinotecan after an event related to any drug in the other genotypes group. The percentage does not match the heading denominator of 328."],
  },
];
