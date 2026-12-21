import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Diffuse Large B-Cell Lymphoma (DLBCL) by Treatment Line.
 * Covers first-line POLARIX vs R-CHOP, second-line CAR T-cell trials, and CD20xCD3 bispecific antibodies.
 */
export const report: DecisionReportNarrative = {
  decisionId: "dlbcl-treatment-decision",
  questionTitle: "Which DLBCL therapy fits first-line, early-relapse second-line, or later-line disease?",
  lede: {
    text: "Treatment choices in diffuse large B-cell lymphoma shift sharply by line, relapse timing, and transplant eligibility: polatuzumab vedotin plus R-CHP improves 5-year progression-free survival over R-CHOP without a proven survival gap, two CD19 CAR T-cell trials beat salvage transplant in early relapse, and CD20xCD3 bispecifics serve transplant-ineligible or third-line settings.",
    claims: ["dlbcl-polarix-pfs", "dlbcl-polarix-os", "dlbcl-second-line-car-t-class-efs", "dlbcl-starglo-os"],
  },
  optionGroups: [
    {
      id: "first-line-therapy",
      label: "First-line systemic therapy (IPI 2–5)",
      summary: "Weighing 5-year progression-free survival with polatuzumab vedotin plus R-CHP against R-CHOP's equivalent overall survival.",
      options: ["dlbcl-pola-r-chp", "dlbcl-r-chop"],
    },
    {
      id: "second-line-early-relapse",
      label: "Second-line early relapse or refractory disease (CAR T vs transplant)",
      summary: "Three separate randomized trials tested individual CD19 CAR T-cell products against salvage chemoimmunotherapy and autologous transplant.",
      options: [
        "dlbcl-axi-cel-second-line",
        "dlbcl-liso-cel-second-line",
        "dlbcl-tisa-cel-second-line",
        "dlbcl-salvage-transplant",
      ],
    },
    {
      id: "bispecific-relapsed",
      label: "CD20xCD3 bispecific antibodies (transplant-ineligible or 3L+)",
      summary: "Randomized STARGLO evidence for glofitamab plus GemOx when transplant is not an option, plus single-arm third-line and post-CAR T bispecific cohorts.",
      options: [
        "dlbcl-glofit-gemox",
        "dlbcl-epcoritamab-third-line",
        "dlbcl-glofitamab-third-line",
        "dlbcl-bispecific-after-car-t-failure",
      ],
    },
  ],
  comparabilityHeadline: "No randomized trial compares CAR T products against each other or against bispecific antibodies; each regimen was tested in its own setting and trial.",
  comparabilityNarrative: {
    text: "POLARIX compared polatuzumab vedotin plus R-CHP directly with R-CHOP in untreated intermediate- or high-risk disease without cell-of-origin stratification. In early-relapsing second-line disease, ZUMA-7, TRANSFORM, and BELINDA each tested a different CAR T product against salvage chemoimmunotherapy and transplant in distinct populations, with no randomized comparison between axi-cel and liso-cel. No randomized trial compares CAR T-cell therapy against a CD20xCD3 bispecific antibody or establishes post-CAR T treatment.",
    claims: [
      "dlbcl-no-polatuzumab-cell-of-origin-trial",
      "dlbcl-no-axi-cel-vs-liso-cel-randomized",
      "dlbcl-no-car-t-vs-bispecific-randomized",
      "dlbcl-no-randomized-trial-after-car-t-failure",
    ],
  },
  options: {
    "dlbcl-pola-r-chp": {
      shortName: "Polatuzumab vedotin + R-CHP",
      studyLabel: "POLARIX",
      comparisonLabel: "vs R-CHOP",
      cardSummary: {
        text: "Improved 5-year progression-free survival over R-CHOP (64.9% vs 59.1%, HR 0.77) in untreated IPI 2–5 disease, with no statistically significant 2-year or 5-year overall survival difference (0.85 at 5 years).",
        claims: ["dlbcl-polarix-pfs", "dlbcl-polarix-os"],
      },
      detailNarrative: {
        text: "Replacing vincristine with polatuzumab vedotin reduced progression, relapse, or death at 5 years in POLARIX, with a larger exploratory signal in activated B-cell disease by gene-expression profiling (PFS HR 0.38; OS HR 0.49). However, no randomized trial has stratified by cell of origin, overall survival did not differ significantly, and double-hit or triple-hit outcomes remain unresolved.",
        claims: [
          "dlbcl-polarix-pfs",
          "dlbcl-polarix-os",
          "dlbcl-polarix-abc-subgroup",
          "dlbcl-polarix-double-hit-unresolved",
          "dlbcl-no-polatuzumab-cell-of-origin-trial",
        ],
      },
      watchFor: {
        text: "No significant overall survival difference at 2 or 5 years, and double-hit/triple-hit subgroup intervals cross no effect.",
        claims: ["dlbcl-polarix-os", "dlbcl-polarix-double-hit-unresolved"],
      },
    },
    "dlbcl-r-chop": {
      shortName: "R-CHOP (standard first-line)",
      studyLabel: "POLARIX control arm",
      comparisonLabel: "vs Polatuzumab + R-CHP",
      cardSummary: {
        text: "Showed no statistically significant overall survival deficit against polatuzumab vedotin plus R-CHP at 2 years (hazard ratio for death 0.94) or 5 years (0.85), despite lower 5-year progression-free survival (59.1% vs 64.9%).",
        claims: ["dlbcl-polarix-os", "dlbcl-polarix-pfs"],
      },
      detailNarrative: {
        text: "R-CHOP remains a direct benchmark in untreated DLBCL: although polatuzumab vedotin plus R-CHP reduced early progression or relapse in POLARIX, overall survival at 2 and 5 years did not differ significantly between the two regimens.",
        claims: ["dlbcl-polarix-os", "dlbcl-polarix-pfs"],
      },
    },
    "dlbcl-axi-cel-second-line": {
      shortName: "Axicabtagene ciloleucel (2L CAR T)",
      studyLabel: "ZUMA-7",
      comparisonLabel: "vs Salvage chemo + auto-transplant",
      cardSummary: {
        text: "Lengthened event-free survival (median 8.3 vs 2.0 months, HR 0.40) and 4-year overall survival (54.6% vs 46.0%, HR 0.73) in primary refractory or early-relapsing DLBCL.",
        claims: ["dlbcl-zuma7-efs", "dlbcl-zuma7-os"],
      },
      detailNarrative: {
        text: "In ZUMA-7, axicabtagene ciloleucel improved both 24-month event-free survival (41% vs 16%) and 4-year overall survival over salvage chemoimmunotherapy with autologous transplant, even though many control patients received later CAR T-cell therapy. No randomized trial directly compares axi-cel against liso-cel.",
        claims: ["dlbcl-zuma7-efs", "dlbcl-zuma7-os", "dlbcl-no-axi-cel-vs-liso-cel-randomized"],
      },
      watchFor: {
        text: "Grade 3 or higher cytokine release syndrome occurred in 6% and grade 3 or higher neurologic events in 21% of patients in ZUMA-7.",
        claims: ["dlbcl-car-t-second-line-toxicity"],
      },
    },
    "dlbcl-liso-cel-second-line": {
      shortName: "Lisocabtagene maraleucel (2L CAR T)",
      studyLabel: "TRANSFORM",
      comparisonLabel: "vs Salvage chemo + auto-transplant",
      cardSummary: {
        text: "Lengthened event-free survival (median 29.5 vs 2.4 months, HR 0.375) in transplant-eligible early relapse, with 1% grade 3 CRS and 4% grade 3 neurologic events; unadjusted OS was not statistically significant (66% crossover).",
        claims: ["dlbcl-transform-efs", "dlbcl-transform-os", "dlbcl-car-t-second-line-toxicity"],
      },
      detailNarrative: {
        text: "TRANSFORM demonstrated markedly longer event-free survival for lisocabtagene maraleucel versus salvage chemoimmunotherapy and transplant. Unadjusted 36-month overall survival (63% vs 52%, HR 0.757) was not statistically significant in a trial where 66% of control patients crossed over to liso-cel (crossover-adjusted hazard ratio 0.566), and no head-to-head trial compares liso-cel against axi-cel.",
        claims: ["dlbcl-transform-efs", "dlbcl-transform-os", "dlbcl-no-axi-cel-vs-liso-cel-randomized"],
      },
      watchFor: {
        text: "Unadjusted overall survival did not reach statistical significance amid 66% control-arm crossover, and toxicity differences vs axi-cel come from separate trials.",
        claims: ["dlbcl-transform-os", "dlbcl-car-t-second-line-toxicity"],
      },
    },
    "dlbcl-tisa-cel-second-line": {
      shortName: "Tisagenlecleucel (2L CAR T)",
      studyLabel: "BELINDA",
      comparisonLabel: "vs Salvage chemo + auto-transplant",
      cardSummary: {
        text: "Did not lengthen event-free survival versus salvage chemotherapy and transplant in BELINDA (median 3.0 months in both arms, HR 1.07), with higher progression at week 6 (25.9% vs 13.8%).",
        claims: ["dlbcl-belinda-efs", "dlbcl-belinda-early-progression"],
      },
      detailNarrative: {
        text: "Unlike ZUMA-7 and TRANSFORM, BELINDA showed no event-free survival gain for tisagenlecleucel over salvage chemoimmunotherapy and autologous transplant, with a 52-day median wait from leukapheresis to infusion and more early progression at week 6.",
        claims: ["dlbcl-belinda-efs", "dlbcl-belinda-early-progression", "dlbcl-second-line-car-t-class-efs"],
      },
      watchFor: {
        text: "Median manufacturing wait was 52 days and 25.9% progressed by week 6 compared with 13.8% on standard care.",
        claims: ["dlbcl-belinda-early-progression"],
      },
    },
    "dlbcl-salvage-transplant": {
      shortName: "Salvage chemo + autologous transplant",
      studyLabel: "ZUMA-7, TRANSFORM & BELINDA",
      comparisonLabel: "Control arm vs 2L CAR T products",
      cardSummary: {
        text: "Matched tisagenlecleucel in BELINDA (HR 1.07) but had shorter event-free survival than both axi-cel (HR 0.40) and liso-cel (HR 0.375) in early-relapsing transplant-eligible DLBCL.",
        claims: ["dlbcl-belinda-efs", "dlbcl-second-line-car-t-class-efs", "dlbcl-transform-efs"],
      },
      detailNarrative: {
        text: "Salvage chemoimmunotherapy followed by autologous stem-cell transplant served as the randomized comparator across all three second-line CAR T trials, showing inferior event-free survival to axi-cel and liso-cel while matching tisagenlecleucel.",
        claims: ["dlbcl-belinda-efs", "dlbcl-second-line-car-t-class-efs"],
      },
    },
    "dlbcl-glofit-gemox": {
      shortName: "Glofitamab + GemOx (non-transplant)",
      studyLabel: "STARGLO",
      comparisonLabel: "vs Rituximab + GemOx",
      cardSummary: {
        text: "Improved overall survival (median 25.5 vs 12.5 months; 3-year OS 47.1% vs 27.4%; primary HR 0.59) and complete responses (58.5% vs 25.3%) over R-GemOx in transplant-ineligible relapsed DLBCL.",
        claims: ["dlbcl-starglo-os", "dlbcl-starglo-progression-response"],
      },
      detailNarrative: {
        text: "In STARGLO for transplant-ineligible relapsed or refractory DLBCL, adding glofitamab to gemcitabine and oxaliplatin improved survival (primary HR 0.59; 3-year survival 47.1% vs 27.4%) and progression-free survival (HR 0.41), with a larger exploratory 3-year survival gap in second line (54.6% vs 30.8%) than third line or later (33.2% vs 21.8%). It has not been randomized against CAR T-cell therapy.",
        claims: [
          "dlbcl-starglo-os",
          "dlbcl-starglo-progression-response",
          "dlbcl-starglo-by-line",
          "dlbcl-starglo-early-failure-second-line",
          "dlbcl-no-car-t-vs-bispecific-randomized",
        ],
      },
      watchFor: {
        text: "Cytokine release syndrome occurred in 76 of 172 glofitamab-exposed patients, and fatal adverse events occurred in 8.9% vs 4.5% on R-GemOx.",
        claims: ["dlbcl-starglo-safety"],
      },
    },
    "dlbcl-epcoritamab-third-line": {
      shortName: "Epcoritamab monotherapy (3L+)",
      studyLabel: "EPCORE NHL-1",
      comparisonLabel: "Single-arm (no control arm)",
      cardSummary: {
        text: "Produced a 38.9% complete response rate by independent review (overall response 63.1%; median OS 18.5 months) in a single-arm trial after two or more prior lines.",
        claims: ["dlbcl-epcoritamab-single-arm"],
      },
      detailNarrative: {
        text: "Subcutaneous epcoritamab achieved 38.9% complete responses independently (41% investigator-assessed at 3 years) in EPCORE NHL-1 without a randomized comparator, and has not been directly tested against CAR T-cell therapy or other third-line options.",
        claims: [
          "dlbcl-epcoritamab-single-arm",
          "dlbcl-no-car-t-vs-bispecific-randomized",
          "dlbcl-no-randomized-trial-after-car-t-failure",
        ],
      },
      watchFor: {
        text: "Cytokine release syndrome occurred in 49.7% (grade 3 in 2.5%) and ICANS in 6.4% with one fatal event in EPCORE NHL-1.",
        claims: ["dlbcl-bispecific-cytokine-release"],
      },
    },
    "dlbcl-glofitamab-third-line": {
      shortName: "Fixed-duration glofitamab (3L+)",
      studyLabel: "NP30179 (NCT03075696)",
      comparisonLabel: "Single-arm (no control arm)",
      cardSummary: {
        text: "Achieved a 39% complete response rate and 37% 12-month progression-free survival in a single-arm trial after two or more prior lines, with cytokine release syndrome in 63% (grade 3+ in 4%).",
        claims: ["dlbcl-glofitamab-single-arm", "dlbcl-bispecific-cytokine-release"],
      },
      detailNarrative: {
        text: "Fixed-duration intravenous glofitamab produced a 39% complete response rate in NP30179 without a randomized control arm; randomized comparisons against CAR T-cell therapy or post-CAR T alternatives have not been reported.",
        claims: [
          "dlbcl-glofitamab-single-arm",
          "dlbcl-no-car-t-vs-bispecific-randomized",
          "dlbcl-no-randomized-trial-after-car-t-failure",
        ],
      },
      watchFor: {
        text: "Cytokine release syndrome occurred in 63% of patients (grade 3 or higher in 4%) in NP30179.",
        claims: ["dlbcl-bispecific-cytokine-release"],
      },
    },
    "dlbcl-bispecific-after-car-t-failure": {
      shortName: "CD20xCD3 bispecific after CAR T failure",
      studyLabel: "EPCORE NHL-1 & NP30179 subgroups",
      comparisonLabel: "Single-arm subgroups (no control arm)",
      cardSummary: {
        text: "Complete response followed epcoritamab in 34.4% (overall response 54.1%) and glofitamab in 35% of patients after CAR T failure in single-arm trial subgroups; no randomized post-CAR T trial has reported.",
        claims: ["dlbcl-bispecific-after-car-t", "dlbcl-no-randomized-trial-after-car-t-failure"],
      },
      detailNarrative: {
        text: "Once CD19 CAR T-cell therapy has failed, both epcoritamab and glofitamab showed complete response rates around one-third in subgroups of single-arm trials, with no reported randomized comparison against any alternative therapy.",
        claims: [
          "dlbcl-bispecific-after-car-t",
          "dlbcl-bispecific-versus-car-t-indirect",
          "dlbcl-no-randomized-trial-after-car-t-failure",
        ],
      },
    },
  },
  visitPrompt: "“Given my treatment line, how quickly my lymphoma relapsed, my transplant eligibility, and any prior CAR T-cell therapy, which randomized or single-arm option fits best—and how do we manage cytokine release or neurologic risks?”",
  reviewedOn: "2026-12-20",
};
