import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool667-oncology-2026-12-20.json";
import { DEFAULT_RULES, definePool, descriptiveAnalysis, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

// Pool 667 covers three full-text oncology papers:
// - 34037282 (PALOMA-3 post hoc prognostic factors and OS/PFS subgroup analyses)
// - 34062004 (BOSTON prespecified cytogenetic risk subgroup efficacy and safety analyses; TTNT rows remain unbound)
// - 34078314 (ALCYONE secondary HRQoL/PRO analyses)
// Assigned paper 34086067 (PMC8316231, HLX04 bevacizumab biosimilar PK in healthy Chinese male volunteers)
// was excluded because it enrolled only healthy volunteers with no cancer clinical outcomes.

const pal3Pop = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
} as const satisfies Situation;

const pal3PrePop = {
  ...pal3Pop,
  menopausalStatus: ["premenopausal"],
} as const satisfies Situation;

const pal3PostPop = {
  ...pal3Pop,
  menopausalStatus: ["postmenopausal"],
} as const satisfies Situation;

const bostonPop = {
  cancer: "multiple-myeloma",
  myelomaSetting: ["relapsed-refractory"],
  priorMyelomaLines: ["one", "two", "three"],
} as const satisfies Situation;

const alcyonePop = {
  cancer: "multiple-myeloma",
  myelomaSetting: ["newly-diagnosed"],
  myelomaTransplant: ["ineligible"],
} as const satisfies Situation;

