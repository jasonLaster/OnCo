import batch from "../paper-results-fulltext-pool559-trials-2026-12-19.json";
import {
  DEFAULT_RULES,
  definePool,
  descriptiveAnalysis,
  type PoolDesign,
  type SliceAdditions,
} from "./ingestion-pool";

const ascemblPop = {
  cancer: "cml-chronic-phase",
  cmlSetting: ["resistant-or-intolerant-after-multiple"],
  cmlMutation: ["neither"],
} as const;

const empowerHighPop = {
  cancer: "nsclc",
  clinicalStage: ["III", "IV"],
  phase: ["metastatic-first-line"],
  driverAlteration: ["no-egfr-alk"],
  pdl1TumourCells: ["50-or-more"],
} as const;

const empowerIttPop = {
  cancer: "nsclc",
  clinicalStage: ["III", "IV"],
  phase: ["metastatic-first-line"],
  driverAlteration: ["no-egfr-alk"],
} as const;

const sophiaPop = {
  cancer: "breast-cancer",
  receptorStatus: ["her2-positive"],
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
} as const;

const kn177Pop = {
  cancer: "colorectal",
  phase: ["metastatic-first-line"],
  mismatchRepair: ["deficient"],
  checkpointEligibility: ["eligible"],
} as const;

const designs = {
  ascemblJp: {
    slice: "cml-treatment",
    population: ascemblPop,
    intervention: ["asciminib"],
    comparator: ["bosutinib"],
    comparatorKind: "active",
    regimen: "Asciminib 40 mg twice daily versus bosutinib 500 mg once daily (Japanese subgroup)",
  },
  empowerHigh: {
    slice: "metastatic-nsclc",
    population: empowerHighPop,
    intervention: ["cemiplimab"],
    comparator: [{ kind: "strategy", id: "platinum-doublet-chemotherapy" }],
    comparatorKind: "active",
    regimen: "First-line cemiplimab 350 mg every 3 weeks versus platinum-doublet chemotherapy",
  },
  empowerItt: {
    slice: "metastatic-nsclc",
    population: empowerIttPop,
    intervention: ["cemiplimab"],
    comparator: [{ kind: "strategy", id: "platinum-doublet-chemotherapy" }],
    comparatorKind: "active",
    regimen: "First-line cemiplimab 350 mg every 3 weeks versus platinum-doublet chemotherapy (ITT population)",
  },
  sophia: {
    slice: "metastatic-her2",
    population: sophiaPop,
    intervention: ["margetuximab", { kind: "strategy", id: "investigator-choice-chemotherapy" }],
    comparator: ["trastuzumab", { kind: "strategy", id: "investigator-choice-chemotherapy" }],
    comparatorKind: "active",
    regimen: "Margetuximab plus investigator-choice chemotherapy versus trastuzumab plus investigator-choice chemotherapy",
  },
  kn177Asia: {
    slice: "metastatic-colorectal",
    population: kn177Pop,
    intervention: ["pembrolizumab"],
    comparator: [{ kind: "strategy", id: "chemotherapy-with-or-without-targeted-therapy" }],
    comparatorKind: "active",
    regimen: "First-line pembrolizumab 200 mg every 3 weeks versus chemotherapy with or without bevacizumab or cetuximab (Asian subgroup)",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  ascemblJp:
    "Descriptive regional subgroup of the open-label ASCEMBL trial with a very small sample and no statistical testing between arms; with only three patients assigned bosutinib (all with high baseline transcript levels and brief exposure), seeing no response in that arm says almost nothing about bosutinib efficacy.",
  ascemblJpSafety:
    "Descriptive regional subgroup of the open-label ASCEMBL trial with a very small sample and much shorter drug exposure on bosutinib than on asciminib; no comparative safety conclusion can be drawn.",
  empowerProPdl1:
    "Open-label design can bias patient-reported outcomes; analyses were prespecified secondary endpoints without power calculation or multiplicity adjustment (two-sided nominal p values), the paper says its main-model score differences stayed below the clinically meaningful threshold although the figure shows a larger difference for hair loss, some sensitivity-analysis differences were larger than that threshold, questionnaire completion remained high in both arms while few chemotherapy patients remained evaluable in later cycles, high crossover from chemotherapy to cemiplimab after progression may confound comparisons, and a later journal erratum corrected two confidence limits in the original figure.",
  empowerProItt:
    "Open-label design can bias patient-reported outcomes in all randomised patients (including those outside the verified high PD-L1 population); pattern-mixture sensitivity analyses were secondary endpoints with unadjusted nominal p values, high crossover from chemotherapy to cemiplimab after progression may confound comparisons, and a later journal erratum corrected two confidence limits in the original figure.",
  sophiaPrimary:
    "Open-label randomised trial where final overall survival was one of two sequential primary endpoints and was missed (confidence interval crosses no effect); the registry enrolment total also includes a separate non-randomised infusion substudy.",
  sophiaCd16a:
    "SOPHIA missed its final overall survival primary endpoint; CD16A genotype analyses were prespecified exploratory comparisons without alpha allocation, where homozygous low-affinity carriers had an upper confidence limit reaching no effect while homozygous high-affinity carriers showed an opposite survival estimate favouring trastuzumab with baseline prognostic imbalances.",
  sophiaSafety:
    "SOPHIA missed its final overall survival primary endpoint; counts are from the open-label safety population, and for discontinuations an appendix table distinguishes study discontinuation from combined antibody plus chemotherapy discontinuation.",
  kn177Asia:
    "Unplanned post hoc regional subgroup of a small fraction of KEYNOTE-177 participants without statistical power; both progression-free and overall survival hazard ratio intervals cross no effect, high effective crossover from chemotherapy to anti-PD-1 or anti-PD-L1 therapy and baseline arm imbalances occurred, survival curves crossed early, the paper reports time from randomisation to data cut-off rather than median survival follow-up, and the global KEYNOTE-177 trial did not reach statistical significance for final overall survival.",
  kn177AsiaSafety:
    "Unplanned post hoc regional subgroup of a small fraction of KEYNOTE-177 as-treated participants without statistical power; treatment exposure was longer on pembrolizumab than on chemotherapy, and the global KEYNOTE-177 trial did not reach statistical significance for final overall survival.",
} as const;

const additions = {
  "cml-treatment": {
    cohorts: [
      {
        id: "p559-ascembl-jp",
        trial: "cml-ascembl",
        description: "ASCEMBL Japanese subgroup: chronic-phase CML after at least two TKIs (asciminib n = 13, bosutinib n = 3)",
        n: 16,
        containedIn: "cml-ascembl",
      },
      {
        id: "p559-ascembl-jp-no-ccyr",
        trial: "cml-ascembl",
        description: "ASCEMBL Japanese subgroup without complete cytogenetic response at baseline (asciminib n = 8, bosutinib n = 2)",
        n: 10,
        containedIn: "p559-ascembl-jp",
      },
      {
        id: "p559-ascembl-jp-mmr",
        trial: "cml-ascembl",
        description: "ASCEMBL Japanese patients assigned asciminib who achieved major molecular response",
        n: 4,
        containedIn: "p559-ascembl-jp",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-nsclc": {
    cohorts: [
      {
        id: "p559-empower-itt",
        trial: "empower-lung-1",
        description: "EMPOWER-Lung 1 intention-to-treat population at the 1 March 2020 PRO cut-off (cemiplimab n = 356, chemotherapy n = 354)",
        n: 710,
        containedIn: "p477-empower",
      },
      {
        id: "p559-empower-pdl1-50",
        trial: "empower-lung-1",
        description: "EMPOWER-Lung 1 prespecified PD-L1 >= 50% population with valid assay controls at the 1 March 2020 PRO cut-off (cemiplimab n = 283, chemotherapy n = 280)",
        n: 563,
        containedIn: "p559-empower-itt",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-her2": {
    cohorts: [
      {
        id: "p559-sophia-itt",
        trial: "nct02492711",
        description: "SOPHIA intention-to-treat population: previously treated HER2-positive advanced breast cancer (margetuximab + chemotherapy n = 266, trastuzumab + chemotherapy n = 270)",
        n: 536,
      },
      {
        id: "p559-sophia-safety",
        trial: "nct02492711",
        description: "SOPHIA safety population (margetuximab + chemotherapy n = 264, trastuzumab + chemotherapy n = 266)",
        n: 530,
        containedIn: "p559-sophia-itt",
      },
      {
        id: "p559-sophia-f-carriers",
        trial: "nct02492711",
        description: "SOPHIA genotyped CD16A-158F allele carriers (158FF or 158FV)",
        n: 437,
        containedIn: "p559-sophia-itt",
      },
      {
        id: "p559-sophia-158ff",
        trial: "nct02492711",
        description: "SOPHIA genotyped CD16A-158FF homozygotes",
        n: 192,
        containedIn: "p559-sophia-f-carriers",
      },
      {
        id: "p559-sophia-158fv",
        trial: "nct02492711",
        description: "SOPHIA genotyped CD16A-158FV heterozygotes",
        n: 245,
        containedIn: "p559-sophia-f-carriers",
      },
      {
        id: "p559-sophia-158vv",
        trial: "nct02492711",
        description: "SOPHIA genotyped CD16A-158VV homozygotes",
        n: 69,
        containedIn: "p559-sophia-itt",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-colorectal": {
    cohorts: [
      {
        id: "p559-kn177-asia-itt",
        trial: "keynote-177",
        description: "KEYNOTE-177 post hoc Asian subgroup intention-to-treat population (pembrolizumab n = 22, chemotherapy n = 26)",
        n: 48,
        containedIn: "mcrc-kn",
      },
      {
        id: "p559-kn177-asia-safety",
        trial: "keynote-177",
        description: "KEYNOTE-177 post hoc Asian subgroup as-treated safety population (pembrolizumab n = 22, chemotherapy n = 25)",
        n: 47,
        containedIn: "p559-kn177-asia-itt",
      },
      {
        id: "p559-kn177-asia-resp",
        trial: "keynote-177",
        description: "KEYNOTE-177 post hoc Asian subgroup with confirmed objective response (pembrolizumab n = 11, chemotherapy n = 12)",
        n: 23,
        containedIn: "p559-kn177-asia-itt",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

export const pool559 = definePool({
  pool: 559,
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    ...DEFAULT_RULES,
    kind: (r) =>
      r.endpointType === "safety" ? "safety" : descriptiveAnalysis(r) ? "rate" : "effect",
  },
  readings: [
    // --- 36168187: ASCEMBL Japanese subgroup (descriptive rates, counts with every %, no treatment comparison) ---
    [
      "36168187-mmr-w24",
      "ascemblJp",
      "objective-response",
      "ascemblJp",
      "In the ASCEMBL Japanese subgroup of 16 people with chronic-phase CML after prior kinase inhibitors, week 24 major molecular response occurred in 4 of 13 (30.8%; 95% CI 9.09 to 61.43) assigned asciminib and 0 of 3 (0%) assigned bosutinib; with only 3 patients on bosutinib, zero responses say almost nothing about bosutinib.",
    ],
    [
      "36168187-bcr-abl-1pct-w24",
      "ascemblJp",
      "objective-response",
      "ascemblJp",
      "In the ASCEMBL Japanese subgroup with chronic-phase CML after prior kinase inhibitors, BCR::ABL1 at or below 1% at week 24 occurred in 8 of 13 (61.5%) assigned asciminib and 0 of 3 (0%) assigned bosutinib; with only 3 patients on bosutinib, zero responses say almost nothing.",
    ],
    [
      "36168187-mr4-w24",
      "ascemblJp",
      "objective-response",
      "ascemblJp",
      "In the ASCEMBL Japanese subgroup with chronic-phase CML after prior kinase inhibitors, MR4 (BCR::ABL1 at or below 0.01%) at week 24 occurred in 1 of 13 (7.7%) assigned asciminib and 0 of 3 (0%) assigned bosutinib; with only 3 patients on bosutinib, zero responses say almost nothing.",
    ],
    [
      "36168187-mr45-w24",
      "ascemblJp",
      "objective-response",
      "ascemblJp",
      "In the ASCEMBL Japanese subgroup with chronic-phase CML after prior kinase inhibitors, MR4.5 (BCR::ABL1 at or below 0.0032%) at week 24 occurred in 1 of 13 (7.7%) assigned asciminib and 0 of 3 (0%) assigned bosutinib; with only 3 patients on bosutinib, zero responses say almost nothing.",
    ],
    [
      "36168187-ccyr-w24",
      "ascemblJp",
      "objective-response",
      "ascemblJp",
      "In the ASCEMBL Japanese subgroup without baseline complete cytogenetic response, week 24 complete cytogenetic response occurred in 4 of 8 (50.0%; 95% CI 15.70 to 84.30) assigned asciminib and 0 of 2 (0%) assigned bosutinib; with only 2 evaluable patients on bosutinib, zero responses say almost nothing.",
    ],
    [
      "36168187-ae-any",
      "ascemblJp",
      "adverse-event",
      "ascemblJpSafety",
      "In the ASCEMBL Japanese subgroup with chronic-phase CML, at least one adverse event of any grade occurred in 10 of 13 (76.9%) taking asciminib and 3 of 3 (100%) taking bosutinib.",
    ],
    [
      "36168187-ae-g3",
      "ascemblJp",
      "adverse-event",
      "ascemblJpSafety",
      "In the ASCEMBL Japanese subgroup with chronic-phase CML, grade 3 or higher adverse events occurred in 4 of 13 (30.8%) taking asciminib and 2 of 3 (66.7%) taking bosutinib.",
    ],
    [
      "36168187-trae-any",
      "ascemblJp",
      "adverse-event",
      "ascemblJpSafety",
      "In the ASCEMBL Japanese subgroup with chronic-phase CML, treatment-related adverse events of any grade occurred in 6 of 13 (46.2%) taking asciminib and 3 of 3 (100.0%) taking bosutinib.",
    ],
    [
      "36168187-sae",
      "ascemblJp",
      "adverse-event",
      "ascemblJpSafety",
      "In the ASCEMBL Japanese subgroup with chronic-phase CML, serious adverse events occurred in 0 of 13 (0%) taking asciminib and 2 of 3 (66.7%) taking bosutinib.",
    ],
    [
      "36168187-ae-discont",
      "ascemblJp",
      "treatment-discontinuation",
      "ascemblJpSafety",
      "In the ASCEMBL Japanese subgroup with chronic-phase CML, adverse events led to treatment discontinuation in 1 of 13 (7.7%) taking asciminib and 2 of 3 (66.7%) taking bosutinib.",
    ],
    [
      "36168187-ae-dose-mod",
      "ascemblJp",
      "adverse-event",
      "ascemblJpSafety",
      "In the ASCEMBL Japanese subgroup with chronic-phase CML, adverse events led to dose adjustment or interruption in 5 of 13 (38.5%) taking asciminib and 2 of 3 (66.7%) taking bosutinib.",
    ],
    [
      "36168187-ae-deaths",
      "ascemblJp",
      "adverse-event",
      "ascemblJpSafety",
      "In the ASCEMBL Japanese subgroup with chronic-phase CML, fatal serious adverse events occurred in 0 of 13 (0%) taking asciminib and 0 of 3 (0%) taking bosutinib.",
    ],

    // --- 36308296: EMPOWER-Lung 1 PRO (PD-L1 >= 50% kept apart from ITT; nominal p values; neutral phrasing) ---
    [
      "36308296-ghs-ls-diff",
      "empowerHigh",
      "quality-of-life",
      "empowerProPdl1",
      "In EMPOWER-Lung-1 among 563 people with untreated advanced NSCLC and verified PD-L1 of 50% or more (283 cemiplimab, 280 chemotherapy), the overall mixed-model least-squares mean difference in EORTC QLQ-C30 global health status/quality of life for cemiplimab versus platinum-doublet chemotherapy was 5.03 points (95% CI 2.11 to 7.96; two-sided nominal p = 0.0008).",
    ],
    [
      "36308296-social-ls-diff",
      "empowerHigh",
      "quality-of-life",
      "empowerProPdl1",
      "In EMPOWER-Lung-1 among 563 people with untreated advanced NSCLC and verified PD-L1 of 50% or more (283 cemiplimab, 280 chemotherapy), the overall mixed-model least-squares mean difference in EORTC QLQ-C30 social functioning for cemiplimab versus platinum-doublet chemotherapy was 5.27 points (95% CI 2.41 to 8.13; two-sided nominal p = 0.0003).",
    ],
    [
      "36308296-ghs-ttdd",
      "empowerHigh",
      "quality-of-life",
      "empowerProPdl1",
      "In EMPOWER-Lung-1 among 563 people with untreated advanced NSCLC and verified PD-L1 of 50% or more, the hazard ratio for definitive deterioration (at least 10-point worsening) in EORTC QLQ-C30 global health status/quality of life with cemiplimab versus platinum-doublet chemotherapy was 0.70 (95% CI 0.48 to 1.04; two-sided nominal p = 0.0725), which crosses no effect.",
    ],
    [
      "36308296-social-ttdd",
      "empowerHigh",
      "quality-of-life",
      "empowerProPdl1",
      "In EMPOWER-Lung-1 among 563 people with untreated advanced NSCLC and verified PD-L1 of 50% or more, the hazard ratio for definitive deterioration in EORTC QLQ-C30 social functioning with cemiplimab versus platinum-doublet chemotherapy was 0.48 (95% CI 0.32 to 0.71; two-sided nominal p < 0.05).",
    ],
    [
      "36308296-role-ttdd",
      "empowerHigh",
      "quality-of-life",
      "empowerProPdl1",
      "In EMPOWER-Lung-1 among 563 people with untreated advanced NSCLC and verified PD-L1 of 50% or more, the hazard ratio for definitive deterioration in EORTC QLQ-C30 role functioning with cemiplimab versus platinum-doublet chemotherapy was 0.62 (95% CI 0.42 to 0.93; two-sided nominal p < 0.05).",
    ],
    [
      "36308296-alopecia-ttdd",
      "empowerHigh",
      "quality-of-life",
      "empowerProPdl1",
      "In EMPOWER-Lung-1 among 563 people with untreated advanced NSCLC and verified PD-L1 of 50% or more, the hazard ratio for definitive deterioration in EORTC QLQ-LC13 alopecia with cemiplimab versus platinum-doublet chemotherapy was 0.13 (95% CI 0.08 to 0.23; two-sided nominal p < 0.0001).",
    ],
    [
      "36308296-nausea-ttdd",
      "empowerHigh",
      "quality-of-life",
      "empowerProPdl1",
      "In EMPOWER-Lung-1 among 563 people with untreated advanced NSCLC and verified PD-L1 of 50% or more, the hazard ratio for definitive deterioration in EORTC QLQ-C30 nausea/vomiting with cemiplimab versus platinum-doublet chemotherapy was 0.26 (95% CI 0.15 to 0.43; two-sided nominal p < 0.0001).",
    ],
    [
      "36308296-neuropathy-ttdd",
      "empowerHigh",
      "quality-of-life",
      "empowerProPdl1",
      "In EMPOWER-Lung-1 among 563 people with untreated advanced NSCLC and verified PD-L1 of 50% or more, the hazard ratio for definitive deterioration in EORTC QLQ-LC13 peripheral neuropathy with cemiplimab versus platinum-doublet chemotherapy was 0.34 (95% CI 0.22 to 0.52; two-sided nominal p < 0.0001).",
    ],
    [
      "36308296-pmm-pdl1-ghs",
      "empowerHigh",
      "quality-of-life",
      "empowerProPdl1",
      "In EMPOWER-Lung-1 among 563 people with untreated advanced NSCLC and verified PD-L1 of 50% or more, the pattern-mixture sensitivity least-squares mean difference in EORTC QLQ-C30 global health status/quality of life for cemiplimab versus platinum-doublet chemotherapy was 8.74 points (95% CI 4.89 to 12.58; nominal p < 0.0001).",
    ],
    [
      "36308296-pmm-pdl1-phys",
      "empowerHigh",
      "quality-of-life",
      "empowerProPdl1",
      "In EMPOWER-Lung-1 among 563 people with untreated advanced NSCLC and verified PD-L1 of 50% or more, the pattern-mixture sensitivity least-squares mean difference in EORTC QLQ-C30 physical functioning for cemiplimab versus platinum-doublet chemotherapy was 9.26 points (95% CI 5.16 to 13.36; nominal p < 0.0001).",
    ],
    [
      "36308296-pmm-pdl1-soc",
      "empowerHigh",
      "quality-of-life",
      "empowerProPdl1",
      "In EMPOWER-Lung-1 among 563 people with untreated advanced NSCLC and verified PD-L1 of 50% or more, the pattern-mixture sensitivity least-squares mean difference in EORTC QLQ-C30 social functioning for cemiplimab versus platinum-doublet chemotherapy was 10.95 points (95% CI 6.46 to 15.44; nominal p < 0.0001).",
    ],
    [
      "36308296-pmm-pdl1-fatigue",
      "empowerHigh",
      "quality-of-life",
      "empowerProPdl1",
      "In EMPOWER-Lung-1 among 563 people with untreated advanced NSCLC and verified PD-L1 of 50% or more, the pattern-mixture sensitivity least-squares mean difference in EORTC QLQ-C30 fatigue for cemiplimab versus platinum-doublet chemotherapy was -11.59 points (95% CI -15.68 to -7.50; nominal p < 0.0001).",
    ],
    [
      "36308296-pmm-pdl1-dyspnea-lc13",
      "empowerHigh",
      "quality-of-life",
      "empowerProPdl1",
      "In EMPOWER-Lung-1 among 563 people with untreated advanced NSCLC and verified PD-L1 of 50% or more, the pattern-mixture sensitivity least-squares mean difference in EORTC QLQ-LC13 dyspnoea for cemiplimab versus platinum-doublet chemotherapy was -8.41 points (95% CI -12.49 to -4.33; nominal p < 0.0001).",
    ],
    [
      "36308296-pmm-pdl1-neuropathy",
      "empowerHigh",
      "quality-of-life",
      "empowerProPdl1",
      "In EMPOWER-Lung-1 among 563 people with untreated advanced NSCLC and verified PD-L1 of 50% or more, the pattern-mixture sensitivity least-squares mean difference in EORTC QLQ-LC13 peripheral neuropathy for cemiplimab versus platinum-doublet chemotherapy was -14.64 points (95% CI -19.23 to -10.04; nominal p < 0.0001).",
    ],
    [
      "36308296-pmm-pdl1-alopecia",
      "empowerHigh",
      "quality-of-life",
      "empowerProPdl1",
      "In EMPOWER-Lung-1 among 563 people with untreated advanced NSCLC and verified PD-L1 of 50% or more, the pattern-mixture sensitivity least-squares mean difference in EORTC QLQ-LC13 alopecia for cemiplimab versus platinum-doublet chemotherapy was -22.06 points (95% CI -26.84 to -17.29; nominal p < 0.0001).",
    ],
    [
      "36308296-pmm-itt-ghs",
      "empowerItt",
      "quality-of-life",
      "empowerProItt",
      "In EMPOWER-Lung-1 across all 710 randomised intention-to-treat patients with untreated advanced NSCLC (356 cemiplimab, 354 chemotherapy), the pattern-mixture sensitivity least-squares mean difference in EORTC QLQ-C30 global health status/quality of life for cemiplimab versus platinum-doublet chemotherapy was 8.40 points (95% CI 5.04 to 11.76; nominal p < 0.0001).",
    ],
    [
      "36308296-pmm-itt-phys",
      "empowerItt",
      "quality-of-life",
      "empowerProItt",
      "In EMPOWER-Lung-1 across all 710 randomised intention-to-treat patients with untreated advanced NSCLC (356 cemiplimab, 354 chemotherapy), the pattern-mixture sensitivity least-squares mean difference in EORTC QLQ-C30 physical functioning for cemiplimab versus platinum-doublet chemotherapy was 8.25 points (95% CI 4.67 to 11.84; nominal p < 0.0001).",
    ],
    [
      "36308296-pmm-itt-soc",
      "empowerItt",
      "quality-of-life",
      "empowerProItt",
      "In EMPOWER-Lung-1 across all 710 randomised intention-to-treat patients with untreated advanced NSCLC (356 cemiplimab, 354 chemotherapy), the pattern-mixture sensitivity least-squares mean difference in EORTC QLQ-C30 social functioning for cemiplimab versus platinum-doublet chemotherapy was 9.56 points (95% CI 5.56 to 13.55; nominal p < 0.0001).",
    ],
    [
      "36308296-pmm-itt-fatigue",
      "empowerItt",
      "quality-of-life",
      "empowerProItt",
      "In EMPOWER-Lung-1 across all 710 randomised intention-to-treat patients with untreated advanced NSCLC (356 cemiplimab, 354 chemotherapy), the pattern-mixture sensitivity least-squares mean difference in EORTC QLQ-C30 fatigue for cemiplimab versus platinum-doublet chemotherapy was -10.12 points (95% CI -13.73 to -6.51; nominal p < 0.0001).",
    ],
    [
      "36308296-pmm-itt-alopecia",
      "empowerItt",
      "quality-of-life",
      "empowerProItt",
      "In EMPOWER-Lung-1 across all 710 randomised intention-to-treat patients with untreated advanced NSCLC (356 cemiplimab, 354 chemotherapy), the pattern-mixture sensitivity least-squares mean difference in EORTC QLQ-LC13 alopecia for cemiplimab versus platinum-doublet chemotherapy was -21.70 points (95% CI -26.04 to -17.36; nominal p < 0.0001).",
    ],

    // --- 36332179: SOPHIA final OS (primary OS missed; CD16A exploratory in both directions) ---
    [
      "36332179-os-hr",
      "sophia",
      "overall-survival",
      "sophiaPrimary",
      "In SOPHIA for previously treated HER2-positive advanced breast cancer, the final overall survival primary endpoint was missed among 536 intention-to-treat patients after 385 deaths: the hazard ratio for margetuximab plus chemotherapy (266 patients) versus trastuzumab plus chemotherapy (270 patients) was 0.95 (95% CI 0.77 to 1.17; P = 0.620), crossing no effect.",
    ],
    [
      "36332179-os-median",
      "sophia",
      "overall-survival",
      "sophiaPrimary",
      "In SOPHIA for previously treated HER2-positive advanced breast cancer, final median overall survival (a primary endpoint that was missed) was 21.6 months (95% CI 18.89 to 25.07) with margetuximab plus chemotherapy (266 patients) versus 21.9 months (95% CI 18.69 to 24.18) with trastuzumab plus chemotherapy (270 patients).",
    ],
    [
      "36332179-os-f-carriers-hr",
      "sophia",
      "overall-survival",
      "sophiaCd16a",
      "In SOPHIA for previously treated HER2-positive advanced breast cancer, among 437 exploratory genotyped CD16A-158F allele carriers, the overall survival hazard ratio for margetuximab plus chemotherapy versus trastuzumab plus chemotherapy was 0.86 (95% CI 0.69 to 1.08), crossing no effect.",
    ],
    [
      "36332179-os-f-carriers-median",
      "sophia",
      "overall-survival",
      "sophiaCd16a",
      "In SOPHIA for previously treated HER2-positive advanced breast cancer, among 437 exploratory genotyped CD16A-158F allele carriers, median overall survival was 23.3 months with margetuximab plus chemotherapy versus 20.8 months with trastuzumab plus chemotherapy.",
    ],
    [
      "36332179-os-158ff-hr",
      "sophia",
      "overall-survival",
      "sophiaCd16a",
      "In SOPHIA for previously treated HER2-positive advanced breast cancer, among 192 exploratory genotyped CD16A-158FF patients, the overall survival hazard ratio for margetuximab plus chemotherapy versus trastuzumab plus chemotherapy was 0.72 (95% CI 0.52 to 1.00), with the upper limit at 1.00.",
    ],
    [
      "36332179-os-158ff-median",
      "sophia",
      "overall-survival",
      "sophiaCd16a",
      "In SOPHIA for previously treated HER2-positive advanced breast cancer, among 192 exploratory genotyped CD16A-158FF patients, median overall survival was 23.6 months with margetuximab plus chemotherapy versus 19.2 months with trastuzumab plus chemotherapy.",
    ],
    [
      "36332179-os-158fv-hr",
      "sophia",
      "overall-survival",
      "sophiaCd16a",
      "In SOPHIA for previously treated HER2-positive advanced breast cancer, among 245 exploratory genotyped CD16A-158FV patients, the overall survival hazard ratio for margetuximab plus chemotherapy versus trastuzumab plus chemotherapy was 0.96 (95% CI 0.71 to 1.30), crossing no effect.",
    ],
    [
      "36332179-os-158fv-median",
      "sophia",
      "overall-survival",
      "sophiaCd16a",
      "In SOPHIA for previously treated HER2-positive advanced breast cancer, among 245 exploratory genotyped CD16A-158FV patients, median overall survival was 21.3 months with margetuximab plus chemotherapy versus 22.0 months with trastuzumab plus chemotherapy.",
    ],
    [
      "36332179-os-158vv-hr",
      "sophia",
      "overall-survival",
      "sophiaCd16a",
      "In SOPHIA for previously treated HER2-positive advanced breast cancer, among 69 exploratory genotyped CD16A-158VV patients, the overall survival hazard ratio for margetuximab plus chemotherapy versus trastuzumab plus chemotherapy was 1.77 (95% CI 1.01 to 3.12), favouring trastuzumab.",
    ],
    [
      "36332179-os-158vv-median",
      "sophia",
      "overall-survival",
      "sophiaCd16a",
      "In SOPHIA for previously treated HER2-positive advanced breast cancer, among 69 exploratory genotyped CD16A-158VV patients, median overall survival was 22.0 months with margetuximab plus chemotherapy versus 31.1 months with trastuzumab plus chemotherapy.",
    ],
    [
      "36332179-ae-discont",
      "sophia",
      "treatment-discontinuation",
      "sophiaSafety",
      "In SOPHIA for previously treated HER2-positive advanced breast cancer, discontinuations from the study because of adverse events occurred in 10 of 264 patients (4%) on margetuximab plus chemotherapy and 10 of 266 (4%) on trastuzumab plus chemotherapy.",
    ],
    [
      "36332179-ae-deaths",
      "sophia",
      "adverse-event",
      "sophiaSafety",
      "In SOPHIA for previously treated HER2-positive advanced breast cancer, fatal adverse events (none considered treatment-related) occurred in 4 of 264 patients (2%) on margetuximab plus chemotherapy and 2 of 266 (1%) on trastuzumab plus chemotherapy.",
    ],

    // --- 36369901: KEYNOTE-177 Asian post hoc subgroup (rate, both HRs cross 1, no supersedes) ---
    [
      "36369901-pfs-hr",
      "kn177Asia",
      "progression-free-survival",
      "kn177Asia",
      "In the KEYNOTE-177 post hoc Asian subgroup of 48 people with untreated MSI-H or dMMR metastatic colorectal cancer (22 pembrolizumab, 26 chemotherapy), the progression-free survival hazard ratio was 0.56 (95% CI 0.26 to 1.20), crossing no effect.",
    ],
    [
      "36369901-pfs-median",
      "kn177Asia",
      "progression-free-survival",
      "kn177Asia",
      "In the KEYNOTE-177 post hoc Asian subgroup of 48 people with untreated MSI-H or dMMR metastatic colorectal cancer, median progression-free survival was not reached (95% CI 1.9 months to not reached) with pembrolizumab (22 patients) and 10.4 months (95% CI 6.3 to 22.0) with chemotherapy (26 patients).",
    ],
    [
      "36369901-pfs-12m",
      "kn177Asia",
      "progression-free-survival",
      "kn177Asia",
      "In the KEYNOTE-177 post hoc Asian subgroup of 48 people with untreated MSI-H or dMMR metastatic colorectal cancer, the 12-month progression-free survival rate was 62% (95% CI 38 to 79) among 22 assigned pembrolizumab and 46% (95% CI 25 to 64) among 26 assigned chemotherapy.",
    ],
    [
      "36369901-pfs-24m",
      "kn177Asia",
      "progression-free-survival",
      "kn177Asia",
      "In the KEYNOTE-177 post hoc Asian subgroup of 48 people with untreated MSI-H or dMMR metastatic colorectal cancer, the 24-month progression-free survival rate was 52% (95% CI 29 to 71) among 22 assigned pembrolizumab and 28% (95% CI 11 to 46) among 26 assigned chemotherapy.",
    ],
    [
      "36369901-os-hr",
      "kn177Asia",
      "overall-survival",
      "kn177Asia",
      "In the KEYNOTE-177 post hoc Asian subgroup of 48 people with untreated MSI-H or dMMR metastatic colorectal cancer (22 pembrolizumab, 26 chemotherapy), the overall survival hazard ratio was 0.65 (95% CI 0.27 to 1.55), crossing no effect.",
    ],
    [
      "36369901-os-median",
      "kn177Asia",
      "overall-survival",
      "kn177Asia",
      "In the KEYNOTE-177 post hoc Asian subgroup of 48 people with untreated MSI-H or dMMR metastatic colorectal cancer, median overall survival was not reached (95% CI 13.8 months to not reached) with pembrolizumab (22 patients) and 30.0 months (95% CI 14.7 to not reached) with chemotherapy (26 patients).",
    ],
    [
      "36369901-os-12m",
      "kn177Asia",
      "overall-survival",
      "kn177Asia",
      "In the KEYNOTE-177 post hoc Asian subgroup of 48 people with untreated MSI-H or dMMR metastatic colorectal cancer, the 12-month overall survival rate was 77% (95% CI 54 to 90) among 22 assigned pembrolizumab and 73% (95% CI 52 to 86) among 26 assigned chemotherapy.",
    ],
    [
      "36369901-os-24m",
      "kn177Asia",
      "overall-survival",
      "kn177Asia",
      "In the KEYNOTE-177 post hoc Asian subgroup of 48 people with untreated MSI-H or dMMR metastatic colorectal cancer, the 24-month overall survival rate was 68% (95% CI 45 to 83) among 22 assigned pembrolizumab and 50% (95% CI 30 to 67) among 26 assigned chemotherapy.",
    ],
    [
      "36369901-orr",
      "kn177Asia",
      "objective-response",
      "kn177Asia",
      "In the KEYNOTE-177 post hoc Asian subgroup with untreated MSI-H or dMMR metastatic colorectal cancer, confirmed objective response occurred in 11 of 22 (50.0%; 95% CI 28.2 to 71.8) assigned pembrolizumab and 12 of 26 (46.2%; 95% CI 26.6 to 66.6) assigned chemotherapy.",
    ],
    [
      "36369901-cr",
      "kn177Asia",
      "complete-response",
      "kn177Asia",
      "In the KEYNOTE-177 post hoc Asian subgroup with untreated MSI-H or dMMR metastatic colorectal cancer, confirmed complete response occurred in 4 of 22 (18%) assigned pembrolizumab and 3 of 26 (12%) assigned chemotherapy.",
    ],
    [
      "36369901-ae-any",
      "kn177Asia",
      "adverse-event",
      "kn177AsiaSafety",
      "In the KEYNOTE-177 post hoc Asian subgroup as-treated safety set, any-grade all-cause adverse events occurred in 22 of 22 (100%) treated with pembrolizumab and 25 of 25 (100%) treated with chemotherapy.",
    ],
    [
      "36369901-ae-g35",
      "kn177Asia",
      "adverse-event",
      "kn177AsiaSafety",
      "In the KEYNOTE-177 post hoc Asian subgroup as-treated safety set, grade 3 to 5 all-cause adverse events occurred in 10 of 22 (46%) treated with pembrolizumab and 22 of 25 (88%) treated with chemotherapy.",
    ],
    [
      "36369901-trae-any",
      "kn177Asia",
      "adverse-event",
      "kn177AsiaSafety",
      "In the KEYNOTE-177 post hoc Asian subgroup as-treated safety set, any-grade treatment-related adverse events occurred in 14 of 22 (64%) treated with pembrolizumab and 25 of 25 (100%) treated with chemotherapy.",
    ],
    [
      "36369901-trae-g34",
      "kn177Asia",
      "adverse-event",
      "kn177AsiaSafety",
      "In the KEYNOTE-177 post hoc Asian subgroup as-treated safety set, grade 3 or 4 treatment-related adverse events occurred in 2 of 22 (9%) treated with pembrolizumab and 20 of 25 (80%) treated with chemotherapy, with no grade 5 treatment-related adverse events.",
    ],
    [
      "36369901-trae-discont",
      "kn177Asia",
      "treatment-discontinuation",
      "kn177AsiaSafety",
      "In the KEYNOTE-177 post hoc Asian subgroup as-treated safety set, treatment-related adverse events led to discontinuation in 2 of 22 (9%) treated with pembrolizumab and 1 of 25 (4%) treated with chemotherapy.",
    ],
    [
      "36369901-imae-any",
      "kn177Asia",
      "adverse-event",
      "kn177AsiaSafety",
      "In the KEYNOTE-177 post hoc Asian subgroup as-treated safety set, immune-mediated adverse events or infusion reactions occurred in 6 of 22 (27%) treated with pembrolizumab and 10 of 25 (40%) treated with chemotherapy.",
    ],
  ],
});
