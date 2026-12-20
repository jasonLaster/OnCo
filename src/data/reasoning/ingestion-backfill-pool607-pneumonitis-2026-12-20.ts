import batch from "../paper-results-fulltext-pool607-pneumonitis-2026-12-20.json";
import { DEFAULT_RULES, definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const lungMixed = {
  cancer: "lung-cancer",
} as const;

const breastAdjuvantRt = {
  cancer: "breast-cancer",
  clinicalStage: ["I", "II", "III"],
  phase: ["adjuvant-after-primary-surgery", "post-neoadjuvant"],
  receptorStatus: ["her2-positive", "triple-negative"],
} as const;

const breastTdm1Rt = {
  cancer: "breast-cancer",
  clinicalStage: ["I", "II", "III"],
  phase: ["post-neoadjuvant"],
  receptorStatus: ["her2-positive"],
} as const;

const breastPembroRt = {
  cancer: "breast-cancer",
  clinicalStage: ["I", "II", "III"],
  phase: ["post-neoadjuvant"],
  receptorStatus: ["triple-negative"],
  neoadjuvantImmunotherapy: ["given"],
} as const;

const breastLocoregionalRt = {
  ...breastAdjuvantRt,
  breastRtField: ["regional-nodal"],
} as const;

const nsclcStage3Durva = {
  cancer: "nsclc",
  clinicalStage: ["III"],
  resectability: ["locally-advanced"],
  nsclcCrt: ["after-concurrent-stable"],
} as const;

const nsclcAdvancedAnyLine = {
  cancer: "nsclc",
  clinicalStage: ["III", "IV"],
  phase: ["metastatic-first-line", "metastatic-later-line"],
} as const;

const nsclcAdvancedFirstLine = {
  cancer: "nsclc",
  clinicalStage: ["III", "IV"],
  phase: ["metastatic-first-line"],
} as const;

const BREAST_RT = { kind: "radiotherapy", id: "postoperative-breast-radiotherapy" } as const;
const THORACIC_RT = { kind: "radiotherapy", id: "thoracic-radiotherapy" } as const;
const ICI_STRATEGY = { kind: "strategy", id: "immune-checkpoint-inhibitor" } as const;
const DURVA_CONSOLIDATION = {
  kind: "drug",
  id: "durvalumab",
  qualifier: "consolidation-after-concurrent-chemoradiotherapy",
} as const;

const designs = {
  fuCohort: {
    slice: "nsclc-stage3",
    population: lungMixed,
    intervention: [ICI_STRATEGY, THORACIC_RT],
    comparator: [],
    comparatorKind: "none",
  },
  fuV20: {
    slice: "nsclc-stage3",
    population: lungMixed,
    intervention: [ICI_STRATEGY, THORACIC_RT],
    comparator: [],
    comparatorKind: "observation",
  },
  baconAll: {
    slice: "breast-radiotherapy",
    population: breastAdjuvantRt,
    intervention: [BREAST_RT],
    comparator: [],
    comparatorKind: "none",
  },
  baconTdm1: {
    slice: "breast-radiotherapy",
    population: breastTdm1Rt,
    intervention: ["trastuzumab-emtansine", BREAST_RT],
    comparator: [],
    comparatorKind: "none",
  },
  baconTdm1VsNo: {
    slice: "breast-radiotherapy",
    population: breastAdjuvantRt,
    intervention: ["trastuzumab-emtansine", BREAST_RT],
    comparator: [BREAST_RT],
    comparatorKind: "active",
  },
  baconLocoregionalTdm1VsNo: {
    slice: "breast-radiotherapy",
    population: breastLocoregionalRt,
    intervention: ["trastuzumab-emtansine", BREAST_RT],
    comparator: [BREAST_RT],
    comparatorKind: "active",
  },
  baconPembro: {
    slice: "breast-radiotherapy",
    population: breastPembroRt,
    intervention: ["pembrolizumab", BREAST_RT],
    comparator: [],
    comparatorKind: "none",
  },
  baconPembroVsNo: {
    slice: "breast-radiotherapy",
    population: breastAdjuvantRt,
    intervention: ["pembrolizumab", BREAST_RT],
    comparator: [BREAST_RT],
    comparatorKind: "active",
  },
  baconStage: {
    slice: "breast-radiotherapy",
    population: breastAdjuvantRt,
    intervention: [BREAST_RT],
    comparator: [],
    comparatorKind: "observation",
  },
  yanoDurva: {
    slice: "nsclc-stage3",
    population: nsclcStage3Durva,
    intervention: [DURVA_CONSOLIDATION],
    comparator: [],
    comparatorKind: "none",
  },
  yanoBiomarker: {
    slice: "nsclc-stage3",
    population: nsclcStage3Durva,
    intervention: [DURVA_CONSOLIDATION],
    comparator: [],
    comparatorKind: "observation",
  },
  hirakawaDiscovery: {
    slice: "metastatic-nsclc",
    population: nsclcAdvancedAnyLine,
    intervention: [ICI_STRATEGY],
    comparator: [],
    comparatorKind: "none",
  },
  hirakawaDiscoveryNlr: {
    slice: "metastatic-nsclc",
    population: nsclcAdvancedAnyLine,
    intervention: [ICI_STRATEGY],
    comparator: [],
    comparatorKind: "observation",
  },
  hirakawaValidation: {
    slice: "metastatic-nsclc",
    population: nsclcAdvancedFirstLine,
    intervention: [ICI_STRATEGY],
    comparator: [],
    comparatorKind: "none",
  },
  hirakawaValidationNlr: {
    slice: "metastatic-nsclc",
    population: nsclcAdvancedFirstLine,
    intervention: [ICI_STRATEGY],
    comparator: [],
    comparatorKind: "observation",
  },
  hirakawaPooledNlr: {
    slice: "metastatic-nsclc",
    population: nsclcAdvancedAnyLine,
    intervention: [ICI_STRATEGY],
    comparator: [],
    comparatorKind: "observation",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "nsclc-stage3": {
    cohorts: [
      {
        id: "p607-fu-all",
        n: 52,
        description: "Fu et al. retrospective single-centre cohort of lung cancer patients (42 NSCLC and 10 SCLC) who received platinum-based chemotherapy plus immune checkpoint inhibitors prior to chest radiotherapy.",
      },
      {
        id: "p607-fu-cip",
        n: 11,
        containedIn: "p607-fu-all",
        description: "Subset of patients in the Fu et al. cohort who developed checkpoint inhibitor pneumonitis.",
      },
      {
        id: "p607-yano-biomarker",
        n: 29,
        description: "Yano et al. prospective single-centre blood biomarker subset of stage III NSCLC patients receiving durvalumab maintenance after 60 Gy concurrent chemoradiotherapy.",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "breast-radiotherapy": {
    cohorts: [
      {
        id: "p607-bacon-all",
        n: 863,
        description: "Bacon et al. single-institution retrospective cohort of clinical stage I to III HER2-positive (528) or triple-negative (335) breast cancer patients treated with adjuvant radiotherapy.",
      },
      {
        id: "p607-bacon-tdm1",
        n: 90,
        containedIn: "p607-bacon-all",
        description: "HER2-positive breast cancer patients in Bacon et al. who received adjuvant trastuzumab emtansine and radiotherapy.",
      },
      {
        id: "p607-bacon-tdm1-g2p",
        n: 10,
        containedIn: "p607-bacon-tdm1",
        description: "T-DM1 patients in Bacon et al. who developed grade 2 pneumonitis within 1 year of radiotherapy.",
      },
      {
        id: "p607-bacon-pembro",
        n: 42,
        containedIn: "p607-bacon-all",
        description: "Triple-negative breast cancer patients in Bacon et al. who received perioperative pembrolizumab and adjuvant radiotherapy.",
      },
      {
        id: "p607-bacon-locoregional",
        n: 488,
        containedIn: "p607-bacon-all",
        description: "HER2-positive or triple-negative breast cancer patients in Bacon et al. who received locoregional nodal radiotherapy.",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-nsclc": {
    cohorts: [
      {
        id: "p607-hirakawa-discovery",
        n: 102,
        description: "Hirakawa et al. retrospective single-centre cohort of unresectable advanced or recurrent NSCLC patients treated with anti-PD-1 or anti-PD-L1 monotherapy.",
      },
      {
        id: "p607-hirakawa-validation",
        n: 191,
        description: "Hirakawa et al. CS-Lung004 prospective multicentre cohort of unresectable advanced or recurrent NSCLC patients without preexisting interstitial lung disease receiving first-line immune checkpoint inhibitor therapy.",
      },
      {
        id: "p607-hirakawa-pooled",
        n: 293,
        description: "Hirakawa et al. combined discovery and prospective validation cohorts of unresectable advanced or recurrent NSCLC patients treated with immune checkpoint inhibitors.",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const limits = {
  fuRetro: "Single-centre retrospective series mixing non-small-cell and small-cell lung cancer across stages without randomisation or a control group; supplementary files returned a server error when queried from the Europe PMC archive.",
  fuV20: "Exploratory unadjusted dosimetric comparison in a small single-centre retrospective series without randomisation; residual confounding by stage and tumour volume is possible.",
  baconRetro: "Single-institution retrospective chart review without randomisation or adjustment for multiple comparisons, with few pneumonitis events overall.",
  baconMva: "Retrospective non-randomised multivariable comparison without adjustment for multiple testing; patients receiving T-DM1 were younger, had higher clinical stage, and received more locoregional radiotherapy.",
  baconStageConflict: "Retrospective non-randomised multivariable comparison without adjustment for multiple testing; the abstract prints a slightly higher upper confidence limit than the Results text and multivariable table.",
  baconPembro: "Retrospective non-randomised univariate comparison with very few events and a wide confidence interval that crosses no effect.",
  baconLocoregional: "Post-hoc subgroup analysis in a single-institution retrospective cohort without randomisation or multiple-testing adjustment.",
  yanoRate: "Small single-centre prospective biomarker subset with no control group; Methods states stage IIIB to IIIC enrolment whereas the baseline characteristics table includes stage IIIA patients.",
  yanoBiomarker: "Exploratory univariate logistic regression across many plasma mediators in a small single-centre cohort; none remained significant after false discovery rate adjustment in Supplementary Table S1 and there is no external validation.",
  hirakawaDiscovery: "Retrospective single-centre discovery cohort receiving immunotherapy monotherapy across treatment lines without randomisation; the baseline NLR cut-off was derived in this same cohort.",
  hirakawaValidation: "Prospective multicentre observational validation cohort receiving first-line immunotherapy regimens and excluding preexisting interstitial lung disease; the NLR cut-off has not been tested to guide treatment selection.",
  hirakawaPooled: "Pooled observational analysis combining a retrospective monotherapy cohort across treatment lines with a prospective first-line cohort that excluded preexisting interstitial lung disease, with few severe pneumonitis events overall.",
} as const;

const readings = [
  [
    "42204659-cip-incidence",
    "fuCohort",
    "adverse-event",
    "fuRetro",
    "In Fu et al.'s retrospective cohort of lung cancer patients given immune checkpoint inhibitors before chest radiotherapy, 11 of 52 (21.2%) developed checkpoint inhibitor pneumonitis over a median follow-up of 21 months.",
  ],
  [
    "42204659-cip-fatal",
    "fuCohort",
    "adverse-event",
    "fuRetro",
    "In Fu et al.'s lung cancer cohort treated with immune checkpoint inhibitors before chest radiotherapy, 2 of 11 patients who developed checkpoint inhibitor pneumonitis (18.2%) died from it.",
  ],
  [
    "42204659-cip-rt-incomplete",
    "fuCohort",
    "treatment-discontinuation",
    "fuRetro",
    "In Fu et al.'s lung cancer cohort treated with immune checkpoint inhibitors before chest radiotherapy, 3 of 11 patients who developed checkpoint inhibitor pneumonitis did not complete radiotherapy due to pneumonitis.",
  ],
  [
    "42204659-cip-v20",
    "fuV20",
    "adverse-event",
    "fuV20",
    "In Fu et al.'s lung cancer cohort receiving immune checkpoint inhibitors before chest radiotherapy, lung V20 of 28% or higher occurred in 6 of 11 patients with pneumonitis (54.5%) versus 9 of 41 without pneumonitis (22.0%, P = 0.042).",
  ],
  [
    "42204659-deaths-overall",
    "fuCohort",
    "overall-survival",
    "fuRetro",
    "In Fu et al.'s retrospective lung cancer cohort treated with immune checkpoint inhibitors before chest radiotherapy, 17 of 52 patients (32.7%) had died after a median follow-up of 21 months.",
  ],
  [
    "41579559-g2-overall",
    "baconAll",
    "adverse-event",
    "baconRetro",
    "In Bacon et al.'s retrospective cohort of localised HER2-positive or triple-negative breast cancer treated with adjuvant radiotherapy, grade 2 pneumonitis within 1 year occurred in 23 of 863 patients overall (2.7%), 18 of 528 HER2-positive patients (3.4%), and 5 of 335 triple-negative patients (1.5%).",
  ],
  [
    "41579559-g2-tdm1",
    "baconTdm1",
    "adverse-event",
    "baconRetro",
    "In Bacon et al.'s cohort of localised HER2-positive breast cancer treated with adjuvant T-DM1 and radiotherapy, grade 2 pneumonitis within 1 year occurred in 10 of 90 patients (11.1%).",
  ],
  [
    "41579559-g2-pembro",
    "baconPembro",
    "adverse-event",
    "baconRetro",
    "In Bacon et al.'s cohort of localised triple-negative breast cancer treated with perioperative pembrolizumab and adjuvant radiotherapy, grade 2 pneumonitis within 1 year occurred in 1 of 42 patients (2.4%).",
  ],
  [
    "41579559-g3-overall",
    "baconAll",
    "adverse-event",
    "baconRetro",
    "In Bacon et al.'s cohort of localised HER2-positive or triple-negative breast cancer treated with adjuvant radiotherapy, grade 3 pneumonitis within 1 year occurred in 1 of 863 patients overall (0.1%), 1 of 528 HER2-positive patients (0.2%), and 0 of 335 triple-negative patients.",
  ],
  [
    "41579559-tdm1-discont",
    "baconTdm1",
    "treatment-discontinuation",
    "baconRetro",
    "In Bacon et al.'s HER2-positive breast cancer cohort, 6 of 10 patients who developed grade 2 pneumonitis during adjuvant T-DM1 and radiotherapy discontinued T-DM1 prematurely because of pneumonitis.",
  ],
  [
    "41579559-mva-tdm1",
    "baconTdm1VsNo",
    "adverse-event",
    "baconMva",
    "In Bacon et al.'s multivariable analysis of 863 localised breast cancer patients receiving adjuvant radiotherapy, T-DM1 was associated with higher odds of grade 2 or higher pneumonitis within 1 year (odds ratio 4.16, 95% CI 1.59 to 10.92, p < 0.01).",
  ],
  [
    "41579559-mva-stage3-vs-2",
    "baconStage",
    "adverse-event",
    "baconStageConflict",
    "In Bacon et al.'s multivariable analysis of 863 localised breast cancer patients receiving adjuvant radiotherapy, clinical stage III versus II was associated with grade 2 or higher pneumonitis (odds ratio 2.69, 95% CI 1.03 to 7.00, p = 0.04).",
  ],
  [
    "41579559-uva-pembro",
    "baconPembroVsNo",
    "adverse-event",
    "baconPembro",
    "In Bacon et al.'s univariate analysis of 863 localised breast cancer patients receiving adjuvant radiotherapy, pembrolizumab was not significantly associated with grade 2 or higher pneumonitis (odds ratio 0.85, 95% CI 0.11 to 6.42, p = 0.87; crosses no effect).",
  ],
  [
    "41579559-mva-locoregional-tdm1",
    "baconLocoregionalTdm1VsNo",
    "adverse-event",
    "baconLocoregional",
    "In Bacon et al.'s multivariable analysis of 488 breast cancer patients receiving locoregional radiotherapy, T-DM1 was associated with higher odds of grade 2 or higher pneumonitis (odds ratio 5.08, 95% CI 1.83 to 14.13, p < 0.01).",
  ],
  [
    "41419873-pneumonitis-g2plus",
    "yanoDurva",
    "adverse-event",
    "yanoRate",
    "In Yano et al.'s prospective biomarker cohort of stage III NSCLC patients receiving durvalumab maintenance after chemoradiotherapy, 10 of 29 patients developed grade 2 or higher pneumonitis.",
  ],
  [
    "41419873-pneumonitis-g3",
    "yanoDurva",
    "adverse-event",
    "yanoRate",
    "In Yano et al.'s prospective biomarker cohort of stage III NSCLC patients receiving durvalumab maintenance after chemoradiotherapy, 2 of 29 patients developed grade 3 pneumonitis.",
  ],
  [
    "41419873-tnfrsf8-postrt",
    "yanoBiomarker",
    "adverse-event",
    "yanoBiomarker",
    "In Yano et al.'s biomarker cohort of 29 stage III NSCLC patients on durvalumab after chemoradiotherapy, post-radiotherapy plasma TNFRSF8 had a univariate odds ratio of 2.946 (95% CI 1.105 to 7.852, p = 0.03) for grade 2 or higher pneumonitis.",
  ],
  [
    "41419873-cxcl9-6w",
    "yanoBiomarker",
    "adverse-event",
    "yanoBiomarker",
    "In Yano et al.'s biomarker cohort of 29 stage III NSCLC patients after six weeks of durvalumab maintenance, plasma CXCL9 had a univariate odds ratio of 7.484 (95% CI 1.807 to 30.988, p < 0.01) for grade 2 or higher pneumonitis.",
  ],
  [
    "41419873-cxcl10-6w",
    "yanoBiomarker",
    "adverse-event",
    "yanoBiomarker",
    "In Yano et al.'s biomarker cohort of 29 stage III NSCLC patients after six weeks of durvalumab maintenance, plasma CXCL10 had a univariate odds ratio of 9.359 (95% CI 1.723 to 50.842, p = 0.01) for grade 2 or higher pneumonitis.",
  ],
  [
    "41419873-cxcl11-6w",
    "yanoBiomarker",
    "adverse-event",
    "yanoBiomarker",
    "In Yano et al.'s biomarker cohort of 29 stage III NSCLC patients after six weeks of durvalumab maintenance, plasma CXCL11 had a univariate odds ratio of 7.938 (95% CI 1.761 to 35.794, p < 0.01) for grade 2 or higher pneumonitis.",
  ],
  [
    "42241716-severe-cip-discovery",
    "hirakawaDiscovery",
    "adverse-event",
    "hirakawaDiscovery",
    "In Hirakawa et al.'s retrospective discovery cohort of unresectable advanced or recurrent NSCLC treated with immune checkpoint inhibitor monotherapy, early severe pneumonitis occurred in 7 of 102 patients (6.9%).",
  ],
  [
    "42241716-severe-cip-validation",
    "hirakawaValidation",
    "adverse-event",
    "hirakawaValidation",
    "In Hirakawa et al.'s prospective validation cohort (CS-Lung004) of unresectable advanced or recurrent NSCLC receiving first-line immune checkpoint inhibitor therapy, early severe pneumonitis occurred in 11 of 191 patients (5.8%).",
  ],
  [
    "42241716-severe-cip-by-nlr-discovery",
    "hirakawaDiscoveryNlr",
    "adverse-event",
    "hirakawaDiscovery",
    "In Hirakawa et al.'s discovery cohort of 102 NSCLC patients treated with immune checkpoint inhibitor monotherapy, severe pneumonitis within 3 months occurred in 15.0% with baseline NLR 4.75 or higher versus 1.6% with baseline NLR below 4.75 (p = 0.009).",
  ],
  [
    "42241716-severe-cip-by-nlr-validation",
    "hirakawaValidationNlr",
    "adverse-event",
    "hirakawaValidation",
    "In Hirakawa et al.'s prospective validation cohort of 191 NSCLC patients receiving first-line immune checkpoint inhibitors, severe pneumonitis within 3 months occurred in 10.3% with baseline NLR 4.75 or higher versus 3.3% with baseline NLR below 4.75 (p = 0.046).",
  ],
  [
    "42241716-severe-cip-by-nlr-pooled",
    "hirakawaPooledNlr",
    "adverse-event",
    "hirakawaPooled",
    "In Hirakawa et al.'s pooled cohort of 293 NSCLC patients treated with immune checkpoint inhibitors, early severe pneumonitis occurred in 12.0% with baseline NLR 4.75 or higher versus 2.7% with baseline NLR below 4.75 (p = 0.001).",
  ],
  [
    "42241716-mva-nlr-pooled",
    "hirakawaPooledNlr",
    "adverse-event",
    "hirakawaPooled",
    "In Hirakawa et al.'s pooled multivariable analysis of 293 NSCLC patients treated with immune checkpoint inhibitors, baseline NLR 4.75 or higher was associated with severe pneumonitis (odds ratio 5.369, 95% CI 1.949 to 17.226, p = 0.001).",
  ],
  [
    "42241716-mva-nlr-validation",
    "hirakawaValidationNlr",
    "adverse-event",
    "hirakawaValidation",
    "In Hirakawa et al.'s prospective validation cohort multivariable analysis of 191 NSCLC patients on first-line immune checkpoint inhibitors, baseline NLR 4.75 or higher was associated with severe pneumonitis (odds ratio 3.706, 95% CI 1.070 to 14.680, p = 0.039).",
  ],
] as const;

export const pool607 = definePool({
  pool: 607,
  results: batch,
  additions,
  designs,
  limits,
  readings,
  rules: {
    applicability: (r, c) => DEFAULT_RULES.applicability(r, c),
    kind: (r) => (r.endpointType === "safety" ? "safety" : "rate"),
    inference: (r, { design }) => {
      if (design.comparatorKind === "observation") return "prognostic-association";
      if (design.comparatorKind === "active") return "observational-comparison";
      return "observational-rate";
    },
    uncontrolled: {
      when: () => true,
      note: "This observational cohort had no randomised control group. ",
    },
  },
});
