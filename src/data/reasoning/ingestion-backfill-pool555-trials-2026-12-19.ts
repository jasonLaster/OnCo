import type { Situation } from "@/lib/reasoning/situation";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import { definePool, descriptiveAnalysis, type PoolDesign, type PoolRow, type SliceAdditions } from "./ingestion-pool";
import batch from "../paper-results-fulltext-pool555-trials-2026-12-19.json";

// --- Populations ---
const camelPop: Situation = {
  cancer: "nsclc",
  clinicalStage: ["III", "IV"],
  phase: ["metastatic-first-line"],
  driverAlteration: ["no-egfr-alk"],
  nsclcHistology: ["non-squamous"],
  performanceStatus: ["0-1"],
};

const chartPop: Situation = {
  cancer: "prostate",
  prostateDiseaseState: ["mhspc"],
  metastaticVolume: ["high"],
  performanceStatus: ["0-1"],
};

const choice01Pop: Situation = {
  cancer: "nsclc",
  clinicalStage: ["III", "IV"],
  phase: ["metastatic-first-line"],
  driverAlteration: ["no-egfr-alk"],
  performanceStatus: ["0-1"],
};
const choice01NonSccPop: Situation = { ...choice01Pop, nsclcHistology: ["non-squamous"] };
const choice01SccPop: Situation = { ...choice01Pop, nsclcHistology: ["squamous"] };
const choice01Pdl1Lt1Pop: Situation = { ...choice01Pop, pdl1TumourCells: ["below-1"] };
const choice01Pdl1MidPop: Situation = { ...choice01Pop, pdl1TumourCells: ["1-to-49"] };
const choice01Pdl1HighPop: Situation = { ...choice01Pop, pdl1TumourCells: ["50-or-more"] };

const petalAllPop: Situation = { cancer: "non-hodgkin-lymphoma" };
const petalDlbclFirstPop: Situation = { cancer: "dlbcl", dlbclLine: ["first-line"] };
const petalDlbclSecondPop: Situation = { cancer: "dlbcl", dlbclLine: ["second-line"] };
const petalFl3Pop: Situation = { cancer: "follicular-lymphoma" };
const petalAlkPosPop: Situation = {
  cancer: "peripheral-t-cell-lymphoma",
  tclSetting: ["untreated-ptcl"],
  tclHistology: ["alk-positive-alcl"],
};
const petalAlkNegPop: Situation = {
  cancer: "peripheral-t-cell-lymphoma",
  tclSetting: ["untreated-ptcl"],
};
const petalAlkNegRelapsePop: Situation = {
  cancer: "peripheral-t-cell-lymphoma",
  tclSetting: ["relapsed-refractory-ptcl"],
};

// --- Interventions ---
const camelExp: InterventionItem[] = ["camrelizumab", "carboplatin", "pemetrexed"];
const camelCtrl: InterventionItem[] = ["carboplatin", "pemetrexed"];

const chartExp: InterventionItem[] = ["rezvilutamide", { kind: "strategy", id: "androgen-deprivation" }];
const chartCtrl: InterventionItem[] = ["bicalutamide", { kind: "strategy", id: "androgen-deprivation" }];

const choice01Exp: InterventionItem[] = ["toripalimab", { kind: "strategy", id: "histology-specific-platinum-chemotherapy" }];
const choice01Ctrl: InterventionItem[] = [{ kind: "strategy", id: "histology-specific-platinum-chemotherapy" }];

const petalFirstInt: InterventionItem[] = [{ kind: "strategy", id: "petal-scan-guided-chemotherapy" }];
const petalSalvageInt: InterventionItem[] = [{ kind: "strategy", id: "petal-relapse-salvage-therapy" }];
const observed = (id: string) => ({ kind: "observation", id } as const);

const designs = {
  // CameL
  camelComp: {
    slice: "metastatic-nsclc",
    population: camelPop,
    intervention: [...camelExp],
    comparator: [...camelCtrl],
    comparatorKind: "active",
  },
  camelRpsft: {
    slice: "metastatic-nsclc",
    population: camelPop,
    intervention: [...camelExp],
    comparator: [...camelCtrl],
    comparatorKind: "active",
    regimen: "camrelizumab plus chemotherapy versus RPSFT crossover-adjusted chemotherapy alone",
  },
  camelExpSingle: {
    slice: "metastatic-nsclc",
    population: camelPop,
    intervention: [...camelExp],
    comparator: [],
    comparatorKind: "none",
  },
  camelCtrlSingle: {
    slice: "metastatic-nsclc",
    population: camelPop,
    intervention: [...camelCtrl],
    comparator: [],
    comparatorKind: "none",
  },

  // CHART PROs
  chartComp: {
    slice: "metastatic-prostate",
    population: chartPop,
    intervention: [...chartExp],
    comparator: [...chartCtrl],
    comparatorKind: "active",
  },

  // CHOICE-01
  choice01Comp: {
    slice: "metastatic-nsclc",
    population: choice01Pop,
    intervention: [...choice01Exp],
    comparator: [...choice01Ctrl],
    comparatorKind: "placebo",
  },
  choice01NonScc: {
    slice: "metastatic-nsclc",
    population: choice01NonSccPop,
    intervention: [...choice01Exp],
    comparator: [...choice01Ctrl],
    comparatorKind: "placebo",
  },
  choice01Scc: {
    slice: "metastatic-nsclc",
    population: choice01SccPop,
    intervention: [...choice01Exp],
    comparator: [...choice01Ctrl],
    comparatorKind: "placebo",
  },
  choice01Pdl1Lt1: {
    slice: "metastatic-nsclc",
    population: choice01Pdl1Lt1Pop,
    intervention: [...choice01Exp],
    comparator: [...choice01Ctrl],
    comparatorKind: "placebo",
  },
  choice01Pdl1Mid: {
    slice: "metastatic-nsclc",
    population: choice01Pdl1MidPop,
    intervention: [...choice01Exp],
    comparator: [...choice01Ctrl],
    comparatorKind: "placebo",
  },
  choice01Pdl1High: {
    slice: "metastatic-nsclc",
    population: choice01Pdl1HighPop,
    intervention: [...choice01Exp],
    comparator: [...choice01Ctrl],
    comparatorKind: "placebo",
  },
  choice01PlaceboSingle: {
    slice: "metastatic-nsclc",
    population: choice01Pop,
    intervention: [...choice01Ctrl],
    comparator: [],
    comparatorKind: "none",
  },
  choice01CtdnaBase: {
    slice: "metastatic-nsclc",
    population: choice01Pop,
    intervention: [{ kind: "strategy", id: "pretreatment-plasma-ctdna-sequencing" }],
    comparator: [],
    comparatorKind: "none",
  },
  choice01CtdnaHistology: {
    slice: "metastatic-nsclc",
    population: choice01Pop,
    intervention: [observed("squamous-nsclc-on-placebo-chemo")],
    comparator: [observed("non-squamous-nsclc-on-placebo-chemo")],
    comparatorKind: "observation",
  },

  // PETAL 10-year
  petalAll: {
    slice: "dlbcl-treatment",
    population: petalAllPop,
    intervention: [...petalFirstInt],
    comparator: [],
    comparatorKind: "none",
  },
  petalDlbclFirst: {
    slice: "dlbcl-treatment",
    population: petalDlbclFirstPop,
    intervention: [...petalFirstInt],
    comparator: [],
    comparatorKind: "none",
  },
  petalFl3: {
    slice: "indolent-mantle-lymphoma",
    population: petalFl3Pop,
    intervention: [...petalFirstInt],
    comparator: [],
    comparatorKind: "none",
  },
  petalAlkPos: {
    slice: "t-cell-lymphoma",
    population: petalAlkPosPop,
    intervention: [...petalFirstInt],
    comparator: [],
    comparatorKind: "none",
  },
  petalAlkNeg: {
    slice: "t-cell-lymphoma",
    population: petalAlkNegPop,
    intervention: [...petalFirstInt],
    comparator: [],
    comparatorKind: "none",
  },
  petalRelapseAll: {
    slice: "dlbcl-treatment",
    population: petalAllPop,
    intervention: [...petalSalvageInt],
    comparator: [],
    comparatorKind: "none",
  },
  petalRelapseDlbcl: {
    slice: "dlbcl-treatment",
    population: petalDlbclSecondPop,
    intervention: [...petalSalvageInt],
    comparator: [],
    comparatorKind: "none",
  },
  petalRelapseAlkNeg: {
    slice: "t-cell-lymphoma",
    population: petalAlkNegRelapsePop,
    intervention: [...petalSalvageInt],
    comparator: [],
    comparatorKind: "none",
  },
  petalAlloSingle: {
    slice: "dlbcl-treatment",
    population: petalAllPop,
    intervention: [{ kind: "procedure", id: "allogeneic-hsct" }],
    comparator: [],
    comparatorKind: "none",
  },
  petalSalvageGroups: {
    slice: "dlbcl-treatment",
    population: petalAllPop,
    intervention: [{ kind: "procedure", id: "allogeneic-hsct" }],
    comparator: [{ kind: "strategy", id: "non-transplant-salvage-therapy" }],
    comparatorKind: "active",
  },
  petalAutoVsNoSct: {
    slice: "dlbcl-treatment",
    population: petalAllPop,
    intervention: [{ kind: "procedure", id: "autologous-stem-cell-transplant" }],
    comparator: [{ kind: "strategy", id: "non-transplant-salvage-therapy" }],
    comparatorKind: "active",
  },
  petalAlloVsNoSct: {
    slice: "dlbcl-treatment",
    population: petalAllPop,
    intervention: [{ kind: "procedure", id: "allogeneic-hsct" }],
    comparator: [{ kind: "strategy", id: "non-transplant-salvage-therapy" }],
    comparatorKind: "active",
  },
  petalDlbclIneligVsElig: {
    slice: "dlbcl-treatment",
    population: petalDlbclSecondPop,
    intervention: [observed("auto-sct-ineligible-at-relapse")],
    comparator: [observed("auto-sct-eligible-at-relapse")],
    comparatorKind: "observation",
  },
  petalNotAutoInterval: {
    slice: "dlbcl-treatment",
    population: petalAllPop,
    intervention: [observed("longer-interval-from-interim-pet-to-relapse")],
    comparator: [observed("shorter-interval-from-interim-pet-to-relapse")],
    comparatorKind: "observation",
  },
  petalNotAutoSex: {
    slice: "dlbcl-treatment",
    population: petalAllPop,
    intervention: [observed("female-sex")],
    comparator: [observed("male-sex")],
    comparatorKind: "observation",
  },
  petalNotAutoAge: {
    slice: "dlbcl-treatment",
    population: petalAllPop,
    intervention: [observed("older-age-at-relapse")],
    comparator: [observed("younger-age-at-relapse")],
    comparatorKind: "observation",
  },
  petalNotAutoType: {
    slice: "dlbcl-treatment",
    population: petalAllPop,
    intervention: [observed("t-cell-lymphoma-subtype")],
    comparator: [observed("b-cell-lymphoma-subtype")],
    comparatorKind: "observation",
  },
  petalNotAutoStage: {
    slice: "dlbcl-treatment",
    population: petalAllPop,
    intervention: [observed("higher-stage-or-unknown-stage-at-relapse")],
    comparator: [observed("stage-one-at-relapse")],
    comparatorKind: "observation",
  },
  petalMvPtcl: {
    slice: "dlbcl-treatment",
    population: petalAllPop,
    intervention: [observed("alk-negative-peripheral-t-cell-lymphoma")],
    comparator: [observed("other-aggressive-lymphoma-subtypes")],
    comparatorKind: "observation",
  },
  petalMvLateRelapse: {
    slice: "dlbcl-treatment",
    population: petalAllPop,
    intervention: [observed("later-relapse-after-interim-pet")],
    comparator: [observed("earlier-relapse-after-interim-pet")],
    comparatorKind: "observation",
  },
  petalMvStage: {
    slice: "dlbcl-treatment",
    population: petalAllPop,
    intervention: [observed("advanced-stage-at-first-relapse")],
    comparator: [observed("stage-one-at-first-relapse")],
    comparatorKind: "observation",
  },
} as const satisfies Record<string, PoolDesign>;

