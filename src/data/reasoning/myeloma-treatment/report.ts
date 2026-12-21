import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Multiple Myeloma (First-Line & Relapsed BCMA Choices).
 * Demonstrates grouping a large 13-option model across settings while explaining why cross-trial BCMA options cannot be ranked.
 */
export const report: DecisionReportNarrative = {
  decisionId: "myeloma-treatment-decision",
  questionTitle: "Which first-line or BCMA-directed relapse option fits multiple myeloma?",
  lede: {
    text: "This model spans 13 regimens across two distinct clinical moments: initial therapy (transplant-eligible vs. transplant-ineligible) and BCMA-directed therapies after relapse. Filter by clinical situation below to narrow to the eligible choices.",
    claims: ["mm-perseus-pfs", "mm-maia-os", "mm-cartitude-pfs", "mm-no-bcma-head-to-head"],
  },
  optionGroups: [
    {
      id: "first-line",
      label: "First treatment (newly diagnosed)",
      summary: "Anti-CD38 quadruplets (PERSEUS, IMROZ, CEPHEUS) and the MAIA triplet for transplant-ineligible disease.",
      options: [
        "mm-d-vrd-transplant",
        "mm-isa-vrd",
        "mm-d-vrd-no-transplant",
        "mm-d-rd",
      ],
    },
    {
      id: "relapse-randomized",
      label: "At relapse — randomized trials vs. standard care",
      summary: "BCMA CAR-T (cilta-cel, ide-cel), bispecifics (teclistamab, elranatamab), and belantamab combinations tested against standard regimens.",
      options: [
        "mm-cilta-cel",
        "mm-ide-cel",
        "mm-teclistamab-daratumumab",
        "mm-teclistamab-early",
        "mm-elranatamab-early",
        "mm-belantamab-pd",
      ],
    },
    {
      id: "relapse-single-arm",
      label: "Later relapse — single-arm cohorts",
      summary: "Uncontrolled BCMA bispecific cohorts in heavily pretreated disease or after prior BCMA therapy.",
      options: [
        "mm-teclistamab",
        "mm-elranatamab",
        "mm-teclistamab-after-bcma",
      ],
    },
  ],
  comparabilityHeadline: "No reported randomized trial compares the BCMA therapies or the non-transplant quadruplets head to head.",
  comparabilityNarrative: {
    text: "At relapse, the CAR-T trials (CARTITUDE-4, KarMMa-3), bispecific trials (MajesTEC-3, MajesTEC-9, MagnetisMM-32), and DREAMM-8 each compared against different standard-care controls with differing prior-line requirements, crossover rules, and manufacturing wait times—while MajesTEC-1 and MagnetisMM-3 had no control arm. Separate trials cannot establish a winner.",
    claims: ["mm-no-bcma-head-to-head", "mm-bcma-choice", "mm-no-quadruplet-comparison", "mm-quadruplet-choice"],
  },
  options: {
    "mm-cilta-cel": {
      shortName: "Cilta-cel (CAR-T)",
      studyLabel: "CARTITUDE-4",
      comparisonLabel: "vs PVd or DPd",
      cardSummary: {
        text: "Extended progression-free survival and interim overall survival versus PVd or DPd after 1–3 prior lines including lenalidomide; requires manufacturing wait and neurotoxicity monitoring.",
        claims: ["mm-cartitude-pfs", "mm-cartitude-os", "mm-cartitude-neurology"],
      },
      detailNarrative: {
        text: "CARTITUDE-4 randomized lenalidomide-refractory patients after one to three prior lines to cilta-cel versus PVd or DPd, showing longer progression-free survival and an interim overall survival advantage. Ask about bridging therapy during manufacturing, cytokine release syndrome, ICANS, and delayed cranial nerve palsies.",
        claims: ["mm-cartitude-pfs", "mm-cartitude-os", "mm-cartitude-harms", "mm-cartitude-neurology"],
      },
      watchFor: {
        text: "Cytokine release syndrome, ICANS, and delayed neurological events including cranial nerve palsy.",
        claims: ["mm-cartitude-harms", "mm-cartitude-neurology"],
      },
    },
    "mm-ide-cel": {
      shortName: "Ide-cel (CAR-T)",
      studyLabel: "KarMMa-3",
      comparisonLabel: "vs Standard regimens",
      cardSummary: {
        text: "Longer progression-free survival than standard regimens after 2–4 lines including daratumumab, while interim overall survival was inconclusive with extensive control-arm crossover.",
        claims: ["mm-karmma-pfs", "mm-karmma-os", "mm-karmma-harms"],
      },
      detailNarrative: {
        text: "KarMMa-3 enrolled patients with two to four prior regimens including daratumumab and showed longer progression-free survival with ide-cel versus standard regimens. Many patients in the control arm later crossed over to ide-cel, making interim overall survival difficult to interpret.",
        claims: ["mm-karmma-pfs", "mm-karmma-os", "mm-karmma-harms"],
      },
    },
    "mm-elranatamab": {
      shortName: "Elranatamab (later-line)",
      studyLabel: "MagnetisMM-3",
      comparisonLabel: "Single-arm cohort",
      cardSummary: {
        text: "Off-the-shelf BCMA bispecific studied in a single-arm cohort without a control group; severe infections and cytokine release syndrome were common.",
        claims: ["mm-magnetismm-response", "mm-magnetismm-harms", "mm-no-bcma-head-to-head"],
      },
      detailNarrative: {
        text: "MagnetisMM-3 evaluated ready-to-start subcutaneous elranatamab in triple-class-refractory myeloma without a randomized comparison arm. Responses and progression-free follow-up were measured from first dose, alongside notable severe infection and CRS risks.",
        claims: ["mm-magnetismm-response", "mm-magnetismm-duration", "mm-magnetismm-harms"],
      },
    },
    "mm-teclistamab-daratumumab": {
      shortName: "Teclistamab + daratumumab",
      studyLabel: "MajesTEC-3",
      comparisonLabel: "vs DPd or DVd",
      cardSummary: {
        text: "Longer progression-free survival and higher 36-month overall survival than DPd or DVd after 1–3 prior lines without anti-CD38 refractoriness, with early infectious risk.",
        claims: ["mm-majestec-3-pfs", "mm-majestec-3-os", "mm-majestec-3-harms"],
      },
      detailNarrative: {
        text: "MajesTEC-3 compared teclistamab plus daratumumab against DPd or DVd in patients with one to three prior lines who were not refractory to anti-CD38 antibodies, showing substantial PFS and 36-month survival gains alongside serious adverse events and early infectious deaths.",
        claims: ["mm-majestec-3-pfs", "mm-majestec-3-os", "mm-majestec-3-harms"],
      },
    },
  },
  visitPrompt: "“Given my exact prior drug exposures (including whether I have truly received a BCMA agent), how fast my myeloma is growing, and travel or monitoring needs, which options fit my history and can start safely in time?”",
  reviewedOn: "2026-12-20",
};
