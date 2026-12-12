import type { ClaimInput } from "@/lib/reasoning/argument";
import { cleo, climb, db03, db09, triplet } from "./bindings";
import { firstClear, firstInactive, later, laterInactive } from "./situations";

const randomized = { direction: "supports", inference: "randomized-comparison" } as const;
const pfs = { endpoint: "progression-free-survival", timeOrigin: "randomization" } as const;
const os = { endpoint: "overall-survival", timeOrigin: "randomization" } as const;
const safety = { endpoint: "adverse-event" } as const;
const interim = {
  clinicalStage: "DESTINY-Breast09 included locally advanced disease as well as metastatic disease.",
  cnsMetastasisStatus: "Clinically active CNS disease was excluded. The abstract gives no separate estimate for previously treated, stable lesions.",
  immature: "Prespecified interim comparison. The T-DXd plus placebo arm remained blinded.",
};
const prior = {
  clinicalStage: "DESTINY-Breast03 also allowed unresectable disease.",
  phase: "Early relapse after perioperative trastuzumab and a taxane also qualified. This estimate spans treatment lines.",
  cnsMetastasisStatus: "The trial allowed clinically inactive or asymptomatic brain lesions, including some without prior local treatment. This is the whole-trial estimate.",
};
const climbStage = { clinicalStage: "HER2CLIMB also enrolled people with locally advanced disease." };

export const systemicClaims: ClaimInput[] = [
  {
    id: "mher2-thp-pfs", kind: "effect", situation: firstClear, ...cleo, outcome: pfs,
    statement: "In first-line CLEOPATRA, adding pertuzumab to trastuzumab and docetaxel extended median progression-free survival from 12.4 to 18.5 months (hazard ratio 0.62).",
    evidence: [
      { ...randomized, result: "mher2-cleo-pfs" },
      { result: "cleopatra-pfs-hr-prior-trastuzumab-2012", direction: "disputes", inference: "randomized-subgroup",
        applicability: { subgroup: "These patients had already received trastuzumab with chemotherapy before or after surgery." },
        overlapNote: "This group contributed to the overall estimate. Its own interval includes no difference in progression-free survival." },
    ],
  },
  {
    id: "mher2-thp-os", kind: "effect", situation: firstClear, ...cleo, outcome: os,
    statement: "In CLEOPATRA, eight-year survival was 37% with pertuzumab and 23% with placebo, both with trastuzumab and docetaxel (end-of-study hazard ratio for death 0.69).",
    evidence: [
      { ...randomized, result: "mher2-cleo-os-2020" },
      { ...randomized, result: "mher2-cleo-os-8y", overlapNote: "The landmark and hazard ratio describe the same randomized patients." },
    ],
  },
  {
    id: "mher2-db09-pfs", kind: "effect", situation: firstInactive, ...db09, outcome: pfs,
    statement: "At the first-line DESTINY-Breast09 interim analysis, median progression-free survival was 40.7 months with T-DXd plus pertuzumab and 26.9 months with a taxane, trastuzumab and pertuzumab (hazard ratio 0.56).",
    evidence: [{ ...randomized, result: "mher2-db09-pfs", applicability: interim }],
  },
  {
    id: "mher2-db09-ild", kind: "safety", situation: firstInactive, ...db09, outcome: safety,
    statement: "In DESTINY-Breast09, adjudicated drug-related interstitial lung disease or pneumonitis occurred in 12.1% with T-DXd plus pertuzumab, including two deaths, and 1.0% with the taxane combination.",
    evidence: [{ ...randomized, result: "mher2-db09-ild", applicability: interim }],
  },
  {
    id: "mher2-db03-pfs", kind: "effect", situation: laterInactive, ...db03,
    outcome: { endpoint: "progression-free-survival", timeOrigin: "registration" },
    statement: "After trastuzumab and a taxane, blinded review in DESTINY-Breast03 found median progression-free survival of 28.8 months with T-DXd and 6.8 months with T-DM1 (updated hazard ratio 0.33).",
    evidence: [{ ...randomized, result: "mher2-db03-pfs-2023", applicability: prior }],
  },
  {
    id: "mher2-db03-os", kind: "effect", situation: laterInactive, ...db03,
    outcome: { endpoint: "overall-survival", timeOrigin: "start-of-treatment" },
    statement: "Median survival in DESTINY-Breast03 reached 52.6 months with T-DXd and 42.7 months with T-DM1 (updated hazard ratio 0.73, compared with 0.64 at the second interim analysis).",
    evidence: [
      { ...randomized, result: "mher2-db03-os-2024", applicability: { ...prior,
        analysis: "The later analysis was exploratory because the earlier survival test had already crossed its statistical threshold." } },
      { ...randomized, result: "mher2-db03-os-2023", applicability: { ...prior,
        immature: "Neither group had reached median survival at the second interim analysis.",
        superseded: "The longer follow-up supplies the current estimate. The earlier analysis explains when the trial met its statistical threshold." },
        overlapNote: "Both estimates follow the same randomized patients." },
    ],
  },
  {
    id: "mher2-db03-ild", kind: "safety", situation: laterInactive, ...db03, outcome: safety,
    statement: "With longer follow-up in DESTINY-Breast03, adjudicated drug-related interstitial lung disease or pneumonitis occurred in 16.7% with T-DXd and 3.4% with T-DM1.",
    evidence: [{ ...randomized, result: "mher2-db03-ild", applicability: prior }],
  },
  {
    id: "mher2-climb-pfs", kind: "effect", situation: later, ...climb, outcome: pfs,
    statement: "Adding tucatinib to trastuzumab and capecitabine reduced the hazard of progression or death in the HER2CLIMB primary analysis (hazard ratio 0.54) and in the later investigator assessment across the trial (0.57).",
    evidence: [
      { ...randomized, result: "mher2-climb-pfs-itt", applicability: climbStage },
      { ...randomized, result: "mher2-climb-pfs-primary", applicability: climbStage,
        overlapNote: "The first 480 randomized patients are part of the full 612. The two analyses differ in population and assessment." },
    ],
  },
  {
    id: "mher2-climb-os", kind: "effect", situation: later, ...climb, outcome: os,
    statement: "After trastuzumab, pertuzumab and T-DM1, median survival in the final HER2CLIMB analysis was 24.7 months with tucatinib and 19.2 months with placebo, both with trastuzumab and capecitabine (hazard ratio 0.73).",
    evidence: [
      { ...randomized, result: "mher2-climb-os-final", applicability: climbStage },
      { result: "mher2-climb-stable-os", direction: "disputes", inference: "randomized-subgroup",
        applicability: {
          subgroup: "The investigators classified brain metastases by their status at entry.",
          analysis: "The analysis by stability of brain metastases was exploratory.",
        },
        overlapNote: "Patients with stable brain metastases also contributed to the overall estimate. Their interval allows both longer and shorter survival." },
    ],
  },
  {
    id: "mher2-post-tdxd", kind: "rate", situation: later, intervention: triplet,
    outcome: { endpoint: "progression-free-survival", timeOrigin: "start-of-treatment" },
    statement: "In a French cohort previously treated with T-DXd, median progression-free survival from starting tucatinib, trastuzumab and capecitabine was 4.7 months (95% CI 3.9 to 5.6), without a randomized comparator.",
    evidence: [{ result: "mher2-post-tdxd-pfs", direction: "supports", inference: "rate-description" }],
  },
];
