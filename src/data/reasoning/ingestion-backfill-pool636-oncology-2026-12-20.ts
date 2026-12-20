import batch from "../paper-results-fulltext-pool636-oncology-2026-12-20.json";
import { definePool } from "./ingestion-pool";
import { MCRPC } from "./metastatic-prostate/situations";
import { first } from "./hcc-treatment/situations";
import { escc, highSq } from "./oesophageal-treatment/situations";

const chemo = { kind: "strategy", id: "chemotherapy" } as const;
const orient = { slice: "oesophageal-treatment", intervention: ["sintilimab", chemo], comparator: [chemo], comparatorKind: "active" } as const;

// PSA progression is distinct from PSA response and radiographic progression.
export const pool636 = definePool({
  pool: 636, results: batch,
  designs: {
    pu: { slice: "metastatic-prostate", population: MCRPC, intervention: ["enzalutamide"], comparator: [], comparatorKind: "placebo" },
    hcc: { slice: "hcc-treatment", population: first, intervention: ["pembrolizumab"], comparator: [], comparatorKind: "none" },
    lu: { ...orient, population: escc },
    high: { ...orient, population: highSq },
  },
  additions: {
  "metastatic-prostate": {
    "cohorts": [
      {
        "id": "p636-late",
        "n": 395,
        "description": "Chemotherapy-naïve Asian men with metastatic castration-resistant prostate cancer progressing despite androgen deprivation at the five-year analysis",
        "trial": "prevail-asia"
      },
      {
        "id": "p636-pu",
        "n": 388,
        "description": "Chemotherapy-naïve Asian men with metastatic castration-resistant prostate cancer progressing despite androgen deprivation",
        "trial": "prevail-asia",
        "containedIn": "p636-late"
      },
      {
        "id": "p636-assessed",
        "n": 330,
        "description": "Patients with baseline and follow-up PSA measurements",
        "trial": "prevail-asia",
        "containedIn": "p636-pu"
      },
      {
        "id": "p636-soft",
        "n": 125,
        "description": "Measurable soft-tissue disease at screening",
        "trial": "prevail-asia",
        "containedIn": "p636-pu"
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  },
  "hcc-treatment": {
    "cohorts": [
      {
        "id": "p636-verset",
        "n": 51,
        "description": "Advanced hepatocellular carcinoma without prior systemic therapy in KEYNOTE-224 cohort 2",
        "trial": "keynote-224"
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  },
  "oesophageal-treatment": {
    "cohorts": [
      {
        "id": "p636-lu",
        "n": 659,
        "description": "First-line treatment of unresectable locally advanced, recurrent or metastatic oesophageal squamous cell carcinoma in ORIENT-15",
        "trial": "orient-15"
      },
      {
        "id": "p636-high",
        "n": 381,
        "description": "PD-L1 combined positive score of at least 10",
        "trial": "orient-15",
        "containedIn": "p636-lu"
      },
      {
        "id": "p636-cps-low",
        "n": 278,
        "description": "PD-L1 CPS below 10",
        "trial": "orient-15",
        "containedIn": "p636-lu"
      },
      {
        "id": "p636-tps-high",
        "n": 238,
        "description": "PD-L1 TPS at least 10%",
        "trial": "orient-15",
        "containedIn": "p636-lu"
      },
      {
        "id": "p636-tps-low",
        "n": 421,
        "description": "PD-L1 TPS below 10%",
        "trial": "orient-15",
        "containedIn": "p636-lu"
      },
      {
        "id": "p636-tp",
        "n": 616,
        "description": "Cisplatin with paclitaxel",
        "trial": "orient-15",
        "containedIn": "p636-lu"
      },
      {
        "id": "p636-cf",
        "n": 43,
        "description": "Cisplatin with fluorouracil",
        "trial": "orient-15",
        "containedIn": "p636-lu"
      },
      {
        "id": "p636-met",
        "n": 572,
        "description": "Metastatic disease",
        "trial": "orient-15",
        "containedIn": "p636-lu"
      },
      {
        "id": "p636-local",
        "n": 87,
        "description": "Locally advanced disease",
        "trial": "orient-15",
        "containedIn": "p636-lu"
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  }
},
  readings: [
  [
    "35440464-orr",
    "lu",
    "objective-response",
    "Investigators assessed response at the interim analysis. Most participants received cisplatin with paclitaxel.",
    "In ORIENT-15 for advanced oesophageal squamous cell cancer, investigators confirmed responses in 216 of 327 patients on first-line sintilimab plus chemotherapy versus 151 of 332 on placebo plus chemotherapy."
  ],
  [
    "35440464-high-orr",
    "high",
    "objective-response",
    "This interim analysis covers a group within the trial and cannot establish a difference between score groups.",
    "In ORIENT-15 for advanced oesophageal squamous cell cancer with a PD-L1 combined positive score of at least 10, investigators confirmed responses in 127 of 188 patients on first-line sintilimab plus chemotherapy versus 94 of 193 on placebo plus chemotherapy."
  ],
  [
    "35397772-os",
    "pu",
    "overall-survival",
    "The double-blind phase stopped early. The later survival analysis included additional patients and allowed placebo recipients to switch to enzalutamide.",
    "In PREVAIL Asia, men with metastatic castration-resistant prostate cancer before chemotherapy received enzalutamide or placebo. At the later analysis the hazard ratio for death was 0.70 (95% CI 0.51 to 0.95)."
  ],
  [
    "35397772-rpfs",
    "pu",
    "radiographic-progression-free-survival",
    "The double-blind phase stopped early. The later survival analysis included additional patients and allowed placebo recipients to switch to enzalutamide. This was a secondary endpoint.",
    "In PREVAIL Asia, men with metastatic castration-resistant prostate cancer before chemotherapy received enzalutamide or placebo. The hazard ratio for progression on scans or death was 0.31 (95% CI 0.20 to 0.46)."
  ],
  [
    "35421228-orr",
    "hcc",
    "objective-response",
    "This small open-label cohort had no comparison arm. It cannot show how pembrolizumab compares with another treatment.",
    "In KEYNOTE-224, patients with advanced liver cancer received pembrolizumab as their first systemic treatment. Central review found a partial response in 8 of 51 patients."
  ],
  [
    "35421228-os",
    "hcc",
    "overall-survival",
    "This small open-label cohort had no comparison arm. It cannot show how pembrolizumab compares with another treatment.",
    "In KEYNOTE-224, patients with advanced liver cancer received pembrolizumab as their first systemic treatment. Median overall survival was 17 months (95% CI 8 to 23)."
  ],
  [
    "35421228-pfs",
    "hcc",
    "progression-free-survival",
    "This small open-label cohort had no comparison arm. It cannot show how pembrolizumab compares with another treatment.",
    "In KEYNOTE-224, patients with advanced liver cancer received pembrolizumab as their first systemic treatment. Median progression-free survival was 4 months (95% CI 2 to 8)."
  ],
  [
    "35440464-os",
    "lu",
    "overall-survival",
    "This was an interim analysis. Most participants were enrolled in China and received cisplatin with paclitaxel. The smaller fluorouracil subgroup had wide confidence intervals.",
    "In ORIENT-15, patients with advanced oesophageal squamous cell cancer received first-line sintilimab or placebo with chemotherapy. The interim hazard ratio for death was 0.63 (95% CI 0.51 to 0.78)."
  ],
  [
    "35440464-pfs",
    "lu",
    "progression-free-survival",
    "This was an interim analysis. Most participants were enrolled in China and received cisplatin with paclitaxel. The smaller fluorouracil subgroup had wide confidence intervals.",
    "In ORIENT-15, patients with advanced oesophageal squamous cell cancer received first-line sintilimab or placebo with chemotherapy. The interim hazard ratio for progression or death was 0.56 (95% CI 0.46 to 0.68)."
  ],
  [
    "35440464-high-os",
    "high",
    "overall-survival",
    "This was an interim analysis. Most participants were enrolled in China and received cisplatin with paclitaxel. The smaller fluorouracil subgroup had wide confidence intervals. This group is part of the full trial population.",
    "In ORIENT-15, patients with advanced oesophageal squamous cell cancer received first-line sintilimab or placebo with chemotherapy. Among those with a PD-L1 combined positive score of at least 10, the interim hazard ratio for death was 0.64 (95% CI 0.48 to 0.85)."
  ],
  [
    "35440464-high-pfs",
    "high",
    "progression-free-survival",
    "This was an interim analysis. Most participants were enrolled in China and received cisplatin with paclitaxel. The smaller fluorouracil subgroup had wide confidence intervals. This group is part of the full trial population.",
    "In ORIENT-15, patients with advanced oesophageal squamous cell cancer received first-line sintilimab or placebo with chemotherapy. Among those with a PD-L1 combined positive score of at least 10, the interim hazard ratio for progression or death was 0.58 (95% CI 0.45 to 0.75)."
  ],
  [
    "35397772-any",
    "pu",
    "adverse-event",
    "The double-blind phase stopped early. The later survival analysis included additional patients and allowed placebo recipients to switch to enzalutamide. Safety counts are descriptive.",
    "In PREVAIL Asia, men with metastatic castration-resistant prostate cancer before chemotherapy received enzalutamide or placebo. 167 of 198 versus 153 of 190 patients had an adverse event."
  ],
  [
    "35397772-stop",
    "pu",
    "treatment-discontinuation",
    "The double-blind phase stopped early. The later survival analysis included additional patients and allowed placebo recipients to switch to enzalutamide. Safety counts are descriptive.",
    "In PREVAIL Asia, men with metastatic castration-resistant prostate cancer before chemotherapy received enzalutamide or placebo. 26 of 198 versus 34 of 190 patients stopped a study drug because of adverse events."
  ],
  [
    "35397772-related",
    "pu",
    "adverse-event",
    "The double-blind phase stopped early. The later survival analysis included additional patients and allowed placebo recipients to switch to enzalutamide. Safety counts are descriptive.",
    "In PREVAIL Asia, men with metastatic castration-resistant prostate cancer before chemotherapy received enzalutamide or placebo. 85 of 198 versus 54 of 190 patients had drug-related adverse events."
  ],
  [
    "35397772-related-stop",
    "pu",
    "treatment-discontinuation",
    "The double-blind phase stopped early. The later survival analysis included additional patients and allowed placebo recipients to switch to enzalutamide. Safety counts are descriptive.",
    "In PREVAIL Asia, men with metastatic castration-resistant prostate cancer before chemotherapy received enzalutamide or placebo. 6 of 198 versus 7 of 190 patients stopped treatment because of treatment-related adverse events."
  ],
  [
    "35397772-severe",
    "pu",
    "adverse-event",
    "The double-blind phase stopped early. The later survival analysis included additional patients and allowed placebo recipients to switch to enzalutamide. Safety counts are descriptive.",
    "In PREVAIL Asia, men with metastatic castration-resistant prostate cancer before chemotherapy received enzalutamide or placebo. 49 of 198 versus 56 of 190 patients had grade three or higher adverse events."
  ],
  [
    "35397772-serious",
    "pu",
    "adverse-event",
    "The double-blind phase stopped early. The later survival analysis included additional patients and allowed placebo recipients to switch to enzalutamide. Safety counts are descriptive.",
    "In PREVAIL Asia, men with metastatic castration-resistant prostate cancer before chemotherapy received enzalutamide or placebo. 34 of 198 versus 47 of 190 patients had serious adverse events."
  ],
  [
    "35397772-serious-related",
    "pu",
    "adverse-event",
    "The double-blind phase stopped early. The later survival analysis included additional patients and allowed placebo recipients to switch to enzalutamide. Safety counts are descriptive.",
    "In PREVAIL Asia, men with metastatic castration-resistant prostate cancer before chemotherapy received enzalutamide or placebo. 7 of 198 versus 6 of 190 patients had serious drug-related adverse events."
  ],
  [
    "35397772-sae-stop",
    "pu",
    "treatment-discontinuation",
    "The double-blind phase stopped early. The later survival analysis included additional patients and allowed placebo recipients to switch to enzalutamide. Safety counts are descriptive.",
    "In PREVAIL Asia, men with metastatic castration-resistant prostate cancer before chemotherapy received enzalutamide or placebo. 10 of 198 versus 17 of 190 patients stopped a study drug because of serious adverse events."
  ],
  [
    "35397772-fatal",
    "pu",
    "adverse-event",
    "The double-blind phase stopped early. The later survival analysis included additional patients and allowed placebo recipients to switch to enzalutamide. Safety counts are descriptive.",
    "In PREVAIL Asia, men with metastatic castration-resistant prostate cancer before chemotherapy received enzalutamide or placebo. 7 of 198 versus 6 of 190 patients had serious adverse events leading to death."
  ],
  [
    "35397772-late-stop",
    "pu",
    "treatment-discontinuation",
    "The double-blind phase stopped early. The later survival analysis included additional patients and allowed placebo recipients to switch to enzalutamide. Safety counts are descriptive. The crossover column is separate and time on treatment differed.",
    "In PREVAIL Asia, men with metastatic castration-resistant prostate cancer before chemotherapy received enzalutamide or placebo. At the later analysis, 49 of 202 versus 42 of 193 patients stopped a study drug because of adverse events."
  ],
  [
    "35397772-late-severe",
    "pu",
    "adverse-event",
    "The double-blind phase stopped early. The later survival analysis included additional patients and allowed placebo recipients to switch to enzalutamide. Safety counts are descriptive. The crossover column is separate and time on treatment differed.",
    "In PREVAIL Asia, men with metastatic castration-resistant prostate cancer before chemotherapy received enzalutamide or placebo. At the later analysis, 97 of 202 versus 66 of 193 patients had grade three or higher adverse events."
  ],
  [
    "35397772-late-fatal",
    "pu",
    "adverse-event",
    "The double-blind phase stopped early. The later survival analysis included additional patients and allowed placebo recipients to switch to enzalutamide. Safety counts are descriptive. The crossover column is separate and time on treatment differed.",
    "In PREVAIL Asia, men with metastatic castration-resistant prostate cancer before chemotherapy received enzalutamide or placebo. At the later analysis, 24 of 202 versus 7 of 193 patients had serious adverse events leading to death."
  ],
  [
    "35421228-any",
    "hcc",
    "adverse-event",
    "This small open-label cohort had no comparison arm. It cannot show how pembrolizumab compares with another treatment. Safety counts are descriptive.",
    "In KEYNOTE-224, patients with advanced liver cancer received pembrolizumab as their first systemic treatment. 49 of 51 patients had treatment-emergent adverse events."
  ],
  [
    "35421228-related",
    "hcc",
    "adverse-event",
    "This small open-label cohort had no comparison arm. It cannot show how pembrolizumab compares with another treatment. Safety counts are descriptive.",
    "In KEYNOTE-224, patients with advanced liver cancer received pembrolizumab as their first systemic treatment. 28 of 51 patients had treatment-related adverse events."
  ],
  [
    "35421228-stop",
    "hcc",
    "treatment-discontinuation",
    "This small open-label cohort had no comparison arm. It cannot show how pembrolizumab compares with another treatment. Safety counts are descriptive.",
    "In KEYNOTE-224, patients with advanced liver cancer received pembrolizumab as their first systemic treatment. 3 of 51 patients stopped treatment because of treatment-related adverse events."
  ],
  [
    "35421228-severe",
    "hcc",
    "adverse-event",
    "This small open-label cohort had no comparison arm. It cannot show how pembrolizumab compares with another treatment. Safety counts are descriptive.",
    "In KEYNOTE-224, patients with advanced liver cancer received pembrolizumab as their first systemic treatment. 8 of 51 patients had grade three or higher treatment-related adverse events."
  ],
  [
    "35421228-fatal",
    "hcc",
    "adverse-event",
    "This small open-label cohort had no comparison arm. It cannot show how pembrolizumab compares with another treatment. Safety counts are descriptive.",
    "In KEYNOTE-224, patients with advanced liver cancer received pembrolizumab as their first systemic treatment. 1 of 51 patients died of treatment-related myocarditis."
  ],
  [
    "35421228-immune",
    "hcc",
    "adverse-event",
    "This small open-label cohort had no comparison arm. It cannot show how pembrolizumab compares with another treatment. Safety counts are descriptive.",
    "In KEYNOTE-224, patients with advanced liver cancer received pembrolizumab as their first systemic treatment. 12 of 51 patients had immune-mediated adverse events or infusion reactions."
  ],
  [
    "35421228-all-stop",
    "hcc",
    "treatment-discontinuation",
    "This small open-label cohort had no comparison arm. It cannot show how pembrolizumab compares with another treatment. Safety counts are descriptive.",
    "In KEYNOTE-224, patients with advanced liver cancer received pembrolizumab as their first systemic treatment. 8 of 51 patients stopped treatment because of adverse events."
  ],
  [
    "35421228-teae",
    "hcc",
    "adverse-event",
    "This small open-label cohort had no comparison arm. It cannot show how pembrolizumab compares with another treatment. Safety counts are descriptive.",
    "In KEYNOTE-224, patients with advanced liver cancer received pembrolizumab as their first systemic treatment. 32 of 51 patients had grade three or higher treatment-emergent adverse events."
  ],
  [
    "35421228-sae",
    "hcc",
    "adverse-event",
    "This small open-label cohort had no comparison arm. It cannot show how pembrolizumab compares with another treatment. Safety counts are descriptive.",
    "In KEYNOTE-224, patients with advanced liver cancer received pembrolizumab as their first systemic treatment. 21 of 51 patients had serious adverse events."
  ],
  [
    "35440464-related",
    "lu",
    "adverse-event",
    "This was an interim analysis. Most participants were enrolled in China and received cisplatin with paclitaxel. The smaller fluorouracil subgroup had wide confidence intervals. Safety counts are descriptive.",
    "In ORIENT-15, patients with advanced oesophageal squamous cell cancer received first-line sintilimab or placebo with chemotherapy. 321 of 327 versus 326 of 332 patients had treatment-related adverse events."
  ],
  [
    "35440464-severe",
    "lu",
    "adverse-event",
    "This was an interim analysis. Most participants were enrolled in China and received cisplatin with paclitaxel. The smaller fluorouracil subgroup had wide confidence intervals. Safety counts are descriptive.",
    "In ORIENT-15, patients with advanced oesophageal squamous cell cancer received first-line sintilimab or placebo with chemotherapy. 196 of 327 versus 181 of 332 patients had grade three or higher treatment-related adverse events."
  ],
  [
    "35440464-serious",
    "lu",
    "adverse-event",
    "This was an interim analysis. Most participants were enrolled in China and received cisplatin with paclitaxel. The smaller fluorouracil subgroup had wide confidence intervals. Safety counts are descriptive.",
    "In ORIENT-15, patients with advanced oesophageal squamous cell cancer received first-line sintilimab or placebo with chemotherapy. 90 of 327 versus 68 of 332 patients had serious treatment-related adverse events."
  ],
  [
    "35440464-stop",
    "lu",
    "treatment-discontinuation",
    "This was an interim analysis. Most participants were enrolled in China and received cisplatin with paclitaxel. The smaller fluorouracil subgroup had wide confidence intervals. Safety counts are descriptive.",
    "In ORIENT-15, patients with advanced oesophageal squamous cell cancer received first-line sintilimab or placebo with chemotherapy. 68 of 327 versus 41 of 332 patients stopped treatment because of treatment-related adverse events."
  ],
  [
    "35440464-fatal",
    "lu",
    "adverse-event",
    "This was an interim analysis. Most participants were enrolled in China and received cisplatin with paclitaxel. The smaller fluorouracil subgroup had wide confidence intervals. Safety counts are descriptive.",
    "In ORIENT-15, patients with advanced oesophageal squamous cell cancer received first-line sintilimab or placebo with chemotherapy. 9 of 327 versus 6 of 332 patients had fatal treatment-related adverse events."
  ],
  [
    "35440464-immune",
    "lu",
    "adverse-event",
    "This was an interim analysis. Most participants were enrolled in China and received cisplatin with paclitaxel. The smaller fluorouracil subgroup had wide confidence intervals. Safety counts are descriptive.",
    "In ORIENT-15, patients with advanced oesophageal squamous cell cancer received first-line sintilimab or placebo with chemotherapy. 155 of 327 versus 81 of 332 patients had immune-related adverse events."
  ],
  [
    "35440464-severe-immune",
    "lu",
    "adverse-event",
    "This was an interim analysis. Most participants were enrolled in China and received cisplatin with paclitaxel. The smaller fluorouracil subgroup had wide confidence intervals. Safety counts are descriptive.",
    "In ORIENT-15, patients with advanced oesophageal squamous cell cancer received first-line sintilimab or placebo with chemotherapy. 33 of 327 versus 8 of 332 patients had grade three or higher immune-related adverse events."
  ],
  [
    "35440464-all-stop",
    "lu",
    "treatment-discontinuation",
    "This was an interim analysis. Most participants were enrolled in China and received cisplatin with paclitaxel. The smaller fluorouracil subgroup had wide confidence intervals. Safety counts are descriptive.",
    "In ORIENT-15, patients with advanced oesophageal squamous cell cancer received first-line sintilimab or placebo with chemotherapy. 78 of 327 versus 52 of 332 patients stopped a study drug because of adverse events."
  ],
  [
    "35440464-teae",
    "lu",
    "adverse-event",
    "This was an interim analysis. Most participants were enrolled in China and received cisplatin with paclitaxel. The smaller fluorouracil subgroup had wide confidence intervals. Safety counts are descriptive.",
    "In ORIENT-15, patients with advanced oesophageal squamous cell cancer received first-line sintilimab or placebo with chemotherapy. 221 of 327 versus 219 of 332 patients had grade three or higher treatment-emergent adverse events."
  ],
  [
    "35440464-sae",
    "lu",
    "adverse-event",
    "This was an interim analysis. Most participants were enrolled in China and received cisplatin with paclitaxel. The smaller fluorouracil subgroup had wide confidence intervals. Safety counts are descriptive.",
    "In ORIENT-15, patients with advanced oesophageal squamous cell cancer received first-line sintilimab or placebo with chemotherapy. 125 of 327 versus 102 of 332 patients had serious adverse events."
  ]
],
  rules: {
    applicability: r => {
      const notes: Record<string, string> = {};
      if (r.subgroup) notes.subgroup = "This analysis covers the higher combined positive score group within the trial. It cannot establish whether benefit differs by score.";
      if (r.maturity?.final === false) notes.immature = "This interim survival estimate could change with more follow-up.";
      return notes;
    },
    kind: r => r.endpointType === "safety" ? "safety" : r.groupBasis === "single-group" || r.subgroup ? "rate" : "effect",
    inference: r => r.groupBasis === "single-group" ? "single-arm" : r.endpointType === "safety" ? "rate-description" : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
    uncontrolled: { when: r => r.groupBasis === "single-group", note: "All participants received pembrolizumab." },
  },
});
