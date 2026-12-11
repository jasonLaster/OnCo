import type { ClaimInput } from "@/lib/reasoning/argument";
import { climb, tdxd } from "./bindings";
import { active, brain, stable, untreated } from "./situations";

const subgroup = {
  direction: "supports", inference: "randomized-subgroup",
  applicability: {
    subgroup: "Baseline MRI defined the groups. Prespecification of this particular split is unclear.",
    analysis: "The HER2CLIMB update calls the subgroup analyses exploratory. Only overall survival was prespecified before the primary database lock.",
  },
} as const;
const cns = { endpoint: "progression-free-survival", timeOrigin: "randomization" } as const;
const os = { endpoint: "overall-survival", timeOrigin: "randomization" } as const;
const db12 = {
  clinicalStage: "DESTINY-Breast12 enrolled people with advanced or metastatic disease.",
  phase: "Previous HER2-directed therapy was required, but some participants had received no treatment in the metastatic setting.",
};
const subset = { ...db12, subgroup: "Stable and active lesions were classified at entry. The report does not establish a prespecified comparison between these groups." };
const single = { direction: "supports", inference: "single-arm" } as const;
const rate = {
  kind: "rate", intervention: tdxd,
  outcome: { endpoint: "progression-free-survival", timeOrigin: "start-of-treatment" },
} as const;
const overlapNote = "The same people contributed to both endpoints. DESTINY-Breast12 censored systemic progression without CNS progression in the CNS analysis, while overall PFS counted it as an event.";

export const brainClaims: ClaimInput[] = [
  {
    id: "mher2-active-cns", kind: "effect", situation: active, ...climb, outcome: cns,
    statement: "In the exploratory HER2CLIMB group with untreated brain metastases or progression after local therapy, adding tucatinib reduced the hazard of progression in the brain or death (hazard ratio 0.34, 95% CI 0.22 to 0.54).",
    evidence: [{ ...subgroup, result: "mher2-climb-active-cns" }],
  },
  {
    id: "mher2-active-os", kind: "effect", situation: active, ...climb, outcome: os,
    statement: "In the exploratory HER2CLIMB subgroup with active brain metastases, the hazard ratio for death with tucatinib versus placebo was 0.52 (95% CI 0.36 to 0.77).",
    evidence: [{ ...subgroup, result: "mher2-climb-active-os" }],
  },
  {
    id: "mher2-untreated-cns", kind: "effect", situation: untreated, ...climb, outcome: cns,
    statement: "For untreated brain metastases alone, median time to progression in the brain or death was 9.6 months with tucatinib and 3.1 months with placebo in an exploratory HER2CLIMB analysis.",
    evidence: [{ ...subgroup, result: "mher2-climb-untreated-cns" }],
  },
  {
    id: "mher2-untreated-os", kind: "effect", situation: untreated, ...climb, outcome: os,
    statement: "Among the 66 HER2CLIMB patients with untreated brain metastases, median survival was 19.7 months with tucatinib and 13.4 months with placebo, with an inestimable upper confidence limit for placebo.",
    evidence: [{ ...subgroup, result: "mher2-climb-untreated-os" }],
  },
  {
    id: "mher2-stable-cns", kind: "effect", situation: stable, ...climb, outcome: cns,
    statement: "For treated, stable brain metastases in HER2CLIMB, the hazard ratio for progression in the brain or death with tucatinib versus placebo was 0.41 (95% CI 0.20 to 0.85).",
    evidence: [{ ...subgroup, result: "mher2-climb-stable-cns" }],
  },
  {
    id: "mher2-stable-os", kind: "effect", situation: stable, ...climb, outcome: os,
    statement: "The stable brain metastasis subgroup alone leaves a survival benefit uncertain (hazard ratio for death 0.70, 95% CI 0.42 to 1.16).",
    evidence: [{ ...subgroup, result: "mher2-climb-stable-os",
      applicability: { ...subgroup.applicability, imprecise: "The interval includes no difference in survival and possible harm." } }],
  },
  {
    ...rate, id: "mher2-db12-brain", situation: brain,
    statement: "Across the single-arm DESTINY-Breast12 brain metastasis cohort, 12-month progression-free survival on T-DXd was 61.6% overall and 58.9% for the CNS endpoint.",
    evidence: [
      { ...single, result: "mher2-db12-brain-pfs", applicability: db12 },
      { ...single, result: "mher2-db12-brain-cns", applicability: db12, overlapNote },
    ],
  },
  {
    ...rate, id: "mher2-db12-active", situation: active,
    statement: "For active brain metastases in single-arm DESTINY-Breast12, 12-month progression-free survival from starting T-DXd was 59.6% overall and 60.1% for the CNS endpoint.",
    evidence: [
      { ...single, result: "mher2-db12-active-pfs", applicability: subset },
      { ...single, result: "mher2-db12-active-cns", applicability: subset, overlapNote },
    ],
  },
  {
    ...rate, id: "mher2-db12-stable", situation: stable,
    statement: "For stable brain metastases in single-arm DESTINY-Breast12, 12-month progression-free survival from starting T-DXd was 62.9% overall and 57.8% for the CNS endpoint.",
    evidence: [
      { ...single, result: "mher2-db12-stable-pfs", applicability: subset },
      { ...single, result: "mher2-db12-stable-cns", applicability: subset, overlapNote },
    ],
  },
  {
    id: "mher2-db12-ild", kind: "safety", situation: brain, intervention: tdxd, outcome: { endpoint: "adverse-event" },
    statement: "In the DESTINY-Breast12 brain metastasis cohort, investigators reported interstitial lung disease or pneumonitis in 16.0% on T-DXd, including fatal events in 2.3%.",
    evidence: [{ ...single, result: "mher2-db12-ild", applicability: db12 }],
  },
];
