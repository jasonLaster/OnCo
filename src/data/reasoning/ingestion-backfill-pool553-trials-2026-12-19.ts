import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool553-trials-2026-12-19.json";
import { definePool, descriptiveAnalysis, intervalSpansOne, type PoolDesign, type PoolReading, type SliceAdditions } from "./ingestion-pool";

// Paper 1 (39325020): EMPOWER-Cervical (NCT03257267) Japanese subgroup (and restated overall Jan 2021 cut)
const cervicalLater: Situation = {
  cancer: "recurrent-metastatic-cervical-cancer",
  phase: ["metastatic-later-line"],
};
const singleAgentChemo: InterventionItem[] = [{ kind: "strategy", id: "investigator-choice-single-agent-chemotherapy" }];

// Paper 2 (39360943): NCT01774721 (ARCHER) post hoc skin-AE analysis in dacomitinib arm
const nsclcEgfrFirst: Situation = {
  cancer: "nsclc",
  clinicalStage: ["III", "IV"],
  phase: ["metastatic-first-line"],
  driverAlteration: ["egfr-sensitizing"],
};
const skinAeObs: InterventionItem[] = [{ kind: "observation", id: "dacomitinib-with-skin-adverse-event" }];
const noSkinAeObs: InterventionItem[] = [{ kind: "observation", id: "dacomitinib-without-skin-adverse-event" }];

// Paper 3 (39377880): KEYNOTE-913 single-arm first-line Merkel cell carcinoma
const mccFirstLine: Situation = {
  cancer: "merkel-cell-carcinoma",
  mccSetting: ["recurrent-locally-advanced", "metastatic"],
  mccPriorSystemic: ["none"],
};

// Paper 4 (39382718): KEYNOTE-048 Japanese subgroup 5-year follow-up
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

type DesignKey =
  | "empowerCervical"
  | "archerDacoSingle"
  | "archerSkinAe"
  | "keynote913"
  | "kn048MonoCps20"
  | "kn048MonoCps1"
  | "kn048MonoTotal"
  | "kn048ComboCps20"
  | "kn048ComboCps1"
  | "kn048ComboTotal"
  | "kn048ThreeArm";

const designs: Record<DesignKey, PoolDesign> = {
  empowerCervical: {
    slice: "gynae-endometrial-cervical",
    population: cervicalLater,
    intervention: ["cemiplimab"],
    comparator: [...singleAgentChemo],
    comparatorKind: "active",
  },
  archerDacoSingle: {
    slice: "metastatic-nsclc",
    population: nsclcEgfrFirst,
    intervention: ["dacomitinib"],
    comparator: [],
    comparatorKind: "none",
    regimen: "first-line-dacomitinib-arm-only",
  },
  archerSkinAe: {
    slice: "metastatic-nsclc",
    population: nsclcEgfrFirst,
    intervention: [...skinAeObs],
    comparator: [...noSkinAeObs],
    comparatorKind: "active",
    regimen: "dacomitinib-arm-stratified-by-skin-adverse-events",
  },
  keynote913: {
    slice: "cutaneous-scc-merkel",
    population: mccFirstLine,
    intervention: ["pembrolizumab"],
    comparator: [],
    comparatorKind: "none",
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
    regimen: "three-arm-japanese-population-pembrolizumab-pembro-chemo-and-extreme",
  },
};

