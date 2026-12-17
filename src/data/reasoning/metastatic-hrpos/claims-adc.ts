import type { ClaimInput } from "@/lib/reasoning/argument";
import { expressing, later, low, ultralow } from "./situations";

const tdxd = ["trastuzumab-deruxtecan"];
const sg = ["sacituzumab-govitecan"];
const os = { endpoint: "overall-survival", timeOrigin: "randomization" } as const;
const pfs = { endpoint: "progression-free-survival", timeOrigin: "randomization" } as const;
const subgroup = { inference: "randomized-subgroup", direction: "supports" } as const;
const clinicalStage = "TROPiCS-02 also admitted inoperable locally recurrent disease.";

export const adcClaims: ClaimInput[] = [
  {
    id: "mhrpos-tdxd-low-before-chemo", kind: "effect", situation: low, intervention: tdxd, outcome: pfs,
    statement: "After endocrine therapy and before metastatic chemotherapy, trastuzumab deruxtecan prolonged median progression-free survival in HER2-low disease in DESTINY-Breast06 (13.2 versus 8.1 months with chemotherapy, hazard ratio 0.62, 95% CI 0.52 to 0.75).",
    evidence: [{ ...subgroup, result: "mhrpos-db06-low-pfs" }],
  },
  {
    id: "mhrpos-tdxd-ultralow-before-chemo", kind: "effect", situation: ultralow, intervention: tdxd, outcome: pfs,
    statement: "Before metastatic chemotherapy, the exploratory HER2-ultralow analysis in the DESTINY-Breast06 drug label favoured trastuzumab deruxtecan but remained uncertain (progression-free survival hazard ratio 0.76, 95% CI 0.49 to 1.17).",
    evidence: [{ ...subgroup, result: "mhrpos-db06-ultralow-pfs", applicability: {
      analysis: "The label reports an exploratory analysis. The primary test was in HER2-low disease.",
      subgroup: "The label identifies the subgroup by membrane staining at IHC 0 and does not specify a separate prespecified efficacy test.",
      imprecise: "The interval includes no effect and a higher hazard of progression or death.",
    } }],
  },
  {
    id: "mhrpos-tdxd-ild", kind: "safety", situation: expressing, intervention: tdxd, outcome: { endpoint: "adverse-event" },
    statement: "In DESTINY-Breast06, adjudicated interstitial lung disease or pneumonitis occurred in 11.3% on trastuzumab deruxtecan and 0.2% on chemotherapy, with fatal cases on trastuzumab deruxtecan.",
    evidence: [{ result: "mhrpos-db06-ild", direction: "supports", inference: "rate-description" }],
  },
  {
    id: "mhrpos-tdxd-low-after-chemo", kind: "effect", situation: low, intervention: tdxd, outcome: pfs,
    statement: "After chemotherapy in the HR-positive, HER2-low cohort of DESTINY-Breast04, median progression-free survival was 10.1 months with trastuzumab deruxtecan versus 5.4 with chemotherapy (hazard ratio 0.51).",
    evidence: [{ ...subgroup, result: "mhrpos-db04-pfs" }],
  },
  {
    id: "mhrpos-tdxd-low-os", kind: "effect", situation: low, intervention: tdxd, outcome: os,
    statement: "In the HR-positive cohort of DESTINY-Breast04 after chemotherapy, the hazard ratio for death with trastuzumab deruxtecan versus chemotherapy was 0.64 at the first analysis and 0.69 at longer follow-up (95% CI 0.55 to 0.87).",
    evidence: [
      { ...subgroup, result: "mhrpos-db04-os" },
      { ...subgroup, result: "mhrpos-db04-os-primary", applicability: { superseded: "The first report established the survival benefit. The extended follow-up updates the same comparison." },
        overlapNote: "Both reports use the HR-positive cohort as classified at randomisation." },
    ],
  },
  {
    id: "mhrpos-sg-pfs", kind: "effect", situation: later, intervention: sg, outcome: pfs,
    statement: "In heavily pretreated endocrine-resistant disease, sacituzumab govitecan delayed progression or death compared with chemotherapy in TROPiCS-02 (hazard ratio 0.66, 95% CI 0.53 to 0.83).",
    evidence: [{ result: "mhrpos-tropics-pfs", direction: "supports", inference: "randomized-comparison", applicability: { clinicalStage } }],
  },
  {
    id: "mhrpos-sg-os", kind: "effect", situation: later, intervention: sg, outcome: os,
    statement: "After endocrine therapy, CDK4/6 inhibition, a taxane and extensive chemotherapy, sacituzumab govitecan improved overall survival in TROPiCS-02 (median 14.4 versus 11.2 months with chemotherapy, hazard ratio 0.79).",
    evidence: [{ result: "mhrpos-tropics-os", direction: "supports", inference: "randomized-comparison", applicability: { clinicalStage } }],
  },
  {
    id: "mhrpos-sg-neutropenia", kind: "safety", situation: later, intervention: sg, outcome: { endpoint: "adverse-event" },
    statement: "In TROPiCS-02, grade 3 or worse treatment-related neutropenia occurred in 51% with sacituzumab govitecan and 38% with chemotherapy.",
    evidence: [{ result: "mhrpos-tropics-neutropenia", direction: "supports", inference: "rate-description", applicability: { clinicalStage } }],
  },
  {
    id: "mhrpos-adc-translation", kind: "translation", situation: low,
    statement: "The separate survival gains against chemotherapy do not establish the benefit of giving these two antibody-drug conjugates in either order.",
    premises: ["mhrpos-tdxd-low-os", "mhrpos-sg-os", "mhrpos-no-adc-order"],
    assumptions: [{
      id: "sensitivity-unchanged-after-first-conjugate", kind: "effect-homogeneity",
      statement: "Using a trial estimate for the second conjugate assumes that exposure to the first leaves sensitivity unchanged despite both payloads inhibiting topoisomerase I.",
      from: ["mhrpos-tdxd-low-os", "mhrpos-sg-os"],
      bridges: ["her2LowStatus"], carries: "relative-effect", failsTo: "smaller-effect",
      untestedPer: "mhrpos-no-adc-order",
    }],
  },
];
