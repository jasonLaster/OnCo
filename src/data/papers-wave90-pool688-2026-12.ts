import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-20";
const paperLink = (pmid: string) => ({ label: `PubMed ${pmid}`, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });
const isrctnUrl = "https://www.isrctn.com/ISRCTN73338115";

export const trialsWave90Pool688: TrialInput[] = [
  {
    kind: "trial",
    id: "gcapps",
    name: "Genetic Cancer Prediction through Population Screening (GCaPPS; ISRCTN73338115)",
    asOf,
    phase: "not-applicable",
    status: "completed",
    yearReported: 2015,
    enrolled: 1034,
    sponsor: "University College London / The Eve Appeal",
    allocation: { method: "randomized", ratio: "1:1", masking: "open-label" },
    setting: "Ashkenazi Jewish adults older than 18 years with four Ashkenazi Jewish grandparents and no known BRCA mutation or first-degree relative with a known BRCA mutation: population-based BRCA1/BRCA2 founder-mutation testing versus standard family-history-based testing",
    tldr: "In a randomised trial of 1,034 Ashkenazi Jewish adults in North London, population-based BRCA1/BRCA2 testing did not worsen short-term anxiety, depression, health anxiety, distress, uncertainty, or quality of life compared with family-history-based testing and identified carriers missed by family-history criteria.",
    summary: "GCaPPS (ISRCTN73338115) randomly assigned 1,034 consenting Ashkenazi Jewish adults (691 women, 343 men; mean age 54.3 years) after pretest genetic counselling to population-based BRCA1/BRCA2 founder-mutation testing (n = 530) or standard family-history-based testing (n = 504), with 1,017 eligible for analysis.\n\nIn the primary analysis, 13 BRCA1/2 carriers were detected in the population-screening arm (2.45%, 95% CI 1.31 to 4.16; 10 of 13 did not meet family-history criteria) and 9 in the family-history arm (1.79%, 95% CI 0.82 to 3.36; group difference P = 0.522). After five additional carriers were detected among 210 family-history-negative control participants tested at 3 years, at least 15 of 27 carriers (56%) did not meet conventional family-history criteria, giving a minimum overall prevalence of 2.61% (27 of 1,034) and a sensitivity of 44.4% for family-history criteria. Random-effects models showed no statistically significant group-by-time differences between arms at 7 days or 3 months on HADS total, anxiety, depression, SF-12 physical or mental quality of life, health anxiety, or MICRA distress and uncertainty, with a borderline group-by-time interaction favouring population screening on MICRA positive experience (P = 0.040).",
    result: "No statistically significant differences between population screening and family-history testing in short-term psychological or quality-of-life outcomes at 7 days or 3 months; at least 15 of 27 (56%) BRCA1/2 carriers would have been missed by family-history criteria alone.",
    arms: [
      { name: "Population-based BRCA1/BRCA2 founder-mutation screening", role: "experimental", n: 530 },
      { name: "Standard family-history-based BRCA1/BRCA2 testing", role: "active-comparator", n: 504 },
    ],
    cancers: ["breast-cancer", "ovarian"],
    keyPapers: ["paper-manchanda-gcapps-brca-population-testing-2015"],
    links: [
      { label: "ISRCTN73338115", url: isrctnUrl },
      paperLink("25435541"),
      { label: "PubMed Central", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4301703/" },
    ],
  },
];

export const papersWave90Pool688: PaperInput[] = [
  {
    kind: "paper",
    id: "paper-manchanda-gcapps-brca-population-testing-2015",
    name: "Population Testing for Cancer Predisposing BRCA1/BRCA2 Mutations in the Ashkenazi-Jewish Community: A Randomized Controlled Trial",
    authors: "Manchanda R, Loggenberg K, Sanderson S, et al.",
    paperType: "rct",
    studyRole: "primary-report",
    journal: "Journal of the National Cancer Institute",
    year: 2015,
    asOf,
    pmid: "25435541",
    doi: "10.1093/jnci/dju379",
    participants: 1034,
    trials: ["gcapps"],
    cancers: ["breast-cancer", "ovarian"],
    registrations: [{ registry: "ISRCTN", id: "ISRCTN73338115", url: isrctnUrl }],
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC4301703",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4301703/",
      accessed: asOf,
    },
    links: [
      { label: "Journal of the National Cancer Institute", url: "https://doi.org/10.1093/jnci/dju379" },
      paperLink("25435541"),
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4301703/" },
      { label: "ISRCTN73338115", url: isrctnUrl },
    ],
    tldr: "In the GCaPPS randomised trial of 1,034 Ashkenazi Jewish adults, population-based BRCA1/BRCA2 testing did not adversely affect short-term anxiety, depression, distress, uncertainty, health anxiety, or quality of life compared with family-history-based testing, and at least 56% of detected carriers did not meet family-history criteria.",
    summary: "Manchanda and colleagues randomly assigned 1,034 self-referred Ashkenazi Jewish adults in North London after pretest genetic counselling to population-based BRCA1/BRCA2 founder-mutation testing (n = 530) or standard family-history-based testing (n = 504), with 1,017 eligible for analysis (17 withdrew).\n\nThirteen BRCA1/2 carriers (7 BRCA1, 6 BRCA2; prevalence 2.45%, 95% CI 1.31 to 4.16) were identified in the population-screening arm—10 of 13 (77%) without a clinically significant family history—compared with 9 carriers (5 BRCA1, 4 BRCA2; prevalence 1.79%, 95% CI 0.82 to 3.36) in the family-history arm (group difference P = 0.522). Among 210 of 438 family-history-negative participants in the family-history arm who completed 3-year follow-up and opted for testing, 5 additional carriers were detected (overall FH-negative prevalence 15 of 740, 2.03%, 95% CI 1.14 to 3.32), indicating that at least 15 of 27 carriers (56%) were missed by conventional family-history criteria (sensitivity 44.4%, 95% CI 26.4 to 63.9%; minimum overall prevalence 27 of 1,034, 2.61%).\n\nRandom-effects regression models showed no statistically significant group-by-time interactions between arms at 7 days or 3 months for HADS total (3-month coefficient -0.881, P = 0.234), HADS anxiety (-0.315, P = 0.491), HADS depression (-0.108, P = 0.790), SF-12 mental (-0.058, P = 0.937) or physical (-0.877, P = 0.178) quality of life, health anxiety (0.090, P = 0.810), MICRA distress (0.945, P = 0.172), or MICRA uncertainty (-0.133, P = 0.845). MICRA positive experience showed a borderline group-by-time interaction favouring population screening at 3 months (coefficient 2.078, 95% CI 0.097 to 4.059, P = 0.040).",
    findings: [
      "BRCA1/2 carrier prevalence was 13 of 530 (2.45%, 95% CI 1.31 to 4.16) in the population-screening arm versus 9 of 504 (1.79%, 95% CI 0.82 to 3.36) in the family-history arm (P = 0.522).",
      "Including 5 additional carriers found among 210 family-history-negative controls tested at 3 years, at least 15 of 27 carriers (56%) did not fulfil family-history criteria (FH-negative prevalence 15 of 740, 2.03%; sensitivity of FH criteria 44.4%, 95% CI 26.4 to 63.9%).",
      "No statistically significant group-by-time differences were observed between arms at 7 days or 3 months on HADS total, anxiety, or depression, SF-12 physical or mental scores, health anxiety, MICRA distress, or MICRA uncertainty.",
      "MICRA positive experience showed a borderline group-by-time interaction at 3 months favouring population screening (coefficient 2.078, 95% CI 0.097 to 4.059, P = 0.040); across both arms, anxiety (P = 0.0001), distress (P = 0.04), and uncertainty (P = 0.005) decreased over time while positive experience increased (P = 0.0001).",
    ],
    whatItMeans: "Population-based BRCA1/BRCA2 testing in Ashkenazi Jewish adults identifies substantially more mutation carriers than family-history-based criteria without worsening short-term anxiety, depression, or quality of life.",
    caveats: [
      "Participants were self-referred volunteers from the North London Ashkenazi Jewish community who received formal pretest genetic counselling before randomisation; generalisability to non-Ashkenazi populations or testing without counselling is uncertain.",
      "Psychosocial outcomes in this report cover short-term follow-up (7 days and 3 months); longer-term 1- to 3-year psychosocial outcomes and uptake of preventive surgery or screening were still in progress.",
      "Only 210 of 438 family-history-negative participants in the family-history arm had reached 3-year follow-up and opted for testing at the time of analysis, so the proportion of carriers missed by family history (15 of 27, 56%) is a minimum estimate.",
      "An accompanying editorial comment was published in JNCI (doi: 10.1093/jnci/dju380).",
    ],
  },
  {
    kind: "paper",
    id: "paper-solanki-breast-cfdna-subtypes-2026",
    name: "Circulating cell-free DNA as an integrative biomarker in breast cancer: correlation with molecular subtypes, mutation status, and treatment response",
    authors: "Solanki R, Kaur A, Gothwal R, et al.",
    paperType: "observational",
    studyRole: "primary-report",
    journal: "Frontiers in Oncology",
    year: 2026,
    asOf,
    pmid: "41788987",
    doi: "10.3389/fonc.2026.1737210",
    participants: 70,
    cancers: ["breast-cancer", "tnbc", "breast-hr-positive", "breast-her2-positive"],
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC12956535",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12956535/",
      accessed: asOf,
    },
    links: [
      { label: "Frontiers in Oncology", url: "https://doi.org/10.3389/fonc.2026.1737210" },
      paperLink("41788987"),
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12956535/" },
    ],
    analysisTiming: {
      medianFollowUpMonths: 6,
      population: "50 histologically confirmed breast cancer patients and 20 age- and sex-matched healthy female controls; 32 patients had paired baseline and post-treatment cfDNA samples (median interval approximately 6 months, range 3 to 9 months)",
    },
    tldr: "In a single-centre Indian cohort of 50 breast cancer patients and 20 healthy controls, baseline plasma cfDNA was markedly higher in cancer cases (AUC 0.97), varied by molecular subtype (highest in TNBC), and was higher in TP53-mutated tumours, while post-treatment cfDNA declined overall in 32 paired cases without a statistically significant difference in reduction between clinical responders and non-responders.",
    summary: "Solanki and colleagues conducted a single-centre case-control and longitudinal biomarker study at Sawai Man Singh Medical College in Jaipur, India, enrolling 50 female patients with histologically confirmed breast cancer (mean age 48.1 years; 46% TNBC, 28% Luminal B, 16% Luminal A, 10% HER2-enriched) and 20 age- and sex-matched healthy female controls, with 32 patients providing paired post-treatment cfDNA samples at a median interval of approximately 6 months.\n\nBaseline cfDNA was significantly higher in breast cancer cases (median 297.00 ng/mL, IQR 148.00 to 404.00) than in healthy controls (median 77.25 ng/mL, IQR 56.12 to 107.62; Mann-Whitney U = 960.00, P < 0.001), with ROC AUC 0.97 (95% CI 0.89 to 0.98) and reported 91% sensitivity, 92% specificity, 96% PPV, and 82% NPV at a 137.0 ng/mL cut-off. Baseline cfDNA differed across molecular subtypes (Kruskal-Wallis P = 0.0018: TNBC 367.0, HER2-enriched 345.0, Luminal B 278.0, Luminal A 125.0 ng/mL). PIK3CA mutations were detected in 18 of 50 patients (36%) and TP53 mutations in 5 of 50 (10%). Baseline cfDNA was higher in TP53-mutated than wild-type cases (350.0 vs 119.0 ng/mL, P = 0.0039) but did not differ by PIK3CA status (300.0 vs 297.0 ng/mL, P = 0.7688). Among 32 paired cases, cfDNA decreased overall post-treatment (mean change -66.27 ng/mL, P = 0.030; decreased in 23 of 32 [72%]), while the median absolute reduction did not differ significantly between responders and non-responders (128.5 vs 64.5 ng/mL, P = 0.284).",
    findings: [
      "Baseline plasma cfDNA was higher in 50 breast cancer patients (median 297.00 ng/mL, IQR 148.00 to 404.00) than in 20 healthy controls (median 77.25 ng/mL, IQR 56.12 to 107.62; P < 0.001), with ROC AUC 0.97 (95% CI 0.89 to 0.98) and reported sensitivity 91% and specificity 92% at 137.0 ng/mL.",
      "Baseline cfDNA differed across molecular subtypes (Kruskal-Wallis P = 0.0018), with highest median levels in TNBC (367.0 ng/mL) and HER2-enriched (345.0 ng/mL) and lowest in Luminal A (125.0 ng/mL).",
      "TP53 mutations were detected in 5 of 50 patients (10%) and PIK3CA mutations in 18 of 50 (36%); baseline cfDNA was higher in TP53-mutated than wild-type cases (350.0 vs 119.0 ng/mL, P = 0.0039) but did not differ by PIK3CA status (300.0 vs 297.0 ng/mL, P = 0.7688).",
      "In 32 patients with paired samples, post-treatment cfDNA declined overall (mean change -66.27 ng/mL, P = 0.030; 23 of 32 [72%] decreased), but median cfDNA reduction did not differ significantly between responders and non-responders (128.5 vs 64.5 ng/mL, P = 0.284).",
    ],
    whatItMeans: "Total plasma cfDNA concentration rises with breast tumour burden and aggressive biology (TNBC and TP53-mutated disease) and often falls after therapy, but these apparent single-centre performance figures require external validation and treatment-stratified follow-up before clinical use.",
    caveats: [
      "Small single-centre Indian case-control cohort (50 breast cancer cases, 20 healthy controls; 32 paired longitudinal samples after 18 exclusions) with apparent, unvalidated ROC/PR thresholds and no treatment-regimen stratification or standardized RECIST response criteria.",
      "Several internal numerical inconsistencies appear in the published text: section 3.2 prints 91% sensitivity and 92% specificity at 137.0 ng/mL alongside a True Positive Rate of 0.7647 and False Positive Rate of 0.15; Table 1 lists ER-positive as 20 (40.0%) and tumour size 2 to 5 cm as 32 (64.0%) whereas section 3.1 states ER and PR positive in 22 (44%) and tumour size >2 to <5 cm in 31 (63.3%, sum 49); and the abstract prints PIK3CA H1047R (2%) whereas section 3.1 prints H1047K (1 case, 2%).",
    ],
  },
];
