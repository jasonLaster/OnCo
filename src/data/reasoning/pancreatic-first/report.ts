import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for First Treatment of Pancreatic Ductal Adenocarcinoma.
 * Covers resectable/borderline upfront pathways, adjuvant regimens, locally advanced care, metastatic first-line options, and fitness/biliary/supportive gates.
 */
export const report: DecisionReportNarrative = {
  decisionId: "pancreatic-first-decision",
  questionTitle: "How do resectability, fitness, and jaundice shape first treatment for pancreatic cancer?",
  lede: {
    text: "First-line pancreatic cancer care is anchored by scan-defined resectability and physical fitness: after primary resection, modified FOLFIRINOX delivers the largest survival gain (median 53.5 vs 35.5 months over gemcitabine), while preoperative chemotherapy in resectable disease remains unsettled after NORPACT-1, and in fit metastatic disease both FOLFIRINOX and NALIRIFOX extend survival alongside essential biliary and supportive care gates.",
    claims: [
      "panc-adjuvant-os",
      "panc-norpact",
      "panc-folfirinox-os",
      "panc-nalirifox-os",
      "panc-support",
    ],
  },
  optionGroups: [
    {
      id: "resectable-and-borderline-upfront",
      label: "Resectable & borderline resectable (before surgery)",
      summary: "Immediate surgery versus trial-based perioperative modified FOLFIRINOX, borderline preoperative chemotherapy, or gemcitabine chemoradiotherapy.",
      options: [
        "panc-surgery-first",
        "panc-perioperative",
        "panc-borderline-first",
        "panc-chemoradiation",
      ],
    },
    {
      id: "adjuvant-after-resection",
      label: "Adjuvant therapy after recovery from primary surgery",
      summary: "Modified FOLFIRINOX for fit patients (ECOG 0–1), gemcitabine plus capecitabine, or gemcitabine alone if a combination is too demanding.",
      options: [
        "panc-postop-modified",
        "panc-postop-gemcap",
        "panc-postop-single",
      ],
    },
    {
      id: "locally-advanced-unresectable",
      label: "Locally advanced unresectable disease",
      summary: "Combination chemotherapy with reassessment, adding tumour treating fields to gemcitabine plus nab-paclitaxel where available, or single-agent gemcitabine.",
      options: [
        "panc-local-combination",
        "panc-local-device",
        "panc-local-single",
      ],
    },
    {
      id: "metastatic-first-line",
      label: "First-line metastatic pancreatic cancer",
      summary: "FOLFIRINOX, NALIRIFOX, gemcitabine plus nab-paclitaxel, and single-agent gemcitabine matched to performance status and local access.",
      options: [
        "panc-met-ff",
        "panc-met-nal",
        "panc-met-nab",
        "panc-met-single",
      ],
    },
    {
      id: "fitness-biliary-support",
      label: "Fitness, jaundice drainage & supportive care gates",
      summary: "Prehabilitation review, avoiding routine drainage before upfront surgery vs endoscopic metal stenting when drainage is needed, and continuous supportive care.",
      options: [
        "panc-reassess",
        "panc-direct-resection",
        "panc-biliary",
        "panc-supportive",
      ],
    },
  ],
  comparabilityHeadline: "Direct trials compare preoperative FOLFIRINOX vs surgery first (NORPACT-1) and NALIRIFOX vs gemcitabine-nab-paclitaxel (NAPOLI-3); NALIRIFOX vs FOLFIRINOX lacks a trial.",
  comparabilityNarrative: {
    text: "NORPACT-1 directly tested preoperative FOLFIRINOX against surgery first in resectable head tumours and found no survival advantage (18-month survival 60% vs 73%), while Alliance A021806 and PREOPANC-3 survival results for perioperative modified FOLFIRINOX remain awaited. In metastatic disease, NAPOLI-3 directly showed longer survival with NALIRIFOX over gemcitabine plus nab-paclitaxel (11.1 months vs 9.2, HR 0.83), but no randomized trial directly compares NALIRIFOX against FOLFIRINOX, and RASolute-303 results are not yet reported.",
    claims: [
      "panc-norpact",
      "panc-await-sequence",
      "panc-nalirifox-os",
      "panc-no-triplet-comparison",
      "panc-await-ras",
    ],
  },
  options: {
    "panc-surgery-first": {
      shortName: "Surgery first (resectable, fit)",
      studyLabel: "NORPACT-1 / NICE",
      comparisonLabel: "Head-to-head vs Preoperative FOLFIRINOX",
      cardSummary: {
        text: "Standard pathway under NICE (which restricts preoperative treatment to trials); NORPACT-1 found no survival advantage for preoperative FOLFIRINOX over upfront surgery (60% vs 73% alive at 18 months), though PREOPANC favoured preoperative chemoradiotherapy.",
        claims: ["panc-nice-surgery", "panc-norpact", "panc-preopanc"],
      },
      detailNarrative: {
        text: "In resectable pancreatic head cancer, upfront surgery remains standard outside clinical trials after NORPACT-1 showed no survival gain from preoperative FOLFIRINOX, while Alliance A021806 and PREOPANC-3 results on perioperative modified FOLFIRINOX are still awaited.",
        claims: ["panc-nice-surgery", "panc-norpact", "panc-await-sequence"],
      },
    },
    "panc-perioperative": {
      shortName: "Trial of perioperative modified FOLFIRINOX",
      studyLabel: "NORPACT-1 / PRODIGE 24",
      comparisonLabel: "Head-to-head vs Surgery first (trials pending)",
      cardSummary: {
        text: "Moving modified FOLFIRINOX around surgery is being tested in Alliance A021806 and PREOPANC-3; conventional preoperative FOLFIRINOX did not beat upfront surgery in NORPACT-1 (60% vs 73% at 18 months).",
        claims: ["panc-adjuvant-os", "panc-norpact", "panc-await-sequence"],
      },
      detailNarrative: {
        text: "Modified FOLFIRINOX has proven survival benefit after primary surgery, but shifting cycles before surgery in resectable disease remains an investigational trial question awaiting Alliance A021806 and PREOPANC-3.",
        claims: ["panc-adjuvant-os", "panc-norpact", "panc-await-sequence"],
      },
    },
    "panc-borderline-first": {
      shortName: "Preoperative chemo & restaging (borderline)",
      studyLabel: "ESPAC-5 / Alliance / NICE",
      comparisonLabel: "Borderline trial pathway",
      cardSummary: {
        text: "Short-course FOLFIRINOX achieved 84% vs 39% 1-year survival over immediate surgery in small ESPAC-5, and Alliance reported 66.7% 18-month survival with 8 cycles of modified FOLFIRINOX; NICE restricts this to trials.",
        claims: ["panc-espac5", "panc-borderline-modified", "panc-nice-borderline"],
      },
      detailNarrative: {
        text: "In borderline resectable disease, preoperative chemotherapy followed by restaging showed encouraging survival in ESPAC-5 (84% vs 39% at 1 year) and Alliance (66.7% at 18 months), though NICE still limits preoperative therapy to clinical trials.",
        claims: ["panc-espac5", "panc-borderline-modified", "panc-nice-borderline"],
      },
    },
    "panc-chemoradiation": {
      shortName: "Preoperative gemcitabine chemoradiotherapy",
      studyLabel: "PREOPANC",
      comparisonLabel: "vs Immediate surgery + gemcitabine",
      cardSummary: {
        text: "Improved long-term survival across resectable and borderline disease (5-year OS 20.5% vs 6.5%, HR 0.73; median 15.7 vs 14.3 months) against an older adjuvant gemcitabine backbone, with 52% vs 41% serious adverse events.",
        claims: ["panc-preopanc", "panc-preopanc-harm"],
      },
      detailNarrative: {
        text: "PREOPANC demonstrated a durable 5-year survival gain for preoperative gemcitabine-based chemoradiotherapy across resectable and borderline pancreatic cancer, balanced against frequent serious adverse events.",
        claims: ["panc-preopanc", "panc-preopanc-harm"],
      },
      watchFor: {
        text: "Serious adverse events occurred in 52% with preoperative chemoradiotherapy versus 41% with immediate surgery.",
        claims: ["panc-preopanc-harm"],
      },
    },
    "panc-postop-modified": {
      shortName: "Modified FOLFIRINOX (adjuvant, fit)",
      studyLabel: "PRODIGE 24",
      comparisonLabel: "vs Adjuvant gemcitabine",
      cardSummary: {
        text: "Extended median OS to 53.5 vs 35.5 months (5-year OS 43.2% vs 31.4%, HR 0.68) and median DFS to 21.4 vs 12.8 months (HR 0.66) in ECOG 0–1 patients, with 75.9% vs 52.9% grade 3–4 events.",
        claims: ["panc-adjuvant-os", "panc-adjuvant-dfs", "panc-adjuvant-harm"],
      },
      detailNarrative: {
        text: "After recovery from primary resection in fit patients (ECOG 0–1), PRODIGE 24 proved substantial disease-free and overall survival gains for modified FOLFIRINOX over gemcitabine.",
        claims: ["panc-adjuvant-os", "panc-adjuvant-dfs"],
      },
      watchFor: {
        text: "Grade 3 or 4 adverse events occurred in 75.9% on modified FOLFIRINOX versus 52.9% on gemcitabine.",
        claims: ["panc-adjuvant-harm"],
      },
    },
    "panc-postop-gemcap": {
      shortName: "Gemcitabine + capecitabine (adjuvant)",
      studyLabel: "ESPAC-4 / NICE",
      comparisonLabel: "vs Adjuvant gemcitabine",
      cardSummary: {
        text: "Extended median OS to 31.6 vs 28.4 months (HR 0.83) at longer follow-up and is named by NICE after surgery for patients able to tolerate 6 cycles, with more grade 3–4 adverse events (226 of 359 vs 196 of 366).",
        claims: ["panc-gemcap-os", "panc-nice-adjuvant", "panc-gemcap-harm"],
      },
      detailNarrative: {
        text: "ESPAC-4 established a survival benefit for adding capecitabine to adjuvant gemcitabine (median 31.6 vs 28.4 months, HR 0.83), offering an alternative when modified FOLFIRINOX is unsuitable.",
        claims: ["panc-gemcap-os", "panc-nice-adjuvant", "panc-gemcap-harm"],
      },
      watchFor: {
        text: "Grade 3 or 4 adverse events affected 226 of 359 patients on the combination versus 196 of 366 on gemcitabine alone.",
        claims: ["panc-gemcap-harm"],
      },
    },
    "panc-postop-single": {
      shortName: "Gemcitabine alone (adjuvant, less fit)",
      studyLabel: "NICE guideline",
      comparisonLabel: "Guideline single-agent fallback",
      cardSummary: {
        text: "Considered after recovery from surgery under NICE guidance when combination adjuvant chemotherapy is too demanding.",
        claims: ["panc-nice-adjuvant-single"],
      },
      detailNarrative: {
        text: "When a patient's post-surgical fitness does not allow multi-agent adjuvant therapy, NICE advises considering single-agent gemcitabine.",
        claims: ["panc-nice-adjuvant-single"],
      },
    },
    "panc-local-combination": {
      shortName: "Combination chemo + reassessment (locally advanced)",
      studyLabel: "NICE guideline",
      comparisonLabel: "Guideline pathway",
      cardSummary: {
        text: "NICE recommends systemic combination chemotherapy for locally advanced disease when tolerated, with reassessment and discussion of radiation if surgery remains impossible.",
        claims: ["panc-nice-local", "panc-local-radiation"],
      },
      detailNarrative: {
        text: "For locally advanced unresectable pancreatic cancer in patients fit enough for multi-agent treatment, NICE recommends combination chemotherapy followed by multidisciplinary reassessment and potential radiation.",
        claims: ["panc-nice-local", "panc-local-radiation"],
      },
    },
    "panc-local-device": {
      shortName: "Tumour treating fields + gem/nab-paclitaxel (LA)",
      studyLabel: "PANOVA-3 / US FDA 2026",
      comparisonLabel: "vs Gemcitabine + nab-paclitaxel",
      cardSummary: {
        text: "Adding tumour treating fields in locally advanced disease extended median OS from 14.2 to 16.2 months (HR 0.82), with US FDA approval in 2026 and device-related skin reactions in 76.3%.",
        claims: ["panc-fields", "panc-fields-access", "panc-fields-skin"],
      },
      detailNarrative: {
        text: "In locally advanced pancreatic cancer, adding tumour treating fields to gemcitabine and nab-paclitaxel lengthened median survival by two months (HR 0.82); availability depends on regional regulatory access (US FDA approved in 2026).",
        claims: ["panc-fields", "panc-fields-access"],
      },
      watchFor: {
        text: "Device-related skin reactions occurred in 76.3% of patients using tumour treating fields.",
        claims: ["panc-fields-skin"],
      },
    },
    "panc-local-single": {
      shortName: "Gemcitabine alone (locally advanced, not fit)",
      studyLabel: "NICE guideline",
      comparisonLabel: "Guideline single-agent option",
      cardSummary: {
        text: "Considered under NICE guidance for locally advanced disease when combination chemotherapy is unsuitable, given weekly with a rest week.",
        claims: ["panc-nice-local-single"],
      },
      detailNarrative: {
        text: "For patients with locally advanced disease unable to tolerate combination regimens, NICE recommends considering single-agent gemcitabine.",
        claims: ["panc-nice-local-single"],
      },
    },
    "panc-met-ff": {
      shortName: "FOLFIRINOX (1L metastatic, ECOG 0–1)",
      studyLabel: "PRODIGE 4 / NICE",
      comparisonLabel: "vs Gemcitabine (no RCT vs NALIRIFOX)",
      cardSummary: {
        text: "NICE-offered first-line regimen for ECOG 0–1 metastatic disease; extended median OS to 11.1 vs 6.8 months over gemcitabine (HR 0.57) with 5.4% febrile neutropenia and no direct RCT against NALIRIFOX.",
        claims: ["panc-nice-met", "panc-folfirinox-os", "panc-folfirinox-fever", "panc-no-triplet-comparison"],
      },
      detailNarrative: {
        text: "PRODIGE 4 established first-line FOLFIRINOX every 2 weeks as a survival standard in fit metastatic patients (median OS 11.1 vs 6.8 months, HR 0.57). No randomized trial compares FOLFIRINOX directly against NALIRIFOX.",
        claims: ["panc-nice-met", "panc-folfirinox-os", "panc-no-triplet-comparison"],
      },
      watchFor: {
        text: "Febrile neutropenia occurred in 5.4% of patients receiving FOLFIRINOX in PRODIGE 4.",
        claims: ["panc-folfirinox-fever"],
      },
    },
    "panc-met-nal": {
      shortName: "NALIRIFOX (1L metastatic, ECOG 0–1)",
      studyLabel: "NAPOLI-3",
      comparisonLabel: "Head-to-head vs Gemcitabine + nab-paclitaxel",
      cardSummary: {
        text: "Extended median OS over gemcitabine plus nab-paclitaxel (11.1 months vs 9.2, HR 0.83) with grade 3+ events in 87% vs 86%; UK NICE access remains unresolved after a terminated appraisal and no RCT compares it with FOLFIRINOX.",
        claims: ["panc-nalirifox-os", "panc-nalirifox-harm", "panc-nalirifox-access", "panc-no-triplet-comparison"],
      },
      detailNarrative: {
        text: "NAPOLI-3 proved a direct survival advantage for NALIRIFOX over gemcitabine plus nab-paclitaxel in fit first-line metastatic disease, though direct comparison with FOLFIRINOX is absent and NICE terminated its April 2025 appraisal without a submission.",
        claims: ["panc-nalirifox-os", "panc-nalirifox-access", "panc-no-triplet-comparison"],
      },
      watchFor: {
        text: "Grade 3 or higher treatment-emergent adverse events occurred in 87% (322 of 370) on NALIRIFOX versus 86% (326 of 379) on nab-paclitaxel plus gemcitabine.",
        claims: ["panc-nalirifox-harm"],
      },
    },
    "panc-met-nab": {
      shortName: "Gemcitabine + nab-paclitaxel (1L metastatic)",
      studyLabel: "MPACT / NAPOLI-3",
      comparisonLabel: "Head-to-head vs NALIRIFOX & vs Gemcitabine",
      cardSummary: {
        text: "Improved survival over gemcitabine alone (median 8.5 vs 6.7 months, HR 0.72) with 17% grade 3+ neuropathy, but had shorter OS than NALIRIFOX in fit patients (9.2 vs 11.1 months) and needs separate fitness review when less fit.",
        claims: ["panc-mpact-os", "panc-neuropathy", "panc-nalirifox-os", "panc-mpact-less-fit"],
      },
      detailNarrative: {
        text: "MPACT established gemcitabine plus nab-paclitaxel over gemcitabine alone in metastatic disease (Karnofsky >=70), while NAPOLI-3 showed shorter survival than NALIRIFOX in fit patients and RASolute-303 results remain awaited.",
        claims: ["panc-mpact-os", "panc-nalirifox-os", "panc-mpact-less-fit", "panc-await-ras"],
      },
      watchFor: {
        text: "Grade 3 or higher neuropathy occurred in 17% on nab-paclitaxel plus gemcitabine versus 1% on gemcitabine alone.",
        claims: ["panc-neuropathy"],
      },
    },
    "panc-met-single": {
      shortName: "Gemcitabine alone (1L metastatic, not fit)",
      studyLabel: "NICE guideline",
      comparisonLabel: "Guideline single-agent option",
      cardSummary: {
        text: "Offered by NICE when combination chemotherapy is unsuitable in metastatic pancreatic cancer.",
        claims: ["panc-nice-single"],
      },
      detailNarrative: {
        text: "For metastatic patients unable to tolerate combination regimens, NICE offers single-agent gemcitabine if tolerated.",
        claims: ["panc-nice-single"],
      },
    },
    "panc-reassess": {
      shortName: "Surgical fitness & prehabilitation review",
      studyLabel: "Clinical pathway guidance",
      comparisonLabel: "Pre-surgical assessment gate",
      cardSummary: {
        text: "For less-fit patients with resectable or borderline tumours, formal fitness testing and prehabilitation assess whether surgery could become safely possible.",
        claims: ["panc-fitness"],
      },
      detailNarrative: {
        text: "Before ruling out resection in resectable or borderline disease, surgical teams use fitness tests and hospital prehabilitation programmes where available.",
        claims: ["panc-fitness"],
      },
    },
    "panc-direct-resection": {
      shortName: "Direct resection without routine biliary drainage",
      studyLabel: "NICE guideline",
      comparisonLabel: "Jaundice management gate",
      cardSummary: {
        text: "For fit patients with resectable cancer and obstructive jaundice, NICE favours proceeding to surgery over routine preoperative biliary drainage unless a trial requires it, after CT imaging.",
        claims: ["panc-no-drain"],
      },
      detailNarrative: {
        text: "When a jaundiced patient is well enough for immediate resection of a resectable tumour, NICE advises CT staging before any drainage and favours avoiding routine preoperative stenting unless required for a trial.",
        claims: ["panc-no-drain"],
      },
    },
    "panc-biliary": {
      shortName: "Endoscopic biliary stenting (when drainage needed)",
      studyLabel: "NICE guideline",
      comparisonLabel: "Jaundice management gate",
      cardSummary: {
        text: "NICE advises endoscopic metal stenting when surgery must wait, before preoperative chemotherapy in jaundiced patients, or for known unresectable cancer over surgical bypass.",
        claims: ["panc-drain-wait", "panc-drain-preop", "panc-drain-advanced"],
      },
      detailNarrative: {
        text: "When obstructive jaundice requires relief prior to chemotherapy, while awaiting fitness for surgery, or in unresectable disease, NICE favours endoscopic metal stent placement.",
        claims: ["panc-drain-wait", "panc-drain-preop", "panc-drain-advanced"],
      },
    },
    "panc-supportive": {
      shortName: "Supportive care, enzymes & symptom management",
      studyLabel: "NICE guideline",
      comparisonLabel: "Essential parallel care",
      cardSummary: {
        text: "Runs alongside every treatment pathway: NICE highlights pancreatic enzyme replacement (offered in unresectable disease, considered around surgery), nutritional support, psychological assessment, and pain interventions.",
        claims: ["panc-support"],
      },
      detailNarrative: {
        text: "Continuous supportive care addressing pancreatic enzyme replacement, nutrition, psychological distress, and pain management is integrated across all stages of pancreatic cancer.",
        claims: ["panc-support"],
      },
    },
  },
  visitPrompt: "“How has the multidisciplinary team classified my tumour's resectability on CT, do I need biliary drainage or prehabilitation first, and which systemic regimen—plus enzyme and symptom support—matches my fitness?”",
  reviewedOn: "2026-12-20",
};
