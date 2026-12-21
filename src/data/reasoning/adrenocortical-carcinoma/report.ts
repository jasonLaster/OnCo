import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Adrenocortical Carcinoma.
 * Covers adjuvant surveillance vs mitotane, first-line advanced EDP-mitotane vs streptozocin-mitotane, and single-arm salvage evidence.
 */
export const report: DecisionReportNarrative = {
  decisionId: "adrenocortical-carcinoma-decision",
  questionTitle: "How do surveillance, mitotane, chemotherapy, and later-line options compare in adrenocortical carcinoma?",
  lede: {
    text: "Evidence in adrenocortical carcinoma splits sharply by disease stage: ADIUVO showed no significant recurrence-free survival gain from adjuvant mitotane in completely resected lower-risk disease, FIRM-ACT established EDP-mitotane over streptozocin-mitotane for progression-free survival in first-line advanced disease, and later-line choices rest on small single-arm studies with mitotane's adrenal and CYP3A risks shaping every step.",
    claims: [
      "acc-adiuvo-rfs-hr",
      "acc-firmact-pfs-hr",
      "acc-no-salvage-comparison",
      "acc-label-adrenal",
      "acc-label-cyp3a",
    ],
  },
  optionGroups: [
    {
      id: "adjuvant-after-surgery",
      label: "After surgery (adjuvant decisions)",
      summary: "Confirming resection margins, watching without mitotane in lower-risk R0 tumours, and considering adjuvant mitotane when recurrence risk is high.",
      options: [
        "acc-surveillance-low-risk",
        "acc-mitotane-low-risk",
        "acc-margin-review",
        "acc-mitotane-high-risk",
      ],
    },
    {
      id: "advanced-first-line",
      label: "First treatment for advanced disease",
      summary: "EDP-mitotane versus streptozocin-mitotane from FIRM-ACT, alongside mitotane alone for selected patients.",
      options: [
        "acc-edp-mitotane",
        "acc-streptozocin-mitotane",
        "acc-mitotane-alone",
      ],
    },
    {
      id: "previously-treated-salvage",
      label: "After earlier systemic treatment",
      summary: "Single-arm phase 2 and cohort options (cabozantinib, checkpoint inhibitors, gemcitabine-based therapy) plus negative phase 3 linsitinib evidence.",
      options: [
        "acc-cabozantinib",
        "acc-pembrolizumab",
        "acc-gemcitabine-fluoropyrimidine",
        "acc-nivolumab",
        "acc-avelumab",
        "acc-linsitinib",
      ],
    },
  ],
  comparabilityHeadline: "Direct trials exist in lower-risk resected disease (ADIUVO) and first-line advanced disease (FIRM-ACT); high-risk adjuvant and salvage options lack head-to-head trials.",
  comparabilityNarrative: {
    text: "ADIUVO directly randomized adjuvant mitotane against surveillance in completely resected lower-risk tumours (5-year RFS 79% vs 75%, HR 0.74), while FIRM-ACT directly compared EDP-mitotane against streptozocin-mitotane first-line (median PFS 5.0 vs 2.1 months, HR 0.55; OS HR 0.79, not significant). No randomized trial compares mitotane with observation in high-risk resected disease, mitotane alone against EDP-mitotane in advanced disease, or any of the later-line drugs against each other.",
    claims: [
      "acc-adiuvo-rfs-hr",
      "acc-firmact-pfs-hr",
      "acc-firmact-os-hr",
      "acc-no-high-risk-adjuvant-rct",
      "acc-no-mitotane-alone-comparison",
      "acc-no-salvage-comparison",
    ],
  },
  options: {
    "acc-surveillance-low-risk": {
      shortName: "Surveillance (lower-risk R0)",
      studyLabel: "ADIUVO",
      comparisonLabel: "Head-to-head vs Adjuvant mitotane",
      cardSummary: {
        text: "In completely resected lower-risk tumours with a low Ki-67, ADIUVO showed no significant difference in 5-year recurrence-free survival (75% vs 79%) or overall survival (86% vs 95%) while avoiding mitotane toxicity.",
        claims: ["acc-adiuvo-rfs-hr", "acc-adiuvo-os-5y", "acc-adiuvo-discontinued"],
      },
      detailNarrative: {
        text: "ADIUVO randomized patients after R0 resection of lower-risk adrenocortical carcinoma to surveillance or adjuvant mitotane and found no statistically significant difference in recurrence-free survival (HR 0.74) or five-year overall survival (86% vs 95%, two vs five deaths).",
        claims: ["acc-adiuvo-rfs-hr", "acc-adiuvo-os-5y"],
      },
    },
    "acc-mitotane-low-risk": {
      shortName: "Adjuvant mitotane (lower-risk R0)",
      studyLabel: "ADIUVO",
      comparisonLabel: "Head-to-head vs Surveillance",
      cardSummary: {
        text: "Showed no significant 5-year recurrence-free survival gain over surveillance in ADIUVO (79% vs 75%, HR 0.74), while every treated patient had adverse events and 19% stopped treatment.",
        claims: ["acc-adiuvo-rfs-hr", "acc-adiuvo-discontinued"],
      },
      detailNarrative: {
        text: "In completely resected lower-risk disease, ADIUVO did not demonstrate a significant advantage for adjuvant mitotane over watching closely, yet all 42 treated patients experienced adverse events and 19% discontinued therapy.",
        claims: ["acc-adiuvo-rfs-hr", "acc-adiuvo-discontinued"],
      },
      watchFor: {
        text: "Mitotane suppresses adrenal steroid production (risking fatal adrenal crisis without steroid replacement), requires blood-level monitoring toward 14 to 20 mg/L to limit nerve toxicity, and strongly induces CYP3A.",
        claims: ["acc-label-adrenal", "acc-label-levels", "acc-label-cyp3a"],
      },
    },
    "acc-margin-review": {
      shortName: "Specialist pathology & margin review (Rx)",
      studyLabel: "ESE / ENSAT guideline",
      comparisonLabel: "Guideline assessment gate",
      cardSummary: {
        text: "When the surgical margin is uncertain (Rx), European guidelines advise expert team pathology review before applying clear-margin (R0) adjuvant evidence.",
        claims: ["acc-ese-margin-review"],
      },
      detailNarrative: {
        text: "Because adjuvant mitotane trials and retrospective cohorts depend heavily on whether removal was complete, ESE and ENSAT guidelines recommend specialist multidisciplinary pathology review whenever resection margins are uncertain.",
        claims: ["acc-ese-margin-review"],
      },
    },
    "acc-mitotane-high-risk": {
      shortName: "Adjuvant mitotane (high-risk resected)",
      studyLabel: "ESE / ENSAT + retrospective series",
      comparisonLabel: "No high-risk adjuvant RCT",
      cardSummary: {
        text: "Suggested by European guidelines for stage III, R1 resection, or Ki-67 above 10% based on retrospective cohorts showing lower recurrence risk, though no randomized high-risk trial exists and survival results vary.",
        claims: [
          "acc-ese-adjuvant-high-risk",
          "acc-terzolo-hr-italy",
          "acc-no-high-risk-adjuvant-rct",
          "acc-calabrese-os",
        ],
      },
      detailNarrative: {
        text: "Retrospective studies reported longer median recurrence-free survival (42 vs 10 and 25 months) and higher recurrence risk in untreated controls (HR 2.98 and 2.61 in long-term follow-up; HR 2.79 in Calabrese), with mixed overall survival signals. ADIUVO studied lower-risk patients, leaving no randomized trial specifically in high-risk disease.",
        claims: [
          "acc-terzolo-hr-italy",
          "acc-berruti-rfs-italy",
          "acc-calabrese-recurrence",
          "acc-berruti-os-italy",
          "acc-calabrese-os",
          "acc-calabrese-os-ki67",
          "acc-no-high-risk-adjuvant-rct",
        ],
      },
      watchFor: {
        text: "Requires steroid replacement against adrenal insufficiency and crisis, therapeutic blood-level monitoring (14 to 20 mg/L), and review of CYP3A drug interactions.",
        claims: ["acc-label-adrenal", "acc-label-levels", "acc-label-cyp3a"],
      },
    },
    "acc-edp-mitotane": {
      shortName: "EDP-mitotane (1L advanced)",
      studyLabel: "FIRM-ACT",
      comparisonLabel: "Head-to-head vs Streptozocin-mitotane",
      cardSummary: {
        text: "Extended median progression-free survival (5.0 vs 2.1 months, HR 0.55) and tumour shrinkage (23.2% vs 9.2%) over streptozocin-mitotane in FIRM-ACT, though the overall survival difference (14.8 vs 12.0 months, HR 0.79) was not significant.",
        claims: ["acc-firmact-pfs-hr", "acc-firmact-orr", "acc-firmact-os-hr"],
      },
      detailNarrative: {
        text: "Recommended by ESE/ENSAT for advanced unresectable disease, EDP-mitotane outperformed streptozocin-mitotane on progression-free survival and response rate in FIRM-ACT, with a non-significant overall survival trend (HR 0.79).",
        claims: ["acc-ese-advanced-edp-mitotane", "acc-firmact-pfs-hr", "acc-firmact-orr", "acc-firmact-os-hr"],
      },
      watchFor: {
        text: "Carries mitotane's adrenal insufficiency and crisis risk plus strong CYP3A induction alongside multi-agent chemotherapy.",
        claims: ["acc-label-adrenal", "acc-label-cyp3a"],
      },
    },
    "acc-streptozocin-mitotane": {
      shortName: "Streptozocin-mitotane (1L advanced)",
      studyLabel: "FIRM-ACT",
      comparisonLabel: "Head-to-head vs EDP-mitotane",
      cardSummary: {
        text: "Had shorter median progression-free survival (2.1 vs 5.0 months) and fewer responses (9.2% vs 23.2%) than EDP-mitotane in FIRM-ACT, without a significant difference in serious adverse event rates.",
        claims: ["acc-firmact-pfs-hr", "acc-firmact-orr", "acc-firmact-sae"],
      },
      detailNarrative: {
        text: "In FIRM-ACT, streptozocin plus mitotane resulted in earlier progression and lower tumour response rates than EDP-mitotane, while overall serious adverse event rates did not differ significantly between arms.",
        claims: ["acc-firmact-pfs-hr", "acc-firmact-orr", "acc-firmact-sae"],
      },
      watchFor: {
        text: "Still entails full mitotane adrenal suppression, crisis precautions, and CYP3A drug interactions.",
        claims: ["acc-label-adrenal", "acc-label-cyp3a"],
      },
    },
    "acc-mitotane-alone": {
      shortName: "Mitotane alone (1L advanced)",
      studyLabel: "ESE / ENSAT guideline",
      comparisonLabel: "No RCT vs EDP-mitotane",
      cardSummary: {
        text: "Retained by European guidelines as an option for selected advanced disease depending on expected disease behaviour, with no randomized trial directly comparing it to EDP-mitotane.",
        claims: ["acc-ese-advanced-mitotane", "acc-no-mitotane-alone-comparison"],
      },
      detailNarrative: {
        text: "For advanced unresectable adrenocortical carcinoma, guidelines keep single-agent mitotane as a choice for selected patients based on disease pace and tumour burden, though dated searches found no randomized comparison against EDP-mitotane.",
        claims: ["acc-ese-advanced-mitotane", "acc-no-mitotane-alone-comparison"],
      },
      watchFor: {
        text: "Requires steroid replacement for adrenal insufficiency, blood-level monitoring toward 14 to 20 mg/L, and CYP3A interaction checks.",
        claims: ["acc-label-adrenal", "acc-label-levels", "acc-label-cyp3a"],
      },
    },
    "acc-cabozantinib": {
      shortName: "Cabozantinib (later-line)",
      studyLabel: "Campbell phase 2",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "In an 18-patient single-arm trial, 72.2% were progression-free at 4 months (median PFS 6 months), but 61% had grade 3+ treatment-related adverse events and recent mitotane can lower cabozantinib levels.",
        claims: ["acc-cabo-pfs-4m", "acc-cabo-mpfs", "acc-cabo-trae", "acc-label-cabozantinib-inducer"],
      },
      detailNarrative: {
        text: "Cabozantinib showed 4-month progression-free survival of 72.2% and median PFS of 6 months in a small single-arm phase 2 study, without a published randomized comparator in adrenocortical carcinoma.",
        claims: ["acc-cabo-pfs-4m", "acc-cabo-mpfs", "acc-no-salvage-comparison"],
      },
      watchFor: {
        text: "Grade 3 or worse treatment-related adverse events affected 61% (11 of 18), and strong CYP3A4 inducers such as mitotane can substantially lower cabozantinib blood levels.",
        claims: ["acc-cabo-trae", "acc-label-cabozantinib-inducer", "acc-label-cyp3a"],
      },
    },
    "acc-pembrolizumab": {
      shortName: "Pembrolizumab (later-line)",
      studyLabel: "Single-arm phase 2",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "In a small single-group trial, 5 of 14 patients were progression-free at 27 weeks and 2 of 14 had partial responses, with severe treatment-related adverse events in 2 of 16.",
        claims: ["acc-pembro-npr-27w", "acc-pembro-orr", "acc-pembro-trae"],
      },
      detailNarrative: {
        text: "Single-arm phase 2 data showed modest tumour shrinkage (2 of 14) and 27-week non-progression in 5 of 14 patients on pembrolizumab, with no randomized comparison against other salvage therapies.",
        claims: ["acc-pembro-npr-27w", "acc-pembro-orr", "acc-no-salvage-comparison"],
      },
      watchFor: {
        text: "Severe treatment-related side effects occurred in 2 of 16 treated patients.",
        claims: ["acc-pembro-trae"],
      },
    },
    "acc-gemcitabine-fluoropyrimidine": {
      shortName: "Gemcitabine + capecitabine + mitotane",
      studyLabel: "Sperone phase 2 & Henning cohort",
      comparisonLabel: "Single-arm & retrospective",
      cardSummary: {
        text: "In a 28-patient phase 2 trial, 46.3% had not progressed at 4 months; in a 145-patient multicentre review, median PFS was 12 weeks with 4.9% partial responses and 25.0% stable disease.",
        claims: ["acc-sperone-nonprogression-4m", "acc-henning-pr", "acc-henning-mpfs"],
      },
      detailNarrative: {
        text: "Gemcitabine plus a fluoropyrimidine alongside continued mitotane showed 46.3% non-progression at 4 months in a single-arm phase 2 trial, while routine-care records showed a median PFS of 12 weeks and 11.0% grade 3–4 adverse events without a randomized comparator.",
        claims: [
          "acc-sperone-nonprogression-4m",
          "acc-henning-pr",
          "acc-henning-mpfs",
          "acc-henning-toxicity",
          "acc-no-salvage-comparison",
        ],
      },
      watchFor: {
        text: "Grade 3 or 4 adverse events occurred in 11.0% in the multicentre review, alongside ongoing mitotane adrenal-insufficiency precautions.",
        claims: ["acc-henning-toxicity", "acc-label-adrenal"],
      },
    },
    "acc-nivolumab": {
      shortName: "Nivolumab (later-line)",
      studyLabel: "Carneiro phase 2",
      comparisonLabel: "Single-arm (10 patients)",
      cardSummary: {
        text: "Limited activity in a 10-patient single-arm phase 2 study, where median progression-free survival was 1.8 months and no randomized trial exists.",
        claims: ["acc-nivo-mpfs", "acc-no-salvage-comparison"],
      },
      detailNarrative: {
        text: "In a very small 10-patient single-arm trial in metastatic adrenocortical carcinoma, disease progressed rapidly for most participants on nivolumab (median PFS 1.8 months).",
        claims: ["acc-nivo-mpfs", "acc-no-salvage-comparison"],
      },
    },
    "acc-avelumab": {
      shortName: "Avelumab (post-platinum)",
      studyLabel: "JAVELIN Solid Tumor",
      comparisonLabel: "Single-arm cohort (50 patients)",
      cardSummary: {
        text: "In 50 previously platinum-treated patients, tumours shrank in 6.0%, median progression-free survival was 2.6 months, and median overall survival was 10.6 months (1-year survival 43.4%).",
        claims: ["acc-avel-orr", "acc-avel-mpfs", "acc-avel-mos"],
      },
      detailNarrative: {
        text: "The JAVELIN Solid Tumor adrenocortical carcinoma cohort reported modest single-arm activity after platinum therapy (6.0% response rate, median PFS 2.6 months, median OS 10.6 months) with no randomized comparator.",
        claims: ["acc-avel-orr", "acc-avel-mpfs", "acc-avel-mos", "acc-no-salvage-comparison"],
      },
    },
    "acc-linsitinib": {
      shortName: "Linsitinib (negative phase 3)",
      studyLabel: "GALACCTIC",
      comparisonLabel: "vs Placebo (no survival gain)",
      cardSummary: {
        text: "Did not improve overall survival over placebo in its phase 3 trial (median 323 vs 356 days, HR 0.94).",
        claims: ["acc-galacctic-os-hr"],
      },
      detailNarrative: {
        text: "Included as negative randomized evidence: linsitinib failed to extend overall survival compared with placebo in previously treated adrenocortical carcinoma (HR 0.94).",
        claims: ["acc-galacctic-os-hr"],
      },
    },
  },
  visitPrompt: "“Based on my resection margin, Ki-67, and stage—or my prior treatments and current mitotane blood levels—which option has direct trial evidence for my setting, and how will we manage adrenal steroids and CYP3A drug interactions?”",
  reviewedOn: "2026-12-20",
};
