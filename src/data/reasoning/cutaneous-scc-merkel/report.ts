import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narratives for Cutaneous Squamous Cell Carcinoma and Merkel Cell Carcinoma.
 * Both models live in the `cutaneous-scc-merkel` slice and share checkpoint-inhibitor framing by clinical stage.
 */
export const cutaneousSccReport: DecisionReportNarrative = {
  decisionId: "cutaneous-scc-decision",
  questionTitle: "Where does PD-1 immunotherapy fit across resectable and advanced cutaneous squamous cell carcinoma?",
  lede: {
    text: "In cutaneous squamous cell carcinoma, checkpoint inhibitor evidence differs sharply by stage: adjuvant cemiplimab has placebo-controlled randomized data after surgery and radiotherapy for high-risk disease, while neoadjuvant cemiplimab and advanced-stage cemiplimab or pembrolizumab rest on single-arm studies—and any solid organ transplant carries high rejection risk.",
    claims: [
      "csccm-cpost-dfs",
      "csccm-neo-pcr",
      "csccm-emp-final-orr",
      "csccm-sot-rejection",
    ],
  },
  optionGroups: [
    {
      id: "curative-resectable",
      label: "Curative-intent surgical settings",
      summary: "Adjuvant cemiplimab after surgery and radiotherapy (randomized), or neoadjuvant cemiplimab before surgery (single-arm).",
      options: [
        "csccm-adjuvant-cemiplimab",
        "csccm-neoadjuvant-cemiplimab",
      ],
    },
    {
      id: "advanced-unresectable",
      label: "Advanced disease not curable by surgery or radiotherapy",
      summary: "Single-arm PD-1 cohorts (cemiplimab and pembrolizumab) for locally advanced or metastatic disease.",
      options: [
        "csccm-cemiplimab-advanced",
        "csccm-pembrolizumab-advanced",
      ],
    },
  ],
  comparabilityHeadline: "Only adjuvant cemiplimab has a randomized control arm; neoadjuvant and advanced PD-1 options come from separate single-arm studies.",
  comparabilityNarrative: {
    text: "C-POST is the sole randomized placebo-controlled trial in this model (adjuvant cemiplimab after surgery and radiotherapy, 24-month disease-free survival 87.1% vs 64.1%). Neoadjuvant cemiplimab, advanced cemiplimab (EMPOWER-CSCC-1), and advanced pembrolizumab (KEYNOTE-629) were each evaluated without control arms, and no randomized trial compares cemiplimab directly against pembrolizumab in advanced cutaneous squamous cell carcinoma.",
    claims: [
      "csccm-cpost-dfs",
      "csccm-neo-pcr",
      "csccm-emp-final-orr",
      "csccm-kn629-rm-orr",
      "csccm-no-cemiplimab-vs-pembrolizumab",
    ],
  },
  options: {
    "csccm-adjuvant-cemiplimab": {
      shortName: "Adjuvant cemiplimab (high-risk resected)",
      studyLabel: "C-POST",
      comparisonLabel: "Randomized vs Placebo",
      cardSummary: {
        text: "Improved 24-month disease-free survival (87.1% vs 64.1%) and reduced locoregional (HR 0.20) and distant (HR 0.35) recurrence after surgery and radiotherapy, with more grade 3+ adverse events (23.9% vs 14.2%).",
        claims: [
          "csccm-cpost-dfs",
          "csccm-cpost-locoregional",
          "csccm-cpost-distant",
          "csccm-cpost-ae",
        ],
      },
      detailNarrative: {
        text: "In C-POST (415 patients, 24 months median follow-up) after surgery and postoperative radiotherapy for high-risk cutaneous squamous cell carcinoma, adjuvant cemiplimab cut both locoregional (HR 0.20) and distant recurrence (HR 0.35) compared with placebo, while increasing grade 3 or higher adverse events (23.9% vs 14.2%) and discontinuations (9.8% vs 1.5%).",
        claims: [
          "csccm-cpost-dfs",
          "csccm-cpost-locoregional",
          "csccm-cpost-distant",
          "csccm-cpost-ae",
          "csccm-cpost-stop",
        ],
      },
      watchFor: {
        text: "More patients stopped cemiplimab for adverse events (9.8% vs 1.5%), and in solid organ transplant recipients checkpoint inhibitors carried 36.2% 1-year rejection and 18.4% 1-year graft loss.",
        claims: ["csccm-cpost-stop", "csccm-sot-rejection", "csccm-sot-graft-loss"],
      },
    },
    "csccm-neoadjuvant-cemiplimab": {
      shortName: "Neoadjuvant cemiplimab (resectable)",
      studyLabel: "Gross et al. (Phase II)",
      comparisonLabel: "Single-arm cohort (no control arm)",
      cardSummary: {
        text: "Produced a 51% pathological complete response (40 of 79 patients) and 76.2% estimated 54-month event-free survival in a single-arm trial, with 18% grade 3+ adverse events.",
        claims: ["csccm-neo-pcr", "csccm-neo-efs-54m", "csccm-neo-ae"],
      },
      detailNarrative: {
        text: "In a 79-patient single-arm phase 2 trial for resectable cutaneous squamous cell carcinoma, preoperative cemiplimab achieved pathological complete response in 51% and 54-month event-free survival of 76.2%, with grade 3 or higher adverse events in 18% and no randomized surgical-only comparator.",
        claims: ["csccm-neo-pcr", "csccm-neo-efs-54m", "csccm-neo-ae"],
      },
      watchFor: {
        text: "Grade 3+ adverse events occurred in 18%, and solid organ transplant recipients face 36.2% 1-year acute rejection and 18.4% 1-year graft loss on checkpoint inhibitors.",
        claims: ["csccm-neo-ae", "csccm-sot-rejection", "csccm-sot-graft-loss"],
      },
    },
    "csccm-cemiplimab-advanced": {
      shortName: "Cemiplimab (advanced unresectable)",
      studyLabel: "EMPOWER-CSCC-1",
      comparisonLabel: "Single-arm cohort (no head-to-head vs pembrolizumab)",
      cardSummary: {
        text: "Pooled long-term response rate was 47.2% (47% in metastatic disease; 34 of 78 locally advanced), with 31.1% grade 3+ serious treatment-emergent adverse events and no direct comparison against pembrolizumab.",
        claims: [
          "csccm-emp-final-orr",
          "csccm-emp-mets-orr",
          "csccm-emp-la-orr",
          "csccm-emp-final-sae",
          "csccm-no-cemiplimab-vs-pembrolizumab",
        ],
      },
      detailNarrative: {
        text: "Across EMPOWER-CSCC-1 cohorts at 42.5 months, cemiplimab maintained a 47.2% objective response rate in advanced disease not curable by surgery or radiation. Grade 3+ serious treatment-emergent events occurred in 31.1%, and the locally advanced cohort recorded 1 treatment-related death after aspiration pneumonia.",
        claims: [
          "csccm-emp-final-orr",
          "csccm-emp-final-sae",
          "csccm-emp-la-ae",
          "csccm-no-cemiplimab-vs-pembrolizumab",
        ],
      },
      watchFor: {
        text: "Grade 3+ serious adverse events occurred in 31.1% overall (with 1 fatal aspiration pneumonia in the locally advanced cohort); solid organ transplant carries high rejection and graft-loss risk.",
        claims: ["csccm-emp-final-sae", "csccm-emp-la-ae", "csccm-sot-rejection", "csccm-sot-graft-loss"],
      },
    },
    "csccm-pembrolizumab-advanced": {
      shortName: "Pembrolizumab (advanced unresectable)",
      studyLabel: "KEYNOTE-629",
      comparisonLabel: "Single-arm cohort (no head-to-head vs cemiplimab)",
      cardSummary: {
        text: "Objective response rates were 50.0% in locally advanced disease and 35.2% in recurrent or metastatic disease, with 11.9% grade 3+ treatment-related adverse events and no direct trial against cemiplimab.",
        claims: [
          "csccm-kn629-la-orr",
          "csccm-kn629-rm-orr",
          "csccm-kn629-ae",
          "csccm-no-cemiplimab-vs-pembrolizumab",
        ],
      },
      detailNarrative: {
        text: "In the single-arm KEYNOTE-629 study, pembrolizumab produced responses in 50.0% of locally advanced and 35.2% of recurrent or metastatic cutaneous squamous cell carcinomas, with grade 3+ treatment-related adverse events in 11.9%. No randomized trial compares pembrolizumab against cemiplimab.",
        claims: [
          "csccm-kn629-la-orr",
          "csccm-kn629-rm-orr",
          "csccm-kn629-ae",
          "csccm-no-cemiplimab-vs-pembrolizumab",
        ],
      },
      watchFor: {
        text: "Grade 3+ treatment-related events occurred in 11.9%, and solid organ transplant recipients face 36.2% 1-year acute rejection and 18.4% 1-year graft loss on immune checkpoint therapy.",
        claims: ["csccm-kn629-ae", "csccm-sot-rejection", "csccm-sot-graft-loss"],
      },
    },
  },
  visitPrompt: "“Is my cutaneous squamous cell carcinoma curable with surgery and radiotherapy, do I meet high-risk criteria for adjuvant cemiplimab, and how do my immune history or any organ transplant affect PD-1 safety?”",
  reviewedOn: "2026-12-20",
};

