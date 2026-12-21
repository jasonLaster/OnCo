import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Localised Prostate Cancer (CPG 1-5).
 * Demonstrates a preference-sensitive trade-off report anchored by ProtecT, SPCG-4, PIVOT, and NICE NG131.
 */
export const report: DecisionReportNarrative = {
  decisionId: "prostate-localised-decision",
  questionTitle: "How do surveillance, surgery, and radiotherapy compare for localised prostate cancer?",
  lede: {
    text: "Initial options depend on Cambridge Prognostic Group (CPG 1 to 5) and whether curative treatment fits your goals. In lower-risk groups, the central trade-off is between avoiding treatment side effects now versus lowering the chance of later spread.",
    claims: ["prostate-cpg1", "prostate-cpg2", "prostate-protect-deaths", "prostate-protect-spread"],
  },
  optionGroups: [
    {
      id: "monitoring",
      label: "Monitoring strategies",
      summary: "Active surveillance (preserving curative options) versus watchful waiting when curative treatment is unsuitable or unwanted.",
      options: ["opt-prostate-surveillance", "opt-prostate-waiting"],
    },
    {
      id: "curative-local",
      label: "Curative local treatment",
      summary: "Radical prostatectomy and external beam radiotherapy—with hormone-therapy duration scaled by risk group.",
      options: [
        "opt-prostate-surgery",
        "opt-prostate-ebrt",
        "opt-prostate-ebrt-adt",
        "opt-prostate-ebrt-high",
        "opt-prostate-ebrt-extended",
      ],
    },
  ],
  comparabilityHeadline: "ProtecT found no clear difference in prostate-cancer deaths across active monitoring, surgery, and radiotherapy—so side-effect profiles and risk group drive the choice.",
  comparabilityNarrative: {
    text: "Across ProtecT's pooled localised population, radical treatment lowered clinical progression and metastases compared with active monitoring, but prostate cancer mortality did not clearly differ. Surgery carried the largest early impact on erections and persistent urinary leakage, whereas radiotherapy with hormones carried more late bowel leakage; hormone duration turns on intermediate versus high-risk (CPG 4–5) disease.",
    claims: [
      "prostate-protect-deaths",
      "prostate-protect-spread",
      "prostate-erections",
      "prostate-late-pads",
      "prostate-leakage",
      "prostate-long-adt",
    ],
  },
  options: {
    "opt-prostate-surveillance": {
      shortName: "Active surveillance",
      studyLabel: "ProtecT · NICE NG131",
      comparisonLabel: "vs Surgery & Radiotherapy",
      cardSummary: {
        text: "Offered first in CPG 1 and as an equal choice in CPG 2; ProtecT showed no clear difference in prostate-cancer deaths, with higher progression/spread and ongoing PSA/biopsy monitoring.",
        claims: ["prostate-cpg1", "prostate-protect-deaths", "prostate-protect-spread", "prostate-surveillance"],
      },
      detailNarrative: {
        text: "Active surveillance aims to avoid or defer treatment side effects while keeping curative surgery or radiotherapy available if tests change or preferences shift. In ProtecT, active monitoring had more clinical progression and metastases than immediate radical treatment, without a clear difference in prostate cancer mortality.",
        claims: ["prostate-cpg1", "prostate-cpg2", "prostate-switch", "prostate-protect-deaths", "prostate-protect-progression", "prostate-protect-spread"],
      },
    },
    "opt-prostate-surgery": {
      shortName: "Radical prostatectomy",
      studyLabel: "ProtecT · SPCG-4 · PIVOT",
      comparisonLabel: "vs Active monitoring / Observation",
      cardSummary: {
        text: "Reduced spread versus monitoring in ProtecT and lowered prostate-cancer mortality in clinically detected SPCG-4 disease; carries the largest early decline in erections and risk of pad-requiring leakage.",
        claims: ["prostate-protect-spread", "prostate-spcg4", "prostate-late-pads", "prostate-erections"],
      },
      detailNarrative: {
        text: "Radical prostatectomy is an option across CPG 1 to 5 when curative treatment is suitable. It lowered metastases in ProtecT and reduced prostate cancer mortality against watchful waiting in clinically detected disease (SPCG-4), while PIVOT showed no clear difference in disease-attributed deaths.",
        claims: ["prostate-protect-spread", "prostate-spcg4", "prostate-pivot-os", "prostate-pivot-specific"],
      },
      watchFor: {
        text: "Persistent urinary leakage requiring pads and the largest early decline in erectile function.",
        claims: ["prostate-late-pads", "prostate-erections"],
      },
    },
    "opt-prostate-ebrt-adt": {
      shortName: "External beam RT + 6 months ADT",
      studyLabel: "NICE NG131 · Intermediate-risk RCTs",
      comparisonLabel: "vs RT alone / other curative options",
      cardSummary: {
        text: "Standard radiotherapy pairing for intermediate-risk disease (CPG 2–3): fewer distant metastases with added short-term hormone therapy, balanced against early hormone side effects and late bowel leakage.",
        claims: ["prostate-cpg2", "prostate-short-adt-spread", "prostate-short-adt-harms", "prostate-leakage"],
      },
      detailNarrative: {
        text: "For CPG 2 and 3, NICE offers external beam radiotherapy (discussing the shorter schedule first where suitable) with six months of androgen deprivation. Short-term ADT lowered distant metastases in intermediate-risk disease without a clear overall survival gain, while increasing early side effects.",
        claims: ["prostate-schedule", "prostate-adt", "prostate-short-adt-spread", "prostate-short-adt-os", "prostate-short-adt-harms"],
      },
    },
  },
  visitPrompt: "“Which Cambridge Prognostic Group am I in, and how do my personal priorities around urinary control, sexual function, bowel symptoms, and avoiding hormone therapy shape our choice?”",
  reviewedOn: "2026-12-20",
};
