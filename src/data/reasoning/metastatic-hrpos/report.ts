import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for HR-Positive, HER2-Negative Metastatic Breast Cancer Sequencing.
 * Covers first-line CDK4/6 inhibitors (MONALEESA-2, MONARCH 3, PALOMA-2), second-line biomarker-guided and switch options
 * (EMERALD, CAPItello-291, SOLAR-1, postMONARCH), and ADCs (DESTINY-Breast06, DESTINY-Breast04, TROPiCS-02).
 */
export const report: DecisionReportNarrative = {
  decisionId: "metastatic-hrpos-sequencing-decision",
  questionTitle: "How do first-line CDK4/6 choices, tumour mutations, and HER2-low status guide metastatic HR+ breast cancer sequencing?",
  lede: {
    text: "Sequencing HR-positive, HER2-negative metastatic breast cancer moves across three clinical gates: first-line CDK4/6 inhibition plus endocrine therapy, biomarker testing at progression (ESR1 and PIK3CA/AKT1/PTEN) or CDK4/6 switching, and later-line antibody-drug conjugates anchored by HER2-low status and prior chemotherapy.",
    claims: [
      "mhrpos-ribociclib-os",
      "mhrpos-elacestrant-pfs",
      "mhrpos-capivasertib-pfs",
      "mhrpos-tdxd-low-before-chemo",
      "mhrpos-sg-os",
    ],
  },
  optionGroups: [
    {
      id: "first-line-cdk46",
      label: "First-line CDK4/6 inhibitor + aromatase inhibitor",
      summary: "Placebo-controlled trials of ribociclib, abemaciclib, and palbociclib paired with first-line letrozole or anastrozole.",
      options: [
        "mhrpos-first-ribociclib",
        "mhrpos-first-abemaciclib",
        "mhrpos-first-palbociclib",
      ],
    },
    {
      id: "second-line-after-ribociclib",
      label: "After first-line ribociclib + letrozole",
      summary: "ESR1-targeted elacestrant, PI3K/AKT/PTEN-targeted capivasertib or alpelisib, and abemaciclib switch.",
      options: [
        "mhrpos-elacestrant-after-ribociclib",
        "mhrpos-capivasertib-after-ribociclib",
        "mhrpos-alpelisib-after-ribociclib",
        "mhrpos-postmonarch-after-ribociclib",
      ],
    },
    {
      id: "second-line-after-abemaciclib",
      label: "After first-line abemaciclib + letrozole",
      summary: "Biomarker-directed endocrine combinations and postMONARCH switch options following prior abemaciclib.",
      options: [
        "mhrpos-elacestrant-after-abemaciclib",
        "mhrpos-capivasertib-after-abemaciclib",
        "mhrpos-alpelisib-after-abemaciclib",
        "mhrpos-postmonarch-after-abemaciclib",
      ],
    },
    {
      id: "second-line-after-palbociclib",
      label: "After first-line palbociclib + letrozole",
      summary: "Biomarker-directed endocrine combinations and abemaciclib switch after prior palbociclib.",
      options: [
        "mhrpos-elacestrant-after-palbociclib",
        "mhrpos-capivasertib-after-palbociclib",
        "mhrpos-alpelisib-after-palbociclib",
        "mhrpos-postmonarch-after-palbociclib",
      ],
    },
    {
      id: "antibody-drug-conjugates",
      label: "Antibody-drug conjugates (T-DXd & sacituzumab)",
      summary: "Trastuzumab deruxtecan before or after chemotherapy in HER2-low/ultralow disease, and sacituzumab govitecan in heavily pretreated disease.",
      options: [
        "mhrpos-tdxd-low",
        "mhrpos-tdxd-ultralow",
        "mhrpos-tdxd-after-chemo",
        "mhrpos-sg-after-ribociclib",
        "mhrpos-sg-after-abemaciclib",
        "mhrpos-sg-after-palbociclib",
      ],
    },
  ],
  comparabilityHeadline: "Each regimen was tested against placebo, endocrine monotherapy, or chemotherapy—not head to head against rival targeted agents or ADCs.",
  comparabilityNarrative: {
    text: "First-line CDK4/6 trials each compared one inhibitor plus an aromatase inhibitor against placebo plus the same endocrine backbone. At progression, no reported randomized trial directly compares elacestrant against capivasertib plus fulvestrant when both ESR1 and PIK3CA mutations co-occur, and no randomized trial establishes whether trastuzumab deruxtecan or sacituzumab govitecan should come first in HER2-low disease.",
    claims: [
      "mhrpos-ribociclib-os",
      "mhrpos-abemaciclib-os",
      "mhrpos-palbociclib-os",
      "mhrpos-no-dual-comparison",
      "mhrpos-no-adc-order",
      "mhrpos-no-sg-predictor",
    ],
  },
  options: {
    "mhrpos-first-ribociclib": {
      shortName: "First-line ribociclib + letrozole",
      studyLabel: "MONALEESA-2",
      comparisonLabel: "vs Placebo + letrozole",
      cardSummary: {
        text: "Improved median overall survival from 51.4 to 63.9 months against placebo plus letrozole (HR 0.76).",
        claims: ["mhrpos-ribociclib-os"],
      },
      detailNarrative: {
        text: "In MONALEESA-2, adding ribociclib to first-line letrozole prolonged median overall survival from 51.4 months to 63.9 months (HR 0.76, 95% CI 0.63 to 0.93).",
        claims: ["mhrpos-ribociclib-os"],
      },
    },
    "mhrpos-first-abemaciclib": {
      shortName: "First-line abemaciclib + letrozole",
      studyLabel: "MONARCH 3",
      comparisonLabel: "vs Placebo + aromatase inhibitor",
      cardSummary: {
        text: "Prolonged median progression-free survival (28.18 vs 14.76 months; HR 0.540), while final overall survival remained statistically uncertain (66.8 vs 53.7 months; HR 0.804).",
        claims: ["mhrpos-abemaciclib-pfs", "mhrpos-abemaciclib-os"],
      },
      detailNarrative: {
        text: "MONARCH 3 paired abemaciclib with letrozole or anastrozole and doubled median progression-free survival (28.18 vs 14.76 months; HR 0.540). At final analysis, median overall survival was 66.8 months versus 53.7 months with an interval crossing 1 (HR 0.804, 95% CI 0.637 to 1.015).",
        claims: ["mhrpos-abemaciclib-pfs", "mhrpos-abemaciclib-os"],
      },
    },
    "mhrpos-first-palbociclib": {
      shortName: "First-line palbociclib + letrozole",
      studyLabel: "PALOMA-2",
      comparisonLabel: "vs Placebo + letrozole",
      cardSummary: {
        text: "Prolonged median progression-free survival from 14.5 to 27.6 months (HR 0.563), without establishing an overall survival gain (HR 0.96; recovered data 0.92).",
        claims: ["mhrpos-palbociclib-pfs", "mhrpos-palbociclib-os"],
      },
      detailNarrative: {
        text: "PALOMA-2 delayed progression when palbociclib was added to letrozole (from 14.5 to 27.6 months; HR 0.563), but did not establish an overall survival advantage (HR 0.96, and 0.92 after recovering missing survival follow-up).",
        claims: ["mhrpos-palbociclib-pfs", "mhrpos-palbociclib-os"],
      },
    },
    "mhrpos-elacestrant-after-ribociclib": {
      shortName: "Elacestrant (ESR1-mutated, post-ribociclib)",
      studyLabel: "EMERALD",
      comparisonLabel: "vs Endocrine monotherapy (no head-to-head vs capivasertib)",
      cardSummary: {
        text: "Delayed progression or death in ESR1-mutated disease after CDK4/6 inhibition (HR 0.55), while interim overall survival was uncertain (HR 0.75) and no trial compares it with capivasertib.",
        claims: ["mhrpos-elacestrant-pfs", "mhrpos-emerald-survival", "mhrpos-no-dual-comparison"],
      },
      detailNarrative: {
        text: "In EMERALD for ESR1-mutated ER-positive disease after prior CDK4/6 therapy, elacestrant improved progression-free survival against standard endocrine monotherapy (HR 0.55), while interim survival (HR 0.75, 95% CI 0.54 to 1.04) did not establish a survival gain. No randomized trial compares elacestrant with capivasertib plus fulvestrant when ESR1 and PIK3CA mutations coexist.",
        claims: ["mhrpos-elacestrant-pfs", "mhrpos-emerald-survival", "mhrpos-no-dual-comparison"],
      },
    },
    "mhrpos-capivasertib-after-ribociclib": {
      shortName: "Capivasertib + fulvestrant (PIK3CA/AKT1/PTEN)",
      studyLabel: "CAPItello-291 · FAKTION",
      comparisonLabel: "vs Placebo + fulvestrant",
      cardSummary: {
        text: "Prolonged median PFS in pathway-altered disease (7.3 vs 3.1 months; HR 0.50 in CAPItello-291); CAPItello-291's early survival hazard ratio (0.69) remains immature and no RCT compares it with elacestrant.",
        claims: ["mhrpos-capivasertib-pfs", "p155-cap-altered-os-claim", "mhrpos-no-dual-comparison"],
      },
      detailNarrative: {
        text: "CAPItello-291 added capivasertib to fulvestrant in cancers with PIK3CA, AKT1, or PTEN alterations (including patients with and without prior CDK4/6 therapy), extending median PFS from 3.1 to 7.3 months (HR 0.50). Phase 2 FAKTION reported an adjusted overall survival hazard ratio of 0.46 before routine CDK4/6 use, whereas CAPItello-291's early death hazard ratio (0.69) remains inconclusive.",
        claims: [
          "mhrpos-capivasertib-pfs",
          "p09-br-faktion-expanded-positive-os-adjusted-claim",
          "p155-cap-altered-os-claim",
          "mhrpos-no-dual-comparison",
        ],
      },
    },
    "mhrpos-alpelisib-after-ribociclib": {
      shortName: "Alpelisib + fulvestrant (PIK3CA-mutated)",
      studyLabel: "SOLAR-1",
      comparisonLabel: "vs Placebo + fulvestrant",
      cardSummary: {
        text: "Extended median PFS in PIK3CA-mutated disease (11.0 vs 5.7 months; HR 0.65), though few participants had prior CDK4/6 therapy and OS did not cross significance (HR 0.86).",
        claims: ["mhrpos-alpelisib-pfs", "mhrpos-alpelisib-os"],
      },
      detailNarrative: {
        text: "In SOLAR-1's PIK3CA-mutated cohort, adding alpelisib to fulvestrant improved median progression-free survival from 5.7 to 11.0 months (HR 0.65), but overall survival did not meet significance (HR 0.86) and effect size after modern CDK4/6 therapy remains uncertain.",
        claims: ["mhrpos-alpelisib-pfs", "mhrpos-alpelisib-os"],
      },
    },
    "mhrpos-postmonarch-after-ribociclib": {
      shortName: "Abemaciclib + fulvestrant switch (post-ribociclib)",
      studyLabel: "postMONARCH",
      comparisonLabel: "vs Placebo + fulvestrant",
      cardSummary: {
        text: "Delayed progression after prior CDK4/6 therapy (primary HR 0.73; updated HR 0.78), without establishing an overall survival gain at final analysis (32.1 vs 24.6 months; HR 0.80).",
        claims: ["mhrpos-switch-pfs", "mhrpos-switch-os"],
      },
      detailNarrative: {
        text: "In postMONARCH, switching to abemaciclib plus fulvestrant immediately after progression on a prior CDK4/6 inhibitor improved progression-free survival (primary HR 0.73; updated HR 0.78), while final overall survival remained statistically uncertain (HR 0.80, 95% CI 0.60 to 1.06).",
        claims: ["mhrpos-switch-pfs", "mhrpos-switch-os"],
      },
    },
    "mhrpos-tdxd-low": {
      shortName: "T-DXd before metastatic chemo (HER2-low)",
      studyLabel: "DESTINY-Breast06",
      comparisonLabel: "vs Physician's choice chemotherapy",
      cardSummary: {
        text: "Extended median PFS in HER2-low disease after endocrine progression (13.2 vs 8.1 months; HR 0.62); adjudicated ILD occurred in 11.3% (including fatal events) and ADC order vs sacituzumab is untested.",
        claims: ["mhrpos-tdxd-low-before-chemo", "mhrpos-tdxd-ild", "mhrpos-no-adc-order"],
      },
      detailNarrative: {
        text: "In DESTINY-Breast06 after endocrine therapy and before metastatic chemotherapy, trastuzumab deruxtecan prolonged median PFS in HER2-low disease from 8.1 to 13.2 months (HR 0.62). The overall survival gain established in DESTINY-Breast04 applies after chemotherapy rather than before it, and no randomized trial tests T-DXd versus sacituzumab govitecan order.",
        claims: [
          "mhrpos-tdxd-low-before-chemo",
          "mhrpos-tdxd-low-os",
          "mhrpos-tdxd-ild",
          "mhrpos-no-adc-order",
        ],
      },
      watchFor: {
        text: "Adjudicated interstitial lung disease or pneumonitis occurred in 11.3% on T-DXd versus 0.2% on chemotherapy in DESTINY-Breast06, including fatal cases.",
        claims: ["mhrpos-tdxd-ild"],
      },
    },
    "mhrpos-tdxd-ultralow": {
      shortName: "T-DXd before metastatic chemo (HER2-ultralow)",
      studyLabel: "DESTINY-Breast06 (exploratory)",
      comparisonLabel: "vs Physician's choice chemotherapy",
      cardSummary: {
        text: "Exploratory HER2-ultralow PFS favoured T-DXd with an interval crossing 1 (HR 0.76, 95% CI 0.49 to 1.17), alongside 11.3% adjudicated ILD risk across DESTINY-Breast06.",
        claims: ["mhrpos-tdxd-ultralow-before-chemo", "mhrpos-tdxd-ild"],
      },
      detailNarrative: {
        text: "In the exploratory HER2-ultralow analysis of DESTINY-Breast06, progression-free survival favoured trastuzumab deruxtecan over chemotherapy (HR 0.76) but remained uncertain (95% CI 0.49 to 1.17), requiring careful weighing against the trial's 11.3% ILD/pneumonitis rate.",
        claims: ["mhrpos-tdxd-ultralow-before-chemo", "mhrpos-tdxd-ild"],
      },
      watchFor: {
        text: "Adjudicated ILD or pneumonitis occurred in 11.3% on T-DXd versus 0.2% on chemotherapy, including fatal events.",
        claims: ["mhrpos-tdxd-ild"],
      },
    },
    "mhrpos-tdxd-after-chemo": {
      shortName: "T-DXd after 1–2 chemo lines (HER2-low)",
      studyLabel: "DESTINY-Breast04",
      comparisonLabel: "vs Physician's choice chemotherapy",
      cardSummary: {
        text: "In HR-positive, HER2-low disease after chemotherapy, T-DXd improved median PFS (10.1 months vs 5.4; HR 0.51) and overall survival (hazard ratio for death 0.64 initially and 0.69 at longer follow-up).",
        claims: ["mhrpos-tdxd-low-after-chemo", "mhrpos-tdxd-low-os", "mhrpos-no-adc-order"],
      },
      detailNarrative: {
        text: "DESTINY-Breast04 demonstrated both progression-free survival (median 10.1 months vs 5.4; HR 0.51) and persistent overall survival benefits (hazard ratio for death 0.64 initially and 0.69 at longer follow-up) for trastuzumab deruxtecan over single-agent chemotherapy in HR-positive, HER2-low disease after one or two chemotherapy lines.",
        claims: ["mhrpos-tdxd-low-after-chemo", "mhrpos-tdxd-low-os", "mhrpos-no-adc-order"],
      },
    },
    "mhrpos-sg-after-ribociclib": {
      shortName: "Sacituzumab govitecan (heavily pretreated)",
      studyLabel: "TROPiCS-02",
      comparisonLabel: "vs Physician's choice chemotherapy",
      cardSummary: {
        text: "After endocrine therapy, CDK4/6 inhibition, and multiple chemotherapy lines, sacituzumab improved PFS (HR 0.66) and median OS (14.4 vs 11.2 months; HR 0.79), with 51% grade 3+ neutropenia.",
        claims: ["mhrpos-sg-pfs", "mhrpos-sg-os", "mhrpos-sg-neutropenia"],
      },
      detailNarrative: {
        text: "TROPiCS-02 demonstrated progression-free survival (HR 0.66) and overall survival gains (median 14.4 vs 11.2 months; HR 0.79) for sacituzumab govitecan versus single-agent chemotherapy in heavily pretreated endocrine-resistant disease. Neither ADC sequencing order nor a genomic predictor after T-DXd has been prospectively validated.",
        claims: [
          "mhrpos-sg-pfs",
          "mhrpos-sg-os",
          "mhrpos-sg-neutropenia",
          "mhrpos-no-adc-order",
          "mhrpos-no-sg-predictor",
        ],
      },
      watchFor: {
        text: "Grade 3 or worse treatment-related neutropenia occurred in 51% with sacituzumab govitecan versus 38% with chemotherapy.",
        claims: ["mhrpos-sg-neutropenia"],
      },
    },
  },
  visitPrompt: "“Based on my prior CDK4/6 inhibitor, updated ctDNA/tissue results for ESR1 and PIK3CA/AKT1/PTEN, and my HER2-low score, which next-line option fits best—and how do we balance survival data against ILD or blood-count risks?”",
  reviewedOn: "2026-12-20",
};
