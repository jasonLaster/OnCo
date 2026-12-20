import batch from "../paper-results-fulltext-pool630-trials-2026-12-20.json";
import { definePool, type PoolDesign } from "./ingestion-pool";

const designs = {
  "gem2012-ms": {
    "slice": "myeloma-treatment",
    "population": {
      "cancer": "multiple-myeloma",
      "myelomaSetting": ["newly-diagnosed"],
      "myelomaTransplant": ["eligible"]
    },
    "intervention": ["bortezomib", "lenalidomide", "dexamethasone"],
    "comparator": [],
    "comparatorKind": "observation"
  },
  "ai-fu-cis": {
    "slice": "oesophageal-treatment",
    "population": {
      "cancer": "esophageal",
      "resectability": ["locally-advanced"],
      "oesophagealHistology": ["squamous"]
    },
    "intervention": ["paclitaxel", "fluorouracil"],
    "comparator": ["paclitaxel", "cisplatin"],
    "comparatorKind": "active"
  },
  "ai-fu-carbo": {
    "slice": "oesophageal-treatment",
    "population": {
      "cancer": "esophageal",
      "resectability": ["locally-advanced"],
      "oesophagealHistology": ["squamous"]
    },
    "intervention": ["paclitaxel", "fluorouracil"],
    "comparator": ["paclitaxel", "carboplatin"],
    "comparatorKind": "active"
  },
  "ai-three-arm": {
    "slice": "oesophageal-treatment",
    "population": {
      "cancer": "esophageal",
      "resectability": ["locally-advanced"],
      "oesophagealHistology": ["squamous"]
    },
    "intervention": ["paclitaxel", "fluorouracil"],
    "comparator": ["paclitaxel", "cisplatin", "carboplatin"],
    "comparatorKind": "active"
  },
  "exelox": {
    "slice": "gastric-gej-treatment",
    "population": {
      "cancer": "gastric",
      "phase": ["metastatic-first-line"],
      "resectability": ["locally-advanced", "metastatic"]
    },
    "intervention": ["oxaliplatin", "capecitabine"],
    "comparator": ["epirubicin", "oxaliplatin", "capecitabine"],
    "comparatorKind": "active"
  }
} as const satisfies Record<string, PoolDesign>;

const limits = {
  "gem2012-ms": "Observational biomarker substudy of newly diagnosed transplant-eligible patients in PETHEMA/GEM2012MENOS65 with stored serum samples; prognostic association only and not compared against bone-marrow minimal residual disease assays.",
  "ai-primary": "Three-arm Chinese superiority trial delivering a higher radiotherapy dose than Western standards; not powered for non-inferiority, and a subset of enrolled patients were restaged to stage IVb on radiology review.",
  "ai-safety": "Secondary safety analysis in a three-arm Chinese trial without multiplicity adjustment; Results text and the adverse-event table have minor count discrepancies for cisplatin neutropenia and carboplatin pneumonitis.",
  "exelox-primary": "Open-label Chinese phase three non-inferiority trial; modern first-line gastric cancer care adds targeted or immune checkpoint therapy where biomarker-eligible.",
  "exelox-pp": "Secondary per-protocol analysis excluding randomised patients who did not receive treatment, were ineligible, or lacked response evaluation.",
  "exelox-secondary": "Secondary endpoint in an open-label Chinese phase three trial; modern first-line gastric cancer care adds targeted or immune checkpoint therapy where biomarker-eligible.",
  "exelox-orr": "Secondary endpoint with conflicting rates between the abstract and Results text, and a printed P value that does not reproduce from simple two-by-two counts.",
  "exelox-safety": "Secondary safety analysis in the per-protocol population; the printed chi-square P value does not reproduce from simple two-by-two counts."
} as const;

