import batch from "../paper-results-fulltext-pool693-breast-nsclc-2026-12-20.json";
import { definePool, DEFAULT_RULES } from "./ingestion-pool";

// PMID 24921915 (Cao et al. MYO10 breast cancer specimens) reports cross-sectional biomarker and
// clinicopathological associations without a matching clinical decision endpoint, so its results
// remain unbound at paper level. Model-discrimination, diagnostic-accuracy, and correlation rows
// in 36961981, 41266347, and 42056508 are likewise preserved as structured paper-level results.
export const pool693 = definePool({
  pool: 693,
  results: batch,
  designs: {
    krishnamurthyTnbc: {
      slice: "tnbc-residual",
      population: {
        cancer: "breast-cancer",
        receptorStatus: ["triple-negative"],
        phase: ["neoadjuvant"],
        neoadjuvantAnthracyclineTaxane: ["given"],
      },
      intervention: [{ kind: "strategy", id: "anthracycline-taxane-neoadjuvant-chemotherapy" }],
      comparator: [],
      comparatorKind: "none",
      regimen: "Anthracycline and taxane neoadjuvant chemotherapy followed by surgical resection",
    },
    artemisTnbc: {
      slice: "tnbc-residual",
      population: {
        cancer: "breast-cancer",
        receptorStatus: ["triple-negative"],
        clinicalStage: ["I", "II", "III"],
        phase: ["neoadjuvant"],
        neoadjuvantAnthracyclineTaxane: ["given"],
      },
      intervention: ["doxorubicin", "cyclophosphamide", "paclitaxel"],
      comparator: [],
      comparatorKind: "none",
      regimen: "Doxorubicin and cyclophosphamide for four cycles followed by weekly paclitaxel for 12 doses",
    },
    tracerxPeaceNsclc: {
      slice: "nsclc-resected",
      population: {
        cancer: "nsclc",
        phase: ["adjuvant-after-primary-surgery"],
      },
      intervention: [{ kind: "strategy", id: "primary-surgical-resection" }],
      comparator: [],
      comparatorKind: "none",
      regimen: "Primary surgical resection with longitudinal TRACERx and PEACE autopsy follow-up",
    },
  },
  additions: {
    "tnbc-residual": {
      cohorts: [
        {
          id: "p693-krishnamurthy-tnbc-train",
          n: 165,
          description: "Krishnamurthy and colleagues, TNBC patients receiving anthracycline and taxane neoadjuvant chemotherapy (training cohort)",
        },
        {
          id: "p693-krishnamurthy-tnbc-test",
          n: 78,
          description: "Krishnamurthy and colleagues, TNBC patients receiving anthracycline and taxane neoadjuvant chemotherapy (held-out testing cohort)",
        },
        {
          id: "p693-artemis-dcemri-all",
          n: 287,
          description: "ARTEMIS prospective trial (NCT02276443), stage I to III TNBC patients with serial DCE-MRI during standard neoadjuvant AC and weekly paclitaxel",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
    "nsclc-resected": {
      cohorts: [
        {
          id: "p693-tracerx-peace-nsclc-24",
          trial: "tracerx",
          n: 24,
          description: "TRACERx-PEACE lung research-autopsy cohort, operable stage I to III NSCLC patients with longitudinal primary and metastatic WES",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
  },
  readings: [
    [
      "36961981-pcr-training",
      "krishnamurthyTnbc",
      "pathologic-complete-response",
      "Single-institution retrospective cohort without a concurrent comparator arm.",
      "In the Krishnamurthy and colleagues triple-negative breast cancer training cohort receiving anthracycline and taxane neoadjuvant chemotherapy, pathologic complete response occurred in 60 of 165 patients.",
    ],
    [
      "36961981-pcr-testing",
      "krishnamurthyTnbc",
      "pathologic-complete-response",
      "Single-institution retrospective cohort without a concurrent comparator arm.",
      "In the Krishnamurthy and colleagues triple-negative breast cancer testing cohort receiving anthracycline and taxane neoadjuvant chemotherapy, pathologic complete response occurred in 31 of 78 patients.",
    ],
    [
      "41266347-pcr-overall",
      "artemisTnbc",
      "pathologic-complete-response",
      "Prospective single-arm imaging substudy excluding patients who received experimental targeted therapies or lacked serial MRI scans.",
      "In the ARTEMIS stage I to III triple-negative breast cancer DCE-MRI cohort receiving neoadjuvant doxorubicin, cyclophosphamide, and weekly paclitaxel, pathologic complete response occurred in 132 of 287 patients (46%).",
    ],
    [
      "41266347-pcr-cohorts",
      "artemisTnbc",
      "pathologic-complete-response",
      "Prospective single-arm imaging substudy split into discovery and validation cohorts without randomised treatment comparison.",
      "In the ARTEMIS stage I to III triple-negative breast cancer DCE-MRI cohort, pathologic complete response occurred in 64 of 145 patients (44.1%) in the discovery cohort and 68 of 142 patients (47.9%) in the validation cohort (chi-squared P = 0.524).",
    ],
    [
      "42056508-dfs",
      "tracerxPeaceNsclc",
      "disease-free-survival",
      "Small research-autopsy cohort restricted to patients who died and underwent autopsy with passing whole-exome sequencing, which selects for fatal relapse.",
      "In the TRACERx-PEACE lung autopsy cohort of 24 patients with operable non-small-cell lung cancer, median disease-free survival from registration was 11 months (interquartile range 6 to 18 months).",
    ],
    [
      "42056508-os",
      "tracerxPeaceNsclc",
      "overall-survival",
      "Small research-autopsy cohort restricted to patients who died and underwent autopsy with passing whole-exome sequencing, which selects for fatal relapse.",
      "In the TRACERx-PEACE lung autopsy cohort of 24 patients with operable non-small-cell lung cancer, median overall survival from registration was 29 months (interquartile range 16 to 46 months).",
    ],
  ],
  rules: {
    ...DEFAULT_RULES,
    kind: () => "rate",
    inference: (r) =>
      r.id === "41266347-pcr-overall"
        ? "single-arm"
        : r.id === "41266347-pcr-cohorts"
          ? "observational-comparison"
          : "observational-rate",
    uncontrolled: {
      when: () => true,
      note: "Single-group cohort with no concurrent comparator arm.",
    },
  },
});
