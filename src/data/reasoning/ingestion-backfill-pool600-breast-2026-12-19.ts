import batch from "../paper-results-fulltext-pool600-breast-2026-12-19.json";
import { definePool, type SliceAdditions } from "./ingestion-pool";

const additions = {
  "hr-positive-cdk46": {
    cohorts: [
      { id: "p600-c9741-itt", n: 1973, description: "C9741 randomised node-positive early breast cancer cohort" },
      { id: "p600-c9741-erpos-post", n: 657, containedIn: "p600-c9741-itt", description: "C9741 ER-positive postmenopausal subgroup" },
      { id: "p600-c9741-erpos-pre", n: 610, containedIn: "p600-c9741-itt", description: "C9741 ER-positive premenopausal subgroup" },
      { id: "p600-c9741-set23", n: 613, containedIn: "p600-c9741-itt", description: "C9741 ER-positive biomarker subset with evaluable SET2,3 index" },
      { id: "p600-c9741-set23-high", n: 244, containedIn: "p600-c9741-set23", description: "C9741 ER-positive biomarker subset with high SET2,3 index" },
      { id: "p600-c9741-seterpr", n: 622, containedIn: "p600-c9741-itt", description: "C9741 ER-positive biomarker subset with evaluable SETER/PR index" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-hrpos": {
    cohorts: [
      { id: "p600-aoyama-all", n: 45, description: "Aoyama retrospective single-centre Dato-DXd cohort in HR-positive, HER2-negative metastatic breast cancer" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "tnbc-residual": {
    cohorts: [
      { id: "p600-lee-tnbc-all", n: 174, description: "Lee retrospective Korean early-stage TNBC cohort treated with neoadjuvant KEYNOTE-522 regimen" },
      { id: "p600-lee-tnbc-n3", n: 19, containedIn: "p600-lee-tnbc-all", description: "Lee early-stage TNBC clinical N3 subgroup" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-her2": {
    cohorts: [
      { id: "p600-tsurutani-safety", n: 1731, description: "Tsurutani Japanese T-DXd post-marketing surveillance safety analysis set in HER2-positive unresectable or recurrent breast cancer" },
      { id: "p600-tsurutani-eff", n: 1711, containedIn: "p600-tsurutani-safety", description: "Tsurutani Japanese T-DXd post-marketing surveillance effectiveness analysis set" },
      { id: "p600-tsurutani-brain", n: 365, containedIn: "p600-tsurutani-eff", description: "Tsurutani Japanese T-DXd post-marketing surveillance brain metastasis subgroup" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const c9741Pop = {
  cancer: "breast-cancer",
  phase: ["adjuvant-after-primary-surgery"],
  axillaryNodes: ["1-3", "4-or-more"],
} as const;

const aoyamaPop = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
} as const;

const leePop = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  phase: ["neoadjuvant"],
} as const;

const tsurutaniPop = {
  cancer: "breast-cancer",
  receptorStatus: ["her2-positive"],
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line", "metastatic-later-line"],
} as const;

const tsurutaniBrainPop = {
  ...tsurutaniPop,
  cnsMetastasisStatus: ["stable-treated", "active-untreated", "active-progressing"],
} as const;

export const pool600 = definePool({
  pool: 600,
  results: batch,
  additions,
  designs: {
    c9741: {
      slice: "hr-positive-cdk46",
      population: c9741Pop,
      intervention: [{ kind: "strategy", id: "dose-dense-adjuvant-chemotherapy" }],
      comparator: [{ kind: "strategy", id: "conventional-adjuvant-chemotherapy" }],
      comparatorKind: "active",
    },
    c9741Post: {
      slice: "hr-positive-cdk46",
      population: { ...c9741Pop, menopausalStatus: ["postmenopausal"] },
      intervention: [{ kind: "strategy", id: "dose-dense-adjuvant-chemotherapy" }],
      comparator: [{ kind: "strategy", id: "conventional-adjuvant-chemotherapy" }],
      comparatorKind: "active",
    },
    c9741Pre: {
      slice: "hr-positive-cdk46",
      population: { ...c9741Pop, menopausalStatus: ["premenopausal"] },
      intervention: [{ kind: "strategy", id: "dose-dense-adjuvant-chemotherapy" }],
      comparator: [{ kind: "strategy", id: "conventional-adjuvant-chemotherapy" }],
      comparatorKind: "active",
    },
    aoyama: {
      slice: "metastatic-hrpos",
      population: aoyamaPop,
      intervention: ["datopotamab-deruxtecan"],
      comparator: [],
      comparatorKind: "none",
    },
    lee: {
      slice: "tnbc-residual",
      population: leePop,
      intervention: ["pembrolizumab", "paclitaxel", "carboplatin", { kind: "strategy", id: "doxorubicin-or-epirubicin" }, "cyclophosphamide"],
      comparator: [],
      comparatorKind: "none",
    },
    tsurutani: {
      slice: "metastatic-her2",
      population: tsurutaniPop,
      intervention: ["trastuzumab-deruxtecan"],
      comparator: [],
      comparatorKind: "none",
    },
    tsurutaniBrain: {
      slice: "metastatic-her2",
      population: tsurutaniBrainPop,
      intervention: ["trastuzumab-deruxtecan"],
      comparator: [],
      comparatorKind: "none",
    },
  },
  rules: {
    kind: (r) => {
      if (r.endpointType === "safety") return "safety";
      if (r.id === "39746162-dfs-overall" || r.id === "39746162-os-overall") return "effect";
      return "rate";
    },
    inference: (r) => {
      if (r.id === "39746162-dfs-overall" || r.id === "39746162-os-overall") return "randomized-comparison";
      if (r.id.startsWith("39746162-set23-") && r.id.endsWith("-prog")) return "prognostic-association";
      if (r.id.startsWith("39746162-")) return "randomized-subgroup";
      if (r.id === "42684568-orr-by-tdxd" || r.id === "42684568-pfs-by-tdxd") return "observational-comparison";
      if (r.id === "41918183-ki67-pcr-mv" || r.id === "41918183-efs-12m-pcr" || r.id === "41918183-efs-pcr-logrank") return "prognostic-association";
      if (r.id.startsWith("41619105-ild-risk-")) return "prognostic-association";
      return "observational-rate";
    },
    uncontrolled: {
      when: (r) => !r.id.startsWith("39746162-"),
      note: "This observational cohort had no concurrent randomised control group.",
    },
  },
  limits: {
    c9741Main: "C9741 was conducted before routine HER2 testing and modern endocrine or CDK4/6 adjuvant therapy, so absolute benefits in contemporary practice may differ.",
    c9741Sub: "This exploratory subgroup analysis had no significant treatment-by-menopausal-status interaction, and C9741 predated routine HER2 testing.",
    c9741Bio: "The biomarker subset came from optional archived tissue banking with larger tumours and more mastectomies than excluded patients, and interaction tests used a relaxed prespecified threshold because the parent trial was not powered for interaction testing.",
    aoyama: "This small single-centre retrospective cohort had heavily pretreated patients, wide confidence intervals, and no multivariable adjustment for baseline imbalances between prior T-DXd and T-DXd-naïve groups.",
    lee: "This single-centre retrospective Korean cohort had short follow-up with few event-free survival events, physician-discretion adjuvant therapy, and an abstract-versus-text discrepancy for any-grade immune-related adverse events.",
    leePost: "Pathological complete response is an outcome observed after neoadjuvant treatment begins rather than a baseline characteristic, and event counts were small in this retrospective single-centre cohort.",
    tsurutani: "This nationwide post-marketing surveillance cohort included only Japanese patients (mostly stage IV plus some unresectable locally advanced disease) with a capped observation period from T-DXd initiation.",
    tsurutaniSex: "This observational post-marketing surveillance cohort included only Japanese patients, and the male subgroup was very small, producing a wide confidence interval.",
  },
  readings: [
    // 39746162 (C9741)
    ["39746162-dfs-overall", "c9741", "disease-free-survival", "c9741Main", "In C9741 (1,973 randomised patients with node-positive early breast cancer; 649 events at 12 years median follow-up), adjuvant dose-dense chemotherapy improved disease-free survival versus conventional chemotherapy (HR 0.77, 95% CI 0.66 to 0.90; P = 0.0009)."],
    ["39746162-os-overall", "c9741", "overall-survival", "c9741Main", "In C9741 (1,973 randomised patients with node-positive early breast cancer; 546 deaths at 12 years median follow-up), adjuvant dose-dense chemotherapy improved overall survival versus conventional chemotherapy (HR 0.80, 95% CI 0.67 to 0.95; P = 0.0088)."],
    ["39746162-dfs-erpos-post", "c9741Post", "disease-free-survival", "c9741Sub", "In the exploratory ER-positive postmenopausal subgroup of C9741 (657 patients), estimated 10-year disease-free survival was 70.1% with dose-dense versus 63.8% with conventional chemotherapy (HR 0.70, 95% CI 0.54 to 0.91; P = 0.007)."],
    ["39746162-dfs-erpos-pre", "c9741Pre", "disease-free-survival", "c9741Sub", "In the exploratory ER-positive premenopausal subgroup of C9741 (610 patients), estimated 10-year disease-free survival was 77.2% with dose-dense versus 74.6% with conventional chemotherapy (HR 0.94, 95% CI 0.68 to 1.29, crosses no effect)."],
    ["39746162-set23-dfs-prog", "c9741", "disease-free-survival", "c9741Bio", "In the C9741 ER-positive biomarker subset (613 patients), high versus low SET2,3 index was associated with 10-year disease-free survival of 77.7% versus 58.2% (HR 0.38, 95% CI 0.27 to 0.53; P < 0.0001)."],
    ["39746162-set23-os-prog", "c9741", "overall-survival", "c9741Bio", "In the C9741 ER-positive biomarker subset (613 patients), high versus low SET2,3 index was associated with 10-year overall survival of 86.9% versus 65.9% (HR 0.37, 95% CI 0.26 to 0.54; P < 0.0001)."],
    ["39746162-dfs-set23-low", "c9741", "disease-free-survival", "c9741Bio", "In the C9741 ER-positive low SET2,3 exploratory subgroup, the disease-free survival hazard ratio for dose-dense versus conventional chemotherapy was 0.77 (95% CI 0.56 to 1.04, crosses no effect)."],
    ["39746162-dfs-set23-high", "c9741", "disease-free-survival", "c9741Bio", "In the C9741 ER-positive high SET2,3 exploratory subgroup (244 of 613 biomarker patients), the disease-free survival hazard ratio for dose-dense versus conventional chemotherapy was 0.86 (95% CI 0.51 to 1.44, crosses no effect)."],
    ["39746162-set23-dfs-inter", "c9741", "disease-free-survival", "c9741Bio", "In C9741 ER-positive breast cancer (613 patients), the continuous SET2,3 index by dose-dense chemotherapy interaction test for disease-free survival gave P = 0.0998."],
    ["39746162-set23-os-inter", "c9741", "overall-survival", "c9741Bio", "In C9741 ER-positive breast cancer (613 patients), the continuous SET2,3 index by dose-dense chemotherapy interaction test for overall survival gave P = 0.027."],
    ["39746162-seterpr-os-inter", "c9741", "overall-survival", "c9741Bio", "In C9741 ER-positive breast cancer (622 patients), the SETER/PR endocrine-activity component showed a treatment-arm interaction for overall survival (P = 0.030), whereas BPI did not (P = 0.45)."],

    // 42684568 (Aoyama Dato-DXd after T-DXd)
    ["42684568-orr-overall", "aoyama", "objective-response", "aoyama", "In Aoyama and colleagues’ retrospective cohort of 45 heavily pretreated patients with HR-positive, HER2-negative metastatic breast cancer receiving datopotamab deruxtecan, the objective response rate was 24.4%."],
    ["42684568-orr-by-tdxd", "aoyama", "objective-response", "aoyama", "In Aoyama and colleagues’ retrospective HR-positive, HER2-negative metastatic breast cancer cohort, objective response rate with datopotamab deruxtecan was 10.5% in 19 patients with prior trastuzumab deruxtecan exposure and 34.6% in 26 T-DXd-naïve patients."],
    ["42684568-pfs-overall", "aoyama", "progression-free-survival", "aoyama", "In Aoyama and colleagues’ retrospective cohort of 45 patients with HR-positive, HER2-negative metastatic breast cancer receiving datopotamab deruxtecan (median follow-up 9.0 months), median progression-free survival was 4.1 months (95% CI 2.7 to 5.5)."],
    ["42684568-pfs-by-tdxd", "aoyama", "progression-free-survival", "aoyama", "In Aoyama and colleagues’ retrospective HR-positive, HER2-negative metastatic breast cancer cohort, median progression-free survival with datopotamab deruxtecan was 3.0 months (95% CI 2.6 to 3.4) in 19 prior T-DXd patients and 5.1 months (95% CI 3.2 to 7.0) in 26 T-DXd-naïve patients (log-rank P = 0.701)."],
    ["42684568-ae-discont", "aoyama", "treatment-discontinuation", "aoyama", "In Aoyama and colleagues’ retrospective cohort of 45 patients with HR-positive, HER2-negative metastatic breast cancer receiving datopotamab deruxtecan, two patients (4.4%) discontinued treatment following adverse events."],

    // 41918183 (Lee real-world KEYNOTE-522)
    ["41918183-pcr-overall", "lee", "pathologic-complete-response", "lee", "In Lee and colleagues’ retrospective Korean cohort of 174 patients with early triple-negative breast cancer treated with the neoadjuvant KEYNOTE-522 regimen, 108 (62.1%) achieved a pathological complete response."],
    ["41918183-pcr-n3", "lee", "pathologic-complete-response", "lee", "In the clinical N3 subgroup (19 patients) of Lee and colleagues’ retrospective early triple-negative breast cancer cohort treated with the neoadjuvant KEYNOTE-522 regimen, 9 (47.4%) achieved a pathological complete response."],
    ["41918183-ki67-pcr-mv", "lee", "pathologic-complete-response", "lee", "In Lee and colleagues’ retrospective cohort of 174 early triple-negative breast cancer patients treated with the KEYNOTE-522 regimen, baseline Ki-67 of 75% or higher was associated with higher odds of pathological complete response on multivariable analysis (OR 2.84, 95% CI 1.45 to 5.66; P = 0.002)."],
    ["41918183-efs-12m", "lee", "event-free-survival", "lee", "In Lee and colleagues’ retrospective cohort of 174 patients with early triple-negative breast cancer treated with the KEYNOTE-522 regimen (seven events at 18.4 months median follow-up), 12-month event-free survival was 97.4% (95% CI 94.9 to 99.9)."],
    ["41918183-efs-24m", "lee", "event-free-survival", "lee", "In Lee and colleagues’ retrospective cohort of 174 patients with early triple-negative breast cancer treated with the KEYNOTE-522 regimen (seven events at 18.4 months median follow-up), 24-month event-free survival was 93.9% (95% CI 88.5 to 99.7)."],
    ["41918183-efs-12m-pcr", "lee", "event-free-survival", "leePost", "In Lee and colleagues’ retrospective KEYNOTE-522 early triple-negative breast cancer cohort (174 patients), 12-month event-free survival was 100% (95% CI 100 to 100) among 108 patients with pathological complete response versus 93.1% (95% CI 86.9 to 99.9) among 66 without pathological complete response."],
    ["41918183-efs-pcr-logrank", "lee", "event-free-survival", "leePost", "In Lee and colleagues’ retrospective KEYNOTE-522 early triple-negative breast cancer cohort (174 patients, median follow-up 18.4 months), event-free survival differed between patients who achieved pathological complete response and those who did not (log-rank P = 0.007)."],
    ["41918183-irae-any", "lee", "adverse-event", "lee", "In Lee and colleagues’ retrospective cohort of 174 early triple-negative breast cancer patients treated with the KEYNOTE-522 regimen, any-grade immune-related adverse events occurred in 25 patients (14.4% in Results; the abstract prints a slightly lower figure)."],
    ["41918183-irae-g3", "lee", "adverse-event", "lee", "In Lee and colleagues’ retrospective cohort of 174 early triple-negative breast cancer patients treated with the KEYNOTE-522 regimen, grade 3 or higher immune-related adverse events occurred in 8 patients (4.6%)."],
    ["41918183-fn", "lee", "adverse-event", "lee", "In Lee and colleagues’ retrospective cohort of 174 early triple-negative breast cancer patients treated with the KEYNOTE-522 regimen, febrile neutropenia occurred in 22 patients (12.6%)."],
    ["41918183-ae-discont", "lee", "treatment-discontinuation", "lee", "In Lee and colleagues’ retrospective cohort of 174 early triple-negative breast cancer patients treated with the KEYNOTE-522 regimen, eight patients (4.6%) discontinued neoadjuvant treatment owing to toxicity."],

    // 41619105 (Tsurutani T-DXd ILD PMS)
    ["41619105-ild-any", "tsurutani", "adverse-event", "tsurutani", "In Tsurutani and colleagues’ Japanese post-marketing surveillance cohort of 1,731 patients with HER2-positive unresectable or recurrent breast cancer receiving trastuzumab deruxtecan, any-grade adjudicated drug-related interstitial lung disease occurred in 278 patients (16.1%)."],
    ["41619105-ild-g3plus", "tsurutani", "adverse-event", "tsurutani", "In Tsurutani and colleagues’ Japanese post-marketing surveillance cohort of 1,731 patients with HER2-positive unresectable or recurrent breast cancer receiving trastuzumab deruxtecan, grade 3 or higher adjudicated drug-related interstitial lung disease occurred in 52 patients (3.0%)."],
    ["41619105-ild-g5", "tsurutani", "adverse-event", "tsurutani", "In Tsurutani and colleagues’ Japanese post-marketing surveillance cohort of 1,731 patients with HER2-positive unresectable or recurrent breast cancer receiving trastuzumab deruxtecan, fatal grade 5 adjudicated drug-related interstitial lung disease occurred in 17 patients (1.0%)."],
    ["41619105-ild-risk-history", "tsurutani", "adverse-event", "tsurutani", "In Tsurutani and colleagues’ Japanese trastuzumab deruxtecan post-marketing surveillance cohort (1,731 safety patients), baseline history or comorbidity of interstitial lung disease was associated with higher risk of adjudicated drug-related interstitial lung disease (multivariable HR 2.237, 95% CI 1.210 to 4.134)."],
    ["41619105-ild-risk-renal-mild", "tsurutani", "adverse-event", "tsurutani", "In Tsurutani and colleagues’ Japanese trastuzumab deruxtecan post-marketing surveillance cohort (1,731 safety patients), mild renal impairment versus no impairment was associated with higher risk of adjudicated drug-related interstitial lung disease (multivariable HR 1.719, 95% CI 1.272 to 2.322)."],
    ["41619105-ild-risk-renal-mod", "tsurutani", "adverse-event", "tsurutani", "In Tsurutani and colleagues’ Japanese trastuzumab deruxtecan post-marketing surveillance cohort (1,731 safety patients), moderate to end-stage renal impairment versus no impairment was associated with higher risk of adjudicated drug-related interstitial lung disease (multivariable HR 1.850, 95% CI 1.240 to 2.761)."],
    ["41619105-ild-risk-bmi", "tsurutani", "adverse-event", "tsurutani", "In Tsurutani and colleagues’ Japanese trastuzumab deruxtecan post-marketing surveillance cohort (1,731 safety patients), baseline BMI of 21.3 kg/m2 or higher was associated with higher risk of adjudicated drug-related interstitial lung disease (multivariable HR 1.649, 95% CI 1.275 to 2.133)."],
    ["41619105-ild-risk-sex", "tsurutani", "adverse-event", "tsurutaniSex", "In Tsurutani and colleagues’ Japanese trastuzumab deruxtecan post-marketing surveillance cohort (1,731 safety patients), male versus female sex was associated with higher hazard of adjudicated drug-related interstitial lung disease (multivariable HR 3.634, 95% CI 1.299 to 10.163)."],
    ["41619105-orr-overall", "tsurutani", "objective-response", "tsurutani", "In Tsurutani and colleagues’ Japanese trastuzumab deruxtecan post-marketing surveillance effectiveness analysis set (1,711 patients with HER2-positive unresectable or recurrent breast cancer), the objective response rate was 60.5% (1,036 of 1,711; 95% CI 58.2 to 62.9)."],
    ["41619105-ic-orr", "tsurutaniBrain", "objective-response", "tsurutani", "In the brain metastasis subgroup (365 patients) of Tsurutani and colleagues’ Japanese trastuzumab deruxtecan post-marketing surveillance cohort, the intracranial objective response rate was 36.4% (133 of 365; 95% CI 31.5 to 41.4)."],
  ],
});
