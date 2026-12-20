import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool612-2026-12-20.json";
import {
  DEFAULT_RULES,
  definePool,
  type PoolDesign,
  type PoolReading,
  type SliceAdditions,
} from "./ingestion-pool";

// Pool 612 (wave 2026-12-w90):
// - PMID 37316692 (PMC10423102, NCT02474355): ASTRIS Chinese subgroup of single-arm osimertinib in
//   EGFR T790M-positive advanced NSCLC -> bound in metastatic-nsclc (except TTD, which has no exact endpoint).
// - PMID 37343145 (PMC10712717, NCT02609828): Phase 3 placebo-controlled trial of tanezumab for cancer
//   pain due to bone metastasis across mixed tumour types -> kept unbound at paper level (no supportive-care
//   pain slice or tanezumab intervention token).
// - PMID 37337155 (RAMIRIS protocol) and PMID 37347393 (DeFi blinded GODDESS psychometric validation):
//   no clinical cancer trial treatment results; reported for --no-cancer-results disposition.

const nsclcLaterLine = {
  cancer: "nsclc",
  clinicalStage: ["III", "IV"],
  phase: ["metastatic-later-line"],
} as const satisfies Situation;

const additions = {
  "metastatic-nsclc": {
    cohorts: [
      {
        id: "p612-astris-cn",
        n: 1350,
        description:
          "ASTRIS Chinese full analysis set (NCT02474355): Chinese adults with stage IIIB or IV EGFR T790M-positive NSCLC after prior EGFR tyrosine kinase inhibitor therapy who received at least one dose of osimertinib.",
      },
      {
        id: "p612-astris-cn-resp",
        containedIn: "p612-astris-cn",
        n: 1322,
        description:
          "ASTRIS Chinese response-evaluable set: patients in the full analysis set with at least one documented investigator response assessment.",
      },
      {
        id: "p612-astris-cn-tissue",
        containedIn: "p612-astris-cn",
        n: 783,
        description:
          "ASTRIS Chinese patients with EGFR T790M detected on tumour tissue specimens.",
      },
      {
        id: "p612-astris-cn-plasma",
        containedIn: "p612-astris-cn",
        n: 567,
        description:
          "ASTRIS Chinese patients with EGFR T790M detected on blood plasma specimens.",
      },
      {
        id: "p612-astris-cn-cns",
        containedIn: "p612-astris-cn",
        n: 341,
        description:
          "ASTRIS Chinese patients with central nervous system (brain or leptomeningeal) metastases on baseline imaging.",
      },
      {
        id: "p612-astris-cn-nocns",
        containedIn: "p612-astris-cn",
        n: 433,
        description:
          "ASTRIS Chinese patients without central nervous system metastases on baseline imaging.",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const designs = {
  astris: {
    slice: "metastatic-nsclc",
    population: nsclcLaterLine,
    intervention: ["osimertinib"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Osimertinib once daily after prior EGFR tyrosine kinase inhibitor therapy with confirmed T790M",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  pfs: "Progression-free survival was investigator-assessed without a stated time origin, patients transitioning to commercial osimertinib after national reimbursement were censored, and overall survival was too immature to report.",
  pfsSubgroup: "This subgroup estimate was descriptive without a formal interaction test, time origin was not stated, and patients transitioning to commercial osimertinib after national reimbursement were censored.",
  orr: "Clinical response was investigator-assessed per institutional standards rather than blinded central review, and tumour shrinkage alone does not establish overall survival.",
  orrSubgroup: "Subgroup response rates were reported as percentages without subgroup denominators or a formal interaction test, and responses were investigator-assessed per institutional standards.",
  safety: "Safety reporting was restricted to protocol-defined adverse events (serious events, events leading to dose modification, discontinuation, or death, and interstitial lung disease or QTc prolongation events), and censoring upon transition to commercial drug may have underestimated exposure.",
} as const;

const readings: readonly PoolReading<keyof typeof designs, keyof typeof limits>[] = [
  [
    "p612-astris-pfs",
    "astris",
    "progression-free-survival",
    "pfs",
    "In the ASTRIS Chinese subgroup of 1,350 patients with EGFR T790M-positive advanced non-small-cell lung cancer treated with osimertinib, 1,059 patients (78.4%) had disease progression or death and median progression-free survival was 11.7 months (95% CI 11.1 to 12.5).",
  ],
  [
    "p612-astris-pfs-tissue",
    "astris",
    "progression-free-survival",
    "pfsSubgroup",
    "In the ASTRIS Chinese subgroup with EGFR T790M detected on tissue testing (n = 783), median progression-free survival with osimertinib was 13.1 months (95% CI 12.5 to 13.8).",
  ],
  [
    "p612-astris-pfs-plasma",
    "astris",
    "progression-free-survival",
    "pfsSubgroup",
    "In the ASTRIS Chinese subgroup with EGFR T790M detected on plasma testing (n = 567), median progression-free survival with osimertinib was 10.0 months (95% CI 9.5 to 11.0).",
  ],
  [
    "p612-astris-pfs-cns",
    "astris",
    "progression-free-survival",
    "pfsSubgroup",
    "In the ASTRIS Chinese subgroup with baseline central nervous system metastases (n = 341), median progression-free survival with osimertinib was 11.0 months (95% CI 9.7 to 12.4).",
  ],
  [
    "p612-astris-pfs-nocns",
    "astris",
    "progression-free-survival",
    "pfsSubgroup",
    "In the ASTRIS Chinese subgroup without baseline central nervous system metastases (n = 433), median progression-free survival with osimertinib was 12.5 months (95% CI 10.7 to 13.8).",
  ],
  [
    "p612-astris-orr",
    "astris",
    "objective-response",
    "orr",
    "In the ASTRIS Chinese response-evaluable set (n = 1,322) of patients with EGFR T790M-positive advanced non-small-cell lung cancer treated with osimertinib, 736 patients (55.7%, 95% CI 52.9 to 58.4) had an investigator-assessed clinical response.",
  ],
  [
    "p612-astris-orr-sample",
    "astris",
    "objective-response",
    "orrSubgroup",
    "In the ASTRIS Chinese response-evaluable set treated with osimertinib, investigator-assessed clinical response rates were 60.4% (95% CI 56.9 to 63.9) with tissue T790M testing and 48.9% (95% CI 44.6 to 53.2) with plasma T790M testing.",
  ],
  [
    "p612-astris-orr-cns",
    "astris",
    "objective-response",
    "orrSubgroup",
    "In the ASTRIS Chinese response-evaluable set treated with osimertinib, investigator-assessed clinical response rates were 58.2% (95% CI 52.7 to 63.6) with baseline central nervous system metastases and 57.9% (95% CI 53.0 to 62.6) without.",
  ],
  [
    "p612-astris-ae-grade3",
    "astris",
    "adverse-event",
    "safety",
    "In the ASTRIS Chinese full analysis set (n = 1,350) treated with osimertinib for EGFR T790M-positive advanced non-small-cell lung cancer, 308 of 1,350 patients (22.8%) reported a protocol-defined adverse event of grade 3 or higher.",
  ],
  [
    "p612-astris-ae-disc",
    "astris",
    "treatment-discontinuation",
    "safety",
    "In the ASTRIS Chinese full analysis set (n = 1,350) treated with osimertinib for EGFR T790M-positive advanced non-small-cell lung cancer, 95 of 1,350 patients (7.0%) had a protocol-defined adverse event leading to treatment discontinuation.",
  ],
  [
    "p612-astris-ae-sae",
    "astris",
    "adverse-event",
    "safety",
    "In the ASTRIS Chinese full analysis set (n = 1,350) treated with osimertinib for EGFR T790M-positive advanced non-small-cell lung cancer, 297 of 1,350 patients (22.0%) had a serious adverse event.",
  ],
  [
    "p612-astris-ae-tr-sae",
    "astris",
    "adverse-event",
    "safety",
    "In the ASTRIS Chinese full analysis set (n = 1,350) treated with osimertinib for EGFR T790M-positive advanced non-small-cell lung cancer, 52 of 1,350 patients (3.9%) had a treatment-related serious adverse event.",
  ],
  [
    "p612-astris-ae-death",
    "astris",
    "adverse-event",
    "safety",
    "In the ASTRIS Chinese full analysis set (n = 1,350) treated with osimertinib for EGFR T790M-positive advanced non-small-cell lung cancer, 92 of 1,350 patients (6.8%) had an adverse event leading to death.",
  ],
  [
    "p612-astris-ae-tr-death",
    "astris",
    "adverse-event",
    "safety",
    "In the ASTRIS Chinese full analysis set (n = 1,350) treated with osimertinib for EGFR T790M-positive advanced non-small-cell lung cancer, 14 of 1,350 patients (1.0%) had a treatment-related adverse event leading to death.",
  ],
];

export const pool612 = definePool({
  pool: 612,
  results: batch,
  additions,
  designs,
  limits,
  readings,
  rules: {
    ...DEFAULT_RULES,
    kind: (r) => (r.endpointType === "safety" ? "safety" : "rate"),
    inference: (r) => (r.endpointType === "safety" ? "rate-description" : "single-arm"),
    uncontrolled: {
      when: () => true,
      note: "ASTRIS was an open-label, single-arm real-world study with no concurrent control arm.",
    },
  },
});
