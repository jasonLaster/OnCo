import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool620-trials-2026-12-20.json";
import { DEFAULT_RULES, definePool, descriptiveAnalysis, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const paolaHrd = {
  cancer: "ovarian", clinicalStage: ["III", "IV"], ovarianGrade: ["high-grade"],
  platinumResponse: ["complete-or-partial", "no-evidence-of-disease"], firstLineBevacizumab: ["given"],
  hrdStatus: ["hrd-positive"],
} as const satisfies Situation;

const paolaBrcaWtHrd = {
  ...paolaHrd, tumourBrca: ["wild-type"],
} as const satisfies Situation;

const paolaBrcaWtHrp = {
  cancer: "ovarian", clinicalStage: ["III", "IV"], ovarianGrade: ["high-grade"],
  platinumResponse: ["complete-or-partial", "no-evidence-of-disease"], firstLineBevacizumab: ["given"],
  tumourBrca: ["wild-type"], hrdStatus: ["hrd-negative"],
} as const satisfies Situation;

const designs = {
  paolaHrd: {
    slice: "ovarian-maintenance", population: paolaHrd,
    intervention: ["olaparib", "bevacizumab"], comparator: ["bevacizumab"], comparatorKind: "placebo",
  },
  paolaBrcaWtHrd: {
    slice: "ovarian-maintenance", population: paolaBrcaWtHrd,
    intervention: ["olaparib", "bevacizumab"], comparator: ["bevacizumab"], comparatorKind: "placebo",
  },
  paolaBrcaWtHrp: {
    slice: "ovarian-maintenance", population: paolaBrcaWtHrp,
    intervention: ["olaparib", "bevacizumab"], comparator: ["bevacizumab"], comparatorKind: "placebo",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  paolaSwgsSubgroup: "Biomarker substudy of the PAOLA-1 trial restricted to available tumour DNA samples; subgroup sample sizes are not printed in the Results prose and all patients received first-line bevacizumab.",
  paolaSwgsNc: "Exploratory subgroup analysis of PAOLA-1 patients whose MyChoice test was non-contributive and whose tumour was classified as HRD-positive by shallowHRDv2; subgroup sample size is not printed in the Results prose.",
  paolaSwgsImprecise: "Biomarker substudy of the PAOLA-1 trial restricted to available tumour DNA samples; the confidence interval crosses no effect, subgroup sample sizes are not printed in the Results prose, and all patients received first-line bevacizumab.",
} as const;

const additions = {
  "ovarian-maintenance": {
    cohorts: [
      { id: "p620-paola-swgs", trial: "paola-1", n: 449, containedIn: "paola-itt", description: "PAOLA-1 patients with available FFPE tumour DNA evaluated by shallowHRDv2 and MyChoice (449 of 806)" },
      { id: "p620-paola-conclusive", trial: "paola-1", n: 394, containedIn: "p620-paola-swgs", description: "PAOLA-1 tumour samples with conclusive HRD results on both shallowHRDv2 and MyChoice" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

export const pool620 = definePool({
  pool: 620,
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    ...DEFAULT_RULES,
    kind: r => r.endpointType === "safety" ? "safety" : descriptiveAnalysis(r) ? "rate" : "effect",
  },
  readings: [
    [
      "37945748-pfs-hr-hrd-shrd", "paolaHrd", "progression-free-survival", "paolaSwgsSubgroup",
      "In the PAOLA-1 biomarker substudy of newly diagnosed advanced high-grade ovarian cancer classified as HRD-positive by shallowHRDv2, the progression-free survival hazard ratio for olaparib plus bevacizumab versus placebo plus bevacizumab was 0.36 (95% confidence interval 0.24 to 0.53; p < 0.0001) at a median follow-up of 63 months.",
    ],
    [
      "37945748-pfs-median-hrd-shrd", "paolaHrd", "progression-free-survival", "paolaSwgsSubgroup",
      "In the PAOLA-1 biomarker substudy of newly diagnosed advanced high-grade ovarian cancer classified as HRD-positive by shallowHRDv2, median progression-free survival was 65.7 months with olaparib plus bevacizumab versus 20.3 months with placebo plus bevacizumab at a median follow-up of 63 months.",
    ],
    [
      "37945748-pfs-hr-hrd-mychoice", "paolaHrd", "progression-free-survival", "paolaSwgsSubgroup",
      "In the PAOLA-1 biomarker substudy of newly diagnosed advanced high-grade ovarian cancer classified as HRD-positive by MyChoice, the progression-free survival hazard ratio for olaparib plus bevacizumab versus placebo plus bevacizumab was 0.40 (95% confidence interval 0.27 to 0.60; p < 0.0001) at a median follow-up of 63 months.",
    ],
    [
      "37945748-os-hr-hrd-shrd", "paolaHrd", "overall-survival", "paolaSwgsSubgroup",
      "In the PAOLA-1 biomarker substudy of newly diagnosed advanced high-grade ovarian cancer classified as HRD-positive by shallowHRDv2, the overall survival hazard ratio for olaparib plus bevacizumab versus placebo plus bevacizumab was 0.49 (95% confidence interval 0.31 to 0.80; p = 0.0014) at a median follow-up of 63 months.",
    ],
    [
      "37945748-os-hr-hrd-mychoice", "paolaHrd", "overall-survival", "paolaSwgsSubgroup",
      "In the PAOLA-1 biomarker substudy of newly diagnosed advanced high-grade ovarian cancer classified as HRD-positive by MyChoice, the overall survival hazard ratio for olaparib plus bevacizumab versus placebo plus bevacizumab was 0.58 (95% confidence interval 0.36 to 0.91; p = 0.0099) at a median follow-up of 63 months.",
    ],
    [
      "37945748-pfs-hr-hrd-mychoice-nc", "paolaHrd", "progression-free-survival", "paolaSwgsNc",
      "In the PAOLA-1 biomarker substudy among patients with non-contributive MyChoice results classified as HRD-positive by shallowHRDv2, the progression-free survival hazard ratio for olaparib plus bevacizumab versus placebo plus bevacizumab was 0.13 (95% confidence interval 0.04 to 0.47; p = 0.0231) at a median follow-up of 63 months.",
    ],
    [
      "37945748-pfs-hr-brcawt-hrd-shrd", "paolaBrcaWtHrd", "progression-free-survival", "paolaSwgsSubgroup",
      "In the PAOLA-1 biomarker substudy of BRCA wild-type advanced high-grade ovarian cancer classified as HRD-positive by shallowHRDv2, the progression-free survival hazard ratio for olaparib plus bevacizumab versus placebo plus bevacizumab was 0.45 (95% confidence interval 0.26 to 0.76; p = 0.0007) at a median follow-up of 63 months.",
    ],
    [
      "37945748-pfs-hr-brcawt-hrd-mychoice", "paolaBrcaWtHrd", "progression-free-survival", "paolaSwgsSubgroup",
      "In the PAOLA-1 biomarker substudy of BRCA wild-type advanced high-grade ovarian cancer classified as HRD-positive by MyChoice, the progression-free survival hazard ratio for olaparib plus bevacizumab versus placebo plus bevacizumab was 0.43 (95% confidence interval 0.24 to 0.77; p = 0.0007) at a median follow-up of 63 months.",
    ],
    [
      "37945748-os-hr-brcawt-hrd-shrd", "paolaBrcaWtHrd", "overall-survival", "paolaSwgsImprecise",
      "In the PAOLA-1 biomarker substudy of BRCA wild-type advanced high-grade ovarian cancer classified as HRD-positive by shallowHRDv2, the overall survival hazard ratio for olaparib plus bevacizumab versus placebo plus bevacizumab was 0.63 (95% confidence interval 0.33 to 1.19; p = 0.1624, crosses no effect) at a median follow-up of 63 months.",
    ],
    [
      "37945748-os-hr-brcawt-hrp-shrd", "paolaBrcaWtHrp", "overall-survival", "paolaSwgsImprecise",
      "In the PAOLA-1 biomarker substudy of BRCA wild-type advanced high-grade ovarian cancer classified as HRD-negative by shallowHRDv2, the overall survival hazard ratio for olaparib plus bevacizumab versus placebo plus bevacizumab was 1.12 (95% confidence interval 0.78 to 1.61; p = 0.55, crosses no effect) at a median follow-up of 63 months.",
    ],
  ],
});
