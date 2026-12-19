import batch from "../paper-results-fulltext-pool435-w75-2026-12.json";
import type { Situation } from "@/lib/reasoning/situation";
import { definePool, DEFAULT_RULES, type PoolDesign, type PoolRules } from "./ingestion-pool";

// Pool 435 (wave 2026-12-w75):
// - PMID 34266984 (PMC8563385; Adusumilli et al., Cancer Discov 2021; NCT02414269): phase I dose-escalation
//   trial of intrapleural mesothelin-targeted CAR T cells with cyclophosphamide preconditioning and subsequent
//   pembrolizumab in malignant pleural disease (27 infused: 25 MPM, 1 metastatic NSCLC, 1 metastatic breast
//   cancer). MPM-specific outcomes cohorts (N=23 cyclophosphamide + CAR T, N=18 combination with ≥3 doses
//   pembrolizumab, N=5 without combination pembrolizumab threshold, N=16 mRECIST measurable) are bound to
//   pleural-mesothelioma. The N=27 primary safety rows (dose-limiting toxicity, grade 3 clinical events) are bound to
//   pleural-mesothelioma through a union population that keeps the breast and lung participants in the denominator.
//   Time to next treatment, the six-month disease-control proportion and the PET complete metabolic response count
//   stay unbound at paper level: no endpoint family means those things (`time-to-treatment` is the wait from
//   leukapheresis to infusion), and the PET count has no printed denominator.
//   Manufacturing, reinfusion and biomarker rows also stay unbound at paper level.
// - PMID 29288237 (PMC5968824; Aung et al., Clin Cancer Res 2018; NCT02750657): COMPASS prospective genomic
//   and transcriptomic profiling trial in advanced pancreatic cancer prior to first-line m-FOLFIRINOX or
//   gemcitabine/nab-paclitaxel (71 enrolled, 63 biopsied, 61 in survival analysis). Clinical survival, subtype
//   prognostic associations, response, second-line uptake, biopsy safety, and regimen-specific chemotherapy
//   safety rows are bound to pancreatic-first; WGS/RNASeq feasibility, GATA6 ISH, actionable mutation prevalence,
//   polyploidy, continuous tumor shrinkage, treatment duration, and the structured AE table stay at paper level.

const MPM_PRETREATED: Situation = {
  cancer: "pleural-mesothelioma",
  performanceStatus: ["0-1"],
};

// A union on the binding keeps the one lung and one breast participant in the safety denominator of 27.
const SAFETY_POPULATION: Situation[] = [
  MPM_PRETREATED,
  { cancer: "nsclc", performanceStatus: ["0-1"] },
  { cancer: "breast-cancer", performanceStatus: ["0-1"] },
];
const CART = [{ kind: "strategy", id: "intrapleural-mesothelin-car-t" }] as const;
const safetyApplicability = {
  cancer: "This count includes 1 patient with metastatic lung cancer and 1 with metastatic breast cancer as well as 25 with mesothelioma.",
};
const safetyLimit =
  "Single-centre phase I dose-escalation series of 27 patients, all with mesothelioma except one with lung cancer and one with breast cancer, and no control group; the first dose cohort received no cyclophosphamide, doses varied across eight cohorts, and the safety follow-up was short, so it cannot give a mesothelioma-specific risk at any one dose.";

const PDAC_ADV: Situation = {
  cancer: "pancreatic",
  resectability: ["locally-advanced", "metastatic"],
  performanceStatus: ["0-1"],
};

const PDAC_MET_FIRST: Situation = {
  cancer: "pancreatic",
  phase: ["metastatic-first-line"],
  resectability: ["metastatic"],
  performanceStatus: ["0-1"],
};

