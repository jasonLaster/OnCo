import batch from "../paper-results-fulltext-pool610-p3rct-2026-12-20.json";
import { definePool, descriptiveAnalysis, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const esccElderly = {
  cancer: "esophageal",
  clinicalStage: ["II", "III", "IV"],
  resectability: ["locally-advanced", "metastatic"],
  oesophagealHistology: ["squamous"],
} as const;

const gastricLaterLine = {
  cancer: "gastric",
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
} as const;

const hrPosAdvanced = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line", "metastatic-later-line"],
} as const;

const ovarianAllStages = {
  cancer: "ovarian",
  clinicalStage: ["I", "II", "III", "IV"],
} as const;

const designs = {
  esccS1Rt: {
    slice: "oesophageal-treatment",
    population: esccElderly,
    intervention: ["tegafur-gimeracil-oteracil", { kind: "procedure", id: "simultaneous-integrated-boost-radiotherapy" }],
    comparator: [{ kind: "procedure", id: "simultaneous-integrated-boost-radiotherapy" }],
    comparatorKind: "active",
  },
  tagsFtdTpi: {
    slice: "gastric-gej-treatment",
    population: gastricLaterLine,
    intervention: ["trifluridine-tipiracil"],
    comparator: [{ kind: "strategy", id: "placebo" }],
    comparatorKind: "placebo",
  },
  entinostatExemestane: {
    slice: "metastatic-hrpos",
    population: hrPosAdvanced,
    intervention: [{ kind: "strategy", id: "entinostat-plus-exemestane" }],
    comparator: ["exemestane"],
    comparatorKind: "placebo",
  },
  walcExercise: {
    slice: "ovarian-maintenance",
    population: ovarianAllStages,
    intervention: [{ kind: "strategy", id: "aerobic-exercise-intervention" }],
    comparator: [{ kind: "strategy", id: "attention-control" }],
    comparatorKind: "active",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  esccRatioChange:
    "The Wang et al. trial was conducted across Chinese centres in adults aged seventy years and older and shifted randomisation mid-trial because many patients could not complete concurrent chemotherapy.",
  esccDmfsConflict:
    "The printed distant metastasis-free survival log-rank p value appears inconsistent with the reported confidence interval, and the trial shifted randomisation mid-trial.",
  esccSafety:
    "Safety counts cover the treated safety set rather than all randomised patients, and fatal pneumonitis counts in the radiotherapy-alone arm differ between text and the adverse-event table.",
  esccDiscont:
    "Discontinuation percentages in the supplementary discontinuation table are expressed as shares of patients who stopped planned therapy rather than all randomised patients.",
  tagsPostHoc:
    "This TAGS prior-therapy analysis was post hoc across overlapping subgroups without formal interaction tests or p values, and prior treatment lines varied across strata.",
  tagsSafety:
    "Safety rates come from overlapping prior-therapy subgroups in the as-treated TAGS population without formal cross-subgroup testing.",
  entinostatPrimary:
    "The trial enrolled Chinese patients with very limited prior CDK4/6 inhibitor exposure, which restricts generalisability to modern post-CDK4/6 inhibitor care.",
  entinostatImmature:
    "Overall survival data were immature at the primary progression-free survival data cut-off, with no hazard ratio reported in the text.",
  entinostatSecondary:
    "Secondary response and investigator-assessed endpoints were evaluated without multiplicity control in a population with minimal prior CDK4/6 inhibitor use.",
  entinostatSafety:
    "Safety outcomes reflect the Chinese phase three trial population and were dominated by haematologic toxicity requiring frequent dose modifications.",
  walcExploratoryOs:
    "Overall survival was an unplanned exploratory endpoint in WALC, which was not powered for mortality and enrolled women across stages I to IV after diagnosis; the printed p value beside the death counts does not reproduce from the counts.",
} as const;

const additions = {
  "oesophageal-treatment": {
    cohorts: [
      {
        id: "p610-3jecrog-itt",
        trial: "trial-3jecrog-p01",
        n: 330,
        description: "3JECROG P-01 intention-to-treat population: adults aged 70 years and older with inoperable stage II to IV oesophageal squamous cell carcinoma (n = 330; 184 CRTCT, 146 RT).",
      },
      {
        id: "p610-3jecrog-safety",
        trial: "trial-3jecrog-p01",
        n: 318,
        containedIn: "p610-3jecrog-itt",
        description: "3JECROG P-01 safety analysis population (n = 318; 176 CRTCT, 142 RT).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "gastric-gej-treatment": {
    cohorts: [
      {
        id: "p610-tags-itt",
        trial: "trial-tags",
        n: 507,
        description: "TAGS intention-to-treat population: metastatic gastric or gastro-oesophageal junction cancer after at least two prior chemotherapy regimens (n = 507; 337 trifluridine/tipiracil, 170 placebo).",
      },
      {
        id: "p610-tags-iri",
        trial: "trial-tags",
        n: 281,
        containedIn: "p610-tags-itt",
        description: "TAGS prior irinotecan intention-to-treat subgroup (n = 281; 183 trifluridine/tipiracil, 98 placebo).",
      },
      {
        id: "p610-tags-no-iri",
        trial: "trial-tags",
        n: 226,
        containedIn: "p610-tags-itt",
        description: "TAGS no prior irinotecan intention-to-treat subgroup (n = 226; 154 trifluridine/tipiracil, 72 placebo).",
      },
      {
        id: "p610-tags-at",
        trial: "trial-tags",
        n: 503,
        containedIn: "p610-tags-itt",
        description: "TAGS as-treated safety population (n = 503; 335 trifluridine/tipiracil, 168 placebo).",
      },
      {
        id: "p610-tags-ram-at",
        trial: "trial-tags",
        n: 168,
        containedIn: "p610-tags-at",
        description: "TAGS prior ramucirumab as-treated safety subgroup (n = 168; 113 trifluridine/tipiracil, 55 placebo).",
      },
      {
        id: "p610-tags-no-ram-at",
        trial: "trial-tags",
        n: 335,
        containedIn: "p610-tags-at",
        description: "TAGS no prior ramucirumab as-treated safety subgroup (n = 335; 222 trifluridine/tipiracil, 113 placebo).",
      },
      {
        id: "p610-tags-iri-at",
        trial: "trial-tags",
        n: 280,
        containedIn: "p610-tags-at",
        description: "TAGS prior irinotecan as-treated safety subgroup (n = 280; 183 trifluridine/tipiracil, 97 placebo).",
      },
      {
        id: "p610-tags-no-iri-at",
        trial: "trial-tags",
        n: 223,
        containedIn: "p610-tags-at",
        description: "TAGS no prior irinotecan as-treated safety subgroup (n = 223; 152 trifluridine/tipiracil, 71 placebo).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-hrpos": {
    cohorts: [
      {
        id: "p610-entinostat-fas",
        trial: "trial-nct03538171",
        n: 354,
        description: "NCT03538171 full analysis set and safety set: Chinese women with HR-positive, HER2-negative advanced breast cancer after at least one endocrine therapy (n = 354; 235 entinostat plus exemestane, 119 placebo plus exemestane).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "ovarian-maintenance": {
    cohorts: [
      {
        id: "p610-walc-itt",
        trial: "trial-walc",
        n: 144,
        description: "WALC full randomised cohort: women with stage I to IV ovarian cancer (n = 144; 74 aerobic exercise, 70 attention-control).",
      },
      {
        id: "p610-walc-biomarker",
        trial: "trial-walc",
        n: 104,
        containedIn: "p610-walc-itt",
        description: "WALC in-person clinic blood biomarker subset (n = 104; 53 aerobic exercise, 51 attention-control).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const readings = [
  // 37195667: 3JECROG P-01
  [
    "37195667-os-itt",
    "esccS1Rt",
    "overall-survival",
    "esccRatioChange",
    "In 3JECROG P-01 (n = 330), simultaneous integrated boost radiotherapy with concurrent and consolidated oral S-1 improved overall survival versus radiotherapy alone in older adults with inoperable oesophageal squamous cell carcinoma (hazard ratio 0.73, 95% CI 0.56 to 0.96; log-rank P = 0.02).",
  ],
  [
    "37195667-os-median-itt",
    "esccS1Rt",
    "overall-survival",
    "esccRatioChange",
    "In the Wang et al. trial (n = 330), median overall survival in older adults with inoperable oesophageal squamous cell carcinoma was 28.1 months with S-1 chemoradiotherapy (n = 184) versus 20.1 months with radiotherapy alone (n = 146).",
  ],
  [
    "37195667-pfs-itt",
    "esccS1Rt",
    "progression-free-survival",
    "esccRatioChange",
    "In 3JECROG P-01 (n = 330), simultaneous integrated boost radiotherapy with oral S-1 improved progression-free survival versus radiotherapy alone in older adults with inoperable oesophageal squamous cell carcinoma (hazard ratio 0.76, 95% CI 0.58 to 0.98; log-rank P = 0.04).",
  ],
  [
    "37195667-lrrfs-itt",
    "esccS1Rt",
    "locoregional-recurrence-free",
    "esccRatioChange",
    "In 3JECROG P-01 (n = 330), simultaneous integrated boost radiotherapy with oral S-1 improved local-regional recurrence-free survival versus radiotherapy alone in older adults with inoperable oesophageal squamous cell carcinoma (hazard ratio 0.75, 95% CI 0.57 to 0.97; log-rank P = 0.03).",
  ],
  [
    "37195667-dmfs-itt",
    "esccS1Rt",
    "distant-disease-free-survival",
    "esccDmfsConflict",
    "In 3JECROG P-01 (n = 330), the distant metastasis-free survival hazard ratio for S-1 chemoradiotherapy versus radiotherapy alone in older adults with inoperable oesophageal squamous cell carcinoma was 0.76 (95% CI 0.58 to 1.00; printed log-rank P = 0.50).",
  ],
  [
    "37195667-os-weighted-itt",
    "esccS1Rt",
    "overall-survival",
    "esccRatioChange",
    "In the 3JECROG P-01 weighted intention-to-treat sensitivity analysis (n = 330), S-1 chemoradiotherapy versus radiotherapy alone gave an overall survival hazard ratio of 0.74 (95% CI 0.56 to 0.97; weighted log-rank P = 0.03) in older adults with inoperable oesophageal squamous cell carcinoma.",
  ],
  [
    "37195667-ae-esophagitis-g3-5",
    "esccS1Rt",
    "adverse-event",
    "esccSafety",
    "In the 3JECROG P-01 safety population, grade 3 to 5 oesophagitis occurred in 21 of 176 patients (11.9%) receiving S-1 chemoradiotherapy versus 8 of 142 (5.6%) receiving radiotherapy alone (P = 0.05).",
  ],
  [
    "37195667-ae-leukopenia-g3-5",
    "esccS1Rt",
    "adverse-event",
    "esccSafety",
    "In the 3JECROG P-01 safety population, grade 3 to 5 leukopenia occurred in 15 of 176 patients (8.5%) receiving S-1 chemoradiotherapy versus 8 of 142 (5.6%) receiving radiotherapy alone (P = 0.32).",
  ],
  [
    "37195667-ae-pneumonitis-g3-5",
    "esccS1Rt",
    "adverse-event",
    "esccSafety",
    "In the 3JECROG P-01 safety population, grade 3 to 5 pneumonitis occurred in 9 of 176 patients (5.1%) receiving S-1 chemoradiotherapy versus 6 of 142 (4.2%) receiving radiotherapy alone (P = 0.71).",
  ],
  [
    "37195667-ae-grade5",
    "esccS1Rt",
    "adverse-event",
    "esccSafety",
    "In the 3JECROG P-01 safety population, grade 5 treatment-related toxic effects occurred in 5 of 176 patients receiving S-1 chemoradiotherapy and 5 of 142 patients receiving radiotherapy alone.",
  ],
  [
    "37195667-ae-discontinuation",
    "esccS1Rt",
    "treatment-discontinuation",
    "esccDiscont",
    "In the Wang et al. trial, adverse events accounted for 24 discontinuations (24.5% of discontinuations) in the S-1 chemoradiotherapy arm versus 13 discontinuations (39.4% of discontinuations) in the radiotherapy-alone arm.",
  ],

  // 37213030: TAGS prior-therapy subgroups (all post hoc / subgroup -> kind: "rate" via descriptiveAnalysis)
  [
    "37213030-os-iri",
    "tagsFtdTpi",
    "overall-survival",
    "tagsPostHoc",
    "In the post hoc TAGS prior irinotecan subgroup (n = 281) of metastatic gastric or gastro-oesophageal junction cancer, the overall survival hazard ratio for trifluridine/tipiracil versus placebo was 0.88 (95% CI 0.67 to 1.16, crosses no effect).",
  ],
  [
    "37213030-os-no-iri",
    "tagsFtdTpi",
    "overall-survival",
    "tagsPostHoc",
    "In the post hoc TAGS no prior irinotecan subgroup (n = 226) of metastatic gastric or gastro-oesophageal junction cancer, the overall survival hazard ratio for trifluridine/tipiracil versus placebo was 0.56 (95% CI 0.41 to 0.79).",
  ],
  [
    "37213030-pfs-iri",
    "tagsFtdTpi",
    "progression-free-survival",
    "tagsPostHoc",
    "In the post hoc TAGS prior irinotecan subgroup (n = 281) of metastatic gastric or gastro-oesophageal junction cancer, the progression-free survival hazard ratio for trifluridine/tipiracil versus placebo was 0.67 (95% CI 0.52 to 0.87).",
  ],
  [
    "37213030-pfs-no-iri",
    "tagsFtdTpi",
    "progression-free-survival",
    "tagsPostHoc",
    "In the post hoc TAGS no prior irinotecan subgroup (n = 226) of metastatic gastric or gastro-oesophageal junction cancer, the progression-free survival hazard ratio for trifluridine/tipiracil versus placebo was 0.49 (95% CI 0.36 to 0.67).",
  ],
  [
    "37213030-ae-g3-ram",
    "tagsFtdTpi",
    "adverse-event",
    "tagsSafety",
    "In the TAGS prior ramucirumab safety subgroup, grade 3 or higher adverse events of any cause occurred in 86 of 113 patients (76%) with trifluridine/tipiracil versus 32 of 55 (58%) with placebo.",
  ],
  [
    "37213030-ae-g3-no-ram",
    "tagsFtdTpi",
    "adverse-event",
    "tagsSafety",
    "In the TAGS no prior ramucirumab safety subgroup, grade 3 or higher adverse events of any cause occurred in 181 of 222 patients (82%) with trifluridine/tipiracil versus 65 of 113 (58%) with placebo.",
  ],
  [
    "37213030-ae-g3-iri",
    "tagsFtdTpi",
    "adverse-event",
    "tagsSafety",
    "In the TAGS prior irinotecan safety subgroup, grade 3 or higher adverse events of any cause occurred in 141 of 183 patients (77%) with trifluridine/tipiracil versus 52 of 97 (54%) with placebo.",
  ],
  [
    "37213030-ae-g3-no-iri",
    "tagsFtdTpi",
    "adverse-event",
    "tagsSafety",
    "In the TAGS no prior irinotecan safety subgroup, grade 3 or higher adverse events of any cause occurred in 126 of 152 patients (83%) with trifluridine/tipiracil versus 45 of 71 (63%) with placebo.",
  ],
  [
    "37213030-discont-ram",
    "tagsFtdTpi",
    "treatment-discontinuation",
    "tagsSafety",
    "In the TAGS prior ramucirumab safety subgroup, adverse events led to treatment discontinuation in 8 of 113 patients (7%) with trifluridine/tipiracil versus 7 of 55 (13%) with placebo.",
  ],
  [
    "37213030-discont-no-ram",
    "tagsFtdTpi",
    "treatment-discontinuation",
    "tagsSafety",
    "In the TAGS no prior ramucirumab safety subgroup, adverse events led to treatment discontinuation in 35 of 222 patients (16%) with trifluridine/tipiracil versus 21 of 113 (19%) with placebo.",
  ],

  // 37250148: Entinostat + exemestane China phase 3 (NCT03538171)
  [
    "37250148-pfs-irc-multivar",
    "entinostatExemestane",
    "progression-free-survival",
    "entinostatPrimary",
    "In NCT03538171 (n = 354), entinostat plus exemestane improved independent-review progression-free survival versus placebo plus exemestane in Chinese women with hormone receptor-positive, HER2-negative advanced breast cancer (median 6.32 versus 3.72 months; multivariate hazard ratio 0.76, 95% CI 0.58 to 0.98; P = 0.046).",
  ],
  [
    "37250148-pfs-irc-univar",
    "entinostatExemestane",
    "progression-free-survival",
    "entinostatPrimary",
    "In NCT03538171 (n = 354), the univariate Cox hazard ratio for independent-review progression-free survival with entinostat plus exemestane versus placebo plus exemestane in hormone receptor-positive, HER2-negative advanced breast cancer was 0.73 (95% CI 0.56 to 0.95).",
  ],
  [
    "37250148-pfs-inv-median",
    "entinostatExemestane",
    "progression-free-survival",
    "entinostatSecondary",
    "In NCT03538171 (n = 354), median investigator-assessed progression-free survival in hormone receptor-positive, HER2-negative advanced breast cancer was 5.76 months (95% CI 5.43 to 9.11) with entinostat plus exemestane (n = 235) versus 4.05 months (95% CI 3.59 to 5.53) with placebo plus exemestane (n = 119).",
  ],
  [
    "37250148-os-immature",
    "entinostatExemestane",
    "overall-survival",
    "entinostatImmature",
    "At the immature overall survival analysis of NCT03538171 in hormone receptor-positive, HER2-negative advanced breast cancer, 71 of 235 patients (30.2%) in the entinostat plus exemestane arm and 41 of 119 (34.5%) in the placebo plus exemestane arm had died.",
  ],
  [
    "37250148-orr-irc",
    "entinostatExemestane",
    "objective-response",
    "entinostatSecondary",
    "In NCT03538171, independent-review objective response rate in hormone receptor-positive, HER2-negative advanced breast cancer was 37 of 235 patients (15.7%, 95% CI 11.33 to 21.04) with entinostat plus exemestane versus 12 of 119 (10.1%, 95% CI 5.32 to 16.95) with placebo plus exemestane (P = 0.192).",
  ],
  [
    "37250148-orr-inv",
    "entinostatExemestane",
    "objective-response",
    "entinostatSecondary",
    "In NCT03538171, investigator-assessed objective response rate in hormone receptor-positive, HER2-negative advanced breast cancer was 41 of 235 patients (17.4%, 95% CI 12.82 to 22.92) with entinostat plus exemestane versus 13 of 119 (10.9%, 95% CI 5.95 to 17.96) with placebo plus exemestane (P = 0.119).",
  ],
  [
    "37250148-ae-grade3plus",
    "entinostatExemestane",
    "adverse-event",
    "entinostatSafety",
    "In NCT03538171, grade 3 or higher adverse events occurred in 154 of 235 patients (65.5%) receiving entinostat plus exemestane versus 23 of 119 (19.3%) receiving placebo plus exemestane.",
  ],
  [
    "37250148-ae-neutropenia-g3plus",
    "entinostatExemestane",
    "adverse-event",
    "entinostatSafety",
    "In NCT03538171, grade 3 or higher treatment-related neutropenia occurred in 103 of 235 patients (43.8%) receiving entinostat plus exemestane versus 1 of 119 (0.8%) receiving placebo plus exemestane.",
  ],
  [
    "37250148-ae-discontinuation",
    "entinostatExemestane",
    "treatment-discontinuation",
    "entinostatSafety",
    "In NCT03538171, adverse events led to discontinuation of entinostat or placebo in 33 of 235 patients (14.0%) in the entinostat plus exemestane arm versus 6 of 119 (5.0%) in the placebo plus exemestane arm.",
  ],
  [
    "37250148-ae-grade5",
    "entinostatExemestane",
    "adverse-event",
    "entinostatSafety",
    "In NCT03538171, grade 5 adverse events occurred in 5 of 235 patients receiving entinostat plus exemestane versus 1 of 119 receiving placebo plus exemestane.",
  ],

  // 37269192: WALC ovarian exercise exploratory OS (biomarker rows stay unbound at paper level)
  [
    "37269192-os-deaths",
    "walcExercise",
    "overall-survival",
    "walcExploratoryOs",
    "In the exploratory overall survival analysis of WALC (n = 144) in women with stage I to IV ovarian cancer, 24 of 74 women (32.4%) in the aerobic exercise arm and 26 of 70 (37.1%) in the attention-control arm died, with no difference in overall survival (log-rank P = 0.99).",
  ],
] as const;

export const pool610 = definePool({
  pool: 610,
  results: batch,
  additions,
  designs,
  limits,
  readings,
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : descriptiveAnalysis(r) ? "rate" : "effect",
  },
});
