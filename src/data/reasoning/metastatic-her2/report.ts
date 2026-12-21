import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for HER2-Positive Metastatic Breast Cancer.
 * Covers first-line THP vs T-DXd + pertuzumab, later-line T-DXd, active/stable brain metastases,
 * and tucatinib triplet sequencing.
 */
export const report: DecisionReportNarrative = {
  decisionId: "metastatic-her2-decision",
  questionTitle: "Which systemic regimen fits HER2-positive metastatic breast cancer by line and brain-metastasis status?",
  lede: {
    text: "Systemic sequencing in HER2-positive metastatic breast cancer depends on treatment line, prior HER2 antibody-drug conjugate exposure, and whether brain metastases are absent, stable, or active—weighing mature overall survival data for THP, T-DXd, and the tucatinib triplet against interstitial lung disease risk and missing sequencing trials.",
    claims: ["mher2-thp-os", "mher2-db09-pfs", "mher2-db03-os", "mher2-climb-os"],
  },
  optionGroups: [
    {
      id: "first-line-systemic",
      label: "First-line metastatic therapy",
      summary: "CLEOPATRA's eight-year survival benchmark for THP alongside interim first-line PFS data for T-DXd plus pertuzumab.",
      options: ["mher2-thp", "mher2-tdxd-pertuzumab"],
    },
    {
      id: "later-line-tdxd",
      label: "Later-line T-DXd (after trastuzumab + taxane or active brain lesions)",
      summary: "Randomized DESTINY-Breast03 outcomes after docetaxel or paclitaxel, plus single-arm DESTINY-Breast12 outcomes for active brain metastases.",
      options: [
        "mher2-tdxd-after-docetaxel",
        "mher2-tdxd-after-paclitaxel",
        "mher2-tdxd-active",
      ],
    },
    {
      id: "tucatinib-triplet",
      label: "Tucatinib, trastuzumab & capecitabine (by brain status & prior T-DXd)",
      summary: "Randomized HER2CLIMB outcomes after T-DM1 across brain-metastasis subgroups, plus observational French cohort data after T-DXd.",
      options: [
        "mher2-tucatinib-clear",
        "mher2-tucatinib-stable",
        "mher2-tucatinib-untreated",
        "mher2-tucatinib-progressing",
        "mher2-after-tdxd",
      ],
    },
  ],
  comparabilityHeadline: "Each regimen reflects its own line-specific trial; no randomized trial compares T-DXd with tucatinib for active brain metastases or tests post-T-DXd sequencing.",
  comparabilityNarrative: {
    text: "CLEOPATRA and DESTINY-Breast09 evaluated first-line regimens at different follow-up maturities (eight-year survival vs interim PFS). In later lines, DESTINY-Breast03 compared T-DXd against T-DM1 after a taxane without prior ADCs, while HER2CLIMB compared tucatinib against placebo after T-DM1. Searches found no randomized comparison of T-DXd alone against tucatinib plus trastuzumab and capecitabine for active brain metastases, and no randomized trial establishing the next regimen after progression on T-DXd.",
    claims: [
      "mher2-thp-os",
      "mher2-db09-pfs",
      "mher2-db03-os",
      "mher2-climb-os",
      "mher2-no-active-head-to-head",
      "mher2-no-post-tdxd-randomization",
    ],
  },
  options: {
    "mher2-thp": {
      shortName: "Docetaxel + trastuzumab + pertuzumab (1L)",
      studyLabel: "CLEOPATRA",
      comparisonLabel: "vs Placebo + trastuzumab + docetaxel",
      cardSummary: {
        text: "Extended median PFS (18.5 vs 12.4 months, HR 0.62) and eight-year overall survival (37% vs 23%, hazard ratio for death 0.69) in CLEOPATRA, though DESTINY-Breast09 reported longer interim PFS with T-DXd plus pertuzumab.",
        claims: ["mher2-thp-pfs", "mher2-thp-os", "mher2-db09-pfs"],
      },
      detailNarrative: {
        text: "CLEOPATRA provides mature eight-year overall survival evidence for first-line docetaxel, trastuzumab, and pertuzumab in patients without brain metastases, whereas interim DESTINY-Breast09 data showed longer progression-free survival with T-DXd plus pertuzumab.",
        claims: ["mher2-thp-pfs", "mher2-thp-os", "mher2-db09-pfs"],
      },
    },
    "mher2-tdxd-pertuzumab": {
      shortName: "T-DXd + pertuzumab (1L)",
      studyLabel: "DESTINY-Breast09",
      comparisonLabel: "vs Taxane + trastuzumab + pertuzumab",
      cardSummary: {
        text: "Interim analysis lengthened median PFS to 40.7 vs 26.9 months (HR 0.56) over taxane-trastuzumab-pertuzumab without yet proving longer overall survival; adjudicated ILD occurred in 12.1% (two deaths) vs 1.0%.",
        claims: ["mher2-db09-pfs", "mher2-db09-ild"],
      },
      detailNarrative: {
        text: "In first-line DESTINY-Breast09 (including stable treated brain metastases), T-DXd plus pertuzumab substantially delayed progression at interim analysis, balanced against higher interstitial lung disease risk and the lack of randomized evidence guiding what to give after T-DXd progression.",
        claims: ["mher2-db09-pfs", "mher2-db09-ild", "mher2-no-post-tdxd-randomization"],
      },
      watchFor: {
        text: "Adjudicated drug-related interstitial lung disease or pneumonitis occurred in 12.1% (including two deaths) versus 1.0% with taxane-trastuzumab-pertuzumab.",
        claims: ["mher2-db09-ild"],
      },
    },
    "mher2-tdxd-after-docetaxel": {
      shortName: "T-DXd after trastuzumab + docetaxel",
      studyLabel: "DESTINY-Breast03",
      comparisonLabel: "vs T-DM1 (no prior ADC)",
      cardSummary: {
        text: "Extended median PFS (28.8 vs 6.8 months, HR 0.33) and median overall survival (52.6 vs 42.7 months, HR 0.73) over T-DM1 in ADC-naive disease; adjudicated ILD occurred in 16.7% vs 3.4%.",
        claims: ["mher2-db03-pfs", "mher2-db03-os", "mher2-db03-ild"],
      },
      detailNarrative: {
        text: "DESTINY-Breast03 confirmed major progression-free and overall survival gains for T-DXd over T-DM1 after prior trastuzumab and a taxane (including stable treated brain metastases), in patients who had not received a prior HER2 antibody-drug conjugate.",
        claims: ["mher2-db03-pfs", "mher2-db03-os", "mher2-db03-median", "mher2-db03-ild"],
      },
      watchFor: {
        text: "Adjudicated drug-related interstitial lung disease or pneumonitis reached 16.7% on T-DXd versus 3.4% on T-DM1 with longer follow-up.",
        claims: ["mher2-db03-ild"],
      },
    },
    "mher2-tdxd-after-paclitaxel": {
      shortName: "T-DXd after trastuzumab + paclitaxel",
      studyLabel: "DESTINY-Breast03",
      comparisonLabel: "vs T-DM1 (no prior ADC)",
      cardSummary: {
        text: "Same DESTINY-Breast03 evidence after trastuzumab and a taxane without prior ADC exposure: median PFS 28.8 vs 6.8 months (HR 0.33), median OS 52.6 vs 42.7 months (HR 0.73), and ILD in 16.7% vs 3.4%.",
        claims: ["mher2-db03-pfs", "mher2-db03-os", "mher2-db03-ild"],
      },
      detailNarrative: {
        text: "For patients progressing after trastuzumab and paclitaxel without prior ADC exposure, DESTINY-Breast03 demonstrated both progression-free and overall survival advantages over T-DM1 alongside elevated interstitial lung disease monitoring needs.",
        claims: ["mher2-db03-pfs", "mher2-db03-os", "mher2-db03-median", "mher2-db03-ild"],
      },
      watchFor: {
        text: "Adjudicated drug-related interstitial lung disease or pneumonitis occurred in 16.7% on T-DXd versus 3.4% on T-DM1.",
        claims: ["mher2-db03-ild"],
      },
    },
    "mher2-tdxd-active": {
      shortName: "T-DXd for active brain metastases",
      studyLabel: "DESTINY-Breast12",
      comparisonLabel: "Single-arm cohort (no control arm)",
      cardSummary: {
        text: "In single-arm DESTINY-Breast12, 12-month PFS in active brain metastases was 59.6% overall and 60.1% for CNS disease (full brain cohort 61.6% and 58.9%), with ILD in 16.0% including 2.3% fatal events.",
        claims: ["mher2-db12-active", "mher2-db12-brain", "mher2-db12-ild"],
      },
      detailNarrative: {
        text: "DESTINY-Breast12 provides prospective single-arm activity for T-DXd in untreated or progressing brain metastases not needing immediate local therapy, but has no control arm and no randomized head-to-head comparison against the tucatinib triplet.",
        claims: ["mher2-db12-active", "mher2-db12-brain", "mher2-db12-ild", "mher2-no-active-head-to-head"],
      },
      watchFor: {
        text: "Investigator-reported interstitial lung disease or pneumonitis affected 16.0% of the brain-metastasis cohort, including fatal events in 2.3%.",
        claims: ["mher2-db12-ild"],
      },
    },
    "mher2-tucatinib-clear": {
      shortName: "Tucatinib triplet (no brain metastases)",
      studyLabel: "HER2CLIMB",
      comparisonLabel: "vs Placebo + trastuzumab + capecitabine",
      cardSummary: {
        text: "Across the full HER2CLIMB trial after T-DM1, tucatinib improved PFS (HR 0.54 primary; 0.57 later) and final median OS (24.7 vs 19.2 months, HR 0.73); exploratory active-brain benefit cannot isolate benefit without brain metastases.",
        claims: ["mher2-climb-pfs", "mher2-climb-os", "mher2-active-os"],
      },
      detailNarrative: {
        text: "Adding tucatinib to trastuzumab and capecitabine extended progression-free and overall survival across the overall HER2CLIMB trial population after trastuzumab, pertuzumab, and T-DM1, though the separate stable-brain subgroup survival estimate was inconclusive (HR 0.70).",
        claims: ["mher2-climb-pfs", "mher2-climb-os", "mher2-stable-os"],
      },
    },
    "mher2-tucatinib-stable": {
      shortName: "Tucatinib triplet (stable brain mets)",
      studyLabel: "HER2CLIMB",
      comparisonLabel: "vs Placebo + trastuzumab + capecitabine",
      cardSummary: {
        text: "Reduced CNS progression or death in treated stable brain metastases (HR 0.41) alongside full-trial survival benefit (HR 0.73), though the stable-brain subgroup survival estimate alone was inconclusive (HR 0.70).",
        claims: ["mher2-stable-cns", "mher2-climb-os", "mher2-stable-os"],
      },
      detailNarrative: {
        text: "In HER2CLIMB patients with treated, stable brain metastases after T-DM1, tucatinib delayed brain progression or death (HR 0.41) while the overall trial showed survival benefit, though the stable subgroup alone did not establish an independent survival difference.",
        claims: ["mher2-stable-cns", "mher2-climb-os", "mher2-stable-os"],
      },
    },
    "mher2-tucatinib-untreated": {
      shortName: "Tucatinib triplet (untreated brain mets)",
      studyLabel: "HER2CLIMB active/untreated subgroup",
      comparisonLabel: "vs Placebo + trastuzumab + capecitabine",
      cardSummary: {
        text: "Exploratory HER2CLIMB analyses favoured tucatinib in active brain metastases (CNS PFS HR 0.34; OS HR 0.52) and in the 66 untreated patients (median CNS PFS 9.6 vs 3.1 months; OS 19.7 vs 13.4 months); no RCT compares it with T-DXd.",
        claims: ["mher2-active-cns", "mher2-active-os", "mher2-untreated-cns", "mher2-untreated-os", "mher2-no-active-head-to-head"],
      },
      detailNarrative: {
        text: "For untreated brain metastases not needing immediate local therapy after T-DM1, HER2CLIMB showed randomized overall survival benefit in the full trial plus exploratory CNS progression and survival gains in the active and untreated subsets, without a direct randomized trial against T-DXd.",
        claims: ["mher2-climb-os", "mher2-active-cns", "mher2-active-os", "mher2-untreated-cns", "mher2-no-active-head-to-head"],
      },
    },
    "mher2-tucatinib-progressing": {
      shortName: "Tucatinib triplet (progressing brain mets)",
      studyLabel: "HER2CLIMB active subgroup",
      comparisonLabel: "vs Placebo + trastuzumab + capecitabine",
      cardSummary: {
        text: "Supported by full-trial OS (24.7 vs 19.2 months, HR 0.73) and exploratory combined active-brain CNS PFS (HR 0.34) and OS (HR 0.52) after T-DM1; no randomized trial compares it directly with T-DXd.",
        claims: ["mher2-climb-os", "mher2-active-cns", "mher2-active-os", "mher2-no-active-head-to-head"],
      },
      detailNarrative: {
        text: "When brain metastases progress after local therapy without requiring immediate retreatment, HER2CLIMB's combined active subgroup showed exploratory CNS and survival gains, though untreated-only medians cannot isolate benefit in the post-local-therapy subset and no head-to-head trial versus T-DXd exists.",
        claims: ["mher2-climb-os", "mher2-active-cns", "mher2-active-os", "mher2-untreated-os", "mher2-no-active-head-to-head"],
      },
    },
    "mher2-after-tdxd": {
      shortName: "Tucatinib triplet after T-DXd",
      studyLabel: "French real-world cohort",
      comparisonLabel: "Single-arm cohort (no control arm)",
      cardSummary: {
        text: "In an uncontrolled French cohort after prior T-DXd, median PFS on tucatinib, trastuzumab, and capecitabine was 4.7 months; HER2CLIMB does not provide a randomized post-T-DXd effect.",
        claims: ["mher2-post-tdxd", "mher2-no-post-tdxd-randomization"],
      },
      detailNarrative: {
        text: "Because HER2CLIMB enrolled patients after T-DM1 rather than T-DXd, sequencing the tucatinib triplet after T-DXd relies on observational cohort data (median PFS 4.7 months) with no randomized comparison establishing next-line therapy.",
        claims: ["mher2-post-tdxd", "mher2-no-post-tdxd-randomization"],
      },
    },
  },
  visitPrompt: "“Given my prior HER2 treatments, current brain-MRI findings, and lung health, how do we choose between THP, T-DXd, and the tucatinib triplet—and what evidence applies to what comes next?”",
  reviewedOn: "2026-12-20",
};
