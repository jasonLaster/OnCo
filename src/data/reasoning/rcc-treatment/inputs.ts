import type { ModelInputInput } from "@/lib/reasoning/argument";

/**
 * The numbers a planning model for adjuvant immunotherapy after nephrectomy and for first-line immunotherapy
 * combinations in advanced clear-cell renal cell carcinoma needs: hazard ratios and landmark survival by trial and by
 * IMDC risk group, adverse-event rates, and the two comparisons no trial has made. No decision-tool card covers either
 * decision, so these inputs target a named planning model (`rcc-treatment-plan`).
 */
const model = (section: string) => `rcc-treatment-plan#${section}`;

export const inputs: ModelInputInput[] = [
  /* Adjuvant */
  { id: "rcc-input-adjuvant-pembrolizumab-dfs", use: model("adjuvant-efficacy"),
    label: "Adjuvant pembrolizumab disease-free survival hazard ratio and 5-year disease-free survival with and without it, KEYNOTE-564",
    values: [0.71, 0.59, 0.86, 60.9, 52.2], basis: "claim", claim: "rcc-adj-pembrolizumab-dfs" },
  { id: "rcc-input-adjuvant-pembrolizumab-os", use: model("adjuvant-efficacy"),
    label: "Adjuvant pembrolizumab overall survival hazard ratio and 5-year overall survival with and without it, KEYNOTE-564",
    values: [0.66, 0.48, 0.9, 87.7, 82.3], basis: "claim", claim: "rcc-adj-pembrolizumab-os" },
  { id: "rcc-input-adjuvant-pembrolizumab-harm", use: model("adjuvant-safety"),
    label: "Serious and grade 3 or 4 treatment-related adverse events with adjuvant pembrolizumab and placebo, KEYNOTE-564",
    values: [20.7, 11.5, 18.6, 1.2], basis: "claim", claim: "rcc-adj-pembrolizumab-toxicity" },
  { id: "rcc-input-adjuvant-atezolizumab-dfs", use: model("adjuvant-null"),
    label: "Adjuvant atezolizumab disease-free survival hazard ratio, IMmotion010",
    values: [0.93, 0.75, 1.15], basis: "claim", claim: "rcc-adj-atezolizumab-no-dfs-benefit" },
  { id: "rcc-input-adjuvant-nivolumab-ipilimumab-dfs", use: model("adjuvant-null"),
    label: "Adjuvant nivolumab plus ipilimumab disease-free survival hazard ratio, CheckMate 914 part A",
    values: [0.92, 0.71, 1.19], basis: "claim", claim: "rcc-adj-nivolumab-ipilimumab-no-dfs-benefit" },
  { id: "rcc-input-adjuvant-nivolumab-dfs", use: model("adjuvant-null"),
    label: "Adjuvant nivolumab disease-free survival hazard ratio and 18-month disease-free survival with and without it, CheckMate 914 part B",
    values: [0.87, 0.62, 1.21, 78.4, 75.4], basis: "claim", claim: "rcc-adj-nivolumab-no-dfs-benefit" },

  /* First line, intermediate and poor risk */
  { id: "rcc-input-nivolumab-ipilimumab-os-ip", use: model("first-line-intermediate-poor"),
    label: "Nivolumab plus ipilimumab overall survival hazard ratio against sunitinib and 108-month survival, IMDC intermediate or poor risk, CheckMate 214 final analysis",
    values: [0.69, 0.59, 0.81, 30.2, 18.7], basis: "claim", claim: "rcc-1l-nivolumab-ipilimumab-os-intermediate-poor" },
  { id: "rcc-input-nivolumab-cabozantinib-os-ip", use: model("first-line-intermediate-poor"),
    label: "Nivolumab plus cabozantinib overall survival hazard ratios against sunitinib, IMDC intermediate or poor, intermediate and poor risk, CheckMate 9ER 44-month analysis",
    values: [0.65, 0.51, 0.83, 0.75, 0.56, 1.0, 0.46, 0.3, 0.72], basis: "claim", claim: "rcc-1l-nivolumab-cabozantinib-os-intermediate-poor" },
  { id: "rcc-input-lenvatinib-pembrolizumab-os-ip", use: model("first-line-intermediate-poor"),
    label: "Lenvatinib plus pembrolizumab overall survival hazard ratio against sunitinib, IMDC intermediate plus poor risk, CLEAR final analysis",
    values: [0.74, 0.57, 0.96], basis: "claim", claim: "rcc-1l-lenvatinib-pembrolizumab-os-intermediate-poor" },

  /* First line, favourable risk */
  { id: "rcc-input-nivolumab-ipilimumab-os-fav", use: model("first-line-favorable"),
    label: "Nivolumab plus ipilimumab overall survival hazard ratio against sunitinib and 108-month survival, IMDC favorable risk, CheckMate 214 final analysis",
    values: [0.8, 0.59, 1.09, 35.3, 21.8], basis: "claim", claim: "rcc-1l-nivolumab-ipilimumab-os-favorable" },
  { id: "rcc-input-nivolumab-ipilimumab-pfs-fav", use: model("first-line-favorable"),
    label: "Nivolumab plus ipilimumab and sunitinib progression-free survival at 90 and 96 months, IMDC favorable risk, CheckMate 214",
    values: [12.7, 17.0, 12.5, 11.3, 90, 96], basis: "claim", claim: "rcc-1l-nivolumab-ipilimumab-pfs-favorable" },
  { id: "rcc-input-nivolumab-cabozantinib-os-fav", use: model("first-line-favorable"),
    label: "Nivolumab plus cabozantinib overall and progression-free survival hazard ratios against sunitinib, IMDC favorable risk, CheckMate 9ER 44-month analysis",
    values: [1.07, 0.63, 1.79, 0.72, 0.49, 1.05], basis: "claim", claim: "rcc-1l-nivolumab-cabozantinib-os-favorable" },

  /* First line, all risk groups */
  { id: "rcc-input-nivolumab-cabozantinib-os-itt", use: model("first-line-all-risk"),
    label: "Nivolumab plus cabozantinib overall survival hazard ratio against sunitinib at 18.1 and 67.6 months, and 60-month survival, CheckMate 9ER",
    values: [0.6, 0.79, 0.65, 0.96, 40.9, 35.4], basis: "claim", claim: "rcc-1l-nivolumab-cabozantinib-os-narrowing" },
  { id: "rcc-input-pembrolizumab-axitinib-os-itt", use: model("first-line-all-risk"),
    label: "Pembrolizumab plus axitinib overall survival hazard ratio against sunitinib at 12.8 months and in the five-year report, KEYNOTE-426",
    values: [0.53, 0.38, 0.74, 0.84, 0.71, 0.99], basis: "claim", claim: "rcc-1l-pembrolizumab-axitinib-os-trend" },
  { id: "rcc-input-lenvatinib-pembrolizumab-os-itt", use: model("first-line-all-risk"),
    label: "Lenvatinib plus pembrolizumab overall survival hazard ratio against sunitinib at the final analysis, and 36-month survival, CLEAR",
    values: [0.79, 0.63, 0.99, 66.4, 60.2], basis: "claim", claim: "rcc-1l-lenvatinib-pembrolizumab-os" },
  { id: "rcc-input-first-line-harm", use: model("first-line-safety"),
    label: "Grade 3 or 4 treatment-related adverse events with nivolumab plus ipilimumab, nivolumab plus cabozantinib and sunitinib",
    values: [48.6, 64.1], basis: "claim", claim: "rcc-1l-nivolumab-ipilimumab-lower-grade34-trae" },
  { id: "rcc-input-first-line-harm-nivolumab-cabozantinib", use: model("first-line-safety"),
    label: "Grade 3 or 4 treatment-related adverse events with nivolumab plus cabozantinib and with sunitinib, CheckMate 9ER",
    values: [67.8, 55.0], basis: "claim", claim: "rcc-1l-nivolumab-cabozantinib-higher-grade34-trae" },

  /* Comparisons no trial has made */
  { id: "rcc-input-checkpoint-tki-versus-checkpoint-pair", use: model("choice-between-regimens"),
    label: "Relative survival with a checkpoint inhibitor plus VEGFR inhibitor against nivolumab plus ipilimumab, IMDC intermediate or poor risk",
    values: [], basis: "judgment",
    note: "No completed randomized trial makes the comparison (claim rcc-no-checkpoint-tki-versus-checkpoint-pair-head-to-head); CARE1 (NCT06364631) is recruiting. Setting the separate hazard ratios side by side is an explicit translation assumption (claim rcc-1l-intermediate-poor-indirect-comparison)." },
  { id: "rcc-input-favorable-risk-survival-benefit", use: model("choice-between-regimens"),
    label: "Overall survival benefit of any first-line checkpoint combination over sunitinib in IMDC favorable-risk disease",
    values: [], basis: "judgment",
    note: "Every favorable-risk estimate is a subgroup of a trial that enrolled all risk groups (claim rcc-no-favorable-risk-only-survival-trial), and the two printed hazard ratios include no effect (claim rcc-1l-favorable-risk-os-benefit-not-shown)." },
];
