import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-19";
function sources(pmid: string, pmcid: string, doi: string, nct: string, relation: "primary-study" | "parent-trial" = "parent-trial") {
  const url = "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/";
  const registry = "https://clinicaltrials.gov/study/" + nct;
  return {
    asOf, pmid, doi, year: 2024,
    reading: { version: "published" as const, source: "PubMed Central", pmcid, url, accessed: asOf },
    registrations: [{ registry: "ClinicalTrials.gov", id: nct, url: registry, relation }],
    links: [
      { label: "Full report and supplements", url },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/" },
      { label: "Journal article", url: "https://doi.org/" + doi },
      { label: "ClinicalTrials.gov " + nct, url: registry },
    ],
  };
}

const yo40268Sources = sources("38872480", "PMC11390243", "10.3802/jgo.2024.35.e99", "NCT03635489", "primary-study");

export const trialsPool546: TrialInput[] = [
  {
    kind: "trial", asOf, id: "yo40268", name: "YO40268 (first-line bevacizumab plus chemotherapy in Chinese patients with advanced ovarian cancer)",
    nct: "NCT03635489", phase: "3", status: "completed", enrolled: 100, yearReported: 2024, sponsor: "Hoffmann-La Roche",
    setting: "Newly diagnosed stage III with gross residual disease or stage IV epithelial ovarian, fallopian tube, or primary peritoneal cancer in China",
    tldr: "In this small bridging trial in China, people given bevacizumab with carboplatin and paclitaxel, then as maintenance, went longer without progression than those given placebo. The trial was not designed to test this formally.",
    summary: "YO40268 was a double-blind, placebo-controlled phase 3 bridging study in 100 Chinese women with newly diagnosed stage III or IV epithelial ovarian, fallopian tube, or primary peritoneal cancer after primary surgery. Participants received six cycles of carboplatin and paclitaxel with either bevacizumab or placebo starting at cycle two, followed by single-agent maintenance for up to 16 cycles. Because it was designed to bridge to the global GOG-0218 trial, it was not powered for formal hypothesis testing.",
    result: "Median investigator-assessed progression-free survival was 22.6 months with bevacizumab plus chemotherapy versus 12.3 months with placebo plus chemotherapy (stratified hazard ratio 0.30, 95% CI 0.17 to 0.53).",
    cancers: ["ovarian"], drugs: ["bevacizumab", "carboplatin", "paclitaxel"],
    keyPapers: ["paper-wu-yo40268-bevacizumab-ovarian-jgo-2024"],
    links: yo40268Sources.links,
  },
];

