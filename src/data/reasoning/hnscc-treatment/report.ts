import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Head and Neck Squamous Cell Carcinoma (HNSCC).
 * Covers curative HPV-positive chemoradiotherapy, perioperative pembrolizumab, first-line recurrent/metastatic therapy,
 * and platinum-refractory immunotherapy.
 */
export const report: DecisionReportNarrative = {
  decisionId: "hnscc-treatment-decision",
  questionTitle: "How do immunotherapy, chemotherapy, and cetuximab compare across head and neck cancer settings?",
  lede: {
    text: "Choices in head and neck squamous cell carcinoma separate cleanly by setting and biomarkers: cisplatin remains the curative benchmark over cetuximab during radiotherapy for HPV-positive oropharyngeal cancer, perioperative pembrolizumab adds event-free survival in resectable PD-L1-positive disease, and PD-L1 combined positive score (CPS) guides first-line recurrent or metastatic immunotherapy.",
    claims: ["hn-rtog-os", "hn-k689-cps1", "hn-k048-mono-cps20", "hn-k048-combo-total"],
  },
  optionGroups: [
    {
      id: "curative-locoregional",
      label: "Curative-intent locally advanced disease",
      summary: "Definitive chemoradiotherapy for HPV-positive oropharyngeal cancer and perioperative pembrolizumab for resectable disease.",
      options: [
        "hn-radiotherapy-cisplatin",
        "hn-radiotherapy-cetuximab",
        "hn-perioperative-pembrolizumab",
      ],
    },
    {
      id: "first-line-recurrent-metastatic",
      label: "First-line recurrent or metastatic disease",
      summary: "Pembrolizumab alone, pembrolizumab plus chemotherapy, or cetuximab plus chemotherapy guided by PD-L1 CPS.",
      options: [
        "hn-pembrolizumab-alone",
        "hn-pembrolizumab-chemotherapy",
        "hn-cetuximab-chemotherapy",
      ],
    },
    {
      id: "after-platinum",
      label: "After progression on platinum chemotherapy",
      summary: "Single-agent checkpoint inhibitors tested against investigator's choice after platinum failure.",
      options: [
        "hn-nivolumab-after-platinum",
        "hn-pembrolizumab-after-platinum",
      ],
    },
  ],
  comparabilityHeadline: "Direct trials compare cisplatin vs cetuximab with radiotherapy and both pembrolizumab arms vs cetuximab plus chemo, but not pembrolizumab alone vs combo.",
  comparabilityNarrative: {
    text: "In HPV-positive oropharyngeal cancer, RTOG 1016 and De-ESCALaTE directly proved cisplatin prolonged survival over cetuximab during radiotherapy. In first-line recurrent or metastatic disease, KEYNOTE-048 directly compared pembrolizumab alone and pembrolizumab plus chemotherapy separately against cetuximab plus chemotherapy, but no randomised trial directly compares pembrolizumab alone against pembrolizumab plus chemotherapy—nor nivolumab against pembrolizumab after platinum.",
    claims: [
      "hn-rtog-os",
      "hn-escalate-os",
      "hn-k048-combo-total",
      "hn-no-mono-vs-combo",
      "hn-no-nivo-vs-pembro",
    ],
  },
  options: {
    "hn-pembrolizumab-alone": {
      shortName: "First-line pembrolizumab alone (CPS ≥ 1)",
      studyLabel: "KEYNOTE-048",
      comparisonLabel: "Head-to-head vs Cetuximab + chemo",
      cardSummary: {
        text: "Prolonged overall survival vs cetuximab plus chemotherapy in CPS ≥ 20 (HR 0.61) and CPS ≥ 1 (HR 0.74) with fewer grade 3+ events (55% vs 83%), though PFS did not improve and CPS 1–19 was uncertain (HR 0.86).",
        claims: [
          "hn-k048-mono-cps20",
          "hn-k048-mono-cps1",
          "hn-k048-safety",
          "hn-k048-mono-pfs",
          "hn-k048-mono-cps119",
        ],
      },
      detailNarrative: {
        text: "KEYNOTE-048 established first-line pembrolizumab monotherapy for PD-L1 CPS 1 or more, with the clearest survival signal in CPS 20 or higher and substantially lower overall toxicity than chemotherapy regimens. NICE TA661 recommends single-agent pembrolizumab for CPS ≥ 1 stopped at 2 years, while no trial directly compares monotherapy against pembrolizumab plus chemotherapy.",
        claims: [
          "hn-k048-mono-cps20",
          "hn-nice-ta661",
          "hn-no-mono-vs-combo",
          "hn-k048-mono-cps0",
        ],
      },
      watchFor: {
        text: "Did not improve progression-free survival over cetuximab plus chemotherapy, was uncertain in post hoc CPS 1–19 (HR 0.86), and did not favour pembrolizumab when CPS was below 1 (HR 1.51).",
        claims: ["hn-k048-mono-pfs", "hn-k048-mono-cps119", "hn-k048-mono-cps0"],
      },
    },
    "hn-pembrolizumab-chemotherapy": {
      shortName: "First-line pembrolizumab + platinum/5-FU",
      studyLabel: "KEYNOTE-048",
      comparisonLabel: "Head-to-head vs Cetuximab + chemo",
      cardSummary: {
        text: "Prolonged overall survival across all patients (HR 0.72; five-year survival 16.0% vs 5.2%), CPS ≥ 20 (HR 0.63), and post hoc CPS 1–19 (HR 0.71), with 85% grade 3+ adverse events.",
        claims: [
          "hn-k048-combo-total",
          "hn-k048-combo-cps20",
          "hn-k048-combo-cps119",
          "hn-k048-safety",
        ],
      },
      detailNarrative: {
        text: "Adding pembrolizumab to platinum and fluorouracil prolonged overall survival over cetuximab plus chemotherapy in the overall population and in CPS ≥ 1 (HR 0.65), though EU authorisation requires CPS ≥ 1 and NICE TA661 restricts NHS funding to monotherapy. Benefit in CPS below 1 remained uncertain (HR 1.21).",
        claims: [
          "hn-k048-combo-cps1",
          "hn-eu-label-first-line",
          "hn-nice-ta661",
          "hn-k048-combo-cps0",
        ],
      },
      watchFor: {
        text: "Grade 3 or worse adverse events occurred in 85% (comparable to 83% on cetuximab plus chemotherapy), and progression-free survival did not improve at the second interim analysis.",
        claims: ["hn-k048-safety", "hn-k048-combo-pfs"],
      },
    },
    "hn-cetuximab-chemotherapy": {
      shortName: "First-line cetuximab + platinum/5-FU",
      studyLabel: "EXTREME / KEYNOTE-048",
      comparisonLabel: "Head-to-head vs Pembrolizumab arms",
      cardSummary: {
        text: "Extended median survival over chemotherapy alone in EXTREME (10.1 vs 7.4 months, HR 0.80), but was outperformed on overall survival by pembrolizumab-based regimens in KEYNOTE-048.",
        claims: ["hn-extreme-os", "hn-k048-combo-total", "hn-k048-mono-cps1"],
      },
      detailNarrative: {
        text: "EXTREME established cetuximab plus platinum and fluorouracil over chemotherapy alone before KEYNOTE-048 showed superior five-year survival with pembrolizumab plus chemotherapy overall and pembrolizumab alone in CPS ≥ 1 disease.",
        claims: ["hn-extreme-os", "hn-k048-combo-total", "hn-k048-mono-cps1"],
      },
      watchFor: {
        text: "Sepsis occurred in 9 patients on cetuximab plus chemotherapy versus 1 on chemotherapy alone in EXTREME.",
        claims: ["hn-extreme-sepsis"],
      },
    },
    "hn-nivolumab-after-platinum": {
      shortName: "Nivolumab (platinum-refractory)",
      studyLabel: "CheckMate 141",
      comparisonLabel: "vs Investigator's choice chemo",
      cardSummary: {
        text: "Prolonged survival after platinum progression (HR 0.68; 24-month survival 16.9% vs 6.0%) with fewer grade 3–4 treatment-related events (15.3% vs 36.9%).",
        claims: ["hn-cm141-os", "hn-cm141-safety"],
      },
      detailNarrative: {
        text: "In CheckMate 141, nivolumab extended survival over methotrexate, docetaxel, or cetuximab—most clearly in PD-L1 ≥ 1% tumours (HR 0.55)—though progression-free survival did not clearly separate (HR 0.87). No trial compares nivolumab directly against pembrolizumab after platinum.",
        claims: [
          "hn-cm141-os",
          "hn-cm141-pdl1-pos",
          "hn-cm141-pfs",
          "hn-no-nivo-vs-pembro",
        ],
      },
      watchFor: {
        text: "Survival benefit was uncertain when tumour PD-L1 was below 1% (HR 0.73) and PFS did not clearly differ (HR 0.87).",
        claims: ["hn-cm141-pdl1-neg", "hn-cm141-pfs"],
      },
    },
    "hn-pembrolizumab-after-platinum": {
      shortName: "Pembrolizumab (platinum-refractory)",
      studyLabel: "KEYNOTE-040",
      comparisonLabel: "vs Investigator's choice chemo",
      cardSummary: {
        text: "Extended median overall survival to 8.4 vs 6.9 months (HR 0.80) with lower grade 3+ treatment-related toxicity (13% vs 36%).",
        claims: ["hn-k040-os", "hn-k040-safety"],
      },
      detailNarrative: {
        text: "KEYNOTE-040 showed improved survival and fewer severe treatment-related adverse events with pembrolizumab versus standard single-agent therapy after platinum progression. It has not been directly compared with nivolumab.",
        claims: ["hn-k040-os", "hn-k040-safety", "hn-no-nivo-vs-pembro"],
      },
    },
    "hn-radiotherapy-cisplatin": {
      shortName: "Radiotherapy + cisplatin (HPV+ oropharynx)",
      studyLabel: "RTOG 1016 / De-ESCALaTE",
      comparisonLabel: "Head-to-head vs Cetuximab + RT",
      cardSummary: {
        text: "Delivered higher survival than cetuximab during radiotherapy in RTOG 1016 (five-year OS 84.6% vs 77.9%) and De-ESCALaTE (two-year OS 97.5% vs 89.4%), with lower locoregional failure.",
        claims: ["hn-rtog-os", "hn-escalate-os", "hn-rtog-lrf"],
      },
      detailNarrative: {
        text: "Two phase III randomised trials confirmed cisplatin plus radiotherapy remains the standard for cisplatin-eligible HPV-positive oropharyngeal cancer, with better overall survival, progression-free survival, and locoregional control than cetuximab.",
        claims: ["hn-rtog-os", "hn-rtog-pfs", "hn-rtog-lrf", "hn-escalate-os"],
      },
      watchFor: {
        text: "Moderate-to-severe acute toxicity was 81.7% (vs 77.4% with cetuximab) and late toxicity 20.4% (vs 16.5%) in RTOG 1016.",
        claims: ["hn-rtog-toxicity"],
      },
    },
    "hn-radiotherapy-cetuximab": {
      shortName: "Radiotherapy + cetuximab (HPV+ oropharynx)",
      studyLabel: "RTOG 1016 / De-ESCALaTE",
      comparisonLabel: "Head-to-head vs Cisplatin + RT",
      cardSummary: {
        text: "Failed non-inferiority against cisplatin in RTOG 1016 (HR 1.45 for death; higher locoregional failure HR 2.05) and showed lower survival in De-ESCALaTE without reducing overall severe toxicity.",
        claims: ["hn-rtog-os", "hn-rtog-lrf", "hn-escalate-os", "hn-escalate-toxicity"],
      },
      detailNarrative: {
        text: "Replacing cisplatin with cetuximab in cisplatin-eligible HPV-positive oropharyngeal cancer worsened survival and tumour control across both RTOG 1016 and De-ESCALaTE while producing the same mean severe toxicity burden at 24 months (4.8 events per patient in both arms).",
        claims: ["hn-rtog-os", "hn-rtog-pfs", "hn-escalate-os", "hn-escalate-toxicity"],
      },
      watchFor: {
        text: "Inferior survival and higher locoregional failure (HR 2.05) and progression risk (HR 1.72) compared with cisplatin when cisplatin is feasible.",
        claims: ["hn-rtog-os", "hn-rtog-pfs", "hn-rtog-lrf"],
      },
    },
    "hn-perioperative-pembrolizumab": {
      shortName: "Perioperative pembrolizumab (resectable)",
      studyLabel: "KEYNOTE-689",
      comparisonLabel: "vs Standard surgery + adjuvant care",
      cardSummary: {
        text: "Improved 36-month event-free survival in CPS ≥ 10 (59.8% vs 45.9%, HR 0.66) and CPS ≥ 1 (58.2% vs 44.9%, HR 0.70); overall survival has not yet been reported.",
        claims: ["hn-k689-cps10", "hn-k689-cps1", "hn-no-perioperative-os"],
      },
      detailNarrative: {
        text: "KEYNOTE-689 added neoadjuvant and adjuvant pembrolizumab to standard surgery-based care for resectable locally advanced HNSCC, improving event-free survival across CPS subgroups and overall (57.6% vs 46.4%, HR 0.73). Both US and EU approvals require CPS ≥ 1, and overall survival remains immature.",
        claims: [
          "hn-k689-total",
          "hn-fda-perioperative-cps1",
          "hn-eu-label-perioperative",
          "hn-no-perioperative-os",
        ],
      },
      watchFor: {
        text: "Grade 3+ treatment-related events occurred in 44.6% vs 42.9% (deaths 1.1% vs 0.3%), and grade 3+ potentially immune-mediated events occurred in 10.0%.",
        claims: ["hn-k689-safety", "hn-k689-immune"],
      },
    },
  },
  visitPrompt: "“What are my HPV status and PD-L1 combined positive score (CPS), am I fit for cisplatin if radiotherapy is planned, and how do local funding rules affect single-agent versus combination immunotherapy?”",
  reviewedOn: "2026-12-20",
};