const additions: SliceAdditions = {
  "gynae-endometrial-cervical": {
    cohorts: [
      { id: "p553-empower-cervical-1-overall-itt", trial: "empower-cervical-1", n: 608, description: "EMPOWER-Cervical (NCT03257267) overall intention-to-treat population: recurrent or metastatic cervical cancer progressing after first-line platinum chemotherapy." },
      { id: "p553-empower-cervical-1-overall-safety", trial: "empower-cervical-1", containedIn: "p553-empower-cervical-1-overall-itt", n: 590, description: "EMPOWER-Cervical (NCT03257267) overall safety analysis set (all randomised patients who received at least one dose)." },
      { id: "p553-empower-cervical-1-overall-responders", trial: "empower-cervical-1", containedIn: "p553-empower-cervical-1-overall-itt", n: 69, description: "EMPOWER-Cervical (NCT03257267) overall population confirmed objective responders." },
      { id: "p553-empower-cervical-1-overall-ada", trial: "empower-cervical-1", containedIn: "p553-empower-cervical-1-overall-safety", n: 206, description: "EMPOWER-Cervical (NCT03257267) overall cemiplimab antidrug antibody evaluable set." },
      { id: "p553-empower-cervical-1-jp-itt", trial: "empower-cervical-1", containedIn: "p553-empower-cervical-1-overall-itt", n: 56, description: "EMPOWER-Cervical (NCT03257267) post hoc Japanese subgroup intention-to-treat population." },
      { id: "p553-empower-cervical-1-jp-safety", trial: "empower-cervical-1", containedIn: "p553-empower-cervical-1-jp-itt", n: 56, description: "EMPOWER-Cervical (NCT03257267) post hoc Japanese subgroup safety analysis set." },
      { id: "p553-empower-cervical-1-jp-ada", trial: "empower-cervical-1", containedIn: "p553-empower-cervical-1-jp-safety", n: 25, description: "EMPOWER-Cervical (NCT03257267) Japanese cemiplimab antidrug antibody evaluable set." },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-nsclc": {
    cohorts: [
      { id: "p553-archer1050-daco-os-cut", trial: "nct01774721", n: 227, description: "NCT01774721 (ARCHER) dacomitinib arm intention-to-treat and safety population at the May 2019 overall survival cut-off." },
      { id: "p553-archer1050-daco-pfs-cut", trial: "nct01774721", overlapsWith: ["p553-archer1050-daco-os-cut"], n: 227, description: "NCT01774721 (ARCHER) dacomitinib arm intention-to-treat population at the July 2016 progression-free survival and response cut-off." },
      { id: "p553-archer1050-daco-lm3", trial: "nct01774721", containedIn: "p553-archer1050-daco-os-cut", description: "NCT01774721 (ARCHER) dacomitinib arm patients remaining at risk at the three-month landmark." },
      { id: "p553-archer1050-daco-lm6", trial: "nct01774721", containedIn: "p553-archer1050-daco-lm3", description: "NCT01774721 (ARCHER) dacomitinib arm patients remaining at risk at the six-month landmark." },
      { id: "p553-archer1050-daco-exp-c1", trial: "nct01774721", containedIn: "p553-archer1050-daco-os-cut", n: 220, description: "NCT01774721 (ARCHER) dacomitinib arm patients evaluated for cumulative exposure at cycle one." },
      { id: "p553-archer1050-daco-exp-c3", trial: "nct01774721", containedIn: "p553-archer1050-daco-exp-c1", n: 197, description: "NCT01774721 (ARCHER) dacomitinib arm patients evaluated for cumulative exposure at cycle three." },
      { id: "p553-archer1050-daco-exp-c6", trial: "nct01774721", containedIn: "p553-archer1050-daco-exp-c3", n: 181, description: "NCT01774721 (ARCHER) dacomitinib arm patients evaluated for cumulative exposure at cycle six." },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "cutaneous-scc-merkel": {
    cohorts: [
      { id: "p553-keynote913-treated", trial: "keynote-913", n: 55, description: "KEYNOTE-913 single-arm phase 3 treated population: previously untreated recurrent locally advanced or metastatic Merkel cell carcinoma." },
      { id: "p553-keynote913-postbaseline", trial: "keynote-913", containedIn: "p553-keynote913-treated", n: 49, description: "KEYNOTE-913 treated patients with at least one postbaseline target lesion assessment." },
      { id: "p553-keynote913-responders", trial: "keynote-913", containedIn: "p553-keynote913-treated", n: 27, description: "KEYNOTE-913 confirmed objective responders by blinded independent central review." },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "hnscc-treatment": {
    cohorts: [
      { id: "p553-kn048-jp-all", trial: "keynote-048", containedIn: "hn-k048", n: 67, description: "KEYNOTE-048 Japanese population across all three arms at five-year follow-up." },
      { id: "p553-kn048-jp-safety", trial: "keynote-048", containedIn: "p553-kn048-jp-all", n: 67, description: "KEYNOTE-048 Japanese as-treated safety population across all three arms." },
      { id: "p553-kn048-jp-pembro-total", trial: "keynote-048", containedIn: "p553-kn048-jp-all", n: 42, description: "KEYNOTE-048 Japanese total population comparing pembrolizumab monotherapy with EXTREME." },
      { id: "p553-kn048-jp-pembro-cps1", trial: "keynote-048", containedIn: ["p553-kn048-jp-pembro-total", "hn-k048-cps1"], n: 37, description: "KEYNOTE-048 Japanese PD-L1 CPS one or more subgroup comparing pembrolizumab monotherapy with EXTREME." },
      { id: "p553-kn048-jp-pembro-cps20", trial: "keynote-048", containedIn: ["p553-kn048-jp-pembro-cps1", "hn-k048-cps20"], n: 22, description: "KEYNOTE-048 Japanese PD-L1 CPS twenty or more subgroup comparing pembrolizumab monotherapy with EXTREME." },
      { id: "p553-kn048-jp-pembro-total-resp", trial: "keynote-048", containedIn: "p553-kn048-jp-pembro-total", n: 11, description: "KEYNOTE-048 Japanese total population confirmed responders (pembrolizumab monotherapy versus EXTREME)." },
      { id: "p553-kn048-jp-pembro-cps1-resp", trial: "keynote-048", containedIn: "p553-kn048-jp-pembro-cps1", n: 8, description: "KEYNOTE-048 Japanese PD-L1 CPS one or more confirmed responders (pembrolizumab monotherapy versus EXTREME)." },
      { id: "p553-kn048-jp-pembro-cps20-resp", trial: "keynote-048", containedIn: "p553-kn048-jp-pembro-cps20", n: 5, description: "KEYNOTE-048 Japanese PD-L1 CPS twenty or more confirmed responders (pembrolizumab monotherapy versus EXTREME)." },
      { id: "p553-kn048-jp-pembrochemo-total", trial: "keynote-048", containedIn: "p553-kn048-jp-all", n: 41, description: "KEYNOTE-048 Japanese total population comparing pembrolizumab plus chemotherapy with the EXTREME group used for that comparison. The paper does not explain why this group is smaller than the full Japanese EXTREME arm." },
      { id: "p553-kn048-jp-pembrochemo-cps1", trial: "keynote-048", containedIn: ["p553-kn048-jp-pembrochemo-total", "hn-k048-cps1"], n: 33, description: "KEYNOTE-048 Japanese PD-L1 CPS one or more subgroup comparing pembrolizumab plus chemotherapy with the EXTREME group used for that comparison. The paper does not explain why this group is smaller than the full Japanese EXTREME arm." },
      { id: "p553-kn048-jp-pembrochemo-cps20", trial: "keynote-048", containedIn: ["p553-kn048-jp-pembrochemo-cps1", "hn-k048-cps20"], n: 17, description: "KEYNOTE-048 Japanese PD-L1 CPS twenty or more subgroup comparing pembrolizumab plus chemotherapy with the EXTREME group used for that comparison. The paper does not explain why this group is smaller than the full Japanese EXTREME arm." },
      { id: "p553-kn048-jp-pembrochemo-total-resp", trial: "keynote-048", containedIn: "p553-kn048-jp-pembrochemo-total", n: 13, description: "KEYNOTE-048 Japanese total population confirmed responders (pembrolizumab plus chemotherapy versus EXTREME)." },
      { id: "p553-kn048-jp-pembrochemo-cps1-resp", trial: "keynote-048", containedIn: "p553-kn048-jp-pembrochemo-cps1", n: 9, description: "KEYNOTE-048 Japanese PD-L1 CPS one or more confirmed responders (pembrolizumab plus chemotherapy versus EXTREME)." },
      { id: "p553-kn048-jp-pembrochemo-cps20-resp", trial: "keynote-048", containedIn: "p553-kn048-jp-pembrochemo-cps20", n: 6, description: "KEYNOTE-048 Japanese PD-L1 CPS twenty or more confirmed responders (pembrolizumab plus chemotherapy versus EXTREME)." },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
};

const limits = {
  empJpImprecise: "This post hoc Japanese subgroup of EMPOWER-Cervical (NCT03257267) was small with shorter follow-up than the overall trial and no formal statistical testing, and the confidence interval crosses no effect.",
  empJpDesc: "This post hoc Japanese subgroup of EMPOWER-Cervical (NCT03257267) was small with shorter follow-up than the overall trial and no formal statistical testing.",
  empJpSafety: "This post hoc Japanese safety summary from open-label EMPOWER-Cervical (NCT03257267) was small and descriptive, and only gemcitabine or irinotecan were chosen in the chemotherapy arm in Japan.",
  empOverall: "These overall EMPOWER-Cervical (NCT03257267) figures come from the earlier interim cut-off reported alongside the Japanese subgroup rather than the later final overall survival analysis, and enrolled patients were immunotherapy-naive.",
  empOverallSafety: "This overall EMPOWER-Cervical (NCT03257267) safety summary comes from the open-label as-treated population at the earlier data cut-off.",
  archerIncidence: "This post hoc safety summary covers only the dacomitinib arm of open-label NCT01774721 (ARCHER), with different data cut-offs used for the overall survival and progression-free survival analyses.",
  archerOverallAssoc: "This post hoc, non-randomised comparison within the dacomitinib arm grouped patients by a post-baseline skin adverse event without stratification, adjustment for baseline imbalances, or multiplicity control, and is open to immortal-time bias (as shown by null three-month and six-month landmark progression-free survival results).",
  archerLmNull: "This post hoc, unadjusted landmark comparison within the dacomitinib arm excluded patients with earlier events, lacked printed landmark group sizes in text or tables, did not say whether its p values were one-sided or two-sided, and its confidence interval crosses no effect.",
  archerLmAssoc: "This post hoc, non-randomised landmark comparison within the dacomitinib arm was unadjusted for baseline prognostic imbalances or multiplicity, did not print landmark group sizes in text or tables, did not say whether its p values were one-sided or two-sided, and cannot establish a causal treatment effect.",
  kn913Eff: "KEYNOTE-913 was an open-label, single-arm study with a small adult cohort, no power calculation or formal statistical testing, no Merkel cell polyomavirus or PD-L1 data, and no explicit survival clock start in Methods.",
  kn913Safety: "KEYNOTE-913 was an open-label, single-arm study with a small treated cohort and no control arm for safety comparison.",
  kn048JpImprecise: "This exploratory five-year Japanese subgroup of KEYNOTE-048 was small with no formal hypothesis testing, baseline imbalances, substantial subsequent anti-PD-(L)1 use in the EXTREME arm, and a confidence interval crossing no effect.",
  kn048JpDesc: "This exploratory five-year Japanese subgroup of KEYNOTE-048 was small with no formal hypothesis testing, baseline imbalances, and substantial subsequent anti-PD-(L)1 use in the EXTREME arm.",
  kn048JpSafety: "This exploratory five-year Japanese safety summary from open-label KEYNOTE-048 was small and descriptive across all three treatment arms.",
  kn048JpSubseq: "This descriptive Japanese summary of subsequent therapy across all three arms of KEYNOTE-048 reflects post-progression clinical practice rather than randomised assignment and may confound overall survival comparisons.",
};

type LimitKey = keyof typeof limits;

const readings: readonly PoolReading<DesignKey, LimitKey>[] = [
  // =========================================================================
  // PMID 39325020: EMPOWER-Cervical (NCT03257267) Japanese subgroup (+ restated overall cut)
  // =========================================================================
  ["39325020-jp-os-hr", "empowerCervical", "overall-survival", "empJpImprecise",
    "In the post hoc Japanese subgroup of EMPOWER-Cervical (NCT03257267) (56 patients: 29 cemiplimab versus 27 investigator's choice single-agent chemotherapy) for recurrent or metastatic cervical cancer after platinum, the overall survival hazard ratio was 0.86 (95% CI 0.43 to 1.68), which crosses no effect."],
  ["39325020-jp-os-median", "empowerCervical", "overall-survival", "empJpDesc",
    "In the post hoc Japanese subgroup of EMPOWER-Cervical (NCT03257267) for recurrent or metastatic cervical cancer after platinum, median overall survival from randomisation was 8.4 months (95% CI 7.0 to not evaluable) among 29 assigned cemiplimab versus 9.4 months (95% CI 5.4 to 14.9) among 27 assigned single-agent chemotherapy."],
  ["39325020-jp-pfs-hr", "empowerCervical", "progression-free-survival", "empJpImprecise",
    "In the post hoc Japanese subgroup of EMPOWER-Cervical (NCT03257267) (56 patients: 29 cemiplimab versus 27 single-agent chemotherapy) for recurrent or metastatic cervical cancer after platinum, the progression-free survival hazard ratio was 0.90 (95% CI 0.50 to 1.61), which crosses no effect."],
  ["39325020-jp-pfs-median", "empowerCervical", "progression-free-survival", "empJpDesc",
    "In the post hoc Japanese subgroup of EMPOWER-Cervical (NCT03257267) for recurrent or metastatic cervical cancer after platinum, median progression-free survival from randomisation was 4.0 months (95% CI 1.4 to 8.2) among 29 assigned cemiplimab versus 3.7 months (95% CI 1.8 to 4.2) among 27 assigned single-agent chemotherapy."],
  ["39325020-jp-orr", "empowerCervical", "objective-response", "empJpDesc",
    "In the post hoc Japanese subgroup of EMPOWER-Cervical (NCT03257267) for recurrent or metastatic cervical cancer after platinum, confirmed objective response occurred in 5 of 29 (17.2%, 95% CI 5.8 to 35.8) assigned cemiplimab versus 2 of 27 (7.4%, 95% CI 0.9 to 24.3) assigned single-agent chemotherapy."],
  ["39325020-jp-orr-or", "empowerCervical", "objective-response", "empJpImprecise",
    "In the post hoc Japanese subgroup of EMPOWER-Cervical (NCT03257267) (29 cemiplimab versus 27 single-agent chemotherapy) for recurrent or metastatic cervical cancer after platinum, the objective response odds ratio was 2.471 (95% CI 0.436 to 13.990), which crosses no effect."],
  ["39325020-jp-cr", "empowerCervical", "complete-response", "empJpDesc",
    "In the post hoc Japanese subgroup of EMPOWER-Cervical (NCT03257267) for recurrent or metastatic cervical cancer after platinum, confirmed complete response occurred in 1 of 29 (3.4%) assigned cemiplimab versus 1 of 27 (3.7%) assigned single-agent chemotherapy."],
  ["39325020-jp-teae-any", "empowerCervical", "adverse-event", "empJpSafety",
    "In the EMPOWER-Cervical (NCT03257267) Japanese safety population for recurrent or metastatic cervical cancer, any-grade treatment-emergent adverse events occurred in 23 of 29 (79.3%) treated with cemiplimab versus 27 of 27 (100%) treated with single-agent chemotherapy."],
  ["39325020-jp-teae-g35", "empowerCervical", "adverse-event", "empJpSafety",
    "In the EMPOWER-Cervical (NCT03257267) Japanese safety population for recurrent or metastatic cervical cancer, grade 3 to 5 treatment-emergent adverse events occurred in 11 of 29 (37.9%) treated with cemiplimab versus 18 of 27 (66.7%) treated with single-agent chemotherapy."],
  ["39325020-jp-teae-serious", "empowerCervical", "adverse-event", "empJpSafety",
    "In the EMPOWER-Cervical (NCT03257267) Japanese safety population for recurrent or metastatic cervical cancer, serious treatment-emergent adverse events occurred in 9 of 29 (31.0%) treated with cemiplimab versus 9 of 27 (33.3%) treated with single-agent chemotherapy."],
  ["39325020-jp-teae-disc", "empowerCervical", "treatment-discontinuation", "empJpSafety",
    "In the EMPOWER-Cervical (NCT03257267) Japanese safety population for recurrent or metastatic cervical cancer, treatment-emergent adverse events led to discontinuation in 1 of 29 (3.4%) treated with cemiplimab versus 3 of 27 (11.1%) treated with single-agent chemotherapy."],
  ["39325020-jp-teae-death", "empowerCervical", "adverse-event", "empJpSafety",
    "In the EMPOWER-Cervical (NCT03257267) Japanese safety population for recurrent or metastatic cervical cancer, treatment-emergent adverse events leading to death occurred in 0 of 29 treated with cemiplimab and 0 of 27 treated with single-agent chemotherapy."],
  ["39325020-jp-trae-any", "empowerCervical", "adverse-event", "empJpSafety",
    "In the EMPOWER-Cervical (NCT03257267) Japanese safety population for recurrent or metastatic cervical cancer, any-grade treatment-related adverse events occurred in 14 of 29 (48.3%) treated with cemiplimab versus 26 of 27 (96.3%) treated with single-agent chemotherapy."],
  ["39325020-jp-trae-g35", "empowerCervical", "adverse-event", "empJpSafety",
    "In the EMPOWER-Cervical (NCT03257267) Japanese safety population for recurrent or metastatic cervical cancer, grade 3 to 5 treatment-related adverse events occurred in 2 of 29 (6.9%) treated with cemiplimab versus 15 of 27 (55.6%) treated with single-agent chemotherapy."],
  ["39325020-jp-trae-serious", "empowerCervical", "adverse-event", "empJpSafety",
    "In the EMPOWER-Cervical (NCT03257267) Japanese safety population for recurrent or metastatic cervical cancer, serious treatment-related adverse events occurred in 2 of 29 (6.9%) treated with cemiplimab versus 3 of 27 (11.1%) treated with single-agent chemotherapy."],
  ["39325020-jp-trae-disc", "empowerCervical", "treatment-discontinuation", "empJpSafety",
    "In the EMPOWER-Cervical (NCT03257267) Japanese safety population for recurrent or metastatic cervical cancer, treatment-related adverse events led to discontinuation in 1 of 29 (3.4%) treated with cemiplimab versus 3 of 27 (11.1%) treated with single-agent chemotherapy."],
  ["39325020-jp-irae-any", "empowerCervical", "adverse-event", "empJpSafety",
    "In the EMPOWER-Cervical (NCT03257267) Japanese safety population for recurrent or metastatic cervical cancer, any-grade sponsor-identified immune-related adverse events occurred in 7 of 29 (24.1%) treated with cemiplimab versus 0 of 27 treated with single-agent chemotherapy."],
  ["39325020-jp-irae-g35", "empowerCervical", "adverse-event", "empJpSafety",
    "In the EMPOWER-Cervical (NCT03257267) Japanese safety population for recurrent or metastatic cervical cancer, grade 3 to 5 sponsor-identified immune-related adverse events occurred in 1 of 29 (3.4%) treated with cemiplimab versus 0 of 27 treated with single-agent chemotherapy."],
  ["39325020-jp-irae-disc", "empowerCervical", "treatment-discontinuation", "empJpSafety",
    "In the EMPOWER-Cervical (NCT03257267) Japanese safety population for recurrent or metastatic cervical cancer, sponsor-identified immune-related adverse events led to discontinuation in 1 of 29 (3.4%) treated with cemiplimab versus 0 of 27 treated with single-agent chemotherapy."],
  // Overall EMPOWER-Cervical (NCT03257267) comparison figures reported in 39325020
  ["39325020-overall-os-hr", "empowerCervical", "overall-survival", "empOverall",
    "At the January 2021 interim cut-off of the overall EMPOWER-Cervical (NCT03257267) trial of 608 patients with recurrent or metastatic cervical cancer after platinum, cemiplimab prolonged overall survival versus investigator's choice single-agent chemotherapy (HR 0.69, 95% CI 0.56 to 0.84, one-sided p < 0.001)."],
  ["39325020-overall-os-median", "empowerCervical", "overall-survival", "empOverall",
    "At the January 2021 interim cut-off of the overall EMPOWER-Cervical (NCT03257267) trial for recurrent or metastatic cervical cancer after platinum, median overall survival from randomisation was 12.0 months (95% CI 10.3 to 13.5) among 304 assigned cemiplimab versus 8.5 months (95% CI 7.5 to 9.6) among 304 assigned single-agent chemotherapy."],
  ["39325020-overall-pfs-hr", "empowerCervical", "progression-free-survival", "empOverall",
    "At the January 2021 interim cut-off of the overall EMPOWER-Cervical (NCT03257267) trial of 608 patients with recurrent or metastatic cervical cancer after platinum, cemiplimab improved progression-free survival versus single-agent chemotherapy (HR 0.75, 95% CI 0.63 to 0.89, one-sided p < 0.001)."],
  ["39325020-overall-pfs-median", "empowerCervical", "progression-free-survival", "empOverall",
    "At the January 2021 interim cut-off of the overall EMPOWER-Cervical (NCT03257267) trial for recurrent or metastatic cervical cancer after platinum, median progression-free survival from randomisation was 2.8 months (95% CI 2.6 to 3.9) among 304 assigned cemiplimab versus 2.9 months (95% CI 2.7 to 3.4) among 304 assigned single-agent chemotherapy."],
  ["39325020-overall-orr", "empowerCervical", "objective-response", "empOverall",
    "At the January 2021 interim cut-off of the overall EMPOWER-Cervical (NCT03257267) trial for recurrent or metastatic cervical cancer after platinum, confirmed objective response occurred in 50 of 304 (16.4%, 95% CI 12.5 to 21.1) assigned cemiplimab versus 19 of 304 (6.3%, 95% CI 3.8 to 9.6) assigned single-agent chemotherapy."],
  ["39325020-overall-orr-or", "empowerCervical", "objective-response", "empOverall",
    "At the January 2021 interim cut-off of the overall EMPOWER-Cervical (NCT03257267) trial (304 cemiplimab versus 304 single-agent chemotherapy) for recurrent or metastatic cervical cancer after platinum, cemiplimab increased the odds of objective response (OR 2.984, 95% CI 1.707 to 5.215)."],
  ["39325020-overall-teae-any", "empowerCervical", "adverse-event", "empOverallSafety",
    "At the January 2021 interim cut-off of the overall EMPOWER-Cervical (NCT03257267) safety population for recurrent or metastatic cervical cancer, any-grade treatment-emergent adverse events occurred in 265 of 300 (88.3%) treated with cemiplimab versus 265 of 290 (91.4%) treated with single-agent chemotherapy."],
  ["39325020-overall-teae-g35", "empowerCervical", "adverse-event", "empOverallSafety",
    "At the January 2021 interim cut-off of the overall EMPOWER-Cervical (NCT03257267) safety population for recurrent or metastatic cervical cancer, grade 3 to 5 treatment-emergent adverse events occurred in 135 of 300 (45.0%) treated with cemiplimab versus 155 of 290 (53.4%) treated with single-agent chemotherapy."],
  ["39325020-overall-teae-disc", "empowerCervical", "treatment-discontinuation", "empOverallSafety",
    "At the January 2021 interim cut-off of the overall EMPOWER-Cervical (NCT03257267) safety population for recurrent or metastatic cervical cancer, treatment-emergent adverse events led to discontinuation in 26 of 300 (8.7%) treated with cemiplimab versus 15 of 290 (5.2%) treated with single-agent chemotherapy."],
  ["39325020-overall-teae-death", "empowerCervical", "adverse-event", "empOverallSafety",
    "At the January 2021 interim cut-off of the overall EMPOWER-Cervical (NCT03257267) safety population for recurrent or metastatic cervical cancer, treatment-emergent adverse events leading to death occurred in 5 of 300 (1.7%) treated with cemiplimab versus 2 of 290 (0.7%) treated with single-agent chemotherapy."],
  ["39325020-overall-trae-any", "empowerCervical", "adverse-event", "empOverallSafety",
    "At the January 2021 interim cut-off of the overall EMPOWER-Cervical (NCT03257267) safety population for recurrent or metastatic cervical cancer, any-grade treatment-related adverse events occurred in 170 of 300 (56.7%) treated with cemiplimab versus 236 of 290 (81.4%) treated with single-agent chemotherapy."],
  ["39325020-overall-trae-g35", "empowerCervical", "adverse-event", "empOverallSafety",
    "At the January 2021 interim cut-off of the overall EMPOWER-Cervical (NCT03257267) safety population for recurrent or metastatic cervical cancer, grade 3 to 5 treatment-related adverse events occurred in 44 of 300 (14.7%) treated with cemiplimab versus 117 of 290 (40.3%) treated with single-agent chemotherapy."],
  ["39325020-overall-trae-disc", "empowerCervical", "treatment-discontinuation", "empOverallSafety",
    "At the January 2021 interim cut-off of the overall EMPOWER-Cervical (NCT03257267) safety population for recurrent or metastatic cervical cancer, treatment-related adverse events led to discontinuation in 17 of 300 (5.7%) treated with cemiplimab versus 10 of 290 (3.4%) treated with single-agent chemotherapy."],
  ["39325020-overall-trae-death", "empowerCervical", "adverse-event", "empOverallSafety",
    "At the January 2021 interim cut-off of the overall EMPOWER-Cervical (NCT03257267) safety population for recurrent or metastatic cervical cancer, treatment-related adverse events leading to death occurred in 0 of 300 treated with cemiplimab versus 2 of 290 (0.7%) treated with single-agent chemotherapy."],
  ["39325020-overall-irae-any", "empowerCervical", "adverse-event", "empOverallSafety",
    "At the January 2021 interim cut-off of the overall EMPOWER-Cervical (NCT03257267) safety population for recurrent or metastatic cervical cancer, any-grade sponsor-identified immune-related adverse events occurred in 47 of 300 (15.7%) treated with cemiplimab versus 2 of 290 (0.7%) treated with single-agent chemotherapy."],
  ["39325020-overall-irae-g35", "empowerCervical", "adverse-event", "empOverallSafety",
    "At the January 2021 interim cut-off of the overall EMPOWER-Cervical (NCT03257267) safety population for recurrent or metastatic cervical cancer, grade 3 to 5 sponsor-identified immune-related adverse events occurred in 16 of 300 (5.3%) treated with cemiplimab versus 2 of 290 (0.7%) treated with single-agent chemotherapy."],

  // =========================================================================
  // PMID 39360943: NCT01774721 (ARCHER) post hoc skin-AE analysis (all associational)
  // =========================================================================
  ["39360943-skin-ae-incidence", "archerDacoSingle", "adverse-event", "archerIncidence",
    "In the dacomitinib arm of NCT01774721 (ARCHER) for first-line EGFR-positive advanced NSCLC, 164 of 227 patients (72.2%) experienced an all-cause grade 2 or higher skin-related adverse event."],
  ["39360943-skin-ae-g3", "archerDacoSingle", "adverse-event", "archerIncidence",
    "In the dacomitinib arm of NCT01774721 (ARCHER) for first-line EGFR-positive advanced NSCLC, 62 of 227 patients (27.3%) experienced a maximum grade 3 skin-related adverse event."],
  ["39360943-pfs-hr-overall", "archerSkinAe", "progression-free-survival", "archerOverallAssoc",
    "In a post hoc analysis of 227 patients on first-line dacomitinib for EGFR-positive advanced NSCLC in NCT01774721 (ARCHER), experiencing a grade 2 or higher skin-related adverse event at any time was associated with a lower unstratified progression-free survival hazard ratio than not experiencing one (HR 0.639, 95% CI 0.439 to 0.928). The association was no longer clear in the three-month and six-month landmark analyses, where both intervals crossed no effect."],
  ["39360943-pfs-median-overall", "archerSkinAe", "progression-free-survival", "archerOverallAssoc",
    "In a post hoc analysis of first-line dacomitinib for EGFR-positive advanced NSCLC in NCT01774721 (ARCHER), median progression-free survival by blinded independent central review was 16.0 months among 162 patients with a grade 2 or higher skin-related adverse event versus 9.2 months among 65 without. The landmark analyses at three and six months showed no clear difference."],
  ["39360943-os-hr-overall", "archerSkinAe", "overall-survival", "archerOverallAssoc",
    "In a post hoc analysis of 227 patients on first-line dacomitinib for EGFR-positive advanced NSCLC in NCT01774721 (ARCHER) (164 with versus 63 without), experiencing a grade 2 or higher skin-related adverse event at any time was associated with a lower unstratified overall survival hazard ratio (HR 0.548, 95% CI 0.381 to 0.789). The association was weaker but remained in the three-month and six-month landmark analyses."],
  ["39360943-os-median-overall", "archerSkinAe", "overall-survival", "archerOverallAssoc",
    "In a post hoc analysis of first-line dacomitinib for EGFR-positive advanced NSCLC in NCT01774721 (ARCHER), median overall survival was 37.7 months among 164 patients with a grade 2 or higher skin-related adverse event versus 21.6 months among 63 without. The gap was smaller in the three-month and six-month landmark analyses."],
  ["39360943-orr", "archerSkinAe", "objective-response", "archerOverallAssoc",
    "In a post hoc analysis of first-line dacomitinib for EGFR-positive advanced NSCLC in NCT01774721 (ARCHER), objective response by blinded independent central review was 80.2% (95% CI 73.3 to 86.1) among 162 patients with a grade 2 or higher skin-related adverse event versus 61.5% (95% CI 48.6 to 73.3) among 65 without (nominal p = 0.0033)."],
  ["39360943-cr", "archerSkinAe", "complete-response", "archerOverallAssoc",
    "In a post hoc analysis of first-line dacomitinib for EGFR-positive advanced NSCLC in NCT01774721 (ARCHER), complete response by blinded independent central review occurred in 11 of 162 (6.8%) patients with a grade 2 or higher skin-related adverse event versus 1 of 65 (1.5%) without."],
  ["39360943-pfs-hr-lm3", "archerSkinAe", "progression-free-survival", "archerLmNull",
    "In the 3-month landmark analysis of first-line dacomitinib for EGFR-positive advanced NSCLC in NCT01774721 (ARCHER), the progression-free survival hazard ratio for patients with versus without a grade 2 or higher skin-related adverse event was 0.855 (95% CI 0.596 to 1.228, p = 0.1968), which crosses no effect."],
  ["39360943-pfs-median-lm3", "archerSkinAe", "progression-free-survival", "archerLmNull",
    "In the 3-month landmark analysis of first-line dacomitinib for EGFR-positive advanced NSCLC in NCT01774721 (ARCHER), median progression-free survival from the landmark was 13.6 months in patients with a grade 2 or higher skin-related adverse event versus 11.7 months in those without."],
  ["39360943-pfs-hr-lm6", "archerSkinAe", "progression-free-survival", "archerLmNull",
    "In the 6-month landmark analysis of first-line dacomitinib for EGFR-positive advanced NSCLC in NCT01774721 (ARCHER), the progression-free survival hazard ratio for patients with versus without a grade 2 or higher skin-related adverse event was 0.908 (95% CI 0.571 to 1.446, p = 0.3421), which crosses no effect."],
  ["39360943-pfs-median-lm6", "archerSkinAe", "progression-free-survival", "archerLmNull",
    "In the 6-month landmark analysis of first-line dacomitinib for EGFR-positive advanced NSCLC in NCT01774721 (ARCHER), median progression-free survival from the landmark was 12.5 months in patients with a grade 2 or higher skin-related adverse event versus 12.0 months in those without."],
  ["39360943-os-hr-lm3", "archerSkinAe", "overall-survival", "archerLmAssoc",
    "In the 3-month landmark analysis of first-line dacomitinib for EGFR-positive advanced NSCLC in NCT01774721 (ARCHER), having a grade 2 or higher skin-related adverse event was associated with a lower unstratified overall survival hazard ratio (HR 0.625, 95% CI 0.441 to 0.885, p = 0.0037)."],
  ["39360943-os-median-lm3", "archerSkinAe", "overall-survival", "archerLmAssoc",
    "In the 3-month landmark analysis of first-line dacomitinib for EGFR-positive advanced NSCLC in NCT01774721 (ARCHER), median overall survival from the landmark was 37.1 months in patients with a grade 2 or higher skin-related adverse event versus 25.7 months in those without."],
  ["39360943-os-hr-lm6", "archerSkinAe", "overall-survival", "archerLmAssoc",
    "In the 6-month landmark analysis of first-line dacomitinib for EGFR-positive advanced NSCLC in NCT01774721 (ARCHER), having a grade 2 or higher skin-related adverse event was associated with a lower unstratified overall survival hazard ratio (HR 0.649, 95% CI 0.446 to 0.945, p = 0.01150)."],
  ["39360943-os-median-lm6", "archerSkinAe", "overall-survival", "archerLmAssoc",
    "In the 6-month landmark analysis of first-line dacomitinib for EGFR-positive advanced NSCLC in NCT01774721 (ARCHER), median overall survival from the landmark was 33.6 months in patients with a grade 2 or higher skin-related adverse event versus 22.8 months in those without."],

  // =========================================================================
  // PMID 39377880: KEYNOTE-913 single-arm first-line Merkel cell carcinoma
  // =========================================================================
  ["39377880-orr", "keynote913", "objective-response", "kn913Eff",
    "In single-arm KEYNOTE-913 of first-line pembrolizumab for recurrent locally advanced or metastatic Merkel cell carcinoma, confirmed objective response by blinded independent central review occurred in 27 of 55 patients (49%, 95% CI 35 to 63)."],
  ["39377880-cr", "keynote913", "complete-response", "kn913Eff",
    "In single-arm KEYNOTE-913 of first-line pembrolizumab for recurrent locally advanced or metastatic Merkel cell carcinoma, confirmed complete response by blinded independent central review occurred in 12 of 55 patients (22%)."],
  ["39377880-pfs-median", "keynote913", "progression-free-survival", "kn913Eff",
    "In single-arm KEYNOTE-913 of first-line pembrolizumab in 55 adults with advanced Merkel cell carcinoma, median progression-free survival by blinded independent central review was 9.3 months (95% CI 3 to 26; 40 events, 73%)."],
  ["39377880-pfs-24m", "keynote913", "progression-free-survival", "kn913Eff",
    "In single-arm KEYNOTE-913 of first-line pembrolizumab in 55 adults with advanced Merkel cell carcinoma, the estimated 24-month progression-free survival rate by blinded independent central review was 39%."],
  ["39377880-os-median", "keynote913", "overall-survival", "kn913Eff",
    "In single-arm KEYNOTE-913 of first-line pembrolizumab in 55 adults with advanced Merkel cell carcinoma, median overall survival was 24.3 months (95% CI 12.4 to not reached; 32 deaths, 58%)."],
  ["39377880-os-24m", "keynote913", "overall-survival", "kn913Eff",
    "In single-arm KEYNOTE-913 of first-line pembrolizumab in 55 adults with advanced Merkel cell carcinoma, the estimated 24-month overall survival rate was 51%."],
  ["39377880-trae-any", "keynote913", "adverse-event", "kn913Safety",
    "In single-arm KEYNOTE-913 of first-line pembrolizumab for advanced Merkel cell carcinoma, any-grade treatment-related adverse events occurred in 38 of 55 treated patients (69%)."],
  ["39377880-trae-g35", "keynote913", "adverse-event", "kn913Safety",
    "In single-arm KEYNOTE-913 of first-line pembrolizumab for advanced Merkel cell carcinoma, grade 3 to 5 treatment-related adverse events occurred in 13 of 55 treated patients (24%)."],
  ["39377880-trae-serious", "keynote913", "adverse-event", "kn913Safety",
    "In single-arm KEYNOTE-913 of first-line pembrolizumab for advanced Merkel cell carcinoma, serious treatment-related adverse events occurred in 7 of 55 treated patients (13%)."],
  ["39377880-trae-disc", "keynote913", "treatment-discontinuation", "kn913Safety",
    "In single-arm KEYNOTE-913 of first-line pembrolizumab for advanced Merkel cell carcinoma, treatment-related adverse events led to discontinuation in 11 of 55 treated patients (20%)."],
  ["39377880-trae-death", "keynote913", "adverse-event", "kn913Safety",
    "In single-arm KEYNOTE-913 of first-line pembrolizumab for advanced Merkel cell carcinoma, 1 of 55 treated patients (2%) had a treatment-related adverse event leading to death."],
  ["39377880-ae-disc-any", "keynote913", "treatment-discontinuation", "kn913Safety",
    "In single-arm KEYNOTE-913 of first-line pembrolizumab for advanced Merkel cell carcinoma, 18 of 55 treated patients discontinued treatment because of adverse events."],
  ["39377880-imae-any", "keynote913", "adverse-event", "kn913Safety",
    "In single-arm KEYNOTE-913 of first-line pembrolizumab for advanced Merkel cell carcinoma, any-grade immune-mediated adverse events occurred in 14 of 55 treated patients (25%)."],
  ["39377880-imae-g35", "keynote913", "adverse-event", "kn913Safety",
    "In single-arm KEYNOTE-913 of first-line pembrolizumab for advanced Merkel cell carcinoma, grade 3 to 5 immune-mediated adverse events occurred in 3 of 55 treated patients (5%: 1 grade 3 colitis, 1 grade 3 encephalitis, and 1 grade 5 Guillain-Barré syndrome)."],
  ["39377880-imae-serious", "keynote913", "adverse-event", "kn913Safety",
    "In single-arm KEYNOTE-913 of first-line pembrolizumab for advanced Merkel cell carcinoma, serious immune-mediated adverse events occurred in 3 of 55 treated patients (5%)."],
  ["39377880-imae-disc", "keynote913", "treatment-discontinuation", "kn913Safety",
    "In single-arm KEYNOTE-913 of first-line pembrolizumab for advanced Merkel cell carcinoma, immune-mediated adverse events led to discontinuation in 5 of 55 treated patients (9%)."],
  ["39377880-infusion-rxn", "keynote913", "adverse-event", "kn913Safety",
    "In single-arm KEYNOTE-913 of first-line pembrolizumab for advanced Merkel cell carcinoma, 0 of 55 treated patients experienced an infusion reaction."],

  // =========================================================================
  // PMID 39382718: KEYNOTE-048 Japanese subgroup 5-year follow-up
  // =========================================================================
  // Contrast 1a: Pembrolizumab monotherapy vs EXTREME, PD-L1 CPS >= 20 (n=14 vs n=8)
  ["39382718-pembro-cps20-os-hr", "kn048MonoCps20", "overall-survival", "kn048JpImprecise",
    "In the KEYNOTE-048 Japanese PD-L1 CPS 20 or more subgroup at five-year follow-up (14 pembrolizumab monotherapy versus 8 EXTREME) for untreated recurrent or metastatic HNSCC, the overall survival hazard ratio was 0.38 (95% CI 0.13 to 1.05), which crosses no effect."],
  ["39382718-pembro-cps20-os-median", "kn048MonoCps20", "overall-survival", "kn048JpDesc",
    "In the KEYNOTE-048 Japanese PD-L1 CPS 20 or more subgroup for untreated recurrent or metastatic HNSCC, median overall survival from randomisation was 29.9 months (95% CI 11.3 to not reached) among 14 assigned pembrolizumab monotherapy versus 13.3 months (95% CI 2.5 to 17.6) among 8 assigned EXTREME."],
  ["39382718-pembro-cps20-os-5yr", "kn048MonoCps20", "overall-survival", "kn048JpDesc",
    "In the KEYNOTE-048 Japanese PD-L1 CPS 20 or more subgroup for untreated recurrent or metastatic HNSCC, the 5-year overall survival rate was 35.7% among 14 assigned pembrolizumab monotherapy versus 12.5% among 8 assigned EXTREME."],
  ["39382718-pembro-cps20-pfs-hr", "kn048MonoCps20", "progression-free-survival", "kn048JpImprecise",
    "In the KEYNOTE-048 Japanese PD-L1 CPS 20 or more subgroup (14 pembrolizumab monotherapy versus 8 EXTREME) for untreated recurrent or metastatic HNSCC, the progression-free survival hazard ratio was 0.57 (95% CI 0.22 to 1.43), which crosses no effect."],
  ["39382718-pembro-cps20-pfs-median", "kn048MonoCps20", "progression-free-survival", "kn048JpDesc",
    "In the KEYNOTE-048 Japanese PD-L1 CPS 20 or more subgroup for untreated recurrent or metastatic HNSCC, median progression-free survival from randomisation was 4.0 months (95% CI 2.0 to 6.1) among 14 assigned pembrolizumab monotherapy versus 3.5 months (95% CI 0.9 to 4.7) among 8 assigned EXTREME."],
  ["39382718-pembro-cps20-orr", "kn048MonoCps20", "objective-response", "kn048JpDesc",
    "In the KEYNOTE-048 Japanese PD-L1 CPS twenty or more subgroup for untreated recurrent or metastatic HNSCC, confirmed objective response by blinded central review occurred in 4 of 14 (28.6%, 95% CI 8.4 to 58.1) assigned pembrolizumab monotherapy versus 1 of 8 (12.5%, 95% CI 0.3 to 52.7) assigned EXTREME."],
  ["39382718-pembro-cps20-cr", "kn048MonoCps20", "complete-response", "kn048JpDesc",
    "In the KEYNOTE-048 Japanese PD-L1 CPS twenty or more subgroup for untreated recurrent or metastatic HNSCC, confirmed complete response by blinded central review occurred in 1 of 14 (7.1%) assigned pembrolizumab monotherapy versus 0 of 8 assigned EXTREME."],

  // Contrast 1b: Pembrolizumab monotherapy vs EXTREME, PD-L1 CPS >= 1 (n=21 vs n=16)
  ["39382718-pembro-cps1-os-hr", "kn048MonoCps1", "overall-survival", "kn048JpImprecise",
    "In the KEYNOTE-048 Japanese PD-L1 CPS 1 or more subgroup at five-year follow-up (21 pembrolizumab monotherapy versus 16 EXTREME) for untreated recurrent or metastatic HNSCC, the overall survival hazard ratio was 0.70 (95% CI 0.34 to 1.45), which crosses no effect."],
  ["39382718-pembro-cps1-os-median", "kn048MonoCps1", "overall-survival", "kn048JpDesc",
    "In the KEYNOTE-048 Japanese PD-L1 CPS 1 or more subgroup for untreated recurrent or metastatic HNSCC, median overall survival from randomisation was 22.6 months (95% CI 11.3 to 32.7) among 21 assigned pembrolizumab monotherapy versus 15.8 months (95% CI 6.3 to 30.2) among 16 assigned EXTREME."],
  ["39382718-pembro-cps1-os-5yr", "kn048MonoCps1", "overall-survival", "kn048JpDesc",
    "In the KEYNOTE-048 Japanese PD-L1 CPS 1 or more subgroup for untreated recurrent or metastatic HNSCC, the 5-year overall survival rate was 23.8% among 21 assigned pembrolizumab monotherapy versus 12.5% among 16 assigned EXTREME."],
  ["39382718-pembro-cps1-pfs-hr", "kn048MonoCps1", "progression-free-survival", "kn048JpImprecise",
    "In the KEYNOTE-048 Japanese PD-L1 CPS 1 or more subgroup (21 pembrolizumab monotherapy versus 16 EXTREME) for untreated recurrent or metastatic HNSCC, the progression-free survival hazard ratio was 1.04 (95% CI 0.53 to 2.04), which crosses no effect."],
  ["39382718-pembro-cps1-pfs-median", "kn048MonoCps1", "progression-free-survival", "kn048JpDesc",
    "In the KEYNOTE-048 Japanese PD-L1 CPS 1 or more subgroup for untreated recurrent or metastatic HNSCC, median progression-free survival from randomisation was 3.3 months (95% CI 2.0 to 5.1) among 21 assigned pembrolizumab monotherapy versus 3.5 months (95% CI 2.0 to 6.2) among 16 assigned EXTREME."],
  ["39382718-pembro-cps1-orr", "kn048MonoCps1", "objective-response", "kn048JpDesc",
    "In the KEYNOTE-048 Japanese PD-L1 CPS 1 or more subgroup for untreated recurrent or metastatic HNSCC, confirmed objective response by blinded central review occurred in 4 of 21 (19.0%, 95% CI 5.4 to 41.9) assigned pembrolizumab monotherapy versus 4 of 16 (25.0%, 95% CI 7.3 to 52.4) assigned EXTREME."],
  ["39382718-pembro-cps1-cr", "kn048MonoCps1", "complete-response", "kn048JpDesc",
    "In the KEYNOTE-048 Japanese PD-L1 CPS 1 or more subgroup for untreated recurrent or metastatic HNSCC, confirmed complete response by blinded central review occurred in 1 of 21 (4.8%) assigned pembrolizumab monotherapy versus 1 of 16 (6.3%) assigned EXTREME."],

  // Contrast 1c: Pembrolizumab monotherapy vs EXTREME, Total Japanese (n=23 vs n=19)
  ["39382718-pembro-total-os-hr", "kn048MonoTotal", "overall-survival", "kn048JpImprecise",
    "In the total Japanese population of KEYNOTE-048 at five-year follow-up (23 pembrolizumab monotherapy versus 19 EXTREME) for untreated recurrent or metastatic HNSCC, the overall survival hazard ratio was 0.54 (95% CI 0.27 to 1.07), which crosses no effect."],
  ["39382718-pembro-total-os-median", "kn048MonoTotal", "overall-survival", "kn048JpDesc",
    "In the total Japanese population of KEYNOTE-048 for untreated recurrent or metastatic HNSCC, median overall survival from randomisation was 23.4 months (95% CI 14.9 to 41.0) among 23 assigned pembrolizumab monotherapy versus 13.6 months (95% CI 6.3 to 29.4) among 19 assigned EXTREME."],
  ["39382718-pembro-total-os-5yr", "kn048MonoTotal", "overall-survival", "kn048JpDesc",
    "In the total Japanese population of KEYNOTE-048 for untreated recurrent or metastatic HNSCC, the 5-year overall survival rate was 30.4% among 23 assigned pembrolizumab monotherapy versus 10.5% among 19 assigned EXTREME."],
  ["39382718-pembro-total-pfs-hr", "kn048MonoTotal", "progression-free-survival", "kn048JpImprecise",
    "In the total Japanese population of KEYNOTE-048 (23 pembrolizumab monotherapy versus 19 EXTREME) for untreated recurrent or metastatic HNSCC, the progression-free survival hazard ratio was 1.19 (95% CI 0.64 to 2.23), which crosses no effect."],
  ["39382718-pembro-total-pfs-median", "kn048MonoTotal", "progression-free-survival", "kn048JpDesc",
    "In the total Japanese population of KEYNOTE-048 for untreated recurrent or metastatic HNSCC, median progression-free survival from randomisation was 3.3 months (95% CI 2.0 to 4.9) among 23 assigned pembrolizumab monotherapy versus 3.9 months (95% CI 2.0 to 6.3) among 19 assigned EXTREME."],
  ["39382718-pembro-total-orr", "kn048MonoTotal", "objective-response", "kn048JpDesc",
    "In the total Japanese population of KEYNOTE-048 for untreated recurrent or metastatic HNSCC, confirmed objective response by blinded central review occurred in 4 of 23 (17.4%, 95% CI 5.0 to 38.8) assigned pembrolizumab monotherapy versus 7 of 19 (36.8%, 95% CI 16.3 to 61.6) assigned EXTREME."],
  ["39382718-pembro-total-cr", "kn048MonoTotal", "complete-response", "kn048JpDesc",
    "In the total Japanese population of KEYNOTE-048 for untreated recurrent or metastatic HNSCC, confirmed complete response by blinded central review occurred in 1 of 23 (4.3%) assigned pembrolizumab monotherapy versus 1 of 19 (5.3%) assigned EXTREME."],

  // Contrast 2a: Pembrolizumab + chemotherapy vs the EXTREME group used for this comparison, PD-L1 CPS >= 20 (n=10 vs n=7)
  ["39382718-pembrochemo-cps20-os-hr", "kn048ComboCps20", "overall-survival", "kn048JpImprecise",
    "In the KEYNOTE-048 Japanese PD-L1 CPS 20 or more subgroup at five-year follow-up (10 pembrolizumab plus chemotherapy versus 7 in the EXTREME comparison group) for untreated recurrent or metastatic HNSCC, the overall survival hazard ratio was 0.79 (95% CI 0.27 to 2.33), which crosses no effect."],
  ["39382718-pembrochemo-cps20-os-median", "kn048ComboCps20", "overall-survival", "kn048JpDesc",
    "In the KEYNOTE-048 Japanese PD-L1 CPS 20 or more subgroup for untreated recurrent or metastatic HNSCC, median overall survival from randomisation was 18.1 months (95% CI 4.1 to 36.8) among 10 assigned pembrolizumab plus chemotherapy versus 15.8 months (95% CI 6.7 to 17.6) among 7 in the EXTREME comparison group."],
  ["39382718-pembrochemo-cps20-os-5yr", "kn048ComboCps20", "overall-survival", "kn048JpDesc",
    "In the KEYNOTE-048 Japanese PD-L1 CPS 20 or more subgroup for untreated recurrent or metastatic HNSCC, the 5-year overall survival rate was 20.0% among 10 assigned pembrolizumab plus chemotherapy versus 14.3% among 7 in the EXTREME comparison group."],
  ["39382718-pembrochemo-cps20-pfs-hr", "kn048ComboCps20", "progression-free-survival", "kn048JpImprecise",
    "In the KEYNOTE-048 Japanese PD-L1 CPS 20 or more subgroup (10 pembrolizumab plus chemotherapy versus 7 in the EXTREME comparison group) for untreated recurrent or metastatic HNSCC, the progression-free survival hazard ratio was 0.34 (95% CI 0.09 to 1.19), which crosses no effect."],
  ["39382718-pembrochemo-cps20-pfs-median", "kn048ComboCps20", "progression-free-survival", "kn048JpDesc",
    "In the KEYNOTE-048 Japanese PD-L1 CPS 20 or more subgroup for untreated recurrent or metastatic HNSCC, median progression-free survival from randomisation was 7.0 months (95% CI 0.7 to 9.1) among 10 assigned pembrolizumab plus chemotherapy versus 3.5 months (95% CI 0.9 to 4.7) among 7 in the EXTREME comparison group."],
  ["39382718-pembrochemo-cps20-orr", "kn048ComboCps20", "objective-response", "kn048JpDesc",
    "In the KEYNOTE-048 Japanese PD-L1 CPS twenty or more subgroup for untreated recurrent or metastatic HNSCC, confirmed objective response by blinded central review occurred in 5 of 10 (50.0%, 95% CI 18.7 to 81.3) assigned pembrolizumab plus chemotherapy versus 1 of 7 (14.3%, 95% CI 0.4 to 57.9) in the EXTREME comparison group."],
  ["39382718-pembrochemo-cps20-cr", "kn048ComboCps20", "complete-response", "kn048JpDesc",
    "In the KEYNOTE-048 Japanese PD-L1 CPS twenty or more subgroup for untreated recurrent or metastatic HNSCC, confirmed complete response by blinded central review occurred in 1 of 10 (10.0%) assigned pembrolizumab plus chemotherapy versus 0 of 7 in the EXTREME comparison group."],

  // Contrast 2b: Pembrolizumab + chemotherapy vs the EXTREME group used for this comparison, PD-L1 CPS >= 1 (n=19 vs n=14)
  ["39382718-pembrochemo-cps1-os-hr", "kn048ComboCps1", "overall-survival", "kn048JpImprecise",
    "In the KEYNOTE-048 Japanese PD-L1 CPS 1 or more subgroup at five-year follow-up (19 pembrolizumab plus chemotherapy versus 14 in the EXTREME comparison group) for untreated recurrent or metastatic HNSCC, the overall survival hazard ratio was 1.18 (95% CI 0.56 to 2.48), which crosses no effect."],
  ["39382718-pembrochemo-cps1-os-median", "kn048ComboCps1", "overall-survival", "kn048JpDesc",
    "In the KEYNOTE-048 Japanese PD-L1 CPS 1 or more subgroup for untreated recurrent or metastatic HNSCC, median overall survival from randomisation was 12.6 months (95% CI 7.3 to 23.1) among 19 assigned pembrolizumab plus chemotherapy versus 15.8 months (95% CI 6.3 to 33.7) among 14 in the EXTREME comparison group."],
  ["39382718-pembrochemo-cps1-os-5yr", "kn048ComboCps1", "overall-survival", "kn048JpDesc",
    "In the KEYNOTE-048 Japanese PD-L1 CPS 1 or more subgroup for untreated recurrent or metastatic HNSCC, the 5-year overall survival rate was 10.5% among 19 assigned pembrolizumab plus chemotherapy versus 14.3% among 14 in the EXTREME comparison group."],
  ["39382718-pembrochemo-cps1-pfs-hr", "kn048ComboCps1", "progression-free-survival", "kn048JpImprecise",
    "In the KEYNOTE-048 Japanese PD-L1 CPS 1 or more subgroup (19 pembrolizumab plus chemotherapy versus 14 in the EXTREME comparison group) for untreated recurrent or metastatic HNSCC, the progression-free survival hazard ratio was 0.66 (95% CI 0.31 to 1.37), which crosses no effect."],
  ["39382718-pembrochemo-cps1-pfs-median", "kn048ComboCps1", "progression-free-survival", "kn048JpDesc",
    "In the KEYNOTE-048 Japanese PD-L1 CPS 1 or more subgroup for untreated recurrent or metastatic HNSCC, median progression-free survival from randomisation was 6.4 months (95% CI 2.0 to 8.8) among 19 assigned pembrolizumab plus chemotherapy versus 3.5 months (95% CI 2.0 to 6.2) among 14 in the EXTREME comparison group."],
  ["39382718-pembrochemo-cps1-orr", "kn048ComboCps1", "objective-response", "kn048JpDesc",
    "In the KEYNOTE-048 Japanese PD-L1 CPS 1 or more subgroup for untreated recurrent or metastatic HNSCC, confirmed objective response by blinded central review occurred in 6 of 19 (31.6%, 95% CI 12.6 to 56.6) assigned pembrolizumab plus chemotherapy versus 3 of 14 (21.4%, 95% CI 4.7 to 50.8) in the EXTREME comparison group."],
  ["39382718-pembrochemo-cps1-cr", "kn048ComboCps1", "complete-response", "kn048JpDesc",
    "In the KEYNOTE-048 Japanese PD-L1 CPS 1 or more subgroup for untreated recurrent or metastatic HNSCC, confirmed complete response by blinded central review occurred in 1 of 19 (5.3%) assigned pembrolizumab plus chemotherapy versus 1 of 14 (7.1%) in the EXTREME comparison group."],

  // Contrast 2c: Pembrolizumab + chemotherapy vs the EXTREME group used for this comparison, Total Japanese (n=25 vs n=16)
  ["39382718-pembrochemo-total-os-hr", "kn048ComboTotal", "overall-survival", "kn048JpImprecise",
    "In the total Japanese population of KEYNOTE-048 at five-year follow-up (25 pembrolizumab plus chemotherapy versus 16 in the EXTREME comparison group) for untreated recurrent or metastatic HNSCC, the overall survival hazard ratio was 1.11 (95% CI 0.57 to 2.16), which crosses no effect."],
  ["39382718-pembrochemo-total-os-median", "kn048ComboTotal", "overall-survival", "kn048JpDesc",
    "In the total Japanese population of KEYNOTE-048 for untreated recurrent or metastatic HNSCC, median overall survival from randomisation was 12.6 months (95% CI 8.6 to 23.1) among 25 assigned pembrolizumab plus chemotherapy versus 13.3 months (95% CI 6.3 to 30.2) among 16 in the EXTREME comparison group."],
  ["39382718-pembrochemo-total-os-5yr", "kn048ComboTotal", "overall-survival", "kn048JpDesc",
    "In the total Japanese population of KEYNOTE-048 for untreated recurrent or metastatic HNSCC, the 5-year overall survival rate was 8.0% among 25 assigned pembrolizumab plus chemotherapy versus 12.5% among 16 in the EXTREME comparison group."],
  ["39382718-pembrochemo-total-pfs-hr", "kn048ComboTotal", "progression-free-survival", "kn048JpImprecise",
    "In the total Japanese population of KEYNOTE-048 (25 pembrolizumab plus chemotherapy versus 16 in the EXTREME comparison group) for untreated recurrent or metastatic HNSCC, the progression-free survival hazard ratio was 0.72 (95% CI 0.37 to 1.39), which crosses no effect."],
  ["39382718-pembrochemo-total-pfs-median", "kn048ComboTotal", "progression-free-survival", "kn048JpDesc",
    "In the total Japanese population of KEYNOTE-048 for untreated recurrent or metastatic HNSCC, median progression-free survival from randomisation was 6.2 months (95% CI 2.1 to 7.6) among 25 assigned pembrolizumab plus chemotherapy versus 3.7 months (95% CI 2.0 to 6.2) among 16 in the EXTREME comparison group."],
  ["39382718-pembrochemo-total-orr", "kn048ComboTotal", "objective-response", "kn048JpDesc",
    "In the total Japanese population of KEYNOTE-048 for untreated recurrent or metastatic HNSCC, confirmed objective response by blinded central review occurred in 8 of 25 (32.0%, 95% CI 14.9 to 53.5) assigned pembrolizumab plus chemotherapy versus 5 of 16 (31.3%, 95% CI 11.0 to 58.7) in the EXTREME comparison group."],
  ["39382718-pembrochemo-total-cr", "kn048ComboTotal", "complete-response", "kn048JpDesc",
    "In the total Japanese population of KEYNOTE-048 for untreated recurrent or metastatic HNSCC, confirmed complete response by blinded central review occurred in 1 of 25 (4.0%) assigned pembrolizumab plus chemotherapy versus 1 of 16 (6.3%) in the EXTREME comparison group."],

  // Three-arm Japanese safety & subsequent therapy summaries in KEYNOTE-048
  ["39382718-trae-any", "kn048ThreeArm", "adverse-event", "kn048JpSafety",
    "In the KEYNOTE-048 Japanese safety population for untreated recurrent or metastatic HNSCC, any-grade treatment-related adverse events occurred in 17 of 23 (73.9%) treated with pembrolizumab monotherapy, 25 of 25 (100%) treated with pembrolizumab plus chemotherapy, and 19 of 19 (100%) treated with EXTREME."],
  ["39382718-trae-g35", "kn048ThreeArm", "adverse-event", "kn048JpSafety",
    "In the KEYNOTE-048 Japanese safety population for untreated recurrent or metastatic HNSCC, grade 3 to 5 treatment-related adverse events occurred in 5 of 23 (21.7%) treated with pembrolizumab monotherapy, 19 of 25 (76.0%) treated with pembrolizumab plus chemotherapy, and 17 of 19 (89.5%) treated with EXTREME."],
  ["39382718-trae-serious", "kn048ThreeArm", "adverse-event", "kn048JpSafety",
    "In the KEYNOTE-048 Japanese safety population for untreated recurrent or metastatic HNSCC, serious treatment-related adverse events occurred in 3 of 23 (13.0%) treated with pembrolizumab monotherapy, 7 of 25 (28.0%) treated with pembrolizumab plus chemotherapy, and 5 of 19 (26.3%) treated with EXTREME."],
  ["39382718-trae-death", "kn048ThreeArm", "adverse-event", "kn048JpSafety",
    "In the KEYNOTE-048 Japanese safety population for untreated recurrent or metastatic HNSCC, treatment-related adverse events leading to death occurred in 0 of 23 treated with pembrolizumab monotherapy, 1 of 25 (4.0%) treated with pembrolizumab plus chemotherapy, and 0 of 19 treated with EXTREME."],
  ["39382718-trae-disc", "kn048ThreeArm", "treatment-discontinuation", "kn048JpSafety",
    "In the KEYNOTE-048 Japanese safety population for untreated recurrent or metastatic HNSCC, treatment-related adverse events led to discontinuation in 2 of 23 (8.7%) treated with pembrolizumab monotherapy, 1 of 25 (4.0%) treated with pembrolizumab plus chemotherapy, and 4 of 19 (21.1%) treated with EXTREME."],
  ["39382718-trae-serious-disc", "kn048ThreeArm", "treatment-discontinuation", "kn048JpSafety",
    "In the KEYNOTE-048 Japanese safety population for untreated recurrent or metastatic HNSCC, serious treatment-related adverse events led to discontinuation in 2 of 23 (8.7%) treated with pembrolizumab monotherapy, 1 of 25 (4.0%) treated with pembrolizumab plus chemotherapy, and 2 of 19 (10.5%) treated with EXTREME."],
  ["39382718-subseq-any", "kn048ThreeArm", "treatment-received", "kn048JpSubseq",
    "In the KEYNOTE-048 Japanese population (67 patients) for untreated recurrent or metastatic HNSCC, subsequent anticancer therapy after study drug discontinuation was received by 17 of 23 (73.9%) in pembrolizumab monotherapy, 11 of 25 (44.0%) in pembrolizumab plus chemotherapy, and 14 of 19 (73.7%) in EXTREME."],
  ["39382718-subseq-pdl1", "kn048ThreeArm", "treatment-received", "kn048JpSubseq",
    "In the KEYNOTE-048 Japanese population (67 patients) for untreated recurrent or metastatic HNSCC, subsequent anti-PD-(L)1 therapy was received by 2 of 23 (8.7%) in pembrolizumab monotherapy, 0 of 25 in pembrolizumab plus chemotherapy, and 9 of 19 (47.4%) in EXTREME."],
  ["39382718-subseq-egfr", "kn048ThreeArm", "treatment-received", "kn048JpSubseq",
    "In the KEYNOTE-048 Japanese population (67 patients) for untreated recurrent or metastatic HNSCC, a subsequent EGFR inhibitor was received by 14 of 23 (60.9%) in pembrolizumab monotherapy, 9 of 25 (36.0%) in pembrolizumab plus chemotherapy, and 2 of 19 (10.5%) in EXTREME."],
];

export const pool553 = definePool({
  pool: 553,
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    applicability(r, { limit }) {
      const notes: Record<string, string> = {};
      if (r.subgroup && !r.subgroup.prespecified) notes.subgroup = limit;
      if (r.analysis === "exploratory" || r.analysis === "post-hoc") notes.analysis = limit;
      if (r.analysis === "interim" || r.maturity?.final === false) notes.immature = limit;
      if (intervalSpansOne(r)) notes.imprecise = limit;
      return notes;
    },
    kind: (r, c) =>
      r.endpointType === "safety"
        ? "safety"
        : descriptiveAnalysis(r) || c.design.comparatorKind === "none" || r.groupBasis === "observed-outcome"
          ? "rate"
          : "effect",
    inference: (r, c) =>
      r.endpointType === "safety"
        ? "rate-description"
        : c.design.comparatorKind === "none"
          ? "single-arm"
          : r.groupBasis === "observed-outcome"
            ? "prognostic-association"
            : r.subgroup
              ? "randomized-subgroup"
              : "randomized-comparison",
    uncontrolled: { when: (_r, c) => c.design.comparatorKind === "none", note: "There was no concurrent comparison group." },
  },
  readings,
});