// All limit strings are deliberately free of ungrounded digits to satisfy v4-e2e-free-text-numbers.
const limits = {
  camelMain:
    "No alpha was allocated for this five-year CameL update and all reported P-values are nominal and one-sided. The trial was open-label, enrolled only patients in China, did not stratify by PD-L1 expression, and had substantial crossover from chemotherapy alone to immunotherapy.",
  camelRpsft:
    "This exploratory rank-preserving structural failure time sensitivity analysis relies on modelling assumptions about constant treatment effect after crossover, had no allocated alpha, and came from an open-label China-only trial.",
  camelPdl1Adj:
    "This exploratory covariate-adjusted Cox analysis added baseline PD-L1 expression because PD-L1 was not a stratification factor in CameL. No alpha was allocated and the trial was open-label and China-only.",
  camelSafety:
    "Safety in CameL was analysed as-treated in an open-label China-only trial and excludes events during the crossover phase in the chemotherapy arm.",
  camelSafetySingle:
    "This safety rate describes only the camrelizumab plus chemotherapy arm in an open-label China-only trial without a concurrent comparison in this row.",
  camelCrossover:
    "This figure describes protocol-permitted crossover in the chemotherapy arm alone and omits outside-study immunotherapy.",
  camelTwoYr:
    "Patients who completed two years of camrelizumab form a small post-randomisation subgroup subject to immortal-time and responder selection bias, with no concurrent control arm.",

  chartProMain:
    "All patient-reported outcomes in CHART were exploratory endpoints without multiplicity control in an open-label trial assessing subjective questionnaires. Most participants were Asian, medians were generally not reached so time estimates are twenty-fifth percentiles, and questionnaires stopped during survival follow-up.",
  chartPainSubgroup:
    "These exploratory subgroup comparisons by baseline pain severity were unstratified without multiplicity adjustment in an open-label, predominantly Asian trial; the mild and severe pain groups were small and exact combined subgroup totals were not printed.",
  chartEthnicitySubgroup:
    "These exploratory subgroup comparisons by ethnicity were unstratified without multiplicity adjustment in an open-label trial; the non-Asian group was very small and combined subgroup totals were not printed.",

  choice01OsMain:
    "Because the interim overall survival analysis had already crossed the efficacy boundary, this prespecified final analysis is descriptive with a nominal P-value. The Abstract and Results print a hazard ratio that does not sit at the log-scale midpoint of its confidence interval. The survival curve figure prints the same hazard ratio with an interval that does fit, and the interval in the text matches the unstratified subgroup figure instead. The values in the text are kept as printed. Over half of placebo patients crossed over or received subsequent immunotherapy, the trial enrolled only in China, and no survival benefit was shown in squamous disease.",
  choice01OsMetric:
    "Because the interim analysis had already crossed the efficacy boundary, this prespecified final analysis is descriptive. Over half of placebo patients crossed over or received subsequent immunotherapy, the trial enrolled only in China, confidence intervals for the medians are printed only in a figure, and none is printed for the yearly rates.",
  choice01Subgroup:
    "This exploratory subgroup analysis in a China-only trial had no multiplicity control, and PD-L1 stratification used a lower threshold than the highest expression band; high crossover in the placebo arm also affects survival comparisons.",
  choice01Crossover:
    "This figure describes post-progression crossover or subsequent immunotherapy receipt in a China-only trial rather than a randomised treatment effect.",
  choice01Safety:
    "Safety was assessed in patients who received at least one dose in a China-only trial; immune-related events were investigator-determined and longer exposure in the toripalimab arm gave more time at risk.",
  choice01BiomarkerInt:
    "These exploratory biomarker interaction tests were not controlled for multiplicity, come from a subset of China-only trial participants, and subgroup hazard ratios appear only in figures rather than text or tables.",
  choice01CtdnaBase:
    "This exploratory baseline detection rate comes from pretreatment plasma sequencing in a China-only trial without a control comparison.",
  choice01CtdnaPostRand:
    "Cycle three day one ctDNA negativity is a post-randomisation subgroup defined after treatment started and is subject to response selection and immortal-time bias in a small exploratory subset.",
  choice01CtdnaHistology:
    "This exploratory observational comparison of on-treatment ctDNA reduction within the placebo arm alone compares histologies in a small subset without randomisation between histologies.",

  petalFirstLine:
    "These long-term survival and event rates pool patients across PETAL response-guided treatment arms without a concurrent comparison; numeric results of the two separate first-line randomisations appear only in Figure images and could not be extracted. Several small histology subgroups had wide or truncated confidence intervals.",
  petalRelapseDesc:
    "These post-relapse survival and adherence rates describe an observational post-randomisation subset of PETAL patients whose lymphoma relapsed or progressed, with management predating CAR T-cell and bispecific antibody therapies.",
  petalPrognostic:
    "This exploratory multivariable model assesses prognostic associations rather than randomised treatment effects in a small post-relapse subset. For the interval-to-relapse odds ratio, main text and Supplemental Table disagree slightly while sharing the same confidence interval.",
  petalRelapseDlbclInelig:
    "This post hoc comparison contrasts relapsing patients by transplant eligibility, which reflects age and fitness rather than randomised allocation, in an era before CAR T-cell and bispecific therapies.",
  petalSalvageNonRand:
    "Salvage modalities in PETAL were not randomly assigned and suffered major selection bias: allogeneic transplant recipients were much younger and had disease controlled before transplant, with no progression during the preceding line. Relapse care also predated CAR T-cell and bispecific therapies, and the size of the fitted model is printed only in a figure caption.",
  petalAlloTrm:
    "This post hoc safety rate describes treatment-related deaths in a small, highly selected, non-randomised group of relapsing patients who underwent allogeneic stem cell transplantation.",
  petalMvPrognostic:
    "This post hoc multivariable Cox model examines prognostic factors after first relapse in aggressive lymphoma; the fitted sample size is printed only in a figure caption, and relapse care predated CAR T-cell and bispecific therapies.",
};

