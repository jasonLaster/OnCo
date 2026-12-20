import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool648-trials-2026-12-20.json";
import { definePool, descriptiveAnalysis, intervalSpansOne, type PoolDesign, type PoolReading, type SliceAdditions } from "./ingestion-pool";

// Paper 1 (36206609): CompLEEment-1 Spanish sub-population (single-arm phase 3b)
const hrPosFirst: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line"],
};

// Paper 2 (36264378): KEYNOTE-048 Japanese subgroup (earlier 2019 cut)
const hnsccTotal: Situation = {
  cancer: "recurrent-metastatic-hnscc",
  phase: ["metastatic-first-line"],
  hnsccPlatinumStatus: ["not-refractory"],
};
const hnsccCps1: Situation = {
  ...hnsccTotal,
  hnsccCps: ["1-to-9", "10-to-19", "20-or-more"],
};
const hnsccCps20: Situation = {
  ...hnsccTotal,
  hnsccCps: ["20-or-more"],
};
const platinumChemo: InterventionItem[] = ["cisplatin", "carboplatin", "fluorouracil"];
const extremeRegimen: InterventionItem[] = ["cetuximab", ...platinumChemo];
const pembroChemoRegimen: InterventionItem[] = ["pembrolizumab", ...platinumChemo];

// Paper 3 (36289532): CPX-351 Study 301 post hoc ELN 2017 risk subgroups
const amlFitHighRisk: Situation = {
  cancer: "aml",
  treatmentFitness: ["fit"],
  amlSetting: ["newly-diagnosed"],
  amlOrigin: ["high-risk-or-secondary"],
};

// Paper 4 (36290890): proGAIT pilot RCT in osteosarcoma survivors
const osteoPostop: Situation = {
  cancer: "osteosarcoma",
  boneSarcomaSetting: ["localised-after-map-and-surgery"],
};
const exerciseIntervention: InterventionItem[] = [{ kind: "strategy", id: "eight-week-exercise-program" }];

type DesignKey =
  | "compleementEs"
  | "kn048MonoCps20"
  | "kn048MonoCps1"
  | "kn048MonoTotal"
  | "kn048ComboCps20"
  | "kn048ComboCps1"
  | "kn048ComboTotal"
  | "kn048ThreeArm"
  | "cpx351Vs73"
  | "progaitExercise";

const designs: Record<DesignKey, PoolDesign> = {
  compleementEs: {
    slice: "metastatic-hrpos",
    population: hrPosFirst,
    intervention: ["ribociclib", "letrozole"],
    comparator: [],
    comparatorKind: "none",
    regimen: "ribociclib-plus-letrozole-single-arm",
  },
  kn048MonoCps20: {
    slice: "hnscc-treatment",
    population: hnsccCps20,
    intervention: ["pembrolizumab"],
    comparator: [...extremeRegimen],
    comparatorKind: "active",
  },
  kn048MonoCps1: {
    slice: "hnscc-treatment",
    population: hnsccCps1,
    intervention: ["pembrolizumab"],
    comparator: [...extremeRegimen],
    comparatorKind: "active",
  },
  kn048MonoTotal: {
    slice: "hnscc-treatment",
    population: hnsccTotal,
    intervention: ["pembrolizumab"],
    comparator: [...extremeRegimen],
    comparatorKind: "active",
  },
  kn048ComboCps20: {
    slice: "hnscc-treatment",
    population: hnsccCps20,
    intervention: [...pembroChemoRegimen],
    comparator: [...extremeRegimen],
    comparatorKind: "active",
  },
  kn048ComboCps1: {
    slice: "hnscc-treatment",
    population: hnsccCps1,
    intervention: [...pembroChemoRegimen],
    comparator: [...extremeRegimen],
    comparatorKind: "active",
  },
  kn048ComboTotal: {
    slice: "hnscc-treatment",
    population: hnsccTotal,
    intervention: [...pembroChemoRegimen],
    comparator: [...extremeRegimen],
    comparatorKind: "active",
  },
  kn048ThreeArm: {
    slice: "hnscc-treatment",
    population: hnsccTotal,
    intervention: ["pembrolizumab"],
    comparator: [...extremeRegimen],
    comparatorKind: "active",
    regimen: "three-arm-keynote-048-japanese-safety",
  },
  cpx351Vs73: {
    slice: "aml-mds-treatment",
    population: amlFitHighRisk,
    intervention: ["cpx-351"],
    comparator: ["cytarabine-7-3"],
    comparatorKind: "active",
  },
  progaitExercise: {
    slice: "bone-sarcoma",
    population: osteoPostop,
    intervention: [...exerciseIntervention],
    comparator: [],
    comparatorKind: "observation",
    regimen: "eight-week-exercise-versus-control",
  },
};

