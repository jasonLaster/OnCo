import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool615-clinical-2026-12-20.json";
import {
  DEFAULT_RULES,
  definePool,
  type PoolDesign,
  type PoolRules,
  type SliceAdditions,
} from "./ingestion-pool";

const alkFirstLine: Situation = {
  cancer: "nsclc",
  clinicalStage: ["III", "IV"],
  phase: ["metastatic-first-line"],
  driverAlteration: ["alk-rearranged"],
};

const alkBrainTarget: Situation = {
  cancer: "nsclc",
  clinicalStage: ["III", "IV"],
  phase: ["metastatic-first-line"],
  driverAlteration: ["alk-rearranged"],
  cnsMetastasisStatus: ["stable-treated", "active-untreated"],
};

const alkNoBrain: Situation = {
  cancer: "nsclc",
  clinicalStage: ["III", "IV"],
  phase: ["metastatic-first-line"],
  driverAlteration: ["alk-rearranged"],
  cnsMetastasisStatus: ["none"],
};

const nsclcLaterLine: Situation = {
  cancer: "nsclc",
  clinicalStage: ["III", "IV"],
  phase: ["metastatic-later-line"],
  driverAlteration: ["no-egfr-alk"],
};

const amlFlt3NewlyDiagnosed: Situation = {
  cancer: "aml",
  amlSetting: ["newly-diagnosed"],
  flt3Status: ["itd-positive", "tkd-only"],
};

