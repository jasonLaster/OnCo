import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool646-trials-2026-12-20.json";
import { definePool, type PoolDesign } from "./ingestion-pool";

const platinumChemo = { kind: "strategy", id: "platinum-doublet-chemotherapy" } as const;
const alloHsct = { kind: "procedure", id: "stem-cell-transplant" } as const;

const empowerAll: Situation = {
  cancer: "nsclc",
  clinicalStage: ["III", "IV"],
  phase: ["metastatic-first-line"],
  driverAlteration: ["no-egfr-alk"],
};
const empowerSq: Situation = { ...empowerAll, nsclcHistology: ["squamous"] };
const empowerNonsq: Situation = { ...empowerAll, nsclcHistology: ["non-squamous"] };

const sorafenibPop: Situation = {
  cancer: "aml",
  amlSetting: ["first-remission"],
  flt3Status: ["itd-positive"],
};

const kamillaPop: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["her2-positive"],
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
};

const designs = {
  empower: {
    slice: "metastatic-nsclc",
    population: empowerAll,
    intervention: ["cemiplimab", platinumChemo],
    comparator: [platinumChemo],
    comparatorKind: "placebo",
  },
  empowerSq: {
    slice: "metastatic-nsclc",
    population: empowerSq,
    intervention: ["cemiplimab", platinumChemo],
    comparator: [platinumChemo],
    comparatorKind: "placebo",
  },
  empowerNonsq: {
    slice: "metastatic-nsclc",
    population: empowerNonsq,
    intervention: ["cemiplimab", platinumChemo],
    comparator: [platinumChemo],
    comparatorKind: "placebo",
  },
  empowerSingle: {
    slice: "metastatic-nsclc",
    population: empowerAll,
    intervention: ["cemiplimab", platinumChemo],
    comparator: [],
    comparatorKind: "none",
  },
  sorafenib: {
    slice: "aml-mds-treatment",
    population: sorafenibPop,
    intervention: ["sorafenib", alloHsct],
    comparator: [alloHsct],
    comparatorKind: "observation",
  },
  sorafenibSingle: {
    slice: "aml-mds-treatment",
    population: sorafenibPop,
    intervention: ["sorafenib", alloHsct],
    comparator: [],
    comparatorKind: "none",
  },
  kamilla: {
    slice: "metastatic-her2",
    population: kamillaPop,
    intervention: ["trastuzumab-emtansine"],
    comparator: [],
    comparatorKind: "none",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  empowerInterim:
    "EMPOWER-Lung-3 stopped early at the second interim analysis per independent data monitoring committee recommendation.",
  empowerSecondary:
    "Secondary endpoint from EMPOWER-Lung-3, which stopped early at the second interim analysis.",
  empowerSubgroup:
    "Exploratory subgroup analysis from EMPOWER-Lung-3; the study was not powered to establish efficacy within histology subgroups.",
  empowerSafety:
    "Descriptive safety counts in the EMPOWER-Lung-3 treated population; treatment exposure was longer in the cemiplimab plus chemotherapy arm.",
  sorafenibPrimary:
    "Secondary analysis of an open-label phase three trial conducted at seven hospitals in China; confidence intervals cross no effect.",
  sorafenibSecondary:
    "Secondary transplant outcome from an open-label phase three trial conducted at seven hospitals in China.",
  sorafenibSafety:
    "Single-arm descriptive tolerance count in patients assigned to sorafenib maintenance after allogeneic transplantation.",
  kamillaSafety:
    "Descriptive safety analysis from a single-arm phase three b study with no comparator arm and no formal statistical comparison between cohorts.",
  kamillaEfficacy:
    "Secondary efficacy endpoint from a single-arm phase three b study with no comparator arm; time origin was not stated.",
} as const;

// ultraCars (36074703) SLN identification rate and surgical metrics, EMPOWER-Lung-3 DOR,
// and NCT02474290 relapse and GRFS remain unbound at paper level (no exact matching endpoint ID).
export const pool646 = definePool({
  pool: 646,
  results: batch,
  designs,
  limits,
  additions: {
    "metastatic-nsclc": {
      cohorts: [
        {
          id: "p646-empower-lung3-itt",
          n: 466,
          description:
            "Untreated stage III or IV non-small-cell lung cancer without EGFR, ALK or ROS1 aberrations randomised in EMPOWER-Lung-3",
        },
        {
          id: "p646-empower-lung3-safety",
          n: 465,
          description: "EMPOWER-Lung-3 safety population receiving at least one dose of study treatment",
          containedIn: "p646-empower-lung3-itt",
        },
        {
          id: "p646-empower-lung3-squamous",
          n: 200,
          description: "EMPOWER-Lung-3 subgroup with squamous histology",
          containedIn: "p646-empower-lung3-itt",
        },
        {
          id: "p646-empower-lung3-nonsquamous",
          n: 266,
          description: "EMPOWER-Lung-3 subgroup with non-squamous histology",
          containedIn: "p646-empower-lung3-itt",
        },
        {
          id: "p646-empower-lung3-responders",
          n: 170,
          description: "EMPOWER-Lung-3 patients with confirmed objective response",
          containedIn: "p646-empower-lung3-itt",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
    "aml-mds-treatment": {
      cohorts: [
        {
          id: "p646-sorafenib-aml-itt",
          n: 202,
          description:
            "Adults with FLT3-ITD acute myeloid leukaemia randomised to sorafenib maintenance or control after first allogeneic stem cell transplantation in NCT02474290",
        },
        {
          id: "p646-sorafenib-aml-arm",
          n: 100,
          description: "Patients assigned to post-transplantation sorafenib maintenance in NCT02474290",
          containedIn: "p646-sorafenib-aml-itt",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
    "breast-surgery": {
      cohorts: [
        {
          id: "p646-ultracars-itt",
          n: 330,
          description:
            "Patients with clinically node-negative early breast cancer randomised to ultrasound-assisted carbon nanoparticle suspension mapping or dual-tracer mapping in ultraCars",
        },
        {
          id: "p646-ultracars-identified",
          n: 314,
          description: "ultraCars patients with at least one sentinel lymph node identified",
          containedIn: "p646-ultracars-itt",
        },
        {
          id: "p646-ultracars-nact",
          n: 79,
          description: "ultraCars subgroup who underwent neoadjuvant chemotherapy",
          containedIn: "p646-ultracars-itt",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
    "metastatic-her2": {
      cohorts: [
        {
          id: "p646-kamilla-itt",
          n: 2185,
          description:
            "Patients with previously treated HER2-positive locally advanced or metastatic breast cancer enrolled in KAMILLA cohorts one and two",
        },
        {
          id: "p646-kamilla-safety",
          n: 2183,
          description: "KAMILLA treated safety population receiving at least one dose of trastuzumab emtansine",
          containedIn: "p646-kamilla-itt",
        },
        {
          id: "p646-kamilla-c1-itt",
          n: 2003,
          description: "KAMILLA global cohort intention-to-treat population",
          containedIn: "p646-kamilla-itt",
        },
        {
          id: "p646-kamilla-c2-itt",
          n: 182,
          description: "KAMILLA Asia cohort intention-to-treat population",
          containedIn: "p646-kamilla-itt",
        },
        {
          id: "p646-kamilla-c1-measurable",
          n: 1613,
          description: "KAMILLA global cohort patients with measurable disease at baseline",
          containedIn: "p646-kamilla-c1-itt",
        },
        {
          id: "p646-kamilla-c2-measurable",
          n: 169,
          description: "KAMILLA Asia cohort patients with measurable disease at baseline",
          containedIn: "p646-kamilla-c2-itt",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
  },
  readings: [
    // 36008722 EMPOWER-Lung-3
    [
      "36008722-os-hr",
      "empower",
      "overall-survival",
      "empowerInterim",
      "In EMPOWER-Lung-3 for untreated advanced non-small-cell lung cancer without EGFR, ALK or ROS1 alterations, cemiplimab plus chemotherapy lowered the hazard of death compared with placebo plus chemotherapy (HR 0.71, 95% CI 0.53 to 0.93; P = 0.014; 214 deaths in 466 patients).",
    ],
    [
      "36008722-os-median",
      "empower",
      "overall-survival",
      "empowerInterim",
      "In EMPOWER-Lung-3 for untreated advanced non-small-cell lung cancer, median overall survival was 21.9 months (95% CI 15.5 to not evaluable) with cemiplimab plus chemotherapy versus 13.0 months (95% CI 11.9 to 16.1) with placebo plus chemotherapy.",
    ],
    [
      "36008722-os-12m",
      "empower",
      "overall-survival",
      "empowerSecondary",
      "In EMPOWER-Lung-3 for untreated advanced non-small-cell lung cancer, estimated 12-month overall survival was 65.7% (95% CI 59.9 to 70.9) with cemiplimab plus chemotherapy versus 56.1% (95% CI 47.5 to 63.8) with placebo plus chemotherapy.",
    ],
    [
      "36008722-os-squamous-hr",
      "empowerSq",
      "overall-survival",
      "empowerSubgroup",
      "In the EMPOWER-Lung-3 squamous non-small-cell lung cancer subgroup (n = 200), the overall survival hazard ratio for cemiplimab plus chemotherapy versus placebo plus chemotherapy was 0.56 (95% CI 0.37 to 0.84).",
    ],
    [
      "36008722-os-squamous-median",
      "empowerSq",
      "overall-survival",
      "empowerSubgroup",
      "In the EMPOWER-Lung-3 squamous non-small-cell lung cancer subgroup (n = 200), median overall survival was 21.9 months (95% CI 15.6 to not evaluable) with cemiplimab plus chemotherapy versus 13.8 months (95% CI 9.3 to 18.0) with placebo plus chemotherapy.",
    ],
    [
      "36008722-os-nonsquamous-hr",
      "empowerNonsq",
      "overall-survival",
      "empowerSubgroup",
      "In the EMPOWER-Lung-3 non-squamous non-small-cell lung cancer subgroup (n = 266), the overall survival hazard ratio for cemiplimab plus chemotherapy versus placebo plus chemotherapy was 0.79 (95% CI 0.54 to 1.14), which crosses no effect.",
    ],
    [
      "36008722-os-nonsquamous-median",
      "empowerNonsq",
      "overall-survival",
      "empowerSubgroup",
      "In the EMPOWER-Lung-3 non-squamous non-small-cell lung cancer subgroup (n = 266), median overall survival was 15.8 months (95% CI 13.7 to not evaluable) with cemiplimab plus chemotherapy versus 13.0 months (95% CI 10.0 to not evaluable) with placebo plus chemotherapy.",
    ],
    [
      "36008722-pfs-hr",
      "empower",
      "progression-free-survival",
      "empowerSecondary",
      "In EMPOWER-Lung-3 for untreated advanced non-small-cell lung cancer, cemiplimab plus chemotherapy prolonged progression-free survival compared with placebo plus chemotherapy (HR 0.56, 95% CI 0.44 to 0.70; P < 0.0001; 326 events in 466 patients).",
    ],
    [
      "36008722-pfs-median",
      "empower",
      "progression-free-survival",
      "empowerSecondary",
      "In EMPOWER-Lung-3 for untreated advanced non-small-cell lung cancer, median progression-free survival was 8.2 months (95% CI 6.4 to 9.3) with cemiplimab plus chemotherapy versus 5.0 months (95% CI 4.3 to 6.2) with placebo plus chemotherapy.",
    ],
    [
      "36008722-pfs-12m",
      "empower",
      "progression-free-survival",
      "empowerSecondary",
      "In EMPOWER-Lung-3 for untreated advanced non-small-cell lung cancer, estimated 12-month progression-free survival was 38.1% (95% CI 32.4 to 43.8) with cemiplimab plus chemotherapy versus 16.4% (95% CI 10.5 to 23.4) with placebo plus chemotherapy.",
    ],
    [
      "36008722-orr",
      "empower",
      "objective-response",
      "empowerSecondary",
      "In EMPOWER-Lung-3 for untreated advanced non-small-cell lung cancer, independent review confirmed objective responses in 135 of 312 patients (43.3%, 95% CI 37.7 to 49.0) with cemiplimab plus chemotherapy versus 35 of 154 patients (22.7%, 95% CI 16.4 to 30.2) with placebo plus chemotherapy.",
    ],
    [
      "36008722-orr-or",
      "empower",
      "objective-response",
      "empowerSecondary",
      "In EMPOWER-Lung-3 for untreated advanced non-small-cell lung cancer, the odds ratio for objective response with cemiplimab plus chemotherapy versus placebo plus chemotherapy was 2.68 (95% CI 1.72 to 4.19; P < 0.0001).",
    ],
    [
      "36008722-cr",
      "empower",
      "complete-response",
      "empowerSecondary",
      "In EMPOWER-Lung-3 for untreated advanced non-small-cell lung cancer, complete responses occurred in 8 of 312 patients (2.6%) with cemiplimab plus chemotherapy versus 0 of 154 patients with placebo plus chemotherapy.",
    ],
    [
      "36008722-qol-change",
      "empower",
      "quality-of-life",
      "empowerSecondary",
      "In EMPOWER-Lung-3 for untreated advanced non-small-cell lung cancer, the between-group difference in overall change from baseline on EORTC QLQ-C30 global health status and quality of life was 0.61 points (95% CI -2.23 to 3.45; P = 0.673), which crosses no effect.",
    ],
    [
      "36008722-qol-ttd",
      "empower",
      "quality-of-life",
      "empowerSecondary",
      "In EMPOWER-Lung-3 for untreated advanced non-small-cell lung cancer, the hazard ratio for time to definitive clinically meaningful deterioration in global health status and quality of life was 0.78 (95% CI 0.51 to 1.19; P = 0.248), which crosses no effect.",
    ],
    [
      "36008722-pain-change",
      "empower",
      "quality-of-life",
      "empowerSecondary",
      "In EMPOWER-Lung-3 for untreated advanced non-small-cell lung cancer, the between-group difference in overall change from baseline in EORTC QLQ-C30 pain symptoms was -4.98 points (95% CI -8.36 to -1.60; P = 0.004) with cemiplimab plus chemotherapy versus placebo plus chemotherapy.",
    ],
    [
      "36008722-pain-ttd",
      "empower",
      "quality-of-life",
      "empowerSecondary",
      "In EMPOWER-Lung-3 for untreated advanced non-small-cell lung cancer, the hazard ratio for time to definitive clinically meaningful deterioration in pain symptoms was 0.39 (95% CI 0.26 to 0.60; P < 0.0001) with cemiplimab plus chemotherapy versus placebo plus chemotherapy.",
    ],
    [
      "36008722-teae-g3",
      "empower",
      "adverse-event",
      "empowerSafety",
      "In EMPOWER-Lung-3 for untreated advanced non-small-cell lung cancer, grade three or higher treatment-emergent adverse events occurred in 136 of 312 patients (43.6%) on cemiplimab plus chemotherapy versus 48 of 153 patients (31.4%) on placebo plus chemotherapy.",
    ],
    [
      "36008722-teae-disc",
      "empower",
      "treatment-discontinuation",
      "empowerSafety",
      "In EMPOWER-Lung-3 for untreated advanced non-small-cell lung cancer, treatment-emergent adverse events led to discontinuation in 16 of 312 patients (5.1%) on cemiplimab plus chemotherapy versus 4 of 153 patients (2.6%) on placebo plus chemotherapy.",
    ],
    [
      "36008722-teae-death",
      "empower",
      "adverse-event",
      "empowerSafety",
      "In EMPOWER-Lung-3 for untreated advanced non-small-cell lung cancer, treatment-emergent adverse events led to death in 19 of 312 patients (6.1%) on cemiplimab plus chemotherapy versus 12 of 153 patients (7.8%) on placebo plus chemotherapy.",
    ],
    [
      "36008722-teae-anemia-g3",
      "empower",
      "adverse-event",
      "empowerSafety",
      "In EMPOWER-Lung-3 for untreated advanced non-small-cell lung cancer, grade three or higher anaemia occurred in 31 of 312 patients (9.9%) on cemiplimab plus chemotherapy versus 10 of 153 patients (6.5%) on placebo plus chemotherapy.",
    ],
    [
      "36008722-teae-neutropenia-g3",
      "empower",
      "adverse-event",
      "empowerSafety",
      "In EMPOWER-Lung-3 for untreated advanced non-small-cell lung cancer, grade three or higher neutropenia occurred in 18 of 312 patients (5.8%) on cemiplimab plus chemotherapy versus 9 of 153 patients (5.9%) on placebo plus chemotherapy.",
    ],
    [
      "36008722-irae-g3",
      "empowerSingle",
      "adverse-event",
      "empowerSafety",
      "In EMPOWER-Lung-3 for untreated advanced non-small-cell lung cancer, grade three or higher sponsor-identified immune-related adverse events occurred in 2.9% of 312 patients treated with cemiplimab plus chemotherapy.",
    ],
    // 36050712 Xu et al. sorafenib post-HSCT FLT3-ITD AML
    [
      "36050712-ebv-dnaemia-3y",
      "sorafenib",
      "adverse-event",
      "sorafenibPrimary",
      "In the NCT02474290 secondary analysis of FLT3-ITD acute myeloid leukaemia after allogeneic transplantation, three-year cumulative incidence of EBV-DNAemia was 24.0% (95% CI 16.1 to 32.8%) with sorafenib maintenance (n = 100) versus 24.5% (95% CI 16.6 to 33.2%) with control (n = 102).",
    ],
    [
      "36050712-ebv-dnaemia-hr",
      "sorafenib",
      "adverse-event",
      "sorafenibPrimary",
      "In the NCT02474290 secondary analysis of FLT3-ITD acute myeloid leukaemia after allogeneic transplantation, the hazard ratio for three-year EBV-DNAemia with sorafenib maintenance versus control was 0.930 (95% CI 0.531 to 1.629; P = 0.937), which crosses no effect.",
    ],
    [
      "36050712-ebv-disease-3y",
      "sorafenib",
      "adverse-event",
      "sorafenibPrimary",
      "In the NCT02474290 secondary analysis of FLT3-ITD acute myeloid leukaemia after allogeneic transplantation, three-year cumulative incidence of EBV-associated diseases was 5.0% (95% CI 1.8 to 10.6%) with sorafenib maintenance (n = 100) versus 5.9% (95% CI 2.4 to 11.6%) with control (n = 102).",
    ],
    [
      "36050712-ebv-disease-hr",
      "sorafenib",
      "adverse-event",
      "sorafenibPrimary",
      "In the NCT02474290 secondary analysis of FLT3-ITD acute myeloid leukaemia after allogeneic transplantation, the hazard ratio for three-year EBV-associated diseases with sorafenib maintenance versus control was 0.745 (95% CI 0.227 to 2.448; P = 0.771), which crosses no effect.",
    ],
    [
      "36050712-cmv-dnaemia-3y",
      "sorafenib",
      "adverse-event",
      "sorafenibPrimary",
      "In the NCT02474290 secondary analysis of FLT3-ITD acute myeloid leukaemia after allogeneic transplantation, three-year cumulative incidence of CMV-DNAemia was 56.0% (95% CI 45.6 to 65.1%) with sorafenib maintenance (n = 100) versus 52.9% (95% CI 42.7 to 62.1%) with control (n = 102).",
    ],
    [
      "36050712-cmv-dnaemia-hr",
      "sorafenib",
      "adverse-event",
      "sorafenibPrimary",
      "In the NCT02474290 secondary analysis of FLT3-ITD acute myeloid leukaemia after allogeneic transplantation, the hazard ratio for three-year CMV-DNAemia with sorafenib maintenance versus control was 0.991 (95% CI 0.682 to 1.441; P = 0.997), which crosses no effect.",
    ],
    [
      "36050712-cmv-disease-3y",
      "sorafenib",
      "adverse-event",
      "sorafenibPrimary",
      "In the NCT02474290 secondary analysis of FLT3-ITD acute myeloid leukaemia after allogeneic transplantation, three-year cumulative incidence of CMV-associated diseases was 8.0% (95% CI 3.7 to 14.4%) with sorafenib maintenance (n = 100) versus 8.8% (95% CI 4.3 to 15.3%) with control (n = 102).",
    ],
    [
      "36050712-cmv-disease-hr",
      "sorafenib",
      "adverse-event",
      "sorafenibPrimary",
      "In the NCT02474290 secondary analysis of FLT3-ITD acute myeloid leukaemia after allogeneic transplantation, the hazard ratio for three-year CMV-associated diseases with sorafenib maintenance versus control was 0.830 (95% CI 0.320 to 2.155; P = 0.826), which crosses no effect.",
    ],
    [
      "36050712-nrm-3y",
      "sorafenib",
      "adverse-event",
      "sorafenibSecondary",
      "In NCT02474290 for FLT3-ITD acute myeloid leukaemia after allogeneic transplantation, three-year non-relapse mortality was 11.1% (95% CI 5.9 to 18.3%) with sorafenib maintenance (n = 100) versus 12.7% (95% CI 7.1 to 20.0%) with control (n = 102).",
    ],
    [
      "36050712-nrm-hr",
      "sorafenib",
      "adverse-event",
      "sorafenibSecondary",
      "In NCT02474290 for FLT3-ITD acute myeloid leukaemia after allogeneic transplantation, the hazard ratio for three-year non-relapse mortality with sorafenib maintenance versus control was 0.689 (95% CI 0.308 to 1.540; P = 0.656), which crosses no effect.",
    ],
    [
      "36050712-os-3y",
      "sorafenib",
      "overall-survival",
      "sorafenibSecondary",
      "In NCT02474290 for FLT3-ITD acute myeloid leukaemia after allogeneic transplantation, three-year overall survival was 79.0% (95% CI 69.6 to 85.8%) with sorafenib maintenance (n = 100) versus 61.4% (95% CI 51.1 to 70.1%) with control (n = 102).",
    ],
    [
      "36050712-os-hr",
      "sorafenib",
      "overall-survival",
      "sorafenibSecondary",
      "In NCT02474290 for FLT3-ITD acute myeloid leukaemia after allogeneic transplantation, the hazard ratio for overall survival with sorafenib maintenance versus control was 0.481 (95% CI 0.283 to 0.818; P = 0.005; 60 deaths in 202 patients).",
    ],
    [
      "36050712-lfs-3y",
      "sorafenib",
      "disease-free-survival",
      "sorafenibSecondary",
      "In NCT02474290 for FLT3-ITD acute myeloid leukaemia after allogeneic transplantation, three-year leukaemia-free survival was 75.9% (95% CI 66.2 to 83.1%) with sorafenib maintenance (n = 100) versus 52.5% (95% CI 42.2 to 61.7%) with control (n = 102).",
    ],
    [
      "36050712-lfs-hr",
      "sorafenib",
      "disease-free-survival",
      "sorafenibSecondary",
      "In NCT02474290 for FLT3-ITD acute myeloid leukaemia after allogeneic transplantation, the hazard ratio for leukaemia-free survival with sorafenib maintenance versus control was 0.410 (95% CI 0.251 to 0.670; P < 0.001).",
    ],
    [
      "36050712-sorafenib-disc",
      "sorafenibSingle",
      "treatment-discontinuation",
      "sorafenibSafety",
      "In NCT02474290 for FLT3-ITD acute myeloid leukaemia after allogeneic transplantation, 5 of 100 patients discontinued sorafenib maintenance due to adverse events.",
    ],
    [
      "36050712-sorafenib-mod",
      "sorafenibSingle",
      "adverse-event",
      "sorafenibSafety",
      "In NCT02474290 for FLT3-ITD acute myeloid leukaemia after allogeneic transplantation, 59 of 100 patients required sorafenib dose modifications due to adverse events.",
    ],
    // 36084395 KAMILLA
    [
      "36084395-aepi-any",
      "kamilla",
      "adverse-event",
      "kamillaSafety",
      "In KAMILLA for previously treated HER2-positive advanced breast cancer on trastuzumab emtansine, qualifying adverse events of primary interest occurred in 462 of 2002 patients (23.1%, 95% CI 21.2 to 25.0) in the global cohort and 93 of 181 patients (51.4%, 95% CI 43.9 to 58.9) in the Asia cohort.",
    ],
    [
      "36084395-aepi-thrombocytopenia-g3",
      "kamilla",
      "adverse-event",
      "kamillaSafety",
      "In KAMILLA for previously treated HER2-positive advanced breast cancer on trastuzumab emtansine, grade three or higher thrombocytopenia occurred in 74 of 2002 patients (3.7%, 95% CI 2.9 to 4.6) in the global cohort and 66 of 181 patients (36.5%, 95% CI 29.5 to 43.9) in the Asia cohort.",
    ],
    [
      "36084395-aepi-hepatic-g3",
      "kamilla",
      "adverse-event",
      "kamillaSafety",
      "In KAMILLA for previously treated HER2-positive advanced breast cancer on trastuzumab emtansine, grade three or higher hepatic events occurred in 139 of 2002 patients (6.9%, 95% CI 5.9 to 8.1) in the global cohort and 22 of 181 patients (12.2%, 95% CI 7.8 to 17.8) in the Asia cohort.",
    ],
    [
      "36084395-aepi-allergic-g3",
      "kamilla",
      "adverse-event",
      "kamillaSafety",
      "In KAMILLA for previously treated HER2-positive advanced breast cancer on trastuzumab emtansine, grade three or higher allergic reactions occurred in 46 of 2002 patients (2.3%, 95% CI 1.7 to 3.1) in the global cohort and 2 of 181 patients (1.1%, 95% CI 0.1 to 3.9) in the Asia cohort.",
    ],
    [
      "36084395-aepi-hemorrhage-g3",
      "kamilla",
      "adverse-event",
      "kamillaSafety",
      "In KAMILLA for previously treated HER2-positive advanced breast cancer on trastuzumab emtansine, grade three or higher haemorrhage occurred in 46 of 2002 patients (2.3%, 95% CI 1.7 to 3.1) in the global cohort and 3 of 181 patients (1.7%, 95% CI 0.3 to 4.8) in the Asia cohort.",
    ],
    [
      "36084395-aepi-pneumonitis-any",
      "kamilla",
      "adverse-event",
      "kamillaSafety",
      "In KAMILLA for previously treated HER2-positive advanced breast cancer on trastuzumab emtansine, all-grade pneumonitis occurred in 21 of 2002 patients (1.0%, 95% CI 0.7 to 1.6) in the global cohort and 4 of 181 patients (2.2%, 95% CI 0.6 to 5.6) in the Asia cohort.",
    ],
    [
      "36084395-trae-g3",
      "kamilla",
      "adverse-event",
      "kamillaSafety",
      "In KAMILLA for previously treated HER2-positive advanced breast cancer on trastuzumab emtansine, grade three or higher treatment-related adverse events occurred in 368 of 2002 patients (18.4%, 95% CI 16.7 to 20.1) in the global cohort and 88 of 181 patients (48.6%, 95% CI 41.1 to 56.1) in the Asia cohort.",
    ],
    [
      "36084395-ae-disc",
      "kamilla",
      "treatment-discontinuation",
      "kamillaSafety",
      "In KAMILLA for previously treated HER2-positive advanced breast cancer on trastuzumab emtansine, adverse events with details available led to treatment discontinuation in 237 of 2002 patients (11.8%) in the global cohort and 20 of 181 patients (11.0%) in the Asia cohort.",
    ],
    [
      "36084395-ae-death",
      "kamilla",
      "adverse-event",
      "kamillaSafety",
      "In KAMILLA for previously treated HER2-positive advanced breast cancer on trastuzumab emtansine, deaths due to adverse events occurred in 2.2% of 2002 patients in the global cohort and 1.7% of 181 patients in the Asia cohort.",
    ],
    [
      "36084395-pfs-c1",
      "kamilla",
      "progression-free-survival",
      "kamillaEfficacy",
      "In KAMILLA global cohort (n = 2003) for previously treated HER2-positive advanced breast cancer on trastuzumab emtansine, median progression-free survival was 6.8 months (95% CI 5.8 to 7.6; 1730 events).",
    ],
    [
      "36084395-pfs-c2",
      "kamilla",
      "progression-free-survival",
      "kamillaEfficacy",
      "In KAMILLA Asia cohort (n = 182) for previously treated HER2-positive advanced breast cancer on trastuzumab emtansine, median progression-free survival was 5.7 months (95% CI 5.5 to 7.0; 147 events).",
    ],
    [
      "36084395-os-c1",
      "kamilla",
      "overall-survival",
      "kamillaEfficacy",
      "In KAMILLA global cohort (n = 2003) for previously treated HER2-positive advanced breast cancer on trastuzumab emtansine, median overall survival was 27.2 months (95% CI 25.5 to 28.7; 1072 deaths).",
    ],
    [
      "36084395-os-c2",
      "kamilla",
      "overall-survival",
      "kamillaEfficacy",
      "In KAMILLA Asia cohort (n = 182) for previously treated HER2-positive advanced breast cancer on trastuzumab emtansine, median overall survival was 29.5 months (95% CI 21.1 to non-estimable; 77 deaths).",
    ],
    [
      "36084395-orr-c1",
      "kamilla",
      "objective-response",
      "kamillaEfficacy",
      "In KAMILLA global cohort patients with measurable disease at baseline (n = 1613) receiving trastuzumab emtansine, the overall response rate was 29.3% (95% CI 27.1% to 31.6%).",
    ],
    [
      "36084395-orr-c2",
      "kamilla",
      "objective-response",
      "kamillaEfficacy",
      "In KAMILLA Asia cohort patients with measurable disease at baseline (n = 169) receiving trastuzumab emtansine, the overall response rate was 29.6% (95% CI 22.8% to 37.1%).",
    ],
  ],
  rules: {
    applicability: (r) => {
      const notes: Record<string, string> = {};
      if (r.analysis === "exploratory") {
        notes.analysis = "Exploratory subgroup analysis without formal power or multiplicity control.";
      }
      if (r.id === "36008722-qol-ttd") {
        notes.imprecise = "The confidence interval crosses no effect.";
      }
      if (r.maturity?.final === false) {
        notes.immature = "This interim survival estimate could change with longer follow-up.";
      }
      return notes;
    },
    kind: (r) =>
      r.endpointType === "safety"
        ? "safety"
        : r.groupBasis === "single-group" || r.groupBasis === "measured-characteristic" || r.subgroup
          ? "rate"
          : "effect",
    inference: (r) =>
      r.groupBasis === "single-group"
        ? "single-arm"
        : r.groupBasis === "measured-characteristic"
          ? "observational-rate"
          : r.endpointType === "safety"
            ? "rate-description"
            : r.subgroup
              ? "randomized-subgroup"
              : "randomized-comparison",
    uncontrolled: {
      when: (r) => r.groupBasis === "single-group" || r.groupBasis === "measured-characteristic",
      note: "This analysis has no concurrent randomised comparator arm.",
    },
  },
});
