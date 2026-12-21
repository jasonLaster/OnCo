import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Clear-Cell Renal Cell Carcinoma (RCC).
 * Covers adjuvant immunotherapy vs surveillance after nephrectomy and first-line metastatic immunotherapy combinations.
 */
export const report: DecisionReportNarrative = {
  decisionId: "rcc-treatment-decision",
  questionTitle: "Which adjuvant or first-line immunotherapy plan fits clear-cell renal cell carcinoma?",
  lede: {
    text: "In clear-cell kidney cancer, only pembrolizumab—not atezolizumab or nivolumab with or without ipilimumab—improved survival after nephrectomy, while four first-line metastatic combinations each beat sunitinib in separate trials with clear survival gains in IMDC intermediate/poor risk but unproven survival gains in favourable risk.",
    claims: [
      "rcc-adj-pembrolizumab-os",
      "rcc-adj-checkpoint-class-dfs",
      "rcc-1l-nivolumab-ipilimumab-os-intermediate-poor",
      "rcc-1l-favorable-risk-os-benefit-not-shown",
    ],
  },
  optionGroups: [
    {
      id: "adjuvant-after-nephrectomy",
      label: "After nephrectomy: adjuvant immunotherapy vs surveillance",
      summary: "KEYNOTE-564 pembrolizumab versus surveillance, alongside negative trials of adjuvant atezolizumab and nivolumab/ipilimumab.",
      options: [
        "opt-rcc-adj-pembrolizumab",
        "opt-rcc-adj-surveillance",
        "opt-rcc-adj-atezolizumab",
        "opt-rcc-adj-nivolumab-ipilimumab",
      ],
    },
    {
      id: "first-line-metastatic-clear-cell",
      label: "First-line metastatic clear-cell RCC combinations",
      summary: "Dual checkpoint blockade (CheckMate 214) and three PD-1 plus VEGFR-TKI combinations, each tested against sunitinib.",
      options: [
        "opt-rcc-1l-nivolumab-ipilimumab",
        "opt-rcc-1l-nivolumab-cabozantinib",
        "opt-rcc-1l-pembrolizumab-axitinib",
        "opt-rcc-1l-lenvatinib-pembrolizumab",
      ],
    },
  ],
  comparabilityHeadline: "Placebo-controlled trials separate pembrolizumab from negative adjuvant trials, while no completed RCT compares first-line metastatic combinations head to head.",
  comparabilityNarrative: {
    text: "After nephrectomy, direct placebo-controlled trials showed DFS and OS gains with pembrolizumab (KEYNOTE-564) but no DFS benefit with atezolizumab (IMmotion010) or nivolumab with or without ipilimumab (CheckMate 914). In first-line metastatic clear-cell RCC, all four combinations were tested separately against sunitinib: no completed randomized trial compares an IO+TKI regimen directly against nivolumab plus ipilimumab (CARE1 is recruiting), and no trial enrolled exclusively IMDC favourable-risk disease to test overall survival.",
    claims: [
      "rcc-adj-checkpoint-class-dfs",
      "rcc-adj-pembrolizumab-os",
      "rcc-no-checkpoint-tki-versus-checkpoint-pair-head-to-head",
      "rcc-no-favorable-risk-only-survival-trial",
    ],
  },
  options: {
    "opt-rcc-adj-pembrolizumab": {
      shortName: "Adjuvant pembrolizumab (1 year)",
      studyLabel: "KEYNOTE-564",
      comparisonLabel: "Head-to-head vs Placebo / Surveillance",
      cardSummary: {
        text: "Improved 5-year DFS (60.9% vs placebo, HR 0.71) and 5-year OS (87.7% vs 82.3%, HR 0.66) after nephrectomy, offset by higher serious (20.7% vs 11.5%) and grade 3–4 treatment-related adverse events (18.6% vs 1.2%).",
        claims: [
          "rcc-adj-pembrolizumab-dfs",
          "rcc-adj-pembrolizumab-os",
          "rcc-adj-pembrolizumab-toxicity",
        ],
      },
      detailNarrative: {
        text: "KEYNOTE-564 is the only adjuvant checkpoint trial in clear-cell RCC to demonstrate both disease-free survival (HR 0.71) and overall survival gains (5-year OS 87.7% vs 82.3%, HR 0.66; median not reached in either arm) over placebo after nephrectomy.",
        claims: ["rcc-adj-pembrolizumab-dfs", "rcc-adj-pembrolizumab-os"],
      },
      watchFor: {
        text: "Any-cause serious adverse events occurred in 20.7% vs 11.5%, and grade 3–4 treatment-related adverse events in 18.6% vs 1.2% with adjuvant pembrolizumab versus placebo.",
        claims: ["rcc-adj-pembrolizumab-toxicity"],
      },
    },
    "opt-rcc-adj-surveillance": {
      shortName: "Surveillance after nephrectomy",
      studyLabel: "KEYNOTE-564 control",
      comparisonLabel: "Head-to-head vs Adjuvant pembrolizumab",
      cardSummary: {
        text: "Avoids immunotherapy toxicity (1.2% vs 18.6% grade 3–4 treatment-related events; 11.5% vs 20.7% serious events), at the cost of higher recurrence or death compared with adjuvant pembrolizumab (HR 0.71).",
        claims: ["rcc-adj-pembrolizumab-toxicity", "rcc-adj-pembrolizumab-dfs"],
      },
      detailNarrative: {
        text: "Active surveillance after nephrectomy keeps severe treatment-related adverse events minimal (1.2% on placebo in KEYNOTE-564), while carrying higher recurrence risk and lower 5-year survival than adjuvant pembrolizumab (82.3% vs 87.7%).",
        claims: [
          "rcc-adj-pembrolizumab-toxicity",
          "rcc-adj-pembrolizumab-dfs",
          "rcc-adj-pembrolizumab-os",
        ],
      },
    },
    "opt-rcc-adj-atezolizumab": {
      shortName: "Adjuvant atezolizumab (no DFS benefit)",
      studyLabel: "IMmotion010",
      comparisonLabel: "Head-to-head vs Placebo / Surveillance",
      cardSummary: {
        text: "Did not improve disease-free survival over placebo at 44.7 months median follow-up (HR 0.93, 95% CI 0.75 to 1.15), underscoring that adjuvant benefit is not a class-wide PD-1/PD-L1 effect.",
        claims: ["rcc-adj-atezolizumab-no-dfs-benefit", "rcc-adj-checkpoint-class-dfs"],
      },
      detailNarrative: {
        text: "In IMmotion010, one year of adjuvant atezolizumab failed to improve disease-free survival over placebo after nephrectomy (HR 0.93), showing that KEYNOTE-564's benefit did not generalize across the checkpoint class.",
        claims: ["rcc-adj-atezolizumab-no-dfs-benefit", "rcc-adj-checkpoint-class-dfs"],
      },
    },
    "opt-rcc-adj-nivolumab-ipilimumab": {
      shortName: "Adjuvant nivo ± ipi (no DFS benefit)",
      studyLabel: "CheckMate 914 (Parts A & B)",
      comparisonLabel: "Head-to-head vs Placebo / Surveillance",
      cardSummary: {
        text: "Neither nivolumab plus ipilimumab (Part A, HR 0.92) nor nivolumab alone (Part B, HR 0.87; 18-month DFS 78.4% vs 75.4%) improved DFS over placebo, while Part A increased grade 3–5 toxicity (155 of 404 vs 42 of 407).",
        claims: [
          "rcc-adj-nivolumab-ipilimumab-no-dfs-benefit",
          "rcc-adj-nivolumab-no-dfs-benefit",
          "rcc-adj-nivolumab-ipilimumab-toxicity",
        ],
      },
      detailNarrative: {
        text: "CheckMate 914 found no disease-free survival improvement over placebo for adjuvant nivolumab plus ipilimumab (HR 0.92) or adjuvant nivolumab alone (HR 0.87), while adding substantial grade 3 to 5 toxicity with the combination.",
        claims: [
          "rcc-adj-nivolumab-ipilimumab-no-dfs-benefit",
          "rcc-adj-nivolumab-no-dfs-benefit",
          "rcc-adj-nivolumab-ipilimumab-toxicity",
        ],
      },
    },
    "opt-rcc-1l-nivolumab-ipilimumab": {
      shortName: "Nivolumab + ipilimumab (first-line)",
      studyLabel: "CheckMate 214",
      comparisonLabel: "vs Sunitinib",
      cardSummary: {
        text: "Durable OS gain in IMDC intermediate/poor risk beyond 9.3 years (hazard ratio 0.69; 18-month OS 75% vs 60%) with lower grade 3–4 toxicity than sunitinib (48.6% vs 64.1%); favourable-risk OS advantage unproven (hazard ratio 0.80, CI 0.59 to 1.09).",
        claims: [
          "rcc-1l-nivolumab-ipilimumab-os-intermediate-poor",
          "rcc-1l-nivolumab-ipilimumab-lower-grade34-trae",
          "rcc-1l-nivolumab-ipilimumab-os-favorable",
        ],
      },
      detailNarrative: {
        text: "In CheckMate 214 (median 9.3 years follow-up), nivolumab plus ipilimumab prolonged survival over sunitinib in IMDC intermediate/poor-risk disease (hazard ratio of 0.69) with fewer grade 3–4 treatment-related events (48.6% vs 64.1%). In favourable-risk disease, neither OS (hazard ratio of 0.80) nor PFS (12.5% vs 11.3% at 96 months) established an advantage, and no completed RCT compares it head to head with IO+TKI regimens.",
        claims: [
          "rcc-1l-nivolumab-ipilimumab-os-intermediate-poor",
          "rcc-1l-nivolumab-ipilimumab-lower-grade34-trae",
          "rcc-1l-nivolumab-ipilimumab-os-favorable",
          "rcc-1l-nivolumab-ipilimumab-pfs-favorable",
          "rcc-no-checkpoint-tki-versus-checkpoint-pair-head-to-head",
        ],
      },
    },
    "opt-rcc-1l-nivolumab-cabozantinib": {
      shortName: "Nivolumab + cabozantinib (first-line)",
      studyLabel: "CheckMate 9ER",
      comparisonLabel: "vs Sunitinib",
      cardSummary: {
        text: "Improved OS over sunitinib in intermediate/poor risk (HR 0.65 at 44.0 months) and all risk groups combined (HR 0.79 at 67.6 months; 60-month OS 40.9% vs 35.4%), with more grade 3–4 toxicity (67.8% vs 55.0%) and no favourable-risk OS gain (HR 1.07).",
        claims: [
          "rcc-1l-nivolumab-cabozantinib-os-intermediate-poor",
          "rcc-1l-nivolumab-cabozantinib-os-narrowing",
          "rcc-1l-nivolumab-cabozantinib-os-favorable",
          "rcc-1l-nivolumab-cabozantinib-higher-grade34-trae",
        ],
      },
      detailNarrative: {
        text: "In CheckMate 9ER, nivolumab plus cabozantinib lowered mortality versus sunitinib in IMDC intermediate/poor risk (HR 0.65 at 44.0 months) and across all risk groups at 67.6 months (HR 0.79; 60-month OS 40.9% vs 35.4%), while favourable-risk OS showed no gain (HR 1.07) and no direct trial compares it with nivolumab plus ipilimumab.",
        claims: [
          "rcc-1l-nivolumab-cabozantinib-os-intermediate-poor",
          "rcc-1l-nivolumab-cabozantinib-os-narrowing",
          "rcc-1l-nivolumab-cabozantinib-os-favorable",
          "rcc-no-checkpoint-tki-versus-checkpoint-pair-head-to-head",
        ],
      },
      watchFor: {
        text: "Grade 3 or 4 treatment-related adverse events were higher with nivolumab plus cabozantinib than with sunitinib (67.8% vs 55.0%).",
        claims: ["rcc-1l-nivolumab-cabozantinib-higher-grade34-trae"],
      },
    },
    "opt-rcc-1l-pembrolizumab-axitinib": {
      shortName: "Pembrolizumab + axitinib (first-line)",
      studyLabel: "KEYNOTE-426",
      comparisonLabel: "vs Sunitinib",
      cardSummary: {
        text: "Lowered mortality across all IMDC risk groups combined over five years (hazard ratio of 0.84, 95% CI 0.71 to 0.99), with no direct trial against nivolumab plus ipilimumab or dedicated favourable-risk survival trial.",
        claims: [
          "rcc-1l-pembrolizumab-axitinib-os-trend",
          "rcc-no-checkpoint-tki-versus-checkpoint-pair-head-to-head",
          "rcc-no-favorable-risk-only-survival-trial",
        ],
      },
      detailNarrative: {
        text: "In KEYNOTE-426's five-year report, pembrolizumab plus axitinib maintained an overall survival benefit against sunitinib across all risk groups combined (hazard ratio of 0.84), while favourable-risk survival evidence across first-line trials remains subgroup-only.",
        claims: [
          "rcc-1l-pembrolizumab-axitinib-os-trend",
          "rcc-1l-favorable-risk-os-benefit-not-shown",
          "rcc-no-favorable-risk-only-survival-trial",
        ],
      },
    },
    "opt-rcc-1l-lenvatinib-pembrolizumab": {
      shortName: "Lenvatinib + pembrolizumab (first-line)",
      studyLabel: "CLEAR",
      comparisonLabel: "vs Sunitinib",
      cardSummary: {
        text: "Improved overall survival against sunitinib across all groups (HR 0.79; median 53.7 vs 54.3 months) and in intermediate/poor risk (HR 0.74), while favourable-risk survival was described as similar with few events.",
        claims: [
          "rcc-1l-lenvatinib-pembrolizumab-os",
          "rcc-1l-lenvatinib-pembrolizumab-os-intermediate-poor",
          "rcc-1l-favorable-risk-os-benefit-not-shown",
        ],
      },
      detailNarrative: {
        text: "In CLEAR's final prespecified analysis, lenvatinib plus pembrolizumab lowered the hazard of death over sunitinib overall (HR 0.79) and in IMDC intermediate/poor risk (HR 0.74, unstratified). Favourable-risk survival was similar with few events, and no completed trial compares it directly against nivolumab plus ipilimumab.",
        claims: [
          "rcc-1l-lenvatinib-pembrolizumab-os",
          "rcc-1l-lenvatinib-pembrolizumab-os-intermediate-poor",
          "rcc-1l-favorable-risk-os-benefit-not-shown",
          "rcc-no-checkpoint-tki-versus-checkpoint-pair-head-to-head",
        ],
      },
    },
  },
  visitPrompt: "“Based on whether I am deciding after nephrectomy or for metastatic disease—and my IMDC risk group—how do we weigh adjuvant pembrolizumab against surveillance, or an IO+TKI combination against nivolumab plus ipilimumab?”",
  reviewedOn: "2026-12-20",
};
