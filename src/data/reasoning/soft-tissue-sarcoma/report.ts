import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Adult Soft-Tissue Sarcoma.
 * Covers localised limb/trunk and retroperitoneal care, first-line advanced regimens (doxorubicin, ifosfamide, trabectedin in LMS, gem-doc),
 * and later-line subtype-matched options (pazopanib, trabectedin, dacarbazine, eribulin, afami-cel).
 */
export const report: DecisionReportNarrative = {
  decisionId: "soft-tissue-sarcoma-decision",
  questionTitle: "Which chemotherapy, local therapy, or cell therapy fits your soft-tissue sarcoma subtype and line?",
  lede: {
    text: "Adult soft-tissue sarcoma evidence is tightly structured by site and histology: surgery alone avoids added toxicity without losing abdominal control in primary retroperitoneal sarcoma, first-line doxorubicin plus trabectedin extends survival specifically in leiomyosarcoma, and later-line drugs separate cleanly across liposarcoma, non-adipocytic subtypes, and HLA/MAGE-A4-selected synovial sarcoma.",
    claims: ["sts-strass-rfs", "sts-lms-os", "sts-eri-lipo-os", "sts-spear-response"],
  },
  optionGroups: [
    {
      id: "localised-preoperative",
      label: "Localised limb/trunk & primary retroperitoneal disease",
      summary: "Preoperative epirubicin-ifosfamide for high-risk limb/trunk tumours, and surgery alone vs preoperative radiotherapy in retroperitoneal sarcoma.",
      options: ["sts-standard", "sts-surgery", "sts-radiotherapy"],
    },
    {
      id: "advanced-first-line",
      label: "First-line systemic therapy for advanced sarcoma",
      summary: "Doxorubicin alone compared directly against doxorubicin-ifosfamide, doxorubicin-trabectedin (leiomyosarcoma), and gemcitabine-docetaxel.",
      options: [
        "sts-doxorubicin",
        "sts-ifosfamide",
        "sts-lms-combination",
        "sts-geddis",
      ],
    },
    {
      id: "later-line-systemic",
      label: "Later-line systemic & engineered T-cell therapies",
      summary: "Pazopanib, trabectedin, dacarbazine, eribulin (liposarcoma), and afami-cel (synovial sarcoma).",
      options: [
        "sts-pazopanib",
        "sts-trabectedin",
        "sts-dacarbazine",
        "sts-eribulin",
        "sts-afami-cel",
      ],
    },
  ],
  comparabilityHeadline: "Six direct randomised pairs anchor first-line doxorubicin comparisons, retroperitoneal radiotherapy, and later-line dacarbazine controls—while afami-cel has only single-arm data.",
  comparabilityNarrative: {
    text: "Direct randomised trials compare surgery alone vs preoperative radiotherapy (STRASS), doxorubicin alone vs doxorubicin-ifosfamide (EORTC 62012), doxorubicin-trabectedin (LMS-04), and gemcitabine-docetaxel (GeDDiS), and later-line trabectedin or eribulin against dacarbazine. No completed randomised trial directly compares doxorubicin-trabectedin against gemcitabine-docetaxel in leiomyosarcoma, or compares afami-cel against chemotherapy in synovial sarcoma.",
    claims: [
      "sts-strass-rfs",
      "sts-eortc-os",
      "sts-lms-os",
      "sts-eri-os",
      "sts-no-lms-doublets",
      "sts-no-afami-comparison",
    ],
  },
  options: {
    "sts-standard": {
      shortName: "Preoperative epirubicin + ifosfamide (limb/trunk)",
      studyLabel: "ISG-STS-1001",
      comparisonLabel: "vs Histology-tailored preoperative chemo",
      cardSummary: {
        text: "Improved projected 60-month overall survival over histology-tailored chemo in high-risk limb or trunk sarcoma (0.76 vs 0.66), with 86% vs 26% grade 3+ neutropenia.",
        claims: ["sts-isg-os", "sts-isg-dfs", "sts-isg-neutropenia"],
      },
      detailNarrative: {
        text: "At 52 months median follow-up in ISG-STS-1001, standard preoperative epirubicin plus ifosfamide outperformed histology-tailored regimens on projected overall survival (0.76 vs 0.66; DFS 0.55 vs 0.47).",
        claims: ["sts-isg-os", "sts-isg-dfs"],
      },
      watchFor: {
        text: "Grade 3 or worse neutropenia occurred in 86% with epirubicin plus ifosfamide versus 26% with histology-tailored chemotherapy.",
        claims: ["sts-isg-neutropenia"],
      },
    },
    "sts-surgery": {
      shortName: "Surgery alone (retroperitoneal sarcoma)",
      studyLabel: "STRASS (EORTC 62092)",
      comparisonLabel: "Head-to-head vs Preoperative RT + surgery",
      cardSummary: {
        text: "Matched preoperative radiotherapy plus surgery on abdominal recurrence-free survival (preoperative RT 4.5 vs surgery alone 5.0 years, HR 1.01) with fewer serious adverse events (10% vs 24%).",
        claims: ["sts-strass-rfs", "sts-strass-serious"],
      },
      detailNarrative: {
        text: "STRASS found no abdominal recurrence-free survival benefit from adding preoperative radiotherapy before resecting operable primary retroperitoneal sarcoma, while surgery alone avoided excess radiation toxicity.",
        claims: ["sts-strass-rfs", "sts-strass-serious"],
      },
    },
    "sts-radiotherapy": {
      shortName: "Preoperative radiotherapy + surgery (retroperitoneal)",
      studyLabel: "STRASS (EORTC 62092)",
      comparisonLabel: "Head-to-head vs Surgery alone",
      cardSummary: {
        text: "Did not improve abdominal recurrence-free survival over surgery alone (median 4.5 vs 5.0 years, HR 1.01) and caused more serious adverse events (24% vs 10%) and grade 3–4 lymphopenia (77% vs 1%).",
        claims: ["sts-strass-rfs", "sts-strass-serious", "sts-strass-lymphopenia"],
      },
      detailNarrative: {
        text: "Routine preoperative radiotherapy before primary retroperitoneal sarcoma resection did not meet its primary endpoint in STRASS and substantially increased severe lymphopenia and serious adverse events.",
        claims: ["sts-strass-rfs", "sts-strass-serious", "sts-strass-lymphopenia"],
      },
      watchFor: {
        text: "Grade 3–4 lymphopenia occurred in 77% (vs 1%) and serious adverse events in 24% (vs 10%) without an overall recurrence-free survival gain.",
        claims: ["sts-strass-lymphopenia", "sts-strass-serious"],
      },
    },
    "sts-doxorubicin": {
      shortName: "First-line doxorubicin alone",
      studyLabel: "EORTC 62012 / GeDDiS / ANNOUNCE",
      comparisonLabel: "Head-to-head vs Combination doublets",
      cardSummary: {
        text: "Standard first-line benchmark with lower febrile neutropenia than doxorubicin-ifosfamide (13% vs 46%) and similar survival to gemcitabine-docetaxel (gem-doc 67.3 vs doxorubicin 76.3 weeks) and doxorubicin-olaratumab.",
        claims: ["sts-eortc-fever", "sts-geddis-os", "sts-announce-os"],
      },
      detailNarrative: {
        text: "Doxorubicin alone remains the standard first-line backbone across most advanced soft-tissue sarcomas when rapid tumour shrinkage is not urgent, matching GeDDiS on 24-week PFS (46.3% vs 46.4%) and OS with better tolerability.",
        claims: ["sts-geddis-landmark", "sts-geddis-os", "sts-eortc-fever", "sts-eortc-response"],
      },
    },
    "sts-ifosfamide": {
      shortName: "First-line doxorubicin + ifosfamide",
      studyLabel: "EORTC 62012",
      comparisonLabel: "Head-to-head vs Doxorubicin alone",
      cardSummary: {
        text: "Nearly doubled objective response (26% vs 14%) and extended PFS (7.4 vs 4.6 months, HR 0.74) without proving an overall survival gain (14.3 vs 12.8 months, HR 0.83).",
        claims: ["sts-eortc-response", "sts-eortc-pfs", "sts-eortc-os"],
      },
      detailNarrative: {
        text: "Reserved for fit adults with high-grade sarcoma where rapid tumour shrinkage matters for symptom control or resectability, balancing higher response and PFS against no proven OS advantage and substantial marrow toxicity.",
        claims: ["sts-eortc-response", "sts-eortc-pfs", "sts-eortc-os", "sts-cell-addition"],
      },
      watchFor: {
        text: "Grade 3 or 4 febrile neutropenia occurred in 46% with doxorubicin plus ifosfamide versus 13% with doxorubicin alone.",
        claims: ["sts-eortc-fever"],
      },
    },
    "sts-lms-combination": {
      shortName: "First-line doxorubicin + trabectedin (leiomyosarcoma)",
      studyLabel: "LMS-04",
      comparisonLabel: "Head-to-head vs Doxorubicin alone",
      cardSummary: {
        text: "In untreated advanced leiomyosarcoma, doubled median PFS (12 vs 6 months, HR 0.37) and extended median OS to 33 vs 24 months, with higher grade 3–4 febrile neutropenia (28% vs 9%).",
        claims: ["sts-lms-pfs", "sts-lms-os", "sts-lms-fever"],
      },
      detailNarrative: {
        text: "LMS-04 established first-line doxorubicin plus trabectedin followed by trabectedin maintenance over doxorubicin alone in advanced leiomyosarcoma at 55 months median follow-up; it has not been compared directly against gemcitabine-docetaxel.",
        claims: ["sts-lms-os", "sts-lms-pfs", "sts-no-lms-doublets"],
      },
      watchFor: {
        text: "Grade 3 or 4 febrile neutropenia occurred in 28% with the combination versus 9% with doxorubicin alone.",
        claims: ["sts-lms-fever"],
      },
    },
    "sts-geddis": {
      shortName: "First-line gemcitabine + docetaxel",
      studyLabel: "GeDDiS",
      comparisonLabel: "Head-to-head vs Doxorubicin alone",
      cardSummary: {
        text: "Did not improve 24-week PFS (46.4% vs 46.3%) or OS (67.3 vs 76.3 weeks, HR 1.14) over doxorubicin alone, while causing more fatigue (14% vs 6%), dose delays (56% vs 46%), and toxicity stops (10% vs 1%).",
        claims: [
          "sts-geddis-landmark",
          "sts-geddis-os",
          "sts-geddis-fatigue",
          "sts-geddis-delay",
          "sts-geddis-stop",
        ],
      },
      detailNarrative: {
        text: "GeDDiS showed no efficacy advantage over first-line doxorubicin across advanced soft-tissue sarcoma while adding toxicity and treatment interruptions; no trial compares it directly against doxorubicin plus trabectedin in leiomyosarcoma.",
        claims: ["sts-geddis-os", "sts-geddis-stop", "sts-no-lms-doublets"],
      },
      watchFor: {
        text: "Early discontinuation for toxicity was 10% vs 1% and grade 3–4 fatigue was 14% vs 6% compared with doxorubicin.",
        claims: ["sts-geddis-stop", "sts-geddis-fatigue"],
      },
    },
    "sts-pazopanib": {
      shortName: "Later-line pazopanib (non-adipocytic)",
      studyLabel: "PALETTE",
      comparisonLabel: "vs Placebo",
      cardSummary: {
        text: "Prolonged median PFS after chemotherapy in non-adipocytic sarcoma (4.6 vs 1.6 months, HR 0.31), without a clear overall survival gain (12.5 vs 10.7 months, HR 0.86).",
        claims: ["sts-palette-pfs", "sts-palette-os"],
      },
      detailNarrative: {
        text: "PALETTE established oral pazopanib for progression-free survival in metastatic non-adipocytic soft-tissue sarcoma after chemotherapy, excluding liposarcoma.",
        claims: ["sts-palette-pfs", "sts-palette-os"],
      },
      watchFor: {
        text: "Hypertension occurred in 41% with pazopanib versus 7% with placebo.",
        claims: ["sts-palette-hypertension"],
      },
    },
    "sts-trabectedin": {
      shortName: "Later-line trabectedin (L-sarcoma)",
      studyLabel: "ET743-SAR-3007",
      comparisonLabel: "Head-to-head vs Dacarbazine",
      cardSummary: {
        text: "Prolonged PFS over dacarbazine in previously treated liposarcoma or leiomyosarcoma (HR 0.55), without an overall survival difference at final analysis (13.7 vs 13.1 months, HR 0.93).",
        claims: ["sts-trab-pfs", "sts-trab-os"],
      },
      detailNarrative: {
        text: "ET743-SAR-3007 demonstrated disease-control benefit for trabectedin over dacarbazine in L-sarcomas without translating into longer overall survival.",
        claims: ["sts-trab-pfs", "sts-trab-os"],
      },
      watchFor: {
        text: "Discontinuation for toxicity was 12.6% vs 7.7%, and grade 3–4 creatine phosphokinase elevations occurred in 5.3% vs 0.6%.",
        claims: ["sts-trab-stop", "sts-trab-ck"],
      },
    },
    "sts-dacarbazine": {
      shortName: "Later-line dacarbazine (L-sarcoma)",
      studyLabel: "ET743-SAR-3007 / Study 309",
      comparisonLabel: "Head-to-head vs Trabectedin & Eribulin",
      cardSummary: {
        text: "Active comparator in L-sarcoma trials with lower toxicity stops than trabectedin (7.7% vs 12.6%), though trabectedin improved PFS and eribulin improved OS in liposarcoma.",
        claims: ["sts-trab-stop", "sts-trab-pfs", "sts-eri-lipo-os"],
      },
      detailNarrative: {
        text: "Dacarbazine served as the active chemotherapy control in both SAR-3007 and Study 309, remaining a better-tolerated later-line comparator when newer agents are unsuitable.",
        claims: ["sts-trab-stop", "sts-trab-pfs"],
      },
    },
    "sts-eribulin": {
      shortName: "Later-line eribulin (liposarcoma)",
      studyLabel: "Study 309 (Schöffski / Demetri)",
      comparisonLabel: "Head-to-head vs Dacarbazine",
      cardSummary: {
        text: "Improved overall survival over dacarbazine overall (13.5 vs 11.5 months, HR 0.77) and strongly in liposarcoma (OS 15.6 vs 8.4 months, HR 0.51; PFS 2.9 vs 1.7 months, HR 0.52).",
        claims: ["sts-eri-os", "sts-eri-lipo-os", "sts-eri-lipo-pfs"],
      },
      detailNarrative: {
        text: "Study 309 established eribulin as an overall-survival-prolonging later-line option specifically driven by dedifferentiated, myxoid/round cell, and pleomorphic liposarcoma.",
        claims: ["sts-eri-os", "sts-eri-lipo-os", "sts-eri-lipo-pfs"],
      },
      watchFor: {
        text: "Grade 3 or worse adverse events occurred in 67% with eribulin versus 56% with dacarbazine.",
        claims: ["sts-eri-severe"],
      },
    },
    "sts-afami-cel": {
      shortName: "Afami-cel T-cell therapy (synovial sarcoma)",
      studyLabel: "SPEARHEAD-1",
      comparisonLabel: "Single-arm cohort (no control)",
      cardSummary: {
        text: "In 44 infused patients with eligible HLA-A*02 and MAGE-A4-positive synovial sarcoma, 39% responded and median OS was 15.4 months across the cohort without a comparator arm.",
        claims: ["sts-spear-response", "sts-spear-os", "sts-no-afami-comparison"],
      },
      detailNarrative: {
        text: "Afamitresgene autoleucel (afami-cel) is an engineered T-cell therapy requiring both eligible HLA-A*02 tissue type and tumour MAGE-A4 expression after prior anthracycline or ifosfamide; no randomised trial compares it with chemotherapy.",
        claims: ["sts-spear-response", "sts-spear-os", "sts-no-afami-comparison"],
      },
      watchFor: {
        text: "Cytokine release syndrome occurred in 71%, grade 3+ neutropenia in 85% after lymphodepletion, and grade 1 ICANS in 2%.",
        claims: ["sts-spear-crs", "sts-spear-neutropenia", "sts-spear-icans"],
      },
    },
  },
  visitPrompt: "“What is my exact sarcoma subtype and grade, whether rapid shrinkage is needed first line, and if I have synovial sarcoma, should we check HLA-A*02 and MAGE-A4 status early?”",
  reviewedOn: "2026-12-20",
};