const designs = {
  aduMpmCyclo: {
    slice: "pleural-mesothelioma",
    population: MPM_PRETREATED,
    intervention: ["cyclophosphamide", { kind: "strategy", id: "intrapleural-mesothelin-car-t" }],
    comparator: [],
    comparatorKind: "none",
    regimen: "Cyclophosphamide preconditioning followed by intrapleural mesothelin-targeted CAR T cells",
  },
  aduMpmCombo: {
    slice: "pleural-mesothelioma",
    population: MPM_PRETREATED,
    intervention: ["cyclophosphamide", { kind: "strategy", id: "intrapleural-mesothelin-car-t" }, "pembrolizumab"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Cyclophosphamide preconditioning, intrapleural mesothelin-targeted CAR T cells, and subsequent pembrolizumab",
  },
  aduMpmNoPembro: {
    slice: "pleural-mesothelioma",
    population: MPM_PRETREATED,
    intervention: ["cyclophosphamide", { kind: "strategy", id: "intrapleural-mesothelin-car-t" }],
    comparator: [],
    comparatorKind: "none",
    regimen: "Cyclophosphamide preconditioning and intrapleural mesothelin-targeted CAR T cells without meeting the combination pembrolizumab threshold",
  },
  compassAdvSingle: {
    slice: "pancreatic-first",
    population: PDAC_ADV,
    intervention: [{ kind: "strategy", id: "first-line-combination-chemotherapy" }],
    comparator: [],
    comparatorKind: "none",
    regimen: "First-line modified FOLFIRINOX or gemcitabine plus nab-paclitaxel in COMPASS",
  },
  compassAdvSubtype: {
    slice: "pancreatic-first",
    population: PDAC_ADV,
    intervention: [{ kind: "observation", id: "classical-rna-subtype" }],
    comparator: [{ kind: "observation", id: "basal-like-rna-subtype" }],
    comparatorKind: "observation",
    regimen: "Moffitt classical versus basal-like RNA subtype in advanced pancreatic cancer receiving first-line chemotherapy",
  },
  compassMetSingle: {
    slice: "pancreatic-first",
    population: PDAC_MET_FIRST,
    intervention: [{ kind: "strategy", id: "first-line-combination-chemotherapy" }],
    comparator: [],
    comparatorKind: "none",
    regimen: "First-line modified FOLFIRINOX or gemcitabine plus nab-paclitaxel in metastatic pancreatic cancer",
  },
  compassMetSubtype: {
    slice: "pancreatic-first",
    population: PDAC_MET_FIRST,
    intervention: [{ kind: "observation", id: "classical-rna-subtype" }],
    comparator: [{ kind: "observation", id: "basal-like-rna-subtype" }],
    comparatorKind: "observation",
    regimen: "Moffitt classical versus basal-like RNA subtype in metastatic pancreatic cancer receiving at least one cycle of first-line chemotherapy",
  },
  compassMffxSubtype: {
    slice: "pancreatic-first",
    population: PDAC_ADV,
    intervention: ["folfirinox", { kind: "observation", id: "classical-rna-subtype" }],
    comparator: ["folfirinox", { kind: "observation", id: "basal-like-rna-subtype" }],
    comparatorKind: "observation",
    regimen: "First-line modified FOLFIRINOX in Moffitt classical versus basal-like RNA subtype",
  },
  compassSecondLine: {
    slice: "pancreatic-first",
    population: PDAC_ADV,
    intervention: [{ kind: "strategy", id: "second-line-therapy-after-genomic-profiling" }],
    comparator: [],
    comparatorKind: "none",
    regimen: "Second-line therapy after progression on first-line chemotherapy in COMPASS",
  },
  compassBiopsy: {
    slice: "pancreatic-first",
    population: PDAC_ADV,
    intervention: [{ kind: "procedure", id: "percutaneous-core-tumor-biopsy" }],
    comparator: [],
    comparatorKind: "none",
    regimen: "Baseline image-guided percutaneous core tumor biopsy prior to first-line chemotherapy",
  },
  compassMffxSafety: {
    slice: "pancreatic-first",
    population: PDAC_ADV,
    intervention: ["folfirinox"],
    comparator: [],
    comparatorKind: "none",
    regimen: "First-line modified FOLFIRINOX (at least one cycle)",
  },
  compassGpSafety: {
    slice: "pancreatic-first",
    population: PDAC_ADV,
    intervention: ["gemcitabine-nab-paclitaxel"],
    comparator: [],
    comparatorKind: "none",
    regimen: "First-line gemcitabine plus nab-paclitaxel (at least one cycle)",
  },
} satisfies Record<string, PoolDesign>;

const limits = {
  aduMpmOs:
    "Small single-centre phase I dose-escalation cohort selected for fitness to await CAR T-cell manufacturing; outcomes analyses were not prespecified, doses and subsequent pembrolizumab varied across patients, and the upper confidence bound was not estimable.",
  aduComboOs:
    "Exploratory post-treatment subset requiring survival and clinical stability to start pembrolizumab, receive at least three doses, and complete at least three months of follow-up thereafter, creating immortal-time and selection bias; initiation timing of pembrolizumab was not uniform and the upper confidence bound was not estimable.",
  aduNoPembro:
    "Very small non-randomised subset of patients who did not meet the combination pembrolizumab threshold (including patients who received fewer than three doses or none); survival differences reflect post-treatment selection and early progression rather than randomised comparison.",
  aduComboResp:
    "Post-hoc modified RECIST radiological assessment was not predefined in the phase I protocol and was limited to combination-immunotherapy patients with measurable disease; pleural rind measurements in mesothelioma carry high interobserver difficulty.",
  compassOverall:
    "Early interim results from a single-centre prospective non-randomised feasibility study combining locally advanced and metastatic patients (including one acinar cell carcinoma) receiving physician-choice chemotherapy; overall survival was measured from baseline biopsy while progression-free survival started at first chemotherapy dose.",
  compassSubtype:
    "Unadjusted observational comparison by baseline tumor RNA subtype in a small single-centre cohort pooling locally advanced and metastatic disease across physician-choice regimens; subtype group sizes were not printed for the full survival set and all locally advanced tumors were classical.",
  compassMetSingle:
    "Early results from a small single-centre prospective non-randomised cohort of metastatic patients who received at least one cycle of physician-choice first-line chemotherapy, excluding patients who deteriorated before starting therapy.",
  compassMetSubtype:
    "Unadjusted observational comparison by baseline tumor RNA subtype among metastatic patients who received at least one cycle of physician-choice chemotherapy; treatment was not randomised by subtype and multivariable adjustment was not reported.",
  compassMffxSub:
    "Exploratory non-prespecified subgroup analysis by regimen and RNA subtype without printed subgroup arm counts, hazard ratio, or formal treatment-by-subtype interaction test; chemotherapy choice was made by treating physicians rather than randomised.",
  compassPr:
    "Observational comparison among response-evaluable patients excluding early clinical progressors without imaging; treatment was not randomised by subtype, and the abstract attributes a different P value to objective response than Results assigns to binary partial response, and a two-sided Fisher's exact test on the printed counts (13 of 38 versus 1 of 12) does not reproduce the printed P value of 0.0002 and does not establish a difference.",
  compassSecondLine:
    "Descriptive care-delivery proportion among progressed patients at a single academic centre; availability of matched targeted therapy depended on open biomarker-directed trials, and four of five matched patients did not respond.",
  compassBiopsySafety:
    "Single-centre prospective series from a specialised biopsy programme selecting patients with lesions amenable to percutaneous core needle biopsy and ECOG performance status of zero or one.",
  compassChemoSafety:
    "Single-centre observational safety counts capturing prospectively collected grade 3 or higher non-hematologic toxicities (and grade 2 or higher neuropathy); routine hematologic adverse events other than neutropenic sepsis were not systematically tabulated.",
} as const;

const rules: PoolRules = {
  applicability: DEFAULT_RULES.applicability,
  kind: (r) => {
    if (r.endpointType === "safety") return "safety";
    if (r.groupBasis === "measured-characteristic") return "prognosis";
    return "rate";
  },
  inference: (r) => {
    if (r.endpointType === "safety") return "rate-description";
    if (r.groupBasis === "measured-characteristic") return "prognostic-association";
    return "single-arm";
  },
  uncontrolled: {
    when: (_r, c) => c.design.comparatorKind === "none",
    note: "This cohort had no concurrent control arm. ",
  },
};

export const pool435 = definePool({
  pool: 435,
  results: batch,
  additions: {
    "pleural-mesothelioma": {
      cohorts: [
        {
          id: "p435-adu-screened",
          n: 71,
          description: "Adusumilli et al. phase I trial (NCT02414269): patients with malignant pleural disease screened between November 2015 and April 2019",
        },
        {
          id: "p435-adu-infused",
          n: 27,
          containedIn: "p435-adu-screened",
          description: "Adusumilli et al. phase I trial (NCT02414269): all patients infused intrapleurally with autologous mesothelin-targeted CAR T cells (25 MPM, 1 metastatic NSCLC, 1 metastatic breast cancer)",
        },
        {
          id: "p435-adu-mpm-cyclo",
          n: 23,
          containedIn: "p435-adu-infused",
          description: "Adusumilli et al. phase I trial (NCT02414269): previously treated MPM patients who received cyclophosphamide preconditioning plus intrapleural mesothelin-targeted CAR T cells (outcomes-analysis population)",
        },
        {
          id: "p435-adu-mpm-combo",
          n: 18,
          containedIn: "p435-adu-mpm-cyclo",
          description: "Adusumilli et al. phase I trial (NCT02414269): MPM patients who received cyclophosphamide, intrapleural mesothelin-targeted CAR T cells, and at least three doses of pembrolizumab with at least three months follow-up after the third dose",
        },
        {
          id: "p435-adu-mpm-no-pembro",
          n: 5,
          containedIn: "p435-adu-mpm-cyclo",
          description: "Adusumilli et al. phase I trial (NCT02414269): MPM patients who received cyclophosphamide and intrapleural mesothelin-targeted CAR T cells without meeting the combination pembrolizumab threshold",
        },
        {
          id: "p435-adu-mpm-combo-measurable",
          n: 16,
          containedIn: "p435-adu-mpm-combo",
          description: "Adusumilli et al. phase I trial (NCT02414269): combination-immunotherapy MPM patients with measurable disease by modified RECIST (mRECIST)",
        },
      ],
      bindings: [
        { result: "34266984-dlt-rate", population: SAFETY_POPULATION, endpoint: "adverse-event", comparatorKind: "none", intervention: [...CART] },
        { result: "34266984-ae-grade3-clinical", population: SAFETY_POPULATION, endpoint: "adverse-event", comparatorKind: "none", intervention: [...CART] },
      ],
      claims: [
        {
          id: "34266984-dlt-rate-claim", kind: "safety", situation: MPM_PRETREATED, intervention: [...CART],
          outcome: { endpoint: "adverse-event" },
          statement: "In the Adusumilli et al. phase I trial (NCT02414269), none of 27 patients infused with intrapleural mesothelin-targeted CAR T cells had a dose-limiting toxicity across eight dose levels; most of the 27 had malignant pleural mesothelioma, one had metastatic lung cancer and one had metastatic breast cancer.",
          evidence: [{ result: "34266984-dlt-rate", direction: "supports", applicability: safetyApplicability, inference: "rate-description" }],
        },
        {
          id: "34266984-ae-grade3-clinical-claim", kind: "safety", situation: MPM_PRETREATED, intervention: [...CART],
          outcome: { endpoint: "adverse-event" },
          statement: "In the Adusumilli et al. phase I trial (NCT02414269), 6 of 27 patients infused with intrapleural mesothelin-targeted CAR T cells had a grade 3 clinical adverse event (constipation in 2; dysphagia, dyspnea following reinfusion, a thromboembolic event and febrile neutropenia in 1 each); most of the 27 had malignant pleural mesothelioma, one had metastatic lung cancer and one had metastatic breast cancer.",
          evidence: [{ result: "34266984-ae-grade3-clinical", direction: "supports", applicability: safetyApplicability, inference: "rate-description" }],
        },
      ],
      defeaters: [
        { id: "34266984-dlt-rate-claim-no-control", target: { claim: "34266984-dlt-rate-claim" }, basis: { result: "34266984-dlt-rate" }, kind: "undercutting", status: "open",
          statement: "This cohort had no concurrent control arm. " + safetyLimit },
        { id: "34266984-ae-grade3-clinical-claim-no-control", target: { claim: "34266984-ae-grade3-clinical-claim" }, basis: { result: "34266984-ae-grade3-clinical" }, kind: "undercutting", status: "open",
          statement: "This cohort had no concurrent control arm. " + safetyLimit },
      ],
    },
    "pancreatic-first": {
      cohorts: [
        {
          id: "p435-comp-enrolled",
          n: 71,
          description: "COMPASS trial (NCT02750657): patients with advanced pancreatic cancer enrolled between December 2015 and June 2017",
        },
        {
          id: "p435-comp-biopsied",
          n: 63,
          containedIn: "p435-comp-enrolled",
          description: "COMPASS trial (NCT02750657): patients who underwent baseline fresh percutaneous core tumor biopsy (61 PDAC, 1 acinar cell carcinoma, 1 pancreaticoblastoma)",
        },
        {
          id: "p435-comp-wgs",
          n: 62,
          containedIn: "p435-comp-biopsied",
          description: "COMPASS trial (NCT02750657): biopsied patients with successful whole-genome sequencing",
        },
        {
          id: "p435-comp-rnaseq",
          n: 60,
          containedIn: "p435-comp-wgs",
          description: "COMPASS trial (NCT02750657): biopsied patients with successful RNA sequencing",
        },
        {
          id: "p435-comp-surv",
          n: 61,
          containedIn: "p435-comp-wgs",
          description: "COMPASS trial (NCT02750657): patients with whole-genome sequencing included in survival analysis (60 PDAC plus 1 acinar cell carcinoma; pancreaticoblastoma excluded)",
        },
        {
          id: "p435-comp-surv-rna",
          n: 59,
          containedIn: "p435-comp-surv",
          description: "COMPASS trial (NCT02750657): survival-analysis patients with Moffitt tumor RNA subtype data",
        },
        {
          id: "p435-comp-chemo-sub",
          n: 55,
          containedIn: "p435-comp-surv-rna",
          description: "COMPASS trial (NCT02750657): treated patients with at least one cycle of first-line chemotherapy included in the exploratory regimen-by-RNA-subtype PFS subgroup analysis",
        },
        {
          id: "p435-comp-met-treated",
          n: 51,
          containedIn: "p435-comp-surv",
          description: "COMPASS trial (NCT02750657): patients with metastatic pancreatic cancer who received at least one cycle of first-line chemotherapy",
        },
        {
          id: "p435-comp-met-rna",
          n: 49,
          containedIn: "p435-comp-met-treated",
          description: "COMPASS trial (NCT02750657): metastatic pancreatic cancer patients treated with at least one cycle of first-line chemotherapy who had RNA subtype data (35 classical, 14 basal-like)",
        },
        {
          id: "p435-comp-resp-rna",
          n: 50,
          containedIn: "p435-comp-surv-rna",
          description: "COMPASS trial (NCT02750657): chemotherapy response-evaluable patients with RNA sequencing data (49 PDAC plus 1 acinar cell carcinoma; 38 classical, 12 basal-like)",
        },
        {
          id: "p435-comp-progressed",
          n: 35,
          containedIn: "p435-comp-resp-rna",
          description: "COMPASS trial (NCT02750657): chemotherapy response-evaluable patients who progressed on first-line chemotherapy and were evaluated for second-line therapy",
        },
        {
          id: "p435-comp-pdac-mffx",
          n: 41,
          containedIn: "p435-comp-biopsied",
          description: "COMPASS trial (NCT02750657): PDAC patients who received at least one cycle of first-line modified FOLFIRINOX (safety population)",
        },
        {
          id: "p435-comp-pdac-gp",
          n: 16,
          containedIn: "p435-comp-biopsied",
          description: "COMPASS trial (NCT02750657): PDAC patients who received at least one cycle of first-line gemcitabine plus nab-paclitaxel (safety population)",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
  },
  designs,
  limits,
  rules,
  readings: [
    // ---------- 34266984 (Adusumilli et al., Cancer Discov 2021; pleural-mesothelioma) ----------
    [
      "34266984-mpm-os-median",
      "aduMpmCyclo",
      "overall-survival",
      "aduMpmOs",
      "In the Adusumilli et al. phase I trial (NCT02414269), median overall survival from first CAR T-cell infusion was 17.7 months (95% CI 13.2 to not estimable) among 23 previously treated patients with malignant pleural mesothelioma receiving cyclophosphamide plus intrapleural mesothelin-targeted CAR T cells.",
    ],
    [
      "34266984-mpm-os-1y",
      "aduMpmCyclo",
      "overall-survival",
      "aduMpmOs",
      "In the Adusumilli et al. phase I trial (NCT02414269), 1-year overall survival from first CAR T-cell infusion was 74% (95% CI 58% to 94%) among 23 previously treated patients with malignant pleural mesothelioma receiving cyclophosphamide plus intrapleural mesothelin-targeted CAR T cells.",
    ],
    [
      "34266984-mpm-combo-os-median",
      "aduMpmCombo",
      "overall-survival",
      "aduComboOs",
      "In the Adusumilli et al. phase I trial (NCT02414269), median overall survival from first CAR T-cell infusion was 23.9 months (95% CI 14.7 to not estimable) among 18 previously treated patients with malignant pleural mesothelioma who received cyclophosphamide, intrapleural mesothelin-targeted CAR T cells, and at least three doses of pembrolizumab.",
    ],
    [
      "34266984-mpm-combo-os-1y",
      "aduMpmCombo",
      "overall-survival",
      "aduComboOs",
      "In the Adusumilli et al. phase I trial (NCT02414269), 1-year overall survival from first CAR T-cell infusion was 83% (95% CI 68% to 100%) among 18 previously treated patients with malignant pleural mesothelioma who received cyclophosphamide, intrapleural mesothelin-targeted CAR T cells, and at least three doses of pembrolizumab.",
    ],
    [
      "34266984-mpm-no-pembro-os-median",
      "aduMpmNoPembro",
      "overall-survival",
      "aduNoPembro",
      "In the Adusumilli et al. phase I trial (NCT02414269), median overall survival from first CAR T-cell infusion was 6.1 months (95% CI 4.6 to not estimable) among 5 previously treated patients with malignant pleural mesothelioma who received cyclophosphamide and intrapleural mesothelin-targeted CAR T cells without meeting the combination pembrolizumab threshold.",
    ],
    [
      "34266984-mpm-combo-orr",
      "aduMpmCombo",
      "objective-response",
      "aduComboResp",
      "In the Adusumilli et al. phase I trial (NCT02414269), independent post-hoc modified RECIST assessment showed a partial response in 2 of 16 evaluable patients (12.5%) with previously treated malignant pleural mesothelioma receiving cyclophosphamide, intrapleural mesothelin-targeted CAR T cells, and pembrolizumab.",
    ],

    // ---------- 29288237 (COMPASS, Aung et al., Clin Cancer Res 2018; pancreatic-first) ----------
    [
      "29288237-pfs-overall",
      "compassAdvSingle",
      "progression-free-survival",
      "compassOverall",
      "In the COMPASS trial (NCT02750657), median progression-free survival from first chemotherapy dose was 5.8 months (95% CI 3.6 to 6.5) among 61 patients with advanced pancreatic cancer in the survival analysis (60 pancreatic ductal adenocarcinoma plus 1 acinar cell carcinoma), with 45 progression events at a median follow-up of 13.9 months; the paper separately reports that four of 61 ductal adenocarcinoma patients never started planned chemotherapy, so not every analysed patient received first-line treatment.",
    ],
    [
      "29288237-os-overall",
      "compassAdvSingle",
      "overall-survival",
      "compassOverall",
      "In the COMPASS trial (NCT02750657), median overall survival from baseline tumor biopsy was 8.4 months (95% CI 7.5 to 11.6) among 61 patients with advanced pancreatic cancer in the survival analysis (60 pancreatic ductal adenocarcinoma plus 1 acinar cell carcinoma), with 36 deaths at a median follow-up of 13.9 months; the paper separately reports that four of 61 ductal adenocarcinoma patients never started planned chemotherapy, so not every analysed patient received first-line treatment.",
    ],
    [
      "29288237-pfs-subtype-median",
      "compassAdvSubtype",
      "progression-free-survival",
      "compassSubtype",
      "In the COMPASS trial (NCT02750657), among 59 patients with advanced pancreatic cancer and RNA subtype data, median progression-free survival from first chemotherapy dose was 6.4 months (95% CI 5.0 to 11.0) in the classical subtype versus 2.3 months (95% CI 1.8 to 6.0) in the basal-like subtype.",
    ],
    [
      "29288237-pfs-subtype-hr",
      "compassAdvSubtype",
      "progression-free-survival",
      "compassSubtype",
      "In the COMPASS trial (NCT02750657), among 59 patients with advanced pancreatic cancer and RNA subtype data, classical versus basal-like RNA subtype was associated with longer progression-free survival from first chemotherapy dose (unadjusted hazard ratio 0.28, 95% CI 0.14 to 0.57, P < 0.001).",
    ],
    [
      "29288237-os-subtype-median",
      "compassAdvSubtype",
      "overall-survival",
      "compassSubtype",
      "In the COMPASS trial (NCT02750657), among 59 patients with advanced pancreatic cancer and RNA subtype data, median overall survival from baseline tumor biopsy was 10.4 months (95% CI 8.3 to not reached) in the classical subtype versus 6.3 months (95% CI 4.0 to not reached) in the basal-like subtype.",
    ],
    [
      "29288237-os-subtype-hr",
      "compassAdvSubtype",
      "overall-survival",
      "compassSubtype",
      "In the COMPASS trial (NCT02750657), among 59 patients with advanced pancreatic cancer and RNA subtype data, classical versus basal-like RNA subtype was associated with longer overall survival from baseline tumor biopsy (unadjusted hazard ratio 0.33, 95% CI 0.15 to 0.7, P = 0.004).",
    ],
    [
      "29288237-pfs-met-overall",
      "compassMetSingle",
      "progression-free-survival",
      "compassMetSingle",
      "In the COMPASS trial (NCT02750657), median progression-free survival from first chemotherapy dose was 5.3 months (95% CI 3.6 to 6.5) among 51 patients with metastatic pancreatic cancer who received at least one cycle of first-line chemotherapy.",
    ],
    [
      "29288237-os-met-overall",
      "compassMetSingle",
      "overall-survival",
      "compassMetSingle",
      "In the COMPASS trial (NCT02750657), median overall survival from baseline tumor biopsy was 7.8 months (95% CI 6.8 to 10.3) among 51 patients with metastatic pancreatic cancer who received at least one cycle of first-line chemotherapy.",
    ],
    [
      "29288237-pfs-met-subtype-median",
      "compassMetSubtype",
      "progression-free-survival",
      "compassMetSubtype",
      "In the COMPASS trial (NCT02750657), among 49 treated patients with metastatic pancreatic cancer and RNA subtype data, median progression-free survival from first chemotherapy dose was 6.2 months (95% CI 4.1 to 9.9) in 35 classical cases versus 2.3 months (95% CI 2.1 to 6.1) in 14 basal-like cases.",
    ],
    [
      "29288237-pfs-met-subtype-hr",
      "compassMetSubtype",
      "progression-free-survival",
      "compassMetSubtype",
      "In the COMPASS trial (NCT02750657), among 49 treated patients with metastatic pancreatic cancer and RNA subtype data, classical versus basal-like RNA subtype was associated with longer progression-free survival from first chemotherapy dose (unadjusted hazard ratio 0.31, 95% CI 0.15 to 0.65, P = 0.002).",
    ],
    [
      "29288237-os-met-subtype-median",
      "compassMetSubtype",
      "overall-survival",
      "compassMetSubtype",
      "In the COMPASS trial (NCT02750657), among 49 treated patients with metastatic pancreatic cancer and RNA subtype data, median overall survival from baseline tumor biopsy was 10.0 months (95% CI 7.5 to 14.9) in 35 classical cases versus 6.3 months (95% CI 4.4 to not reached) in 14 basal-like cases.",
    ],
    [
      "29288237-os-met-subtype-hr",
      "compassMetSubtype",
      "overall-survival",
      "compassMetSubtype",
      "In the COMPASS trial (NCT02750657), among 49 treated patients with metastatic pancreatic cancer and RNA subtype data, classical versus basal-like RNA subtype was associated with longer overall survival from baseline tumor biopsy (unadjusted hazard ratio 0.39, 95% CI 0.18 to 0.86, P = 0.02).",
    ],
    [
      "29288237-pfs-mffx-subtype",
      "compassMffxSubtype",
      "progression-free-survival",
      "compassMffxSub",
      "In an exploratory subgroup analysis in the COMPASS trial (NCT02750657) of 55 patients with advanced pancreatic cancer who had at least one cycle of first-line chemotherapy (the whole subgroup pool, not only those given modified FOLFIRINOX; the arm sizes are not printed), median progression-free survival on first-line modified FOLFIRINOX was 8.5 months (95% CI 6.5 to not reached) in the classical RNA subtype versus 2.7 months (95% CI 2.1 to not reached) in the basal-like RNA subtype.",
    ],
    [
      "29288237-pr-subtype",
      "compassAdvSubtype",
      "objective-response",
      "compassPr",
      "In the COMPASS trial (NCT02750657), among 50 chemotherapy response-evaluable patients with advanced pancreatic cancer and RNA sequencing data, RECIST 1.1 partial response occurred in 13 of 38 patients with the classical subtype (34%) versus 1 of 12 patients with the basal-like subtype (8%, printed Fisher's exact test P = 0.0002).",
    ],
    [
      "29288237-second-line-received",
      "compassSecondLine",
      "treatment-received",
      "compassSecondLine",
      "In the COMPASS trial (NCT02750657), 19 of 35 patients with advanced pancreatic cancer who progressed on first-line chemotherapy (54%) received second-line therapy.",
    ],
    [
      "29288237-second-line-matched",
      "compassSecondLine",
      "treatment-received",
      "compassSecondLine",
      "In the COMPASS trial (NCT02750657), 5 of 35 patients with advanced pancreatic cancer who progressed on first-line chemotherapy (14%) received second-line therapy selected on the basis of COMPASS genomic results.",
    ],
    [
      "29288237-biopsy-sae",
      "compassBiopsy",
      "adverse-event",
      "compassBiopsySafety",
      "In the COMPASS trial (NCT02750657), 1 of 63 patients with advanced pancreatic cancer undergoing baseline percutaneous core tumor biopsy experienced a biopsy-related serious adverse event (pancreatitis requiring hospital admission that resolved without sequelae).",
    ],
    [
      "29288237-mffx-grade3-nonheme",
      "compassMffxSafety",
      "adverse-event",
      "compassChemoSafety",
      "In the COMPASS trial (NCT02750657), grade 3 or higher non-hematologic toxicity occurred in 3 of 41 patients with pancreatic ductal adenocarcinoma who received at least one cycle of first-line modified FOLFIRINOX.",
    ],
    [
      "29288237-gp-grade3-nonheme",
      "compassGpSafety",
      "adverse-event",
      "compassChemoSafety",
      "In the COMPASS trial (NCT02750657), grade 3 or higher treatment-related non-hematologic toxicity occurred in 2 of 16 patients with pancreatic ductal adenocarcinoma who received at least one cycle of first-line gemcitabine plus nab-paclitaxel.",
    ],
  ],
});
