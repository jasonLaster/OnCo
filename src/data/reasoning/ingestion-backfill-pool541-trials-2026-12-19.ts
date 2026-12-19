import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool541-trials-2026-12-19.json";
import { definePool, descriptiveAnalysis, type PoolDesign, type PoolReading, type SliceAdditions } from "./ingestion-pool";

const R_MEGACHOEP_POP = {
  cancer: "dlbcl",
  dlbclLine: ["first-line"],
  dlbclIpi: ["2", "3-5"],
  ageBand: ["under-70"],
} as const satisfies Situation;

const ZUMA7_POP = {
  cancer: "dlbcl",
  dlbclLine: ["second-line"],
  dlbclRelapseTiming: ["primary-refractory", "relapse-within-12-months"],
} as const satisfies Situation;

const PACO_POP = {
  cancer: "nsclc",
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line"],
} as const satisfies Situation;

const PACO_ECOG01_POP = {
  cancer: "nsclc",
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line"],
  performanceStatus: ["0-1"],
} as const satisfies Situation;

const BREX_POP = {
  cancer: "breast-cancer",
  clinicalStage: ["I", "II", "III"],
  phase: ["adjuvant-after-primary-surgery"],
} as const satisfies Situation;

const R_CHOEP_DRUGS = ["rituximab", "cyclophosphamide", "doxorubicin", "vincristine", "etoposide", "prednisone"] as const;

