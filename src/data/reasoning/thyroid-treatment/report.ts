import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Differentiated and Medullary Thyroid Cancer.
 * Covers omitting vs low-activity radioactive iodine, RAI-refractory DTC kinase inhibitors, and RET-mutant vs general medullary thyroid cancer.
 */
export const report: DecisionReportNarrative = {
  decisionId: "thyroid-treatment-decision",
  questionTitle: "When can radioactive iodine be omitted in differentiated thyroid cancer, and which kinase inhibitor fits refractory or medullary disease?",
  lede: {
    text: "Thyroid cancer decisions divide cleanly by pathology and disease phase: in low-risk differentiated thyroid cancer after total thyroidectomy, two randomized trials (ESTIMABL2 and IoN) showed omitting radioactive iodine is non-inferior to ablation; in progressive radioiodine-refractory disease, lenvatinib, sorafenib, and later cabozantinib extend progression-free survival against placebo; and in RET-mutant medullary thyroid cancer, LIBRETTO-531 directly proved selpercatinib extends overall survival and improves tolerability over cabozantinib or vandetanib.",
    claims: [
      "thy-estimabl2-noninferior",
      "thy-ion-noninferior",
      "thy-select-pfs",
      "thy-l531-os",
      "thy-l531-tolerability",
    ],
  },
  optionGroups: [
    {
      id: "adjuvant-radioiodine-dtc",
      label: "After total thyroidectomy in differentiated thyroid cancer",
      summary: "Omitting radioactive iodine in low-risk node-negative tumours (ESTIMABL2, IoN) versus low-activity ablation when radioiodine is chosen (HiLo).",
      options: [
        "thy-no-radioiodine",
        "thy-low-activity-radioiodine",
      ],
    },
    {
      id: "rai-refractory-dtc",
      label: "Progressive radioiodine-refractory differentiated thyroid cancer",
      summary: "First-line lenvatinib (SELECT) or sorafenib (DECISION), and cabozantinib after prior VEGFR-targeted therapy (COSMIC-311).",
      options: [
        "thy-lenvatinib",
        "thy-sorafenib",
        "thy-cabozantinib-after-vegfr",
      ],
    },
    {
      id: "progressive-medullary-mtc",
      label: "Progressive medullary thyroid cancer",
      summary: "Head-to-head LIBRETTO-531 comparison of selpercatinib against cabozantinib or vandetanib in RET-mutant disease, alongside placebo-controlled EXAM and ZETA.",
      options: [
        "thy-selpercatinib",
        "thy-cabozantinib-or-vandetanib",
      ],
    },
  ],
  comparabilityHeadline: "Direct trials compare omitting vs giving radioiodine and selpercatinib vs multikinase inhibitors in RET-mutant MTC; lenvatinib vs sorafenib lacks a head-to-head trial.",
  comparabilityNarrative: {
    text: "Two head-to-head evidence pillars anchor this model: ESTIMABL2 and IoN directly proved follow-up without radioactive iodine is non-inferior to ablation in low-risk differentiated thyroid cancer, and LIBRETTO-531 directly randomized RET-mutant medullary thyroid cancer to selpercatinib versus cabozantinib or vandetanib (OS HR 0.34; PFS hazard ratio of 0.28). By contrast, no randomized trial compares lenvatinib directly against sorafenib in radioiodine-refractory differentiated disease (SELECT and DECISION each used placebo), and no randomized trial establishes what to give after selpercatinib stops working.",
    claims: [
      "thy-estimabl2-noninferior",
      "thy-ion-noninferior",
      "thy-l531-os",
      "thy-l531-pfs",
      "thy-no-lenvatinib-vs-sorafenib",
      "thy-no-after-selpercatinib",
    ],
  },
  options: {
    "thy-no-radioiodine": {
      shortName: "No radioactive iodine (low-risk DTC)",
      studyLabel: "ESTIMABL2 / IoN",
      comparisonLabel: "Head-to-head vs Radioiodine ablation",
      cardSummary: {
        text: "Non-inferior to radioactive iodine ablation after total thyroidectomy in low-risk node-negative disease: five-year event-free rates were 93.2% vs 94.8% in ESTIMABL2 and five-year RFS was 97.9% vs 96.3% in IoN.",
        claims: ["thy-estimabl2-noninferior", "thy-ion-noninferior"],
      },
      detailNarrative: {
        text: "Two large randomized non-inferiority trials—ESTIMABL2 in pT1am/pT1b N0/Nx and IoN in a broader low-risk group—confirmed that careful follow-up without radioactive iodine matches ablation outcomes at five years.",
        claims: ["thy-estimabl2-noninferior", "thy-ion-noninferior"],
      },
    },
    "thy-low-activity-radioiodine": {
      shortName: "Low-activity radioactive iodine (DTC ablation)",
      studyLabel: "HiLo",
      comparisonLabel: "vs High-activity radioiodine",
      cardSummary: {
        text: "When ablation is chosen, low activity matched high activity on ablation success (85.0% vs 88.9%) and long-term recurrence (hazard ratio of 1.10) while reducing adverse events (21% vs 33%).",
        claims: ["thy-hilo-ablation", "thy-hilo-recurrence", "thy-hilo-adverse-events"],
      },
      detailNarrative: {
        text: "HiLo demonstrated that low-activity radioiodine achieves non-inferior thyroid remnant ablation with fewer side effects (21% vs 33%) and no increase in long-term recurrence compared with high activity.",
        claims: ["thy-hilo-ablation", "thy-hilo-adverse-events", "thy-hilo-recurrence"],
      },
    },
    "thy-lenvatinib": {
      shortName: "Lenvatinib (progressive RAI-refractory DTC)",
      studyLabel: "SELECT",
      comparisonLabel: "vs Placebo (no RCT vs Sorafenib)",
      cardSummary: {
        text: "Extended median PFS to 18.3 vs 3.6 months and responses to 64.8% vs 1.5%, with longer OS in participants older than 65 (hazard ratio of 0.53) though whole-trial OS was non-significant (hazard ratio of 0.73); grade 3–4 hypertension affected 44%.",
        claims: ["thy-select-pfs", "thy-select-orr", "thy-select-older-os", "thy-select-os", "thy-select-hypertension"],
      },
      detailNarrative: {
        text: "SELECT proved large progression-free survival and response gains for lenvatinib over placebo in progressive RAI-refractory differentiated thyroid cancer, without significant whole-trial OS benefit in SELECT (hazard ratio of 0.73) or a Chinese RCT (HR 0.84) where crossover occurred, and no head-to-head trial against sorafenib.",
        claims: [
          "thy-select-pfs",
          "thy-select-os",
          "34326132-os-hr-claim",
          "thy-no-lenvatinib-vs-sorafenib",
        ],
      },
      watchFor: {
        text: "Grade 3–4 hypertension occurred in 44%, grade 3–4 proteinuria in 11%, discontinuations for adverse effects in 14.2% vs 2.3%, and 6 of 20 on-treatment deaths were judged drug-related.",
        claims: [
          "thy-select-hypertension",
          "thy-select-proteinuria",
          "thy-select-discontinuation",
          "thy-select-drug-deaths",
        ],
      },
    },
    "thy-sorafenib": {
      shortName: "Sorafenib (1L progressive RAI-refractory DTC)",
      studyLabel: "DECISION",
      comparisonLabel: "vs Placebo (no RCT vs Lenvatinib)",
      cardSummary: {
        text: "Extended median PFS to 10.8 vs 5.8 months and responses to 12.2% vs 0.5% without a significant OS gain (hazard ratio of 0.80); hand-foot skin reaction affected 76.3% and dose reductions were needed in 64.3%.",
        claims: [
          "thy-decision-pfs",
          "thy-decision-orr",
          "thy-decision-os",
          "thy-decision-hfsr",
          "thy-decision-dose-reduction",
        ],
      },
      detailNarrative: {
        text: "In targeted-therapy-naive progressive RAI-refractory differentiated thyroid cancer, DECISION showed longer progression-free survival over placebo with no significant overall survival difference and no head-to-head comparison against lenvatinib.",
        claims: ["thy-decision-pfs", "thy-decision-os", "thy-no-lenvatinib-vs-sorafenib"],
      },
      watchFor: {
        text: "Hand-foot skin reaction affected 76.3% (grade 3 in 20.3%) and adverse events forced dose reductions in 64.3% versus 9.1% on placebo.",
        claims: ["thy-decision-hfsr", "thy-decision-dose-reduction"],
      },
    },
    "thy-cabozantinib-after-vegfr": {
      shortName: "Cabozantinib (post-lenvatinib/sorafenib DTC)",
      studyLabel: "COSMIC-311",
      comparisonLabel: "vs Placebo after prior TKI",
      cardSummary: {
        text: "After prior lenvatinib or sorafenib, extended median PFS to 11.0 vs 1.9 months (OS hazard ratio 0.76 with placebo crossover), while the response-rate target was not met (15% vs 0%) and grade 3–4 events affected 62% vs 28%.",
        claims: ["thy-cosmic-pfs", "thy-cosmic-os", "thy-cosmic-orr", "thy-cosmic-grade34"],
      },
      detailNarrative: {
        text: "COSMIC-311 showed substantial progression-free survival benefit for cabozantinib over placebo after earlier VEGFR-targeted therapy, while medullary cancer survival analyses from EXAM cannot be extrapolated to differentiated thyroid cancer.",
        claims: ["thy-cosmic-pfs", "thy-cosmic-os", "thy-exam-os", "thy-exam-os-m918t"],
      },
      watchFor: {
        text: "Grade 3–4 adverse events occurred in 62% vs 28% on placebo, and serious treatment-related adverse events in 16% vs 2%.",
        claims: ["thy-cosmic-grade34", "thy-cosmic-serious"],
      },
    },
    "thy-selpercatinib": {
      shortName: "Selpercatinib (RET-mutant MTC)",
      studyLabel: "LIBRETTO-531 / LIBRETTO-001",
      comparisonLabel: "Head-to-head vs Cabozantinib or Vandetanib",
      cardSummary: {
        text: "Directly beat cabozantinib or vandetanib in kinase-inhibitor-naive RET-mutant MTC on final OS (HR 0.34), PFS (hazard ratio of 0.28), response rate (69.4% vs 38.8%), dose reductions (38.9% vs 77.3%), and high side-effect bother (8% vs 24%).",
        claims: [
          "thy-l531-os",
          "thy-l531-pfs",
          "thy-l531-orr",
          "thy-l531-dose-reduction",
          "thy-l531-tolerability",
        ],
      },
      detailNarrative: {
        text: "LIBRETTO-531 established selpercatinib over multikinase inhibitors across treatment failure-free survival (HR 0.25), progression-free survival, and final overall survival (HR 0.34) with better tolerability, while single-arm LIBRETTO-001 showed a 77.6% response rate in pretreated patients. No RCT guides what to give after selpercatinib.",
        claims: [
          "thy-l531-tffs",
          "thy-l531-os",
          "thy-l001-orr-pretreated",
          "thy-no-after-selpercatinib",
        ],
      },
      watchFor: {
        text: "In LIBRETTO-001, grade 3 or higher hypertension occurred in 21.6% and grade 3 or higher QT interval prolongation in 4.3%.",
        claims: ["thy-l001-hypertension", "thy-l001-qt"],
      },
    },
    "thy-cabozantinib-or-vandetanib": {
      shortName: "Cabozantinib or vandetanib (progressive MTC)",
      studyLabel: "EXAM / ZETA / LIBRETTO-531",
      comparisonLabel: "vs Placebo & Head-to-head vs Selpercatinib",
      cardSummary: {
        text: "Both beat placebo on PFS (cabozantinib 11.2 vs 4.0 months; vandetanib hazard ratio of 0.46) without proven overall survival benefit (EXAM hazard ratio of 0.85; ZETA immature HR 0.89), and both were outperformed by selpercatinib in RET-mutant disease.",
        claims: ["thy-exam-pfs", "thy-zeta-pfs", "thy-exam-os", "thy-zeta-os", "thy-l531-pfs"],
      },
      detailNarrative: {
        text: "Cabozantinib (EXAM, with an exploratory RET M918T OS HR of 0.60) and vandetanib (ZETA) remain active multikinase options for progressive medullary thyroid cancer—particularly when RET is wild-type or after selpercatinib—though LIBRETTO-531 showed selpercatinib beat them on efficacy and tolerability in first-line RET-mutant disease.",
        claims: ["thy-exam-pfs", "thy-exam-os-m918t", "thy-zeta-pfs", "thy-l531-pfs", "thy-l531-os"],
      },
      watchFor: {
        text: "Grade 3–4 adverse events affected 69% on cabozantinib vs 33% on placebo, and the US vandetanib label carries a boxed warning for QT prolongation, torsades de pointes, and sudden death.",
        claims: ["thy-exam-grade34", "thy-vandetanib-boxed-qt"],
      },
    },
  },
  visitPrompt: "“Based on my thyroid cancer subtype, surgical pathology, radioiodine status, and RET mutation testing, can we safely avoid or lower radioactive iodine—or which kinase inhibitor best fits my heart rhythm and blood-pressure profile?”",
  reviewedOn: "2026-12-20",
};
