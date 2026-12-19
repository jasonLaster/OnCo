import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-19";
const registry = (nct: string) => ({ label: "ClinicalTrials.gov " + nct, url: "https://clinicaltrials.gov/study/" + nct });
const article = (pmcid: string) => ({ label: "PubMed Central", url: "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/" });

function report(id: string, pmid: string, pmcid: string, doi: string, trial: string, nct: string, year: number) {
  return {
    kind: "paper", id, pmid, doi, asOf, year, trials: [trial],
    reading: { version: "published", source: "PubMed Central", pmcid, url: article(pmcid).url, accessed: asOf },
    links: [article(pmcid), registry(nct), { label: "Journal article", url: "https://doi.org/" + doi }],
    registrations: [{ registry: "ClinicalTrials.gov", id: nct, url: registry(nct).url, statedIn: "multiple" }],
  } satisfies Partial<PaperInput>;
}

export const papersPool567: PaperInput[] = [
  {
    ...report("paper-preconnect-ftd-tpi-final-2023", "36707808", "PMC9881327", "10.1186/s12885-022-10489-4", "preconnect", "NCT03306394", 2023),
    name: "PRECONNECT final results for trifluridine/tipiracil in previously treated metastatic colorectal cancer",
    journal: "BMC Cancer", authors: "Taieb J, Price T, Vidot L, Chevallier B, Wyrwicz L, Bachet JB",
    paperType: "nonrandomized-trial", studyRole: "updated-analysis", participants: 914,
    cancers: ["colorectal"], drugs: ["trifluridine-tipiracil"],
    tldr: "In this single-arm phase 3b study of 914 people with previously treated metastatic colorectal cancer, median progression-free survival on trifluridine/tipiracil was 2.8 months and half had a grade 3 or higher drug-related side effect, most often neutropenia.",
    summary: "PRECONNECT was an open-label, single-arm, international phase 3b early-access study across 16 countries giving oral trifluridine/tipiracil to adults with refractory metastatic colorectal cancer after at least two prior regimens. Primary endpoints were safety and time to first deterioration of ECOG performance status to 2 or higher; secondary endpoints included progression-free survival, objective response and quality of life. Overall survival was not assessed.",
    findings: [
      "Among 914 treated patients, median progression-free survival was 2.8 months (95% confidence interval 2.7 to 3.0 months) and median time to ECOG performance status deterioration was 8.7 months (95% confidence interval 8.1 months to not calculable).",
      "Objective response rate was 2.1% (95% confidence interval 1.3% to 3.2%) and disease control rate was 33.3% (95% confidence interval 30.2% to 36.4%).",
      "Grade 3 or higher treatment-related adverse events occurred in 459 of 914 patients (50.2%), led by neutropenia in 348 (38.1%), anaemia in 66 (7.2%) and asthenia in 31 (3.4%); adverse events led to study drug withdrawal in 195 patients (21.3%).",
    ],
    whatItMeans: "The safety profile and median progression-free survival in routine practice align with earlier controlled data, but without a control arm the study cannot measure treatment benefit. Comparisons across treatment-duration groups reflect who remained on treatment rather than a causal effect of longer dosing.",
    caveats: [
      "PRECONNECT had no comparator arm and did not assess overall survival; 10% of withdrawals occurred because trifluridine/tipiracil became commercially available.",
      "Subgroups by duration of treatment (0 to 3, 4 to 7, or 8 or more cycles) group patients by a post-baseline event, so progression-free survival and time to performance status deterioration increase with treatment duration by construction. People who completed 4 to 7 cycles had a median progression-free survival of 5.3 months (95% CI 4.6 to 5.6; Figure 2).",
      "Figure 3 links shorter progression-free survival with several baseline factors, such as high alkaline phosphatase, a high neutrophil-to-lymphocyte ratio and a shorter time since metastasis. With one treatment arm, these show prognosis and not who benefits.",
      "Table 2 prints 481 (52.5%) for adverse events leading to dose delay or interruption in N = 914 (481 of 914 is 52.6%); Supplementary Table 2 prints 3.339 for the upper confidence limit of baseline haemoglobin.",
    ],
  },
  {
    ...report("paper-paola-1-hrr-gene-panels-2023", "36716415", "PMC9928987", "10.1200/PO.22.00258", "paola-1", "NCT02477644", 2023),
    name: "PAOLA-1 exploratory analysis of non-BRCA homologous recombination repair gene panels",
    journal: "JCO Precision Oncology", authors: "Pujade-Lauraine E, Brown J, Barnicle A, et al.",
    paperType: "rct", studyRole: "secondary-analysis", participants: 806,
    cancers: ["ovarian"], drugs: ["olaparib", "bevacizumab"],
    analysisTiming: { dataCutoff: "2019-03-22" },
    tldr: "Across six non-BRCA homologous recombination repair gene panels in PAOLA-1, small mutation subgroups had wide confidence intervals crossing no difference in progression-free survival. The authors conclude these gene panels should not replace BRCA and genomic instability testing.",
    summary: "This exploratory post hoc analysis of the primary PAOLA-1 data cutoff (22 March 2019) tested six non-BRCA homologous recombination repair gene panels (predefined 13-gene, expanded 18-gene, restricted 5-gene, and published Study 19, NOVA and ARIEL3 panels) using the Myriad MyChoice HRD Plus assay across 806 randomised patients with newly diagnosed advanced high-grade ovarian cancer.",
    findings: [
      "Non-BRCA homologous recombination repair mutations were found in 30 to 79 of 806 patients (3.7% to 9.8%) across the six panels, compared with 152 of 806 (18.9%) who had non-BRCA homologous recombination deficiency by genomic instability score of 42 or higher.",
      "Hazard ratios for investigator-assessed progression-free survival with olaparib plus bevacizumab versus placebo plus bevacizumab ranged from 0.92 (95% confidence interval 0.51 to 1.73; Study 19 panel, n = 79) to 1.83 (95% confidence interval 0.76 to 5.43; NOVA panel, n = 44), with 0.95 (0.49 to 1.94) on the predefined panel (n = 54) and 1.01 (0.55 to 1.95) on the expanded panel (n = 72).",
      "In the restricted five-gene panel (n = 30), fewer than 20 events occurred (11 vs 6) so no hazard ratio was calculated; two-year progression-free survival was 47.7% versus 45.0%.",
    ],
    whatItMeans: "Non-BRCA gene panels identified few homologous recombination-deficient tumours and did not show a predictive signal in PAOLA-1, though the small subgroup sizes and wide confidence intervals mean a real benefit in specific genes cannot be ruled out.",
    caveats: [
      "This was an exploratory post hoc subgroup analysis using the March 2019 primary data cutoff, with small subgroups (30 to 79 patients), individual-gene imbalances between arms and wide confidence intervals that do not exclude a predictive effect for specific genes.",
      "Table 1 gives the number of people in each arm (olaparib v placebo): predefined panel 34 v 20, expanded 51 v 21, restricted 20 v 10, Study 19 57 v 22, NOVA 34 v 10 and ARIEL3 47 v 14.",
      "Median progression-free survival in Figure 3, olaparib v placebo, was 20.3 v 16.6 months (predefined), 18.8 v 17.7 (expanded), 22.1 v 19.5 (restricted), 19.3 v 16.6 (Study 19), 16.8 v 27.0 (NOVA) and 18.8 v 19.5 (ARIEL3). The NOVA placebo group had 10 people and 5 events.",
      "All patients received bevacizumab alongside first-line platinum chemotherapy, so findings may not apply to PARP inhibitor monotherapy.",
    ],
  },
  {
    ...report("paper-troika-hd201-final-2023", "36721174", "PMC9890819", "10.1186/s12885-023-10574-2", "troika", "NCT03013504", 2023),
    name: "TROIKA final three-year survival and safety analysis of HD201 versus referent trastuzumab in early HER2-positive breast cancer",
    journal: "BMC Cancer", authors: "Pivot X, Manikhas AG, Shamrai V, et al.",
    paperType: "rct", studyRole: "updated-analysis", participants: 502,
    cancers: ["breast-her2-positive", "her2-positive-early-breast-cancer"], drugs: ["trastuzumab"],
    analysisTiming: { medianFollowUpMonths: 37.7, population: "All patients completing the study" },
    tldr: "At a median follow-up of 37.7 months in TROIKA, three-year event-free survival and overall survival in the per-protocol set showed no clear difference between the trastuzumab biosimilar HD201 and referent trastuzumab. Side effects after treatment ended affected 27.4% and 29.8%.",
    summary: "TROIKA randomised patients with newly diagnosed, operable ERBB2-positive early breast cancer to neoadjuvant chemotherapy plus either HD201 or referent trastuzumab, followed by surgery and adjuvant HD201 or referent trastuzumab to complete one year. After the primary pathological complete response analysis, this final report presents secondary three-year event-free survival, overall survival and post-treatment safety outcomes.",
    findings: [
      "In the per-protocol set (474 of 502 treated patients; HD201 n = 238, referent trastuzumab n = 236), three-year event-free survival was 85.6% (95% confidence interval 80.28% to 89.52%) versus 84.9% (95% confidence interval 79.54% to 88.88%), with adjusted hazard ratio 1.02 (95% confidence interval 0.63 to 1.63; p = 0.945).",
      "Three-year overall survival in the per-protocol set was 95.5% (95% confidence interval 91.90% to 97.59%; printed as 95.6% in the abstract and 95.56% in Figure 2B) with HD201 versus 96.0% (95% confidence interval 92.45% to 97.90%) with referent trastuzumab (log-rank p = 0.606).",
      "Post-treatment adverse events occurred in 64 of 234 patients (27.4%) with HD201 and 72 of 242 (29.8%) with referent trastuzumab, with grade 3 or higher events in 7 (3.0%) versus 13 (5.4%) and no treatment-related serious post-treatment adverse events.",
    ],
    whatItMeans: "Three-year survival showed no clear difference between HD201 and referent trastuzumab. The trial set no margin for judging survival as equivalent, so this does not prove that the two are the same.",
    caveats: [
      "Event-free and overall survival were secondary endpoints reported in the text for the per-protocol set (474 of 502 treated patients) with no prespecified equivalence margin.",
      "In everyone treated (the modified full analysis set, 250 v 252), Figures 2E and 2F give three-year event-free survival of 84.41% with HD201 v 84.26% with referent trastuzumab (hazard ratio 1.09, 95% CI 0.69 to 1.71) and three-year overall survival of 94.03% v 96.17% (log-rank p = 0.186). Neither shows a clear difference, and neither proves equivalence.",
      "The Results text prints 95.5% for three-year overall survival with HD201 whereas the Abstract prints 95.6% and Figure 2B prints unrounded 95.56%.",
      "Newer anti-HER2 agents given after relapse were not assessed and could affect overall survival.",
    ],
  },
  {
    ...report("paper-astrum-007-serplulimab-escc-2023", "36732627", "PMC9941045", "10.1038/s41591-022-02179-2", "astrum-007", "NCT03958890", 2023),
    name: "ASTRUM-007 first-line serplulimab plus chemotherapy in PD-L1-positive advanced oesophageal squamous cell carcinoma",
    journal: "Nature Medicine", authors: "Song Y, Zhang B, Xin D, et al.",
    paperType: "rct", studyRole: "primary-report", participants: 551,
    cancers: ["esophageal", "oesophageal-squamous-cell-carcinoma"], drugs: ["serplulimab", "cisplatin", "fluorouracil"],
    analysisTiming: {
      dataCutoff: "2022-04-15",
      population: "All randomised patients (reverse Kaplan-Meier)",
      arms: [
        { name: "Serplulimab plus cisplatin and 5-fluorouracil", medianFollowUpMonths: 14.9 },
        { name: "Placebo plus cisplatin and 5-fluorouracil", medianFollowUpMonths: 15.0 },
      ],
    },
    tldr: "In ASTRUM-007, adding serplulimab to cisplatin and 5-fluorouracil improved progression-free survival at final analysis (median 5.8 vs 5.3 months; hazard ratio 0.60) and overall survival at interim analysis (median 15.3 vs 11.8 months; hazard ratio 0.68) in PD-L1-positive oesophageal squamous cell carcinoma.",
    summary: "ASTRUM-007 was a randomised, double-blind, placebo-controlled phase 3 trial across 70 hospitals in China enrolling 551 patients with previously untreated, locally advanced or metastatic PD-L1-positive (combined positive score of 1 or higher) oesophageal squamous cell carcinoma. Patients were assigned 2:1 to serplulimab or placebo plus two-weekly cisplatin and 5-fluorouracil. Co-primary endpoints were independent-review progression-free survival (final analysis) and overall survival (first interim analysis).",
    findings: [
      "At final analysis of independent-review progression-free survival, median progression-free survival was 5.8 months (95% confidence interval 5.7 to 6.9) versus 5.3 months (95% confidence interval 4.3 to 5.6), with stratified hazard ratio 0.60 (95% confidence interval 0.48 to 0.75; P < 0.0001) and 12-month rates of 26% versus 9%.",
      "At the prespecified interim analysis of overall survival, median overall survival was 15.3 months (95% confidence interval 14.0 to 18.6) versus 11.8 months (95% confidence interval 9.7 to 14.0), with stratified hazard ratio 0.68 (95% confidence interval 0.53 to 0.87; P = 0.0020).",
      "Grade 3 or higher treatment-related adverse events occurred in 201 of 382 patients (53%) receiving serplulimab plus chemotherapy and 81 of 168 (48%) receiving placebo plus chemotherapy; treatment-related discontinuations occurred in 130 (34%) versus 39 (23%) and grade 3 or higher immune-related events in 33 (9%) versus 4 (2%).",
    ],
    whatItMeans: "Adding serplulimab to every-two-weeks cisplatin and 5-fluorouracil prolonged progression-free and interim overall survival in Chinese patients with PD-L1-positive oesophageal squamous cell carcinoma, with a larger apparent separation at PD-L1 CPS of 10 or higher and higher rates of immune-related toxicity and discontinuation.",
    caveats: [
      "Overall survival is from the first prespecified interim analysis rather than final maturity. Results and Figure 4b report 163 plus 104 equals 267 death events, whereas Methods states the interim significance boundary was adjusted for 266 events.",
      "All 70 sites were in China; baseline liver and lung metastases were not stratification factors; and 15 patients assigned to placebo received serplulimab in error (analysed as randomised in ITT and as treated in safety).",
      "The captions of Figures 2 and 3 print intervals for the PD-L1 subgroup medians. With a score of 1 to below 10, median overall survival was 14.2 months (95% CI 11.5 to 15.3) v 11.4 (9.2 to 14.0). With a score of 10 or more it was 18.6 (15.3 to 20.9) v 13.9 (8.3 to 18.2). No interaction test compares the two groups.",
      "Figure 4 and Extended Data Table 3 give other subgroups. Locally advanced disease had an overall survival hazard ratio of 0.52 (95% CI 0.26 to 1.04), and confirmed response was 51.0% v 42.3% with a PD-L1 score of 1 to below 10 and 66.0% v 41.8% with 10 or more.",
    ],
  },
];