const designs = {
  rmegachoepOverall: {
    slice: "dlbcl-treatment",
    population: R_MEGACHOEP_POP,
    intervention: [...R_CHOEP_DRUGS],
    comparator: [],
    comparatorKind: "none",
    regimen: "R-CHOEP or high-dose R-MegaCHOEP with autologous stem cell support",
  },
  rmegachoepRt: {
    slice: "dlbcl-treatment",
    population: R_MEGACHOEP_POP,
    intervention: [{ kind: "radiotherapy", id: "consolidative-involved-field-rt" }],
    comparator: [],
    comparatorKind: "observation",
    regimen: "Consolidative involved-field radiotherapy versus no radiotherapy after immunochemotherapy",
  },
  rmegachoepRtSingle: {
    slice: "dlbcl-treatment",
    population: R_MEGACHOEP_POP,
    intervention: [{ kind: "radiotherapy", id: "consolidative-involved-field-rt" }],
    comparator: [],
    comparatorKind: "none",
    regimen: "Consolidative involved-field radiotherapy after immunochemotherapy",
  },
  rmegachoepArms: {
    slice: "dlbcl-treatment",
    population: R_MEGACHOEP_POP,
    intervention: [...R_CHOEP_DRUGS, { kind: "procedure", id: "autologous-stem-cell-transplant" }],
    comparator: [...R_CHOEP_DRUGS],
    comparatorKind: "active",
    regimen: "Sequential high-dose R-MegaCHOEP with autologous stem cell support versus conventional R-CHOEP",
  },
  zuma7Comparison: {
    slice: "dlbcl-treatment",
    population: ZUMA7_POP,
    intervention: ["axicabtagene-ciloleucel"],
    comparator: [],
    comparatorKind: "active",
  },
  zuma7AxicelMtv: {
    slice: "dlbcl-treatment",
    population: ZUMA7_POP,
    intervention: ["axicabtagene-ciloleucel"],
    comparator: [],
    comparatorKind: "none",
    regimen: "High versus low baseline metabolic tumour volume within the axicabtagene ciloleucel arm",
  },
  zuma7SocMtv: {
    slice: "dlbcl-treatment",
    population: ZUMA7_POP,
    intervention: [{ kind: "strategy", id: "salvage-chemoimmunotherapy-then-asct" }],
    comparator: [],
    comparatorKind: "none",
    regimen: "High versus low baseline metabolic tumour volume within the standard-care arm",
  },
  pacoItt: {
    slice: "metastatic-nsclc",
    population: PACO_POP,
    intervention: [{ kind: "strategy", id: "early-multidisciplinary-palliative-care" }],
    comparator: [],
    comparatorKind: "active",
    regimen: "Standard oncological care plus scheduled early multidisciplinary palliative care versus standard care alone",
  },
  pacoEcog01: {
    slice: "metastatic-nsclc",
    population: PACO_ECOG01_POP,
    intervention: [{ kind: "strategy", id: "early-multidisciplinary-palliative-care" }],
    comparator: [],
    comparatorKind: "active",
    regimen: "Standard oncological care plus scheduled early multidisciplinary palliative care versus standard care alone",
  },
  pacoPrognosis: {
    slice: "metastatic-nsclc",
    population: PACO_POP,
    intervention: [],
    comparator: [],
    comparatorKind: "none",
    regimen: "Prognostic comparison by baseline ECOG performance status in metastatic NSCLC",
  },
  brexEndocrine: {
    slice: "breast-survivorship",
    population: BREX_POP,
    intervention: [{ kind: "strategy", id: "adjuvant-endocrine-therapy" }],
    comparator: [],
    comparatorKind: "none",
    regimen: "Adjuvant endocrine therapy in the BREX long-term follow-up cohort",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  rmegaOverall: "Combined long-term survival across both R-MegaCHOEP treatment arms; most but not all enrolled patients had diffuse large B-cell lymphoma.",
  rmegaRtObs: "Radiotherapy in R-MegaCHOEP was assigned by protocol indication rather than randomisation, so comparisons are confounded by baseline disease bulk, remission status, and protocol violations. Some patients missed planned radiotherapy because chemotherapy had not worked well enough or was too toxic, which favours the irradiated group.",
  rmegaRtSubgroup: "Unplanned subgroup comparison of non-randomised consolidative radiotherapy in R-MegaCHOEP; confounding by indication and early progression cannot be excluded. Some patients missed planned radiotherapy because chemotherapy had not worked well enough or was too toxic, which favours the irradiated group.",
  rmegaRtPostRand: "Comparison restricted to a post-chemotherapy subgroup in R-MegaCHOEP where radiotherapy was not randomised and subgroup event counts were not reported.",
  rmegaArmsSubgroup: "Post-randomisation subgroup restricted to patients who received consolidative radiotherapy in R-MegaCHOEP, so randomisation no longer protects the comparison. The paper reports no hazard ratios.",
  rmegaArmsRate: "Secondary comparison of protocol-driven radiotherapy delivery between R-MegaCHOEP arms, without patient-level counts per arm printed in text.",
  rmegaSafety: "Acute radiotherapy adverse events in R-MegaCHOEP are reported as event counts rather than unique patient incidence.",
  rmegaSecondPrimary: "Secondary malignancies in R-MegaCHOEP were observed over shorter median observation than survival follow-up and radiotherapy was not randomised.",
  zumaSubgroup: "Exploratory subgroup analysis of ZUMA-7 by baseline metabolic tumour volume with descriptive P values and no formal multiplicity adjustment or subgroup arm counts in text.",
  zumaProg: "Exploratory within-arm prognostic analysis in ZUMA-7 with descriptive P values; baseline MTV was measured before optional bridging corticosteroids.",
  zumaProgNull: "Exploratory multivariate prognostic analysis in ZUMA-7 using median MTV cutoffs; the confidence interval crosses no effect.",
  zumaProgBest: "Exploratory multivariate prognostic analysis in ZUMA-7 using data-driven best MTV thresholds derived on the same dataset without external validation.",
  pacoPrimary: "Single-centre open-label trial in Mexico where overall survival was measured from diagnosis rather than randomisation; Table and prose print slightly different univariate hazard ratios.",
  pacoSecondary: "Secondary or multivariate analysis from the single-centre open-label PACO trial in Mexico, with substantial loss of patients to early death or follow-up.",
  pacoSensitivity: "Exploratory Cox model in PACO adjusting for performance status and anticancer treatment receipt; the confidence interval crosses no effect.",
  pacoSubgroup: "Post hoc subgroup analysis of the single-centre open-label PACO trial without multiplicity adjustment.",
  pacoQol: "Secondary quality-of-life analysis among PACO completers with substantial attrition; the confidence interval crosses no effect.",
  pacoQolSubgroup: "Post hoc quality-of-life subgroup analysis in PACO with high attrition and wide confidence intervals.",
  brexDiscont: "Descriptive proportion from women attending the long-term BREX bone density follow-up visit; endocrine therapy was not randomised and many randomised participants did not attend.",
} as const;

type D = keyof typeof designs;
type L = keyof typeof limits;

const additions = {
  "dlbcl-treatment": {
    cohorts: [
      {
        id: "p541-rmegachoep-itt",
        description: "R-MegaCHOEP intention-to-treat population with radiotherapy information: younger high-risk aggressive B-cell lymphoma (age 18 to 60, aaIPI 2 to 3; 80.5% DLBCL)",
        n: 261,
        trial: "r-megachoep",
      },
      {
        id: "p541-rmegachoep-rt",
        description: "R-MegaCHOEP patients who received consolidative radiotherapy after immunochemotherapy (non-randomised)",
        n: 120,
        containedIn: "p541-rmegachoep-itt",
        trial: "r-megachoep",
      },
      {
        id: "p541-rmegachoep-bulky",
        description: "R-MegaCHOEP patients with initial bulky disease (diameter 7.5 cm or larger; 103 irradiated, 54 not irradiated)",
        n: 157,
        containedIn: "p541-rmegachoep-itt",
        trial: "r-megachoep",
      },
      {
        id: "p541-rmegachoep-extranodal",
        description: "R-MegaCHOEP patients with extranodal lymphoma involvement",
        containedIn: "p541-rmegachoep-itt",
        trial: "r-megachoep",
      },
      {
        id: "p541-rmegachoep-cr",
        description: "R-MegaCHOEP patients achieving complete remission or unconfirmed complete remission after immunochemotherapy",
        containedIn: "p541-rmegachoep-itt",
        trial: "r-megachoep",
      },
      {
        id: "p541-zuma7-mtv",
        description: "ZUMA-7 baseline FDG PET metabolic tumour volume evaluable population (axicabtagene ciloleucel 175, standard care 165)",
        n: 340,
        containedIn: "zuma7-itt",
        trial: "zuma-7",
      },
      {
        id: "p541-zuma7-mtv-axicel",
        description: "ZUMA-7 MTV-evaluable patients randomised to axicabtagene ciloleucel",
        n: 175,
        containedIn: "p541-zuma7-mtv",
        trial: "zuma-7",
      },
      {
        id: "p541-zuma7-mtv-soc",
        description: "ZUMA-7 MTV-evaluable patients randomised to standard care",
        n: 165,
        containedIn: "p541-zuma7-mtv",
        trial: "zuma-7",
      },
      {
        id: "p541-zuma7-mtv-safety",
        description: "ZUMA-7 safety set analysed for associations between baseline MTV and severe neurologic events or cytokine release syndrome",
        n: 338,
        containedIn: "zuma7-itt",
        trial: "zuma-7",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-nsclc": {
    cohorts: [
      {
        id: "p541-paco-itt",
        description: "PACO randomised population: previously untreated metastatic NSCLC at INCan in Mexico allocated 1:1 to early palliative care plus standard care versus standard care alone",
        n: 146,
        trial: "paco",
      },
      {
        id: "p541-paco-ecog01",
        description: "PACO post hoc subgroup with baseline ECOG performance status 0 to 1 (60 EPC, 56 SOC)",
        n: 116,
        containedIn: "p541-paco-itt",
        trial: "paco",
      },
      {
        id: "p541-paco-gqol-high",
        description: "PACO post hoc subgroup with baseline EORTC QLQ-C30 global quality of life above 70",
        n: 38,
        containedIn: "p541-paco-itt",
        trial: "paco",
      },
      {
        id: "p541-paco-gqol-low",
        description: "PACO post hoc subgroup with baseline EORTC QLQ-C30 global quality of life of 70 or lower",
        n: 99,
        containedIn: "p541-paco-itt",
        trial: "paco",
      },
      {
        id: "p541-paco-qol6",
        description: "PACO patients completing longitudinal quality-of-life evaluations through 6 cycles (42 EPC, 34 SOC)",
        n: 76,
        containedIn: "p541-paco-itt",
        trial: "paco",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "breast-survivorship": {
    cohorts: [
      {
        id: "p541-brex-10y",
        description: "BREX 10-year DXA follow-up cohort: women with early invasive breast cancer completing adjuvant therapy (194 exercise, 178 control)",
        n: 372,
        trial: "brex",
      },
      {
        id: "p541-brex-10y-pre",
        description: "BREX 10-year follow-up premenopausal subgroup at baseline",
        n: 167,
        containedIn: "p541-brex-10y",
        trial: "brex",
      },
      {
        id: "p541-brex-10y-post",
        description: "BREX 10-year follow-up postmenopausal subgroup at baseline",
        n: 205,
        containedIn: "p541-brex-10y",
        trial: "brex",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const readings: readonly PoolReading<D, L>[] = [
  // PMID 38538861 — R-MegaCHOEP radiotherapy long-term results
  [
    "38538861-itt-10y-efs",
    "rmegachoepOverall",
    "event-free-survival",
    "rmegaOverall",
    "In R-MegaCHOEP, 10-year event-free survival across all 261 analysed younger high-risk aggressive B-cell lymphoma patients was 54% (95% CI 48 to 61%) at a median follow-up of 9.3 years.",
  ],
  [
    "38538861-itt-10y-pfs",
    "rmegachoepOverall",
    "progression-free-survival",
    "rmegaOverall",
    "In R-MegaCHOEP, 10-year progression-free survival across all 261 analysed younger high-risk aggressive B-cell lymphoma patients was 60% (95% CI 53 to 67%) at a median follow-up of 9.3 years.",
  ],
  [
    "38538861-itt-10y-os",
    "rmegachoepOverall",
    "overall-survival",
    "rmegaOverall",
    "In R-MegaCHOEP, 10-year overall survival across all 261 analysed younger high-risk aggressive B-cell lymphoma patients was 69% (95% CI 63 to 76%) at a median follow-up of 9.3 years.",
  ],
  [
    "38538861-itt-rt-vs-nort-10y-efs",
    "rmegachoepRt",
    "event-free-survival",
    "rmegaRtObs",
    "In R-MegaCHOEP, younger high-risk aggressive B-cell lymphoma patients who received consolidative radiotherapy (n = 120) had higher 10-year event-free survival than those without radiotherapy (n = 141): 64% (95% CI 54 to 74%) versus 46% (95% CI 36 to 56%; p = 0.001).",
  ],
  [
    "38538861-itt-rt-vs-nort-10y-pfs",
    "rmegachoepRt",
    "progression-free-survival",
    "rmegaRtObs",
    "In R-MegaCHOEP, younger high-risk aggressive B-cell lymphoma patients who received consolidative radiotherapy (n = 120) had higher 10-year progression-free survival than those without radiotherapy (n = 141): 67% (95% CI 58 to 77%) versus 54% (95% CI 44 to 64%; p = 0.025).",
  ],
  [
    "38538861-itt-rt-vs-nort-10y-os",
    "rmegachoepRt",
    "overall-survival",
    "rmegaRtObs",
    "In R-MegaCHOEP, 10-year overall survival in younger high-risk aggressive B-cell lymphoma did not differ significantly between patients who received consolidative radiotherapy (n = 120, 73%, 95% CI 63 to 82%) and those without radiotherapy (n = 141, 66%, 95% CI 57 to 75%; p = 0.132).",
  ],
  [
    "38538861-bulky-rt-vs-nort-10y-efs",
    "rmegachoepRt",
    "event-free-survival",
    "rmegaRtSubgroup",
    "Among R-MegaCHOEP patients with initial bulky aggressive B-cell lymphoma, 10-year event-free survival was 64% (95% CI 54 to 75%) with consolidative radiotherapy (n = 103) versus 35% (95% CI 16 to 53%) without radiotherapy (n = 54; p < 0.001).",
  ],
  [
    "38538861-bulky-rt-vs-nort-10y-pfs",
    "rmegachoepRt",
    "progression-free-survival",
    "rmegaRtSubgroup",
    "Among R-MegaCHOEP patients with initial bulky aggressive B-cell lymphoma, 10-year progression-free survival was 68% (95% CI 58 to 78%) with consolidative radiotherapy (n = 103) versus 47% (95% CI 30 to 65%) without radiotherapy (n = 54; p = 0.003).",
  ],
  [
    "38538861-bulky-rt-vs-nort-10y-os",
    "rmegachoepRt",
    "overall-survival",
    "rmegaRtSubgroup",
    "Among R-MegaCHOEP patients with initial bulky aggressive B-cell lymphoma, 10-year overall survival was 72% (95% CI 61 to 82%) with consolidative radiotherapy (n = 103) versus 59% (95% CI 45 to 73%) without radiotherapy (n = 54; p = 0.011).",
  ],
  [
    "38538861-extranodal-rt-vs-nort-10y-efs",
    "rmegachoepRt",
    "event-free-survival",
    "rmegaRtSubgroup",
    "Among R-MegaCHOEP patients with extranodal aggressive B-cell lymphoma lesions, 10-year event-free survival was 62% (95% CI 51 to 72%) with consolidative radiotherapy versus 51% (95% CI 40 to 62%) without radiotherapy (p = 0.017).",
  ],
  [
    "38538861-extranodal-rt-vs-nort-pfs-test",
    "rmegachoepRt",
    "progression-free-survival",
    "rmegaRtSubgroup",
    "Among R-MegaCHOEP patients with extranodal aggressive B-cell lymphoma lesions, progression-free survival did not differ significantly between consolidative radiotherapy and no radiotherapy (p = 0.068).",
  ],
  [
    "38538861-extranodal-rt-vs-nort-os-test",
    "rmegachoepRt",
    "overall-survival",
    "rmegaRtSubgroup",
    "Among R-MegaCHOEP patients with extranodal aggressive B-cell lymphoma lesions, overall survival did not differ significantly between consolidative radiotherapy and no radiotherapy (p = 0.305).",
  ],
  [
    "38538861-cr-rt-vs-nort-efs-test",
    "rmegachoepRt",
    "event-free-survival",
    "rmegaRtPostRand",
    "Among R-MegaCHOEP patients reaching complete or unconfirmed complete remission after immunochemotherapy, event-free survival did not differ significantly between consolidative radiotherapy and no radiotherapy (p = 0.798).",
  ],
  [
    "38538861-cr-rt-vs-nort-pfs-test",
    "rmegachoepRt",
    "progression-free-survival",
    "rmegaRtPostRand",
    "Among R-MegaCHOEP patients reaching complete or unconfirmed complete remission after immunochemotherapy, progression-free survival did not differ significantly between consolidative radiotherapy and no radiotherapy (p = 0.692).",
  ],
  [
    "38538861-cr-rt-vs-nort-os-test",
    "rmegachoepRt",
    "overall-survival",
    "rmegaRtPostRand",
    "Among R-MegaCHOEP patients reaching complete or unconfirmed complete remission after immunochemotherapy, overall survival did not differ significantly between consolidative radiotherapy and no radiotherapy (p = 0.367).",
  ],
  [
    "38538861-bulky-cr-rt-vs-nort-efs-test",
    "rmegachoepRt",
    "event-free-survival",
    "rmegaRtPostRand",
    "Among R-MegaCHOEP patients with bulky aggressive B-cell lymphoma reaching complete or unconfirmed complete remission after systemic therapy, event-free survival did not differ with consolidative radiotherapy (p = 0.693).",
  ],
  [
    "38538861-bulky-completed-rt-vs-nort-10y-efs",
    "rmegachoepRt",
    "event-free-survival",
    "rmegaRtPostRand",
    "Among R-MegaCHOEP patients with bulky aggressive B-cell lymphoma who completed immunochemotherapy as intended, 10-year event-free survival was 66% (95% CI 51 to 74%) with consolidative radiotherapy versus 37% (95% CI 5 to 69%) without radiotherapy (p = 0.017).",
  ],
  [
    "38538861-bulky-aaipi2-rt-vs-nort-efs-test",
    "rmegachoepRt",
    "event-free-survival",
    "rmegaRtSubgroup",
    "Among R-MegaCHOEP patients with bulky aggressive B-cell lymphoma and age-adjusted IPI 2, consolidative radiotherapy was associated with better 10-year event-free survival (68%, 95% CI 57 to 79% versus not reached; p < 0.001).",
  ],
  [
    "38538861-bulky-aaipi3-rt-vs-nort-efs-test",
    "rmegachoepRt",
    "event-free-survival",
    "rmegaRtSubgroup",
    "Among R-MegaCHOEP patients with bulky aggressive B-cell lymphoma and age-adjusted IPI 3, 10-year event-free survival did not differ significantly between consolidative radiotherapy and no radiotherapy (p = 0.296).",
  ],
  [
    "38538861-rt-choep-vs-megachoep-efs-test",
    "rmegachoepArms",
    "event-free-survival",
    "rmegaArmsSubgroup",
    "Among the 120 irradiated R-MegaCHOEP patients, event-free survival did not differ significantly between the R-MegaCHOEP and R-CHOEP arms (p = 0.816).",
  ],
  [
    "38538861-rt-choep-vs-megachoep-pfs-test",
    "rmegachoepArms",
    "progression-free-survival",
    "rmegaArmsSubgroup",
    "Among the 120 irradiated R-MegaCHOEP patients, progression-free survival did not differ significantly between the R-MegaCHOEP and R-CHOEP arms (p = 0.555).",
  ],
  [
    "38538861-rt-choep-vs-megachoep-os-test",
    "rmegachoepArms",
    "overall-survival",
    "rmegaArmsSubgroup",
    "Among the 120 irradiated R-MegaCHOEP patients, overall survival did not differ significantly between the R-MegaCHOEP and R-CHOEP arms (p = 0.190).",
  ],
  [
    "38538861-rt-received-by-arm",
    "rmegachoepArms",
    "treatment-received",
    "rmegaArmsRate",
    "In R-MegaCHOEP (n = 261), consolidative radiotherapy was delivered to 49.6% of patients in the R-CHOEP arm and 42.4% in the R-MegaCHOEP arm (p = 0.244).",
  ],
  [
    "38538861-rt-grade3-adverse-events",
    "rmegachoepRtSingle",
    "adverse-event",
    "rmegaSafety",
    "Among 120 R-MegaCHOEP patients receiving consolidative radiotherapy, 24 grade 3 acute adverse events were attributed to radiotherapy, 19 of which were haematological.",
  ],
  [
    "38538861-rt-grade4-adverse-events",
    "rmegachoepRtSingle",
    "adverse-event",
    "rmegaSafety",
    "Among 120 R-MegaCHOEP patients receiving consolidative radiotherapy, 8 grade 4 acute adverse events were attributed to radiotherapy, all 8 haematological.",
  ],
  [
    "38538861-secondary-malignancies-rt-vs-nort",
    "rmegachoepRt",
    "second-primary",
    "rmegaSecondPrimary",
    "In R-MegaCHOEP after a median observation of 51 months, secondary malignancy rates did not differ significantly between irradiated patients (10.1%, 12 patients) and non-irradiated patients (7.1%; p = 0.504).",
  ],

  // PMID 38557775 — ZUMA-7 metabolic tumour volume exploratory analysis
  [
    "38557775-efs-axicel-vs-soc-high-mtv",
    "zuma7Comparison",
    "event-free-survival",
    "zumaSubgroup",
    "In ZUMA-7 second-line large B-cell lymphoma patients with high baseline metabolic tumour volume (> 231.07 mL), the central event-free survival hazard ratio for axicabtagene ciloleucel versus standard care was 0.417 (95% CI 0.293 to 0.592) in an exploratory analysis.",
  ],
  [
    "38557775-efs-axicel-vs-soc-low-mtv",
    "zuma7Comparison",
    "event-free-survival",
    "zumaSubgroup",
    "In ZUMA-7 second-line large B-cell lymphoma patients with low baseline metabolic tumour volume (231.07 mL or less), the central event-free survival hazard ratio for axicabtagene ciloleucel versus standard care was 0.421 (95% CI 0.286 to 0.619) in an exploratory analysis.",
  ],
  [
    "38557775-pfs-axicel-vs-soc-high-mtv",
    "zuma7Comparison",
    "progression-free-survival",
    "zumaSubgroup",
    "In ZUMA-7 second-line large B-cell lymphoma patients with high baseline metabolic tumour volume, the investigator-assessed progression-free survival hazard ratio for axicabtagene ciloleucel versus standard care was 0.523 (95% CI 0.357 to 0.765) in an exploratory analysis.",
  ],
  [
    "38557775-pfs-axicel-vs-soc-low-mtv",
    "zuma7Comparison",
    "progression-free-survival",
    "zumaSubgroup",
    "In ZUMA-7 second-line large B-cell lymphoma patients with low baseline metabolic tumour volume, the investigator-assessed progression-free survival hazard ratio for axicabtagene ciloleucel versus standard care was 0.501 (95% CI 0.324 to 0.773) in an exploratory analysis.",
  ],
  [
    "38557775-efs-high-vs-low-mtv-axicel",
    "zuma7AxicelMtv",
    "event-free-survival",
    "zumaProg",
    "Within the ZUMA-7 axicabtagene ciloleucel arm (n = 175), high versus low baseline metabolic tumour volume had a central event-free survival hazard ratio of 1.448 (95% CI 0.980 to 2.139; P = 0.06), which crosses no effect.",
  ],
  [
    "38557775-efs-high-vs-low-mtv-soc",
    "zuma7SocMtv",
    "event-free-survival",
    "zumaProg",
    "Within the ZUMA-7 standard-care arm (n = 165), high versus low baseline metabolic tumour volume was associated with shorter central event-free survival (hazard ratio 1.486, 95% CI 1.055 to 2.093; P = 0.02).",
  ],
  [
    "38557775-pfs-high-vs-low-mtv-axicel",
    "zuma7AxicelMtv",
    "progression-free-survival",
    "zumaProg",
    "Within the ZUMA-7 axicabtagene ciloleucel arm (n = 175), high versus low baseline metabolic tumour volume was associated with shorter investigator-assessed progression-free survival (hazard ratio 1.660, 95% CI 1.097 to 2.513; P = 0.02).",
  ],
  [
    "38557775-pfs-high-vs-low-mtv-soc",
    "zuma7SocMtv",
    "progression-free-survival",
    "zumaProg",
    "Within the ZUMA-7 standard-care arm (n = 165), high versus low baseline metabolic tumour volume was associated with shorter investigator-assessed progression-free survival (hazard ratio 1.635, 95% CI 1.098 to 2.433; P = 0.02).",
  ],
  [
    "38557775-efs-log2-mtv-axicel",
    "zuma7AxicelMtv",
    "event-free-survival",
    "zumaProg",
    "In ZUMA-7 axicabtagene ciloleucel patients (n = 175), each doubling of baseline metabolic tumour volume was associated with higher central event-free survival hazard (hazard ratio 1.106, 95% CI 1.013 to 1.207; P = 0.02).",
  ],
  [
    "38557775-pfs-log2-mtv-axicel",
    "zuma7AxicelMtv",
    "progression-free-survival",
    "zumaProg",
    "In ZUMA-7 axicabtagene ciloleucel patients (n = 175), each doubling of baseline metabolic tumour volume was associated with higher progression-free survival hazard (hazard ratio 1.130, 95% CI 1.030 to 1.240; P = 0.01).",
  ],
  [
    "38557775-efs-log2-mtv-soc",
    "zuma7SocMtv",
    "event-free-survival",
    "zumaProg",
    "In ZUMA-7 standard-care patients (n = 165), each doubling of baseline metabolic tumour volume was associated with higher central event-free survival hazard (hazard ratio 1.141, 95% CI 1.040 to 1.252; P = 0.01).",
  ],
  [
    "38557775-pfs-log2-mtv-soc",
    "zuma7SocMtv",
    "progression-free-survival",
    "zumaProg",
    "In ZUMA-7 standard-care patients (n = 165), each doubling of baseline metabolic tumour volume was associated with higher progression-free survival hazard (hazard ratio 1.173, 95% CI 1.052 to 1.308; P < 0.01).",
  ],
  [
    "38557775-efs-mv-median-mtv-axicel",
    "zuma7AxicelMtv",
    "event-free-survival",
    "zumaProgNull",
    "In ZUMA-7 axicabtagene ciloleucel multivariate analysis adjusted for age-adjusted IPI, age, and LDH (n = 175), baseline MTV above median had an event-free survival hazard ratio of 1.341 (95% CI 0.884 to 2.032; P = 0.17), which crosses no effect.",
  ],
  [
    "38557775-pfs-mv-median-mtv-axicel",
    "zuma7AxicelMtv",
    "progression-free-survival",
    "zumaProgNull",
    "In ZUMA-7 axicabtagene ciloleucel multivariate analysis adjusted for age-adjusted IPI, age, and LDH (n = 175), baseline MTV above median had a progression-free survival hazard ratio of 1.502 (95% CI 0.967 to 2.333; P = 0.07), which crosses no effect.",
  ],
  [
    "38557775-efs-mv-median-mtv-soc",
    "zuma7SocMtv",
    "event-free-survival",
    "zumaProgNull",
    "In ZUMA-7 standard-care multivariate analysis adjusted for age-adjusted IPI, age, and LDH (n = 165), baseline MTV above median had an event-free survival hazard ratio of 1.341 (95% CI 0.912 to 1.973; P = 0.14), which crosses no effect.",
  ],
  [
    "38557775-pfs-mv-median-mtv-soc",
    "zuma7SocMtv",
    "progression-free-survival",
    "zumaProgNull",
    "In ZUMA-7 standard-care multivariate analysis adjusted for age-adjusted IPI, age, and LDH (n = 165), baseline MTV above median had a progression-free survival hazard ratio of 1.221 (95% CI 0.780 to 1.912; P = 0.38), which crosses no effect.",
  ],
  [
    "38557775-efs-mv-best-mtv-axicel",
    "zuma7AxicelMtv",
    "event-free-survival",
    "zumaProgBest",
    "In ZUMA-7 axicabtagene ciloleucel multivariate analysis using the best MTV threshold (n = 175), high baseline MTV was associated with shorter event-free survival (hazard ratio 2.045, 95% CI 1.151 to 3.632; P = 0.01).",
  ],
  [
    "38557775-pfs-mv-best-mtv-axicel",
    "zuma7AxicelMtv",
    "progression-free-survival",
    "zumaProgBest",
    "In ZUMA-7 axicabtagene ciloleucel multivariate analysis using the best MTV threshold (n = 175), high baseline MTV was associated with shorter progression-free survival (hazard ratio 1.805, 95% CI 1.154 to 2.825; P = 0.01).",
  ],
  [
    "38557775-efs-mv-best-mtv-soc",
    "zuma7SocMtv",
    "event-free-survival",
    "zumaProgBest",
    "In ZUMA-7 standard-care multivariate analysis using the best MTV threshold (n = 165), high baseline MTV was associated with shorter event-free survival (hazard ratio 1.621, 95% CI 1.108 to 2.373; P = 0.01).",
  ],
  [
    "38557775-pfs-mv-best-mtv-soc",
    "zuma7SocMtv",
    "progression-free-survival",
    "zumaProgBest",
    "In ZUMA-7 standard-care multivariate analysis using the best MTV threshold (n = 165), high baseline MTV was associated with shorter progression-free survival (hazard ratio 1.612, 95% CI 1.034 to 2.511; P = 0.04).",
  ],

  // PMID 38558247 — PACO early palliative care RCT in metastatic NSCLC
  [
    "38558247-os-median-itt",
    "pacoItt",
    "overall-survival",
    "pacoPrimary",
    "In PACO (n = 146; 100 deaths), adding early palliative care to standard oncological care lengthened median overall survival from diagnosis in untreated metastatic NSCLC: 18.1 months (95% CI 7.9 to 28.4; n = 73) versus 10.5 months (95% CI 4.7 to 16.2; n = 73; P = 0.029).",
  ],
  [
    "38558247-os-hr-univariate",
    "pacoItt",
    "overall-survival",
    "pacoPrimary",
    "In PACO (n = 146; 100 deaths), the hazard of death was higher with standard oncological care alone than with added early palliative care in univariate Cox analysis (hazard ratio 1.6, 95% CI 1.04 to 2.3; P = 0.030; prose prints hazard ratio 1.5).",
  ],
  [
    "38558247-os-hr-multivariate",
    "pacoItt",
    "overall-survival",
    "pacoSecondary",
    "In PACO multivariate Cox analysis adjusted for ECOG performance status (n = 146; 100 deaths), allocation to standard oncological care alone versus early palliative care remained associated with worse overall survival (hazard ratio 1.5, 95% CI 1.03 to 2.3; P = 0.034).",
  ],
  [
    "38558247-os-hr-ecog-multivariate",
    "pacoPrognosis",
    "overall-survival",
    "pacoSecondary",
    "In PACO multivariate Cox analysis across 146 metastatic NSCLC patients (100 deaths), baseline ECOG performance status above 1 was independently associated with worse overall survival (hazard ratio 1.7, 95% CI 1.2 to 2.5; P = 0.004).",
  ],
  [
    "38558247-os-hr-epc-sensitivity-treatment",
    "pacoItt",
    "overall-survival",
    "pacoSensitivity",
    "In a PACO exploratory Cox model adjusting for good ECOG performance status and receiving anticancer treatment (n = 146), early palliative care versus standard care had an overall survival hazard ratio of 0.7 (95% CI 0.5 to 1.0; P = 0.075), which crosses no effect.",
  ],
  [
    "38558247-os-mortality-6m",
    "pacoItt",
    "overall-survival",
    "pacoSecondary",
    "In PACO (n = 146), 6-month cumulative mortality from diagnosis in metastatic NSCLC was 29% with early palliative care (n = 73) versus 33% with standard oncological care alone (n = 73).",
  ],
  [
    "38558247-os-mortality-12m",
    "pacoItt",
    "overall-survival",
    "pacoSecondary",
    "In PACO (n = 146), 12-month cumulative mortality from diagnosis in metastatic NSCLC was 44% with early palliative care (n = 73) versus 53% with standard oncological care alone (n = 73).",
  ],
  [
    "38558247-os-ecog01-median",
    "pacoEcog01",
    "overall-survival",
    "pacoSubgroup",
    "In a PACO post hoc subgroup of metastatic NSCLC patients with ECOG 0 to 1 (n = 116; 77 deaths), median overall survival was 21.1 months (95% CI 5.9 to 36.3; n = 60) with early palliative care versus 13.8 months (95% CI 8.7 to 18.9; n = 56) with standard care (P = 0.037).",
  ],
  [
    "38558247-os-ecog01-hr",
    "pacoEcog01",
    "overall-survival",
    "pacoSubgroup",
    "In a PACO post hoc subgroup of metastatic NSCLC patients with ECOG 0 to 1 (n = 116; 77 deaths), allocation to standard care versus early palliative care had an overall survival hazard ratio of 1.6 (95% CI 1.03 to 2.5; P = 0.037).",
  ],
  [
    "38558247-os-gqol-high-median",
    "pacoItt",
    "overall-survival",
    "pacoSubgroup",
    "In a PACO post hoc subgroup with baseline global quality of life above 70 (n = 38; 23 deaths), median overall survival was 38.7 months (95% CI 9.9 to 67.6) with early palliative care versus 21.4 months (95% CI 12.4 to 30.3) with standard care (P = 0.048).",
  ],
  [
    "38558247-os-gqol-low-median",
    "pacoItt",
    "overall-survival",
    "pacoSubgroup",
    "In a PACO post hoc subgroup with baseline global quality of life of 70 or lower (n = 99; 68 deaths), median overall survival did not differ significantly between early palliative care (11.5 months, 95% CI 3.3 to 19.8) and standard care (8.0 months, 95% CI 1.7 to 14.2; P = 0.325).",
  ],
  [
    "38558247-qol-global-6c-change",
    "pacoItt",
    "quality-of-life",
    "pacoQol",
    "In PACO metastatic NSCLC patients completing 6 cycles (42 EPC, 34 SOC), change from baseline in EORTC QLQ-C30 global health status did not differ significantly between arms (mean difference -8.1 points, 95% CI -21.0 to 4.7; P = 0.213), crossing no effect.",
  ],
  [
    "38558247-qol-global-6c-score",
    "pacoItt",
    "quality-of-life",
    "pacoQol",
    "In PACO metastatic NSCLC patients at six cycles (42 EPC, 34 SOC), mean EORTC QLQ-C30 global health status was 56.9 with early palliative care versus 55.1 with standard care (mean difference 1.7 points, 95% CI -9.5 to 13.1; P = 0.753), crossing no effect.",
  ],
  [
    "38558247-qol-physical-6c-change",
    "pacoItt",
    "quality-of-life",
    "pacoQol",
    "In PACO metastatic NSCLC patients completing 6 cycles (42 EPC, 34 SOC), change in EORTC QLQ-C30 physical functioning did not differ significantly between early palliative care and standard care (mean difference -6.0 points, 95% CI -18.1 to 6.1; P = 0.329), crossing no effect.",
  ],
  [
    "38558247-qol-role-6c-change",
    "pacoItt",
    "quality-of-life",
    "pacoQol",
    "In PACO metastatic NSCLC patients completing 6 cycles (38 EPC, 32 SOC), change in EORTC QLQ-C30 role functioning did not differ significantly between early palliative care and standard care (mean difference 6.4 points, 95% CI -9.6 to 22.5; P = 0.426), crossing no effect.",
  ],
  [
    "38558247-qol-emotional-6c-change",
    "pacoItt",
    "quality-of-life",
    "pacoQol",
    "In PACO metastatic NSCLC patients completing 6 cycles (42 EPC, 34 SOC), change in EORTC QLQ-C30 emotional functioning did not differ significantly between early palliative care and standard care (mean difference -3.8 points, 95% CI -15.3 to 7.5; P = 0.501), crossing no effect.",
  ],
  [
    "38558247-qol-pain-6c-change",
    "pacoItt",
    "quality-of-life",
    "pacoQol",
    "In PACO metastatic NSCLC patients completing 6 cycles (42 EPC, 34 SOC), change in EORTC QLQ-C30 pain score did not differ significantly between early palliative care and standard care (mean difference -11.2 points, 95% CI -25.0 to 2.5; P = 0.109), crossing no effect.",
  ],
  [
    "38558247-qol-global-ecog01-6c-change",
    "pacoEcog01",
    "quality-of-life",
    "pacoQolSubgroup",
    "In a PACO post hoc subgroup with ECOG 0 to 1, change from baseline to six cycles in EORTC QLQ-C30 global health status did not differ significantly between early palliative care and standard care (mean difference -11.4 points, 95% CI -25.1 to 2.2; P = 0.100), crossing no effect.",
  ],
  [
    "38558247-qol-pain-depression-6c-change",
    "pacoItt",
    "quality-of-life",
    "pacoQolSubgroup",
    "In a PACO post hoc subgroup with baseline depression, EORTC QLQ-C30 pain change favoured early palliative care (mean difference -29.6 points, 95% CI -58.7 to 0.5; P = 0.046), though the printed confidence interval crosses no effect.",
  ],

  // PMID 38561578 — BREX premature endocrine therapy discontinuation (BMD rows remain unbound at paper level; no BMD endpoint in ENDPOINTS)
  [
    "38561578-premature-endocrine-discontinuation",
    "brexEndocrine",
    "treatment-discontinuation",
    "brexDiscont",
    "In the BREX 10-year follow-up cohort of early breast cancer survivors (n = 372), 16 women (4%) discontinued adjuvant endocrine therapy prematurely before the 5-year follow-up.",
  ],
];

export const pool541 = definePool({
  pool: 541,
  results: batch,
  designs,
  limits,
  additions,
  readings,
  rules: {
    applicability(r, { limit }) {
      const notes: Record<string, string> = {};
      if ("subgroup" in r && r.subgroup && !r.subgroup.prespecified) notes.subgroup = limit;
      if ("analysis" in r && (r.analysis === "exploratory" || r.analysis === "post-hoc")) notes.analysis = limit;
      if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower <= 1 && r.confidenceInterval.upper >= 1) {
        notes.imprecise = limit;
      }
      return notes;
    },
    kind(r) {
      if (r.endpointType === "safety") return "safety";
      if ("groupBasis" in r && r.groupBasis === "measured-characteristic") return "prognosis";
      if (
        ("groupBasis" in r && (r.groupBasis === "single-group" || r.groupBasis === "received-treatment"))
        || descriptiveAnalysis(r)
      ) {
        return "rate";
      }
      return "effect";
    },
    inference(r) {
      if ("groupBasis" in r && r.groupBasis === "single-group") return "rate-description";
      if ("groupBasis" in r && r.groupBasis === "measured-characteristic") return "prognostic-association";
      if ("groupBasis" in r && r.groupBasis === "received-treatment") return "observational-comparison";
      // Patients picked out by what happened after randomisation, here receipt of radiotherapy, are not a randomised group.
      if ("subgroup" in r && r.subgroup) return r.subgroup.formedAt === "after-randomization" ? "observational-comparison" : "randomized-subgroup";
      return "randomized-comparison";
    },
    uncontrolled: {
      when: (_r, { design }) => design.comparatorKind === "none",
      note: "Single-group or within-arm prognostic estimate without a concurrent randomised treatment control.",
    },
  },
});
