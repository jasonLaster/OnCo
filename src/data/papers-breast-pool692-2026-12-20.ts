import type { PaperInput } from "@/lib/schema";

export const papersPool692: PaperInput[] = [
  {
    id: "paper-sauer-us-lcnb-breast-bjc-2005",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Ultrasound-guided large-core needle biopsies of breast lesions: analysis of 962 cases to determine the number of samples for reliable tumour classification",
    journal: "British Journal of Cancer",
    authors: "Sauer G, Deissler H, Strunz K, et al.",
    year: 2005,
    pmid: "15611793",
    doi: "10.1038/sj.bjc.6602303",
    paperType: "observational",
    studyRole: "primary-report",
    participants: 906,
    cancers: ["breast-cancer"],
    drugs: [],
    trials: [],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC2361842/",
      },
    ],
    tldr: "In a single-institution series of 962 breast lesions in 906 patients undergoing three-dimensional ultrasound-guided 14-gauge core needle biopsy, sensitivity for infiltrating breast lesions was 96.1% with 100% specificity, 603 of 616 malignancies (97.9%) were identified at biopsy, and clinically significant complications occurred in 1 patient (0.1%).",
    summary:
      "Over 28 months, 906 patients with 962 palpable or nonpalpable sonographically detectable breast lesions (BI-RADS III or higher) underwent automated 14-gauge large-core needle biopsy with three-dimensional ultrasound validation of post-firing needle position. Open surgical excision follow-up was available for 659 lesions, and patients with benign concordant biopsies were advised to return every 3 months (median follow-up 21 months, range 8 to 36 months).",
    whatItMeans:
      "Ultrasound-guided 14-gauge core needle biopsy with three-dimensional needle-position verification accurately diagnosed most breast malignancies with a very low rate of clinically significant complications, while discordant imaging and histology prompted surgical excision that caught 8 of the 11 false-negative misses.",
    caveats: [
      "Single-institution observational diagnostic cohort without a randomised comparator arm.",
      "Of 353 patients with benign core biopsy findings, 121 (34%) did not return for follow-up examinations and were excluded from statistical analysis after institutional database cross-reference found no breast cancer.",
      "Reported sensitivity differs between sections: the abstract states 98.2% sensitivity for breast malignancies with three cores per lesion, whereas the Results section reports 96.1% sensitivity (printing 24/616, which corresponds to the false-negative fraction) for infiltrating breast lesions and 603 of 616 (97.9%) malignancies identified by core biopsy.",
      "In the surgical follow-up cohort (n = 659), printed percentages for complete agreement (635 of 659, printed as 96.2%) and clear disagreement (11 of 659, printed as 1.8%) differ slightly from exact arithmetic (96.4% and 1.7%).",
    ],
    analysisTiming: {
      medianFollowUpMonths: 21,
    },
    findings: [
      "Sensitivity of three-dimensional ultrasound-guided large-core needle biopsy for infiltrating breast lesions was 96.1% with 100% specificity; overall, 603 of 616 (97.9%) malignancies among the 962 analysed lesions were identified by core biopsy and surgically excised.",
      "Among 659 lesions with open surgical excision follow-up, complete histological agreement was observed in 635 (96.2%), partial agreement in 13 (2%; 11 DCIS underestimates and 2 high-risk underestimates), and clear disagreement (false-negative biopsy misses: 9 infiltrating carcinomas and 2 DCIS) in 11 (1.8%).",
      "Clinically significant complications requiring medical intervention occurred in 1 of 906 biopsied patients (0.1%), an infection requiring surgical drainage and antibiotics.",
    ],
  },
  {
    id: "paper-archer-early-apoptosis-proliferation-breast-bjc-2003",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Early changes in apoptosis and proliferation following primary chemotherapy for breast cancer",
    journal: "British Journal of Cancer",
    authors: "Archer CD, Parton M, Smith IE, et al.",
    year: 2003,
    pmid: "12966422",
    doi: "10.1038/sj.bjc.6601173",
    paperType: "observational",
    studyRole: "biomarker-substudy",
    participants: 66,
    cancers: ["breast-cancer"],
    drugs: ["doxorubicin", "epirubicin", "tamoxifen"],
    trials: [],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC2376965/",
      },
    ],
    tldr: "In 66 women with nonmetastatic primary breast cancer undergoing primary chemotherapy with paired pretreatment and 24-hour core biopsies, clinical response rate was 86% (25% clinical complete remission) and pathological complete response was 7.5%; apoptosis rose and Ki67 fell at 24 hours, but early biomarker changes did not correlate with clinical response or survival.",
    summary:
      "Between February 1995 and March 2001 at the Royal Marsden Hospital, 108 patients with nonmetastatic invasive breast cancer of 3 cm or larger consented to core biopsies before and 24 hours after starting primary anthracycline-based (or mitoxantrone) chemotherapy; 66 patients had sufficient invasive tumour tissue in both biopsies for immunohistochemical analysis of apoptosis, Ki67, oestrogen receptor, and HER2, with a median follow-up of 36 months (range 1 to 74 months).",
    whatItMeans:
      "Primary chemotherapy triggered measurable increases in apoptosis and reductions in proliferation within 24 hours, but these early biological shifts did not predict clinical response or survival in this small cohort. Higher pretreatment proliferation and growth index correlated modestly with clinical response.",
    caveats: [
      "Small single-centre observational biomarker cohort (66 evaluable of 108 consented patients) with no formal sample-size powering and heterogeneous chemotherapy regimens plus concurrent or sequential tamoxifen in 49 patients (74%).",
      "Pathological complete response (5 of 66, 7.5%) was lowered because 12 patients did not undergo surgery, including 9 patients with clinical complete remission treated with radiotherapy alone in a separate study.",
      "Percentages for clinical complete response and partial response differ between Results text (16 [25%] and 41 [63%], matching n = 65 evaluable patients) and Table 2 (16 [24%] and 41 [62%], dividing by n = 66 despite the table heading n = 65); similarly, Results text prints r = -0.31 for pretreatment Ki67 versus clinical response whereas the abstract prints r = 0.31.",
      "Time origin for progression-free and overall survival was not explicitly stated in the article.",
    ],
    analysisTiming: {
      medianFollowUpMonths: 36,
    },
    findings: [
      "Of 65 response-evaluable patients (1 patient died early on treatment), 57 (86%) achieved a clinical response: 16 (25% in Results text; 24% in Table 2) achieved clinical complete remission and 41 (63% in Results text; 62% in Table 2) achieved partial response; pathological complete response was 5 of 66 (7.5%).",
      "At a median follow-up of 36 months (21 relapses and 15 deaths in 66 patients), progression-free survival was 87% at 1 year, 74% at 2 years, and 65% at 3 years; overall survival was 93% at 1 year, 83% at 2 years, and 77% at 3 years.",
      "Apoptotic index rose significantly at 24 hours (P < 0.001) while Ki67 (P = 0.002) and growth index (P < 0.001) fell, but 24-hour changes did not correlate with clinical response or survival; pretreatment Ki67 and growth index correlated with clinical response (P < 0.025).",
    ],
  },
  {
    id: "paper-chen-cgas-sting-breast-npjbc-2024",
    kind: "paper",
    asOf: "2026-12-20",
    name: "cGAS-STING pathway expression correlates with genomic instability and immune cell infiltration in breast cancer",
    journal: "NPJ Breast Cancer",
    authors: "Chen M, Yu S, van der Sluis T, et al.",
    year: 2024,
    pmid: "38167507",
    doi: "10.1038/s41523-023-00609-z",
    paperType: "observational",
    studyRole: "biomarker-substudy",
    participants: 380,
    cancers: ["breast-cancer"],
    drugs: [],
    trials: [],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10761738/",
      },
    ],
    tldr: "In a retrospective cohort of 380 primary non-metastatic breast cancers (356 in survival analysis, median follow-up 140.6 months), cGAS-STING pathway markers correlated with replication stress and immune cell infiltration and were highest in triple-negative disease, but pSTAT1 did not independently predict breast cancer-specific survival in multivariate analysis (HR 0.644, 95% CI 0.244 to 1.702; P = 0.375).",
    summary:
      "Consecutive primary non-metastatic breast tumours (182 ER-positive/HER2-negative, 107 HER2-positive, and 91 triple-negative; n = 380) from the University Medical Center Groningen (2006 to 2017) were stained on tissue microarrays for STING, pTBK1, pSTAT1, replication stress markers, proto-oncogenes, and immune cell subsets, and compared with transcriptomic data from TCGA (n = 1082), METABRIC (n = 1904), and the I-SPY2 trial (n = 71). Breast cancer-specific survival was analysed by Cox regression in 356 patients.",
    whatItMeans:
      "Although inflammatory cGAS-STING signalling was higher in triple-negative breast cancers and correlated with genomic instability and tumour-infiltrating lymphocytes, low versus high pSTAT1 was not an independent prognostic factor for breast cancer-specific survival after adjusting for subtype, grade, and stage.",
    caveats: [
      "Retrospective single-centre tissue microarray cohort excluding patients who received neoadjuvant treatment or had two primary breast cancers (356 of 380 included in survival analysis); per-group sample sizes and breast cancer-specific death counts were not printed in Table 4.",
      "Time origin for breast cancer-specific survival was not explicitly stated in the article.",
      "This extraction covers the main article and Tables 1 to 4; supplementary PDF files (41523_2023_609_MOESM1_ESM.pdf and 41523_2023_609_MOESM2_ESM.pdf) are outside its scope.",
    ],
    analysisTiming: {
      medianFollowUpMonths: 140.6,
    },
    findings: [
      "In 356 patients with a median follow-up of 140.6 months (range 2.7 to 179.2 months), low versus high pSTAT1 expression was associated with longer breast cancer-specific survival in univariate analysis (HR 0.328, 95% CI 0.145 to 0.745; P = 0.008) but not in multivariate analysis adjusting for subtype, grade, and stage (HR 0.644, 95% CI 0.244 to 1.702; P = 0.375).",
      "In the same multivariate Cox model, triple-negative subtype versus ER-positive/HER2-negative (HR 4.131, 95% CI 1.089 to 15.676; P = 0.037), stage II versus stage I (HR 3.862, 95% CI 1.217 to 12.256; P = 0.022), and stage III versus stage I (HR 3.846, 95% CI 1.256 to 11.782; P = 0.018) were independently associated with worse breast cancer-specific survival.",
      "pSTAT1 expression correlated positively with replication stress markers (gamma-H2AX r = 0.326, pRPA r = 0.219; both P < 0.0001), c-Myc (r = 0.296, P < 0.0001), nuclear Cyclin E1 (r = 0.295, P < 0.0001), CD4+ cells (r = 0.369, P < 0.001), CD20+ cells (r = 0.326, P < 0.001), CD57+ cells (r = 0.188, P < 0.001), and tumour-infiltrating lymphocytes (r = 0.293, P < 0.001).",
    ],
  },
];
