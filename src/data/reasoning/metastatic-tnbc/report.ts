import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Metastatic Triple-Negative Breast Cancer Sequencing.
 * Covers first-line PD-L1-high chemo-immunotherapy vs sacituzumab-pembrolizumab (KEYNOTE-355, ASCENT-04),
 * PD-L1-low/IO-ineligible ADCs (ASCENT-03, TROPION-Breast02), germline BRCA PARP inhibitors (OlympiAD, EMBRACA),
 * and later-line ADCs and sequential ADC cohorts (ASCENT, DESTINY-Breast04, ADC-Low).
 */
export const report: DecisionReportNarrative = {
  decisionId: "metastatic-tnbc-sequencing-decision",
  questionTitle: "How do PD-L1, germline BRCA, and HER2-low status guide metastatic triple-negative breast cancer therapy?",
  lede: {
    text: "Systemic choices in metastatic triple-negative breast cancer split by PD-L1 combined positive score, immunotherapy eligibility, inherited BRCA1/2 variants, and HER2-low expression—with ASCENT-04 offering the sole head-to-head first-line comparison while PARP-versus-immunotherapy and ADC-sequencing orders remain untested in randomized trials.",
    claims: [
      "mtnbc-keynote-os",
      "mtnbc-ascent-04-pfs",
      "mtnbc-tropion-os",
      "mtnbc-ascent-os",
      "mtnbc-no-order-rct",
    ],
  },
  optionGroups: [
    {
      id: "first-line-pdl1-high",
      label: "First-line PD-L1 high (CPS ≥ 10, IO-eligible)",
      summary: "Pembrolizumab paired with chemotherapy (KEYNOTE-355) or directly compared with sacituzumab govitecan (ASCENT-04).",
      options: ["mtnbc-pembro-chemo", "mtnbc-pembro-sg"],
    },
    {
      id: "first-line-io-ineligible",
      label: "First-line PD-L1 low (CPS < 10) or IO-ineligible",
      summary: "First-line Trop-2 antibody-drug conjugates tested against chemotherapy when checkpoint inhibition is unsuitable.",
      options: ["mtnbc-first-sg", "mtnbc-first-dato"],
    },
    {
      id: "germline-brca-parp",
      label: "Inherited BRCA1/2 PARP inhibitors",
      summary: "Oral olaparib and talazoparib compared with single-agent chemotherapy across HER2-negative germline BRCA trials.",
      options: ["mtnbc-olaparib", "mtnbc-talazoparib"],
    },
    {
      id: "later-line-adcs",
      label: "Later-line ADCs & sequential ADC evidence",
      summary: "Sacituzumab govitecan (ASCENT), HER2-low trastuzumab deruxtecan (DESTINY-Breast04), and observational ADC sequencing.",
      options: [
        "mtnbc-later-sg",
        "mtnbc-later-tdxd",
        "mtnbc-sg-to-tdxd",
        "mtnbc-tdxd-to-sg",
      ],
    },
  ],
  comparabilityHeadline: "One direct trial compares sacituzumab plus pembrolizumab against chemotherapy plus pembrolizumab; all other regimens were tested against chemotherapy alone.",
  comparabilityNarrative: {
    text: "ASCENT-04 directly randomized first-line sacituzumab govitecan plus pembrolizumab against chemotherapy plus pembrolizumab in PD-L1-high disease (PFS HR 0.65; overall survival immature), whereas KEYNOTE-355 proved mature overall survival for pembrolizumab plus chemotherapy versus chemotherapy alone (HR 0.73). When immunotherapy is unsuitable, ASCENT-03 and TROPION-Breast02 each compared a Trop-2 ADC against chemotherapy without a direct head-to-head trial between them. No randomized trial compares first-line PARP inhibitors against pembrolizumab plus chemotherapy in high-CPS germline BRCA disease, nor tests ADC sequencing order in HER2-low disease.",
    claims: [
      "mtnbc-ascent-04-pfs",
      "mtnbc-keynote-os",
      "mtnbc-ascent-03-pfs",
      "mtnbc-tropion-os",
      "mtnbc-no-parp-io-rct",
      "mtnbc-no-order-rct",
      "mtnbc-no-alternation-rct",
    ],
  },
  options: {
    "mtnbc-pembro-chemo": {
      shortName: "First-line pembrolizumab + chemotherapy",
      studyLabel: "KEYNOTE-355 · ASCENT-04",
      comparisonLabel: "Head-to-head vs Sacituzumab + pembrolizumab",
      cardSummary: {
        text: "Improved PFS (HR 0.65) and final OS (HR 0.73) at PD-L1 CPS ≥ 10 in KEYNOTE-355; in ASCENT-04, swapping chemotherapy for sacituzumab govitecan further extended PFS (HR 0.65).",
        claims: ["mtnbc-keynote-pfs", "mtnbc-keynote-os", "mtnbc-ascent-04-pfs"],
      },
      detailNarrative: {
        text: "KEYNOTE-355 established first-line pembrolizumab plus chemotherapy at CPS ≥ 10 with both progression-free survival (HR 0.65) and final overall survival benefits (HR 0.73; consistent descriptive signal in the Asian subgroup). In ASCENT-04, replacing chemotherapy with sacituzumab govitecan alongside pembrolizumab prolonged progression-free survival (HR 0.65), though overall survival follow-up was immature.",
        claims: [
          "mtnbc-keynote-pfs",
          "mtnbc-keynote-os",
          "mtnbc-keynote-355-asia-os",
          "mtnbc-ascent-04-pfs",
          "mtnbc-no-parp-io-rct",
        ],
      },
    },
    "mtnbc-pembro-sg": {
      shortName: "First-line sacituzumab + pembrolizumab",
      studyLabel: "ASCENT-04",
      comparisonLabel: "Head-to-head vs Chemotherapy + pembrolizumab",
      cardSummary: {
        text: "Prolonged progression-free survival over first-line chemotherapy plus pembrolizumab in PD-L1 CPS ≥ 10 disease (HR 0.65), with overall survival follow-up still immature.",
        claims: ["mtnbc-ascent-04-pfs", "mtnbc-no-order-rct"],
      },
      detailNarrative: {
        text: "With pembrolizumab given in both arms of ASCENT-04, substituting sacituzumab govitecan for standard first-line chemotherapy prolonged progression-free survival (HR 0.65). Optimal ADC sequencing after first-line sacituzumab remains untested in randomized trials.",
        claims: ["mtnbc-ascent-04-pfs", "mtnbc-no-order-rct"],
      },
    },
    "mtnbc-first-sg": {
      shortName: "First-line sacituzumab govitecan alone",
      studyLabel: "ASCENT-03",
      comparisonLabel: "vs Chemotherapy (IO-ineligible / CPS < 10)",
      cardSummary: {
        text: "Prolonged progression-free survival versus chemotherapy when checkpoint inhibition was unsuitable (HR 0.62), without a direct comparison against datopotamab deruxtecan.",
        claims: ["mtnbc-ascent-03-pfs", "mtnbc-no-order-rct"],
      },
      detailNarrative: {
        text: "In ASCENT-03 for patients with PD-L1 CPS below 10 or immunotherapy ineligibility, first-line sacituzumab govitecan delayed progression compared with standard chemotherapy (HR 0.62).",
        claims: ["mtnbc-ascent-03-pfs", "mtnbc-no-order-rct"],
      },
    },
    "mtnbc-first-dato": {
      shortName: "First-line datopotamab deruxtecan",
      studyLabel: "TROPION-Breast02",
      comparisonLabel: "vs Physician's choice chemotherapy",
      cardSummary: {
        text: "Improved both progression-free survival (HR 0.57) and overall survival (HR 0.79) against chemotherapy when immunotherapy was unsuitable, with no sacituzumab comparator arm.",
        claims: ["mtnbc-tropion-pfs", "mtnbc-tropion-os"],
      },
      detailNarrative: {
        text: "TROPION-Breast02 randomized immunotherapy-ineligible or CPS-low patients to datopotamab deruxtecan versus chemotherapy, improving progression-free survival (HR 0.57) and overall survival (HR 0.79).",
        claims: ["mtnbc-tropion-pfs", "mtnbc-tropion-os"],
      },
    },
    "mtnbc-olaparib": {
      shortName: "Olaparib (germline BRCA1/2)",
      studyLabel: "OlympiAD",
      comparisonLabel: "vs Single-agent chemotherapy",
      cardSummary: {
        text: "Delayed progression versus single-agent chemotherapy in HER2-negative germline BRCA disease (HR 0.58), without establishing overall survival benefit (HR 0.90 planned; 0.89 at extended follow-up).",
        claims: ["mtnbc-olympiad-pfs", "mtnbc-olympiad-os", "mtnbc-no-parp-io-rct"],
      },
      detailNarrative: {
        text: "In OlympiAD across HER2-negative germline BRCA metastatic breast cancer, oral olaparib improved progression-free survival against chemotherapy (HR 0.58) while overall survival remained uncertain (HR 0.90 at planned analysis and 0.89 at extended follow-up). No trial compares first-line olaparib directly against pembrolizumab plus chemotherapy in CPS ≥ 10 disease.",
        claims: ["mtnbc-olympiad-pfs", "mtnbc-olympiad-os", "mtnbc-no-parp-io-rct"],
      },
    },
    "mtnbc-talazoparib": {
      shortName: "Talazoparib (germline BRCA1/2)",
      studyLabel: "EMBRACA",
      comparisonLabel: "vs Single-agent chemotherapy",
      cardSummary: {
        text: "Delayed progression versus chemotherapy in HER2-negative germline BRCA disease (HR 0.54), with inconclusive interim (death hazard ratio 0.76) and final overall survival (HR 0.848).",
        claims: ["mtnbc-embraca-pfs", "mtnbc-embraca-os-interim", "mtnbc-embraca-os"],
      },
      detailNarrative: {
        text: "EMBRACA demonstrated progression-free survival improvement for talazoparib over chemotherapy in germline BRCA HER2-negative disease (HR 0.54), while neither interim (death hazard ratio 0.76) nor final follow-up (HR 0.848) established an overall survival advantage.",
        claims: [
          "mtnbc-embraca-pfs",
          "mtnbc-embraca-os-interim",
          "mtnbc-embraca-os",
          "mtnbc-no-parp-io-rct",
        ],
      },
    },
    "mtnbc-later-sg": {
      shortName: "Later-line sacituzumab govitecan",
      studyLabel: "ASCENT",
      comparisonLabel: "vs Single-agent chemotherapy",
      cardSummary: {
        text: "Improved PFS (HR 0.41) and OS (median 12.1 vs 6.7 months, HR 0.48 without brain metastases; final all-patient median 11.8 vs 6.9 months, HR 0.51), without Trop-2 selection threshold.",
        claims: [
          "mtnbc-ascent-pfs",
          "mtnbc-ascent-os",
          "sacituzumab-metastatic-os",
          "mtnbc-ascent-final-os",
          "mtnbc-ascent-final-trop2",
        ],
      },
      detailNarrative: {
        text: "In previously treated metastatic triple-negative breast cancer, ASCENT showed strong progression-free survival (HR 0.41) and overall survival gains against single-agent chemotherapy both without brain metastases (12.1 vs 6.7 months; HR 0.48) and in the final all-patient analysis (11.8 vs 6.9 months; HR 0.51). Post hoc Trop-2 interaction testing (P = 0.054) did not establish Trop-2 as a patient-selection cutoff.",
        claims: [
          "mtnbc-ascent-pfs",
          "mtnbc-ascent-os",
          "sacituzumab-metastatic-os",
          "mtnbc-ascent-final-os",
          "mtnbc-ascent-final-trop2",
          "mtnbc-no-alternation-rct",
        ],
      },
    },
    "mtnbc-later-tdxd": {
      shortName: "Later-line T-DXd (HER2-low)",
      studyLabel: "DESTINY-Breast04 (exploratory TNBC subgroup)",
      comparisonLabel: "vs Physician's choice chemotherapy",
      cardSummary: {
        text: "Small exploratory hormone-receptor-negative HER2-low subgroup favoured T-DXd on PFS (HR 0.29), while updated OS remained statistically uncertain (HR 0.58, 95% CI 0.31 to 1.08).",
        claims: ["mtnbc-db04-pfs", "mtnbc-db04-os", "mtnbc-no-order-rct"],
      },
      detailNarrative: {
        text: "In DESTINY-Breast04's small exploratory hormone-receptor-negative HER2-low subgroup, trastuzumab deruxtecan showed a progression-free survival signal (HR 0.29), while the updated survival interval crossed 1 (HR 0.58, 95% CI 0.31 to 1.08).",
        claims: ["mtnbc-db04-pfs", "mtnbc-db04-os", "mtnbc-no-order-rct"],
      },
    },
    "mtnbc-sg-to-tdxd": {
      shortName: "T-DXd after sacituzumab (HER2-low)",
      studyLabel: "ADC-Low observational cohort",
      comparisonLabel: "No randomized sequencing trial",
      cardSummary: {
        text: "Observational ADC-Low cohort reported short median PFS (3.2 months in triple-negative disease) on second-line T-DXd after sacituzumab, with no randomized sequencing trial.",
        claims: ["mtnbc-adc-sg-first", "mtnbc-adc-orders", "mtnbc-no-order-rct"],
      },
      detailNarrative: {
        text: "Without a randomized trial testing ADC sequencing order, the observational ADC-Low series saw a median progression-free survival of 3.2 months when trastuzumab deruxtecan followed sacituzumab govitecan in triple-negative disease.",
        claims: ["mtnbc-adc-sg-first", "mtnbc-adc-orders", "mtnbc-no-order-rct"],
      },
    },
    "mtnbc-tdxd-to-sg": {
      shortName: "Sacituzumab after T-DXd (HER2-low)",
      studyLabel: "ADC-Low observational cohort",
      comparisonLabel: "No randomized sequencing trial",
      cardSummary: {
        text: "Observational data for sacituzumab after T-DXd came mostly from hormone-receptor-positive patients (median 2.2 months across receptor groups) and cannot predict triple-negative benefit.",
        claims: ["mtnbc-adc-orders", "mtnbc-no-order-rct"],
      },
      detailNarrative: {
        text: "No randomized trial compares starting with T-DXd then switching to sacituzumab against the reverse order; in ADC-Low, the reverse sequence yielded 2.2 months median progression-free survival across mixed receptor cohorts.",
        claims: ["mtnbc-adc-orders", "mtnbc-no-order-rct"],
      },
    },
  },
  visitPrompt: "“Given my PD-L1 CPS score, germline BRCA result, HER2-low status, and prior therapies, which first- or next-line option has the clearest survival data—and how do we preserve effective ADC choices if the cancer progresses?”",
  reviewedOn: "2026-12-20",
};
