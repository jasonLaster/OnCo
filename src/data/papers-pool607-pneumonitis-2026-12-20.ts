import type { PaperInput } from "@/lib/schema";

export const papersPool607: PaperInput[] = [
  {
    kind: "paper",
    id: "paper-fu-ici-chest-rt-cip",
    name: "Checkpoint inhibitor pneumonitis in lung cancer patients receiving immune checkpoint inhibitors prior to chest radiotherapy.",
    pmid: "42204659",
    doi: "10.1186/s12885-026-16267-w",
    year: 2026,
    journal: "BMC Cancer",
    authors: "Fu YC, Xie SD, Guo XY, et al.",
    paperType: "real-world",
    studyRole: "primary-report",
    findings: [
      "Among 52 lung cancer patients who received platinum chemotherapy and immune checkpoint inhibitors before chest radiotherapy, 11 (21.2%) developed checkpoint inhibitor pneumonitis, including 2 fatal cases and 3 patients who could not complete radiotherapy.",
      "A higher lung volume receiving at least 20 Gy (28% or higher versus below 28%) was associated with checkpoint inhibitor pneumonitis (P = 0.042)."
    ],
    caveats: [
      "Single-centre retrospective cohort of 52 patients mixing non-small-cell and small-cell lung cancer across stages I to IV without a control group.",
      "Supplementary Tables 1 and 2 describe symptom timing and blood markers in the 11 patients with pneumonitis. They do not provide a comparison group for these measurements."
    ],
    whatItMeans: "Patients who receive immunotherapy before thoracic radiotherapy face a substantial risk of serious lung inflammation, especially when a larger share of the lung receives 20 Gy or more, though this small retrospective series cannot prove cause and effect.",
    cancers: ["nsclc", "sclc"],
    links: [
      {
        label: "Full text",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC13430774/"
      }
    ],
    asOf: "2026-12-20",
    tldr: "In a retrospective series of 52 lung cancer patients given immunotherapy before chest radiotherapy, 11 (21.2%) developed checkpoint inhibitor pneumonitis and higher lung radiation exposure was linked to higher risk.",
    summary: "Between October 2018 and September 2024, 52 patients with non-small-cell or small-cell lung cancer received platinum-based chemotherapy plus immune checkpoint inhibitors prior to chest radiotherapy. Median follow-up was 21 months (range 5 to 71 months). Eleven patients developed checkpoint inhibitor pneumonitis (2 fatal, 2 grade 4, 6 grade 3, and 1 grade 2), and peak hypersensitive C-reactive protein levels were higher in patients who developed pneumonitis."
  },
  {
    kind: "paper",
    id: "paper-bacon-breast-rt-pneumonitis",
    name: "Predictors of pneumonitis in patients treated with systemic therapy and radiotherapy for localized triple negative or HER2 positive breast cancer.",
    pmid: "41579559",
    doi: "10.1016/j.breast.2026.104706",
    year: 2026,
    journal: "Breast",
    authors: "Bacon H, Ye XY, Liu ZA, et al.",
    paperType: "real-world",
    studyRole: "primary-report",
    findings: [
      "Across 863 patients treated with adjuvant radiotherapy for stage I to III HER2-positive or triple-negative breast cancer, grade 2 or higher pneumonitis within 1 year occurred in 2.8% overall (23 grade 2 and 1 grade 3 event; no grade 4 or 5 events).",
      "Grade 2 pneumonitis occurred in 10 of 90 patients (11.1%) receiving trastuzumab emtansine and 1 of 42 patients (2.4%) receiving pembrolizumab; multivariable analysis linked trastuzumab emtansine (odds ratio 4.16) and clinical stage III versus II (odds ratio 2.69) to higher risk, while pembrolizumab showed no statistically significant association."
    ],
    caveats: [
      "Single-institution retrospective chart review without randomisation or adjustment for multiple comparisons, with 24 grade 2 or higher pneumonitis events overall.",
      "The abstract prints an upper 95% confidence limit of 7.02 for clinical stage III versus II on multivariable analysis whereas the Results text and Table 3 print 7.00."
    ],
    whatItMeans: "Symptomatic pneumonitis after breast radiotherapy was uncommon overall and infrequent with pembrolizumab, but occurred more often when trastuzumab emtansine was given with locoregional radiotherapy.",
    cancers: ["breast-cancer", "tnbc"],
    links: [
      {
        label: "Full text",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12861300/"
      }
    ],
    asOf: "2026-12-20",
    tldr: "In 863 patients receiving radiotherapy for localised HER2-positive or triple-negative breast cancer, grade 2 or higher pneumonitis occurred in 2.8% overall and was significantly more common with trastuzumab emtansine (11.1%) than without.",
    summary: "This single-institution retrospective cohort examined 528 HER2-positive and 335 triple-negative stage I to III breast cancer patients treated with curative-intent adjuvant radiotherapy from 2019 to 2024 (median follow-up 1.7 years). All 10 cases of grade 2 pneumonitis in the trastuzumab emtansine group occurred after locoregional radiotherapy, and 6 of those 10 patients discontinued trastuzumab emtansine prematurely because of pneumonitis."
  },
  {
    kind: "paper",
    id: "paper-yano-durvalumab-pneumonitis-biomarkers",
    name: "Biomarker study on pneumonitis in durvalumab maintenance therapy after chemoradiotherapy for stage III non-small cell lung cancer.",
    pmid: "41419873",
    doi: "10.1186/s12885-025-15467-0",
    year: 2025,
    journal: "BMC Cancer",
    authors: "Yano R, Tokito T, Murotani K, et al.",
    paperType: "real-world",
    studyRole: "biomarker-substudy",
    findings: [
      "Among 29 patients with stage III non-small-cell lung cancer who consented to serial blood sampling during durvalumab maintenance after concurrent chemoradiotherapy, 10 (34.5%) developed grade 2 or higher pneumonitis (8 grade 2 and 2 grade 3).",
      "No baseline cytokine differed significantly before chemoradiotherapy; nominal univariate associations appeared after radiotherapy for TNFRSF8 and at 6 weeks of durvalumab for CXCL9, CXCL10, CXCL11, TNFSF12, IL-1Ra, IFN-gamma, TNFRSF8, and CCL19, though none survived false discovery rate adjustment in Supplementary Table S1."
    ],
    caveats: [
      "Small single-centre observational biomarker cohort of 29 patients (out of 50 treated with durvalumab maintenance) with no external validation and no control group.",
      "The Methods section describes stage IIIB to IIIC enrolment whereas Table 1 includes 7 stage IIIA patients. After false discovery rate adjustment in Supplementary Table S1, all reported cytokine associations had false discovery rates of 0.24 or higher."
    ],
    whatItMeans: "Serial blood cytokine changes after radiotherapy and durvalumab are exploratory signals only and are not validated to predict pneumonitis in clinical practice.",
    cancers: ["nsclc"],
    links: [
      {
        label: "Full text",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12831408/"
      }
    ],
    asOf: "2026-12-20",
    tldr: "In 29 stage III non-small-cell lung cancer patients on durvalumab after chemoradiotherapy, 10 developed grade 2 or higher pneumonitis and several post-treatment cytokines showed nominal univariate associations that did not survive multiple-testing adjustment.",
    summary: "Prospective single-centre biomarker study evaluating 88 plasma cytokines and chemokines before concurrent chemoradiotherapy, after radiotherapy, and 6 weeks after starting durvalumab maintenance. Median time from chemoradiotherapy completion to pneumonitis onset was 53 days (range 14 to 169 days)."
  },
  {
    kind: "paper",
    id: "paper-hirakawa-nlr-severe-cip-nsclc",
    name: "Baseline Neutrophil-To-Lymphocyte Ratio as a Risk Stratification Marker for Severe Checkpoint Inhibitor Pneumonitis in Patients With Non-Small Cell Lung Cancer: A Two-Cohort Study With Retrospective Discovery and Prospective Validation.",
    pmid: "42241716",
    doi: "10.1002/resp.70267",
    year: 2026,
    journal: "Respirology",
    authors: "Hirakawa T, Yamaguchi K, Takao S, et al.",
    paperType: "real-world",
    studyRole: "primary-report",
    findings: [
      "Severe checkpoint inhibitor pneumonitis (grade 3 to 5 within 3 months of starting immunotherapy) occurred in 7 of 102 patients (6.9%) in the retrospective discovery cohort and 11 of 191 patients (5.8%) in the prospective multicentre validation cohort.",
      "A baseline neutrophil-to-lymphocyte ratio of 4.75 or higher was associated with higher severe pneumonitis rates in the discovery cohort (15.0% versus 1.6%, P = 0.009), the prospective validation cohort (10.3% versus 3.3%, P = 0.046), and the pooled multivariable analysis (odds ratio 5.369, 95% CI 1.949 to 17.226, P = 0.001)."
    ],
    caveats: [
      "Observational two-cohort study with 18 severe pneumonitis events overall; the discovery cohort received immunotherapy monotherapy across treatment lines whereas the prospective validation cohort received first-line regimens and excluded preexisting interstitial lung disease.",
      "The baseline neutrophil-to-lymphocyte ratio threshold of 4.75 was derived in the discovery cohort and has not been tested prospectively to guide treatment selection."
    ],
    whatItMeans: "A higher pretreatment neutrophil-to-lymphocyte ratio was consistently associated with early severe pneumonitis in non-small-cell lung cancer patients starting immunotherapy, though most patients above the threshold still did not develop severe pneumonitis.",
    cancers: ["nsclc"],
    links: [
      {
        label: "Full text",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC13535713/"
      }
    ],
    asOf: "2026-12-20",
    tldr: "Across retrospective discovery (102 patients) and prospective validation (191 patients) non-small-cell lung cancer cohorts, a baseline neutrophil-to-lymphocyte ratio of 4.75 or higher was associated with higher rates of early severe checkpoint inhibitor pneumonitis.",
    summary: "This two-cohort observational study evaluated whether pretreatment neutrophil-to-lymphocyte ratio predicts grade 3 to 5 checkpoint inhibitor pneumonitis within 3 months of starting immunotherapy in unresectable advanced or recurrent non-small-cell lung cancer. Mild (grade 1 to 2) pneumonitis rates did not differ significantly by the 4.75 threshold."
  }
];

export const linksPool607: Record<string, string[]> = {
  "nsclc": [
    "paper-fu-ici-chest-rt-cip",
    "paper-yano-durvalumab-pneumonitis-biomarkers",
    "paper-hirakawa-nlr-severe-cip-nsclc"
  ],
  "breast-cancer": [
    "paper-bacon-breast-rt-pneumonitis"
  ]
};
