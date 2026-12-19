import batch from "../paper-results-fulltext-pool536-trials-2026-12-18.json";
import { definePool, descriptiveAnalysis, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const lucyAll = {
  slice: "metastatic-tnbc",
  population: {
    cancer: "breast-cancer",
    receptorStatus: ["hr-positive-her2-negative", "triple-negative"],
    clinicalStage: ["IV"],
    phase: ["metastatic-first-line", "metastatic-later-line"],
    germlineBrca: ["pathogenic-variant"],
  },
  intervention: ["olaparib"],
  comparator: [],
  comparatorKind: "none",
} as const;

const lucyTnbc = {
  slice: "metastatic-tnbc",
  population: {
    cancer: "breast-cancer",
    receptorStatus: ["triple-negative"],
    clinicalStage: ["IV"],
    phase: ["metastatic-first-line", "metastatic-later-line"],
    germlineBrca: ["pathogenic-variant"],
  },
  intervention: ["olaparib"],
  comparator: [],
  comparatorKind: "none",
} as const;

const lucyHrpos = {
  slice: "metastatic-hrpos",
  population: {
    cancer: "breast-cancer",
    receptorStatus: ["hr-positive-her2-negative"],
    clinicalStage: ["IV"],
    phase: ["metastatic-first-line", "metastatic-later-line"],
    germlineBrca: ["pathogenic-variant"],
  },
  intervention: ["olaparib"],
  comparator: [],
  comparatorKind: "none",
} as const;

const lucyFirst = {
  ...lucyAll,
  population: { ...lucyAll.population, phase: ["metastatic-first-line"] },
} as const;

const lucyLater = {
  ...lucyAll,
  population: { ...lucyAll.population, phase: ["metastatic-later-line"] },
} as const;

const ermesBase = {
  slice: "metastatic-colorectal",
  population: {
    cancer: "colorectal",
    clinicalStage: ["IV"],
    phase: ["metastatic-first-line"],
    rasStatus: ["wild-type"],
    brafStatus: ["wild-type"],
  },
  intervention: ["folfiri", "cetuximab"],
  comparator: ["folfiri", "cetuximab"],
  comparatorKind: "active",
  regimen: "FOLFIRI plus cetuximab for eight cycles then cetuximab maintenance versus continuous FOLFIRI plus cetuximab until progression",
} as const;

const visionPop = {
  cancer: "prostate",
  prostateDiseaseState: ["mcrpc"],
  priorArpi: ["given"],
  priorTaxane: ["given"],
  psmaPet: ["positive"],
} as const;

const visionCompare = {
  slice: "metastatic-prostate",
  population: visionPop,
  intervention: ["pluvicto"],
  comparator: [],
  comparatorKind: "observation",
} as const;

const visionSingle = {
  slice: "metastatic-prostate",
  population: visionPop,
  intervention: ["pluvicto"],
  comparator: [],
  comparatorKind: "none",
} as const;

const astral2Base = {
  slice: "aml-mds-treatment",
  population: {
    cancer: "aml",
    amlSetting: ["relapsed-refractory"],
  },
  intervention: [{ kind: "strategy", id: "guadecitabine" }],
  comparator: [{ kind: "strategy", id: "preselected-conventional-care" }],
  comparatorKind: "active",
} as const;

const designs = {
  lucyAll,
  lucyTnbc,
  lucyHrpos,
  lucyFirst,
  lucyLater,
  ermes: ermesBase,
  visionCompare,
  visionSingle,
  astral2: astral2Base,
} as const satisfies Record<string, PoolDesign>;

const additions: SliceAdditions = {
  "metastatic-tnbc": {
    cohorts: [
      { id: "p536-lucy-fas", trial: "lucy", n: 255, description: "LUCY full analysis set (germline or somatic BRCA-mutated, HER2-negative metastatic breast cancer patients who received at least one dose of olaparib)" },
      { id: "p536-lucy-gbrca", trial: "lucy", n: 252, containedIn: "p536-lucy-fas", description: "LUCY germline BRCA-mutated cohort who received at least one dose of olaparib" },
      { id: "p536-lucy-gbrca-resp", trial: "lucy", n: 125, containedIn: "p536-lucy-gbrca", description: "LUCY germline BRCA-mutated patients with an investigator-assessed clinical response" },
      { id: "p536-lucy-gbrca-tnbc", trial: "lucy", n: 118, containedIn: "p536-lucy-gbrca", description: "LUCY germline BRCA-mutated triple-negative breast cancer subgroup" },
      { id: "p536-lucy-gbrca-prior-ct", trial: "lucy", n: 116, containedIn: "p536-lucy-gbrca", description: "LUCY germline BRCA-mutated patients with prior chemotherapy for metastatic breast cancer" },
      { id: "p536-lucy-gbrca-no-prior-ct", trial: "lucy", n: 136, containedIn: "p536-lucy-gbrca", description: "LUCY germline BRCA-mutated patients without prior chemotherapy for metastatic breast cancer" },
      { id: "p536-lucy-gbrca-prior-plat", trial: "lucy", n: 81, containedIn: "p536-lucy-gbrca", description: "LUCY germline BRCA-mutated patients with prior platinum-containing chemotherapy" },
      { id: "p536-lucy-gbrca-no-prior-plat", trial: "lucy", n: 171, containedIn: "p536-lucy-gbrca", description: "LUCY germline BRCA-mutated patients without prior platinum-containing chemotherapy" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "metastatic-hrpos": {
    cohorts: [
      { id: "p536-lucy-gbrca-hrpos", trial: "lucy", n: 134, containedIn: "p536-lucy-gbrca", description: "LUCY germline BRCA-mutated hormone receptor-positive, HER2-negative metastatic breast cancer subgroup" },
      { id: "p536-lucy-hrpos-cdk46-yes", trial: "lucy", n: 25, containedIn: "p536-lucy-gbrca-hrpos", description: "LUCY germline BRCA-mutated hormone receptor-positive patients with prior CDK4/6 inhibitor therapy" },
      { id: "p536-lucy-hrpos-cdk46-no", trial: "lucy", n: 109, containedIn: "p536-lucy-gbrca-hrpos", description: "LUCY germline BRCA-mutated hormone receptor-positive patients without prior CDK4/6 inhibitor therapy" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "metastatic-colorectal": {
    cohorts: [
      { id: "p536-ermes-itt", trial: "ermes", n: 606, description: "ERMES randomly assigned patients with untreated RAS and BRAF wild-type unresectable metastatic colorectal cancer" },
      { id: "p536-ermes-mitt", trial: "ermes", n: 593, containedIn: "p536-ermes-itt", description: "ERMES modified intention-to-treat population (received at least one treatment cycle)" },
      { id: "p536-ermes-mpp", trial: "ermes", n: 337, containedIn: "p536-ermes-mitt", description: "ERMES modified per-protocol population (received treatment beyond cycle eight)" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "metastatic-prostate": {
    cohorts: [
      { id: "p536-vision-safety", trial: "vision", n: 734, containedIn: "vision-itt", description: "VISION treated safety population analysed by actual treatment received" },
      { id: "p536-vision-lu-treated", trial: "vision", n: 529, containedIn: "p536-vision-safety", description: "VISION patients who received lutetium PSMA radioligand therapy plus standard care" },
      { id: "p536-vision-lu-c6", trial: "vision", n: 257, containedIn: "p536-vision-lu-treated", description: "VISION patients who started cycle six of lutetium PSMA radioligand therapy" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "aml-mds-treatment": {
    cohorts: [
      { id: "p536-astral2-itt", trial: "astral-2", n: 302, description: "ASTRAL-2 intention-to-treat population with relapsed or refractory acute myeloid leukaemia after intensive induction chemotherapy" },
      { id: "p536-astral2-safety", trial: "astral-2", n: 292, containedIn: "p536-astral2-itt", description: "ASTRAL-2 treated safety population" },
      { id: "p536-astral2-crcrh-resp", trial: "astral-2", n: 37, containedIn: "p536-astral2-itt", description: "ASTRAL-2 patients achieving complete response or complete response with partial haematologic recovery" },
      { id: "p536-astral2-age-u65", trial: "astral-2", n: 164, containedIn: "p536-astral2-itt", description: "ASTRAL-2 prespecified subgroup aged under sixty-five years" },
      { id: "p536-astral2-ecog01", trial: "astral-2", n: 247, containedIn: "p536-astral2-itt", description: "ASTRAL-2 prespecified subgroup with baseline ECOG performance status zero to one" },
      { id: "p536-astral2-refractory", trial: "astral-2", n: 117, containedIn: "p536-astral2-itt", description: "ASTRAL-2 prespecified subgroup with primary refractory acute myeloid leukaemia" },
      { id: "p536-astral2-pb-le30", trial: "astral-2", n: 178, containedIn: "p536-astral2-itt", description: "ASTRAL-2 prespecified subgroup with peripheral blood blasts at or below thirty percent" },
      { id: "p536-astral2-ge4cycles", trial: "astral-2", n: 94, containedIn: "p536-astral2-itt", description: "ASTRAL-2 post-randomisation subgroup receiving four or more treatment cycles" },
      { id: "p536-astral2-tp53", trial: "astral-2", n: 58, containedIn: "p536-astral2-itt", description: "ASTRAL-2 exploratory subgroup with TP53-mutated acute myeloid leukaemia" },
      { id: "p536-astral2-high-int", trial: "astral-2", n: 63, containedIn: "p536-astral2-itt", description: "ASTRAL-2 prespecified stratum with high-intensity preselected treatment choice" },
    ],
    bindings: [
      { result: "38231126-os-sub-age-u65", population: astral2Base.population, endpoint: "overall-survival", intervention: [...astral2Base.intervention], comparator: [...astral2Base.comparator], comparatorKind: astral2Base.comparatorKind },
      { result: "38231126-os-sub-refractory-hr", population: astral2Base.population, endpoint: "overall-survival", intervention: [...astral2Base.intervention], comparator: [...astral2Base.comparator], comparatorKind: astral2Base.comparatorKind },
      { result: "38231126-os-sub-pb30-hr", population: astral2Base.population, endpoint: "overall-survival", intervention: [...astral2Base.intervention], comparator: [...astral2Base.comparator], comparatorKind: astral2Base.comparatorKind },
    ],
    claims: [
      {
        id: "38231126-os-sub-age-u65-claim",
        kind: "rate",
        situation: astral2Base.population,
        intervention: [...astral2Base.intervention],
        comparator: [...astral2Base.comparator],
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        statement: "In ASTRAL-2, which did not improve overall survival in the whole trial population, among 164 patients aged under 65 years with relapsed or refractory AML, guadecitabine versus physician treatment choice gave an overall survival hazard ratio of 0.68 (95% CI 0.47 to 0.97).",
        evidence: [
          { result: "38231126-os-sub-age-u65", direction: "supports", inference: "randomized-subgroup", applicability: {} },
          {
            result: "38231126-os-sub-tp53",
            direction: "disputes",
            inference: "randomized-subgroup",
            applicability: {
              subgroup: "This subgroup analysis was not prespecified.",
              analysis: "This analysis was exploratory.",
            },
            overlapNote: "TP53-mutated AML. These patients also contribute to the trial comparison. The interval includes no difference.",
          },
          {
            result: "38231126-os-sub-high-int",
            direction: "disputes",
            inference: "randomized-subgroup",
            applicability: {},
            overlapNote: "Preselected high-intensity treatment choice. These patients also contribute to the trial comparison. The interval includes no difference.",
          },
        ],
      },
      {
        id: "38231126-os-sub-refractory-hr-claim",
        kind: "rate",
        situation: astral2Base.population,
        intervention: [...astral2Base.intervention],
        comparator: [...astral2Base.comparator],
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        statement: "In ASTRAL-2, which did not improve overall survival in the whole trial population, among 117 patients with primary refractory AML, guadecitabine versus physician treatment choice gave an overall survival hazard ratio of 0.58 (95% CI 0.38 to 0.89; log-rank P = 0.01).",
        evidence: [
          { result: "38231126-os-sub-refractory-hr", direction: "supports", inference: "randomized-subgroup", applicability: {} },
          {
            result: "38231126-os-sub-tp53",
            direction: "disputes",
            inference: "randomized-subgroup",
            applicability: {
              subgroup: "This subgroup analysis was not prespecified.",
              analysis: "This analysis was exploratory.",
            },
            overlapNote: "TP53-mutated AML. These patients also contribute to the trial comparison. The interval includes no difference.",
          },
          {
            result: "38231126-os-sub-high-int",
            direction: "disputes",
            inference: "randomized-subgroup",
            applicability: {},
            overlapNote: "Preselected high-intensity treatment choice. These patients also contribute to the trial comparison. The interval includes no difference.",
          },
        ],
      },
      {
        id: "38231126-os-sub-pb30-hr-claim",
        kind: "rate",
        situation: astral2Base.population,
        intervention: [...astral2Base.intervention],
        comparator: [...astral2Base.comparator],
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        statement: "In ASTRAL-2, which did not improve overall survival in the whole trial population, among 178 relapsed or refractory AML patients with peripheral blood blasts 30% or lower, guadecitabine versus physician treatment choice gave an overall survival hazard ratio of 0.65 (95% CI 0.46 to 0.92; log-rank P = 0.01).",
        evidence: [
          { result: "38231126-os-sub-pb30-hr", direction: "supports", inference: "randomized-subgroup", applicability: {} },
          {
            result: "38231126-os-sub-tp53",
            direction: "disputes",
            inference: "randomized-subgroup",
            applicability: {
              subgroup: "This subgroup analysis was not prespecified.",
              analysis: "This analysis was exploratory.",
            },
            overlapNote: "TP53-mutated AML. These patients also contribute to the trial comparison. The interval includes no difference.",
          },
          {
            result: "38231126-os-sub-high-int",
            direction: "disputes",
            inference: "randomized-subgroup",
            applicability: {},
            overlapNote: "Preselected high-intensity treatment choice. These patients also contribute to the trial comparison. The interval includes no difference.",
          },
        ],
      },
    ],
    defeaters: [
      { id: "38231126-os-sub-age-u65-claim-limit", target: { claim: "38231126-os-sub-age-u65-claim" }, basis: { result: "38231126-os-sub-age-u65" }, kind: "undercutting", status: "residual", statement: "ASTRAL-2 stopped enrolment early without multiplicity adjustment or printed interaction tests across subgroups, and complementary subgroup estimates appear only in a figure." },
      { id: "38231126-os-sub-refractory-hr-claim-limit", target: { claim: "38231126-os-sub-refractory-hr-claim" }, basis: { result: "38231126-os-sub-refractory-hr" }, kind: "undercutting", status: "residual", statement: "ASTRAL-2 stopped enrolment early without multiplicity adjustment or printed interaction tests across subgroups, and complementary subgroup estimates appear only in a figure." },
      { id: "38231126-os-sub-pb30-hr-claim-limit", target: { claim: "38231126-os-sub-pb30-hr-claim" }, basis: { result: "38231126-os-sub-pb30-hr" }, kind: "undercutting", status: "residual", statement: "ASTRAL-2 stopped enrolment early without multiplicity adjustment or printed interaction tests across subgroups, and complementary subgroup estimates appear only in a figure." },
    ],
  },
};

const limits = {
  lucyMain: "LUCY was an open-label single-arm study with investigator-assessed progression, no control group, and no median follow-up duration reported in the main paper.",
  lucySub: "LUCY was an open-label single-arm study without formal statistical comparisons across subgroups or median follow-up duration reported in the main paper.",
  lucySafety: "LUCY was a single-arm open-label study combining germline and somatic BRCA-mutated patients in the safety set without a control group.",
  ermesMpp: "The modified per-protocol set selected patients treated beyond cycle eight, reducing statistical power because roughly two-fifths left earlier; abstract and Results differ slightly on median follow-up.",
  ermesMppOs: "The modified per-protocol set selected patients treated beyond cycle eight. ERMES was not powered for overall survival, so this does not show that stopping FOLFIRI is safe for survival.",
  ermesMppSafety: "No formal hypothesis test was run for safety because the first co-primary endpoint was not met, and the analysis reflects the selected modified per-protocol population.",
  ermesInt: "This primary tumour location interaction was exploratory, unadjusted for multiple testing, and individual subgroup hazard ratios appear only in figures.",
  ermesMitt: "This modified intention-to-treat analysis excluded randomised patients who received no treatment, was not powered for overall survival, and abstract and Results print slightly different P values.",
  ermesOrr: "Overall response rates are reported without arm denominators or confidence intervals in the main text.",
  visionEa: "This exposure-adjusted analysis was post hoc, reports first-event rates without confidence intervals or hypothesis tests, and uses the treated safety set rather than all randomised patients.",
  visionCycles: "Grouping patients by cycles received uses a post-randomisation treatment count subject to survivorship and selection bias, as later cycles were given at investigator discretion to patients tolerating therapy.",
  visionOnset: "Per-cycle counts do not separate new-onset from recurring adverse events across cycles and depend on the subset remaining on therapy at each cycle.",
  visionSafety: "This safety outcome comes from the treated subset of VISION and short survival in heavily pretreated prostate cancer limits long-term toxicity assessment.",
  astral2Itt: "ASTRAL-2 stopped enrolment early for futility short of its planned sample size, reducing statistical power, and the comparator pooled heterogeneous treatment choices.",
  astral2Efs: "ASTRAL-2 stopped enrolment early, excluded physician-determined progression from event-free survival, and reports no hazard ratio or confidence interval for this endpoint.",
  astral2Sub: "ASTRAL-2 stopped enrolment early without multiplicity adjustment or printed interaction tests across subgroups, and complementary subgroup estimates appear only in a figure.",
  astral2Post: "Selecting patients who received at least four cycles is a post-randomisation subgroup subject to immortal-time and survivorship bias.",
  astral2Tp53: "Molecular subgroups were not prespecified in ASTRAL-2, sample size was small, and the interval crosses no effect.",
  astral2Safety: "Safety was analysed in the treated population rather than all randomised patients and compares guadecitabine against heterogeneous physician-chosen regimens.",
};

export const pool536 = definePool({
  pool: 536,
  results: batch,
  designs,
  additions,
  limits,
  rules: {
    kind(r, c) {
      if (r.endpointType === "safety") return "safety";
      if (c.design.comparatorKind === "none") return "rate";
      // ERMES tests its co-primary comparison in the modified per-protocol set, so that row stays an effect.
      if (descriptiveAnalysis(r) && r.analysis !== "primary" && r.analysis !== "co-primary") return "rate";
      return "effect";
    },
    inference(r, c) {
      if (c.design.comparatorKind === "none") return "single-arm";
      if (r.endpointType === "safety") return "rate-description";
      if (r.subgroup && r.subgroup.formedAt === "after-randomization") return "observational-comparison";
      if (r.subgroup) return "randomized-subgroup";
      return "randomized-comparison";
    },
    uncontrolled: {
      when: (_r, c) => c.design.comparatorKind === "none",
      note: "This estimate comes from a single-arm cohort without a concurrent comparator group.",
    },
    applicability(r) {
      const notes: Record<string, string> = {};
      if (r.subgroup && r.subgroup.prespecified !== true && r.groupBasis !== "single-group") {
        notes.subgroup = "This subgroup analysis was not prespecified.";
      }
      if (r.analysis === "exploratory" || r.analysis === "post-hoc") {
        notes.analysis = r.analysis === "post-hoc" ? "This analysis was post hoc." : "This analysis was exploratory.";
      }
      if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
        notes.imprecise = "The confidence interval crosses no effect.";
      }
      return notes;
    },
  },
  readings: [
    // LUCY (38112922)
    ["38112922-pfs-gbrca", "lucyAll", "progression-free-survival", "lucyMain", "In LUCY, among 252 patients with germline BRCA-mutated, HER2-negative metastatic breast cancer receiving olaparib, median progression-free survival was 8.18 months (95% CI 6.97 to 9.17; 207 events)."],
    ["38112922-os-gbrca", "lucyAll", "overall-survival", "lucyMain", "In LUCY, among 252 patients with germline BRCA-mutated, HER2-negative metastatic breast cancer receiving olaparib, median overall survival was 24.94 months (95% CI 21.06 to 28.91; 140 events)."],
    ["38112922-pfs-hrpos", "lucyHrpos", "progression-free-survival", "lucySub", "In LUCY, among 134 patients with germline BRCA-mutated, HR-positive metastatic breast cancer receiving olaparib, median progression-free survival was 8.38 months (95% CI 7.92 to 10.55)."],
    ["38112922-os-hrpos", "lucyHrpos", "overall-survival", "lucySub", "In LUCY, among 134 patients with germline BRCA-mutated, HR-positive metastatic breast cancer receiving olaparib, median overall survival was 27.43 months (95% CI 22.74 to 33.45)."],
    ["38112922-pfs-tnbc", "lucyTnbc", "progression-free-survival", "lucySub", "In LUCY, among 118 patients with germline BRCA-mutated metastatic triple-negative breast cancer receiving olaparib, median progression-free survival was 6.87 months (95% CI 5.52 to 9.17)."],
    ["38112922-os-tnbc", "lucyTnbc", "overall-survival", "lucySub", "In LUCY, among 118 patients with germline BRCA-mutated metastatic triple-negative breast cancer receiving olaparib, median overall survival was 21.06 months (95% CI 17.05 to 27.30)."],
    ["38112922-pfs-prior-ct-yes", "lucyLater", "progression-free-survival", "lucySub", "In LUCY, among 116 germline BRCA-mutated patients with prior chemotherapy for metastatic breast cancer receiving olaparib, median progression-free survival was 7.59 months (95% CI 5.88 to 9.07)."],
    ["38112922-os-prior-ct-yes", "lucyLater", "overall-survival", "lucySub", "In LUCY, among 116 germline BRCA-mutated patients with prior chemotherapy for metastatic breast cancer receiving olaparib, median overall survival was 22.74 months (95% CI 18.04 to 27.20)."],
    ["38112922-pfs-prior-ct-no", "lucyFirst", "progression-free-survival", "lucySub", "In LUCY, among 136 germline BRCA-mutated patients without prior chemotherapy for metastatic breast cancer receiving olaparib, median progression-free survival was 8.38 months (95% CI 7.20 to 10.28)."],
    ["38112922-os-prior-ct-no", "lucyFirst", "overall-survival", "lucySub", "In LUCY, among 136 germline BRCA-mutated patients without prior chemotherapy for metastatic breast cancer receiving olaparib, median overall survival was 27.43 months (95% CI 21.36 to 37.42)."],
    ["38112922-pfs-prior-plat-yes", "lucyAll", "progression-free-survival", "lucySub", "In LUCY, among 81 germline BRCA-mutated metastatic breast cancer patients with prior platinum chemotherapy receiving olaparib, median progression-free survival was 6.54 months (95% CI 4.93 to 8.38)."],
    ["38112922-os-prior-plat-yes", "lucyAll", "overall-survival", "lucySub", "In LUCY, among 81 germline BRCA-mutated metastatic breast cancer patients with prior platinum chemotherapy receiving olaparib, median overall survival was 17.28 months (95% CI 13.50 to 23.98)."],
    ["38112922-pfs-prior-plat-no", "lucyAll", "progression-free-survival", "lucySub", "In LUCY, among 171 germline BRCA-mutated metastatic breast cancer patients without prior platinum chemotherapy receiving olaparib, median progression-free survival was 9.07 months (95% CI 7.59 to 10.28)."],
    ["38112922-os-prior-plat-no", "lucyAll", "overall-survival", "lucySub", "In LUCY, among 171 germline BRCA-mutated metastatic breast cancer patients without prior platinum chemotherapy receiving olaparib, median overall survival was 27.43 months (95% CI 23.52 to 33.45)."],
    ["38112922-pfs-cdk46-yes", "lucyHrpos", "progression-free-survival", "lucySub", "In LUCY, among 25 germline BRCA-mutated, HR-positive metastatic breast cancer patients with prior CDK4/6 inhibitor therapy receiving olaparib, median progression-free survival was 9.13 months (95% CI 6.90 to 14.46)."],
    ["38112922-pfs-cdk46-no", "lucyHrpos", "progression-free-survival", "lucySub", "In LUCY, among 109 germline BRCA-mutated, HR-positive metastatic breast cancer patients without prior CDK4/6 inhibitor therapy receiving olaparib, median progression-free survival was 8.38 months (95% CI 7.59 to 10.28)."],
    ["38112922-teae-any", "lucyAll", "adverse-event", "lucySafety", "In LUCY, among 255 treated patients with BRCA-mutated metastatic breast cancer receiving olaparib, 246 (96.5%) experienced a treatment-emergent adverse event."],
    ["38112922-teae-g3", "lucyAll", "adverse-event", "lucySafety", "In LUCY, among 255 treated patients with BRCA-mutated metastatic breast cancer receiving olaparib, 71 (27.8%) experienced a grade 3 or higher treatment-emergent adverse event."],
    ["38112922-teae-serious", "lucyAll", "adverse-event", "lucySafety", "In LUCY, among 255 treated patients with BRCA-mutated metastatic breast cancer receiving olaparib, 33 (12.9%) experienced a serious treatment-emergent adverse event."],
    ["38112922-teae-g3-anemia", "lucyAll", "adverse-event", "lucySafety", "In LUCY, among 255 treated patients with BRCA-mutated metastatic breast cancer receiving olaparib, 34 (13.3%) experienced grade 3 or higher anaemia."],
    ["38112922-teae-g3-neutropenia", "lucyAll", "adverse-event", "lucySafety", "In LUCY, among 255 treated patients with BRCA-mutated metastatic breast cancer receiving olaparib, 16 (6.3%) experienced grade 3 or higher neutropenia."],
    ["38112922-dose-mod-teae", "lucyAll", "adverse-event", "lucySafety", "In LUCY, among 255 treated patients with BRCA-mutated metastatic breast cancer receiving olaparib, 111 (43.5%) required a dose modification due to a treatment-emergent adverse event."],
    ["38112922-discont-teae", "lucyAll", "treatment-discontinuation", "lucySafety", "In LUCY, among 255 treated patients with BRCA-mutated metastatic breast cancer receiving olaparib, 16 (6.3%) discontinued study treatment due to a treatment-emergent adverse event."],

    // ERMES (38181312)
    ["38181312-pfs-mpp-hr", "ermes", "progression-free-survival", "ermesMpp", "In ERMES, among 337 patients with RAS and BRAF wild-type metastatic colorectal cancer in the modified per-protocol set, cetuximab maintenance after induction versus continuous FOLFIRI plus cetuximab did not meet non-inferiority for progression-free survival (hazard ratio 1.3, 95% CI 1.03 to 1.64; non-inferiority P = 0.43 against margin 1.33)."],
    ["38181312-pfs-mpp-median", "ermes", "progression-free-survival", "ermesMpp", "In ERMES, in the modified per-protocol population of RAS and BRAF wild-type metastatic colorectal cancer, median progression-free survival was 10.0 months with cetuximab maintenance (n = 183) versus 12.2 months with continuous FOLFIRI plus cetuximab (n = 154)."],
    ["38181312-pfs-mpp-sidedness-int", "ermes", "progression-free-survival", "ermesInt", "In ERMES, among 337 modified per-protocol patients with RAS and BRAF wild-type metastatic colorectal cancer, an exploratory test of interaction between primary tumour location and maintenance strategy for progression-free survival gave P = 0.04, with greater benefit from continuing FOLFIRI plus cetuximab in right-sided tumours. Continuing did better in every subgroup."],
    ["38181312-ae-g34-maint", "ermes", "adverse-event", "ermesMppSafety", "In ERMES, during the maintenance period in RAS and BRAF wild-type metastatic colorectal cancer, grade 3 to 4 adverse events occurred in 20.2% with cetuximab maintenance (n = 183) versus 35.1% with continuous FOLFIRI plus cetuximab (n = 154)."],
    ["38181312-ae-g34-whole", "ermes", "adverse-event", "ermesMppSafety", "In ERMES, during the entire treatment period in RAS and BRAF wild-type metastatic colorectal cancer, grade 3 to 4 adverse events occurred in 50.3% with cetuximab maintenance (n = 183) versus 52.0% with continuous FOLFIRI plus cetuximab (n = 154)."],
    ["38181312-orr-whole", "ermes", "objective-response", "ermesOrr", "In ERMES, in untreated RAS and BRAF wild-type metastatic colorectal cancer, overall response rate across the whole treatment period was 71.6% with cetuximab maintenance versus 67.5% with continuous FOLFIRI plus cetuximab, with no statistically significant difference."],
    ["38181312-os-mpp-hr", "ermes", "overall-survival", "ermesMppOs", "In ERMES, among 337 modified per-protocol patients with RAS and BRAF wild-type metastatic colorectal cancer, cetuximab maintenance versus continuous FOLFIRI plus cetuximab gave an overall survival hazard ratio of 0.79 (95% CI 0.59 to 1.06; P = 0.119)."],
    ["38181312-os-mpp-median", "ermes", "overall-survival", "ermesMppOs", "In ERMES, in the modified per-protocol population of RAS and BRAF wild-type metastatic colorectal cancer, median overall survival was 35.7 months (95% CI 30.62 to 40.16) with cetuximab maintenance (n = 183) versus 30.7 months (95% CI 25.26 to 34.63) with continuous FOLFIRI plus cetuximab (n = 154)."],
    ["38181312-pfs-mitt-hr", "ermes", "progression-free-survival", "ermesMitt", "In ERMES, among 593 modified intention-to-treat patients with RAS and BRAF wild-type metastatic colorectal cancer, cetuximab maintenance versus continuous FOLFIRI plus cetuximab gave a progression-free survival hazard ratio of 1.1 (95% CI 0.92 to 1.31; Results P = 0.305)."],
    ["38181312-pfs-mitt-median", "ermes", "progression-free-survival", "ermesMitt", "In ERMES, in the modified intention-to-treat population of RAS and BRAF wild-type metastatic colorectal cancer, median progression-free survival was 9 months with cetuximab maintenance (n = 297) versus 10.7 months with continuous FOLFIRI plus cetuximab (n = 296)."],
    ["38181312-os-mitt-hr", "ermes", "overall-survival", "ermesMitt", "In ERMES, among 593 modified intention-to-treat patients with RAS and BRAF wild-type metastatic colorectal cancer, cetuximab maintenance versus continuous FOLFIRI plus cetuximab gave an overall survival hazard ratio of 0.89 (95% CI 0.71 to 1.10; Results P = 0.3)."],
    ["38181312-os-mitt-median", "ermes", "overall-survival", "ermesMitt", "In ERMES, in the modified intention-to-treat population of RAS and BRAF wild-type metastatic colorectal cancer, median overall survival was 31.0 months (95% CI 27.33 to 35.49) with cetuximab maintenance (n = 297) versus 25.2 months (95% CI 22.03 to 32.96) with continuous FOLFIRI plus cetuximab (n = 296)."],

    // VISION safety (38185538)
    ["38185538-ea-any-teae", "visionCompare", "adverse-event", "visionEa", "In VISION, in PSMA-positive metastatic castration-resistant prostate cancer, exposure-adjusted any-grade treatment-emergent adverse event incidence per 100 patient-treatment years was 1415.7 (519 patients, N = 529) with lutetium PSMA therapy plus standard care versus 1137.0 (170 patients, N = 205) with standard care alone."],
    ["38185538-ea-g3-teae", "visionCompare", "adverse-event", "visionEa", "In VISION, in PSMA-positive metastatic castration-resistant prostate cancer, exposure-adjusted grade 3 or higher treatment-emergent adverse event incidence per 100 patient-treatment years was 91.1 (279 patients, N = 529) with lutetium PSMA therapy plus standard care versus 135.1 (78 patients, N = 205) with standard care alone."],
    ["38185538-ea-dry-mouth", "visionCompare", "adverse-event", "visionEa", "In VISION, in PSMA-positive metastatic castration-resistant prostate cancer, exposure-adjusted any-grade dry mouth incidence per 100 patient-treatment years remained higher with lutetium PSMA therapy plus standard care (75.1; 205 patients, N = 529) than with standard care alone (1.4; 1 patient, N = 205)."],
    ["38185538-ea-thrombocytopenia-g3", "visionCompare", "adverse-event", "visionEa", "In VISION, in PSMA-positive metastatic castration-resistant prostate cancer, exposure-adjusted grade 3 or higher thrombocytopenia incidence per 100 patient-treatment years was 10.0 (42 patients, N = 529) with lutetium PSMA therapy plus standard care versus 2.8 (2 patients, N = 205) with standard care alone."],
    ["38185538-ea-anemia-g3", "visionCompare", "adverse-event", "visionEa", "In VISION, in PSMA-positive metastatic castration-resistant prostate cancer, exposure-adjusted grade 3 or higher anaemia incidence per 100 patient-treatment years was 16.7 (68 patients, N = 529) with lutetium PSMA therapy plus standard care versus 14.0 (10 patients, N = 205) with standard care alone."],
    ["38185538-ea-aki-g3", "visionCompare", "adverse-event", "visionEa", "In VISION, in PSMA-positive metastatic castration-resistant prostate cancer, exposure-adjusted grade 3 or higher acute kidney injury incidence per 100 patient-treatment years was 3.8 (16 patients, N = 529) with lutetium PSMA therapy plus standard care versus 6.9 (5 patients, N = 205) with standard care alone."],
    ["38185538-cycles-any-teae", "visionSingle", "adverse-event", "visionCycles", "In VISION, among patients receiving lutetium PSMA therapy plus standard care for mCRPC, any-grade treatment-emergent adverse events occurred in 234 of 240 (98%) receiving 1 to 4 cycles and 285 of 289 (99%) receiving 5 to 6 cycles."],
    ["38185538-cycles-g3-teae", "visionSingle", "adverse-event", "visionCycles", "In VISION, among patients receiving lutetium PSMA therapy plus standard care for mCRPC, grade 3 or higher treatment-emergent adverse events occurred in 145 of 240 (60%) receiving 1 to 4 cycles and 134 of 289 (46%) receiving 5 to 6 cycles. People who stopped early are in the first group, so this does not show that more cycles cause fewer events."],
    ["38185538-cycles-serious-teae", "visionSingle", "adverse-event", "visionCycles", "In VISION, among patients receiving lutetium PSMA therapy plus standard care for mCRPC, serious treatment-emergent adverse events occurred in 100 of 240 (42%) receiving 1 to 4 cycles and 92 of 289 (32%) receiving 5 to 6 cycles. People who stopped early are in the first group, so this does not show that more cycles cause fewer events."],
    ["38185538-cycles-any-trae", "visionSingle", "adverse-event", "visionCycles", "In VISION, among patients receiving lutetium PSMA therapy plus standard care for mCRPC, any-grade treatment-related adverse events occurred in 205 of 240 (85%) receiving 1 to 4 cycles and 246 of 289 (85%) receiving 5 to 6 cycles."],
    ["38185538-cycles-g3-trae", "visionSingle", "adverse-event", "visionCycles", "In VISION, among patients receiving lutetium PSMA therapy plus standard care for mCRPC, grade 3 or higher treatment-related adverse events occurred in 88 of 240 (37%) receiving 1 to 4 cycles and 62 of 289 (printed as 22%) receiving 5 to 6 cycles. People who stopped early are in the first group, so this does not show that more cycles cause fewer events."],
    ["38185538-cycles-serious-trae", "visionSingle", "adverse-event", "visionCycles", "In VISION, among patients receiving lutetium PSMA therapy plus standard care for mCRPC, serious treatment-related adverse events occurred in 33 of 240 (14%) receiving 1 to 4 cycles and 16 of 289 (6%) receiving 5 to 6 cycles. People who stopped early are in the first group, so this does not show that more cycles cause fewer events."],
    ["38185538-cycle-onset-any-teae", "visionSingle", "adverse-event", "visionOnset", "In VISION, in the lutetium PSMA plus standard care arm for mCRPC, any-grade treatment-emergent adverse events occurred in 438 of 529 (83%) in cycle 1 and 121 of 257 (47%) in cycle 6, counting only patients who started each cycle."],
    ["38185538-cycle-onset-g3-teae", "visionSingle", "adverse-event", "visionOnset", "In VISION, in the lutetium PSMA plus standard care arm for mCRPC, grade 3 or higher treatment-emergent adverse events occurred in 90 of 529 (17%) in cycle 1 and 31 of 257 (12%) in cycle 6, counting only patients who started each cycle."],
    ["38185538-dose-reductions", "visionSingle", "adverse-event", "visionSafety", "In VISION, among 529 patients receiving lutetium PSMA therapy plus standard care for mCRPC, 30 (5.7%) had dose reductions owing to treatment-emergent adverse events."],
    ["38185538-late-renal-c6", "visionSingle", "adverse-event", "visionSafety", "In VISION, among 257 patients who started cycle 6 of lutetium PSMA therapy for mCRPC, late renal toxicity occurred in 7 (2.7%), including 3 (1.2%) considered treatment-related."],
    ["38185538-spm-crude", "visionCompare", "second-primary", "visionSafety", "In VISION, in PSMA-positive mCRPC, second primary malignancies were reported in 11 of 529 patients in the lutetium PSMA arm and 2 of 205 patients in the control arm."],
    ["38185538-spm-24wk", "visionCompare", "second-primary", "visionSafety", "In VISION, in PSMA-positive mCRPC, the estimated 24-week cumulative probability of a second primary malignancy was 2.0% (95% CI 1.1 to 3.7%) in the lutetium PSMA arm (n = 529) and 4.6% (95% CI 1.2 to 17.2%) in the control arm (n = 205)."],

    // ASTRAL-2 (38231126)
    ["38231126-os-itt-hr", "astral2", "overall-survival", "astral2Itt", "In ASTRAL-2, among 302 patients with relapsed or refractory AML after intensive chemotherapy, guadecitabine versus physician treatment choice did not improve overall survival (hazard ratio 0.88, 95% CI 0.67 to 1.14; log-rank P = 0.33)."],
    ["38231126-os-itt-median", "astral2", "overall-survival", "astral2Itt", "In ASTRAL-2, in relapsed or refractory AML after intensive chemotherapy, median overall survival was 6.4 months with guadecitabine (n = 148) versus 5.4 months with physician treatment choice (n = 154)."],
    ["38231126-os-12m", "astral2", "overall-survival", "astral2Itt", "In ASTRAL-2, in relapsed or refractory AML after intensive chemotherapy, estimated 12-month survival was 32% with guadecitabine (n = 148) versus 26% with physician treatment choice (n = 154)."],
    ["38231126-os-24m", "astral2", "overall-survival", "astral2Itt", "In ASTRAL-2, in relapsed or refractory AML after intensive chemotherapy, estimated 24-month survival was 19% with guadecitabine (n = 148) versus 10% with physician treatment choice (n = 154)."],
    ["38231126-efs-itt-median", "astral2", "event-free-survival", "astral2Efs", "In ASTRAL-2, in relapsed or refractory AML after intensive chemotherapy, median event-free survival was 3.0 months with guadecitabine (n = 148) versus 2.4 months with physician treatment choice (n = 154), with no significant difference."],
    ["38231126-cr-itt", "astral2", "complete-response", "astral2Itt", "In ASTRAL-2, in relapsed or refractory AML after intensive chemotherapy, complete response occurred in 19 of 148 (13%) patients with guadecitabine versus 11 of 154 (7%) with physician treatment choice (P = 0.051)."],
    ["38231126-hct-itt", "astral2", "treatment-received", "astral2Itt", "In ASTRAL-2, in relapsed or refractory AML after intensive chemotherapy, haematopoietic cell transplantation was performed in 18% with guadecitabine (n = 148) versus 16% with physician treatment choice (n = 154)."],
    ["38231126-os-sub-ecog01", "astral2", "overall-survival", "astral2Sub", "In ASTRAL-2, which did not improve overall survival in the whole trial population, among 247 patients with ECOG performance status 0 to 1 and relapsed or refractory AML, guadecitabine versus physician treatment choice gave an overall survival hazard ratio of 0.76 (95% CI 0.57 to 1.00)."],
    ["38231126-os-sub-refractory-median", "astral2", "overall-survival", "astral2Sub", "In ASTRAL-2, which did not improve overall survival in the whole trial population, among 117 patients with primary refractory AML, median overall survival was 10.5 months with guadecitabine (n = 66) versus 4.6 months with physician treatment choice (n = 51)."],
    ["38231126-os-sub-pb30-median", "astral2", "overall-survival", "astral2Sub", "In ASTRAL-2, which did not improve overall survival in the whole trial population, among 178 relapsed or refractory AML patients with peripheral blood blasts 30% or lower, median overall survival was 9.2 months with guadecitabine (n = 87) versus 6.2 months with physician treatment choice (n = 91)."],
    ["38231126-os-sub-ge4cycles", "astral2", "overall-survival", "astral2Post", "In ASTRAL-2, among 94 relapsed or refractory AML patients who received at least 4 cycles, guadecitabine versus physician treatment choice gave an overall survival hazard ratio of 0.59 (95% CI 0.36 to 0.95)."],
    ["38231126-os-sub-tp53", "astral2", "overall-survival", "astral2Tp53", "In ASTRAL-2, among 58 patients with TP53-mutated relapsed or refractory AML, guadecitabine versus physician treatment choice showed no significant difference in overall survival (hazard ratio 0.85, 95% CI 0.48 to 1.49)."],
    ["38231126-os-sub-high-int", "astral2", "overall-survival", "astral2Sub", "In ASTRAL-2, among 63 relapsed or refractory AML patients in the high-intensity preselected treatment choice stratum, guadecitabine versus high-intensity therapy gave an overall survival hazard ratio of 1.10 (95% CI 0.63 to 1.95)."],
    ["38231126-ae-any", "astral2", "adverse-event", "astral2Safety", "In ASTRAL-2, among treated patients with relapsed or refractory AML, any adverse event occurred in 140 of 145 (97%) on guadecitabine and 143 of 147 (97%) on physician treatment choice."],
    ["38231126-ae-g3", "astral2", "adverse-event", "astral2Safety", "In ASTRAL-2, among treated patients with relapsed or refractory AML, grade 3 or higher adverse events occurred in 129 of 145 (89%) on guadecitabine and 124 of 147 (84%) on physician treatment choice."],
    ["38231126-ae-g3-neutropenia", "astral2", "adverse-event", "astral2Safety", "In ASTRAL-2, among treated patients with relapsed or refractory AML, grade 3 or higher neutropenia was significantly higher with guadecitabine (32%, n = 145) than with physician treatment choice (17%, n = 147; P < 0.01)."],
    ["38231126-ae-g3-fn", "astral2", "adverse-event", "astral2Safety", "In ASTRAL-2, among treated patients with relapsed or refractory AML, grade 3 or higher febrile neutropenia occurred in 56 of 145 (39%) on guadecitabine and 56 of 147 (38%) on physician treatment choice."],
  ],
});
