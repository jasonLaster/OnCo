import type { Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool436-w76-2026-12.json";
import { definePool, intervalSpansOne, type PoolDesign } from "./ingestion-pool";

// Pool 436 (wave 2026-12-w76):
// - PMID 33389409 (Polley, Breast Cancer Res Treat 2021, Mayo Clinic TNBC calculator): a Cox-model calculator trained
//   on Mayo Clinic surgical patients and tested on a British Columbia cohort. Kaplan-Meier rates and the model's
//   hazard ratios for nodal status, stromal TILs and Ki67 are wired into tnbc-residual. The chemotherapy hazard
//   ratios (not randomised, with shifted p-values), the discrimination and calibration rows and the subgroup counts
//   stay unbound: none is an endpoint or exposure this slice names.
// - PMID 31937819 (Zhu, Sci Rep 2020, Fudan Ki-67 cohort): Ki-67 above 30 percent against 30 percent or less. The
//   multivariable hazard ratios and the stage I hazard ratios are wired in. The subgroup tests, the chemotherapy
//   comparisons and the relapse-timing counts stay unbound (no clock for the subgroup, or no estimate).
// Source: NCBI PMC JATS for PMC7925385 and PMC6959292 through scripts/reasoning/fulltext-digest.ts.

const additions = {
  "tnbc-residual": {
    claims: [], bindings: [], defeaters: [],
    cohorts: [
      {
        id: "p436-mayo-tnbc-train", n: 605,
        description: "Mayo Clinic training cohort of women with centrally confirmed triple-negative breast cancer treated with primary breast surgery, 1985 to 2012, with Ki67 and stromal TILs scored on surgical specimens.",
      },
      {
        id: "p436-bcou-tnbc-validation", n: 478,
        description: "British Columbia Breast Cancer Outcomes Unit external validation cohort of women with triple-negative invasive breast cancer diagnosed 1986 to 1992, with no data used to build the Mayo models.",
      },
      {
        id: "p436-fuscc-tnbc-all", n: 1800,
        description: "Fudan University Shanghai Cancer Center cohort of women aged 18 to 70 with early invasive triple-negative breast cancer and surgery, 2011 to 2016, excluding neoadjuvant chemotherapy or radiotherapy.",
      },
      {
        id: "p436-fuscc-tnbc-psm", n: 1392, containedIn: "p436-fuscc-tnbc-all",
        description: "Fudan cohort after 1:2 propensity-score matching of Ki-67 of 30% or less (464) to Ki-67 above 30% (928) on age, BMI, location, multifocality, T stage and N stage.",
      },
      {
        id: "p436-fuscc-tnbc-n0", n: 945, containedIn: "p436-fuscc-tnbc-psm",
        description: "Node-negative women in the matched Fudan cohort. The node-negative and node-positive groups add to the matched total.",
      },
      {
        id: "p436-fuscc-tnbc-n-pos", n: 447, containedIn: "p436-fuscc-tnbc-psm",
        description: "Node-positive women in the matched Fudan cohort.",
      },
      {
        id: "p436-fuscc-tnbc-stage1", n: 523,
        description: "Women with stage I (T1N0M0) triple-negative breast cancer in the Fudan study. The paper does not say whether this is drawn from the whole cohort or the matched cohort.",
      },
    ],
  },
};

const surgery: Situation = {
  cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["I", "II", "III"],
  phase: ["adjuvant-after-primary-surgery"], neoadjuvantImmunotherapy: ["not-given"],
};
const stageI: Situation = { ...surgery, clinicalStage: ["I"] };
const obs = (id: string) => ({ kind: "observation", id }) as const;
const SLICE = "tnbc-residual";

const designs = {
  rate: {
    slice: SLICE, population: surgery, intervention: [obs("triple-negative-surgical-cohort")], comparator: [], comparatorKind: "none",
    regimen: "Kaplan-Meier survival estimate after primary surgery, treatment as given in routine care",
  },
  nodes13: {
    slice: SLICE, population: surgery, intervention: [obs("one-to-three-positive-nodes")], comparator: [obs("no-positive-nodes")], comparatorKind: "observation",
    regimen: "One to three positive axillary nodes versus none at surgery",
  },
  nodes49: {
    slice: SLICE, population: surgery, intervention: [obs("four-to-nine-positive-nodes")], comparator: [obs("no-positive-nodes")], comparatorKind: "observation",
    regimen: "Four to nine positive axillary nodes versus none at surgery",
  },
  nodes10: {
    slice: SLICE, population: surgery, intervention: [obs("ten-or-more-positive-nodes")], comparator: [obs("no-positive-nodes")], comparatorKind: "observation",
    regimen: "Ten or more positive axillary nodes versus none at surgery",
  },
  stils: {
    slice: SLICE, population: surgery, intervention: [obs("higher-stromal-tils")], comparator: [obs("lower-stromal-tils")], comparatorKind: "observation",
    regimen: "Each additional percentage point of stromal tumour-infiltrating lymphocytes on the surgical specimen",
  },
  ki67Mayo: {
    slice: SLICE, population: surgery, intervention: [obs("higher-ki-67")], comparator: [obs("lower-ki-67")], comparatorKind: "observation",
    regimen: "Each additional percentage point of Ki67 on the surgical specimen",
  },
  ki67Cutoff: {
    slice: SLICE, population: surgery, intervention: [obs("ki-67-above-30-percent")], comparator: [obs("ki-67-30-percent-or-below")], comparatorKind: "observation",
    regimen: "Ki-67 above 30 percent versus 30 percent or less on the surgical specimen",
  },
  ki67Stage1: {
    slice: SLICE, population: stageI, intervention: [obs("ki-67-above-30-percent")], comparator: [obs("ki-67-30-percent-or-below")], comparatorKind: "observation",
    regimen: "Ki-67 above 30 percent versus 30 percent or less on the surgical specimen, stage I only",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  rateMayo:
    "This is a retrospective series from one cancer centre covering many years of changing surgery, radiotherapy and chemotherapy, and the paper does not print the number of events. The rate describes women treated in that era and cannot show what a woman treated today should expect.",
  rateBcou:
    "These women were diagnosed decades ago and most had no adjuvant chemotherapy. The paper describes the cohort's stage inconsistently, and its listed exclusions do not add up to the number analysed, so the rate cannot be matched to a stage with confidence.",
  hrMayo:
    "This hazard ratio comes from one multivariable model fitted to a retrospective single-centre series in which treatment was not randomised. Several predictors had missing values that were filled in by imputation, and the paper tested only the model as a whole in an outside cohort, where it did not rank patients better than tumour size and nodal status. It shows an association within this series and not what would follow from changing treatment.",
  hrMayoNull:
    "This hazard ratio is one term in a model with many other predictors. The interval is narrow because Ki67 is counted per percentage point, so it cannot rule out a real difference across the whole range of Ki67, and the paper keeps the term in the model whether or not it is significant. It does not show that Ki67 is unimportant.",
  fudan:
    "The Ki-67 cutoff was picked as the value that best separated outcomes in the same patients it was then tested on, so the separation is likely overstated and the cutoff has not been validated in a second cohort. The abstract and the Results give different p-values for the cutoff itself. This is a single-centre retrospective series, and the paper does not say how many deaths or relapses lie behind each hazard ratio.",
  stage1:
    "Very few women in this stage had an event, so the estimate is unstable. The paper does not say whether this subgroup comes from the whole cohort or the matched cohort, and the stage-specific analyses were not corrected for the many subgroups examined.",
} as const;

const os: Endpoint = "overall-survival";
const rfs: Endpoint = "recurrence-free-survival";
const dfs: Endpoint = "disease-free-survival";

const mayo = "In the Mayo Clinic cohort of 605 women with triple-negative breast cancer treated with primary breast surgery";
const bcou = "In the British Columbia Breast Cancer Outcomes Unit validation cohort of 478 women with triple-negative breast cancer";
const fudan = "In the Fudan University Shanghai Cancer Center matched cohort of 1392 women with early triple-negative breast cancer who had surgery without neoadjuvant therapy";

export const pool436 = definePool({
  pool: 436, prefix: "p436-", results: batch, additions, designs, limits,
  readings: [
    ["mayo-rfs-5y", "rate", rfs, "rateMayo", `${mayo}, estimated 5-year recurrence-free survival was 71.4%, with median follow-up of 7.2 years.`],
    ["mayo-rfs-10y", "rate", rfs, "rateMayo", `${mayo}, estimated 10-year recurrence-free survival was 65.4%, with median follow-up of 7.2 years.`],
    ["mayo-os-5y", "rate", os, "rateMayo", `${mayo}, estimated 5-year overall survival was 77.3%, with median follow-up of 10.6 years.`],
    ["mayo-os-10y", "rate", os, "rateMayo", `${mayo}, estimated 10-year overall survival was 66.7%, with median follow-up of 10.6 years.`],
    ["bcou-rfs-5y", "rate", rfs, "rateBcou", `${bcou}, estimated 5-year recurrence-free survival was 63.8%, with median follow-up of about 15 years.`],
    ["bcou-os-5y", "rate", os, "rateBcou", `${bcou}, estimated 5-year overall survival was 72.2%, with median follow-up of about 15 years.`],
    ["mayo-rfs-hr-nodes-1-3", "nodes13", rfs, "hrMayo", `${mayo}, 1 to 3 positive nodes carried a multivariable hazard ratio for recurrence or death of 2.12 (95% CI 1.39 to 3.22) compared with no positive nodes.`],
    ["mayo-os-hr-nodes-1-3", "nodes13", os, "hrMayo", `${mayo}, 1 to 3 positive nodes carried a multivariable hazard ratio for death from any cause of 2.14 (95% CI 1.47 to 3.12) compared with no positive nodes.`],
    ["mayo-rfs-hr-nodes-4-9", "nodes49", rfs, "hrMayo", `${mayo}, 4 to 9 positive nodes carried a multivariable hazard ratio for recurrence or death of 2.98 (95% CI 1.65 to 5.40) compared with no positive nodes.`],
    ["mayo-os-hr-nodes-4-9", "nodes49", os, "hrMayo", `${mayo}, 4 to 9 positive nodes carried a multivariable hazard ratio for death from any cause of 3.41 (95% CI 1.99 to 5.83) compared with no positive nodes.`],
    ["mayo-rfs-hr-nodes-10-plus", "nodes10", rfs, "hrMayo", `${mayo}, 10 or more positive nodes carried a multivariable hazard ratio for recurrence or death of 8.90 (95% CI 4.61 to 17.18) compared with no positive nodes.`],
    ["mayo-os-hr-nodes-10-plus", "nodes10", os, "hrMayo", `${mayo}, 10 or more positive nodes carried a multivariable hazard ratio for death from any cause of 7.46 (95% CI 4.38 to 12.71) compared with no positive nodes.`],
    ["mayo-rfs-hr-stils", "stils", rfs, "hrMayo", `${mayo}, each additional percentage point of stromal tumour-infiltrating lymphocytes carried a multivariable hazard ratio for recurrence or death of 0.98 (95% CI 0.97 to 0.99).`],
    ["mayo-os-hr-stils", "stils", os, "hrMayo", `${mayo}, each additional percentage point of stromal tumour-infiltrating lymphocytes carried a multivariable hazard ratio for death from any cause of 0.99 (95% CI 0.98 to 0.99).`],
    ["mayo-rfs-hr-ki67", "ki67Mayo", rfs, "hrMayoNull", `${mayo}, each additional percentage point of Ki67 carried a multivariable hazard ratio for recurrence or death of 1.00 (95% CI 0.99 to 1.01), which crosses no effect.`],
    ["mayo-os-hr-ki67", "ki67Mayo", os, "hrMayoNull", `${mayo}, each additional percentage point of Ki67 carried a multivariable hazard ratio for death from any cause of 1.01 (95% CI 0.99 to 1.01), which crosses no effect.`],
    ["fuscc-os-hr-ki67-multivariate", "ki67Cutoff", os, "fudan", `${fudan}, a Ki-67 above 30% carried a multivariable hazard ratio for death of 1.947 (95% CI 1.108 to 3.421; p=0.020) compared with 30% or less.`],
    ["fuscc-dfs-hr-ki67-multivariate", "ki67Cutoff", dfs, "fudan", `${fudan}, a Ki-67 above 30% carried a multivariable hazard ratio for disease-free survival events (recurrence, metastasis or breast-cancer death) of 1.604 (95% CI 1.118 to 2.300; p=0.010) compared with 30% or less.`],
    ["fuscc-stage1-dfs-hr-ki67", "ki67Stage1", dfs, "stage1", "In the Fudan University Shanghai Cancer Center cohort of 523 women with stage I triple-negative breast cancer, a high Ki-67 (above the study's own high-versus-low cutoff) carried a univariate hazard ratio for disease-free survival events of 3.577 (95% CI 1.390 to 9.207; p=0.008) compared with a low Ki-67."],
    ["fuscc-stage1-os-hr-ki67", "ki67Stage1", os, "stage1", "In the Fudan University Shanghai Cancer Center cohort of 523 women with stage I triple-negative breast cancer, a high Ki-67 (above the study's own high-versus-low cutoff) carried a univariate hazard ratio for death of 42.152 (95% CI 0.316 to 5628.069; p=0.134), an interval so wide that it crosses no effect and supports no conclusion."],
  ],
  rules: {
    applicability(r, { limit }) {
      const notes: Record<string, string> = {};
      if (r.kind !== "landmark-rate") notes.confounded = limit;
      if (intervalSpansOne(r)) notes.imprecise = limit;
      return notes;
    },
    kind: r => (r.kind === "landmark-rate" ? "rate" : "prognosis"),
    inference: r => (r.kind === "landmark-rate" ? "observational-rate" : "prognostic-association"),
  },
});