export const pool630 = definePool({
  pool: 630,
  results: batch,
  designs,
  limits,
  additions: {
    "myeloma-treatment": {
      "cohorts": [
        {
          "id": "p630-gem2012-ms-baseline",
          "description": "First 223 of 458 newly diagnosed transplant-eligible multiple myeloma patients in PETHEMA/GEM2012MENOS65 with baseline serum samples",
          "n": 223
        },
        {
          "id": "p630-gem2012-ms-postind",
          "description": "PETHEMA/GEM2012MENOS65 mass spectrometry substudy patients with post-induction serum samples",
          "n": 183,
          "containedIn": "p630-gem2012-ms-baseline"
        },
        {
          "id": "p630-gem2012-ms-postasct",
          "description": "PETHEMA/GEM2012MENOS65 mass spectrometry substudy patients with post-ASCT serum samples",
          "n": 173,
          "containedIn": "p630-gem2012-ms-baseline"
        },
        {
          "id": "p630-gem2012-ms-postcons",
          "description": "PETHEMA/GEM2012MENOS65 mass spectrometry substudy patients with post-consolidation serum samples",
          "n": 173,
          "containedIn": "p630-gem2012-ms-baseline"
        },
        {
          "id": "p630-gem2012-ms-postcons-ifeneg",
          "description": "Immunofixation-negative PETHEMA/GEM2012MENOS65 patients after consolidation",
          "n": 127,
          "containedIn": "p630-gem2012-ms-postcons"
        }
      ],
      "bindings": [],
      "claims": [],
      "defeaters": []
    },
    "oesophageal-treatment": {
      "cohorts": [
        {
          "id": "p630-ai-escc-itt",
          "description": "Patients with locally advanced oesophageal squamous cell carcinoma randomised to paclitaxel plus fluorouracil, cisplatin, or carboplatin with definitive radiotherapy (NCT02459457)",
          "n": 321
        },
        {
          "id": "p630-yang-mie-analysed",
          "description": "Patients with oesophageal cancer undergoing minimally invasive oesophagectomy included in the final analysis of the Yang et al. t-ECRP pilot trial (215 of 250 randomised)",
          "n": 215
        }
      ],
      "bindings": [],
      "claims": [],
      "defeaters": []
    },
    "gastric-gej-treatment": {
      "cohorts": [
        {
          "id": "p630-exelox-itt",
          "description": "Patients with previously untreated advanced gastric cancer randomised to XELOX or EOX in EXELOX",
          "n": 448
        },
        {
          "id": "p630-exelox-pp",
          "description": "Per-protocol population in EXELOX (XELOX 213, EOX 215)",
          "n": 428,
          "containedIn": "p630-exelox-itt"
        }
      ],
      "bindings": [],
      "claims": [],
      "defeaters": []
    }
  },
  readings: [
    ["35157768-pfs-ife-postind", "gem2012-ms", "progression-free-survival", "gem2012-ms", "In PETHEMA/GEM2012MENOS65, among 183 newly diagnosed transplant-eligible multiple myeloma patients with post-induction serum samples, median progression-free survival from sample collection was 5.78 years for immunofixation-positive patients and not reached for immunofixation-negative patients."],
    ["35157768-pfs-ife-postasct", "gem2012-ms", "progression-free-survival", "gem2012-ms", "In PETHEMA/GEM2012MENOS65, among 173 newly diagnosed transplant-eligible multiple myeloma patients with post-ASCT serum samples, median progression-free survival from sample collection was 4.98 years for immunofixation-positive patients and not reached for immunofixation-negative patients."],
    ["35157768-pfs-ms-ifeneg-postcons", "gem2012-ms", "progression-free-survival", "gem2012-ms", "In PETHEMA/GEM2012MENOS65, among 127 immunofixation-negative newly diagnosed transplant-eligible multiple myeloma patients after consolidation, median progression-free survival from consolidation was 3.32 years in the 21 EXENT&FLC-MS-positive patients versus not reached in EXENT&FLC-MS-negative patients (P = 0.0008)."],

    ["35188552-os-hr-fu-cis", "ai-fu-cis", "overall-survival", "ai-primary", "In the NCT02459457 phase 3 trial in locally advanced oesophageal squamous cell carcinoma, the overall survival hazard ratio for paclitaxel plus fluorouracil versus paclitaxel plus cisplatin with definitive radiotherapy was 1.06 (95% confidence interval 0.71 to 1.60; P = 0.77). The interval crosses no effect."],
    ["35188552-os-hr-fu-carbo", "ai-fu-carbo", "overall-survival", "ai-primary", "In the NCT02459457 phase 3 trial in locally advanced oesophageal squamous cell carcinoma, the overall survival hazard ratio for paclitaxel plus fluorouracil versus paclitaxel plus carboplatin with definitive radiotherapy was 0.94 (95% confidence interval 0.63 to 1.40; P = 0.77). The interval crosses no effect."],
    ["35188552-os-3yr", "ai-three-arm", "overall-survival", "ai-primary", "In the NCT02459457 phase 3 trial in locally advanced oesophageal squamous cell carcinoma (107 per arm), 3-year overall survival was 57.2% (95% confidence interval 47.6% to 66.8%) with paclitaxel plus fluorouracil, 60.1% (50.5% to 69.7%) with paclitaxel plus cisplatin, and 56.5% (47.1% to 65.9%) with paclitaxel plus carboplatin."],
    ["35188552-pfs-3yr", "ai-three-arm", "progression-free-survival", "ai-primary", "In the NCT02459457 phase 3 trial in locally advanced oesophageal squamous cell carcinoma (107 per arm), 3-year progression-free survival was 50.3% (95% confidence interval 40.7% to 59.9%) with paclitaxel plus fluorouracil, 45.9% (36.3% to 55.5%) with paclitaxel plus cisplatin, and 46.4% (36.8% to 56.0%) with paclitaxel plus carboplatin."],
    ["35188552-ae-neutropenia-g34", "ai-three-arm", "adverse-event", "ai-safety", "In the NCT02459457 phase 3 trial in locally advanced oesophageal squamous cell carcinoma (107 per arm), acute grade 3 or 4 neutropenia occurred in 19 of 107 (17.8%) with paclitaxel plus fluorouracil, 69 of 107 (60.8%) as printed in Results text with paclitaxel plus cisplatin (with a minor count discrepancy against Table 2 noted in the source conflict), and 37 of 107 (34.6%) with paclitaxel plus carboplatin (P < 0.001)."],
    ["35188552-ae-thrombocytopenia-g34", "ai-three-arm", "adverse-event", "ai-safety", "In the NCT02459457 phase 3 trial in locally advanced oesophageal squamous cell carcinoma (107 per arm), acute grade 3 or 4 thrombocytopenia occurred in 4 of 107 (3.7%) with paclitaxel plus fluorouracil, 14 of 107 (13.1%) with paclitaxel plus cisplatin, and 5 of 107 (4.7%) with paclitaxel plus carboplatin (P = 0.01)."],
    ["35188552-ae-esophagitis-g2plus", "ai-three-arm", "adverse-event", "ai-safety", "In the NCT02459457 phase 3 trial in locally advanced oesophageal squamous cell carcinoma (107 per arm), acute grade 2 or higher esophagitis occurred in 46 of 107 (43.0%) with paclitaxel plus fluorouracil, 29 of 107 (27.1%) with paclitaxel plus cisplatin, and 44 of 107 (41.1%) with paclitaxel plus carboplatin (P = 0.03)."],
    ["35188552-ae-pneumonitis-g2plus", "ai-three-arm", "adverse-event", "ai-safety", "In the NCT02459457 phase 3 trial in locally advanced oesophageal squamous cell carcinoma (107 per arm), acute grade 2 or higher pneumonitis occurred in 28 of 107 (26.2%) with paclitaxel plus fluorouracil, 5 of 107 (4.7%) with paclitaxel plus cisplatin, and 22 of 107 (21.5%) as printed in Results text with paclitaxel plus carboplatin (with a minor count discrepancy against Table 2 noted in the source conflict; P < 0.001)."],
    ["35188552-ae-late-esophagitis", "ai-three-arm", "late-normal-tissue-effect", "ai-safety", "In the NCT02459457 phase 3 trial in locally advanced oesophageal squamous cell carcinoma (107 per arm), late esophagitis occurred in 17 of 107 (15.9%) with paclitaxel plus fluorouracil, 8 of 107 (7.5%) with paclitaxel plus cisplatin, and 6 of 107 (5.6%) with paclitaxel plus carboplatin (P = 0.03)."],

    ["35212487-pfs-itt-hr", "exelox", "progression-free-survival", "exelox-primary", "In EXELOX, for previously untreated advanced gastric cancer (448 randomised), the intention-to-treat progression-free survival hazard ratio for XELOX versus EOX was 0.989 (95% confidence interval 0.812 to 1.203; one-sided non-inferiority P = 0.003 against a 1.30 margin)."],
    ["35212487-pfs-itt-median", "exelox", "progression-free-survival", "exelox-primary", "In EXELOX, for previously untreated advanced gastric cancer, median intention-to-treat progression-free survival was 5.0 months (95% confidence interval 4.5 to 6.0 months) with XELOX (222 patients) and 5.5 months (5.0 to 6.0 months) with EOX (226 patients)."],
    ["35212487-pfs-pp-hr", "exelox", "progression-free-survival", "exelox-pp", "In EXELOX, in the per-protocol set for previously untreated advanced gastric cancer, the progression-free survival hazard ratio for XELOX versus EOX was 0.983 (95% confidence interval 0.807 to 1.198; one-sided non-inferiority P = 0.003)."],
    ["35212487-os-itt-hr", "exelox", "overall-survival", "exelox-secondary", "In EXELOX, for previously untreated advanced gastric cancer (448 randomised), the intention-to-treat overall survival hazard ratio for XELOX versus EOX was 1.098 (95% confidence interval 0.893 to 1.350; P = 0.384). The interval crosses no effect."],
    ["35212487-os-itt-median", "exelox", "overall-survival", "exelox-secondary", "In EXELOX, for previously untreated advanced gastric cancer, median intention-to-treat overall survival was 12.0 months (95% confidence interval 10.4 to 14.0 months) with XELOX (222 patients) and 12.0 months (11.0 to 14.0 months) with EOX (226 patients)."],
    ["35212487-os-pp-hr", "exelox", "overall-survival", "exelox-pp", "In EXELOX, in the per-protocol set for previously untreated advanced gastric cancer, the overall survival hazard ratio for XELOX versus EOX was 1.071 (95% confidence interval 0.867 to 1.323; P = 0.529). The interval crosses no effect."],
    ["35212487-orr-itt", "exelox", "objective-response", "exelox-orr", "In EXELOX, for previously untreated advanced gastric cancer, Results text reports objective response rates of 39.0% with XELOX and 47.4% with EOX (P = 0.291), whereas the abstract reports lower intention-to-treat rates (noted in the source conflict)."],
    ["35212487-ae-g34-any", "exelox", "adverse-event", "exelox-safety", "In EXELOX, in the per-protocol set for previously untreated advanced gastric cancer, grade 3 or 4 adverse events occurred in 90 of 213 patients (42.2%) with XELOX and 156 of 215 patients (72.5%) with EOX (printed P = 0.001)."]
  ],
  rules: {
    kind: r => r.endpointType === "safety" ? "safety"
      : r.kind === "relative-effect" && r.analysisSet === "intention-to-treat" ? "effect"
      : "rate",
    inference: r => r.groupBasis === "measured-characteristic" ? "prognostic-association"
      : r.endpointType === "safety" ? "rate-description"
      : r.kind === "relative-effect" && r.analysisSet === "intention-to-treat" ? "randomized-comparison"
      : "rate-description",
  },
});