const designs = {
  pal3: {
    slice: "metastatic-hrpos",
    population: pal3Pop,
    intervention: ["palbociclib", "fulvestrant"],
    comparator: ["fulvestrant"],
    comparatorKind: "placebo",
    regimen: "Palbociclib plus fulvestrant versus placebo plus fulvestrant",
  },
  pal3Pre: {
    slice: "metastatic-hrpos",
    population: pal3PrePop,
    intervention: ["palbociclib", "fulvestrant"],
    comparator: ["fulvestrant"],
    comparatorKind: "placebo",
    regimen: "Palbociclib plus fulvestrant versus placebo plus fulvestrant (pre- or perimenopausal with goserelin)",
  },
  pal3Post: {
    slice: "metastatic-hrpos",
    population: pal3PostPop,
    intervention: ["palbociclib", "fulvestrant"],
    comparator: ["fulvestrant"],
    comparatorKind: "placebo",
    regimen: "Palbociclib plus fulvestrant versus placebo plus fulvestrant (postmenopausal)",
  },
  pal3Prognostic: {
    slice: "metastatic-hrpos",
    population: pal3Pop,
    intervention: [{ kind: "observation", id: "baseline-prognostic-factor" }],
    comparator: [],
    comparatorKind: "observation",
    regimen: "Baseline prognostic factor in PALOMA-3 multivariable overall survival model",
  },
  boston: {
    slice: "myeloma-treatment",
    population: bostonPop,
    intervention: ["selinexor", "bortezomib", "dexamethasone"],
    comparator: ["bortezomib", "dexamethasone"],
    comparatorKind: "active",
    regimen: "Once-weekly selinexor plus bortezomib and dexamethasone versus twice-weekly bortezomib and dexamethasone",
  },
  alcyone: {
    slice: "myeloma-treatment",
    population: alcyonePop,
    intervention: ["daratumumab", "bortezomib", "melphalan", "prednisone"],
    comparator: ["bortezomib", "melphalan", "prednisone"],
    comparatorKind: "active",
    regimen: "Daratumumab plus bortezomib, melphalan, and prednisone versus bortezomib, melphalan, and prednisone",
  },
  alcyoneResp: {
    slice: "myeloma-treatment",
    population: alcyonePop,
    intervention: [{ kind: "observation", id: "depth-of-clinical-response" }],
    comparator: [],
    comparatorKind: "observation",
    regimen: "Post-randomisation time to quality-of-life worsening by depth of clinical response in pooled ALCYONE arms",
  },
  alcyoneMrd: {
    slice: "myeloma-treatment",
    population: alcyonePop,
    intervention: [{ kind: "observation", id: "mrd-negative" }],
    comparator: [{ kind: "observation", id: "mrd-positive" }],
    comparatorKind: "observation",
    regimen: "Post-randomisation time to quality-of-life worsening by minimal residual disease status in pooled ALCYONE arms",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  pal3PostHocOs:
    "Post hoc exploratory analysis without multiplicity adjustment; PALOMA-3 did not reach statistical significance for overall survival in the overall population, and no significant treatment-by-factor interactions were observed.",
  pal3PostHocPfs:
    "Post hoc exploratory subgroup analysis from PALOMA-3 using unstratified models without multiplicity adjustment.",
  pal3Prognostic:
    "Post hoc stepwise multivariable Cox analysis of baseline prognostic factors in PALOMA-3; reflects prognostic association rather than causal treatment effect.",
  pal3Subseq:
    "Post hoc descriptive summary of subsequent systemic anticancer therapy after study treatment discontinuation in PALOMA-3.",
  bostonSubgroup:
    "Prespecified subgroup analysis of open-label BOSTON; the trial was not powered for cytogenetic subgroups, all P values are one-sided and nominal without multiplicity adjustment, and crossover from Vd to selinexor was permitted after progression.",
  bostonExploratory:
    "Exploratory cytogenetic sub-subgroup analysis of open-label BOSTON with small sample size, wide confidence intervals, and nominal one-sided P values without multiplicity adjustment.",
  bostonSafety:
    "Descriptive safety summary by cytogenetic risk subgroup in open-label BOSTON without formal hypothesis testing between arms.",
  alcyonePro:
    "Secondary exploratory patient-reported outcome analysis of open-label ALCYONE without multiplicity adjustment or missing-data imputation; early between-group mean differences were below individual-level minimally important difference thresholds, and differences at later time points were not statistically significant.",
  alcyonePostRand:
    "Exploratory post-randomisation analysis pooling both ALCYONE treatment arms by achieved response depth or minimal residual disease status; groups were formed after randomisation and subgroup sample sizes were not printed.",
} as const;

const additions = {
  "metastatic-hrpos": {
    cohorts: [
      { id: "p667-pal3-itt", trial: "paloma-3", description: "PALOMA-3 overall randomised population with HR-positive, HER2-negative advanced breast cancer", n: 521 },
      { id: "p667-pal3-no-prior-ct", trial: "paloma-3", containedIn: "p667-pal3-itt", description: "PALOMA-3 patients without prior chemotherapy for advanced breast cancer", n: 344 },
      { id: "p667-pal3-prior-ct", trial: "paloma-3", containedIn: "p667-pal3-itt", description: "PALOMA-3 patients with prior chemotherapy for advanced breast cancer", n: 177 },
      { id: "p667-pal3-ets-no-prior-ct", trial: "paloma-3", containedIn: "p667-pal3-no-prior-ct", description: "PALOMA-3 endocrine-sensitive patients without prior chemotherapy for advanced breast cancer", n: 270 },
      { id: "p667-pal3-ets-prior-ct", trial: "paloma-3", containedIn: "p667-pal3-prior-ct", description: "PALOMA-3 endocrine-sensitive patients with prior chemotherapy for advanced breast cancer", n: 140 },
      { id: "p667-pal3-visceral", trial: "paloma-3", containedIn: "p667-pal3-itt", description: "PALOMA-3 patients with visceral disease", n: 311 },
      { id: "p667-pal3-visceral-no-ct", trial: "paloma-3", containedIn: "p667-pal3-visceral", description: "PALOMA-3 patients with visceral disease and no prior chemotherapy for advanced breast cancer", n: 191 },
      { id: "p667-pal3-visceral-ct", trial: "paloma-3", containedIn: "p667-pal3-visceral", description: "PALOMA-3 patients with visceral disease and prior chemotherapy for advanced breast cancer", n: 120 },
      { id: "p667-pal3-nonvisceral", trial: "paloma-3", containedIn: "p667-pal3-itt", description: "PALOMA-3 patients with nonvisceral disease", n: 210 },
      { id: "p667-pal3-nonvisceral-no-ct", trial: "paloma-3", containedIn: "p667-pal3-nonvisceral", description: "PALOMA-3 patients with nonvisceral disease and no prior chemotherapy for advanced breast cancer", n: 153 },
      { id: "p667-pal3-nonvisceral-ct", trial: "paloma-3", containedIn: "p667-pal3-nonvisceral", description: "PALOMA-3 patients with nonvisceral disease and prior chemotherapy for advanced breast cancer", n: 57 },
      { id: "p667-pal3-preperi", trial: "paloma-3", containedIn: "p667-pal3-itt", description: "PALOMA-3 overall pre- or perimenopausal patients", n: 108 },
      { id: "p667-pal3-preperi-ets", trial: "paloma-3", containedIn: "p667-pal3-preperi", description: "PALOMA-3 endocrine-sensitive pre- or perimenopausal patients", n: 76 },
      { id: "p667-pal3-preperi-no-ct", trial: "paloma-3", containedIn: "p667-pal3-preperi", description: "PALOMA-3 pre- or perimenopausal patients without prior chemotherapy", n: 73 },
      { id: "p667-pal3-post", trial: "paloma-3", containedIn: "p667-pal3-itt", description: "PALOMA-3 overall postmenopausal patients", n: 413 },
      { id: "p667-pal3-post-ets", trial: "paloma-3", containedIn: "p667-pal3-post", description: "PALOMA-3 endocrine-sensitive postmenopausal patients", n: 334 },
      { id: "p667-pal3-post-no-ct", trial: "paloma-3", containedIn: "p667-pal3-post", description: "PALOMA-3 postmenopausal patients without prior chemotherapy", n: 271 },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "myeloma-treatment": {
    cohorts: [
      { id: "p667-boston-itt", trial: "boston", description: "BOSTON intent-to-treat population with previously treated multiple myeloma", n: 402 },
      { id: "p667-boston-hr", trial: "boston", containedIn: "p667-boston-itt", description: "BOSTON high-risk cytogenetics subgroup (ITT)", n: 141 },
      { id: "p667-boston-sr", trial: "boston", containedIn: "p667-boston-itt", description: "BOSTON standard-risk cytogenetics subgroup (ITT)", n: 261 },
      { id: "p667-boston-hr-safety", trial: "boston", containedIn: "p667-boston-hr", description: "BOSTON high-risk cytogenetics safety population", n: 140 },
      { id: "p667-boston-sr-safety", trial: "boston", containedIn: "p667-boston-sr", description: "BOSTON standard-risk cytogenetics safety population", n: 259 },
      { id: "p667-alcyone-itt", trial: "alcyone", description: "ALCYONE intent-to-treat population with transplant-ineligible newly diagnosed multiple myeloma", n: 706 },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

export const pool667 = definePool({
  pool: 667,
  results: batch,
  designs,
  limits,
  additions,
  rules: {
    ...DEFAULT_RULES,
    kind(r, c) {
      if (r.endpointType === "safety") return "safety";
      if (c.endpoint === "adverse-event" || c.endpoint === "treatment-discontinuation") return "safety";
      if (descriptiveAnalysis(r) || r.groupBasis === "measured-characteristic" || r.groupBasis === "observed-outcome") return "rate";
      if (c.endpoint === "treatment-received") return "rate";
      return "rate";
    },
    inference(r, c) {
      if (r.groupBasis === "measured-characteristic" || r.groupBasis === "observed-outcome") {
        return "prognostic-association";
      }
      if (r.endpointType === "safety") return "rate-description";
      if (r.subgroup) return "randomized-subgroup";
      return DEFAULT_RULES.inference(r, c);
    },
    applicability(r, c) {
      const notes: Record<string, string> = {};
      if (r.subgroup) notes.subgroup = `Subgroup analysis: ${r.subgroup.definition}`;
      if (r.analysis === "post-hoc" || r.analysis === "exploratory") {
        notes.analysis = `${r.analysis === "post-hoc" ? "Post hoc" : "Exploratory"} analysis without multiplicity adjustment`;
      }
      if (c.result.includes("os") && r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower <= 1 && r.confidenceInterval.upper >= 1) {
        notes.imprecise = "Confidence interval crosses no effect";
      }
      return notes;
    },
  },
  readings: [
    // ---- 34037282 (PALOMA-3) ----
    ["34037282-mva-os-tx", "pal3", "overall-survival", "pal3PostHocOs",
      "In a post hoc multivariable Cox model of PALOMA-3 (n = 521) in HR-positive, HER2-negative advanced breast cancer, palbociclib plus fulvestrant versus placebo plus fulvestrant had an adjusted overall survival hazard ratio of 0.808 (95% CI 0.639 to 1.023, crosses no effect)."],
    ["34037282-mva-os-ets", "pal3Prognostic", "overall-survival", "pal3Prognostic",
      "In the PALOMA-3 multivariable overall survival model (n = 521), sensitivity to prior hormonal therapy versus no sensitivity was associated with a hazard ratio of 0.591 (95% CI 0.455 to 0.767)."],
    ["34037282-mva-os-nonvisceral", "pal3Prognostic", "overall-survival", "pal3Prognostic",
      "In the PALOMA-3 multivariable overall survival model (n = 521), nonvisceral versus visceral disease was associated with a hazard ratio of 0.556 (95% CI 0.436 to 0.709)."],
    ["34037282-mva-os-prior-ct", "pal3Prognostic", "overall-survival", "pal3Prognostic",
      "In the PALOMA-3 multivariable overall survival model (n = 521), prior chemotherapy versus no prior chemotherapy for advanced breast cancer was associated with a hazard ratio of 1.329 (95% CI 1.052 to 1.678)."],
    ["34037282-mva-os-ecog", "pal3Prognostic", "overall-survival", "pal3Prognostic",
      "In the PALOMA-3 multivariable overall survival model (n = 521), baseline ECOG performance status 1 or higher versus 0 was associated with a hazard ratio of 1.439 (95% CI 1.147 to 1.805)."],

    ["34037282-os-ecog0-hr", "pal3", "overall-survival", "pal3PostHocOs",
      "In PALOMA-3 patients with HR-positive, HER2-negative advanced breast cancer and baseline ECOG performance status 0, the overall survival hazard ratio for palbociclib plus fulvestrant versus placebo plus fulvestrant was 0.75 (95% CI 0.55 to 1.01, crosses no effect)."],
    ["34037282-os-ecog1-hr", "pal3", "overall-survival", "pal3PostHocOs",
      "In PALOMA-3 patients with HR-positive, HER2-negative advanced breast cancer and baseline ECOG performance status 1, the overall survival hazard ratio for palbociclib plus fulvestrant versus placebo plus fulvestrant was 0.79 (95% CI 0.54 to 1.15, crosses no effect)."],

    ["34037282-pfs-no-ct-hr", "pal3", "progression-free-survival", "pal3PostHocPfs",
      "In PALOMA-3 patients with HR-positive, HER2-negative advanced breast cancer without prior chemotherapy for advanced disease (n = 344), the progression-free survival hazard ratio for palbociclib plus fulvestrant versus placebo plus fulvestrant was 0.49 (95% CI 0.37 to 0.65)."],
    ["34037282-pfs-no-ct-med", "pal3", "progression-free-survival", "pal3PostHocPfs",
      "In PALOMA-3 patients without prior chemotherapy for advanced breast cancer (n = 344), median progression-free survival was 12.9 months with palbociclib plus fulvestrant (n = 234) versus 5.5 months with placebo plus fulvestrant (n = 110)."],
    ["34037282-pfs-prior-ct-hr", "pal3", "progression-free-survival", "pal3PostHocPfs",
      "In PALOMA-3 patients with HR-positive, HER2-negative advanced breast cancer and prior chemotherapy for advanced disease (n = 177), the progression-free survival hazard ratio for palbociclib plus fulvestrant versus placebo plus fulvestrant was 0.53 (95% CI 0.37 to 0.77)."],
    ["34037282-pfs-prior-ct-med", "pal3", "progression-free-survival", "pal3PostHocPfs",
      "In PALOMA-3 patients with prior chemotherapy for advanced breast cancer (n = 177), median progression-free survival was 9.5 months with palbociclib plus fulvestrant (n = 113) versus 3.5 months with placebo plus fulvestrant (n = 64)."],
    ["34037282-os-no-ct-hr", "pal3", "overall-survival", "pal3PostHocOs",
      "In PALOMA-3 patients with HR-positive, HER2-negative advanced breast cancer without prior chemotherapy for advanced disease (n = 344), the overall survival hazard ratio for palbociclib plus fulvestrant versus placebo plus fulvestrant was 0.75 (95% CI 0.56 to 1.01, crosses no effect)."],
    ["34037282-os-no-ct-med", "pal3", "overall-survival", "pal3PostHocOs",
      "In PALOMA-3 patients without prior chemotherapy for advanced breast cancer (n = 344), median overall survival was 39.7 months with palbociclib plus fulvestrant (n = 234) versus 29.5 months with placebo plus fulvestrant (n = 110)."],
    ["34037282-os-prior-ct-hr", "pal3", "overall-survival", "pal3PostHocOs",
      "In PALOMA-3 patients with HR-positive, HER2-negative advanced breast cancer and prior chemotherapy for advanced disease (n = 177), the overall survival hazard ratio for palbociclib plus fulvestrant versus placebo plus fulvestrant was 0.91 (95% CI 0.63 to 1.32, crosses no effect)."],
    ["34037282-os-prior-ct-med", "pal3", "overall-survival", "pal3PostHocOs",
      "In PALOMA-3 patients with prior chemotherapy for advanced breast cancer (n = 177), median overall survival was 25.6 months with palbociclib plus fulvestrant (n = 113) versus 26.2 months with placebo plus fulvestrant (n = 64)."],

    ["34037282-pfs-ets-no-ct-hr", "pal3", "progression-free-survival", "pal3PostHocPfs",
      "In PALOMA-3 endocrine-sensitive patients without prior chemotherapy for advanced breast cancer (n = 270), the progression-free survival hazard ratio for palbociclib plus fulvestrant versus placebo plus fulvestrant was 0.46 (95% CI 0.33 to 0.64)."],
    ["34037282-os-ets-no-ct-hr", "pal3", "overall-survival", "pal3PostHocOs",
      "In PALOMA-3 endocrine-sensitive patients without prior chemotherapy for advanced breast cancer (n = 270), the overall survival hazard ratio for palbociclib plus fulvestrant versus placebo plus fulvestrant was 0.68 (95% CI 0.48 to 0.96)."],
    ["34037282-pfs-ets-prior-ct-hr", "pal3", "progression-free-survival", "pal3PostHocPfs",
      "In PALOMA-3 endocrine-sensitive patients with prior chemotherapy for advanced breast cancer (n = 140), the progression-free survival hazard ratio for palbociclib plus fulvestrant versus placebo plus fulvestrant was 0.50 (95% CI 0.33 to 0.76)."],
    ["34037282-os-ets-prior-ct-hr", "pal3", "overall-survival", "pal3PostHocOs",
      "In PALOMA-3 endocrine-sensitive patients with prior chemotherapy for advanced breast cancer (n = 140), the overall survival hazard ratio for palbociclib plus fulvestrant versus placebo plus fulvestrant was 0.84 (95% CI 0.54 to 1.28, crosses no effect)."],

    ["34037282-os-visc-hr", "pal3", "overall-survival", "pal3PostHocOs",
      "In PALOMA-3 patients with visceral HR-positive, HER2-negative advanced breast cancer (n = 311), the overall survival hazard ratio for palbociclib plus fulvestrant versus placebo plus fulvestrant was 0.85 (95% CI 0.64 to 1.13, crosses no effect)."],
    ["34037282-pfs-visc-hr", "pal3", "progression-free-survival", "pal3PostHocPfs",
      "In PALOMA-3 patients with visceral HR-positive, HER2-negative advanced breast cancer (n = 311), the progression-free survival hazard ratio for palbociclib plus fulvestrant versus placebo plus fulvestrant was 0.50 (95% CI 0.38 to 0.65)."],
    ["34037282-os-nonvisc-hr", "pal3", "overall-survival", "pal3PostHocOs",
      "In PALOMA-3 patients with nonvisceral HR-positive, HER2-negative advanced breast cancer (n = 210), the overall survival hazard ratio for palbociclib plus fulvestrant versus placebo plus fulvestrant was 0.69 (95% CI 0.46 to 1.04, crosses no effect)."],
    ["34037282-pfs-nonvisc-hr", "pal3", "progression-free-survival", "pal3PostHocPfs",
      "In PALOMA-3 patients with nonvisceral HR-positive, HER2-negative advanced breast cancer (n = 210), the progression-free survival hazard ratio for palbociclib plus fulvestrant versus placebo plus fulvestrant was 0.48 (95% CI 0.33 to 0.71)."],

    ["34037282-os-preperi-hr", "pal3Pre", "overall-survival", "pal3PostHocOs",
      "In PALOMA-3 pre- or perimenopausal patients with HR-positive, HER2-negative advanced breast cancer (n = 108), the overall survival hazard ratio for palbociclib plus fulvestrant versus placebo plus fulvestrant was 1.07 (95% CI 0.61 to 1.86, crosses no effect)."],
    ["34037282-pfs-preperi-hr", "pal3Pre", "progression-free-survival", "pal3PostHocPfs",
      "In PALOMA-3 pre- or perimenopausal patients with HR-positive, HER2-negative advanced breast cancer (n = 108), the progression-free survival hazard ratio for palbociclib plus fulvestrant versus placebo plus fulvestrant was 0.46 (95% CI 0.28 to 0.75)."],
    ["34037282-os-post-hr", "pal3Post", "overall-survival", "pal3PostHocOs",
      "In PALOMA-3 postmenopausal patients with HR-positive, HER2-negative advanced breast cancer (n = 413), the overall survival hazard ratio for palbociclib plus fulvestrant versus placebo plus fulvestrant was 0.73 (95% CI 0.57 to 0.95)."],
    ["34037282-pfs-post-hr", "pal3Post", "progression-free-survival", "pal3PostHocPfs",
      "In PALOMA-3 postmenopausal patients with HR-positive, HER2-negative advanced breast cancer (n = 413), the progression-free survival hazard ratio for palbociclib plus fulvestrant versus placebo plus fulvestrant was 0.52 (95% CI 0.40 to 0.66)."],
    ["34037282-subsequent-tx", "pal3", "treatment-received", "pal3Subseq",
      "In PALOMA-3, subsequent systemic anticancer therapy after study treatment discontinuation was received by 249 of 347 patients (71.8%) in the palbociclib plus fulvestrant arm and 140 of 174 patients (80.5%) in the placebo plus fulvestrant arm."],

    // ---- 34062004 (BOSTON cytogenetics) ----
    ["34062004-hr-pfs-hr", "boston", "progression-free-survival", "bostonSubgroup",
      "In the BOSTON high-risk cytogenetics subgroup of previously treated multiple myeloma (n = 141), the progression-free survival hazard ratio for once-weekly selinexor plus bortezomib and dexamethasone versus twice-weekly bortezomib and dexamethasone was 0.73 (95% CI 0.47 to 1.14, crosses no effect; nominal one-sided P = 0.083)."],
    ["34062004-hr-pfs-med", "boston", "progression-free-survival", "bostonSubgroup",
      "In the BOSTON high-risk cytogenetics subgroup (n = 141), median progression-free survival was 12.91 months with selinexor, bortezomib, and dexamethasone (n = 70) versus 8.61 months with bortezomib and dexamethasone (n = 71)."],
    ["34062004-hr-os-hr", "boston", "overall-survival", "bostonSubgroup",
      "In the BOSTON high-risk cytogenetics subgroup (n = 141, median follow-up 21 months), the overall survival hazard ratio for selinexor, bortezomib, and dexamethasone versus bortezomib and dexamethasone was 0.87 (95% CI 0.52 to 1.46, crosses no effect; nominal one-sided P = 0.304)."],
    ["34062004-hr-os-med", "boston", "overall-survival", "bostonSubgroup",
      "In the BOSTON high-risk cytogenetics subgroup (median follow-up 21 months), median overall survival was 22.87 months with selinexor, bortezomib, and dexamethasone (n = 70) versus 24.84 months with bortezomib and dexamethasone (n = 71)."],
    ["34062004-hr-orr", "boston", "objective-response", "bostonSubgroup",
      "In the BOSTON high-risk cytogenetics subgroup, overall response rate was 55 of 70 patients (78.6%) with selinexor, bortezomib, and dexamethasone versus 41 of 71 patients (57.7%) with bortezomib and dexamethasone."],
    ["34062004-hr-orr-or", "boston", "objective-response", "bostonSubgroup",
      "In the BOSTON high-risk cytogenetics subgroup (n = 141), the odds ratio for overall response with selinexor, bortezomib, and dexamethasone versus bortezomib and dexamethasone was 2.68 (95% CI 1.28 to 5.62; nominal one-sided P = 0.004)."],
    ["34062004-hr-scr", "boston", "stringent-complete-response", "bostonSubgroup",
      "In the BOSTON high-risk cytogenetics subgroup, stringent complete response occurred in 4 of 70 patients (5.7%) with selinexor, bortezomib, and dexamethasone versus 3 of 71 patients (4.2%) with bortezomib and dexamethasone."],

    ["34062004-sr-pfs-hr", "boston", "progression-free-survival", "bostonSubgroup",
      "In the BOSTON standard-risk cytogenetics subgroup of previously treated multiple myeloma (n = 261), the progression-free survival hazard ratio for selinexor, bortezomib, and dexamethasone versus bortezomib and dexamethasone was 0.61 (95% CI 0.42 to 0.88; nominal one-sided P = 0.004)."],
    ["34062004-sr-pfs-med", "boston", "progression-free-survival", "bostonSubgroup",
      "In the BOSTON standard-risk cytogenetics subgroup (n = 261), median progression-free survival was 16.62 months with selinexor, bortezomib, and dexamethasone (n = 125) versus 9.46 months with bortezomib and dexamethasone (n = 136)."],
    ["34062004-sr-os-hr", "boston", "overall-survival", "bostonSubgroup",
      "In the BOSTON standard-risk cytogenetics subgroup (n = 261, median follow-up 21 months), the overall survival hazard ratio for selinexor, bortezomib, and dexamethasone versus bortezomib and dexamethasone was 0.75 (95% CI 0.46 to 1.23, crosses no effect; nominal one-sided P = 0.129)."],
    ["34062004-sr-orr", "boston", "objective-response", "bostonSubgroup",
      "In the BOSTON standard-risk cytogenetics subgroup, overall response rate was 94 of 125 patients (75.2%) with selinexor, bortezomib, and dexamethasone versus 88 of 136 patients (64.7%) with bortezomib and dexamethasone."],
    ["34062004-sr-orr-or", "boston", "objective-response", "bostonSubgroup",
      "In the BOSTON standard-risk cytogenetics subgroup (n = 261), the odds ratio for overall response with selinexor, bortezomib, and dexamethasone versus bortezomib and dexamethasone was 1.65 (95% CI 0.97 to 2.83, crosses no effect; nominal one-sided P = 0.033)."],
    ["34062004-sr-scr", "boston", "stringent-complete-response", "bostonSubgroup",
      "In the BOSTON standard-risk cytogenetics subgroup, stringent complete response occurred in 15 of 125 patients (12.0%) with selinexor, bortezomib, and dexamethasone versus 10 of 136 patients (7.4%) with bortezomib and dexamethasone."],

    ["34062004-del17p-orr", "boston", "objective-response", "bostonExploratory",
      "In the BOSTON exploratory del(17p) subgroup of previously treated multiple myeloma, the odds ratio for overall response with selinexor, bortezomib, and dexamethasone versus bortezomib and dexamethasone was 5.3 (95% CI 1.28 to 22.19; nominal one-sided P = 0.010)."],
    ["34062004-del17p-os-hr", "boston", "overall-survival", "bostonExploratory",
      "In the BOSTON exploratory del(17p) subgroup of previously treated multiple myeloma, the overall survival hazard ratio for selinexor, bortezomib, and dexamethasone versus bortezomib and dexamethasone was 0.43 (95% CI 0.16 to 1.16, crosses no effect; nominal one-sided P = 0.04)."],
    ["34062004-2abn-pfs-hr", "boston", "progression-free-survival", "bostonExploratory",
      "In the BOSTON exploratory subgroup with two or more cytogenetic abnormalities, the progression-free survival hazard ratio for selinexor, bortezomib, and dexamethasone versus bortezomib and dexamethasone was 0.54 (95% CI 0.22 to 1.33, crosses no effect; nominal one-sided P = 0.09)."],

    ["34062004-hr-g3-heme", "boston", "adverse-event", "bostonSafety",
      "In the BOSTON high-risk cytogenetics safety population, grade 3 or higher hematologic adverse events occurred in 60 of 70 patients (85.7%) treated with selinexor, bortezomib, and dexamethasone versus 45 of 70 patients (64.3%) treated with bortezomib and dexamethasone."],
    ["34062004-sr-g3-heme", "boston", "adverse-event", "bostonSafety",
      "In the BOSTON standard-risk cytogenetics safety population, grade 3 or higher hematologic adverse events occurred in 106 of 125 patients (84.8%) treated with selinexor, bortezomib, and dexamethasone versus 82 of 134 patients (61.2%) treated with bortezomib and dexamethasone."],
    ["34062004-hr-g2-pn", "boston", "adverse-event", "bostonSafety",
      "In the BOSTON high-risk cytogenetics safety population, grade 2 or higher peripheral neuropathy occurred in 25.7% of 70 patients treated with selinexor, bortezomib, and dexamethasone versus 35.7% of 70 patients treated with bortezomib and dexamethasone."],
    ["34062004-sr-g2-pn", "boston", "adverse-event", "bostonSafety",
      "In the BOSTON standard-risk cytogenetics safety population, grade 2 or higher peripheral neuropathy occurred in 18.4% of 125 patients treated with selinexor, bortezomib, and dexamethasone versus 33.6% of 134 patients treated with bortezomib and dexamethasone."],
    ["34062004-hr-discont-ae", "boston", "treatment-discontinuation", "bostonSafety",
      "In the BOSTON high-risk cytogenetics safety population, treatment discontinuation due to an adverse event occurred in 11 of 70 patients (15.7%) treated with selinexor, bortezomib, and dexamethasone versus 6 of 70 patients (8.6%) treated with bortezomib and dexamethasone."],
    ["34062004-sr-discont-ae", "boston", "treatment-discontinuation", "bostonSafety",
      "In the BOSTON standard-risk cytogenetics safety population, treatment discontinuation due to an adverse event occurred in 30 of 125 patients (24.0%) treated with selinexor, bortezomib, and dexamethasone versus 26 of 134 patients (19.4%) treated with bortezomib and dexamethasone."],
    ["34062004-hr-death-ae", "boston", "adverse-event", "bostonSafety",
      "In the BOSTON high-risk cytogenetics safety population, death due to an adverse event occurred in 2 of 70 patients (2.9%) treated with selinexor, bortezomib, and dexamethasone versus 3 of 70 patients (4.3%) treated with bortezomib and dexamethasone."],
    ["34062004-sr-death-ae", "boston", "adverse-event", "bostonSafety",
      "In the BOSTON standard-risk cytogenetics safety population, death due to an adverse event occurred in 10 of 125 patients (8.0%) treated with selinexor, bortezomib, and dexamethasone versus 7 of 134 patients (5.2%) treated with bortezomib and dexamethasone."],
    ["34062004-hr-g3-thrombo", "boston", "adverse-event", "bostonSafety",
      "In the BOSTON high-risk cytogenetics safety population, grade 3 or higher thrombocytopenia occurred in 38 of 70 patients (54.3%) treated with selinexor, bortezomib, and dexamethasone versus 14 of 70 patients (20.0%) treated with bortezomib and dexamethasone."],
    ["34062004-sr-g3-thrombo", "boston", "adverse-event", "bostonSafety",
      "In the BOSTON standard-risk cytogenetics safety population, grade 3 or higher thrombocytopenia occurred in 40 of 125 patients (32.0%) treated with selinexor, bortezomib, and dexamethasone versus 22 of 134 patients (16.4%) treated with bortezomib and dexamethasone."],

    // ---- 34078314 (ALCYONE HRQoL) ----
    ["34078314-ghs-m3-diff", "alcyone", "quality-of-life", "alcyonePro",
      "In ALCYONE for transplant-ineligible newly diagnosed multiple myeloma, the month-3 least squares mean change from baseline in EORTC QLQ-C30 Global Health Status was 3.4 points higher with D-VMP than with VMP (7.3 versus 3.9, P = 0.024)."],
    ["34078314-vas-m3-diff", "alcyone", "quality-of-life", "alcyonePro",
      "In ALCYONE for transplant-ineligible newly diagnosed multiple myeloma, the month-3 least squares mean change from baseline in EQ-5D-5L VAS was 3.1 points higher with D-VMP than with VMP (7 versus 3.8, P = 0.016)."],
    ["34078314-vas-m3-mid-or", "alcyone", "quality-of-life", "alcyonePro",
      "In ALCYONE, the odds ratio for achieving a clinically meaningful EQ-5D-5L VAS improvement at month 3 with D-VMP versus VMP was 1.72 (P = 0.0025)."],
    ["34078314-vas-m3-mid-pct", "alcyone", "quality-of-life", "alcyonePro",
      "In ALCYONE, a clinically meaningful EQ-5D-5L VAS improvement at month 3 was reported by 54.8% of patients in the D-VMP arm versus 41.3% in the VMP arm."],
    ["34078314-pain-m36-mid-pct", "alcyone", "quality-of-life", "alcyonePro",
      "In ALCYONE at month 36, a clinically meaningful change of at least 10 points in EORTC QLQ-C30 pain score was reported by 75% of patients in the D-VMP arm and 71% in the VMP arm."],
    ["34078314-ttw-ghs-cr-vs-vgpr", "alcyoneResp", "quality-of-life", "alcyonePostRand",
      "In pooled ALCYONE arms, time to worsening of Global Health Status for complete or stringent complete response versus VGPR or partial response had a hazard ratio of 0.72 (95% CI 0.54 to 0.96, P = 0.025)."],
    ["34078314-ttw-ghs-sd-vs-vgpr", "alcyoneResp", "quality-of-life", "alcyonePostRand",
      "In pooled ALCYONE arms, time to worsening of Global Health Status for stable disease versus VGPR or partial response had a hazard ratio of 1.75 (95% CI 1.16 to 2.66, P = 0.008)."],
    ["34078314-ttw-ghs-mrd", "alcyoneMrd", "quality-of-life", "alcyonePostRand",
      "In pooled ALCYONE arms, time to worsening of Global Health Status for MRD-negative versus MRD-positive patients had a hazard ratio of 0.70 (95% CI 0.50 to 0.99, P = 0.042)."],
    ["34078314-ttw-pain-mrd", "alcyoneMrd", "quality-of-life", "alcyonePostRand",
      "In pooled ALCYONE arms, time to worsening of pain for MRD-negative versus MRD-positive patients had a hazard ratio of 0.60 (95% CI 0.43 to 0.83, P = 0.002)."],
  ],
});
