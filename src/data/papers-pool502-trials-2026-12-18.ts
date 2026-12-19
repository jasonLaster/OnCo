import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registry = (nct: string) => ({ label: "ClinicalTrials.gov " + nct, url: "https://clinicaltrials.gov/study/" + nct });
const article = (pmcid: string) => ({ label: "PubMed Central", url: "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/" });

function report(id: string, pmid: string, pmcid: string, doi: string, trial: string, nct: string) {
  return {
    kind: "paper", id, pmid, doi, asOf, year: 2025, trials: [trial],
    reading: { version: "published", source: "PubMed Central", pmcid, url: article(pmcid).url, accessed: asOf },
    links: [article(pmcid), registry(nct), { label: "Journal article", url: "https://doi.org/" + doi }],
    registrations: [{ registry: "ClinicalTrials.gov", id: nct, url: registry(nct).url }],
  } satisfies Partial<PaperInput>;
}

export const papersPool502: PaperInput[] = [
  {
    ...report("paper-solo3-final-survival", "39668137", "PMC12005862", "10.1200/JCO.24.00933", "solo3", "NCT02282020"),
    name: "SOLO3 final survival results for olaparib in relapsed ovarian cancer",
    journal: "Journal of Clinical Oncology", authors: "Scambia G, Villalobos Valencia R, Colombo N, et al.",
    paperType: "rct", studyRole: "updated-analysis", participants: 266,
    cancers: ["platinum-sensitive-ovarian-cancer"], drugs: ["olaparib"],
    analysisTiming: { dataCutoff: "2021-04-16", population: "Patients censored in the overall survival analysis", arms: [
      { name: "Olaparib", medianFollowUpMonths: 48.9 }, { name: "Chemotherapy", medianFollowUpMonths: 25.4 },
    ] },
    tldr: "More tumours shrank with olaparib than with non-platinum chemotherapy. The final analysis found no clear difference in how long people lived.",
    summary: "The trial tested olaparib as treatment for platinum-sensitive relapse in people with an inherited BRCA mutation. Figures 1 and 2 measure overall survival from random assignment. This was a prespecified secondary outcome. The authors also examined survival by number of previous treatments after the fact.",
    findings: ["Median survival was 34.9 months with olaparib and 32.9 months with chemotherapy. The hazard ratio for death was 1.07 (95% confidence interval 0.76 to 1.49)."],
    whatItMeans: "The response advantage did not establish a survival advantage. The small subgroups leave uncertainty about how prior treatment affects the result.",
    caveats: ["More people withdrew before death in the chemotherapy arm. More also received a PARP inhibitor later. The survival test was descriptive.", "The separate safety tables were unavailable in the full text reviewed."],
  },
  {
    ...report("paper-paola-1-older-patients", "39673779", "PMC12311279", "10.1093/oncolo/oyae322", "paola-1", "NCT02477644"),
    name: "PAOLA-1 safety and quality of life in older people with ovarian cancer",
    journal: "The Oncologist", authors: "Montégut C, Falandry C, Cinieri S, et al.",
    paperType: "rct", studyRole: "secondary-analysis", participants: 142,
    cancers: ["ovarian"], drugs: ["olaparib", "bevacizumab"], analysisTiming: { dataCutoff: "2019-03" },
    tldr: "Among people aged 70 or older, more had severe anaemia when olaparib was added to bevacizumab. The difference in overall quality of life was uncertain.",
    summary: "This planned exploratory analysis compared maintenance treatments in older patients after initial treatment for advanced ovarian cancer. It also compared age groups taking olaparib with bevacizumab.",
    findings: ["Among older patients, 71 of 104 taking olaparib and 23 of 38 taking placebo had a side effect of grade 3 or higher. Both groups received bevacizumab."],
    whatItMeans: "The age comparison describes people who had already completed initial treatment. It may tell us less about people with greater care needs.",
    caveats: ["The study did not assess treatment efficacy in this subgroup. The authors chose the vulnerability score threshold after seeing how few patients had higher scores.", "Table 3 gives 22 treatment interruptions in younger patients alongside 53.1%. These do not agree with the group size of 431."],
  },
  {
    ...report("paper-e7777-ctcl-response", "39700456", "PMC11949209", "10.1200/JCO-24-01549", "e7777-ctcl", "NCT01871727"),
    name: "Denileukin diftitox-cxdl for relapsed or refractory cutaneous T-cell lymphoma",
    journal: "Journal of Clinical Oncology", authors: "Foss FM, Kim YH, Prince HM, et al.",
    paperType: "nonrandomized-trial", studyRole: "primary-report", participants: 69,
    cancers: ["cutaneous-t-cell-lymphoma"], drugs: ["denileukin-diftitox"], analysisTiming: { dataCutoff: "2021-12-06" },
    tldr: "Independent reviewers found that 25 of 69 people responded to denileukin diftitox-cxdl. Everyone received the drug, so the trial cannot tell us how it compares with other treatments.",
    summary: "The primary analysis included people with stage IA to IIIB disease after systemic treatment. The investigators combined the main study with patients who received the same dose in the initial dose study.",
    findings: ["The response rate was 36.2% (95% confidence interval 25.0% to 48.7%). The estimated median duration of response was 8.9 months."],
    whatItMeans: "The reviewers assessed the skin, lymph nodes, blood and internal organs together. Improvement in the skin alone did not establish an overall response.",
    caveats: ["The study required CD25 expression. The printed lower confidence limit equals the benchmark that the authors said it should exceed.", "The abstract and Table 2 describe quartiles for time to response, while the results text calls them confidence limits. The separate supplementary tables were unavailable."],
  },
  {
    ...report("paper-mecca-capecitabine", "39746176", "PMC11974638", "10.1200/JCO.24.00938", "mecca", "NCT02767661"),
    name: "MECCA first-line capecitabine with an aromatase inhibitor in metastatic breast cancer",
    journal: "Journal of Clinical Oncology", authors: "Hong RX, Xu F, Xia W, et al.",
    paperType: "rct", studyRole: "primary-report", participants: 263,
    cancers: ["breast-cancer"], drugs: ["capecitabine", "anastrozole", "letrozole", "exemestane"],
    registrations: [{ registry: "ClinicalTrials.gov", id: "NCT02767661", url: registry("NCT02767661").url,
      note: "The registry links this report by PubMed ID. The article names MECCA without printing the registration number in the text reviewed." }],
    analysisTiming: { dataCutoff: "2023-08-25", medianFollowUpMonths: 50.7 },
    tldr: "Adding continuous low-dose capecitabine to an aromatase inhibitor delayed breast cancer progression. More people stopped treatment because of side effects.",
    summary: "The trial compared first treatments for hormone receptor-positive, HER2-negative metastatic breast cancer in China. Of 263 women randomly assigned to treatment, 254 entered the efficacy analysis.",
    findings: ["Median time to progression or death was 20.9 months with the combination and 11.9 months with an aromatase inhibitor alone."],
    whatItMeans: "The comparison was with hormone therapy alone. The trial leaves open how the combination compares with treatment that includes a CDK4/6 inhibitor.",
    caveats: ["Investigators knew the assigned treatment when they assessed progression. The pandemic delayed the analysis.", "The sensitivity analysis and baseline table give different numbers for prior adjuvant use of an aromatase inhibitor."],
  },
];

