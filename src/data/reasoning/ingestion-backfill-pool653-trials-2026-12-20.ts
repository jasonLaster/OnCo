import batch from "../paper-results-fulltext-pool653-trials-2026-12-20.json";
import type { Situation } from "@/lib/reasoning/situation";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

// 33180670 (AS04-HPV-16/18 vaccine in baseline HR-HPV-positive healthy women) has no matching primary-prevention slice;
// its results stay unbound at paper level.
// 33179154 adherence rows (fmd-adherence-c1, fmd-adherence-c4) and 33188713 post-progression survival rows
// (measured from first progression) have no exact matching endpoint in argument-schema; left unbound at paper level.

const directPop = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative", "triple-negative"],
  clinicalStage: ["II", "III"],
  phase: ["neoadjuvant"],
} as const satisfies Situation;

const hccSecondLine = {
  cancer: "hcc",
  phase: ["metastatic-later-line"],
  childPugh: ["a"],
  performanceStatus: ["0-1"],
} as const satisfies Situation;

const jg100Pop = {
  cancer: "gastric",
  phase: ["metastatic-maintenance"],
  resectability: ["locally-advanced", "metastatic"],
  gastricHer2: ["negative"],
} as const satisfies Situation;

const jg100Cps1Pop = {
  ...jg100Pop,
  gastricCps: ["1-to-4", "5-to-9", "10-or-more"],
} as const satisfies Situation;

const jg100MsiPop = {
  ...jg100Pop,
  mismatchRepair: ["deficient"],
} as const satisfies Situation;

const jg100Chemo = ["oxaliplatin", { kind: "strategy", id: "fluorouracil-or-capecitabine" }] as const;