export const papersPool546: PaperInput[] = [
  {
    ...sources("38862742", "PMC11263706", "10.1038/s41416-024-02738-z", "NCT00116935", "parent-trial"),
    kind: "paper", id: "paper-ssgxviii-ruptured-gist-joensuu-bjc-2024",
    name: "SSG XVIII/AIO survival outcomes in ruptured gastrointestinal stromal tumour treated with adjuvant imatinib",
    authors: "Joensuu H, Reichardt A, Eriksson M, et al.", journal: "British Journal of Cancer", paperType: "rct", studyRole: "secondary-analysis",
    trials: ["ssgxviii"], cancers: ["gist"], drugs: ["imatinib"], participants: 358,
    sampleFlow: [
      { stage: "Randomised in SSG XVIII/AIO", n: 400 },
      { stage: "Efficacy Population (confirmed localised GIST)", n: 358 },
      { stage: "Reported with tumour rupture", n: 73 },
      { stage: "Confirmed ruptured GIST after retrospective review", n: 69 },
    ],
    tldr: "In the ten-year follow-up of SSG XVIII/AIO, people with ruptured gastrointestinal stromal tumours had worse recurrence-free and overall survival than people with unruptured tumours, though about one fifth stayed recurrence-free at ten years.",
    summary: "This retrospective post hoc analysis of the SSG XVIII/AIO randomised trial examined 358 patients with confirmed localised high-risk gastrointestinal stromal tumour allocated to one or three years of adjuvant imatinib. After medical-record review using modified Oslo criteria, four bowel-lumen perforations were reclassified as unruptured, leaving 69 patients with tumour rupture and 289 without rupture over a median follow-up of 10.0 years.",
    findings: [
      "Compared with unruptured tumours, tumour rupture was associated with worse recurrence-free survival (hazard ratio 2.34, 95% CI 1.69 to 3.26) and overall survival (hazard ratio 2.36, 95% CI 1.48 to 3.76); ten-year rates in ruptured tumours were 20.8% and 58.8%.",
      "Within ruptured tumours harbouring a KIT exon 11 deletion or indel mutation (31 patients), overall survival was longer with three years of adjuvant imatinib than one (hazard ratio 0.09, 95% CI 0.01 to 0.74; ten-year overall survival 94.1% with three years). Only one person in the three-year group died, so the estimate is fragile. Across all 69 ruptured tumours, the two durations did not differ significantly.",
    ],
    whatItMeans: "Tumour rupture remains a strong adverse prognostic factor even with adjuvant imatinib, though some people live long without recurrence. The best duration of imatinib after rupture remains unknown, and the KIT exon 11 result needs confirming.",
    caveats: [
      "Rupture classification was retrospective, case records could not be obtained for 12 of 73 reported ruptures, and records of unruptured tumours were not re-reviewed.",
      "Subgroup numbers were small (69 ruptured; 31 with KIT exon 11 deletion/indel; 9 with minor rupture) and p values were unadjusted for multiple testing. Exact hazard ratios for three-year versus one-year imatinib in all 69 ruptured patients appear only inside Figure 3 and Supplementary Figure S2, not in text or tables.",
    ],
  },
  {
    ...yo40268Sources,
    kind: "paper", id: "paper-wu-yo40268-bevacizumab-ovarian-jgo-2024",
    name: "YO40268 first-line bevacizumab plus carboplatin and paclitaxel in Chinese patients with advanced ovarian cancer",
    authors: "Wu X, Liu J, An R, et al.", journal: "Journal of Gynecologic Oncology", paperType: "rct", studyRole: "primary-report",
    trials: ["yo40268"], cancers: ["ovarian"], drugs: ["bevacizumab", "carboplatin", "paclitaxel"], participants: 100,
    analysisTiming: {
      dataCutoff: "2021-05-28",
      arms: [
        { name: "Bevacizumab plus carboplatin and paclitaxel", medianFollowUpMonths: 20.9, spread: { type: "range", lower: 0.0, upper: 28.6 } },
        { name: "Placebo plus carboplatin and paclitaxel", medianFollowUpMonths: 21.0, spread: { type: "range", lower: 2.5, upper: 33.2 } },
      ],
    },
    sampleFlow: [
      { stage: "Randomised (ITT)", n: 100 },
      { stage: "Safety evaluable (as treated)", n: 99 },
      { stage: "Measurable residual disease at baseline", n: 52 },
    ],
    tldr: "In this Chinese phase 3 bridging trial, median progression-free survival was longer when bevacizumab was added to first-line carboplatin and paclitaxel and continued as maintenance than with placebo. The trial was not designed to test this formally.",
    summary: "YO40268 randomised 100 Chinese women with newly diagnosed stage III (with gross residual disease) or stage IV epithelial ovarian, fallopian tube, or primary peritoneal cancer after primary surgery to carboplatin and paclitaxel plus either bevacizumab (51) or placebo (49), followed by maintenance bevacizumab or placebo. At the May 2021 clinical cutoff, median follow-up was about 21 months in both arms.",
    findings: [
      "Median investigator-assessed progression-free survival was 22.6 months with bevacizumab plus chemotherapy versus 12.3 months with placebo plus chemotherapy (stratified hazard ratio 0.30, 95% CI 0.17 to 0.53); 12-month rates were 89.6% versus 50.1%.",
      "Overall survival data were immature (three versus six deaths; unstratified hazard ratio 0.47, 95% CI 0.12 to 1.88). Treatment-related grade 3 or 4 adverse events occurred in 46 of 49 (93.9%) versus 34 of 50 (68.0%) safety-evaluable patients.",
    ],
    whatItMeans: "These bridging results are consistent with global trials of first-line bevacizumab in advanced ovarian cancer, while longer follow-up is needed to assess overall survival.",
    caveats: [
      "Because YO40268 used a bridging design with 100 patients, it was not powered for formal hypothesis testing on primary or secondary efficacy endpoints, and overall survival was immature.",
      "Objective responses were unconfirmed and measurable disease at baseline was imbalanced between arms (24 of 51 versus 28 of 49). Subgroup hazard ratios appear only inside Figure 1B.",
    ],
  },
  {
    ...sources("38884900", "PMC11341650", "10.1007/s12282-024-01600-7", "NCT03734029", "parent-trial"),
    kind: "paper", id: "paper-destiny-breast04-asian-subgroup-yamashita-2024",
    name: "DESTINY-Breast04 Asian subgroup analysis of trastuzumab deruxtecan versus chemotherapy in HER2-low metastatic breast cancer",
    authors: "Yamashita T, Sohn JH, Tokunaga E, et al.", journal: "Breast Cancer", paperType: "rct", studyRole: "secondary-analysis",
    trials: ["destiny-breast04"], cancers: ["her2-low-metastatic-breast-cancer", "breast-hr-positive", "tnbc-metastatic"], drugs: ["trastuzumab-deruxtecan"], participants: 213,
    analysisTiming: { dataCutoff: "2022-01-11" },
    sampleFlow: [
      { stage: "Randomised in global DESTINY-Breast04", n: 557 },
      { stage: "Asian subgroup randomised", n: 213 },
      { stage: "Asian hormone receptor-positive subgroup", n: 188 },
      { stage: "Asian safety analysis set", n: 210 },
    ],
    tldr: "Among 213 Asian patients in DESTINY-Breast04, progression-free survival was longer and response more common with trastuzumab deruxtecan than with physician's choice chemotherapy, in a descriptive analysis, with interstitial lung disease occurring in 14.3% of treated patients.",
    summary: "This pre-planned descriptive subgroup analysis examined 213 patients from Japan, China, the Republic of Korea, and Taiwan enrolled in the phase 3 DESTINY-Breast04 trial of trastuzumab deruxtecan (147) versus physician's choice chemotherapy (66) for previously treated HER2-low metastatic breast cancer. Efficacy and safety were summarised descriptively at the January 2022 data cut-off.",
    findings: [
      "Median progression-free survival by blinded independent central review was 10.9 versus 5.3 months in hormone receptor-positive Asian patients (hazard ratio 0.41, 95% CI 0.28 to 0.58) and 10.9 versus 4.6 months across all Asian patients (hazard ratio 0.38, 95% CI 0.27 to 0.53).",
      "Adjudicated drug-related interstitial lung disease or pneumonitis occurred in 21 of 147 (14.3%) Asian patients treated with trastuzumab deruxtecan (one grade 3 event, no grade 4 or 5) and in 15 of 56 (26.8%) patients from Japan.",
    ],
    whatItMeans: "Efficacy in Asian patients was consistent with the global DESTINY-Breast04 trial, while interstitial lung disease remained an important risk. Rates by country come from small groups and may reflect local monitoring, so they do not compare countries.",
    caveats: [
      "This regional subgroup analysis was descriptive without formal hypothesis testing or adjustment for multiplicity, and the overall survival hazard ratio in hormone receptor-positive Asian patients crossed no effect (0.69, 95% CI 0.42 to 1.11).",
      "Median treatment duration was longer with trastuzumab deruxtecan than with chemotherapy (8.4 versus 3.5 months), and hormone receptor-negative Asian numbers were small (19 versus 6) without separate efficacy rows.",
    ],
  },
  {
    ...sources("38888616", "PMC11512864", "10.1007/s00277-024-05823-8", "NCT03734016", "parent-trial"),
    kind: "paper", id: "paper-alpine-chinese-subgroup-zhou-2024",
    name: "ALPINE Chinese subgroup analysis of zanubrutinib versus ibrutinib in relapsed or refractory chronic lymphocytic leukaemia",
    authors: "Zhou K, Wang T, Pan L, et al.", journal: "Annals of Hematology", paperType: "rct", studyRole: "secondary-analysis",
    trials: ["alpine"], cancers: ["cll"], drugs: ["zanubrutinib", "ibrutinib"], participants: 90,
    analysisTiming: { dataCutoff: "2022-08-08" },
    sampleFlow: [
      { stage: "Randomised in global ALPINE", n: 652 },
      { stage: "Chinese subgroup randomised (ITT)", n: 90 },
      { stage: "Chinese safety analysis set", n: 88 },
      { stage: "Chinese del(17p) or TP53-mutated subgroup", n: 30 },
    ],
    tldr: "In the 90 Chinese patients enrolled in ALPINE, investigator-assessed progression-free survival was longer and adverse events led to stopping less often with zanubrutinib than with ibrutinib. These analyses were descriptive.",
    summary: "This descriptive subgroup analysis evaluated 90 adults enrolled in China in the phase 3 ALPINE trial comparing zanubrutinib (47) with ibrutinib (43) in relapsed or refractory chronic lymphocytic leukaemia or small lymphocytic lymphoma. At the August 2022 cutoff, overall median study follow-up was 25.3 months and median progression-free survival follow-up was 22.6 months.",
    findings: [
      "Investigator-assessed progression-free survival favoured zanubrutinib over ibrutinib (hazard ratio 0.34, 95% CI 0.15 to 0.77; 24-month rate 84.1% versus 55.8%), and investigator-assessed overall response was 80.9% versus 72.1%.",
      "In the safety set (45 versus 43), grade 3 or higher adverse events occurred in 64.4% versus 72.1%, adverse events leading to discontinuation in 6.7% versus 14.0%, and atrial fibrillation or flutter in 0% versus 4.7%.",
    ],
    whatItMeans: "Outcomes in Chinese patients aligned with the global ALPINE population, though subgroup numbers were too small for definitive conclusions on overall survival or the del(17p)/TP53 subset.",
    caveats: [
      "All analyses in this 90-patient regional subgroup were descriptive with no formal hypothesis testing, and confidence intervals for overall survival (hazard ratio 0.45, 95% CI 0.14 to 1.50) and del(17p)/TP53 progression-free survival (hazard ratio 0.49, 95% CI 0.14 to 1.67) crossed no effect.",
      "Two patients randomised to zanubrutinib did not receive study drug, so adverse events leading to discontinuation are 3 of 45 (6.7%) in Table 2 (safety set) and 3 of 47 (6.4%) in the text (intention-to-treat). Investigator-assessed progression-free survival was unblinded in an open-label trial; independent review committee curves appear only in Supplementary Figure 2.",
    ],
  },
];