export const merkelCellReport: DecisionReportNarrative = {
  decisionId: "merkel-cell-decision",
  questionTitle: "Which checkpoint inhibitor evidence applies across resected and advanced Merkel cell carcinoma?",
  lede: {
    text: "In Merkel cell carcinoma, checkpoint inhibitors anchor advanced disease through single-arm studies of avelumab, pembrolizumab, and retifanlimab, while adjuvant nivolumab after complete resection rests on an interim randomized analysis whose confidence interval still crosses no effect.",
    claims: [
      "csccm-admec-dfs",
      "csccm-jav-b-orr",
      "csccm-kn17-orr",
      "csccm-pod-orr",
    ],
  },
  optionGroups: [
    {
      id: "adjuvant-resected",
      label: "After complete surgical resection (adjuvant)",
      summary: "Interim randomized data for adjuvant nivolumab versus observation while larger trials remain unpublished.",
      options: ["csccm-adjuvant-nivolumab-merkel"],
    },
    {
      id: "first-line-advanced",
      label: "First systemic treatment for advanced or metastatic disease",
      summary: "Single-arm PD-1 and PD-L1 cohorts with multi-year survival follow-up.",
      options: [
        "csccm-avelumab-first-line",
        "csccm-pembrolizumab-first-line",
        "csccm-retifanlimab-first-line",
      ],
    },
    {
      id: "after-chemotherapy",
      label: "After chemotherapy has stopped working",
      summary: "Single-arm avelumab evidence in chemotherapy-pretreated metastatic disease.",
      options: ["csccm-avelumab-after-chemotherapy"],
    },
  ],
  comparabilityHeadline: "No randomized trial compares first-line checkpoint inhibitors against one another, and adjuvant evidence is currently limited to one interim report.",
  comparabilityNarrative: {
    text: "ADMEC-O is the only published randomized adjuvant checkpoint-inhibitor report (interim nivolumab vs observation, 24-month DFS 84% vs 73%, HR 0.58 with 95% CI 0.30 to 1.12); larger adjuvant pembrolizumab and avelumab trials have not yet published results. In advanced disease, avelumab, pembrolizumab, and retifanlimab were each tested in separate single-arm studies, and no randomized trial compares first-line avelumab against pembrolizumab.",
    claims: [
      "csccm-admec-dfs",
      "csccm-adjuvant-merkel-pending",
      "csccm-no-avelumab-vs-pembrolizumab",
      "csccm-pod-orr",
    ],
  },
  options: {
    "csccm-adjuvant-nivolumab-merkel": {
      shortName: "Adjuvant nivolumab (completely resected)",
      studyLabel: "ADMEC-O (interim)",
      comparisonLabel: "Randomized vs Observation",
      cardSummary: {
        text: "Interim 24-month disease-free survival was 84% vs 73% against observation (HR 0.58; CI crossed 1), alongside higher grade 3 or 4 adverse events (42% vs 11%).",
        claims: ["csccm-admec-dfs", "csccm-admec-ae", "csccm-adjuvant-merkel-pending"],
      },
      detailNarrative: {
        text: "At 24.3 months median follow-up in ADMEC-O (118 nivolumab vs 61 observation), 24-month disease-free survival was 84% versus 73% (HR 0.58, 95% CI 0.30 to 1.12), an interim difference that could still be chance. Larger randomized adjuvant trials of pembrolizumab and avelumab have not yet reported.",
        claims: ["csccm-admec-dfs", "csccm-admec-ae", "csccm-adjuvant-merkel-pending"],
      },
      watchFor: {
        text: "Grade 3 or 4 adverse events occurred in 42% (48 of 115) on adjuvant nivolumab versus 11% (7 of 61) under observation.",
        claims: ["csccm-admec-ae"],
      },
    },
    "csccm-avelumab-first-line": {
      shortName: "First-line avelumab (metastatic)",
      studyLabel: "JAVELIN Merkel-200 Part B",
      comparisonLabel: "Single-arm cohort (no head-to-head vs pembrolizumab)",
      cardSummary: {
        text: "Objective response rate was 39.7% (35 of 116 durable), median overall survival was 20.3 months, and 4-year survival was 38%, with 18.1% grade 3 or 4 treatment-related events.",
        claims: ["csccm-jav-b-orr", "csccm-jav-b-os", "csccm-jav-b-ae"],
      },
      detailNarrative: {
        text: "In JAVELIN Merkel-200 Part B (116 untreated metastatic patients, 54.3 months median follow-up), avelumab produced responses in 39.7%, median survival of 20.3 months, and 4-year survival of 38%. No randomized trial compares first-line avelumab directly against pembrolizumab.",
        claims: [
          "csccm-jav-b-orr",
          "csccm-jav-b-os",
          "csccm-jav-b-ae",
          "csccm-no-avelumab-vs-pembrolizumab",
        ],
      },
      watchFor: {
        text: "Grade 3 or 4 treatment-related adverse events occurred in 18.1% (21 of 116) on first-line avelumab.",
        claims: ["csccm-jav-b-ae"],
      },
    },
    "csccm-pembrolizumab-first-line": {
      shortName: "First-line pembrolizumab (advanced)",
      studyLabel: "KEYNOTE-017",
      comparisonLabel: "Single-arm cohort (no head-to-head vs avelumab)",
      cardSummary: {
        text: "Response rate reached 58% and three-year overall survival was 59.4% in a 50-patient single-arm cohort, with grade 3+ treatment-related events in 15 of 50 patients (including one treatment-related death).",
        claims: ["csccm-kn17-orr", "csccm-kn17-os-3y", "csccm-kn17-ae"],
      },
      detailNarrative: {
        text: "KEYNOTE-017 studied first-line pembrolizumab in 50 patients with advanced Merkel cell carcinoma without a control group, reporting a 58% response rate and 59.4% three-year overall survival. No randomized trial compares pembrolizumab against avelumab.",
        claims: [
          "csccm-kn17-orr",
          "csccm-kn17-os-3y",
          "csccm-kn17-ae",
          "csccm-no-avelumab-vs-pembrolizumab",
        ],
      },
      watchFor: {
        text: "Grade 3 or higher treatment-related adverse events affected 15 of 50 patients with longer follow-up, including one treatment-related death in the initial report.",
        claims: ["csccm-kn17-ae"],
      },
    },
    "csccm-retifanlimab-first-line": {
      shortName: "First-line retifanlimab (advanced)",
      studyLabel: "POD1UM-201",
      comparisonLabel: "Single-arm cohort (no control arm)",
      cardSummary: {
        text: "Produced responses in 55 of 101 untreated advanced patients and 63% 3-year overall survival, with grade 3 immune-related adverse events in 10.9%.",
        claims: ["csccm-pod-orr", "csccm-pod-os-3y", "csccm-pod-ae"],
      },
      detailNarrative: {
        text: "In the 101-patient single-arm POD1UM-201 trial for untreated recurrent locally advanced or metastatic Merkel cell carcinoma, retifanlimab achieved 55 responses and 63% 3-year overall survival (median not reached), with grade 3 immune-related adverse events in 10.9% (11 of 101).",
        claims: ["csccm-pod-orr", "csccm-pod-os-3y", "csccm-pod-ae"],
      },
      watchFor: {
        text: "Grade 3 immune-related adverse events occurred in 10.9% (11 of 101) of patients on retifanlimab.",
        claims: ["csccm-pod-ae"],
      },
    },
    "csccm-avelumab-after-chemotherapy": {
      shortName: "Avelumab after chemotherapy",
      studyLabel: "JAVELIN Merkel-200 Part A",
      comparisonLabel: "Single-arm cohort (no control arm)",
      cardSummary: {
        text: "In chemotherapy-pretreated metastatic disease, 28 of 88 patients responded, median survival was 12.6 months, and 26% were alive at five years, with grade 3 treatment-related events in 4 of 88.",
        claims: ["csccm-jav-a-orr", "csccm-jav-a-os", "csccm-jav-a-ae"],
      },
      detailNarrative: {
        text: "In JAVELIN Merkel-200 Part A (88 patients whose metastatic disease progressed after chemotherapy), avelumab produced 28 responses, a median survival of 12.6 months, five-year survival of 26%, and grade 3 treatment-related adverse events in 4 of 88 patients.",
        claims: ["csccm-jav-a-orr", "csccm-jav-a-os", "csccm-jav-a-ae"],
      },
    },
  },
  visitPrompt: "“Given my stage and whether I have had prior systemic therapy, should we consider active monitoring versus adjuvant immunotherapy—or which first-line checkpoint inhibitor fits my schedule and safety profile?”",
  reviewedOn: "2026-12-20",
};