const designs = {
  direct: {
    slice: "tnbc-residual",
    population: directPop,
    intervention: [{ kind: "strategy", id: "fasting-mimicking-diet" }],
    comparator: [{ kind: "strategy", id: "regular-diet" }],
    comparatorKind: "active",
    regimen: "Fasting mimicking diet versus regular diet during neoadjuvant chemotherapy",
  },
  hccProg: {
    slice: "hcc-treatment",
    population: hccSecondLine,
    intervention: [{ kind: "observation", id: "new-extrahepatic-lesion-progression" }],
    comparator: [{ kind: "observation", id: "other-radiological-progression-pattern" }],
    comparatorKind: "observation",
    regimen: "Prognostic comparison by radiological progression pattern during second-line ramucirumab or placebo",
  },
  hccRam: {
    slice: "hcc-treatment",
    population: hccSecondLine,
    intervention: ["ramucirumab"],
    comparator: [],
    comparatorKind: "placebo",
    regimen: "Second-line ramucirumab 8 mg/kg versus placebo every 2 weeks in REACH and REACH-2",
  },
  jg100: {
    slice: "gastric-gej-treatment",
    population: jg100Pop,
    intervention: ["avelumab"],
    comparator: jg100Chemo,
    comparatorKind: "active",
    regimen: "Avelumab 10 mg/kg every 2 weeks maintenance versus continued first-line oxaliplatin plus fluoropyrimidine chemotherapy",
  },
  jg100Cps1: {
    slice: "gastric-gej-treatment",
    population: jg100Cps1Pop,
    intervention: ["avelumab"],
    comparator: jg100Chemo,
    comparatorKind: "active",
    regimen: "Avelumab 10 mg/kg every 2 weeks maintenance versus continued first-line oxaliplatin plus fluoropyrimidine chemotherapy",
  },
  jg100Msi: {
    slice: "gastric-gej-treatment",
    population: jg100MsiPop,
    intervention: ["avelumab"],
    comparator: jg100Chemo,
    comparatorKind: "active",
    regimen: "Avelumab 10 mg/kg every 2 weeks maintenance versus continued first-line oxaliplatin plus fluoropyrimidine chemotherapy",
  },
  jg100SingleSafety: {
    slice: "gastric-gej-treatment",
    population: jg100Pop,
    intervention: ["avelumab"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Avelumab 10 mg/kg every 2 weeks maintenance after first-line induction chemotherapy",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "tnbc-residual": {
    cohorts: [
      {
        id: "p653-direct-analysed",
        n: 129,
        description: "DIRECT phase II trial evaluable participants with HER2-negative stage II or III breast cancer receiving neoadjuvant chemotherapy",
      },
      {
        id: "p653-direct-fmd",
        n: 65,
        containedIn: "p653-direct-analysed",
        description: "DIRECT participants assigned to the fasting mimicking diet arm",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "hcc-treatment": {
    cohorts: [
      {
        id: "p653-reach-all-prog",
        n: 625,
        description: "REACH and REACH-2 patients with advanced hepatocellular carcinoma and at least one radiological progression pattern in the second-line setting",
      },
      {
        id: "p653-reach-prog",
        n: 414,
        containedIn: "p653-reach-all-prog",
        description: "REACH patients with advanced hepatocellular carcinoma (all AFP levels) and at least one radiological progression pattern",
      },
      {
        id: "p653-reach2-prog",
        trial: "reach-2",
        n: 211,
        containedIn: "p653-reach-all-prog",
        description: "REACH-2 patients with advanced hepatocellular carcinoma (AFP ≥400 ng/mL) and at least one radiological progression pattern",
      },
      {
        id: "p653-reach-pooled-prog",
        n: 398,
        containedIn: "p653-reach-all-prog",
        description: "Pooled REACH (AFP ≥400 ng/mL) and REACH-2 patients with at least one radiological progression pattern",
      },
      {
        id: "p653-reach-pps",
        n: 398,
        containedIn: "p653-reach-prog",
        description: "REACH patients with post-progression survival follow-up",
      },
      {
        id: "p653-reach2-pps",
        trial: "reach-2",
        n: 205,
        containedIn: "p653-reach2-prog",
        description: "REACH-2 patients with post-progression survival follow-up",
      },
      {
        id: "p653-reach-pooled-pps",
        n: 386,
        containedIn: "p653-reach-pooled-prog",
        description: "Pooled REACH (AFP ≥400 ng/mL) and REACH-2 patients with post-progression survival follow-up",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "gastric-gej-treatment": {
    cohorts: [
      {
        id: "p653-jg100-itt",
        n: 499,
        description: "JAVELIN Gastric (Moehler and colleagues) randomly assigned patients with HER2-negative advanced gastric or gastro-oesophageal junction cancer without progression after first-line induction chemotherapy",
      },
      {
        id: "p653-jg100-pdl1-7310",
        n: 54,
        containedIn: "p653-jg100-itt",
        description: "JAVELIN Gastric (Moehler and colleagues) prespecified PD-L1-positive population (≥1% tumour cells by 73-10 assay)",
      },
      {
        id: "p653-jg100-cps1",
        n: 137,
        containedIn: "p653-jg100-itt",
        description: "JAVELIN Gastric (Moehler and colleagues) exploratory PD-L1-positive subset (CPS ≥1 by 22C3 assay)",
      },
      {
        id: "p653-jg100-safety",
        n: 481,
        containedIn: "p653-jg100-itt",
        description: "JAVELIN Gastric (Moehler and colleagues) safety population who received at least one dose of maintenance therapy",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const limits = {
  directQol: "Quality of life and distress were secondary endpoints in an open-label phase II trial without adjustment for multiple comparisons, and adherence to the fasting mimicking diet fell across cycles with higher questionnaire non-response in the diet arm.",
  directBipq: "Illness perceptions were secondary endpoints in an open-label phase II trial without adjustment for multiple comparisons, and questionnaire non-response before the last chemotherapy cycle was higher in the fasting mimicking diet arm.",
  hccPrognostic: "Progression patterns were observed after randomisation in a post-hoc analysis that excluded patients without documented radiological progression. This observational association cannot establish causation.",
  hccSubgroup: "This post-hoc subgroup was defined by a post-randomisation radiological progression pattern in a pooled analysis excluding patients without documented progression, without a formal interaction test reported in the main text.",
  jg100Primary: "JAVELIN Gastric (Moehler and colleagues) was an open-label phase III trial that did not meet either co-primary overall survival endpoint, and the confidence interval crosses no effect.",
  jg100Secondary: "JAVELIN Gastric (Moehler and colleagues) missed both co-primary overall survival endpoints, so secondary and subgroup results are descriptive and cannot establish efficacy.",
  jg100Exploratory: "JAVELIN Gastric (Moehler and colleagues) missed both co-primary overall survival endpoints, and this post-hoc exploratory analysis used an unstratified model in a subset of evaluable tissue samples.",
  jg100Safety: "Safety counts are descriptive in patients who received at least one dose of assigned maintenance treatment in an open-label trial that missed its primary overall survival endpoints.",
  jg100SingleSafety: "This descriptive immune-related adverse event count is reported for the avelumab maintenance arm alone without a comparator arm count in the main text.",
} as const;

export const pool653 = definePool({
  pool: 653,
  results: batch,
  designs,
  additions,
  limits,
  readings: [
    // DIRECT (33179154)
    [
      "33179154-qlqc30-global-end",
      "direct",
      "quality-of-life",
      "directQol",
      "In the DIRECT phase II trial in HER2-negative breast cancer, mean EORTC QLQ-C30 global health status before the last neoadjuvant chemotherapy cycle was 61.5 with the fasting mimicking diet versus 59.2 with a regular diet (P = 0.298 for randomisation across time points).",
    ],
    [
      "33179154-qlqc30-physical-end",
      "direct",
      "quality-of-life",
      "directQol",
      "In the DIRECT phase II trial in HER2-negative breast cancer, mean EORTC QLQ-C30 physical functioning before the last neoadjuvant chemotherapy cycle was 77.0 with the fasting mimicking diet versus 68.8 with a regular diet (P = 0.316 for randomisation across time points).",
    ],
    [
      "33179154-qlqc30-fatigue-end",
      "direct",
      "quality-of-life",
      "directQol",
      "In the DIRECT phase II trial in HER2-negative breast cancer, mean EORTC QLQ-C30 fatigue score before the last neoadjuvant chemotherapy cycle was 43.5 with the fasting mimicking diet versus 52.8 with a regular diet (P = 0.154 for randomisation across time points).",
    ],
    [
      "33179154-qlqc30-insomnia-6m",
      "direct",
      "quality-of-life",
      "directQol",
      "In the DIRECT phase II trial in HER2-negative breast cancer, mean EORTC QLQ-C30 insomnia score at 6 months after surgery was 31.1 with the fasting mimicking diet versus 38.3 with a regular diet (P = 0.068 for randomisation across time points).",
    ],
    [
      "33179154-qlqbr23-sexual-enjoyment-6m",
      "direct",
      "quality-of-life",
      "directQol",
      "In the DIRECT phase II trial in HER2-negative breast cancer, mean EORTC QLQ-BR23 sexual enjoyment score at 6 months after surgery was 48.7 with the fasting mimicking diet versus 55.9 with a regular diet (P = 0.040 for time by randomisation interaction).",
    ],
    [
      "33179154-distress-6m-rate",
      "direct",
      "quality-of-life",
      "directQol",
      "In the DIRECT phase II trial in HER2-negative breast cancer, clinically relevant distress at 6 months after surgery was reported in 70.7% of patients assigned to the fasting mimicking diet versus 78.0% on a regular diet.",
    ],
    [
      "33179154-bipq-understanding",
      "direct",
      "quality-of-life",
      "directBipq",
      "In the DIRECT phase II trial in HER2-negative breast cancer, mean Brief Illness Perception Questionnaire understanding of side effects before the last chemotherapy cycle was 7.75 (SD 1.78) with the fasting mimicking diet versus 6.57 (SD 2.36) with a regular diet (P = 0.009 for randomisation).",
    ],
    [
      "33179154-bipq-concern",
      "direct",
      "quality-of-life",
      "directBipq",
      "In the DIRECT phase II trial in HER2-negative breast cancer, mean Brief Illness Perception Questionnaire concern about side effects before the last chemotherapy cycle was 4.24 (SD 2.37) with the fasting mimicking diet versus 5.54 (SD 2.39) with a regular diet (P = 0.033 for time by randomisation).",
    ],

    // REACH & REACH-2 (33188713)
    [
      "33188713-os-neh-unadj-hr",
      "hccProg",
      "overall-survival",
      "hccPrognostic",
      "In a post-hoc pooled analysis of REACH and REACH-2 in advanced hepatocellular carcinoma (n = 625), developing new extrahepatic lesions was associated with shorter overall survival than other progression patterns (stratified HR 1.45, 95% CI 1.16 to 1.82).",
    ],
    [
      "33188713-os-neh-unadj-median",
      "hccProg",
      "overall-survival",
      "hccPrognostic",
      "In a post-hoc pooled analysis of REACH and REACH-2 in advanced hepatocellular carcinoma (n = 625), median overall survival was 5.3 months for patients developing new extrahepatic lesions versus 8.6 months for those without new extrahepatic lesions.",
    ],
    [
      "33188713-os-neh-adj-pooled",
      "hccProg",
      "overall-survival",
      "hccPrognostic",
      "In a multivariate Cox model of the pooled REACH and REACH-2 high-AFP population (n = 398), developing new extrahepatic lesions was associated with higher mortality (HR 1.89, 95% CI 1.27 to 2.83; P = 0.0019).",
    ],
    [
      "33188713-os-neh-adj-reach",
      "hccProg",
      "overall-survival",
      "hccPrognostic",
      "In a multivariate Cox model of REACH patients with documented radiological progression (n = 414), developing new extrahepatic lesions was associated with higher mortality (HR 1.84, 95% CI 1.24 to 2.73; P = 0.0026).",
    ],
    [
      "33188713-os-neh-adj-reach2",
      "hccProg",
      "overall-survival",
      "hccPrognostic",
      "In a multivariate Cox model of REACH-2 patients with documented radiological progression (n = 211), developing new extrahepatic lesions was associated with higher mortality (HR 1.94, 95% CI 1.05 to 3.60; P = 0.0353).",
    ],
    [
      "33188713-os-ram-adj-pooled",
      "hccRam",
      "overall-survival",
      "hccSubgroup",
      "In a multivariate Cox model adjusted for progression patterns and baseline factors in the pooled REACH and REACH-2 high-AFP population (n = 398), the overall survival hazard ratio for ramucirumab versus placebo was 0.56 (95% CI 0.38 to 0.83; P = 0.0038).",
    ],
    [
      "33188713-os-ram-neh-yes-hr",
      "hccRam",
      "overall-survival",
      "hccSubgroup",
      "In the pooled REACH and REACH-2 high-AFP subgroup with new extrahepatic lesions (n = 157, 135 events), the overall survival hazard ratio for ramucirumab versus placebo was 0.56 (95% CI 0.39 to 0.80; P = 0.0013).",
    ],
    [
      "33188713-os-ram-neh-yes-median",
      "hccRam",
      "overall-survival",
      "hccSubgroup",
      "In the pooled REACH and REACH-2 high-AFP subgroup with new extrahepatic lesions (n = 157), median overall survival was 7.6 months with ramucirumab versus 4.3 months with placebo.",
    ],
    [
      "33188713-os-ram-nih-yes-hr",
      "hccRam",
      "overall-survival",
      "hccSubgroup",
      "In the pooled REACH and REACH-2 high-AFP subgroup with new intrahepatic lesions (n = 94, 72 events), the overall survival hazard ratio for ramucirumab versus placebo was 0.70 (95% CI 0.43 to 1.15; P = 0.1579), crossing no effect.",
    ],
    [
      "33188713-os-ram-ehg-yes-hr",
      "hccRam",
      "overall-survival",
      "hccSubgroup",
      "In the pooled REACH and REACH-2 high-AFP subgroup with extrahepatic tumour growth (n = 157, 132 events), the overall survival hazard ratio for ramucirumab versus placebo was 0.62 (95% CI 0.43 to 0.88; P = 0.0076).",
    ],
    [
      "33188713-os-ram-ihg-yes-hr",
      "hccRam",
      "overall-survival",
      "hccSubgroup",
      "In the pooled REACH and REACH-2 high-AFP subgroup with intrahepatic tumour growth (n = 149, 127 events), the overall survival hazard ratio for ramucirumab versus placebo was 0.68 (95% CI 0.48 to 0.97; P = 0.0347).",
    ],

    // JAVELIN Gastric (Moehler and colleagues) (33197226)
    [
      "33197226-os-itt-hr",
      "jg100",
      "overall-survival",
      "jg100Primary",
      "In JAVELIN Gastric (Moehler and colleagues) in advanced HER2-negative gastric or gastro-oesophageal junction cancer (n = 499), avelumab maintenance versus continued chemotherapy gave an overall survival hazard ratio of 0.91 (95% CI 0.74 to 1.11; one-sided P = 0.1779), crossing no effect.",
    ],
    [
      "33197226-os-itt-median",
      "jg100",
      "overall-survival",
      "jg100Primary",
      "In JAVELIN Gastric (Moehler and colleagues) (n = 499), median overall survival from randomisation was 10.4 months (95% CI 9.1 to 12.0) with avelumab maintenance (n = 249) versus 10.9 months (95% CI 9.6 to 12.4) with continued chemotherapy (n = 250).",
    ],
    [
      "33197226-os-itt-24m",
      "jg100",
      "overall-survival",
      "jg100Primary",
      "In JAVELIN Gastric (Moehler and colleagues) (n = 499), 24-month overall survival rate was 22.1% (95% CI 16.8 to 28.0) with avelumab maintenance versus 15.5% (95% CI 10.8 to 20.9) with continued chemotherapy.",
    ],
    [
      "33197226-os-pdl1-7310-hr",
      "jg100",
      "overall-survival",
      "jg100Primary",
      "In the prespecified JAVELIN Gastric (Moehler and colleagues) PD-L1-positive population (≥1% tumour cells, 73-10 assay; n = 54), avelumab maintenance versus continued chemotherapy gave an overall survival hazard ratio of 1.13 (95% CI 0.57 to 2.23; one-sided P = 0.6352), crossing no effect.",
    ],
    [
      "33197226-os-pdl1-7310-median",
      "jg100",
      "overall-survival",
      "jg100Primary",
      "In the prespecified JAVELIN Gastric (Moehler and colleagues) PD-L1-positive population (n = 54), median overall survival was 16.2 months (95% CI 8.2 to not reached) with avelumab maintenance (n = 30) versus 17.7 months (95% CI 9.6 to not reached) with continued chemotherapy (n = 24).",
    ],
    [
      "33197226-os-cps1-hr",
      "jg100Cps1",
      "overall-survival",
      "jg100Exploratory",
      "In an exploratory JAVELIN Gastric (Moehler and colleagues) analysis of patients with PD-L1 CPS ≥1 by 22C3 assay (n = 137), the unstratified overall survival hazard ratio for avelumab maintenance versus continued chemotherapy was 0.72 (95% CI 0.49 to 1.05), crossing no effect.",
    ],
    [
      "33197226-os-cps1-median",
      "jg100Cps1",
      "overall-survival",
      "jg100Exploratory",
      "In an exploratory JAVELIN Gastric (Moehler and colleagues) analysis of patients with PD-L1 CPS ≥1 by 22C3 assay (n = 137), median overall survival was 14.9 months (95% CI 8.7 to 17.3) with avelumab maintenance versus 11.6 months (95% CI 8.4 to 12.6) with continued chemotherapy.",
    ],
    [
      "33197226-os-asian-hr",
      "jg100",
      "overall-survival",
      "jg100Secondary",
      "In the JAVELIN Gastric (Moehler and colleagues) prespecified Asian subgroup (n = 114), the overall survival hazard ratio for avelumab maintenance versus continued chemotherapy was 0.90 (95% CI 0.59 to 1.36), crossing no effect.",
    ],
    [
      "33197226-os-nomet-hr",
      "jg100",
      "overall-survival",
      "jg100Secondary",
      "In the JAVELIN Gastric (Moehler and colleagues) prespecified subgroup with no metastatic sites after induction chemotherapy (n = 114), the overall survival hazard ratio for avelumab maintenance versus continued chemotherapy was 0.52 (95% CI 0.28 to 0.98).",
    ],
    [
      "33197226-os-msih-hr",
      "jg100Msi",
      "overall-survival",
      "jg100Secondary",
      "In the small JAVELIN Gastric (Moehler and colleagues) MSI-high subgroup (n = 13), the overall survival hazard ratio for avelumab maintenance versus continued chemotherapy was 0.27 (95% CI 0.06 to 1.25), crossing no effect.",
    ],
    [
      "33197226-pfs-itt-hr",
      "jg100",
      "progression-free-survival",
      "jg100Secondary",
      "In JAVELIN Gastric (Moehler and colleagues) (n = 499), the progression-free survival hazard ratio for avelumab maintenance versus continued chemotherapy was 1.04 (95% CI 0.85 to 1.28), crossing no effect.",
    ],
    [
      "33197226-pfs-itt-median",
      "jg100",
      "progression-free-survival",
      "jg100Secondary",
      "In JAVELIN Gastric (Moehler and colleagues) (n = 499), median progression-free survival from randomisation was 3.2 months (95% CI 2.8 to 4.1) with avelumab maintenance (n = 249) versus 4.4 months (95% CI 4.0 to 5.5) with continued chemotherapy (n = 250).",
    ],
    [
      "33197226-pfs-pdl1-7310-hr",
      "jg100",
      "progression-free-survival",
      "jg100Secondary",
      "In the prespecified JAVELIN Gastric (Moehler and colleagues) PD-L1-positive population (n = 54), the progression-free survival hazard ratio for avelumab maintenance versus continued chemotherapy was 1.04 (95% CI 0.53 to 2.02), crossing no effect.",
    ],
    [
      "33197226-pfs-cps1-hr",
      "jg100Cps1",
      "progression-free-survival",
      "jg100Exploratory",
      "In an exploratory JAVELIN Gastric (Moehler and colleagues) analysis of patients with PD-L1 CPS ≥1 (n = 137), the unstratified progression-free survival hazard ratio for avelumab maintenance versus continued chemotherapy was 0.87 (95% CI 0.60 to 1.27), crossing no effect.",
    ],
    [
      "33197226-orr-itt",
      "jg100",
      "objective-response",
      "jg100Secondary",
      "In JAVELIN Gastric (Moehler and colleagues) (n = 499), objective response rate during the maintenance phase was 13.3% (95% CI 9.3 to 18.1) with avelumab maintenance (n = 249) versus 14.4% (95% CI 10.3 to 19.4) with continued chemotherapy (n = 250).",
    ],
    [
      "33197226-ae-grade3plus",
      "jg100",
      "adverse-event",
      "jg100Safety",
      "In JAVELIN Gastric (Moehler and colleagues), grade 3 or higher adverse events of any causality occurred in 132 of 243 patients (54.3%) treated with avelumab maintenance versus 128 of 238 patients (53.8%) on continued chemotherapy.",
    ],
    [
      "33197226-trae-any",
      "jg100",
      "adverse-event",
      "jg100Safety",
      "In JAVELIN Gastric (Moehler and colleagues), treatment-related adverse events of any grade occurred in 149 of 243 patients (61.3%) treated with avelumab maintenance versus 184 of 238 patients (77.3%) on continued chemotherapy.",
    ],
    [
      "33197226-trae-grade3plus",
      "jg100",
      "adverse-event",
      "jg100Safety",
      "In JAVELIN Gastric (Moehler and colleagues), grade 3 or higher treatment-related adverse events occurred in 31 of 243 patients (12.8%) treated with avelumab maintenance versus 78 of 238 patients (32.8%) on continued chemotherapy.",
    ],
    [
      "33197226-trae-serious",
      "jg100",
      "adverse-event",
      "jg100Safety",
      "In JAVELIN Gastric (Moehler and colleagues), serious treatment-related adverse events occurred in 19 of 243 patients (7.8%) treated with avelumab maintenance versus 23 of 238 patients (9.7%) on continued chemotherapy.",
    ],
    [
      "33197226-trae-discontinuation",
      "jg100",
      "treatment-discontinuation",
      "jg100Safety",
      "In JAVELIN Gastric (Moehler and colleagues), treatment-related adverse events led to permanent discontinuation in 25 of 243 patients (10.3%) treated with avelumab maintenance versus 65 of 238 patients (27.3%) on continued chemotherapy.",
    ],
    [
      "33197226-irae-grade3plus",
      "jg100SingleSafety",
      "adverse-event",
      "jg100SingleSafety",
      "In JAVELIN Gastric (Moehler and colleagues), grade 3 or higher immune-related adverse events occurred in 8 of 243 patients (3.3%) treated with avelumab maintenance.",
    ],
  ],
  rules: {
    applicability: r => {
      const notes: Record<string, string> = {};
      if (r.subgroup && r.subgroup.prespecified === false) {
        notes.subgroup = r.subgroup.formedAt === "after-randomization"
          ? "Subgroup was formed by a post-randomisation event rather than baseline stratification."
          : "Post-hoc exploratory subgroup estimate within a larger trial cannot establish differential treatment effect without an interaction test.";
      }
      if (r.analysis === "exploratory" || r.analysis === "post-hoc") {
        notes.analysis = "Post-hoc or exploratory analysis without multiplicity control.";
      }
      if (
        r.kind === "relative-effect" &&
        r.groupBasis === "assigned-treatment" &&
        !r.subgroup &&
        r.analysis !== "exploratory" &&
        r.analysis !== "post-hoc" &&
        r.confidenceInterval &&
        typeof r.confidenceInterval.lower === "number" &&
        typeof r.confidenceInterval.upper === "number" &&
        r.confidenceInterval.lower < 1 &&
        r.confidenceInterval.upper > 1
      ) {
        notes.imprecise = "The 95% confidence interval crosses no effect, allowing both benefit and harm.";
      }
      return notes;
    },
    kind: r => {
      if (r.endpointType === "safety") return "safety";
      if (r.groupBasis === "observed-outcome" || r.groupBasis === "single-group") return "rate";
      if (r.subgroup || r.analysis === "exploratory" || r.analysis === "post-hoc") return "rate";
      return "effect";
    },
    inference: r => {
      if (r.groupBasis === "observed-outcome") return "prognostic-association";
      if (r.groupBasis === "single-group") return "single-arm";
      if (r.endpointType === "safety") return "rate-description";
      if (r.subgroup) return "randomized-subgroup";
      return "randomized-comparison";
    },
    uncontrolled: {
      when: r => r.groupBasis === "single-group",
      note: "This rate is reported for a single treatment arm without a concurrent comparator count.",
    },
  },
});
