import type { PaperInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./spikes";

const asOf = "2026-12-18";
const registry = (id: string) => ({ label: "ClinicalTrials.gov " + id, url: "https://clinicaltrials.gov/study/" + id });
const evidence = (pmid: string, pmcid: string, doi: string, nct: string, trial: string, manuscript = false) => {
  const url = "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/";
  return {
    kind: "paper", year: 2025, asOf, pmid, doi, trials: [trial],
    reading: { version: manuscript ? "accepted-manuscript" : "published", source: "PubMed Central", pmcid, url, accessed: asOf },
    registrations: [{ registry: "ClinicalTrials.gov", id: nct, url: registry(nct).url, relation: trial === "keynote-921" ? "primary-study" : "parent-trial" }],
    links: [{ label: "Full text", url }, { label: "Journal article", url: "https://doi.org/" + doi },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/" }, registry(nct)],
  } satisfies Partial<PaperInput>;
};

const pet = "paper-gained-interim-pet-camus-2025";
const drivers = "paper-anbl0532-drivers-berko-2025";
const keynote = "paper-keynote-921-petrylak-2025";
const regional = "paper-commodore-regions-jiang-2025";
const mediastinal = "primary-mediastinal-b-cell-lymphoma";

export const trialsPool509: TrialInput[] = [{
  id: "gained", name: "GAINED", kind: "trial", nct: "NCT01659099", phase: "3", asOf,
  sponsor: "The Lymphoma Academic Research Organisation", enrolled: 671, enrolledBasis: "registry",
  started: "2012-09", startedType: "actual", allocation: { method: "randomized", masking: "open-label" },
  setting: "Previously untreated large B-cell lymphoma in adults aged 18 to 60 eligible for stem cell transplantation",
  tldr: "This trial compared two antibodies given with chemotherapy and used scans to guide the next treatment.",
  summary: "GAINED compared obinutuzumab with rituximab alongside chemotherapy. The investigators used positron emission tomography after two and four cycles to choose consolidation or salvage treatment. The registry lists 671 participants and says follow-up stopped because the experimental treatment did not show superiority. The paper on mediastinal lymphoma reports 670 randomised participants, of whom 620 had central review.",
  cancers: ["dlbcl", mediastinal], drugs: ["rituximab", "obinutuzumab"], keyPapers: [pet],
  links: [registry("NCT01659099"), { label: "Mediastinal lymphoma analysis", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12088757/" }],
}];

export const papersPool509: PaperInput[] = [
  {
    ...evidence("40030008", "PMC12088757", "10.1182/bloodadvances.2024015577", "NCT01659099", "gained"),
    id: pet, name: "Interim scans in primary mediastinal B-cell lymphoma in GAINED",
    authors: "Camus V, Molina T, Desmots F, et al.", journal: "Blood Advances", paperType: "observational", studyRole: "secondary-analysis",
    cancers: [mediastinal], drugs: ["rituximab", "obinutuzumab"], participants: 138,
    analysisTiming: { dataCutoff: "2017-12-01", medianFollowUpMonths: 39.5 },
    sampleFlow: [{ stage: "Randomised", n: 670 }, { stage: "Central review", n: 620 }, { stage: "Confirmed mediastinal lymphoma", n: 138 }],
    tldr: "People whose scans remained positive after four cycles of chemotherapy were more likely to see their lymphoma progress.",
    summary: "The investigators looked back at 138 people with primary mediastinal B-cell lymphoma in GAINED. They used the change in tumour uptake on positron emission tomography to assess response. People with a positive scan after four cycles received salvage chemotherapy. Those whose scans turned negative between the second and fourth cycles received intensive treatment and a stem cell transplant.",
    findings: ["At two years, 86.2% were alive without progression and 93.2% were alive.", "A mass larger than 10 cm and a positive scan after four cycles each tracked with shorter progression-free survival after adjustment. Neither showed a clear association with overall survival in that model."],
    whatItMeans: "The scans helped identify people at higher risk of progression. The study cannot tell us how they would have done with a different treatment after the scan.",
    caveats: ["The authors selected this group after the trial. Treatment depended on the scan result and only 12 patients died.", "The reference rows in Tables 3 and 4 print a threshold that conflicts with the description of an early negative scan. The paper does not say when survival measurement began or how many people each model included."],
  },
  {
    ...evidence("40036726", "PMC12058367", "10.1200/JCO-24-02407", "NCT00567567", "anbl0532", true),
    id: drivers, name: "Tumour gene changes at diagnosis in high-risk neuroblastoma in ANBL0532",
    authors: "Berko ER, Naranjo A, Daniels AA, et al.", journal: "Journal of Clinical Oncology", paperType: "translational", studyRole: "biomarker-substudy",
    cancers: ["neuroblastoma", "neuroblastoma-high-risk"], participants: 242,
    sampleFlow: [{ stage: "Eligible", n: 652 }, { stage: "Diagnostic tissue available", n: 250 }, { stage: "Successful sequencing", n: 242 }],
    tldr: "Some gene changes in high-risk neuroblastoma at diagnosis were linked to a higher risk of relapse or death.",
    summary: "Researchers examined tumour samples taken before treatment in the Children's Oncology Group trial. They found changes affecting ALK in 60 of 242 tumours. They also examined how often a mutation appeared among the copies of a gene they read. For the RAS pathway, they found a survival difference at a threshold of 5% but no clear difference when they included all mutations.",
    findings: ["Estimated five-year overall survival was 37.7% with an ALK alteration and 66.3% with unchanged ALK.", "Among patients without an event, median follow-up was 9.6 years. The investigators found no clear link between ATRX changes and survival."],
    whatItMeans: "These associations help describe risk at diagnosis. The analysis did not test whether targeting a mutation improves survival.",
    caveats: ["Only a subset had tissue available. Several mutation groups were small and MYCN amplification was more common in tumours with ALK changes.", "The supplementary methods and tables were unavailable for verification. The main text does not specify when survival measurement began and the manuscript misprints the test label for overall survival by ATRX status."],
  },
  {
    ...evidence("40043230", "PMC12058370", "10.1200/JCO-24-01283", "NCT03834506", "keynote-921"),
    id: keynote, name: "Pembrolizumab with docetaxel for metastatic prostate cancer in KEYNOTE-921",
    authors: "Petrylak DP, Ratta R, Matsubara N, et al.", journal: "Journal of Clinical Oncology", paperType: "rct", studyRole: "primary-report",
    cancers: ["prostate", "prostate-mcrpc"], drugs: ["pembrolizumab", "docetaxel", "prednisone"], participants: 1030,
    analysisTiming: { dataCutoff: "2022-06-20", medianFollowUpMonths: 22.7 },
    sampleFlow: [{ stage: "Screened", n: 1362 }, { stage: "Randomised", n: 1030 }, { stage: "Measurable disease at baseline", n: 424 }],
    tldr: "Adding pembrolizumab to chemotherapy for metastatic prostate cancer did not clearly improve survival. More people had severe side effects.",
    summary: "KEYNOTE-921 randomly assigned 1,030 men with metastatic castration-resistant prostate cancer after an androgen receptor pathway inhibitor to pembrolizumab or placebo. Both groups took docetaxel and prednisone. The investigators tested progression on scans or death at the first interim analysis and overall survival at the final analysis. Neither result met its planned threshold.",
    findings: ["Median time without progression on scans was 8.6 months with pembrolizumab and 8.3 months with placebo. Median overall survival was 19.6 and 19.0 months, respectively. At the final analysis, 275 of 515 men assigned pembrolizumab and 288 of 515 assigned placebo had died.", "Of 514 people treated in each group, 222 and 188 respectively had severe or worse treatment-related side effects. Two people in the pembrolizumab group and seven in the placebo group died from treatment-related side effects."],
    whatItMeans: "The trial found no clear benefit from routinely adding pembrolizumab to this combination in the population studied.",
    caveats: ["The trial lacked power to test differences by biomarker status. Some classifications changed between analyses.", "The separate data supplement with detailed endpoint definitions and additional safety tables was unavailable in the full text reviewed."],
  },
  {
    ...evidence("40063243", "PMC12031924", "10.1007/s00277-025-06235-y", "NCT03182244", "nct03182244"),
    id: regional, name: "Gilteritinib for relapsed or refractory acute myeloid leukaemia by region in COMMODORE",
    authors: "Jiang B, Li J, Liu L, et al.", journal: "Annals of Hematology", paperType: "rct", studyRole: "secondary-analysis",
    cancers: ["aml", "aml-flt3"], drugs: ["gilteritinib"], participants: 234, analysisTiming: { dataCutoff: "2020-06-30" },
    tldr: "Median survival was longer with gilteritinib than with chemotherapy in each region studied, although the estimate for South-East Asia was uncertain.",
    summary: "COMMODORE compared gilteritinib with salvage chemotherapy after initial treatment for acute myeloid leukaemia with a change in the FLT3 gene. The sponsor used the interim analysis as the final primary analysis after the monitoring committee recommended stopping. This report covers 234 people randomised by that cutoff.",
    findings: ["Median survival with gilteritinib and chemotherapy was 10.0 and 5.7 months in China, 7.8 and 4.7 months in South-East Asia and 8.8 and 2.6 months in Russia.", "Severe adverse events were common in both groups. People took gilteritinib for longer, so the proportion affected and the rate per year of exposure answer different questions."],
    whatItMeans: "The regional results cannot establish whether the benefit differs between regions.",
    caveats: ["The authors planned the China analysis in advance and added South-East Asia and Russia afterwards. All regional comparisons were exploratory, with no adjustment for multiple tests.", "Few people had previously taken an inhibitor of FLT3. The South-East Asian confidence interval for the risk of death includes both benefit and harm."],
  },
];

export const trialLinks509: Spike[] = [
  { cancerId: "dlbcl", entities: [], patch: { trials: ["gained"] } },
  { cancerId: "neuroblastoma", entities: [], patch: {}, supplements: [{ id: "anbl0532", keyPapers: [drivers] }] },
  { cancerId: "prostate", entities: [], patch: {}, supplements: [{ id: "keynote-921", keyPapers: [keynote] }] },
  { cancerId: "aml", entities: [], patch: {}, supplements: [{ id: "nct03182244", keyPapers: [regional] }] },
];
