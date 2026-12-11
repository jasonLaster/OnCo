import type { ClaimInput } from "@/lib/reasoning/argument";
import { STAGE_II_DMMR, STAGE_III, STAGE_III_DMMR } from "./situations";

/**
 * Mismatch repair-deficient (dMMR / MSI-high) colon cancer: lack of benefit from single-agent fluorouracil in stage II,
 * oxaliplatin benefit and nodal-stage prognosis in stage III, and adding atezolizumab to mFOLFOX6 in ATOMIC.
 */
const FU = ["fluorouracil"];
const OX = ["oxaliplatin"];
const FOLFOX = ["oxaliplatin", "fluorouracil"];
const ATEZO_FOLFOX = ["atezolizumab", "oxaliplatin", "fluorouracil"];

export const mmrAndIoClaims: ClaimInput[] = [
  {
    id: "colon-dmmr-stage2-no-fluorouracil-benefit",
    statement: "In stage II mismatch repair-deficient colon cancer, single-agent fluorouracil showed no disease-free survival benefit across stage II and III trials (hazard ratio 1.10, 95% CI 0.42 to 2.91, against 0.67 in mismatch repair-proficient tumours) and was associated with worse overall survival in Sargent's pooled stage II data set (hazard ratio 2.95, 95% CI 1.02 to 8.54).",
    kind: "effect",
    situation: STAGE_II_DMMR,
    outcome: { endpoint: "overall-survival" },
    intervention: FU,
    comparator: [],
    evidence: [
      { result: "sargent-os-hr-dmmr-stage2-pooled", direction: "supports", inference: "randomized-subgroup",
        applicability: { subgroup: "Pooled molecular subgroup across randomized trials of fluorouracil against surgery alone; not stated as prespecified." } },
      { result: "sargent-dfs-hr-dmmr", direction: "supports", inference: "randomized-subgroup",
        applicability: { clinicalStage: "Stage II and III combined.", endpoint: "Disease-free survival.",
          imprecise: "The interval spans 0.42 to 2.91 on 70 dMMR patients; it shows no benefit rather than proving harm.",
          subgroup: "Molecular subgroup across randomized trials; not stated as prespecified." },
        overlapNote: "The 457-patient trial set lies inside the 1,027-patient pooled set; the cohort registry cannot record the nesting because the pooled cohort also adds earlier trials." },
      { result: "sargent-dfs-hr-pmmr", direction: "supports", inference: "randomized-subgroup",
        applicability: { clinicalStage: "Stage II and III combined.", mismatchRepair: "Mismatch repair-proficient comparator group, cited to show fluorouracil worked in proficient disease in the same trials.",
          endpoint: "Disease-free survival.", subgroup: "Molecular subgroup across randomized trials; not stated as prespecified." } },
    ],
  },
  {
    id: "colon-dmmr-stage3-oxaliplatin-benefit",
    statement: "In stage III mismatch repair-deficient colon cancer, adding oxaliplatin to a fluoropyrimidine improved overall survival in ACCENT's pooled trials (adjusted hazard ratio 0.52, 95% CI 0.28 to 0.93), consistent with MOSAIC's smaller stage II and III subgroup (disease-free survival hazard ratio 0.48, 95% CI 0.20 to 1.12; overall survival 0.41, 95% CI 0.16 to 1.07).",
    kind: "effect",
    situation: STAGE_III_DMMR,
    outcome: { endpoint: "overall-survival" },
    intervention: OX,
    comparator: FU,
    evidence: [
      { result: "accent-msi-os-ahr-oxaliplatin-stage3", direction: "supports", inference: "randomized-subgroup",
        applicability: { subgroup: "Retrospective MSI subgroup across the two ACCENT trials testing fluoropyrimidine with or without oxaliplatin (185 patients); not stated as prespecified." } },
      { result: "mosaic-os-hr-dmmr-2015", direction: "supports", inference: "randomized-subgroup",
        applicability: { clinicalStage: "Stage II and III combined in MOSAIC's dMMR subgroup.",
          imprecise: "Wide interval (0.16 to 1.07) in a small dMMR subgroup.",
          subgroup: "Molecular subgroup of MOSAIC reported in the 10-year update; not stated as prespecified." },
        overlapNote: "MOSAIC is one of the two ACCENT trials pooling fluoropyrimidine with or without oxaliplatin, so these patients overlap; the cohort registry cannot record multiple parents." },
      { result: "mosaic-dfs-hr-dmmr-2015", direction: "supports", inference: "randomized-subgroup",
        applicability: { clinicalStage: "Stage II and III combined in MOSAIC's dMMR subgroup.", endpoint: "Disease-free survival.",
          imprecise: "Wide interval (0.20 to 1.12) in a small dMMR subgroup.",
          subgroup: "Molecular subgroup of MOSAIC reported in the 10-year update; not stated as prespecified." },
        overlapNote: "The same MOSAIC dMMR patients' disease-free survival." },
    ],
  },
  {
    id: "colon-dmmr-stage3-prognosis-by-nodes",
    statement: "Among people with stage III colon cancer treated with fluoropyrimidine plus oxaliplatin in ACCENT, microsatellite instability was associated with better overall survival in N1 disease (adjusted hazard ratio 0.66, 95% CI 0.46 to 0.95) but similar survival in N2 disease (adjusted hazard ratio 1.13, 95% CI 0.86 to 1.48).",
    kind: "prognosis",
    situation: STAGE_III,
    outcome: { endpoint: "overall-survival" },
    intervention: FOLFOX,
    evidence: [
      { result: "accent-msi-vs-mss-os-ahr-n1", direction: "supports", inference: "prognostic-association",
        applicability: { subgroup: "N1 nodal subgroup of the 4,250 oxaliplatin-treated patients; interaction with nodal stage P = 0.029." } },
      { result: "accent-msi-vs-mss-os-ahr-n2", direction: "supports", inference: "prognostic-association",
        applicability: { subgroup: "N2 nodal subgroup of the same 4,250-patient pooled analysis." } },
    ],
  },
  {
    id: "colon-dmmr-stage3-atomic-dfs",
    statement: "In resected stage III mismatch repair-deficient colon cancer, adding atezolizumab to mFOLFOX6 (followed by atezolizumab monotherapy) halved recurrence or death in ATOMIC (hazard ratio 0.50, 95% CI 0.35 to 0.73; 3-year disease-free survival 86.3% against 76.2%).",
    kind: "effect",
    situation: STAGE_III_DMMR,
    outcome: { endpoint: "disease-free-survival", timeOrigin: "randomization" },
    intervention: ATEZO_FOLFOX,
    comparator: FOLFOX,
    evidence: [
      { result: "atomic-dfs-hr-itt", direction: "supports", inference: "randomized-comparison", applicability: {} },
      { result: "atomic-dfs-3y-itt", direction: "supports", inference: "randomized-comparison", applicability: {},
        overlapNote: "The same patients' 3-year disease-free survival rates." },
    ],
  },
  {
    id: "colon-dmmr-stage3-atomic-os-immature",
    statement: "Overall survival in ATOMIC was not yet mature at a median follow-up of 45.8 months, with 5-year overall survival 89.7% with atezolizumab plus mFOLFOX6 against 87.9% with mFOLFOX6 alone (hazard ratio 0.90, 95% CI 0.55 to 1.47).",
    kind: "effect",
    situation: STAGE_III_DMMR,
    outcome: { endpoint: "overall-survival" },
    intervention: ATEZO_FOLFOX,
    comparator: FOLFOX,
    evidence: [
      { result: "atomic-os-hr-itt", direction: "supports", inference: "randomized-comparison",
        applicability: { imprecise: "The interval runs from 0.55 to 1.47 with 31 and 33 deaths; overall survival is not established.",
          immature: "The authors state that longer follow-up is required for mature overall survival estimates." } },
      { result: "atomic-os-5y-itt", direction: "supports", inference: "randomized-comparison",
        applicability: { immature: "Immature overall survival at 45.8 months' median follow-up." },
        overlapNote: "The same patients' 5-year overall survival rates." },
    ],
  },
  {
    id: "colon-dmmr-stage3-atomic-safety",
    statement: "In ATOMIC, grade 3 or 4 adverse events occurred in 84.1% of patients given atezolizumab plus mFOLFOX6 against 71.9% given mFOLFOX6 alone.",
    kind: "safety",
    situation: STAGE_III_DMMR,
    intervention: ATEZO_FOLFOX,
    comparator: FOLFOX,
    evidence: [
      { result: "atomic-grade3-4-adverse-events", direction: "supports", inference: "randomized-comparison", applicability: {} },
    ],
  },
];
