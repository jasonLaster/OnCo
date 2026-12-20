import batch from "../paper-results-fulltext-pool603-clinical-2026-12.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const obs = (id: string) => ({ kind: "observation", id }) as const;
const strat = (id: string) => ({ kind: "strategy", id }) as const;

const tnbcPop = { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["neoadjuvant"] } as const;
const bcsPop = { cancer: "breast-cancer", clinicalStage: ["I", "II", "III"], phase: ["neoadjuvant"], breastProcedure: ["conservation"] } as const;
const solidPop = { cancer: "metastatic-cancer", disease: ["solid-tumours"] } as const;

const additions = {
  "tnbc-residual": {
    cohorts: [
      { id: "p603-mezzanotte-all", n: 415, description: "Mezzanotte-Sharpe seven-centre real-world early TNBC cohort treated with neoadjuvant pembrolizumab and chemotherapy" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "breast-surgery": {
    cohorts: [
      { id: "p603-masanam-all", n: 1515, description: "Masanam institutional stage I to III breast cancer cohort undergoing breast-conserving surgery after neoadjuvant systemic therapy" },
      { id: "p603-masanam-mibc", n: 73, description: "Masanam multiple ipsilateral breast cancer cohort", containedIn: "p603-masanam-all" },
      { id: "p603-masanam-unifocal", n: 1442, description: "Masanam unifocal breast cancer cohort", containedIn: "p603-masanam-all" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "cup-treatment": {
    cohorts: [
      { id: "p603-wu-screened", n: 2673, description: "Wu Zhejiang University ICI-treated screening cohort" },
      { id: "p603-wu-cip", n: 106, description: "Wu lung cancer patients diagnosed with checkpoint inhibitor pneumonitis", containedIn: "p603-wu-screened" },
      { id: "p603-wu-rechallenge", n: 30, description: "Wu CIP patients who resumed ICI therapy after corticosteroid discontinuation", containedIn: "p603-wu-cip" },
      { id: "p603-karayama-all", n: 56, description: "Karayama jRCT1041190029 follow-up cohort with grade 2 or higher immune-related pneumonitis treated with oral prednisolone" },
      { id: "p603-karayama-relapse", n: 22, description: "Karayama patients who developed immune-related pneumonitis relapse", containedIn: "p603-karayama-all" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

const designs = {
  tnbcPembro: {
    slice: "tnbc-residual",
    population: tnbcPop,
    intervention: ["pembrolizumab", strat("chemotherapy")],
    comparator: [],
    comparatorKind: "none",
  },
  tnbcObese: {
    slice: "tnbc-residual",
    population: tnbcPop,
    intervention: [obs("obese-bmi")],
    comparator: [obs("normal-weight-bmi")],
    comparatorKind: "observation",
  },
  tnbcRace: {
    slice: "tnbc-residual",
    population: tnbcPop,
    intervention: [obs("white-patients")],
    comparator: [obs("black-patients")],
    comparatorKind: "observation",
  },
  tnbcIrae: {
    slice: "tnbc-residual",
    population: tnbcPop,
    intervention: [obs("suspected-irae-or-multifactorial-ae")],
    comparator: [obs("no-suspected-irae")],
    comparatorKind: "observation",
  },
  wuCipAll: {
    slice: "cup-treatment",
    population: solidPop,
    intervention: [obs("checkpoint-inhibitor-pneumonitis")],
    comparator: [],
    comparatorKind: "none",
  },
  wuRechallenge: {
    slice: "cup-treatment",
    population: solidPop,
    intervention: [strat("ici-rechallenge")],
    comparator: [],
    comparatorKind: "none",
  },
  wuNonPermVsPerm: {
    slice: "cup-treatment",
    population: solidPop,
    intervention: [strat("non-permanent-ici-discontinuation")],
    comparator: [strat("permanent-ici-discontinuation")],
    comparatorKind: "observation",
  },
  wuRechalVsPerm: {
    slice: "cup-treatment",
    population: solidPop,
    intervention: [strat("ici-rechallenge")],
    comparator: [strat("permanent-ici-discontinuation")],
    comparatorKind: "observation",
  },
  wuRecurVsNoRecur: {
    slice: "cup-treatment",
    population: solidPop,
    intervention: [obs("recurrent-cip-after-rechallenge")],
    comparator: [obs("no-recurrent-cip-after-rechallenge")],
    comparatorKind: "observation",
  },
  masanamMibc: {
    slice: "breast-surgery",
    population: bcsPop,
    intervention: [obs("multiple-ipsilateral-breast-cancer")],
    comparator: [obs("unifocal-breast-cancer")],
    comparatorKind: "observation",
  },
  karayamaPred: {
    slice: "cup-treatment",
    population: solidPop,
    intervention: [strat("six-week-oral-prednisolone-taper")],
    comparator: [],
    comparatorKind: "none",
  },
  karayamaOp: {
    slice: "cup-treatment",
    population: solidPop,
    intervention: [obs("organising-pneumonia-pattern")],
    comparator: [obs("other-radiographic-patterns")],
    comparatorKind: "observation",
  },
  karayamaOnset: {
    slice: "cup-treatment",
    population: solidPop,
    intervention: [obs("late-irp-onset")],
    comparator: [obs("earlier-irp-onset")],
    comparatorKind: "observation",
  },
  karayamaMp: {
    slice: "cup-treatment",
    population: solidPop,
    intervention: [strat("prior-intravenous-methylprednisolone")],
    comparator: [strat("no-prior-intravenous-methylprednisolone")],
    comparatorKind: "observation",
  },
} as const satisfies Record<string, PoolDesign>;

// 40613977-deaths (raw mortality count without time origin) and 41484823-reexcision
// (surgical margin re-excision rate) have no exact matching endpoint and remain unbound.
export const pool603 = definePool({
  pool: 603,
  results: batch,
  additions,
  designs,
  limits: {
    mezzanotte: "This retrospective multi-centre chart review had no control arm, excluded patients without surgical pathology, did not capture dose reductions or outside hospitalisations, and had incomplete adjuvant follow-up.",
    mezzanotteSubgroup: "This unadjusted subgroup comparison from a retrospective chart review was exploratory, with no control for confounding or multiple testing.",
    wuRate: "This single-centre retrospective cohort pooled non-small-cell and small-cell lung cancer across stages without a prospective rechallenge protocol.",
    wuSurvival: "This retrospective survival comparison is subject to selection and immortal-time bias because patients had to survive and recover before continuing or restarting immunotherapy, and the paper mislabelled log-rank chi-square statistics as hazard ratios without confidence intervals.",
    wuRecur: "This exploratory comparison within a small rechallenged subgroup had no confidence intervals or adjustment for confounding.",
    masanam: "This single-institution retrospective cohort had a small multiple ipsilateral breast cancer group, fewer than three years of median follow-up, and non-randomised surgical selection.",
    masanamDr: "This single-institution retrospective cohort had a small multiple ipsilateral breast cancer group and non-randomised surgical selection; the printed P value for overall distant recurrence incidence in the table did not reproduce from the reported counts and was omitted.",
    karayamaRate: "This follow-up analysis of a small single-arm Japanese phase II study pooled multiple tumour types and relied on physician-discretion chest imaging after initial protocol scans.",
    karayamaRisk: "This small competing-risks cohort had limited relapse events, pooled multiple tumour types, and could not rule out residual confounding; results text and table printed different univariate P values for the organising pneumonia pattern.",
  },
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: r =>
      r.groupBasis === "single-group" ? "observational-rate" :
      r.groupBasis === "received-treatment" ? "observational-comparison" :
      "prognostic-association",
    uncontrolled: { when: () => true, note: "These are observational, non-randomised data." },
  },
  readings: [
    ["40613977-pcr", "tnbcPembro", "pathologic-complete-response", "mezzanotte",
      "In the Mezzanotte-Sharpe seven-centre cohort of 415 patients with early or locally advanced triple-negative breast cancer treated with neoadjuvant pembrolizumab and chemotherapy, 52% achieved a pathological complete response."],
    ["40613977-ae-any", "tnbcPembro", "adverse-event", "mezzanotte",
      "In the Mezzanotte-Sharpe seven-centre cohort of 415 patients with early or locally advanced triple-negative breast cancer treated with neoadjuvant pembrolizumab and chemotherapy, 88% experienced an adverse event."],
    ["40613977-ae-g3plus", "tnbcPembro", "adverse-event", "mezzanotte",
      "In the Mezzanotte-Sharpe seven-centre cohort of 415 patients with early or locally advanced triple-negative breast cancer treated with neoadjuvant pembrolizumab and chemotherapy, 38% experienced a grade 3 or greater adverse event."],
    ["40613977-myelo-g3plus", "tnbcPembro", "adverse-event", "mezzanotte",
      "In the Mezzanotte-Sharpe seven-centre cohort of 415 patients with early or locally advanced triple-negative breast cancer treated with neoadjuvant pembrolizumab and chemotherapy, 28% experienced grade 3 or greater myelosuppression."],
    ["40613977-irae-any", "tnbcPembro", "adverse-event", "mezzanotte",
      "In the Mezzanotte-Sharpe seven-centre cohort of 415 patients with early or locally advanced triple-negative breast cancer treated with neoadjuvant pembrolizumab and chemotherapy, 253 of 415 patients (61%) experienced a suspected immune-related or multifactorial adverse event."],
    ["40613977-pembro-stop", "tnbcPembro", "treatment-discontinuation", "mezzanotte",
      "In the Mezzanotte-Sharpe seven-centre cohort of 415 patients with early or locally advanced triple-negative breast cancer treated with neoadjuvant pembrolizumab and chemotherapy, 31% had pembrolizumab stopped early."],
    ["40613977-adj-pembro-ae", "tnbcPembro", "treatment-discontinuation", "mezzanotte",
      "In the Mezzanotte-Sharpe seven-centre cohort of 415 patients with early or locally advanced triple-negative breast cancer treated with neoadjuvant pembrolizumab and chemotherapy, 67 of 415 patients (16%) did not receive adjuvant pembrolizumab due to a documented adverse event."],
    ["40613977-hosp", "tnbcPembro", "adverse-event", "mezzanotte",
      "In the Mezzanotte-Sharpe seven-centre cohort of 415 patients with early or locally advanced triple-negative breast cancer treated with neoadjuvant pembrolizumab and chemotherapy, the hospitalisation rate was 26%."],
    ["40613977-hosp-obese", "tnbcObese", "adverse-event", "mezzanotteSubgroup",
      "In the Mezzanotte-Sharpe triple-negative breast cancer cohort treated with neoadjuvant pembrolizumab and chemotherapy, hospitalisation occurred in 32% of obese patients versus 18.5% of normal-weight patients (estimated difference 0.135, 95% CI 0.027 to 0.239, P = 0.014)."],
    ["40613977-ae-g3-race", "tnbcRace", "adverse-event", "mezzanotteSubgroup",
      "In the Mezzanotte-Sharpe triple-negative breast cancer cohort treated with neoadjuvant pembrolizumab and chemotherapy, grade 3 or greater adverse events occurred in 44.5% of White patients versus 32.6% of Black patients (P = 0.053; the difference was not statistically significant)."],
    ["40613977-pcr-irae", "tnbcIrae", "pathologic-complete-response", "mezzanotteSubgroup",
      "In the Mezzanotte-Sharpe triple-negative breast cancer cohort treated with neoadjuvant pembrolizumab and chemotherapy, pathological complete response was 54.5% in patients with a suspected immune-related or multifactorial adverse event versus 46.9% without (P = 0.116; the difference was not statistically significant)."],

    ["40989697-cip-g34", "wuCipAll", "adverse-event", "wuRate",
      "In the Wu retrospective cohort of 106 lung cancer patients with checkpoint inhibitor pneumonitis, 17 of 106 (16.0%) had grade 3 to 4 pneumonitis."],
    ["40989697-cip-recur", "wuRechallenge", "adverse-event", "wuRate",
      "In the Wu retrospective lung cancer cohort, 15 of 30 patients (50.0%) who resumed immune checkpoint inhibitor therapy after checkpoint inhibitor pneumonitis experienced pneumonitis recurrence or progression."],
    ["40989697-pfs-nonperm", "wuNonPermVsPerm", "progression-free-survival", "wuSurvival",
      "In the Wu retrospective cohort of 106 lung cancer patients with checkpoint inhibitor pneumonitis, median progression-free survival from treatment start was 13.67 months (95% CI 4.22 to 23.12 months) in the merged non-permanent discontinuation group versus 7.90 months (95% CI 6.25 to 9.56 months) in the 65 patients with permanent discontinuation (log-rank P < 0.001)."],
    ["40989697-os-nonperm", "wuNonPermVsPerm", "overall-survival", "wuSurvival",
      "In the Wu retrospective cohort of 106 lung cancer patients with checkpoint inhibitor pneumonitis, median overall survival from treatment start was 33.77 months (95% CI 24.40 to 44.14 months) in the merged non-permanent discontinuation group versus 13.23 months (95% CI 5.07 to 21.40 months) in the 65 patients with permanent discontinuation (log-rank P = 0.002)."],
    ["40989697-pfs-rechallenge", "wuRechalVsPerm", "progression-free-survival", "wuSurvival",
      "In the Wu retrospective lung cancer cohort with checkpoint inhibitor pneumonitis, median progression-free survival from treatment start was 13.50 months (95% CI 8.85 to 18.15 months) in the 30 patients who underwent immunotherapy rechallenge versus 7.90 months (95% CI 6.25 to 9.56 months) in the 65 patients who permanently discontinued."],
    ["40989697-os-rechallenge", "wuRechalVsPerm", "overall-survival", "wuSurvival",
      "In the Wu retrospective lung cancer cohort with checkpoint inhibitor pneumonitis, median overall survival from treatment start was 33.77 months (95% CI 22.80 to 44.73 months) in the 30 patients who underwent immunotherapy rechallenge versus 13.23 months (95% CI 5.07 to 21.40 months) in the 65 patients who permanently discontinued."],
    ["40989697-pfs-recur", "wuRecurVsNoRecur", "progression-free-survival", "wuRecur",
      "Among the 30 rechallenged lung cancer patients in the Wu cohort, median progression-free survival from treatment start was 14.37 months with recurrent pneumonitis versus 10.77 months without recurrence (log-rank P = 0.95)."],
    ["40989697-os-recur", "wuRecurVsNoRecur", "overall-survival", "wuRecur",
      "Among the 30 rechallenged lung cancer patients in the Wu cohort, median overall survival from treatment start was 32.27 months with recurrent pneumonitis versus 37.40 months without recurrence (log-rank P = 0.69)."],

    ["41484823-lr-inc", "masanamMibc", "local-recurrence", "masanam",
      "In the Masanam cohort of patients with stage I to III breast cancer undergoing breast-conserving surgery after neoadjuvant systemic therapy, overall local recurrence at 34.7 months median follow-up occurred in 1 of 73 patients (1.4%) with multiple ipsilateral breast cancer versus 45 of 1,442 (3.1%) with unifocal disease (P = 0.40)."],
    ["41484823-lr-3yr", "masanamMibc", "local-recurrence", "masanam",
      "In the Masanam cohort of patients undergoing breast-conserving surgery after neoadjuvant systemic therapy, 3-year Kaplan-Meier local recurrence from surgery was 1.6% in the 73 patients with multiple ipsilateral breast cancer versus 1.8% in the 1,442 patients with unifocal disease (P = 0.30)."],
    ["41484823-dr-inc", "masanamMibc", "distant-metastasis", "masanamDr",
      "In the Masanam cohort of patients undergoing breast-conserving surgery after neoadjuvant systemic therapy, overall distant recurrence at 34.7 months median follow-up occurred in 4 of 73 patients (5.5%) with multiple ipsilateral breast cancer versus 66 of 1,442 (4.6%) with unifocal disease."],
    ["41484823-dr-3yr", "masanamMibc", "distant-metastasis", "masanam",
      "In the Masanam cohort of patients undergoing breast-conserving surgery after neoadjuvant systemic therapy, 3-year Kaplan-Meier distant recurrence from surgery was 7.0% in the 73 patients with multiple ipsilateral breast cancer versus 3.2% in the 1,442 patients with unifocal disease (P = 0.97)."],
    ["41484823-bcsm-inc", "masanamMibc", "breast-cancer-mortality", "masanam",
      "In the Masanam cohort of patients undergoing breast-conserving surgery after neoadjuvant systemic therapy, overall breast-cancer-specific mortality at 34.7 months median follow-up occurred in 3 of 73 patients (4.1%) with multiple ipsilateral breast cancer versus 38 of 1,442 (2.6%) with unifocal disease (P = 0.45)."],
    ["41484823-bcsm-3yr", "masanamMibc", "breast-cancer-mortality", "masanam",
      "In the Masanam cohort of patients undergoing breast-conserving surgery after neoadjuvant systemic therapy, 3-year Kaplan-Meier breast-cancer-specific mortality from surgery was 5.1% in the 73 patients with multiple ipsilateral breast cancer versus 2.3% in the 1,442 patients with unifocal disease (P = 0.30)."],
    ["41484823-pcr", "masanamMibc", "pathologic-complete-response", "masanam",
      "In the Masanam cohort of 1,515 patients undergoing breast-conserving surgery after neoadjuvant systemic therapy, breast pathological complete response occurred in 27.4% of the 73 patients with multiple ipsilateral breast cancer versus 34.5% of the 1,442 patients with unifocal disease (P = 0.16)."],

    ["39379903-relapse-overall", "karayamaPred", "adverse-event", "karayamaRate",
      "In the Karayama follow-up cohort of 56 cancer patients with immune-related pneumonitis treated with a six-week oral prednisolone taper, 22 of 56 (39.3%) experienced pneumonitis relapse over a median observation time of 944 days."],
    ["39379903-relapse-12m", "karayamaPred", "adverse-event", "karayamaRate",
      "In the Karayama follow-up cohort of 56 cancer patients treated with a 6-week oral prednisolone taper for immune-related pneumonitis, the 12-month cumulative incidence of pneumonitis relapse from prednisolone start was 34.8% (95% CI 22.5% to 47.3%)."],
    ["39379903-relapse-24m", "karayamaPred", "adverse-event", "karayamaRate",
      "In the Karayama follow-up cohort of 56 cancer patients treated with a 6-week oral prednisolone taper for immune-related pneumonitis, the 24-month cumulative incidence of pneumonitis relapse from prednisolone start was 41.1% (95% CI 27.9% to 53.9%)."],
    ["39379903-relapse-g3", "karayamaPred", "adverse-event", "karayamaRate",
      "Among the 22 patients with relapsed immune-related pneumonitis in the Karayama cohort, 7 of 22 (31.8%) had grade 3 relapse."],
    ["39379903-hr-op-multi", "karayamaOp", "adverse-event", "karayamaRisk",
      "In multivariate Fine-Gray competing-risks analysis of the 56-patient Karayama cohort (22 relapses), an organising pneumonia radiographic pattern was associated with higher immune-related pneumonitis relapse risk compared with other patterns (HR 3.17, 95% CI 1.37 to 7.32, P = 0.007)."],
    ["39379903-hr-onset-multi", "karayamaOnset", "adverse-event", "karayamaRisk",
      "In multivariate Fine-Gray competing-risks analysis of the 56-patient Karayama cohort (22 relapses), duration to pneumonitis onset of 100 days or longer from immunotherapy start was associated with higher relapse risk compared with earlier onset (HR 2.61, 95% CI 1.01 to 6.74, P = 0.048)."],
    ["39379903-hr-op-uni", "karayamaOp", "adverse-event", "karayamaRisk",
      "In univariate Fine-Gray analysis of the 56-patient Karayama cohort (22 relapses), an organising pneumonia pattern had an unadjusted HR of 3.43 (95% CI 1.51 to 7.79; text P = 0.012, Table 2 P = 0.003) for immune-related pneumonitis relapse."],
    ["39379903-hr-mp-uni", "karayamaMp", "adverse-event", "karayamaRisk",
      "In univariate Fine-Gray analysis of the 56-patient Karayama cohort (22 relapses), prior intravenous methylprednisolone before 6-week oral prednisolone had an unadjusted HR of 0.18 (95% CI 0.03 to 1.15, P = 0.069; interval crosses no effect) for pneumonitis relapse."],
    ["39379903-hr-op-g2plus", "karayamaOp", "adverse-event", "karayamaRisk",
      "In supplementary univariate Fine-Gray analysis of the 56-patient Karayama cohort restricted to grade 2 or higher pneumonitis relapse, an organising pneumonia pattern had an HR of 6.26 (95% CI 2.19 to 17.89, P < 0.001)."],
  ],
});