function trial(id: string, nct: string, pmcid: string, paper: string) {
  return { id, nct, kind: "trial", phase: "3", status: "completed", asOf, keyPapers: [paper],
    links: [registry(nct), article(pmcid)] } satisfies Partial<TrialInput>;
}

export const trialsPool567: TrialInput[] = [
  {
    ...trial("preconnect", "NCT03306394", "PMC9881327", "paper-preconnect-ftd-tpi-final-2023"),
    name: "PRECONNECT", sponsor: "Institut de Recherches Internationales Servier", enrolled: 914,
    enrolledBasis: "treated",
    enrolledNote: "ClinicalTrials.gov lists 907 actual participants under NCT03306394; the final BMC Cancer 2023 publication reports 916 recruited and 914 treated patients.",
    drugs: ["trifluridine-tipiracil"], cancers: ["colorectal"],
    setting: "Refractory metastatic colorectal cancer after at least two prior standard regimens: single-arm trifluridine/tipiracil",
    tldr: "An international single-arm phase 3b study evaluating safety, performance status and progression-free survival with trifluridine/tipiracil in 914 patients with refractory metastatic colorectal cancer.",
    summary: "PRECONNECT provided early access to oral trifluridine/tipiracil across 16 countries for adults with metastatic colorectal cancer refractory to standard therapies. Primary endpoints were safety and time to ECOG performance status deterioration; overall survival was not assessed.",
    result: "Median progression-free survival was 2.8 months, median time to ECOG deterioration was 8.7 months and grade 3 or higher drug-related adverse events occurred in 50.2% of treated patients.",
  },
  {
    ...trial("troika", "NCT03013504", "PMC9890819", "paper-troika-hd201-final-2023"),
    name: "TROIKA", sponsor: "Prestige Biopharma", enrolled: 503,
    enrolledBasis: "randomised",
    enrolledNote: "503 patients were randomised (ClinicalTrials.gov NCT03013504 and CONSORT Figure 1); 502 received study treatment (mFAS) and 474 entered the per-protocol set.",
    drugs: ["trastuzumab"], cancers: ["breast-her2-positive", "her2-positive-early-breast-cancer"],
    setting: "Operable ERBB2-positive early breast cancer: neoadjuvant and adjuvant HD201 versus referent trastuzumab",
    tldr: "A phase 3 randomised trial comparing the trastuzumab biosimilar HD201 with referent trastuzumab in early ERBB2-positive breast cancer.",
    summary: "TROIKA randomised patients with newly diagnosed operable ERBB2-positive early breast cancer to neoadjuvant chemotherapy plus HD201 or referent trastuzumab, followed by surgery and adjuvant therapy to complete one year. After establishing equivalence on the primary pathological complete response endpoint, the final analysis reported three-year survival and post-treatment safety.",
    result: "In the per-protocol set (n = 474), three-year event-free survival was 85.6% versus 84.9% (adjusted HR 1.02, 95% CI 0.63 to 1.63) and three-year overall survival was 95.5% (95.6% in abstract) versus 96.0%, without a prespecified survival equivalence margin.",
  },
  {
    ...trial("astrum-007", "NCT03958890", "PMC9941045", "paper-astrum-007-serplulimab-escc-2023"),
    name: "ASTRUM-007", status: "positive", yearReported: 2023,
    sponsor: "Shanghai Henlius Biotech", enrolled: 551,
    enrolledBasis: "randomised",
    enrolledNote: "ClinicalTrials.gov lists an unupdated estimated enrolment of 489 with status UNKNOWN under NCT03958890; the Nature Medicine 2023 report randomised 551 patients.",
    drugs: ["serplulimab", "cisplatin", "fluorouracil"], cancers: ["esophageal", "oesophageal-squamous-cell-carcinoma"],
    setting: "First-line locally advanced or metastatic PD-L1-positive (CPS >= 1) oesophageal squamous cell carcinoma: serplulimab or placebo plus cisplatin and 5-fluorouracil",
    tldr: "A double-blind phase 3 trial in China showing that adding serplulimab to cisplatin and 5-fluorouracil improved progression-free and interim overall survival in PD-L1-positive advanced oesophageal squamous cell carcinoma.",
    summary: "ASTRUM-007 randomised 551 patients across 70 hospitals in China (2:1) to serplulimab or placebo combined with two-weekly cisplatin and 5-fluorouracil. Co-primary endpoints were independent-review progression-free survival and overall survival.",
    result: "Final progression-free survival was 5.8 vs 5.3 months (HR 0.60, 95% CI 0.48 to 0.75; P < 0.0001) and interim overall survival was 15.3 vs 11.8 months (HR 0.68, 95% CI 0.53 to 0.87; P = 0.0020).",
  },
];