const additions = {
  "metastatic-nsclc": {
    cohorts: [
      {
        id: "p555-camel-fas",
        trial: "camel",
        n: 412,
        description: "CameL full analysis and as-treated safety set of untreated Chinese patients with advanced non-squamous NSCLC without EGFR or ALK alterations",
      },
      {
        id: "p555-camel-resp",
        trial: "camel",
        n: 181,
        containedIn: "p555-camel-fas",
        description: "CameL patients achieving investigator-assessed objective response",
      },
      {
        id: "p555-camel-2yr",
        trial: "camel",
        n: 33,
        containedIn: "p555-camel-fas",
        description: "CameL patients in the camrelizumab plus chemotherapy arm who completed two years of camrelizumab",
      },
      {
        id: "p555-camel-2yr-resp",
        trial: "camel",
        n: 32,
        containedIn: ["p555-camel-2yr", "p555-camel-resp"],
        description: "CameL responders among patients who completed two years of camrelizumab",
      },
      {
        id: "p555-choice01-itt",
        trial: "choice-01",
        n: 465,
        description: "CHOICE-01 intention-to-treat population of untreated Chinese patients with locally advanced or metastatic NSCLC without EGFR or ALK mutations",
      },
      {
        id: "p555-choice01-nonscc",
        trial: "choice-01",
        n: 245,
        containedIn: "p555-choice01-itt",
        description: "CHOICE-01 non-squamous NSCLC histology subgroup",
      },
      {
        id: "p555-choice01-scc",
        trial: "choice-01",
        n: 220,
        containedIn: "p555-choice01-itt",
        description: "CHOICE-01 squamous NSCLC histology subgroup",
      },
      {
        id: "p555-choice01-pdl1-lt1",
        trial: "choice-01",
        n: 139,
        containedIn: "p555-choice01-itt",
        description: "CHOICE-01 baseline PD-L1 tumour-cell negative subgroup",
      },
      {
        id: "p555-choice01-pdl1-1to49",
        trial: "choice-01",
        n: 203,
        containedIn: "p555-choice01-itt",
        description: "CHOICE-01 baseline PD-L1 low-to-intermediate tumour-cell expression subgroup",
      },
      {
        id: "p555-choice01-pdl1-ge50",
        trial: "choice-01",
        n: 100,
        containedIn: "p555-choice01-itt",
        description: "CHOICE-01 baseline PD-L1 high tumour-cell expression subgroup",
      },
      {
        id: "p555-choice01-pdl1-ne",
        trial: "choice-01",
        n: 23,
        containedIn: "p555-choice01-itt",
        description: "CHOICE-01 baseline PD-L1 not-evaluable subgroup",
      },
      {
        id: "p555-choice01-safety",
        trial: "choice-01",
        n: 464,
        containedIn: "p555-choice01-itt",
        description: "CHOICE-01 safety population receiving at least one dose of study drug",
      },
      {
        id: "p555-choice01-wes",
        trial: "choice-01",
        n: 394,
        containedIn: "p555-choice01-itt",
        description: "CHOICE-01 baseline tumour tissue whole-exome sequencing cohort",
      },
      {
        id: "p555-choice01-ctdna-base",
        trial: "choice-01",
        n: 460,
        containedIn: "p555-choice01-itt",
        description: "CHOICE-01 pretreatment plasma circulating tumour DNA sequencing cohort",
      },
      {
        id: "p555-choice01-ctdna-c3d1",
        trial: "choice-01",
        n: 113,
        containedIn: "p555-choice01-ctdna-base",
        description: "CHOICE-01 patients with on-treatment plasma circulating tumour DNA profiling at cycle three day one",
      },
    ],
    // Hand-authored CHOICE-01 ITT OS HR claim to satisfy citeClosure and adv-overlap-hygiene
    // by citing the null-crossing histology and PD-L1 strata plus OS pathway interaction tests with overlapNote.
    bindings: [
      {
        result: "39715755-os-hr",
        population: choice01Pop,
        endpoint: "overall-survival",
        intervention: [...choice01Exp],
        comparator: [...choice01Ctrl],
        comparatorKind: "placebo",
      },
    ],
    claims: [
      {
        id: "39715755-os-hr-claim",
        statement:
          "In CHOICE-01 for untreated advanced NSCLC without EGFR or ALK mutations (465 patients, 283 deaths), the printed hazard ratio for overall survival with toripalimab plus chemotherapy versus placebo plus chemotherapy was 0.69 (95% CI 0.57 to 0.93; nominal P = 0.01). A figure in the paper prints the same hazard ratio with a slightly different interval that fits it better. Squamous disease showed no survival benefit, with a hazard ratio above one.",
        kind: "effect",
        situation: choice01Pop,
        intervention: [...choice01Exp],
        comparator: [...choice01Ctrl],
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        evidence: [
          { result: "39715755-os-hr", direction: "supports", inference: "randomized-comparison", applicability: {} },
          {
            result: "39715755-os-scc-hr",
            direction: "disputes",
            inference: "randomized-subgroup",
            overlapNote: "Patients with squamous NSCLC also contributed to the overall CHOICE-01 survival estimate; the subgroup interval crosses no effect.",
            applicability: {
              analysis: "This exploratory histology subgroup showed no survival improvement in squamous NSCLC.",
            },
          },
          {
            result: "39715755-os-pdl1-lt1-hr",
            direction: "disputes",
            inference: "randomized-subgroup",
            overlapNote: "Patients in the PD-L1 negative subgroup also contributed to the overall CHOICE-01 survival estimate; the subgroup interval crosses no effect.",
            applicability: {
              subgroup: "Prespecification of this PD-L1 cut-point subgroup is not stated.",
              analysis: "This PD-L1 subgroup analysis was exploratory.",
            },
          },
          {
            result: "39715755-os-pdl1-1to49-hr",
            direction: "disputes",
            inference: "randomized-subgroup",
            overlapNote: "Patients in the intermediate PD-L1 subgroup also contributed to the overall CHOICE-01 survival estimate; the subgroup interval crosses no effect.",
            applicability: {
              subgroup: "Prespecification of this PD-L1 cut-point subgroup is not stated.",
              analysis: "This PD-L1 subgroup analysis was exploratory.",
            },
          },
          {
            result: "39715755-os-pdl1-ge50-hr",
            direction: "disputes",
            inference: "randomized-subgroup",
            overlapNote: "Patients in the high PD-L1 subgroup also contributed to the overall CHOICE-01 survival estimate; the subgroup interval crosses no effect.",
            applicability: {
              subgroup: "Prespecification of this PD-L1 cut-point subgroup is not stated and randomisation did not stratify at this cut-point.",
              analysis: "This PD-L1 subgroup analysis was exploratory.",
            },
          },
          {
            result: "39715755-os-pdl1-ne-hr",
            direction: "disputes",
            inference: "randomized-subgroup",
            overlapNote: "Patients with unevaluable PD-L1 also contributed to the overall CHOICE-01 survival estimate; the subgroup interval crosses no effect.",
            applicability: {
              subgroup: "Prespecification of this small unevaluable PD-L1 subgroup is not stated.",
              analysis: "This PD-L1 subgroup analysis was exploratory.",
            },
          },
          {
            result: "39715755-wes-fa-os-int",
            direction: "disputes",
            inference: "randomized-subgroup",
            overlapNote: "This interaction test uses the same CHOICE-01 participants to test whether survival differed by tumour pathway mutations.",
            applicability: {
              analysis: "This exploratory interaction test suggests survival benefit may vary by tumour pathway mutation status.",
            },
          },
          {
            result: "39715755-wes-il7-os-int",
            direction: "disputes",
            inference: "randomized-subgroup",
            overlapNote: "This interaction test uses the same CHOICE-01 participants to test whether survival differed by immune signalling pathway mutations.",
            applicability: {
              analysis: "This exploratory interaction test suggests survival benefit may vary by immune signalling pathway mutation status.",
            },
          },
        ],
      },
    ],
    defeaters: [
      {
        id: "39715755-os-hr-claim-limit",
        target: { claim: "39715755-os-hr-claim" },
        basis: { result: "39715755-os-hr" },
        kind: "undercutting",
        status: "residual",
        statement: limits.choice01OsMain,
      },
    ],
  },

  "metastatic-prostate": {
    cohorts: [
      {
        id: "p555-chart-itt",
        trial: "chart-prostate",
        n: 654,
        description: "CHART intention-to-treat population of men with high-volume metastatic hormone-sensitive prostate cancer",
      },
      {
        id: "p555-chart-nopain",
        trial: "chart-prostate",
        n: 409,
        containedIn: "p555-chart-itt",
        description: "CHART baseline no-pain subgroup",
      },
      {
        id: "p555-chart-mild",
        trial: "chart-prostate",
        n: 104,
        containedIn: "p555-chart-itt",
        description: "CHART baseline mild-pain subgroup",
      },
      {
        id: "p555-chart-mod",
        trial: "chart-prostate",
        n: 120,
        containedIn: "p555-chart-itt",
        description: "CHART baseline moderate-pain subgroup",
      },
      {
        id: "p555-chart-severe",
        trial: "chart-prostate",
        n: 21,
        containedIn: "p555-chart-itt",
        description: "CHART baseline severe-pain subgroup",
      },
      {
        id: "p555-chart-asian",
        trial: "chart-prostate",
        n: 591,
        containedIn: "p555-chart-itt",
        description: "CHART Asian ethnic subgroup",
      },
      {
        id: "p555-chart-nonasian",
        trial: "chart-prostate",
        n: 63,
        containedIn: "p555-chart-itt",
        description: "CHART non-Asian ethnic subgroup",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },

  "dlbcl-treatment": {
    cohorts: [
      {
        id: "p555-petal-all",
        trial: "petal",
        n: 862,
        description: "PETAL aggressive non-Hodgkin lymphoma cohort with baseline and interim PET evaluation",
      },
      {
        id: "p555-petal-dlbcl",
        trial: "petal",
        n: 623,
        containedIn: "p555-petal-all",
        description: "PETAL diffuse large B-cell lymphoma subgroup",
      },
      {
        id: "p555-petal-pmbcl",
        trial: "petal",
        n: 42,
        containedIn: "p555-petal-all",
        description: "PETAL primary mediastinal B-cell lymphoma subgroup",
      },
      {
        id: "p555-petal-relapse",
        trial: "petal",
        n: 240,
        containedIn: "p555-petal-all",
        description: "PETAL patients who progressed or relapsed after first-line therapy",
      },
      {
        id: "p555-petal-relapse-dlbcl",
        trial: "petal",
        n: 158,
        containedIn: ["p555-petal-relapse", "p555-petal-dlbcl"],
        description: "PETAL relapsed or progressed diffuse large B-cell lymphoma subgroup",
      },
      {
        id: "p555-petal-relapse-eligible",
        trial: "petal",
        n: 133,
        containedIn: "p555-petal-relapse",
        description: "PETAL relapsing patients eligible for autologous stem cell transplantation",
      },
      {
        id: "p555-petal-relapse-rdhap",
        trial: "petal",
        n: 94,
        containedIn: "p555-petal-relapse-eligible",
        description: "PETAL transplant-eligible relapsing patients who started recommended salvage chemotherapy",
      },
      {
        id: "p555-petal-relapse-ineligible",
        trial: "petal",
        n: 107,
        containedIn: "p555-petal-relapse",
        description: "PETAL relapsing patients ineligible for autologous stem cell transplantation",
      },
      {
        id: "p555-petal-relapse-allo",
        trial: "petal",
        n: 28,
        containedIn: "p555-petal-relapse",
        description: "PETAL relapsing patients who underwent allogeneic stem cell transplantation",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },

  "indolent-mantle-lymphoma": {
    cohorts: [
      {
        id: "p555-petal-fl3",
        trial: "petal",
        n: 54,
        containedIn: "p555-petal-all",
        description: "PETAL grade three follicular lymphoma subgroup",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },

  "t-cell-lymphoma": {
    cohorts: [
      {
        id: "p555-petal-alk-pos",
        trial: "petal",
        n: 21,
        containedIn: "p555-petal-all",
        description: "PETAL ALK-positive anaplastic large cell lymphoma subgroup",
      },
      {
        id: "p555-petal-alk-neg",
        trial: "petal",
        n: 55,
        containedIn: "p555-petal-all",
        description: "PETAL ALK-negative peripheral T-cell lymphoma subgroup",
      },
      {
        id: "p555-petal-relapse-alkneg",
        trial: "petal",
        n: 31,
        containedIn: ["p555-petal-relapse", "p555-petal-alk-neg"],
        description: "PETAL relapsed or progressed ALK-negative peripheral T-cell lymphoma subgroup",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const isPrognosticRow = (r: PoolRow) =>
  r.kind === "relative-effect" && r.groupBasis === "measured-characteristic";

const isObservationalComparison = (r: PoolRow) =>
  r.groupBasis === "received-treatment" ||
  (r.groupBasis === "measured-characteristic" && r.kind !== "relative-effect") ||
  r.id === "39715755-ctdna-c3d1-resp";

const isUncontrolled = (r: PoolRow) =>
  r.groupBasis === "single-group" || r.id === "39608979-os-rpsft-median";

// Paper-level unbound rows (11 of 155):
// - 39608979 (6): dcr (not objective-response), dor-hr, dor-median, dor-5yr, 2yr-dor-median, 2yr-dor-5yr (no DoR endpoint)
// - 39715755 (2): two correlation rows (no id/cohort by schema)
// - 40453056 (3): ipet-positive (prevalence, no exact endpoint) and two diagnostic-accuracy rows (no id/cohort by schema)
export const pool555 = definePool({
  pool: 555,
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    kind(r, c) {
      if (r.endpointType === "safety") return "safety";
      if (c.endpoint === "treatment-received" && !isPrognosticRow(r)) return "rate";
      if (isPrognosticRow(r)) return "prognosis";
      if (isUncontrolled(r) || isObservationalComparison(r)) return "rate";
      if (descriptiveAnalysis(r)) return "rate";
      return "effect";
    },
    inference(r) {
      if (isPrognosticRow(r)) return "prognostic-association";
      if (isUncontrolled(r)) return r.endpointType === "safety" ? "single-arm" : "rate-description";
      if (isObservationalComparison(r)) return "observational-comparison";
      if (r.endpointType === "safety") return "rate-description";
      if ("subgroup" in r && r.subgroup) return "randomized-subgroup";
      return "randomized-comparison";
    },
    applicability(r, { limit }) {
      const notes: Record<string, string> = {};
      if ("subgroup" in r && r.subgroup && !r.subgroup.prespecified) notes.subgroup = limit;
      if ("analysis" in r && (r.analysis === "exploratory" || r.analysis === "post-hoc")) notes.analysis = limit;
      if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
        notes.imprecise = limit;
      }
      return notes;
    },
    uncontrolled: {
      when: isUncontrolled,
      note: "These figures describe a single group with no concurrent control comparison.",
    },
  },
  readings: [
    // ========================
    // PMID 39608979 — CameL 5-year outcomes (34 bound, 6 unbound)
    // ========================
    ["39608979-os-hr", "camelComp", "overall-survival", "camelMain",
      "In CameL for untreated advanced non-squamous NSCLC without EGFR or ALK alterations (412 patients, 296 deaths), the hazard ratio for overall survival as randomised, without adjustment for crossover, with camrelizumab plus chemotherapy versus chemotherapy alone was 0.74 (95% CI 0.58 to 0.93; nominal one-sided P = 0.0043)."],
    ["39608979-os-median", "camelComp", "overall-survival", "camelMain",
      "In CameL for untreated advanced non-squamous NSCLC without EGFR or ALK alterations, median overall survival was 27.1 months (95% CI 21.9 to 31.5) with camrelizumab plus chemotherapy (205 patients) versus 19.8 months (95% CI 15.9 to 23.7) with chemotherapy alone (207 patients)."],
    ["39608979-os-5yr", "camelComp", "overall-survival", "camelMain",
      "In CameL for untreated advanced non-squamous NSCLC without EGFR or ALK alterations, 5-year overall survival was 31.2% (95% CI 24.7 to 37.9) with camrelizumab plus chemotherapy (205 patients) versus 19.3% (95% CI 13.9 to 25.3) with chemotherapy alone (207 patients)."],
    ["39608979-os-3yr", "camelComp", "overall-survival", "camelMain",
      "In CameL for untreated advanced non-squamous NSCLC without EGFR or ALK alterations, 3-year overall survival was 39.3% with camrelizumab plus chemotherapy (205 patients) versus 30.5% with chemotherapy alone (207 patients)."],
    ["39608979-os-4yr", "camelComp", "overall-survival", "camelMain",
      "In CameL for untreated advanced non-squamous NSCLC without EGFR or ALK alterations, 4-year overall survival was 36.6% with camrelizumab plus chemotherapy (205 patients) versus 25.5% with chemotherapy alone (207 patients)."],
    ["39608979-os-rpsft-hr", "camelRpsft", "overall-survival", "camelRpsft",
      "In CameL for untreated advanced non-squamous NSCLC (412 patients), adjusting for crossover using the rank-preserving structural failure time (RPSFT) model gave an overall survival hazard ratio of 0.62 (95% CI 0.49 to 0.79; nominal one-sided P < 0.0001) for camrelizumab plus chemotherapy versus chemotherapy alone."],
    ["39608979-os-rpsft-median", "camelCtrlSingle", "overall-survival", "camelRpsft",
      "In CameL for untreated advanced non-squamous NSCLC, the rank-preserving structural failure time (RPSFT) crossover-adjusted median overall survival in the chemotherapy alone arm (207 patients) was 16.8 months (95% CI 13.1 to 18.8)."],
    ["39608979-os-pdl1-adj-hr", "camelComp", "overall-survival", "camelPdl1Adj",
      "In CameL for untreated advanced non-squamous NSCLC (412 patients), the overall survival hazard ratio adjusted for PD-L1 expression as a Cox covariate was 0.76 (95% CI 0.60 to 0.97; nominal one-sided P = 0.0137) for camrelizumab plus chemotherapy versus chemotherapy alone."],
    ["39608979-pfs-hr", "camelComp", "progression-free-survival", "camelMain",
      "In CameL for untreated advanced non-squamous NSCLC without EGFR or ALK alterations (412 patients, 330 events), the hazard ratio for investigator-assessed progression-free survival with camrelizumab plus chemotherapy versus chemotherapy alone was 0.55 (95% CI 0.44 to 0.68; nominal one-sided P < 0.0001)."],
    ["39608979-pfs-median", "camelComp", "progression-free-survival", "camelMain",
      "In CameL for untreated advanced non-squamous NSCLC without EGFR or ALK alterations, investigator-assessed median progression-free survival was 11.0 months (95% CI 8.5 to 12.5) with camrelizumab plus chemotherapy (205 patients) versus 6.5 months (95% CI 5.5 to 7.2) with chemotherapy alone (207 patients)."],
    ["39608979-pfs-5yr", "camelComp", "progression-free-survival", "camelMain",
      "In CameL for untreated advanced non-squamous NSCLC without EGFR or ALK alterations, investigator-assessed 5-year progression-free survival was 16.1% (95% CI 10.9 to 22.2) with camrelizumab plus chemotherapy (205 patients) versus 3.0% (95% CI 0.9 to 7.6) with chemotherapy alone (207 patients)."],
    ["39608979-pfs-pdl1-adj-hr", "camelComp", "progression-free-survival", "camelPdl1Adj",
      "In CameL for untreated advanced non-squamous NSCLC (412 patients), the investigator-assessed progression-free survival hazard ratio adjusted for PD-L1 expression as a Cox covariate was 0.58 (95% CI 0.46 to 0.74; nominal one-sided P < 0.0001) for camrelizumab plus chemotherapy versus chemotherapy alone."],
    ["39608979-orr", "camelComp", "objective-response", "camelMain",
      "In CameL for untreated advanced non-squamous NSCLC without EGFR or ALK alterations, investigator-assessed objective response rate was 55.1% (95% CI 48.0 to 62.1) of 205 patients with camrelizumab plus chemotherapy versus 32.9% (95% CI 26.5 to 39.7) of 207 patients with chemotherapy alone (nominal one-sided P < 0.0001)."],
    ["39608979-crossover-protocol", "camelCtrlSingle", "treatment-received", "camelCrossover",
      "In CameL for untreated advanced non-squamous NSCLC, 95 of 207 patients (45.9%) assigned chemotherapy alone crossed over on protocol to receive camrelizumab monotherapy upon radiological progression."],
    ["39608979-trae-any", "camelComp", "adverse-event", "camelSafety",
      "In CameL for advanced non-squamous NSCLC, any treatment-related adverse event occurred in 204 of 205 patients (99.5%) receiving camrelizumab plus chemotherapy and 199 of 207 patients (96.1%) receiving chemotherapy alone."],
    ["39608979-trae-g3", "camelComp", "adverse-event", "camelSafety",
      "In CameL for advanced non-squamous NSCLC, grade 3 or higher treatment-related adverse events occurred in 146 of 205 patients (71.2%) receiving camrelizumab plus chemotherapy and 102 of 207 patients (49.3%) receiving chemotherapy alone."],
    ["39608979-strae-any", "camelComp", "adverse-event", "camelSafety",
      "In CameL for advanced non-squamous NSCLC, serious treatment-related adverse events occurred in 78 of 205 patients (38.0%) receiving camrelizumab plus chemotherapy and 27 of 207 patients (13.0%) receiving chemotherapy alone."],
    ["39608979-strae-g3", "camelComp", "adverse-event", "camelSafety",
      "In CameL for advanced non-squamous NSCLC, grade 3 or higher serious treatment-related adverse events occurred in 60 of 205 patients (29.3%) receiving camrelizumab plus chemotherapy and 23 of 207 patients (11.1%) receiving chemotherapy alone."],
    ["39608979-trae-death", "camelComp", "adverse-event", "camelSafety",
      "In CameL for advanced non-squamous NSCLC, treatment-related adverse events led to death in 6 of 205 patients (2.9%) receiving camrelizumab plus chemotherapy and 3 of 207 patients (1.4%) receiving chemotherapy alone."],
    ["39608979-imae-any", "camelExpSingle", "adverse-event", "camelSafetySingle",
      "In CameL for advanced non-squamous NSCLC, immune-mediated adverse events of any grade occurred in 182 of 205 patients (88.8%) receiving camrelizumab plus chemotherapy."],
    ["39608979-imae-g3", "camelExpSingle", "adverse-event", "camelSafetySingle",
      "In CameL for advanced non-squamous NSCLC, grade 3 or higher immune-mediated adverse events occurred in 32 of 205 patients (15.6%) receiving camrelizumab plus chemotherapy."],
    ["39608979-rccep-any", "camelComp", "adverse-event", "camelSafety",
      "In CameL for advanced non-squamous NSCLC, treatment-related reactive cutaneous capillary endothelial proliferation of any grade occurred in 158 of 205 patients (77.1%) receiving camrelizumab plus chemotherapy and 2 of 207 patients (1.0%) receiving chemotherapy alone."],
    ["39608979-rccep-g3", "camelComp", "adverse-event", "camelSafety",
      "In CameL for advanced non-squamous NSCLC, grade 3 or higher treatment-related reactive cutaneous capillary endothelial proliferation occurred in 4 of 205 patients (2.0%) receiving camrelizumab plus chemotherapy and 0 of 207 patients (0%) receiving chemotherapy alone."],
    ["39608979-neutrophil-g3", "camelComp", "adverse-event", "camelSafety",
      "In CameL for advanced non-squamous NSCLC, grade 3 or higher treatment-related decreased neutrophil count occurred in 81 of 205 patients (39.5%) receiving camrelizumab plus chemotherapy and 64 of 207 patients (30.9%) receiving chemotherapy alone."],
    ["39608979-wbc-g3", "camelComp", "adverse-event", "camelSafety",
      "In CameL for advanced non-squamous NSCLC, grade 3 or higher treatment-related decreased white blood cell count occurred in 41 of 205 patients (20.0%) receiving camrelizumab plus chemotherapy and 30 of 207 patients (14.5%) receiving chemotherapy alone."],
    ["39608979-anemia-g3", "camelComp", "adverse-event", "camelSafety",
      "In CameL for advanced non-squamous NSCLC, grade 3 or higher treatment-related anaemia occurred in 41 of 205 patients (20.0%) receiving camrelizumab plus chemotherapy and 23 of 207 patients (11.1%) receiving chemotherapy alone."],
    ["39608979-platelet-g3", "camelComp", "adverse-event", "camelSafety",
      "In CameL for advanced non-squamous NSCLC, grade 3 or higher treatment-related decreased platelet count occurred in 34 of 205 patients (16.6%) receiving camrelizumab plus chemotherapy and 24 of 207 patients (11.6%) receiving chemotherapy alone."],
    ["39608979-2yr-os-median", "camelExpSingle", "overall-survival", "camelTwoYr",
      "In CameL for advanced non-squamous NSCLC, among the 33 patients who completed two years of camrelizumab, a group formed after randomisation (8 deaths), median overall survival was not reached (95% CI 63.5 months to not reached)."],
    ["39608979-2yr-os-5yr", "camelExpSingle", "overall-survival", "camelTwoYr",
      "In CameL for advanced non-squamous NSCLC, among the 33 patients who completed two years of camrelizumab, a group formed after randomisation, 5-year overall survival was 84.3% (95% CI 66.4 to 93.2)."],
    ["39608979-2yr-pfs-median", "camelExpSingle", "progression-free-survival", "camelTwoYr",
      "In CameL for advanced non-squamous NSCLC, among the 33 patients who completed two years of camrelizumab, a group formed after randomisation (14 events), investigator-assessed median progression-free survival was 60.9 months (95% CI 34.8 to not reached)."],
    ["39608979-2yr-pfs-5yr", "camelExpSingle", "progression-free-survival", "camelTwoYr",
      "In CameL for advanced non-squamous NSCLC, among the 33 patients who completed two years of camrelizumab, a group formed after randomisation, investigator-assessed 5-year progression-free survival was 57.3% (95% CI 37.8 to 72.7)."],
    ["39608979-2yr-orr", "camelExpSingle", "objective-response", "camelTwoYr",
      "In CameL for advanced non-squamous NSCLC, among the 33 patients who completed two years of camrelizumab, a group formed after randomisation, 32 (97.0%, 95% CI 84.2 to 99.9) achieved an investigator-assessed objective response."],
    ["39608979-2yr-trae-g3", "camelExpSingle", "adverse-event", "camelTwoYr",
      "In CameL for advanced non-squamous NSCLC, among the 33 patients who completed two years of camrelizumab, a group formed after randomisation, grade 3 or higher treatment-related adverse events occurred in 21 patients (63.6%)."],
    ["39608979-2yr-imae-g3", "camelExpSingle", "adverse-event", "camelTwoYr",
      "In CameL for advanced non-squamous NSCLC, among the 33 patients who completed two years of camrelizumab, a group formed after randomisation, grade 3 or higher immune-mediated adverse events occurred in 3 patients (9.1%)."],

    // ========================
    // PMID 39690158 — CHART patient-reported outcomes (34 bound, 0 unbound)
    // ========================
    ["39690158-bpi-worst-pain-hr", "chartComp", "quality-of-life", "chartProMain",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer (654 patients), the exploratory hazard ratio for time to BPI-SF worst pain intensity progression with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 0.75 (95% CI 0.57 to 0.97; P = 0.026)."],
    ["39690158-bpi-worst-pain-p25", "chartComp", "quality-of-life", "chartProMain",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer, the 25th percentile time to BPI-SF worst pain intensity progression (medians not reached) was 9.2 months (95% CI 7.4 to 16.6) with rezvilutamide plus androgen deprivation (326 patients) versus 6.4 months (95% CI 5.5 to 8.3) with bicalutamide plus androgen deprivation (328 patients)."],
    ["39690158-bpi-interference-hr", "chartComp", "quality-of-life", "chartProMain",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer (654 patients), the exploratory hazard ratio for time to BPI-SF pain interference progression with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 0.70 (95% CI 0.52 to 0.93; P = 0.015)."],
    ["39690158-bpi-interference-p25", "chartComp", "quality-of-life", "chartProMain",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer, the 25th percentile time to BPI-SF pain interference progression (medians not reached) was 20.2 months (95% CI 12.9 to 31.3) with rezvilutamide plus androgen deprivation (326 patients) versus 10.2 months (95% CI 7.4 to 11.1) with bicalutamide plus androgen deprivation (328 patients)."],
    ["39690158-bpi-average-pain-hr", "chartComp", "quality-of-life", "chartProMain",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer (654 patients), the exploratory hazard ratio for time to BPI-SF average pain progression with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 0.79 (95% CI 0.58 to 1.08; P = 0.133). The interval crosses no effect."],
    ["39690158-bpi-average-pain-p25", "chartComp", "quality-of-life", "chartProMain",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer, the 25th percentile time to BPI-SF average pain progression (medians not reached) was 25.8 months (95% CI 14.8 to 31.4) with rezvilutamide plus androgen deprivation (326 patients) versus 11.7 months (95% CI 8.7 to 22.1) with bicalutamide plus androgen deprivation (328 patients)."],
    ["39690158-factp-total-hr", "chartComp", "quality-of-life", "chartProMain",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer (654 patients), the exploratory hazard ratio for time to deterioration in FACT-P total score with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 0.66 (95% CI 0.50 to 0.86; P = 0.002)."],
    ["39690158-factp-total-p25", "chartComp", "quality-of-life", "chartProMain",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer, the twenty-fifth percentile time to deterioration in FACT-P total score was 12.8 months (confidence interval 7.4 to 20.3) with rezvilutamide plus androgen deprivation (326 patients) versus 6.0 months (confidence interval 4.6 to 9.2) with bicalutamide plus androgen deprivation (328 patients)."],
    ["39690158-factp-pwb-hr", "chartComp", "quality-of-life", "chartProMain",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer (654 patients), the exploratory hazard ratio for time to deterioration in FACT-P physical well-being with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 0.65 (95% CI 0.49 to 0.86; P = 0.003)."],
    ["39690158-factp-swb-hr", "chartComp", "quality-of-life", "chartProMain",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer (654 patients), the exploratory hazard ratio for time to deterioration in FACT-P social and family well-being with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 0.89 (95% CI 0.70 to 1.13; P = 0.332). The interval crosses no effect."],
    ["39690158-factp-ewb-hr", "chartComp", "quality-of-life", "chartProMain",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer (654 patients), the exploratory hazard ratio for time to deterioration in FACT-P emotional well-being with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 0.68 (95% CI 0.50 to 0.92; P = 0.013)."],
    ["39690158-factp-fwb-hr", "chartComp", "quality-of-life", "chartProMain",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer (654 patients), the exploratory hazard ratio for time to deterioration in FACT-P functional well-being with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 0.75 (95% CI 0.59 to 0.95; P = 0.015)."],
    ["39690158-factp-factg-hr", "chartComp", "quality-of-life", "chartProMain",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer (654 patients), the exploratory hazard ratio for time to deterioration in FACT-G general scale with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 0.69 (95% CI 0.52 to 0.91; P = 0.008)."],
    ["39690158-factp-pcs-hr", "chartComp", "quality-of-life", "chartProMain",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer (654 patients), the exploratory hazard ratio for time to deterioration in the FACT-P prostate cancer subscale with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 0.74 (95% CI 0.57 to 0.96; P = 0.022)."],
    ["39690158-factp-toi-hr", "chartComp", "quality-of-life", "chartProMain",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer (654 patients), the exploratory hazard ratio for time to deterioration in the FACT-P trial outcome index with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 0.65 (95% CI 0.49 to 0.86; P = 0.002)."],
    ["39690158-factp-pain-hr", "chartComp", "quality-of-life", "chartProMain",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer (654 patients), the exploratory hazard ratio for time to deterioration in the FACT-P pain scale with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 0.85 (95% CI 0.67 to 1.08; P = 0.184). The interval crosses no effect."],
    ["39690158-psa-nopain-hr", "chartComp", "biochemical-or-clinical-failure", "chartPainSubgroup",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer, among patients with no baseline pain, the unstratified exploratory hazard ratio for PSA progression with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 0.22 (95% CI 0.16 to 0.30; P < 0.001)."],
    ["39690158-psa-mild-hr", "chartComp", "biochemical-or-clinical-failure", "chartPainSubgroup",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer, among patients with mild baseline pain, the unstratified exploratory hazard ratio for PSA progression with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 0.24 (95% CI 0.14 to 0.43; P < 0.001)."],
    ["39690158-psa-mod-hr", "chartComp", "biochemical-or-clinical-failure", "chartPainSubgroup",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer, among patients with moderate baseline pain, the unstratified exploratory hazard ratio for PSA progression with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 0.24 (95% CI 0.14 to 0.42; P < 0.001)."],
    ["39690158-psa-sev-hr", "chartComp", "biochemical-or-clinical-failure", "chartPainSubgroup",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer, among patients with severe baseline pain, the unstratified exploratory hazard ratio for PSA progression with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 0.26 (95% CI 0.06 to 1.17; P = 0.057). The interval crosses no effect."],
    ["39690158-rpfs-nopain-hr", "chartComp", "radiographic-progression-free-survival", "chartPainSubgroup",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer, among patients with no baseline pain, the unstratified exploratory hazard ratio for radiographic progression-free survival with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 0.41 (95% CI 0.29 to 0.58; P < 0.001)."],
    ["39690158-rpfs-mild-hr", "chartComp", "radiographic-progression-free-survival", "chartPainSubgroup",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer, among patients with mild baseline pain, the unstratified exploratory hazard ratio for radiographic progression-free survival with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 0.85 (95% CI 0.43 to 1.69; P = 0.639). The interval crosses no effect."],
    ["39690158-rpfs-mod-hr", "chartComp", "radiographic-progression-free-survival", "chartPainSubgroup",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer, among patients with moderate baseline pain, the unstratified exploratory hazard ratio for radiographic progression-free survival with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 0.35 (95% CI 0.20 to 0.61; P < 0.001)."],
    ["39690158-rpfs-sev-hr", "chartComp", "radiographic-progression-free-survival", "chartPainSubgroup",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer, among patients with severe baseline pain, the unstratified exploratory hazard ratio for radiographic progression-free survival with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 0.89 (95% CI 0.21 to 3.79; P = 0.875). The interval crosses no effect."],
    ["39690158-os-nopain-hr", "chartComp", "overall-survival", "chartPainSubgroup",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer, among patients with no baseline pain, the unstratified exploratory hazard ratio for overall survival with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 0.57 (95% CI 0.40 to 0.82; P = 0.002)."],
    ["39690158-os-mild-hr", "chartComp", "overall-survival", "chartPainSubgroup",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer, among patients with mild baseline pain, the unstratified exploratory hazard ratio for overall survival with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 0.76 (95% CI 0.36 to 1.60; P = 0.468). The interval crosses no effect."],
    ["39690158-os-mod-hr", "chartComp", "overall-survival", "chartPainSubgroup",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer, among patients with moderate baseline pain, the unstratified exploratory hazard ratio for overall survival with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 0.41 (95% CI 0.23 to 0.73; P = 0.002)."],
    ["39690158-os-sev-hr", "chartComp", "overall-survival", "chartPainSubgroup",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer, among patients with severe baseline pain, the unstratified exploratory hazard ratio for overall survival with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 1.64 (95% CI 0.36 to 7.35; P = 0.516). The interval crosses no effect."],
    ["39690158-bpi-worst-asian-hr", "chartComp", "quality-of-life", "chartEthnicitySubgroup",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer, among Asian patients, the unstratified exploratory hazard ratio for time to BPI-SF worst pain progression with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 0.73 (95% CI 0.55 to 0.95; P = 0.018)."],
    ["39690158-bpi-worst-nonasian-hr", "chartComp", "quality-of-life", "chartEthnicitySubgroup",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer, among non-Asian patients, the unstratified exploratory hazard ratio for time to BPI-SF worst pain progression with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 1.11 (95% CI 0.42 to 2.94; P = 0.831). The interval crosses no effect."],
    ["39690158-bpi-interf-asian-hr", "chartComp", "quality-of-life", "chartEthnicitySubgroup",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer, among Asian patients, the unstratified exploratory hazard ratio for time to BPI-SF pain interference progression with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 0.68 (95% CI 0.50 to 0.93; P = 0.014)."],
    ["39690158-bpi-interf-nonasian-hr", "chartComp", "quality-of-life", "chartEthnicitySubgroup",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer, among non-Asian patients, the unstratified exploratory hazard ratio for time to BPI-SF pain interference progression with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 0.79 (95% CI 0.31 to 1.98; P = 0.607). The interval crosses no effect."],
    ["39690158-bpi-avg-asian-hr", "chartComp", "quality-of-life", "chartEthnicitySubgroup",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer, among Asian patients, the unstratified exploratory hazard ratio for time to BPI-SF average pain progression with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 0.77 (95% CI 0.56 to 1.07; P = 0.115). The interval crosses no effect."],
    ["39690158-bpi-avg-nonasian-hr", "chartComp", "quality-of-life", "chartEthnicitySubgroup",
      "In CHART for high-volume metastatic hormone-sensitive prostate cancer, among non-Asian patients, the unstratified exploratory hazard ratio for time to BPI-SF average pain progression with rezvilutamide plus androgen deprivation versus bicalutamide plus androgen deprivation was 1.01 (95% CI 0.35 to 2.94; P = 0.984). The interval crosses no effect."],

    // ========================
    // PMID 39715755 — CHOICE-01 final OS & biomarkers (34 in readings + 1 in additions = 35 bound, 2 correlation unbound)
    // ========================
    ["39715755-os-median", "choice01Comp", "overall-survival", "choice01OsMetric",
      "In CHOICE-01 for untreated advanced NSCLC without EGFR or ALK mutations (465 patients, 283 deaths), median overall survival was 23.8 months with toripalimab plus chemotherapy (309 patients) versus 17.0 months with placebo plus chemotherapy (156 patients)."],
    ["39715755-os-1yr", "choice01Comp", "overall-survival", "choice01OsMetric",
      "In CHOICE-01 for untreated advanced NSCLC without EGFR or ALK mutations, 1-year overall survival was 74.0% with toripalimab plus chemotherapy (309 patients) versus 72.8% with placebo plus chemotherapy (156 patients)."],
    ["39715755-os-2yr", "choice01Comp", "overall-survival", "choice01OsMetric",
      "In CHOICE-01 for untreated advanced NSCLC without EGFR or ALK mutations, 2-year overall survival was 49.8% with toripalimab plus chemotherapy (309 patients) versus 37.5% with placebo plus chemotherapy (156 patients)."],
    ["39715755-os-3yr", "choice01Comp", "overall-survival", "choice01OsMetric",
      "In CHOICE-01 for untreated advanced NSCLC without EGFR or ALK mutations, 3-year overall survival was 32.5% with toripalimab plus chemotherapy (309 patients) versus 18.4% with placebo plus chemotherapy (156 patients)."],
    ["39715755-os-nonscc-hr", "choice01NonScc", "overall-survival", "choice01Subgroup",
      "In CHOICE-01, among patients with advanced non-squamous NSCLC, the exploratory hazard ratio for overall survival with toripalimab plus chemotherapy versus placebo plus chemotherapy was 0.49 (95% CI 0.35 to 0.69; nominal P < 0.001). No survival benefit was shown in the squamous patients of the same trial."],
    ["39715755-os-nonscc-median", "choice01NonScc", "overall-survival", "choice01Subgroup",
      "In CHOICE-01, among patients with advanced non-squamous NSCLC, median overall survival was 27.8 months with toripalimab plus chemotherapy (162 patients) versus 15.9 months with placebo plus chemotherapy (83 patients)."],
    ["39715755-os-scc-hr", "choice01Scc", "overall-survival", "choice01Subgroup",
      "In CHOICE-01, among patients with advanced squamous NSCLC, the exploratory hazard ratio for overall survival with toripalimab plus chemotherapy versus placebo plus chemotherapy was 1.09 (95% CI 0.77 to 1.56; nominal P = 0.65). The interval crosses no effect."],
    ["39715755-os-scc-median", "choice01Scc", "overall-survival", "choice01Subgroup",
      "In CHOICE-01, among patients with advanced squamous NSCLC, median overall survival was 19.6 months with toripalimab plus chemotherapy (147 patients) versus 18.1 months with placebo plus chemotherapy (73 patients)."],
    ["39715755-os-pdl1-lt1-hr", "choice01Pdl1Lt1", "overall-survival", "choice01Subgroup",
      "In CHOICE-01, among 139 patients with advanced NSCLC and PD-L1 tumour cell expression below 1%, the exploratory hazard ratio for overall survival with toripalimab plus chemotherapy versus placebo plus chemotherapy was 0.79 (95% CI 0.52 to 1.24). The interval crosses no effect."],
    ["39715755-os-pdl1-1to49-hr", "choice01Pdl1Mid", "overall-survival", "choice01Subgroup",
      "In CHOICE-01, among 203 patients with advanced NSCLC and PD-L1 tumour cell expression of 1% to 49%, the exploratory hazard ratio for overall survival with toripalimab plus chemotherapy versus placebo plus chemotherapy was 0.72 (95% CI 0.51 to 1.03). The interval crosses no effect."],
    ["39715755-os-pdl1-ge50-hr", "choice01Pdl1High", "overall-survival", "choice01Subgroup",
      "In CHOICE-01, among 100 patients with advanced NSCLC and PD-L1 tumour cell expression of 50% or more, the exploratory hazard ratio for overall survival with toripalimab plus chemotherapy versus placebo plus chemotherapy was 0.91 (95% CI 0.49 to 1.80). The interval crosses no effect."],
    ["39715755-os-pdl1-ne-hr", "choice01Comp", "overall-survival", "choice01Subgroup",
      "In CHOICE-01, among 23 patients with advanced NSCLC and unevaluable PD-L1 expression, the exploratory hazard ratio for overall survival with toripalimab plus chemotherapy versus placebo plus chemotherapy was 0.40 (95% CI 0.15 to 1.10). The interval crosses no effect."],
    ["39715755-crossover-placebo", "choice01PlaceboSingle", "treatment-received", "choice01Crossover",
      "In CHOICE-01 for advanced NSCLC, 81 of 156 patients (51.9%) assigned placebo plus chemotherapy crossed over on protocol to receive toripalimab monotherapy after disease progression."],
    ["39715755-subsequent-pd1", "choice01Comp", "treatment-received", "choice01Crossover",
      "In CHOICE-01 for advanced NSCLC, subsequent anti-PD-1 or PD-L1 therapy (including active crossover and post-study treatment) was received by 53 of 309 patients (17.2%) in the toripalimab plus chemotherapy arm and 102 of 156 patients (65.4%) in the placebo plus chemotherapy arm."],
    ["39715755-teae-any", "choice01Comp", "adverse-event", "choice01Safety",
      "In CHOICE-01 for advanced NSCLC, treatment-emergent adverse events of any grade occurred in 305 of 308 patients (99.0%) receiving toripalimab plus chemotherapy and 156 of 156 patients (100%) receiving placebo plus chemotherapy."],
    ["39715755-teae-g3", "choice01Comp", "adverse-event", "choice01Safety",
      "In CHOICE-01 for advanced NSCLC, grade 3 or higher treatment-emergent adverse events occurred in 243 of 308 patients (78.9%) receiving toripalimab plus chemotherapy and 128 of 156 patients (82.1%) receiving placebo plus chemotherapy."],
    ["39715755-sae-any", "choice01Comp", "adverse-event", "choice01Safety",
      "In CHOICE-01 for advanced NSCLC, serious adverse events occurred in 143 of 308 patients (46.4%) receiving toripalimab plus chemotherapy and 55 of 156 patients (35.3%) receiving placebo plus chemotherapy."],
    ["39715755-teae-death", "choice01Comp", "adverse-event", "choice01Safety",
      "In CHOICE-01 for advanced NSCLC, treatment-emergent adverse events resulting in death occurred in 17 of 308 patients (5.5%) receiving toripalimab plus chemotherapy and 4 of 156 patients (2.6%) receiving placebo plus chemotherapy."],
    ["39715755-teae-disc", "choice01Comp", "treatment-discontinuation", "choice01Safety",
      "In CHOICE-01 for advanced NSCLC, treatment-emergent adverse events leading to permanent discontinuation of toripalimab or placebo occurred in 47 of 308 patients (15.3%) receiving toripalimab plus chemotherapy and 5 of 156 patients (3.2%) receiving placebo plus chemotherapy."],
    ["39715755-irae-any", "choice01Comp", "adverse-event", "choice01Safety",
      "In CHOICE-01 for advanced NSCLC, investigator-determined immune-related adverse events of any grade occurred in 156 of 308 patients (50.6%) receiving toripalimab plus chemotherapy and 33 of 156 patients (21.2%) receiving placebo plus chemotherapy."],
    ["39715755-irae-g3", "choice01Comp", "adverse-event", "choice01Safety",
      "In CHOICE-01 for advanced NSCLC, grade 3 or higher investigator-determined immune-related adverse events occurred in 52 of 308 patients (16.9%) receiving toripalimab plus chemotherapy and 5 of 156 patients (3.2%) receiving placebo plus chemotherapy."],
    ["39715755-neutropenia-g3", "choice01Comp", "adverse-event", "choice01Safety",
      "In CHOICE-01 for advanced NSCLC, grade 3 or higher treatment-emergent neutropenia occurred in 171 of 308 patients (55.5%) receiving toripalimab plus chemotherapy and 85 of 156 patients (54.5%) receiving placebo plus chemotherapy."],
    ["39715755-leukopenia-g3", "choice01Comp", "adverse-event", "choice01Safety",
      "In CHOICE-01 for advanced NSCLC, grade 3 or higher treatment-emergent leukopenia occurred in 110 of 308 patients (35.7%) receiving toripalimab plus chemotherapy and 65 of 156 patients (41.7%) receiving placebo plus chemotherapy."],
    ["39715755-anemia-g3", "choice01Comp", "adverse-event", "choice01Safety",
      "In CHOICE-01 for advanced NSCLC, grade 3 or higher treatment-emergent anaemia occurred in 93 of 308 patients (30.2%) receiving toripalimab plus chemotherapy and 56 of 156 patients (35.9%) receiving placebo plus chemotherapy."],
    ["39715755-thrombocytopenia-g3", "choice01Comp", "adverse-event", "choice01Safety",
      "In CHOICE-01 for advanced NSCLC, grade 3 or higher treatment-emergent thrombocytopenia occurred in 53 of 308 patients (17.2%) receiving toripalimab plus chemotherapy and 28 of 156 patients (17.9%) receiving placebo plus chemotherapy."],
    ["39715755-pneumonitis-irae-g3", "choice01Comp", "adverse-event", "choice01Safety",
      "In CHOICE-01 for advanced NSCLC, grade 3 or higher immune-related pneumonitis was reported in 3.6% of 308 patients receiving toripalimab plus chemotherapy and 0% of 156 patients receiving placebo plus chemotherapy."],
    ["39715755-wes-fa-os-int", "choice01Comp", "overall-survival", "choice01BiomarkerInt",
      "In CHOICE-01, among 394 patients with baseline tumour tissue whole-exome sequencing, exploratory testing showed an interaction between FA-PI3K-Akt pathway mutations and overall survival with toripalimab plus chemotherapy versus placebo plus chemotherapy (interaction P = 0.006)."],
    ["39715755-wes-il7-os-int", "choice01Comp", "overall-survival", "choice01BiomarkerInt",
      "In CHOICE-01, among 394 patients with baseline tumour tissue whole-exome sequencing, exploratory testing showed an interaction between IL-7 signalling pathway mutations and overall survival with toripalimab plus chemotherapy versus placebo plus chemotherapy (interaction P = 0.001)."],
    ["39715755-ctdna-pos-baseline", "choice01CtdnaBase", "ctdna-detection", "choice01CtdnaBase",
      "In CHOICE-01 for advanced NSCLC, baseline somatic alterations were detected in pretreatment plasma ctDNA in 387 of 460 patients (84.1%)."],
    ["39715755-btmb-pfs-int", "choice01Comp", "progression-free-survival", "choice01BiomarkerInt",
      "In CHOICE-01 for advanced NSCLC, exploratory testing showed an interaction between high blood tumour mutational burden and progression-free survival with toripalimab plus chemotherapy versus placebo plus chemotherapy (interaction P = 0.02)."],
    ["39715755-ctdna-fa-pfs-int", "choice01Comp", "progression-free-survival", "choice01BiomarkerInt",
      "In CHOICE-01 for advanced NSCLC, exploratory testing showed an interaction between plasma ctDNA FA-PI3K-Akt pathway alterations and progression-free survival with toripalimab plus chemotherapy versus placebo plus chemotherapy (interaction P = 0.008)."],
    ["39715755-ctdna-il7-pfs-int", "choice01Comp", "progression-free-survival", "choice01BiomarkerInt",
      "In CHOICE-01 for advanced NSCLC, exploratory testing showed an interaction between plasma ctDNA IL-7 signalling pathway alterations and progression-free survival with toripalimab plus chemotherapy versus placebo plus chemotherapy (interaction P = 0.002)."],
    ["39715755-ctdna-c3d1-resp", "choice01Comp", "objective-response", "choice01CtdnaPostRand",
      "In CHOICE-01 for advanced NSCLC, among patients who were plasma ctDNA-negative at cycle 3 day 1, clinical response was observed in 32 of 39 patients (82.1%) in the toripalimab plus chemotherapy arm and 8 of 14 patients (57.1%) in the placebo plus chemotherapy arm."],
    ["39715755-ctdna-c3d1-placebo-red", "choice01CtdnaHistology", "ctdna-detection", "choice01CtdnaHistology",
      "In CHOICE-01 for advanced NSCLC, within the placebo plus chemotherapy arm, plasma ctDNA reduction at cycle three day one occurred in 15 of 19 patients (79.0%) with squamous NSCLC and 13 of 23 patients (56.5%) with non-squamous NSCLC."],

    // ========================
    // PMID 40453056 — PETAL 10-year follow-up (41 bound, 3 unbound)
    // ========================
    ["40453056-pfs-5yr-all", "petalAll", "progression-free-survival", "petalFirstLine",
      "In PETAL for newly diagnosed aggressive non-Hodgkin lymphoma (862 patients), 5-year progression-free survival from the interim PET scan was 66.9% (95% CI 63.8 to 70.0)."],
    ["40453056-os-5yr-all", "petalAll", "overall-survival", "petalFirstLine",
      "In PETAL for newly diagnosed aggressive non-Hodgkin lymphoma (862 patients), 5-year overall survival from the interim PET scan was 75.6% (95% CI 72.7 to 78.5)."],
    ["40453056-pfs-10yr-all", "petalAll", "progression-free-survival", "petalFirstLine",
      "In PETAL for newly diagnosed aggressive non-Hodgkin lymphoma (862 patients), 10-year progression-free survival from the interim PET scan was 57.0% (95% CI 53.5 to 60.5)."],
    ["40453056-os-10yr-all", "petalAll", "overall-survival", "petalFirstLine",
      "In PETAL for newly diagnosed aggressive non-Hodgkin lymphoma (862 patients), 10-year overall survival from the interim PET scan was 66.0% (95% CI 62.7 to 69.3)."],
    ["40453056-pfs-5yr-dlbcl", "petalDlbclFirst", "progression-free-survival", "petalFirstLine",
      "In PETAL, among 623 patients with newly diagnosed diffuse large B-cell lymphoma, 5-year progression-free survival from the interim PET scan was 67.5% (95% CI 63.8 to 71.2)."],
    ["40453056-os-5yr-dlbcl", "petalDlbclFirst", "overall-survival", "petalFirstLine",
      "In PETAL, among 623 patients with newly diagnosed diffuse large B-cell lymphoma, 5-year overall survival from the interim PET scan was 75.8% (95% CI 72.5 to 79.1)."],
    ["40453056-pfs-10yr-dlbcl", "petalDlbclFirst", "progression-free-survival", "petalFirstLine",
      "In PETAL, among 623 patients with newly diagnosed diffuse large B-cell lymphoma, 10-year progression-free survival from the interim PET scan was 58.1% (95% CI 54.0 to 62.2)."],
    ["40453056-os-10yr-dlbcl", "petalDlbclFirst", "overall-survival", "petalFirstLine",
      "In PETAL, among 623 patients with newly diagnosed diffuse large B-cell lymphoma, 10-year overall survival from the interim PET scan was 65.5% (95% CI 61.4 to 69.6)."],
    ["40453056-pfs-10yr-pmbcl", "petalAll", "progression-free-survival", "petalFirstLine",
      "In PETAL, among 42 patients with primary mediastinal B-cell lymphoma, 10-year progression-free survival from the interim PET scan was 84.9% (95% CI 73.7 to 96.1)."],
    ["40453056-os-10yr-pmbcl", "petalAll", "overall-survival", "petalFirstLine",
      "In PETAL, among 42 patients with primary mediastinal B-cell lymphoma, 10-year overall survival from the interim PET scan was 92.0%."],
    ["40453056-pfs-10yr-fl3", "petalFl3", "progression-free-survival", "petalFirstLine",
      "In PETAL, among 54 patients with grade 3 follicular lymphoma, 10-year progression-free survival from the interim PET scan was 61.5% (95% CI 47.0 to 76.0)."],
    ["40453056-os-10yr-fl3", "petalFl3", "overall-survival", "petalFirstLine",
      "In PETAL, among 54 patients with grade 3 follicular lymphoma, 10-year overall survival from the interim PET scan was 79.4% (95% CI 67.8 to 91.0)."],
    ["40453056-pfs-10yr-alkpos", "petalAlkPos", "progression-free-survival", "petalFirstLine",
      "In PETAL, among 21 patients with ALK-positive anaplastic large cell lymphoma, 10-year progression-free survival from the interim PET scan was 75.9% (95% CI 57.5 to 94.3)."],
    ["40453056-os-10yr-alkpos", "petalAlkPos", "overall-survival", "petalFirstLine",
      "In PETAL, among 21 patients with ALK-positive anaplastic large cell lymphoma, 10-year overall survival from the interim PET scan was 90.5%."],
    ["40453056-pfs-10yr-alkneg", "petalAlkNeg", "progression-free-survival", "petalFirstLine",
      "In PETAL, among 55 patients with ALK-negative peripheral T-cell lymphoma, 10-year progression-free survival from the interim PET scan was 21.7% (95% CI 9.5 to 33.9)."],
    ["40453056-os-10yr-alkneg", "petalAlkNeg", "overall-survival", "petalFirstLine",
      "In PETAL, among 55 patients with ALK-negative peripheral T-cell lymphoma, 10-year overall survival from the interim PET scan was 26.0% (95% CI 12.9 to 39.1)."],
    ["40453056-relapse-all", "petalAll", "clinical-progression", "petalFirstLine",
      "In PETAL for aggressive non-Hodgkin lymphoma, 240 of 862 patients (27.8%) experienced disease progression or relapse after first-line therapy."],
    ["40453056-spm-all", "petalAll", "second-primary", "petalFirstLine",
      "In PETAL for aggressive non-Hodgkin lymphoma, 100 of 862 patients (11.6%) developed a second primary malignancy during long-term follow-up."],
    ["40453056-death-all", "petalAll", "overall-survival", "petalFirstLine",
      "In PETAL for aggressive non-Hodgkin lymphoma, 286 of 862 patients (33.2%) died from any cause during long-term follow-up."],
    ["40453056-relapse-pfs-5yr-all", "petalRelapseAll", "progression-free-survival", "petalRelapseDesc",
      "In PETAL, among 240 patients with aggressive non-Hodgkin lymphoma who relapsed or progressed after first-line therapy, 5-year progression-free survival from first relapse was 25.3% (95% CI 19.6 to 31.0)."],
    ["40453056-relapse-os-5yr-all", "petalRelapseAll", "overall-survival", "petalRelapseDesc",
      "In PETAL, among 240 patients with aggressive non-Hodgkin lymphoma who relapsed or progressed after first-line therapy, 5-year overall survival from first relapse was 33.5% (95% CI 27.4 to 39.6)."],
    ["40453056-relapse-pfs-5yr-dlbcl", "petalRelapseDlbcl", "progression-free-survival", "petalRelapseDesc",
      "In PETAL, among 158 patients with relapsed or progressed diffuse large B-cell lymphoma, 5-year progression-free survival from first relapse was 27.6% (95% CI 20.3 to 34.9)."],
    ["40453056-relapse-os-5yr-dlbcl", "petalRelapseDlbcl", "overall-survival", "petalRelapseDesc",
      "In PETAL, among 158 patients with relapsed or progressed diffuse large B-cell lymphoma, 5-year overall survival from first relapse was 33.1% (95% CI 25.5 to 40.7)."],
    ["40453056-relapse-os-5yr-alkneg", "petalRelapseAlkNeg", "overall-survival", "petalRelapseDesc",
      "In PETAL, among 31 patients with relapsed or progressed ALK-negative peripheral T-cell lymphoma, 5-year overall survival from first relapse was 9.7%."],
    ["40453056-relapse-adherence-eligible", "petalRelapseAll", "treatment-received", "petalRelapseDesc",
      "In PETAL, among 133 relapsing aggressive lymphoma patients eligible for autologous stem cell transplantation, 94 (70.7%) started protocol-recommended (R-)DHAP salvage therapy."],
    ["40453056-relapse-rdhap-to-auto", "petalRelapseAll", "treatment-received", "petalRelapseDesc",
      "In PETAL, among 94 transplant-eligible relapsing aggressive lymphoma patients who started (R-)DHAP salvage therapy, 50 (53.2%) proceeded to BEAM(-R) and autologous stem cell transplantation."],
    ["40453056-relapse-adherence-ineligible", "petalRelapseAll", "treatment-received", "petalRelapseDesc",
      "In PETAL, among 107 relapsing aggressive lymphoma patients ineligible for autologous stem cell transplantation, 16 (15.0%) received protocol-recommended (R-)ESHAP salvage therapy."],
    ["40453056-not-auto-interval-or", "petalNotAutoInterval", "treatment-received", "petalPrognostic",
      "In PETAL, among 94 relapsing aggressive lymphoma patients started on (R-)DHAP (44 not reaching transplant), each additional month between interim PET and relapse was associated with lower odds of not proceeding to autologous stem cell transplantation (Supplemental Table S4 odds ratio 0.962, 95% CI 0.931 to 0.994; P = 0.019; main text prints 0.968)."],
    ["40453056-not-auto-sex-or", "petalNotAutoSex", "treatment-received", "petalPrognostic",
      "In PETAL, among 94 relapsing aggressive lymphoma patients started on (R-)DHAP, the adjusted odds ratio for not proceeding to autologous stem cell transplantation for female versus male patients was 1.724 (95% CI 0.665 to 4.467; P = 0.262). The interval crosses no effect."],
    ["40453056-not-auto-age-or", "petalNotAutoAge", "treatment-received", "petalPrognostic",
      "In PETAL, among 94 relapsing aggressive lymphoma patients started on (R-)DHAP, the adjusted odds ratio for not proceeding to autologous stem cell transplantation for age above 60 versus 60 years or younger was 1.558 (95% CI 0.546 to 4.441; P = 0.407). The interval crosses no effect."],
    ["40453056-not-auto-type-or", "petalNotAutoType", "treatment-received", "petalPrognostic",
      "In PETAL, among 94 relapsing aggressive lymphoma patients started on (R-)DHAP, the adjusted odds ratio for not proceeding to autologous stem cell transplantation for T-cell versus B-cell lymphoma was 2.253 (95% CI 0.634 to 8.005; P = 0.209). The interval crosses no effect."],
    ["40453056-not-auto-stage-or", "petalNotAutoStage", "treatment-received", "petalPrognostic",
      "In PETAL, among 94 relapsing aggressive lymphoma patients started on (R-)DHAP, the adjusted odds ratio for not proceeding to autologous stem cell transplantation for stage II to IV (including unknown) versus stage I at relapse was 2.267 (95% CI 0.408 to 12.615; P = 0.35). The interval crosses no effect."],
    ["40453056-relapse-dlbcl-inelig-pfs-hr", "petalDlbclIneligVsElig", "progression-free-survival", "petalRelapseDlbclInelig",
      "In PETAL, among 158 patients with relapsed or progressed diffuse large B-cell lymphoma, transplant-ineligible versus transplant-eligible status was associated with a post-relapse progression-free survival hazard ratio of 1.538 (95% CI 1.069 to 2.211; P = 0.019)."],
    ["40453056-relapse-dlbcl-inelig-os-hr", "petalDlbclIneligVsElig", "overall-survival", "petalRelapseDlbclInelig",
      "In PETAL, among 158 patients with relapsed or progressed diffuse large B-cell lymphoma, transplant-ineligible versus transplant-eligible status was associated with a post-relapse overall survival hazard ratio of 1.544 (95% CI 1.059 to 2.251; P = 0.023)."],
    ["40453056-relapse-os-5yr-salvage", "petalSalvageGroups", "overall-survival", "petalSalvageNonRand",
      "In PETAL, across non-randomised salvage modalities for 224 relapsing aggressive lymphoma patients, 5-year post-relapse overall survival was 64.3% with allogeneic transplantation (28 patients), 45.5% with autologous transplantation without allogeneic transplantation (69 patients), and 22.6% with chemotherapy, immunotherapy or radiotherapy without transplantation (127 patients)."],
    ["40453056-allo-trm", "petalAlloSingle", "adverse-event", "petalAlloTrm",
      "In PETAL, among 28 relapsing aggressive lymphoma patients who underwent allogeneic stem cell transplantation, 6 patients (21.4%) died from transplantation-related complications."],
    ["40453056-mv-os-ptcl-hr", "petalMvPtcl", "overall-survival", "petalMvPrognostic",
      "In PETAL's post hoc multivariable model of post-relapse overall survival in aggressive lymphoma, ALK-negative peripheral T-cell lymphoma versus other subtypes had an adjusted hazard ratio of 1.696 (95% CI 1.083 to 2.658; P = 0.021)."],
    ["40453056-mv-os-late-relapse-hr", "petalMvLateRelapse", "overall-survival", "petalMvPrognostic",
      "In PETAL's post hoc multivariable model of post-relapse overall survival in aggressive lymphoma, relapse more than 1 year versus 1 year or less after interim PET had an adjusted hazard ratio of 0.359 (95% CI 0.244 to 0.530; P < 0.001)."],
    ["40453056-mv-os-stage-hr", "petalMvStage", "overall-survival", "petalMvPrognostic",
      "In PETAL's post hoc multivariable model of post-relapse overall survival in aggressive lymphoma, stage II to IV versus stage I at first relapse had an adjusted hazard ratio of 4.343 (95% CI 2.011 to 9.383; P < 0.001)."],
    ["40453056-mv-os-auto-hr", "petalAutoVsNoSct", "overall-survival", "petalSalvageNonRand",
      "In PETAL's post hoc multivariable model of post-relapse overall survival in aggressive lymphoma, non-randomised autologous transplantation versus non-transplant salvage had an adjusted hazard ratio of 0.505 (95% CI 0.327 to 0.780; P = 0.002)."],
    ["40453056-mv-os-allo-hr", "petalAlloVsNoSct", "overall-survival", "petalSalvageNonRand",
      "In PETAL's post hoc multivariable model of post-relapse overall survival in aggressive lymphoma, non-randomised allogeneic transplantation versus non-transplant salvage had an adjusted hazard ratio of 0.310 (95% CI 0.156 to 0.615; P < 0.001)."],
  ],
});