function trial(id: string, nct: string, pmcid: string, paper: string) {
  return { id, nct, kind: "trial", phase: "3", status: "completed", asOf, keyPapers: [paper],
    links: [registry(nct), article(pmcid)] } satisfies Partial<TrialInput>;
}

export const trialsPool502: TrialInput[] = [
  {
    ...trial("solo3", "NCT02282020", "PMC12005862", "paper-solo3-final-survival"),
    name: "SOLO3", sponsor: "AstraZeneca", enrolled: 266, drugs: ["olaparib"], cancers: ["platinum-sensitive-ovarian-cancer"],
    setting: "Platinum-sensitive ovarian cancer with an inherited BRCA mutation after at least two lines of platinum chemotherapy",
    tldr: "The trial tested olaparib against a single chemotherapy drug after ovarian cancer returned.",
    summary: "Investigators randomly assigned patients to olaparib or a non-platinum chemotherapy chosen by their doctor. The primary outcome was tumour response.",
    result: "More patients responded to olaparib. Final overall survival was similar between groups.",
  },
  {
    ...trial("e7777-ctcl", "NCT01871727", "PMC11949209", "paper-e7777-ctcl-response"),
    name: "E7777 in cutaneous T-cell lymphoma", sponsor: "Eisai Inc.", enrolled: 112,
    drugs: ["denileukin-diftitox"], cancers: ["cutaneous-t-cell-lymphoma"],
    setting: "Previously treated cutaneous T-cell lymphoma with CD25 expression",
    tldr: "This trial tested a new formulation of denileukin diftitox in people whose lymphoma had returned or persisted.",
    summary: "The trial included a dose study and a main study. Independent reviewers assessed response in 69 patients with stage IA to IIIB disease who received the selected dose.",
    result: "The reviewers found an objective response in 25 of 69 patients. There was no comparison arm.",
  },
  {
    ...trial("mecca", "NCT02767661", "PMC11974638", "paper-mecca-capecitabine"),
    name: "MECCA", sponsor: "Sun Yat-sen University", enrolled: 263, cancers: ["breast-cancer"],
    drugs: ["capecitabine", "anastrozole", "letrozole", "exemestane"],
    setting: "First-line treatment for hormone receptor-positive, HER2-negative metastatic breast cancer",
    tldr: "Researchers tested whether adding daily low-dose capecitabine to hormone therapy could delay breast cancer progression.",
    summary: "The open-label trial in China compared continuous capecitabine plus an aromatase inhibitor with an aromatase inhibitor alone. Investigators assessed progression.",
    result: "In the 254 women analysed, median progression-free survival was 20.9 months with the combination and 11.9 months with an aromatase inhibitor alone.",
  },
];