type LimitKey =
  | "compleementSingleArm"
  | "compleementSubgroup"
  | "kn048JpSuperseded"
  | "kn048JpSafety"
  | "cpx351PostHoc"
  | "cpx351PostHct"
  | "progaitPilot";

const limits: Record<LimitKey, string> = {
  compleementSingleArm: "Single-arm, open-label Spanish sub-population without a comparator arm.",
  compleementSubgroup: "Exploratory age subgroup within a single-arm, open-label Spanish sub-population without a comparator arm.",
  kn048JpSuperseded: "Exploratory Japanese subgroup with no formal hypothesis testing, small arm sizes, and superseded by the five-year Japanese follow-up of KEYNOTE-048.",
  kn048JpSafety: "Small regional safety cohort from an open-label three-arm trial, superseded by the five-year Japanese follow-up.",
  cpx351PostHoc: "Post hoc European LeukemiaNet risk reclassification without formal interaction testing or printed hazard ratio confidence intervals in the text.",
  cpx351PostHct: "Post hoc post-randomisation subset restricted to patients who proceeded to haematopoietic cell transplantation.",
  progaitPilot: "Very small pilot randomised trial with no statistically significant between-group differences and baseline imbalances.",
};

const additions = {
  "metastatic-hrpos": {
    cohorts: [
      { id: "p648-compleement1-es", trial: "compleement-1", description: "Spanish sub-population of CompLEEment-1 with HR-positive, HER2-negative advanced breast cancer treated with ribociclib plus letrozole", n: 526 },
      { id: "p648-compleement1-es-over70", trial: "compleement-1", containedIn: "p648-compleement1-es", description: "Spanish sub-population of CompLEEment-1 aged over 70 years", n: 75 },
      { id: "p648-compleement1-es-measurable", trial: "compleement-1", containedIn: "p648-compleement1-es", description: "Spanish sub-population of CompLEEment-1 with measurable disease at baseline" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "hnscc-treatment": {
    cohorts: [
      { id: "p648-kn048-jp-2019", trial: "keynote-048", containedIn: "hn-k048", description: "Japanese subgroup of KEYNOTE-048 at the February 2019 data cut-off (pembrolizumab 23, pembrolizumab-chemotherapy 25, EXTREME 19)", n: 67 },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "aml-mds-treatment": {
    cohorts: [
      { id: "p648-cpx351-eln-fav", trial: "cpx-351-301", containedIn: "aml-cpx-351", description: "CPX-351 Study 301 post hoc ELN favorable-risk subgroup (CPX-351 10, 7 + 3 7)", n: 17 },
      { id: "p648-cpx351-eln-int", trial: "cpx-351-301", containedIn: "aml-cpx-351", description: "CPX-351 Study 301 post hoc ELN intermediate-risk subgroup (CPX-351 40, 7 + 3 41)", n: 81 },
      { id: "p648-cpx351-eln-adv", trial: "cpx-351-301", containedIn: "aml-cpx-351", description: "CPX-351 Study 301 post hoc ELN adverse-risk subgroup (CPX-351 99, 7 + 3 100)", n: 199 },
      { id: "p648-cpx351-eln-adv-tp53wt", trial: "cpx-351-301", containedIn: "p648-cpx351-eln-adv", description: "CPX-351 Study 301 post hoc ELN adverse-risk subgroup without TP53 mutations (CPX-351 75, 7 + 3 69)", n: 144 },
      { id: "p648-cpx351-eln-adv-tp53mut", trial: "cpx-351-301", containedIn: "p648-cpx351-eln-adv", description: "CPX-351 Study 301 post hoc ELN adverse-risk subgroup with TP53 mutations (CPX-351 24, 7 + 3 31)", n: 55 },
      { id: "p648-cpx351-eln-int-hct", trial: "cpx-351-301", containedIn: "p648-cpx351-eln-int", description: "CPX-351 Study 301 intermediate-risk patients who proceeded to HCT (CPX-351 14, 7 + 3 14)", n: 28 },
      { id: "p648-cpx351-eln-adv-hct", trial: "cpx-351-301", containedIn: "p648-cpx351-eln-adv", description: "CPX-351 Study 301 adverse-risk patients who proceeded to HCT (CPX-351 32, 7 + 3 24)", n: 56 },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "bone-sarcoma": {
    cohorts: [
      { id: "p648-progait-itt", trial: "progait", description: "Adolescent and young adult survivors of lower-extremity osteosarcoma with knee megaendoprosthesis in proGAIT pilot RCT (exercise 6, control 5)", n: 11 },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const readings: readonly PoolReading<DesignKey, LimitKey>[] = [
  // Paper 1 (36206609): CompLEEment-1 Spanish sub-population
  [
    "36206609-ae-any",
    "compleementEs",
    "adverse-event",
    "compleementSingleArm",
    "In the Spanish sub-population of CompLEEment-1 treated with ribociclib plus letrozole for HR-positive, HER2-negative advanced breast cancer, any-grade adverse events occurred in 521 of 526 patients (99.0%).",
  ],
  [
    "36206609-ae-g3plus",
    "compleementEs",
    "adverse-event",
    "compleementSingleArm",
    "In the Spanish sub-population of CompLEEment-1 treated with ribociclib plus letrozole for HR-positive, HER2-negative advanced breast cancer, Grade 3 or higher adverse events occurred in 401 of 526 patients (76.2%).",
  ],
  [
    "36206609-trae-g3plus",
    "compleementEs",
    "adverse-event",
    "compleementSingleArm",
    "In the Spanish sub-population of CompLEEment-1 treated with ribociclib plus letrozole for HR-positive, HER2-negative advanced breast cancer, Grade 3 or higher treatment-related adverse events occurred in 352 of 526 patients (66.9%).",
  ],
  [
    "36206609-sae-any",
    "compleementEs",
    "adverse-event",
    "compleementSingleArm",
    "In the Spanish sub-population of CompLEEment-1 treated with ribociclib plus letrozole for HR-positive, HER2-negative advanced breast cancer, serious adverse events occurred in 112 of 526 patients (21.3%).",
  ],
  [
    "36206609-sae-trae",
    "compleementEs",
    "adverse-event",
    "compleementSingleArm",
    "In the Spanish sub-population of CompLEEment-1 treated with ribociclib plus letrozole for HR-positive, HER2-negative advanced breast cancer, treatment-related serious adverse events occurred in 19 of 526 patients (3.6%).",
  ],
  [
    "36206609-ae-fatal",
    "compleementEs",
    "adverse-event",
    "compleementSingleArm",
    "In the Spanish sub-population of CompLEEment-1 treated with ribociclib plus letrozole for HR-positive, HER2-negative advanced breast cancer, fatal serious adverse events occurred in 10 of 526 patients (1.9%).",
  ],
  [
    "36206609-trae-fatal",
    "compleementEs",
    "adverse-event",
    "compleementSingleArm",
    "In the Spanish sub-population of CompLEEment-1 treated with ribociclib plus letrozole for HR-positive, HER2-negative advanced breast cancer, treatment-related fatal serious adverse events occurred in 2 of 526 patients (0.4%).",
  ],
  [
    "36206609-ae-disc",
    "compleementEs",
    "treatment-discontinuation",
    "compleementSingleArm",
    "In the Spanish sub-population of CompLEEment-1 treated with ribociclib plus letrozole for HR-positive, HER2-negative advanced breast cancer, adverse events led to treatment discontinuation in 83 of 526 patients (15.8%).",
  ],
  [
    "36206609-trae-disc",
    "compleementEs",
    "treatment-discontinuation",
    "compleementSingleArm",
    "In the Spanish sub-population of CompLEEment-1 treated with ribociclib plus letrozole for HR-positive, HER2-negative advanced breast cancer, treatment-related adverse events led to discontinuation in 63 of 526 patients (12.0%).",
  ],
  [
    "36206609-ae-dose-adj",
    "compleementEs",
    "adverse-event",
    "compleementSingleArm",
    "In the Spanish sub-population of CompLEEment-1 treated with ribociclib plus letrozole for HR-positive, HER2-negative advanced breast cancer, adverse events led to dose adjustment or interruption in 390 of 526 patients (74.1%).",
  ],
  [
    "36206609-neutropenia-g3plus",
    "compleementEs",
    "adverse-event",
    "compleementSingleArm",
    "In the Spanish sub-population of CompLEEment-1 treated with ribociclib plus letrozole for HR-positive, HER2-negative advanced breast cancer, Grade 3 or higher neutropenia occurred in 313 of 526 patients (59.5%).",
  ],
  [
    "36206609-neutropenia-g3plus-over70",
    "compleementEs",
    "adverse-event",
    "compleementSubgroup",
    "In the Spanish sub-population of CompLEEment-1 aged over 70 years treated with ribociclib plus letrozole, Grade 3 or higher neutropenia occurred in 48 of 75 patients (64.0%).",
  ],
  [
    "36206609-aesi-qtcf",
    "compleementEs",
    "cardiac-event",
    "compleementSingleArm",
    "In the Spanish sub-population of CompLEEment-1 treated with ribociclib plus letrozole for HR-positive, HER2-negative advanced breast cancer, all-grade QTcF prolongation occurred in 21 of 526 patients (4.0%).",
  ],
  [
    "36206609-ttp-12m",
    "compleementEs",
    "clinical-progression",
    "compleementSingleArm",
    "In the Spanish sub-population of CompLEEment-1 treated with ribociclib plus letrozole (526 patients), Kaplan-Meier event-free probability for time to progression at 12 months was 77.0% (95% CI 72.8 to 80.7).",
  ],
  [
    "36206609-ttp-24m",
    "compleementEs",
    "clinical-progression",
    "compleementSingleArm",
    "In the Spanish sub-population of CompLEEment-1 treated with ribociclib plus letrozole (526 patients), Kaplan-Meier event-free probability for time to progression at 24 months was 54.9% (95% CI 49.5 to 60.0).",
  ],
  [
    "36206609-orr",
    "compleementEs",
    "objective-response",
    "compleementSingleArm",
    "In the Spanish sub-population of CompLEEment-1 with measurable disease at baseline treated with ribociclib plus letrozole, the overall response rate was 46.6% (95% CI 40.9 to 52.5).",
  ],
  [
    "36206609-cr",
    "compleementEs",
    "complete-response",
    "compleementSingleArm",
    "In the Spanish sub-population of CompLEEment-1 with measurable disease at baseline treated with ribociclib plus letrozole, complete response occurred in 3.4% of patients.",
  ],

  // Paper 2 (36264378): KEYNOTE-048 Japanese subgroup (earlier cut, superseded by 5-year follow-up)
  [
    "36264378-pembro-cps20-os-hr",
    "kn048MonoCps20",
    "overall-survival",
    "kn048JpSuperseded",
    "In the Japanese subgroup of KEYNOTE-048 with PD-L1 CPS 20 or more, the overall survival hazard ratio for pembrolizumab monotherapy versus EXTREME was 0.29 (95% CI 0.09 to 0.89).",
  ],
  [
    "36264378-pembro-cps1-os-hr",
    "kn048MonoCps1",
    "overall-survival",
    "kn048JpSuperseded",
    "In the Japanese subgroup of KEYNOTE-048 with PD-L1 CPS 1 or more, the overall survival hazard ratio for pembrolizumab monotherapy versus EXTREME was 0.66 (95% CI 0.31 to 1.41), which crosses no effect.",
  ],
  [
    "36264378-pembro-total-os-hr",
    "kn048MonoTotal",
    "overall-survival",
    "kn048JpSuperseded",
    "In the total Japanese subgroup of KEYNOTE-048, the overall survival hazard ratio for pembrolizumab monotherapy versus EXTREME was 0.51 (95% CI 0.25 to 1.05), which crosses no effect.",
  ],
  [
    "36264378-pembrochemo-cps20-os-hr",
    "kn048ComboCps20",
    "overall-survival",
    "kn048JpSuperseded",
    "In the Japanese subgroup of KEYNOTE-048 with PD-L1 CPS 20 or more, the overall survival hazard ratio for pembrolizumab plus chemotherapy versus EXTREME was 0.72 (95% CI 0.23 to 2.19), which crosses no effect.",
  ],
  [
    "36264378-pembrochemo-cps1-os-hr",
    "kn048ComboCps1",
    "overall-survival",
    "kn048JpSuperseded",
    "In the Japanese subgroup of KEYNOTE-048 with PD-L1 CPS 1 or more, the overall survival hazard ratio for pembrolizumab plus chemotherapy versus EXTREME was 1.19 (95% CI 0.55 to 2.58), which crosses no effect.",
  ],
  [
    "36264378-pembrochemo-total-os-hr",
    "kn048ComboTotal",
    "overall-survival",
    "kn048JpSuperseded",
    "In the total Japanese subgroup of KEYNOTE-048, the unadjusted overall survival hazard ratio for pembrolizumab plus chemotherapy versus EXTREME was 1.10 (95% CI 0.55 to 2.22), which crosses no effect.",
  ],
  [
    "36264378-pembro-cps20-pfs-hr",
    "kn048MonoCps20",
    "progression-free-survival",
    "kn048JpSuperseded",
    "In the Japanese subgroup of KEYNOTE-048 with PD-L1 CPS 20 or more, the progression-free survival hazard ratio for pembrolizumab monotherapy versus EXTREME was 0.57 (95% CI 0.22 to 1.43), which crosses no effect.",
  ],
  [
    "36264378-pembro-total-pfs-hr",
    "kn048MonoTotal",
    "progression-free-survival",
    "kn048JpSuperseded",
    "In the total Japanese subgroup of KEYNOTE-048, the progression-free survival hazard ratio for pembrolizumab monotherapy versus EXTREME was 1.19 (95% CI 0.64 to 2.23), which crosses no effect.",
  ],
  [
    "36264378-pembrochemo-cps20-pfs-hr",
    "kn048ComboCps20",
    "progression-free-survival",
    "kn048JpSuperseded",
    "In the Japanese subgroup of KEYNOTE-048 with PD-L1 CPS 20 or more, the progression-free survival hazard ratio for pembrolizumab plus chemotherapy versus EXTREME was 0.34 (95% CI 0.09 to 1.19), which crosses no effect.",
  ],
  [
    "36264378-pembrochemo-total-pfs-hr",
    "kn048ComboTotal",
    "progression-free-survival",
    "kn048JpSuperseded",
    "In the total Japanese subgroup of KEYNOTE-048, the progression-free survival hazard ratio for pembrolizumab plus chemotherapy versus EXTREME was 0.72 (95% CI 0.37 to 1.39), which crosses no effect.",
  ],
  [
    "36264378-trae-g35",
    "kn048ThreeArm",
    "adverse-event",
    "kn048JpSafety",
    "In the Japanese safety population of KEYNOTE-048, Grade 3 to 5 treatment-related adverse events occurred in 5 of 23 patients (22%) with pembrolizumab monotherapy, 19 of 25 (76%) with pembrolizumab plus chemotherapy, and 17 of 19 (89%) with EXTREME.",
  ],
  [
    "36264378-trae-disc",
    "kn048ThreeArm",
    "treatment-discontinuation",
    "kn048JpSafety",
    "In the Japanese safety population of KEYNOTE-048, treatment-related adverse events led to discontinuation of any drug in 2 of 23 patients (9%) with pembrolizumab monotherapy, 1 of 25 (4%) with pembrolizumab plus chemotherapy, and 3 of 19 (16%) with EXTREME.",
  ],
  [
    "36264378-imae-any",
    "kn048ThreeArm",
    "adverse-event",
    "kn048JpSafety",
    "In the Japanese safety population of KEYNOTE-048, immune-mediated adverse events and infusion reactions occurred in 35% of 23 patients with pembrolizumab monotherapy, 32% of 25 with pembrolizumab plus chemotherapy, and 21% of 19 with EXTREME.",
  ],

  // Paper 3 (36289532): CPX-351 Study 301 post hoc ELN risk subgroups
  [
    "36289532-fav-cr-cri",
    "cpx351Vs73",
    "complete-response",
    "cpx351PostHoc",
    "In the post hoc favorable-risk subgroup of the phase 3 CPX-351 versus 7 + 3 AML trial, complete remission or CRi occurred in 9 of 10 patients (90%) with CPX-351 and 6 of 7 (86%) with 7 + 3.",
  ],
  [
    "36289532-int-cr-cri",
    "cpx351Vs73",
    "complete-response",
    "cpx351PostHoc",
    "In the post hoc intermediate-risk subgroup of the phase 3 CPX-351 versus 7 + 3 AML trial, complete remission or CRi occurred in 58% of 40 patients with CPX-351 and 39% of 41 with 7 + 3.",
  ],
  [
    "36289532-adv-cr-cri",
    "cpx351Vs73",
    "complete-response",
    "cpx351PostHoc",
    "In the post hoc adverse-risk subgroup of the phase 3 CPX-351 versus 7 + 3 AML trial, complete remission or CRi occurred in 41% of 99 patients with CPX-351 and 26% of 100 with 7 + 3.",
  ],
  [
    "36289532-adv-tp53wt-cr-cri",
    "cpx351Vs73",
    "complete-response",
    "cpx351PostHoc",
    "In the post hoc adverse-risk subgroup without TP53 mutations in the CPX-351 versus 7 + 3 AML trial, complete remission or CRi occurred in 33 of 75 patients (44%) with CPX-351 and 15 of 69 (22%) with 7 + 3.",
  ],
  [
    "36289532-adv-tp53mut-cr-cri",
    "cpx351Vs73",
    "complete-response",
    "cpx351PostHoc",
    "In the post hoc adverse-risk subgroup with TP53 mutations in the CPX-351 versus 7 + 3 AML trial, complete remission or CRi occurred in 8 of 24 patients (33%) with CPX-351 and 11 of 31 (35%) with 7 + 3.",
  ],
  [
    "36289532-int-os-median",
    "cpx351Vs73",
    "overall-survival",
    "cpx351PostHoc",
    "In the post hoc intermediate-risk subgroup of the phase 3 CPX-351 versus 7 + 3 AML trial, median overall survival was 11.86 months with CPX-351 (40 patients) and 7.75 months with 7 + 3 (41 patients).",
  ],
  [
    "36289532-adv-os-median",
    "cpx351Vs73",
    "overall-survival",
    "cpx351PostHoc",
    "In the post hoc adverse-risk subgroup of the phase 3 CPX-351 versus 7 + 3 AML trial, median overall survival was 7.59 months with CPX-351 (99 patients) and 5.52 months with 7 + 3 (100 patients).",
  ],
  [
    "36289532-int-os-5yr",
    "cpx351Vs73",
    "overall-survival",
    "cpx351PostHoc",
    "In the post hoc intermediate-risk subgroup of the phase 3 CPX-351 versus 7 + 3 AML trial, Kaplan-Meier five-year survival was 20% with CPX-351 (40 patients) and 10% with 7 + 3 (41 patients).",
  ],
  [
    "36289532-adv-os-5yr",
    "cpx351Vs73",
    "overall-survival",
    "cpx351PostHoc",
    "In the post hoc adverse-risk subgroup of the phase 3 CPX-351 versus 7 + 3 AML trial, Kaplan-Meier five-year survival was 15% with CPX-351 (99 patients) and 5% with 7 + 3 (100 patients).",
  ],
  [
    "36289532-adv-tp53wt-os-median",
    "cpx351Vs73",
    "overall-survival",
    "cpx351PostHoc",
    "In the post hoc adverse-risk subgroup without TP53 mutations in the CPX-351 versus 7 + 3 AML trial, median overall survival was 9.6 months with CPX-351 (75 patients) and 5.6 months with 7 + 3 (69 patients).",
  ],
  [
    "36289532-adv-tp53mut-os-median",
    "cpx351Vs73",
    "overall-survival",
    "cpx351PostHoc",
    "In the post hoc adverse-risk subgroup with TP53 mutations in the CPX-351 versus 7 + 3 AML trial, median overall survival was 5.0 months with CPX-351 (24 patients) and 5.1 months with 7 + 3 (31 patients).",
  ],
  [
    "36289532-int-hct-rate",
    "cpx351Vs73",
    "treatment-received",
    "cpx351PostHoc",
    "In the post hoc intermediate-risk subgroup of the phase 3 CPX-351 versus 7 + 3 AML trial, 14 of 40 patients (35%) with CPX-351 and 14 of 41 (34%) with 7 + 3 proceeded to HCT.",
  ],
  [
    "36289532-adv-hct-rate",
    "cpx351Vs73",
    "treatment-received",
    "cpx351PostHoc",
    "In the post hoc adverse-risk subgroup of the phase 3 CPX-351 versus 7 + 3 AML trial, 32 of 99 patients (32%) with CPX-351 and 24 of 100 (24%) with 7 + 3 proceeded to HCT.",
  ],
  [
    "36289532-int-hct-os-median",
    "cpx351Vs73",
    "overall-survival",
    "cpx351PostHct",
    "In the post hoc intermediate-risk subgroup of the CPX-351 versus 7 + 3 AML trial who proceeded to HCT (14 per arm), median overall survival landmarked from HCT was not reached with CPX-351 and 13.57 months with 7 + 3.",
  ],
  [
    "36289532-adv-hct-os-median",
    "cpx351Vs73",
    "overall-survival",
    "cpx351PostHct",
    "In the post hoc adverse-risk subgroup of the CPX-351 versus 7 + 3 AML trial who proceeded to HCT, median overall survival landmarked from HCT was 43.14 months with CPX-351 (32 patients) and 7.08 months with 7 + 3 (24 patients).",
  ],
  [
    "36289532-int-early-mortality-d30",
    "cpx351Vs73",
    "early-death",
    "cpx351PostHoc",
    "In the post hoc intermediate-risk subgroup of the CPX-351 versus 7 + 3 AML trial, Day 30 early mortality was 5% with CPX-351 and 13% with 7 + 3.",
  ],
  [
    "36289532-adv-early-mortality-d30",
    "cpx351Vs73",
    "early-death",
    "cpx351PostHoc",
    "In the post hoc adverse-risk subgroup of the CPX-351 versus 7 + 3 AML trial, Day 30 early mortality was 6% with CPX-351 and 11% with 7 + 3.",
  ],
  [
    "36289532-int-serious-fn",
    "cpx351Vs73",
    "adverse-event",
    "cpx351PostHoc",
    "In the post hoc intermediate-risk subgroup of the CPX-351 versus 7 + 3 AML trial, serious febrile neutropenia occurred in 13% of patients in both arms.",
  ],
  [
    "36289532-adv-serious-fn",
    "cpx351Vs73",
    "adverse-event",
    "cpx351PostHoc",
    "In the post hoc adverse-risk subgroup of the CPX-351 versus 7 + 3 AML trial, serious febrile neutropenia occurred in 4% of patients with CPX-351 and 2% with 7 + 3.",
  ],

  // Paper 4 (36290890): proGAIT pilot RCT (bind QoL; gait/mobility/functional scores remain unbound at paper level)
  [
    "36290890-qol-t1",
    "progaitExercise",
    "quality-of-life",
    "progaitPilot",
    "In the proGAIT pilot randomised trial of young osteosarcoma survivors with a knee megaendoprosthesis, post-intervention mean Quality of Life score was 83.3 in the exercise group (6 patients) and 84.3 in the control group (5 patients), with no statistically significant difference.",
  ],
];

export const pool648 = definePool({
  pool: 648,
  results: batch,
  designs,
  limits,
  additions,
  readings,
  rules: {
    applicability(r) {
      const notes: Record<string, string> = {};
      if (r.id.startsWith("36264378-")) {
        if ("subgroup" in r && r.subgroup) {
          notes.subgroup = "Regional Japanese subgroup from the global KEYNOTE-048 trial.";
        }
        if (r.analysis === "exploratory") {
          notes.analysis = "Exploratory regional analysis without formal hypothesis testing.";
        }
        if (r.kind === "relative-effect" && intervalSpansOne(r)) {
          notes.imprecise = "Confidence interval spans no effect in this small regional subgroup.";
        }
      } else if (r.id.startsWith("36289532-")) {
        notes.subgroup = "Post hoc European LeukemiaNet risk reclassification of CPX-351 Study 301.";
        if (!r.id.includes("-hct-os-")) {
          notes.analysis = "Post hoc subgroup reclassification without formal interaction testing.";
        }
      } else if (r.id.startsWith("36206609-")) {
        if ("subgroup" in r && r.subgroup) {
          notes.subgroup = "Exploratory age subgroup within the Spanish sub-population of CompLEEment-1.";
        }
      } else if (r.id.startsWith("36290890-")) {
        notes.imprecise = "Pilot sample of 11 participants with wide confidence intervals and no statistically significant between-group change.";
      }
      return notes;
    },
    kind(r, c) {
      if (r.endpointType === "safety" || c.endpoint === "treatment-discontinuation" || c.endpoint === "cardiac-event" || c.endpoint === "early-death") {
        return "safety";
      }
      if (r.id.startsWith("36206609-") || r.id.startsWith("36289532-") || r.id.startsWith("36290890-")) {
        return "rate";
      }
      if (descriptiveAnalysis(r)) return "rate";
      return "effect";
    },
    inference(r) {
      if (r.id.startsWith("36206609-")) return "single-arm";
      if (r.id.startsWith("36289532-") && r.id.includes("-hct-os-")) return "observational-comparison";
      if (r.id.startsWith("36289532-") || r.id.startsWith("36264378-")) return "randomized-subgroup";
      return "randomized-comparison";
    },
    uncontrolled: {
      when: (r) => r.id.startsWith("36206609-"),
      note: "No concurrent control arm in CompLEEment-1.",
    },
  },
});
