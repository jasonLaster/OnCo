import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool633-trials-2026-12-20.json";
import { definePool, type PoolDesign, type PoolRules, type SliceAdditions } from "./ingestion-pool";

const miucPop = {
  cancer: "muscle-invasive-bladder-cancer",
  phase: ["adjuvant-after-primary-surgery", "post-neoadjuvant"],
  urothelialPathology: ["t3-4a-or-node-positive"],
} as const satisfies Situation;

const miucPdl1Pop = {
  ...miucPop,
  pdl1TumourCells: ["1-to-49", "50-or-more"],
} as const satisfies Situation;

const seminomaPop = {
  cancer: "seminoma",
  tgctSetting: ["stage-i"],
} as const satisfies Situation;

const nsclcPop = {
  cancer: "nsclc",
  clinicalStage: ["III", "IV"],
  phase: ["metastatic-first-line"],
  driverAlteration: ["no-egfr-alk"],
  nsclcHistology: ["non-squamous"],
} as const satisfies Situation;

const hrPosBreastPop = {
  cancer: "breast-cancer",
  phase: ["adjuvant-after-primary-surgery"],
  menopausalStatus: ["postmenopausal"],
} as const satisfies Situation;

const designs = {
  cm274: {
    slice: "urothelial-treatment",
    population: miucPop,
    intervention: ["nivolumab"],
    comparator: [],
    comparatorKind: "placebo",
  },
  cm274Pdl1: {
    slice: "urothelial-treatment",
    population: miucPdl1Pop,
    intervention: ["nivolumab"],
    comparator: [],
    comparatorKind: "placebo",
  },
  trisstMri: {
    slice: "testicular-gct",
    population: seminomaPop,
    intervention: [{ kind: "strategy", id: "mri-surveillance" }],
    comparator: [{ kind: "strategy", id: "ct-surveillance" }],
    comparatorKind: "active",
  },
  trisstThreeScans: {
    slice: "testicular-gct",
    population: seminomaPop,
    intervention: [{ kind: "strategy", id: "three-scan-surveillance" }],
    comparator: [{ kind: "strategy", id: "seven-scan-surveillance" }],
    comparatorKind: "active",
  },
  rationale304: {
    slice: "metastatic-nsclc",
    population: nsclcPop,
    intervention: ["tislelizumab", "pemetrexed", "carboplatin", "cisplatin"],
    comparator: ["pemetrexed", "carboplatin", "cisplatin"],
    comparatorKind: "active",
  },
  abcsg18Statin: {
    slice: "hr-positive-cdk46",
    population: hrPosBreastPop,
    intervention: [{ kind: "strategy", id: "concomitant-statin" }],
    comparator: [{ kind: "strategy", id: "no-statin" }],
    comparatorKind: "none",
  },
  abcsg18Hydrophilic: {
    slice: "hr-positive-cdk46",
    population: hrPosBreastPop,
    intervention: [{ kind: "strategy", id: "concomitant-hydrophilic-statin" }],
    comparator: [{ kind: "strategy", id: "no-statin" }],
    comparatorKind: "none",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  cm274: "HRQoL outcomes were exploratory endpoints in CheckMate 274 with no multiplicity adjustment and declining available data rates during treatment.",
  cm274Pdl1: "Subgroup analysis in patients with tumour PD-L1 expression at or above threshold was exploratory with no multiplicity adjustment.",
  trisst: "Open-label factorial noninferiority trial with low advanced-relapse event counts and unscheduled imaging in a subset of participants.",
  rationale304: "Open-label trial conducted in China with short follow-up, declining week completion rates, and nominal unadjusted p values for secondary PRO endpoints.",
  abcsg18: "Post hoc observational analysis of non-randomised concomitant statin use with small hydrophilic-statin counts and attenuation after confounder adjustment and exclusion of prevalent users.",
} as const;

const additions = {
  "urothelial-treatment": {
    cohorts: [
      {
        id: "p633-cm274-qlqc30",
        trial: "checkmate-274",
        n: 645,
        containedIn: "uro-cm274",
        description: "CheckMate 274 overall EORTC QLQ-C30 evaluable population (324 nivolumab, 321 placebo).",
      },
      {
        id: "p633-cm274-vas",
        trial: "checkmate-274",
        n: 648,
        containedIn: "uro-cm274",
        description: "CheckMate 274 overall EQ-5D-3L VAS evaluable population.",
      },
      {
        id: "p633-cm274-qlqc30-pdl1",
        trial: "checkmate-274",
        n: 251,
        containedIn: "p633-cm274-qlqc30",
        description: "CheckMate 274 EORTC QLQ-C30 evaluable subgroup with tumour PD-L1 expression >= 1%.",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "testicular-gct": {
    cohorts: [
      {
        id: "p633-trisst-itt",
        trial: "trisst",
        n: 669,
        description: "TRISST intention-to-treat population of stage I testicular seminoma on active surveillance.",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-nsclc": {
    cohorts: [
      {
        id: "p633-rationale304-hrqol",
        trial: "rationale-304",
        n: 332,
        description: "RATIONALE 304 HRQoL analysis population (222 tislelizumab plus platinum-pemetrexed, 110 platinum-pemetrexed alone).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "hr-positive-cdk46": {
    cohorts: [
      {
        id: "p633-abcsg18-fas",
        trial: "abcsg-18",
        n: 3420,
        description: "ABCSG-18 full analysis set of postmenopausal women with hormone receptor-positive early breast cancer on adjuvant aromatase inhibitor.",
      },
      {
        id: "p633-abcsg18-denosumab",
        trial: "abcsg-18",
        n: 1711,
        containedIn: "p633-abcsg18-fas",
        description: "ABCSG-18 patients randomised to adjuvant denosumab.",
      },
      {
        id: "p633-abcsg18-placebo",
        trial: "abcsg-18",
        n: 1709,
        containedIn: "p633-abcsg18-fas",
        description: "ABCSG-18 patients randomised to placebo.",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const rules: PoolRules = {
  inference(row, ctx) {
    if (row.groupBasis === "received-treatment" || row.groupBasis === "observed-outcome") {
      return "observational-comparison";
    }
    if (row.subgroup) return "randomized-subgroup";
    return ctx.design.comparatorKind === "none" ? "single-arm" : "randomized-comparison";
  },
  kind(row) {
    if (row.analysis === "exploratory" || row.analysis === "post-hoc" || row.subgroup || row.groupBasis === "received-treatment") {
      return "rate";
    }
    return "effect";
  },
  applicability(row) {
    const notes: Record<string, string> = {};
    if (row.subgroup) notes.subgroup = "Subgroup analysis.";
    if (row.analysis === "exploratory" || row.analysis === "post-hoc") {
      notes.analysis = row.analysis === "post-hoc" ? "Post hoc analysis." : "Exploratory analysis without multiplicity control.";
    }
    if (row.kind === "relative-effect" && row.confidenceInterval && row.confidenceInterval.lower <= 1 && row.confidenceInterval.upper >= 1 && row.groupBasis === "assigned-strategy") {
      notes.imprecise = "The 90% confidence interval is wide and crosses no effect.";
    }
    return notes;
  },
};

export const pool633 = definePool({
  pool: 633,
  results: batch,
  additions,
  designs,
  limits,
  rules,
  readings: [
    [
      "35288066-qlqc30-ghs-lsm",
      "cm274",
      "quality-of-life",
      "cm274",
      "In CheckMate 274 (645 evaluable patients with resected high-risk muscle-invasive urothelial carcinoma; 324 nivolumab, 321 placebo), adjuvant nivolumab met noninferiority to placebo for EORTC QLQ-C30 global health status/QoL least-squares mean change from baseline (difference 0.10 points, 95% CI -2.00 to 2.20; noninferiority margin -4).",
    ],
    [
      "35288066-qlqc30-phys-lsm",
      "cm274",
      "quality-of-life",
      "cm274",
      "In CheckMate 274 (645 evaluable patients; 324 nivolumab, 321 placebo), adjuvant nivolumab met noninferiority to placebo for EORTC QLQ-C30 physical functioning least-squares mean change from baseline (difference 0.58 points, 95% CI -1.11 to 2.26; noninferiority margin -5).",
    ],
    [
      "35288066-qlqc30-role-lsm",
      "cm274",
      "quality-of-life",
      "cm274",
      "In CheckMate 274 (645 evaluable patients; 324 nivolumab, 321 placebo), adjuvant nivolumab met noninferiority to placebo for EORTC QLQ-C30 role functioning least-squares mean change from baseline (difference 0.87 points, 95% CI -1.64 to 3.37; noninferiority margin -6).",
    ],
    [
      "35288066-qlqc30-fatigue-lsm",
      "cm274",
      "quality-of-life",
      "cm274",
      "In CheckMate 274 (645 evaluable patients; 324 nivolumab, 321 placebo), adjuvant nivolumab met noninferiority to placebo for EORTC QLQ-C30 fatigue least-squares mean change from baseline (difference 0.22 points, 95% CI -2.02 to 2.46; noninferiority margin +5).",
    ],
    [
      "35288066-vas-lsm",
      "cm274",
      "quality-of-life",
      "cm274",
      "In CheckMate 274 (648 VAS-evaluable patients with resected high-risk muscle-invasive urothelial carcinoma), adjuvant nivolumab met noninferiority to placebo for EQ-5D-3L VAS least-squares mean change from baseline (difference 2.15 points, 95% CI -0.23 to 4.54; noninferiority margin -7).",
    ],
    [
      "35288066-fatigue-ttcd-hr",
      "cm274",
      "quality-of-life",
      "cm274",
      "In CheckMate 274 (645 evaluable patients), the hazard ratio for time to confirmed deterioration in EORTC QLQ-C30 fatigue with adjuvant nivolumab versus placebo was 1.11 (95% CI 0.89 to 1.39, crosses no effect; median 41.0 versus 44.3 weeks).",
    ],
    [
      "35288066-vas-ttcd-hr",
      "cm274",
      "quality-of-life",
      "cm274",
      "In CheckMate 274 (648 VAS-evaluable patients), the hazard ratio for time to confirmed deterioration in EQ-5D-3L VAS with adjuvant nivolumab versus placebo was 0.78 (95% CI 0.61 to 1.00; median not reached versus 57.6 weeks).",
    ],
    [
      "35288066-vas-ttcd-pdl1-hr",
      "cm274Pdl1",
      "quality-of-life",
      "cm274Pdl1",
      "In CheckMate 274 patients with tumour PD-L1 expression >= 1%, the hazard ratio for time to confirmed deterioration in EQ-5D-3L VAS with adjuvant nivolumab versus placebo was 0.63 (95% CI 0.42 to 0.93; median not reached versus 39.1 weeks).",
    ],
    [
      "35298280-dfs-mri-vs-ct",
      "trisstMri",
      "disease-free-survival",
      "trisst",
      "In TRISST (669 men with stage I testicular seminoma on active surveillance; median follow-up 72 months), 5-year disease-free survival was 86% with MRI versus 88% with CT (HR 1.12, 90% CI 0.79 to 1.59, crosses no effect).",
    ],
    [
      "35298280-dfs-3-vs-7",
      "trisstThreeScans",
      "disease-free-survival",
      "trisst",
      "In TRISST (669 men with stage I testicular seminoma on active surveillance; median follow-up 72 months), 5-year disease-free survival was 85% with three scans versus 89% with seven scans (HR 1.38, 90% CI 0.97 to 1.97, crosses no effect).",
    ],
    [
      "35333492-ghs-wk12",
      "rationale304",
      "quality-of-life",
      "rationale304",
      "In RATIONALE-304 (332 HRQoL-evaluable patients with untreated stage IIIB or IV nonsquamous NSCLC; 222 tislelizumab plus platinum-pemetrexed, 110 platinum-pemetrexed alone), the week 12 EORTC QLQ-C30 GHS/QoL least-squares mean change difference was 3.9 points (95% CI -0.9 to 8.7, crosses no effect; nominal p = 0.1069).",
    ],
    [
      "35333492-ghs-wk18",
      "rationale304",
      "quality-of-life",
      "rationale304",
      "In RATIONALE-304 (332 HRQoL-evaluable patients with untreated stage IIIB or IV nonsquamous NSCLC; 222 tislelizumab plus platinum-pemetrexed, 110 platinum-pemetrexed alone), the week 18 EORTC QLQ-C30 GHS/QoL least-squares mean change difference was 5.7 points (95% CI 1.0 to 10.5; nominal p = 0.0183).",
    ],
    [
      "35333492-coughing-wk18",
      "rationale304",
      "quality-of-life",
      "rationale304",
      "In RATIONALE-304 (332 HRQoL-evaluable patients with untreated stage IIIB or IV nonsquamous NSCLC), the week 18 EORTC QLQ-LC13 coughing least-squares mean change difference for tislelizumab plus platinum-pemetrexed versus platinum-pemetrexed alone was -5.9 points (95% CI -11.6 to -0.1; nominal p = 0.044).",
    ],
    [
      "35333492-chest-pain-wk18",
      "rationale304",
      "quality-of-life",
      "rationale304",
      "In RATIONALE-304 (332 HRQoL-evaluable patients with untreated stage IIIB or IV nonsquamous NSCLC), the week 18 EORTC QLQ-LC13 chest pain least-squares mean change difference for tislelizumab plus platinum-pemetrexed versus platinum-pemetrexed alone was -6.2 points (95% CI -10.8 to -1.6; nominal p = 0.0082).",
    ],
    [
      "35333492-dyspnea-wk18",
      "rationale304",
      "quality-of-life",
      "rationale304",
      "In RATIONALE-304 (332 HRQoL-evaluable patients with untreated stage IIIB or IV nonsquamous NSCLC), the week 18 EORTC QLQ-LC13 dyspnea least-squares mean change difference for tislelizumab plus platinum-pemetrexed versus platinum-pemetrexed alone was -3.8 points (95% CI -7.8 to 0.1, crosses no effect; nominal p = 0.0585).",
    ],
    [
      "35334418-dfs-statin-fas",
      "abcsg18Statin",
      "disease-free-survival",
      "abcsg18",
      "In a post hoc analysis of ABCSG-18 (3,420 postmenopausal women with hormone receptor-positive early breast cancer on adjuvant aromatase inhibitor), concomitant statin use had a disease-free survival hazard ratio of 1.35 versus no statin (95% CI 1.04 to 1.75; p = 0.023; 83 [10.1%] versus 224 [8.6%] events).",
    ],
    [
      "35334418-dfs-hydrophilic-fas",
      "abcsg18Hydrophilic",
      "disease-free-survival",
      "abcsg18",
      "In a post hoc analysis of ABCSG-18, concomitant hydrophilic statin use had a disease-free survival hazard ratio of 2.00 versus no statin (95% CI 1.09 to 3.66; p = 0.026; 11 [12.6%] versus 224 [8.6%] events).",
    ],
    [
      "35334418-dfs-statin-sens-adj",
      "abcsg18Statin",
      "disease-free-survival",
      "abcsg18",
      "In the ABCSG-18 post hoc sensitivity model adjusting for age, smoking status, and adjuvant chemotherapy (3,420 patients), concomitant statin use had a disease-free survival hazard ratio of 1.22 versus no statin (95% CI 0.94 to 1.59, crosses no effect; p = 0.136).",
    ],
    [
      "35334418-dfs-statin-sens-noprev",
      "abcsg18Statin",
      "disease-free-survival",
      "abcsg18",
      "In the ABCSG-18 post hoc sensitivity analysis excluding prevalent statin users, concomitant statin use had a disease-free survival hazard ratio of 0.81 versus no statin (95% CI 0.47 to 1.41, crosses no effect; p = 0.454).",
    ],
  ],
});
