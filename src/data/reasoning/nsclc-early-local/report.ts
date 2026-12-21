import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Curative-Intent Surgery & Radiotherapy in Early/Localised NSCLC.
 * Demonstrates a guideline-anchored pathway model (NICE NG122 / NCI PDQ) with explicit breathing & ILD safety gates.
 */
export const report: DecisionReportNarrative = {
  decisionId: "nsclc-early-local-decision",
  questionTitle: "Surgery, SABR, or chemoradiotherapy aimed at curing early or locally advanced NSCLC?",
  lede: {
    text: "Choosing curative local treatment for stage I–IIIB non-small-cell lung cancer turns on three practical gates: stage and resectability, lung function and operative fitness, and whether you prefer surgery or radiation—with interstitial lung disease acting as a critical radiotherapy safety check.",
    claims: ["nsclc-ng122-lobectomy", "nsclc-ng122-lung-assessment", "nsclc-ild-pneumonitis"],
  },
  optionGroups: [
    {
      id: "workup-first",
      label: "Required assessment before choosing",
      summary: "Staging scans, breathing tests, and joint surgical + oncology review.",
      options: ["nsclc-early-lung-function-tests"],
    },
    {
      id: "operable-early",
      label: "Stage I–IIA & operable stage II (surgery or SABR)",
      summary: "Lobectomy when fit, or sublobar resection / stereotactic radiotherapy (SABR) when lung function is reduced or surgery is declined.",
      options: [
        "nsclc-early-lobectomy",
        "nsclc-stage-ii-surgery",
        "nsclc-early-sublobar-or-sabr",
        "nsclc-early-sabr-declining-surgery",
      ],
    },
    {
      id: "inoperable-or-declining",
      label: "Stage II–IIIB without surgery (chemoradiotherapy or radical RT)",
      summary: "Curative-intent chemoradiotherapy when combined treatment is tolerated, or radical radiotherapy alone.",
      options: [
        "nsclc-early-radical-crt",
        "nsclc-stage-ii-rt-review",
        "nsclc-early-radical-rt",
      ],
    },
  ],
  comparabilityHeadline: "These pathways reflect NICE NG122 suitability criteria rather than head-to-head trial rankings—and lung function plus ILD history gate every option.",
  comparabilityNarrative: {
    text: "NICE NG122 offers lobectomy when fit for curative surgery, notes uncertainty between sublobar resection and SABR when lobectomy is unsuitable or declined, and considers curative chemoradiotherapy over radiotherapy alone when surgery is not performed. Before any chest radiotherapy, prior interstitial lung disease must be reviewed because it elevates the risk of severe or fatal pneumonitis.",
    claims: [
      "nsclc-ng122-lobectomy",
      "nsclc-ng122-sublobar-or-sabr",
      "nsclc-ng122-chemoradiotherapy",
      "nsclc-ild-pneumonitis",
    ],
  },
  options: {
    "nsclc-early-lobectomy": {
      shortName: "Lobectomy (stage I–IIA)",
      studyLabel: "NICE NG122",
      comparisonLabel: "Guideline curative standard",
      cardSummary: {
        text: "Offered by NICE when lung function is normal and curative surgery is suitable; always review individual operative mortality risk before deciding.",
        claims: ["nsclc-ng122-lobectomy", "nsclc-ng122-operative-risk"],
      },
      detailNarrative: {
        text: "For operable stage I to IIA disease with adequate lung function, NICE offers surgical removal of the affected lobe (lobectomy) alongside an explicit discussion of your individual risk of dying from the operation.",
        claims: ["nsclc-ng122-lobectomy", "nsclc-ng122-operative-risk"],
      },
    },
    "nsclc-early-sublobar-or-sabr": {
      shortName: "Sublobar resection or SABR",
      studyLabel: "NICE NG122",
      comparisonLabel: "Uncertain which is better",
      cardSummary: {
        text: "Both are offered when lobectomy is unsuitable or declined due to reduced lung function; NICE explicitly notes uncertainty over which performs better, and prior ILD raises radiotherapy pneumonitis risk.",
        claims: ["nsclc-ng122-sublobar-or-sabr", "nsclc-ng122-lung-function-thresholds", "nsclc-ild-pneumonitis"],
      },
      detailNarrative: {
        text: "When standard lobectomy is ruled out or declined, NICE offers discussion of either a smaller lung-sparing operation (sublobar resection) or stereotactic ablative radiotherapy (SABR), noting that a low predicted breathing score alone does not automatically rule out surgery.",
        claims: ["nsclc-ng122-sublobar-or-sabr", "nsclc-ng122-lung-function-thresholds", "nsclc-ild-pneumonitis"],
      },
      watchFor: {
        text: "Prior interstitial lung disease increases the risk of severe or fatal lung inflammation (pneumonitis) with chest radiotherapy.",
        claims: ["nsclc-ild-pneumonitis"],
      },
    },
    "nsclc-early-radical-crt": {
      shortName: "Curative chemoradiotherapy",
      studyLabel: "NICE NG122",
      comparisonLabel: "Alternative to radical RT alone",
      cardSummary: {
        text: "Considered for stage II–IIIB when surgery is unsuitable or declined, weighing survival benefit against extra combined-treatment side effects and lung-function/ILD checks.",
        claims: ["nsclc-ng122-chemoradiotherapy", "nsclc-ng122-lung-assessment", "nsclc-ild-pneumonitis"],
      },
      detailNarrative: {
        text: "When surgery is not suitable or is declined for stage II or III disease, NICE asks teams to consider combining chemotherapy and radiotherapy aimed at cure, balancing survival benefit against added toxicity after thoracic oncology and breathing review.",
        claims: ["nsclc-ng122-chemoradiotherapy", "nsclc-ng122-lung-assessment", "nsclc-ild-pneumonitis"],
      },
    },
  },
  visitPrompt: "“Have both a thoracic surgeon and a thoracic oncologist reviewed my PET-CT, breathing tests, and any history of interstitial lung disease—and what are my personal risks with surgery versus SABR or chemoradiotherapy?”",
  reviewedOn: "2026-12-20",
};