const designs = {
  envVsCriz: {
    slice: "metastatic-nsclc",
    population: alkFirstLine,
    intervention: [{ kind: "strategy", id: "envonalkib" }],
    comparator: ["crizotinib"],
    comparatorKind: "active",
  },
  envVsCrizBrain: {
    slice: "metastatic-nsclc",
    population: alkBrainTarget,
    intervention: [{ kind: "strategy", id: "envonalkib" }],
    comparator: ["crizotinib"],
    comparatorKind: "active",
  },
  envVsCrizNoBrain: {
    slice: "metastatic-nsclc",
    population: alkNoBrain,
    intervention: [{ kind: "strategy", id: "envonalkib" }],
    comparator: ["crizotinib"],
    comparatorKind: "active",
  },
  midoSingleArm: {
    slice: "aml-mds-treatment",
    population: amlFlt3NewlyDiagnosed,
    intervention: ["midostaurin", "cytarabine", { kind: "strategy", id: "daunorubicin-or-idarubicin" }],
    comparator: [],
    comparatorKind: "none",
  },
  tisleVsDoce: {
    slice: "metastatic-nsclc",
    population: nsclcLaterLine,
    intervention: ["tislelizumab"],
    comparator: ["docetaxel"],
    comparatorKind: "active",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "metastatic-nsclc": {
    cohorts: [
      {
        id: "p615-envonalkib-itt",
        trial: "envonalkib-alk-nsclc",
        description: "Envonalkib versus crizotinib in treatment-naive advanced ALK-positive NSCLC (ITT and safety population, N = 264)",
        n: 264,
      },
      {
        id: "p615-envonalkib-cns-target",
        trial: "envonalkib-alk-nsclc",
        description: "Participants with baseline intracranial target lesions in the envonalkib versus crizotinib trial (n = 40)",
        n: 40,
        containedIn: "p615-envonalkib-itt",
      },
      {
        id: "p615-envonalkib-cns-any",
        trial: "envonalkib-alk-nsclc",
        description: "Participants with baseline brain metastases in the envonalkib versus crizotinib trial (n = 88)",
        n: 88,
        containedIn: "p615-envonalkib-itt",
      },
      {
        id: "p615-envonalkib-no-cns",
        trial: "envonalkib-alk-nsclc",
        description: "Participants without baseline brain metastases in the envonalkib versus crizotinib trial",
        containedIn: "p615-envonalkib-itt",
      },
      {
        id: "p615-rationale303-itt",
        trial: "rationale-303",
        description: "RATIONALE-303 randomised ITT population of previously treated advanced NSCLC (N = 805)",
        n: 805,
      },
      {
        id: "p615-rationale303-hrqol",
        trial: "rationale-303",
        description: "RATIONALE-303 HRQoL analysis population with at least one dose and one HRQoL assessment (N = 789)",
        n: 789,
        containedIn: "p615-rationale303-itt",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "aml-mds-treatment": {
    cohorts: [
      {
        id: "p615-mido-3b-safety",
        trial: "midostaurin-flt3-aml-phase3b",
        description: "Safety set of adults with newly diagnosed FLT3-mutated AML treated with midostaurin plus chemotherapy (N = 301)",
        n: 301,
      },
      {
        id: "p615-mido-3b-fas",
        trial: "midostaurin-flt3-aml-phase3b",
        description: "Full analysis set with documented FLT3 mutation and at least one dose of midostaurin (N = 300)",
        n: 300,
        containedIn: "p615-mido-3b-safety",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const limits = {
  envPrimary: "Open-label trial conducted only in China using crizotinib rather than a newer ALK inhibitor as the comparator; progression-free survival is a surrogate endpoint.",
  envSecondary: "Open-label trial conducted only in China; secondary endpoint without formal multiplicity adjustment across all secondary comparisons.",
  envSubgroup: "Subgroup analysis from an open-label trial conducted only in China without formal interaction testing.",
  envOsImmature: "Overall survival data were immature with few deaths and a confidence interval crossing no effect; the trial was open-label and conducted only in China.",
  envSafety: "Open-label safety reporting in Chinese centres; median treatment duration was longer on envonalkib than on crizotinib.",
  midoSafety: "Investigator discretion governed anthracycline choice and chemotherapy intensity, and patients were followed only briefly after treatment ended without survival follow-up.",
  midoSafetyDisc: "Results prose and Supplemental Table S5 print different percentages for discontinuation by age; patients were followed only briefly after treatment ended.",
  midoSubgroup: "Non-randomised subgroup comparison by age or investigator-chosen anthracycline without formal hypothesis testing.",
  midoEfficacy: "Locally assessed secondary remission endpoint with no survival follow-up after treatment completion.",
  r303Score: "Open-label secondary patient-reported outcome analysis in treated patients with post-baseline assessments, using nominal p-values without multiplicity adjustment; authors noted between-arm score differences did not reach clinical significance thresholds and attrition increased by week eighteen.",
  r303Ttd: "Open-label secondary time-to-deterioration analysis using one-sided stratified log-rank p-values without multiplicity adjustment; assessments stopped at disease progression.",
  r303TtdGhs: "Open-label secondary time-to-deterioration analysis with a confidence interval crossing no effect and a one-sided stratified log-rank p-value that differs between the time-to-deterioration table and the Results text.",
} as const;

const rules: PoolRules = {
  ...DEFAULT_RULES,
  kind(r, c) {
    if (r.endpointType === "safety") return "safety";
    if (r.id.startsWith("37581981-")) return "rate";
    if (r.subgroup || r.kind === "effect-modification-claim") return "rate";
    return DEFAULT_RULES.kind(r, c);
  },
  inference(r, c) {
    if (r.id.startsWith("37581981-")) return "single-arm";
    if (r.kind === "effect-modification-claim") return "randomized-subgroup";
    return DEFAULT_RULES.inference(r, c);
  },
  uncontrolled: {
    when: (r) => r.id.startsWith("37581981-"),
    note: "This single-arm open-label study had no control group and performed no formal hypothesis testing.",
  },
};

export const pool615 = definePool({
  pool: 615,
  results: batch,
  additions,
  designs,
  limits,
  rules,
  readings: [
    // PMID 37574511: Envonalkib vs crizotinib in 1L ALK+ NSCLC
    [
      "37574511-pfs-irc-hr",
      "envVsCriz",
      "progression-free-survival",
      "envPrimary",
      "In the Yang and colleagues randomised trial of 264 patients with untreated advanced ALK-positive NSCLC, envonalkib prolonged independent-review progression-free survival compared with crizotinib (HR 0.47, 95% CI 0.34 to 0.64; log-rank p < 0.0001).",
    ],
    [
      "37574511-pfs-irc-median",
      "envVsCriz",
      "progression-free-survival",
      "envPrimary",
      "In the Yang and colleagues trial of untreated advanced ALK-positive NSCLC, median independent-review progression-free survival was 24.87 months (95% CI 15.64 to 30.36) with envonalkib (n = 131) versus 11.60 months (95% CI 8.28 to 13.73) with crizotinib (n = 133).",
    ],
    [
      "37574511-pfs-inv-hr",
      "envVsCriz",
      "progression-free-survival",
      "envSecondary",
      "In the Yang and colleagues trial of 264 patients with untreated advanced ALK-positive NSCLC, investigator-assessed progression-free survival was longer with envonalkib than with crizotinib (median 28.71 versus 11.96 months; HR 0.42, 95% CI 0.30 to 0.58; log-rank p < 0.0001).",
    ],
    [
      "37574511-pfs-subgroups-consistent",
      "envVsCriz",
      "progression-free-survival",
      "envSubgroup",
      "In the Yang and colleagues trial of 264 patients with untreated advanced ALK-positive NSCLC, hazard ratios for independent-review progression-free survival favoured envonalkib over crizotinib across prespecified baseline and stratification subgroups without a reported interaction test.",
    ],
    [
      "37574511-orr-irc",
      "envVsCriz",
      "objective-response",
      "envSecondary",
      "In the Yang and colleagues trial of untreated advanced ALK-positive NSCLC, independent-review confirmed objective response occurred in 107 of 131 patients (81.68%) with envonalkib versus 94 of 133 patients (70.68%) with crizotinib (p = 0.056).",
    ],
    [
      "37574511-os-hr",
      "envVsCriz",
      "overall-survival",
      "envOsImmature",
      "In the Yang and colleagues trial of 264 patients with untreated advanced ALK-positive NSCLC, overall survival remained immature after 50 deaths (23 on envonalkib and 27 on crizotinib), with an HR of 0.84 (95% CI 0.48 to 1.47, crossing no effect; log-rank p = 0.5741).",
    ],
    [
      "37574511-os-24m",
      "envVsCriz",
      "overall-survival",
      "envOsImmature",
      "In the Yang and colleagues trial of 264 patients with untreated advanced ALK-positive NSCLC, immature 24-month overall survival rates were 78.4% (95% CI 67.7 to 85.9%) with envonalkib (n = 131) and 75.0% (95% CI 64.3 to 82.9%) with crizotinib (n = 133).",
    ],
    [
      "37574511-cns-orr-target",
      "envVsCrizBrain",
      "objective-response",
      "envSubgroup",
      "Among patients with baseline intracranial target lesions in the Yang and colleagues ALK-positive NSCLC trial, independent-review confirmed intracranial objective response occurred in 15 of 19 patients (78.95%) with envonalkib versus 5 of 21 patients (23.81%) with crizotinib (p = 0.0012).",
    ],
    [
      "37574511-cns-ttp-any",
      "envVsCrizBrain",
      "cns-recurrence",
      "envSubgroup",
      "Among 88 patients with baseline brain metastases in the Yang and colleagues ALK-positive NSCLC trial, median independent-review central nervous system time to progression was 30.32 months with envonalkib versus 8.28 months with crizotinib (p = 0.0001).",
    ],
    [
      "37574511-brain-met-incidence-no-cns",
      "envVsCrizNoBrain",
      "cns-recurrence",
      "envSubgroup",
      "Among patients without baseline brain metastases in the Yang and colleagues ALK-positive NSCLC trial, the independent-review incidence of brain metastasis during treatment was 2.15% with envonalkib versus 11.70% with crizotinib (p = 0.0182).",
    ],
    [
      "37574511-teae-g3",
      "envVsCriz",
      "adverse-event",
      "envSafety",
      "In the Yang and colleagues ALK-positive NSCLC safety population, grade 3 or higher treatment-emergent adverse events occurred in 83 of 131 patients (63.36%) on envonalkib and 73 of 133 patients (54.89%) on crizotinib.",
    ],
    [
      "37574511-trae-g3",
      "envVsCriz",
      "adverse-event",
      "envSafety",
      "In the Yang and colleagues ALK-positive NSCLC safety population, grade 3 or higher treatment-related adverse events occurred in 73 of 131 patients (55.73%) on envonalkib and 57 of 133 patients (42.86%) on crizotinib.",
    ],
    [
      "37574511-trae-discontinuation",
      "envVsCriz",
      "treatment-discontinuation",
      "envSafety",
      "In the Yang and colleagues ALK-positive NSCLC safety population, treatment-related adverse events led to permanent treatment discontinuation in 8 of 131 patients (6.11%) on envonalkib and 5 of 133 patients (3.76%) on crizotinib.",
    ],
    [
      "37574511-trae-death",
      "envVsCriz",
      "adverse-event",
      "envSafety",
      "In the Yang and colleagues ALK-positive NSCLC safety population, treatment-related adverse events leading to death occurred in 0 of 131 patients (0%) on envonalkib and 1 of 133 patients (0.75%) on crizotinib.",
    ],
    // PMID 37581981: Midostaurin + daunorubicin or idarubicin in newly diagnosed FLT3-mutated AML
    [
      "37581981-ae-g3",
      "midoSingleArm",
      "adverse-event",
      "midoSafety",
      "In the Sierra and colleagues single-arm study of 301 adults with newly diagnosed FLT3-mutated AML treated with midostaurin plus chemotherapy, 254 of 301 patients (84.4%) experienced a grade 3 or higher adverse event.",
    ],
    [
      "37581981-sae-g3",
      "midoSingleArm",
      "adverse-event",
      "midoSafety",
      "In the Sierra and colleagues single-arm study of 301 adults with newly diagnosed FLT3-mutated AML treated with midostaurin plus chemotherapy, 134 of 301 patients (44.5%) experienced a grade 3 or higher serious adverse event.",
    ],
    [
      "37581981-ae-discontinuation",
      "midoSingleArm",
      "treatment-discontinuation",
      "midoSafetyDisc",
      "In the Sierra and colleagues single-arm study of 301 adults with newly diagnosed FLT3-mutated AML treated with midostaurin plus chemotherapy, 29 of 301 patients (9.6%) had an adverse event leading to treatment discontinuation in Supplemental Table S5.",
    ],
    [
      "37581981-on-treatment-death",
      "midoSingleArm",
      "adverse-event",
      "midoSafety",
      "In the Sierra and colleagues single-arm study of 301 adults with newly diagnosed FLT3-mutated AML treated with midostaurin plus chemotherapy, 19 of 301 patients (6.3%) died on treatment.",
    ],
    [
      "37581981-ae-g3-by-age",
      "midoSingleArm",
      "adverse-event",
      "midoSubgroup",
      "In the Sierra and colleagues study of newly diagnosed FLT3-mutated AML treated with midostaurin plus chemotherapy, grade 3 or higher adverse events occurred in 126 of 159 patients (79.2%) aged 60 years or younger and 128 of 142 patients (90.1%) older than 60 years.",
    ],
    [
      "37581981-ae-g3-by-anthracycline",
      "midoSingleArm",
      "adverse-event",
      "midoSubgroup",
      "In the Sierra and colleagues study of newly diagnosed FLT3-mutated AML treated with midostaurin plus chemotherapy, grade 3 or higher adverse events occurred in 109 of 135 patients (80.7%) who received daunorubicin induction and 145 of 166 patients (87.3%) who received idarubicin induction.",
    ],
    [
      "37581981-cr-cri",
      "midoSingleArm",
      "complete-response",
      "midoEfficacy",
      "In the Sierra and colleagues single-arm study of newly diagnosed FLT3-mutated AML, 80.7% (95% CI 75.74 to 84.98) of 300 efficacy-evaluable patients achieved complete remission or complete remission with incomplete haematologic recovery on midostaurin plus chemotherapy.",
    ],
    [
      "37581981-cr",
      "midoSingleArm",
      "complete-response",
      "midoEfficacy",
      "In the Sierra and colleagues single-arm study of newly diagnosed FLT3-mutated AML, 196 of 300 efficacy-evaluable patients (65.3%) achieved complete remission on midostaurin plus chemotherapy.",
    ],
    // PMID 37587845: RATIONALE-303 HRQoL (tislelizumab vs docetaxel in 2L/3L NSCLC)
    [
      "37587845-ghs-qol-w12",
      "tisleVsDoce",
      "quality-of-life",
      "r303Score",
      "In the RATIONALE-303 HRQoL analysis of 789 patients with previously treated advanced NSCLC (533 tislelizumab, 256 docetaxel), the week 12 difference in EORTC QLQ-C30 global health status change from baseline was 6.0 points (95% CI 2.96 to 9.01; nominal p = 0.0001) favouring tislelizumab.",
    ],
    [
      "37587845-ghs-qol-w18",
      "tisleVsDoce",
      "quality-of-life",
      "r303Score",
      "In the RATIONALE-303 HRQoL analysis of 789 patients with previously treated advanced NSCLC (533 tislelizumab, 256 docetaxel), the week 18 difference in EORTC QLQ-C30 global health status change from baseline was 5.7 points (95% CI 2.38 to 9.07; nominal p = 0.0008) favouring tislelizumab.",
    ],
    [
      "37587845-phys-func-w18",
      "tisleVsDoce",
      "quality-of-life",
      "r303Score",
      "In the RATIONALE-303 HRQoL analysis of 789 patients with previously treated advanced NSCLC, the week 18 difference in EORTC QLQ-C30 physical functioning change from baseline was 4.0 points (95% CI 1.07 to 6.92; nominal p = 0.0076) favouring tislelizumab over docetaxel.",
    ],
    [
      "37587845-fatigue-w18",
      "tisleVsDoce",
      "quality-of-life",
      "r303Score",
      "In the RATIONALE-303 HRQoL analysis of 789 patients with previously treated advanced NSCLC, the week 18 difference in EORTC QLQ-C30 fatigue score change from baseline was -4.9 points (95% CI -8.26 to -1.61; nominal p = 0.0037) favouring tislelizumab over docetaxel.",
    ],
    [
      "37587845-lc13-index-w18",
      "tisleVsDoce",
      "quality-of-life",
      "r303Score",
      "In the RATIONALE-303 HRQoL analysis of 789 patients with previously treated advanced NSCLC, the week 18 difference in EORTC QLQ-LC13 lung cancer symptom index change from baseline was -6.6 points (95% CI -8.25 to -4.95; nominal p < 0.0001) favouring tislelizumab over docetaxel.",
    ],
    [
      "37587845-dyspnea-w18",
      "tisleVsDoce",
      "quality-of-life",
      "r303Score",
      "In the RATIONALE-303 HRQoL analysis of 789 patients with previously treated advanced NSCLC, the week 18 difference in EORTC QLQ-LC13 dyspnoea score change from baseline between tislelizumab and docetaxel was -3.2 points (95% CI -6.52 to 0.11, crossing no effect; nominal p = 0.0579).",
    ],
    [
      "37587845-coughing-w18",
      "tisleVsDoce",
      "quality-of-life",
      "r303Score",
      "In the RATIONALE-303 HRQoL analysis of 789 patients with previously treated advanced NSCLC, the week 18 difference in EORTC QLQ-LC13 coughing score change from baseline was -8.3 points (95% CI -13.02 to -3.51; nominal p = 0.0007) favouring tislelizumab over docetaxel.",
    ],
    [
      "37587845-neuropathy-w18",
      "tisleVsDoce",
      "quality-of-life",
      "r303Score",
      "In the RATIONALE-303 HRQoL analysis of 789 patients with previously treated advanced NSCLC, the week 18 difference in EORTC QLQ-LC13 peripheral neuropathy score change from baseline was -7.6 points (95% CI -11.07 to -4.14; nominal p < 0.0001) favouring tislelizumab over docetaxel.",
    ],
    [
      "37587845-ttd-ghs-qol",
      "tisleVsDoce",
      "quality-of-life",
      "r303TtdGhs",
      "In the RATIONALE-303 HRQoL analysis of 789 patients with previously treated advanced NSCLC, the stratified hazard ratio for time to deterioration in EORTC QLQ-C30 global health status with tislelizumab versus docetaxel was 0.77 (95% CI 0.574 to 1.026, crossing no effect; one-sided log-rank p = 0.0375 in the time-to-deterioration table).",
    ],
    [
      "37587845-ttd-lc13-index",
      "tisleVsDoce",
      "quality-of-life",
      "r303Ttd",
      "In the RATIONALE-303 HRQoL analysis of 789 patients with previously treated advanced NSCLC, time to deterioration in the EORTC QLQ-LC13 symptom index favoured tislelizumab over docetaxel (HR 0.24, 95% CI 0.162 to 0.356; one-sided log-rank p < 0.0001).",
    ],
    [
      "37587845-ttd-dyspnea",
      "tisleVsDoce",
      "quality-of-life",
      "r303Ttd",
      "In the RATIONALE-303 HRQoL analysis of 789 patients with previously treated advanced NSCLC, time to deterioration in EORTC QLQ-LC13 dyspnoea favoured tislelizumab over docetaxel (HR 0.74, 95% CI 0.567 to 0.958; one-sided log-rank p = 0.0109).",
    ],
    [
      "37587845-ttd-coughing",
      "tisleVsDoce",
      "quality-of-life",
      "r303Ttd",
      "In the RATIONALE-303 HRQoL analysis of 789 patients with previously treated advanced NSCLC, the hazard ratio for time to deterioration in EORTC QLQ-LC13 coughing with tislelizumab versus docetaxel was 0.74 (95% CI 0.534 to 1.019, crossing no effect; one-sided log-rank p = 0.0309).",
    ],
    [
      "37587845-ttd-neuropathy",
      "tisleVsDoce",
      "quality-of-life",
      "r303Ttd",
      "In the RATIONALE-303 HRQoL analysis of 789 patients with previously treated advanced NSCLC, time to deterioration in EORTC QLQ-LC13 peripheral neuropathy favoured tislelizumab over docetaxel (HR 0.55, 95% CI 0.370 to 0.810; one-sided log-rank p = 0.0011).",
    ],
  ],
});
