import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Muscle-Invasive and Advanced Urothelial Cancer.
 * Covers perioperative MIBC (NIAGARA, EV-303/KEYNOTE-905), adjuvant/ctDNA-guided immunotherapy
 * (CheckMate 274, AMBASSADOR, IMvigor011), and first-line/maintenance advanced disease (EV-302, CheckMate 901, JAVELIN Bladder 100).
 */
export const report: DecisionReportNarrative = {
  decisionId: "urothelial-treatment-decision",
  questionTitle: "Which perioperative, adjuvant, or first-line regimen fits muscle-invasive or advanced urothelial cancer?",
  lede: {
    text: "Urothelial cancer trials divide by stage, cisplatin eligibility, and prior immunotherapy: around cystectomy, NIAGARA and KEYNOTE-905 improved event-free and overall survival in cisplatin-eligible and cisplatin-ineligible patients respectively, adjuvant and ctDNA-guided trials address post-surgery risk, and in advanced disease EV-302, CheckMate 901, and JAVELIN Bladder 100 each extended survival against chemotherapy or supportive care.",
    claims: ["uro-niagara-os", "wave9h-ev303-os-hr-claim", "uro-im011-os", "uro-ev-os", "uro-cm901-os"],
  },
  optionGroups: [
    {
      id: "perioperative-mibc",
      label: "Muscle-invasive bladder cancer: perioperative regimens around cystectomy",
      summary: "Cisplatin-eligible perioperative durvalumab plus gemcitabine-cisplatin (NIAGARA) and cisplatin-ineligible perioperative enfortumab vedotin plus pembrolizumab (KEYNOTE-905).",
      options: ["uro-perioperative-durvalumab", "uro-perioperative-ev-pembrolizumab"],
    },
    {
      id: "adjuvant-post-cystectomy",
      label: "Post-cystectomy adjuvant & ctDNA-guided immunotherapy",
      summary: "Adjuvant nivolumab (CheckMate 274), adjuvant pembrolizumab (AMBASSADOR), and ctDNA-triggered atezolizumab (IMvigor011) after surgery without neoadjuvant immunotherapy.",
      options: [
        "uro-adjuvant-nivolumab",
        "uro-adjuvant-pembrolizumab",
        "uro-ctdna-atezolizumab",
      ],
    },
    {
      id: "advanced-first-line-maintenance",
      label: "Advanced urothelial cancer: first-line combinations & maintenance",
      summary: "First-line enfortumab vedotin plus pembrolizumab (EV-302), nivolumab plus gemcitabine-cisplatin (CheckMate 901), and switch-maintenance avelumab (JAVELIN Bladder 100).",
      options: ["uro-ev-pembrolizumab", "uro-nivolumab-gc", "uro-avelumab"],
    },
  ],
  comparabilityHeadline: "No randomized trial directly compares these immunotherapy regimens against one another; each trial tested its strategy against chemotherapy, surgery alone, observation, or placebo.",
  comparabilityNarrative: {
    text: "Around cystectomy, NIAGARA compared perioperative durvalumab against neoadjuvant gemcitabine-cisplatin in cisplatin-eligible patients while KEYNOTE-905 compared perioperative enfortumab vedotin plus pembrolizumab against surgery alone in cisplatin-ineligible patients, and no completed trial tests switching from neoadjuvant durvalumab to adjuvant nivolumab. In advanced cisplatin-eligible disease, EV-302 and CheckMate 901 each beat platinum chemotherapy separately with no direct trial comparing them, and no randomized trial establishes second-line therapy after enfortumab vedotin plus pembrolizumab.",
    claims: [
      "uro-niagara-efs",
      "wave9h-ev303-efs-hr-claim",
      "uro-no-switch",
      "uro-indirect-choice",
      "uro-no-head-to-head",
      "uro-no-second-line",
    ],
  },
  options: {
    "uro-perioperative-durvalumab": {
      shortName: "Perioperative durvalumab + gemcitabine/cisplatin",
      studyLabel: "NIAGARA",
      comparisonLabel: "vs Neoadjuvant gemcitabine/cisplatin",
      cardSummary: {
        text: "Improved event-free survival (HR 0.68) and 24-month overall survival (82.2% vs 75.2%, HR 0.75) in cisplatin-eligible MIBC with similar grade 3–4 events (40.6% vs 40.9%), though planned pCR testing missed significance (33.8% vs 25.8%).",
        claims: ["uro-niagara-efs", "uro-niagara-os", "uro-niagara-safety", "uro-niagara-pcr"],
      },
      detailNarrative: {
        text: "NIAGARA delivered durvalumab alongside neoadjuvant gemcitabine-cisplatin and continued it after cystectomy; no completed randomized trial tests switching to adjuvant nivolumab instead of continuing durvalumab.",
        claims: ["uro-niagara-efs", "uro-niagara-os", "uro-niagara-pcr", "uro-no-switch"],
      },
      watchFor: {
        text: "Grade 3–4 treatment-related events occurred in 40.6% vs 40.9%, and planned pathologic complete response analysis did not reach statistical significance.",
        claims: ["uro-niagara-safety", "uro-niagara-pcr"],
      },
    },
    "uro-perioperative-ev-pembrolizumab": {
      shortName: "Perioperative EV + pembrolizumab (cisplatin-ineligible)",
      studyLabel: "KEYNOTE-905 / EV-303",
      comparisonLabel: "vs Surgery alone",
      cardSummary: {
        text: "Improved event-free survival, overall survival, and pathological complete response over surgery alone in patients who could not take or declined cisplatin, with more severe adverse events.",
        claims: [
          "wave9h-ev303-efs-hr-claim",
          "wave9h-ev303-os-hr-claim",
          "wave9h-ev303-pcr-claim",
          "wave9h-ev303-grade3-claim",
        ],
      },
      detailNarrative: {
        text: "For muscle-invasive bladder cancer when cisplatin is unsuitable or declined, perioperative enfortumab vedotin plus pembrolizumab outperformed surgery alone across event-free survival, overall survival, and pathologic clearance while adding treatment-related toxicity.",
        claims: [
          "wave9h-ev303-efs-hr-claim",
          "wave9h-ev303-os-hr-claim",
          "wave9h-ev303-pcr-claim",
          "wave9h-ev303-grade3-claim",
        ],
      },
      watchFor: {
        text: "KEYNOTE-905 reported more severe adverse events with perioperative enfortumab vedotin plus pembrolizumab than with surgery alone.",
        claims: ["wave9h-ev303-grade3-claim"],
      },
    },
    "uro-adjuvant-nivolumab": {
      shortName: "Adjuvant nivolumab (high-risk post-surgery)",
      studyLabel: "CheckMate 274",
      comparisonLabel: "vs Placebo after complete resection",
      cardSummary: {
        text: "Extended median disease-free survival overall (21.9 vs 11.0 months, HR 0.74) and in PD-L1 ≥1% (55.5 vs 8.4 months, HR 0.58), while overall survival remained statistically uncertain (75.0 vs 50.1 months, HR 0.83).",
        claims: ["uro-cm274-dfs", "uro-cm274-dfs-positive", "uro-cm274-os"],
      },
      detailNarrative: {
        text: "CheckMate 274 applies after complete negative-margin resection without prior neoadjuvant immunotherapy; switching to nivolumab after neoadjuvant durvalumab has no completed randomized comparison.",
        claims: ["uro-cm274-dfs", "uro-cm274-os", "uro-cm274-safety", "uro-no-switch"],
      },
      watchFor: {
        text: "Grade 3+ treatment-related events occurred in 17.9% vs 7.2% on placebo, including fatal pneumonitis.",
        claims: ["uro-cm274-safety"],
      },
    },
    "uro-adjuvant-pembrolizumab": {
      shortName: "Adjuvant pembrolizumab (AMBASSADOR)",
      studyLabel: "AMBASSADOR",
      comparisonLabel: "vs Observation after surgery",
      cardSummary: {
        text: "Prolonged median disease-free survival (29.6 vs 14.2 months, HR 0.73) in high-risk post-surgery urothelial cancer (including microscopic positive margins), with no clear interim overall survival difference (HR 0.98).",
        claims: ["uro-ambassador-dfs", "uro-ambassador-os"],
      },
      detailNarrative: {
        text: "AMBASSADOR confirmed a disease-free survival gain for adjuvant pembrolizumab over observation across broader post-cystectomy eligibility including microscopic positive margins, while interim overall survival showed no clear difference.",
        claims: ["uro-ambassador-dfs", "uro-ambassador-os"],
      },
    },
    "uro-ctdna-atezolizumab": {
      shortName: "ctDNA-guided atezolizumab post-cystectomy",
      studyLabel: "IMvigor011 & IMvigor010",
      comparisonLabel: "vs Placebo when blood ctDNA is positive",
      cardSummary: {
        text: "When surveillance detected tumour DNA after cystectomy without visible recurrence, atezolizumab improved both median DFS (9.9 vs 4.8 months, HR 0.64) and median OS (32.8 vs 21.1 months, HR 0.59), whereas unselected IMvigor010 showed no clear gain.",
        claims: ["uro-im011-dfs", "uro-im011-os", "uro-im010-dfs", "uro-im010-os"],
      },
      detailNarrative: {
        text: "IMvigor011 prospectively validated the earlier exploratory IMvigor010 ctDNA-positive signal (OS HR 0.59) by selecting patients with detectable circulating tumour DNA after cystectomy, showing clear DFS and OS benefits where unselected adjuvant atezolizumab failed (DFS HR 0.89; OS HR 0.91).",
        claims: ["uro-im011-dfs", "uro-im011-os", "uro-im010-os-positive", "uro-im010-dfs", "uro-im010-os"],
      },
      watchFor: {
        text: "Grade 3 or 4 adverse events occurred in 28% with atezolizumab versus 22% with placebo among ctDNA-positive patients.",
        claims: ["uro-im011-safety"],
      },
    },
    "uro-ev-pembrolizumab": {
      shortName: "Enfortumab vedotin + pembrolizumab (1L)",
      studyLabel: "EV-302",
      comparisonLabel: "vs Platinum chemotherapy",
      cardSummary: {
        text: "Extended median OS (33.8 vs 15.9 months, HR 0.51), median PFS (12.5 vs 6.3 months, HR 0.48), and confirmed responses (67.7% vs 44.4%) over platinum chemotherapy with fewer grade 3+ events (55.9% vs 69.5%).",
        claims: ["uro-ev-os", "uro-ev-pfs", "uro-ev-orr", "uro-ev-safety"],
      },
      detailNarrative: {
        text: "In cisplatin- or carboplatin-eligible advanced urothelial cancer, EV-302 roughly doubled median survival and progression-free survival compared with chemotherapy; no randomized trial compares it directly with nivolumab plus gemcitabine-cisplatin or defines second-line therapy after progression.",
        claims: ["uro-ev-os", "uro-ev-pfs", "uro-no-head-to-head", "uro-no-second-line"],
      },
      watchFor: {
        text: "Any-grade rash (68% vs 15%) and peripheral neuropathy (67% vs 14%) were much more frequent than with chemotherapy.",
        claims: ["uro-ev-toxicity"],
      },
    },
    "uro-nivolumab-gc": {
      shortName: "Nivolumab + gemcitabine/cisplatin (1L)",
      studyLabel: "CheckMate 901",
      comparisonLabel: "vs Gemcitabine + cisplatin",
      cardSummary: {
        text: "In cisplatin-eligible advanced disease, improved median OS (21.7 vs 18.9 months, HR 0.78) and PFS (HR 0.72) over gemcitabine-cisplatin, with more grade 3+ events (61.8% vs 51.7%) and no head-to-head trial against EV plus pembrolizumab.",
        claims: ["uro-cm901-os", "uro-cm901-pfs", "uro-cm901-safety", "uro-no-head-to-head"],
      },
      detailNarrative: {
        text: "CheckMate 901 established a survival and progression-free survival benefit for concurrent nivolumab plus gemcitabine-cisplatin followed by nivolumab in cisplatin-eligible patients, though separate chemotherapy-controlled trials cannot directly compare it with enfortumab vedotin plus pembrolizumab.",
        claims: ["uro-cm901-os", "uro-cm901-pfs", "uro-indirect-choice", "uro-no-head-to-head"],
      },
      watchFor: {
        text: "Grade 3 or higher treatment-related adverse events occurred in 61.8% versus 51.7% with chemotherapy alone.",
        claims: ["uro-cm901-safety"],
      },
    },
    "uro-avelumab": {
      shortName: "Maintenance avelumab (post-platinum)",
      studyLabel: "JAVELIN Bladder 100",
      comparisonLabel: "vs Best supportive care alone",
      cardSummary: {
        text: "After four to six cycles of gemcitabine-platinum without progression, extended median survival from maintenance randomization to 23.8 vs 15.0 months (updated HR 0.76; PD-L1+ primary HR 0.56).",
        claims: ["uro-javelin-os", "uro-javelin-os-positive"],
      },
      detailNarrative: {
        text: "For patients who received first-line platinum chemotherapy alone and achieved response or stable disease, switch-maintenance avelumab prolonged survival over supportive care alone while increasing grade 3+ adverse events.",
        claims: ["uro-javelin-os", "uro-javelin-os-positive", "uro-javelin-safety"],
      },
      watchFor: {
        text: "Any-cause grade 3 or higher adverse events occurred in 47.4% with avelumab plus supportive care versus 25.2% with supportive care alone.",
        claims: ["uro-javelin-safety"],
      },
    },
  },
  visitPrompt: "“Given my stage, cisplatin eligibility, and whether ctDNA or prior immunotherapy applies, which perioperative, adjuvant, or first-line option matches my case—and what nerve, skin, or immune side effects should we monitor?”",
  reviewedOn: "2026-12-20",
};
