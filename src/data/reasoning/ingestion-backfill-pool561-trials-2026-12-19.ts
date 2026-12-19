import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool561-trials-2026-12-19.json";
import {
  DEFAULT_RULES,
  definePool,
  descriptiveAnalysis,
  intervalSpansOne,
  type PoolDesign,
  type SliceAdditions,
} from "./ingestion-pool";

// --- Populations ---
const choice01Pop = {
  cancer: "nsclc",
  clinicalStage: ["III", "IV"],
  phase: ["metastatic-first-line"],
  driverAlteration: ["no-egfr-alk"],
} as const satisfies Situation;

const choice01NonScc = {
  ...choice01Pop,
  nsclcHistology: ["non-squamous"],
} as const satisfies Situation;

const choice01Scc = {
  ...choice01Pop,
  nsclcHistology: ["squamous"],
} as const satisfies Situation;

const castorPop = {
  cancer: "multiple-myeloma",
  myelomaSetting: ["relapsed-refractory"],
} as const satisfies Situation;

const castorOnePrior = {
  cancer: "multiple-myeloma",
  myelomaSetting: ["relapsed-refractory"],
  priorMyelomaLines: ["one"],
} as const satisfies Situation;

const prostatePop = {
  cancer: "prostate",
} as const satisfies Situation;

const latitudeSubseqPop = {
  cancer: "prostate",
  prostateDiseaseState: ["mcrpc"],
  priorArpi: ["given"],
} as const satisfies Situation;

// --- Interventions ---
const choice01Exp = ["toripalimab", "pemetrexed", "nab-paclitaxel", "carboplatin", "cisplatin"] as const;
const choice01Ctrl = ["pemetrexed", "nab-paclitaxel", "carboplatin", "cisplatin"] as const;

const castorExp = ["daratumumab", "bortezomib", "dexamethasone"] as const;
const castorCtrl = ["bortezomib", "dexamethasone"] as const;

const abxImaging = [{ kind: "strategy", id: "18f-psma-1007-and-18f-fluorocholine-pet-ct" }] as const;

const latChemo = [{ kind: "strategy", id: "subsequent-chemotherapy-docetaxel-or-cabazitaxel" }] as const;
const latNonChemo = [{ kind: "strategy", id: "subsequent-non-chemotherapy-enzalutamide-radium223-or-abiraterone" }] as const;
const latOther = [{ kind: "strategy", id: "subsequent-other-prostate-cancer-treatments" }] as const;

// --- Designs ---
const designs = {
  choice01: {
    slice: "metastatic-nsclc",
    population: choice01Pop,
    intervention: choice01Exp,
    comparator: choice01Ctrl,
    comparatorKind: "placebo",
  },
  choice01NonScc: {
    slice: "metastatic-nsclc",
    population: choice01NonScc,
    intervention: choice01Exp,
    comparator: choice01Ctrl,
    comparatorKind: "placebo",
  },
  choice01Scc: {
    slice: "metastatic-nsclc",
    population: choice01Scc,
    intervention: choice01Exp,
    comparator: choice01Ctrl,
    comparatorKind: "placebo",
  },
  castor: {
    slice: "myeloma-treatment",
    population: castorPop,
    intervention: castorExp,
    comparator: castorCtrl,
    comparatorKind: "active",
  },
  castorOnePrior: {
    slice: "myeloma-treatment",
    population: castorOnePrior,
    intervention: castorExp,
    comparator: castorCtrl,
    comparatorKind: "active",
  },
  castorCrossover: {
    slice: "myeloma-treatment",
    population: castorPop,
    intervention: ["daratumumab"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Protocol-provided single-agent daratumumab after progression on bortezomib and dexamethasone",
  },
  abxImaging: {
    slice: "prostate-localised",
    population: prostatePop,
    intervention: abxImaging,
    comparator: [],
    comparatorKind: "none",
  },
  latChemoVsNonChemo: {
    slice: "metastatic-prostate",
    population: latitudeSubseqPop,
    intervention: latChemo,
    comparator: latNonChemo,
    comparatorKind: "active",
  },
  latChemoVsOther: {
    slice: "metastatic-prostate",
    population: latitudeSubseqPop,
    intervention: latChemo,
    comparator: latOther,
    comparatorKind: "active",
  },
  latNonChemoVsOther: {
    slice: "metastatic-prostate",
    population: latitudeSubseqPop,
    intervention: latNonChemo,
    comparator: latOther,
    comparatorKind: "active",
  },
  latSubseqAll: {
    slice: "metastatic-prostate",
    population: latitudeSubseqPop,
    intervention: latChemo,
    comparator: latNonChemo,
    comparatorKind: "active",
    regimen: "First subsequent therapy after abiraterone acetate plus prednisone (chemotherapy, non-chemotherapy, or other treatments)",
  },
} as const satisfies Record<string, PoolDesign>;

// --- Limitations (no unquoted digits to keep v4-e2e-free-text-numbers clean) ---
const limits = {
  choice01PfsMain:
    "CHOICE-01 enrolled only patients in China, primary progression-free survival was investigator-assessed, and the paper does not state a time origin in the text.",
  choice01PfsInterim:
    "This interim progression-free survival analysis is superseded by the final progression-free survival analysis in the same report; the trial enrolled only patients in China and states no time origin.",
  choice01OsInterim:
    "This second interim overall survival cut is superseded by the later final overall survival report of CHOICE-01; high subsequent immunotherapy crossover occurred in the placebo arm, the trial enrolled only in China, and no time origin is stated.",
  choice01OsSubgroupInterim:
    "This interim histology subgroup survival estimate is superseded by the later final survival analysis of CHOICE-01, was unadjusted for multiplicity, and reflects high crossover in the placebo arm.",
  choice01Orr:
    "Objective response was a secondary investigator-assessed endpoint in a China-only trial.",
  choice01Subseq:
    "Subsequent immunotherapy use is a descriptive post-progression observation superseded by the later final survival report of CHOICE-01.",
  choice01SafetySuperseded:
    "This safety cut from the primary report is superseded by the longer follow-up safety report of CHOICE-01.",
  choice01SafetyIrr:
    "Infusion-related reaction percentages are reported in the main text without the number of patients affected in each arm.",
  choice01Biomarker:
    "Exploratory whole-exome sequencing subgroup analysis without multiplicity adjustment, restricted to patients with available tumour biopsies in a China-only trial, with no stated time origin. Some of the mutation groups were very small.",
  castorOsMain:
    "Overall survival was a secondary endpoint in an open-label trial excluding bortezomib-refractory disease; control-arm patients were offered daratumumab monotherapy after progression, and no time origin is printed for overall survival in this report.",
  castorOsSubgroup:
    "Prespecified exploratory subgroup analysis without multiplicity control in an open-label trial with control-arm crossover; other baseline subgroups appear only in an image-only figure and several cross no effect.",
  castorMrd:
    "Minimal residual disease negativity is a secondary surrogate endpoint in an open-label trial; patients without an assessment were counted as positive.",
  castorPfs2:
    "Progression-free survival on the next line of therapy depends on non-randomised subsequent treatments, including protocol-permitted crossover to daratumumab monotherapy in the control arm.",
  castorSubseq:
    "Descriptive proportion of treated patients receiving subsequent therapy in an open-label trial; the main text reports safety-set counts that differ slightly from the intention-to-treat appendix table in the article PDF.",
  castorCrossover:
    "Post hoc descriptive survival estimate in control-arm patients selected by surviving to progression and crossing over to protocol daratumumab monotherapy, subject to immortal-time and selection bias, with no time origin stated.",
  castorFirstSubseqPfs:
    "Exploratory post-randomisation subset restricted to patients who started a first subsequent therapy, subject to selection and non-randomised subsequent regimen choice, with no time origin stated.",
  castorSecondCancer:
    "Safety counts come from an open-label trial in which people stayed on the daratumumab regimen much longer. When the authors adjusted for time on treatment, the rates of second cancers in the two groups were close, so the raw counts overstate any difference.",
  castorSafety:
    "Safety rates come from an open-label trial with longer treatment exposure in the daratumumab arm; unadjusted rates do not account for differential duration on therapy.",
  abxPlanChange:
    "Crossover diagnostic imaging study where every participant received both tracers and only scan order was randomised; treatment-plan changes were unmasked investigator judgements and do not establish longer survival or lower recurrence.",
  abxSafety:
    "Short-term safety monitoring ended shortly after the second PET/CT scan in a crossover imaging study; no adverse event was attributed to either radiotracer.",
  latIptw:
    "Post hoc observational comparison of non-randomised first subsequent therapies after abiraterone in LATITUDE; the non-chemotherapy and other-treatment groups were small, wide intervals cross no effect so no difference is not established, weighting cannot remove unmeasured confounding, and later treatment switches were not modelled.",
  latUnadj:
    "Unadjusted post hoc observational comparison of non-randomised first subsequent therapies after abiraterone in LATITUDE; baseline and time-varying confounding by indication strongly biases unadjusted contrasts and group sizes were small. After weighting for these differences, every interval included no effect, so an unadjusted ratio must not be read as a benefit of one treatment over another.",
  latIptc:
    "Post hoc observational sensitivity analysis adjusting for treatment switching and censoring in LATITUDE; group sizes in non-chemotherapy and other treatments were small, wide intervals cross no effect, and weighting cannot remove unmeasured confounding.",
  latDiscAe:
    "Post hoc descriptive breakdown of prior abiraterone discontinuation due to adverse events across non-randomised subsequent-therapy groups.",
} as const;

const POST_RAND_IDS = new Set([
  "36413710-vd-crossover-dara-os-median",
  "36413710-first-subsequent-pfs-median",
]);

// --- Cohorts ---
const additions = {
  "metastatic-nsclc": {
    cohorts: [
      {
        id: "p561-choice01-tmb-high",
        trial: "choice-01",
        n: 122,
        containedIn: "p555-choice01-wes",
        description: "CHOICE-01 whole-exome sequencing subgroup with high tumour mutational burden (TMB >= 10 mutations/Mb)",
      },
      {
        id: "p561-choice01-tmb-low",
        trial: "choice-01",
        containedIn: "p555-choice01-wes",
        description: "CHOICE-01 whole-exome sequencing subgroup with low tumour mutational burden (TMB < 10 mutations/Mb)",
      },
      {
        id: "p561-choice01-smarca4-nonscc",
        trial: "choice-01",
        n: 33,
        containedIn: ["p555-choice01-wes", "p555-choice01-nonscc"],
        description: "CHOICE-01 exploratory subgroup of non-squamous NSCLC patients with SMARCA4 mutations",
      },
      {
        id: "p561-choice01-rb1-scc",
        trial: "choice-01",
        n: 21,
        containedIn: ["p555-choice01-wes", "p555-choice01-scc"],
        description: "CHOICE-01 exploratory subgroup of squamous NSCLC patients with RB1 mutations",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "myeloma-treatment": {
    cohorts: [
      {
        id: "p561-castor-itt",
        trial: "castor",
        n: 498,
        description: "CASTOR intention-to-treat population of patients with relapsed or refractory multiple myeloma after at least one prior line of therapy",
      },
      {
        id: "p561-castor-safety",
        trial: "castor",
        n: 480,
        containedIn: "p561-castor-itt",
        description: "CASTOR safety population of treated patients (D-Vd n = 243, Vd n = 237)",
      },
      {
        id: "p561-castor-vd-crossover",
        trial: "castor",
        n: 87,
        containedIn: "p561-castor-itt",
        description: "CASTOR Vd-arm patients who crossed over per protocol to single-agent daratumumab after progression",
      },
      {
        id: "p561-castor-subseq-tx",
        trial: "castor",
        n: 361,
        containedIn: "p561-castor-safety",
        description: "CASTOR treated patients who received at least one line of subsequent therapy (D-Vd 161, Vd 200)",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "prostate-localised": {
    cohorts: [
      {
        id: "p561-abxct301-itt",
        trial: "abx-ct-301",
        n: 190,
        description: "ABX-CT-301 intention-to-treat crossover cohort of men with biochemical recurrence of prostate cancer undergoing both 18F-PSMA-1007 and 18F-fluorocholine PET/CT",
      },
      {
        id: "p561-abxct301-plans",
        trial: "abx-ct-301",
        n: 187,
        containedIn: "p561-abxct301-itt",
        description: "ABX-CT-301 participants with treatment plans recorded before and after both PET/CT scans",
      },
      {
        id: "p561-abxct301-psa-lt05",
        trial: "abx-ct-301",
        containedIn: "p561-abxct301-itt",
        description: "ABX-CT-301 subgroup with baseline serum PSA below 0.5 ng/mL",
      },
      {
        id: "p561-abxct301-psa-05to1",
        trial: "abx-ct-301",
        containedIn: "p561-abxct301-itt",
        description: "ABX-CT-301 subgroup with baseline serum PSA from 0.5 to below 1.0 ng/mL",
      },
      {
        id: "p561-abxct301-psa-1to2",
        trial: "abx-ct-301",
        containedIn: "p561-abxct301-itt",
        description: "ABX-CT-301 subgroup with baseline serum PSA from 1.0 to below 2.0 ng/mL",
      },
      {
        id: "p561-abxct301-psa-ge2",
        trial: "abx-ct-301",
        containedIn: "p561-abxct301-itt",
        description: "ABX-CT-301 subgroup with baseline serum PSA of 2.0 ng/mL or higher",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-prostate": {
    cohorts: [
      {
        id: "p561-latitude-aap",
        trial: "latitude",
        n: 597,
        containedIn: "latitude-itt",
        description: "LATITUDE intention-to-treat arm assigned to abiraterone acetate plus prednisone and androgen deprivation",
      },
      {
        id: "p561-latitude-subseq",
        trial: "latitude",
        n: 217,
        containedIn: "p561-latitude-aap",
        description: "LATITUDE abiraterone-arm patients who discontinued abiraterone and received first subsequent therapy (127 chemotherapy, 49 non-chemotherapy, 41 other treatments)",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

// --- Pool definition ---
export const pool561 = definePool({
  pool: 561,
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    applicability(r, c) {
      const notes = DEFAULT_RULES.applicability(r, c);
      if (intervalSpansOne(r) && !notes.imprecise) {
        notes.imprecise = c.limit;
      }
      return notes;
    },
    kind(r) {
      if (r.endpointType === "safety") return "safety";
      if (
        descriptiveAnalysis(r) ||
        r.analysis === "interim" ||
        r.groupBasis === "received-treatment" ||
        r.groupBasis === "single-group" ||
        r.groupBasis === "repeated-measurement" ||
        POST_RAND_IDS.has(r.id) ||
        r.id === "36206498-subsequent-pd1" ||
        r.id === "36413710-subsequent-tx"
      ) {
        return "rate";
      }
      return "effect";
    },
    inference(r) {
      if (r.endpointType === "safety") return "rate-description";
      if (r.id === "36206498-subsequent-pd1" || r.id === "36413710-subsequent-tx") return "rate-description";
      if (r.id === "36413710-vd-crossover-dara-os-median" || r.id === "36418170-tx-plan-changed") return "observational-rate";
      if (r.groupBasis === "received-treatment" || POST_RAND_IDS.has(r.id)) return "observational-comparison";
      if (r.subgroup) return "randomized-subgroup";
      return "randomized-comparison";
    },
    uncontrolled: {
      when: (r) => r.id === "36413710-vd-crossover-dara-os-median" || r.id === "36418170-tx-plan-changed",
      note: "This group had no concurrent randomised control arm.",
    },
  },
  readings: [
    // === 36206498: CHOICE-01 primary report ===
    [
      "36206498-pfs-final-hr",
      "choice01",
      "progression-free-survival",
      "choice01PfsMain",
      "In CHOICE-01 for treatment-naive advanced NSCLC without EGFR or ALK mutations (465 patients), adding toripalimab to chemotherapy lengthened investigator-assessed progression-free survival versus placebo plus chemotherapy at the final analysis (HR 0.49, 95% CI 0.39 to 0.61; P < 0.0001).",
    ],
    [
      "36206498-pfs-final-median",
      "choice01",
      "progression-free-survival",
      "choice01PfsMain",
      "In CHOICE-01 for treatment-naive advanced NSCLC without EGFR or ALK mutations (309 vs 156 patients), median investigator-assessed progression-free survival at the final analysis was 8.4 months with toripalimab plus chemotherapy versus 5.6 months with placebo plus chemotherapy.",
    ],
    [
      "36206498-pfs-1yr",
      "choice01",
      "progression-free-survival",
      "choice01PfsMain",
      "In CHOICE-01 for treatment-naive advanced NSCLC without EGFR or ALK mutations (309 vs 156 patients), 1-year progression-free survival was 36.7% with toripalimab plus chemotherapy versus 17.2% with placebo plus chemotherapy.",
    ],
    [
      "36206498-orr",
      "choice01",
      "objective-response",
      "choice01Orr",
      "In CHOICE-01 for untreated advanced NSCLC without EGFR or ALK mutations (309 vs 156 patients), investigator-assessed objective response rate was 65.7% with toripalimab plus chemotherapy versus 46.2% with placebo plus chemotherapy (P < 0.0001).",
    ],
    [
      "36206498-irr",
      "choice01",
      "adverse-event",
      "choice01SafetyIrr",
      "In the CHOICE-01 primary report safety population, infusion-related reactions occurred in 2.6% of patients given toripalimab plus chemotherapy versus 1.3% given placebo plus chemotherapy.",
    ],
    [
      "36206498-tmb-high-pfs-hr",
      "choice01",
      "progression-free-survival",
      "choice01Biomarker",
      "In the CHOICE-01 exploratory TMB-high subgroup (122 patients), the progression-free survival hazard ratio for toripalimab plus chemotherapy versus placebo plus chemotherapy was 0.34 (95% CI 0.21 to 0.54; interaction P = 0.026).",
    ],
    [
      "36206498-tmb-high-pfs-median",
      "choice01",
      "progression-free-survival",
      "choice01Biomarker",
      "In the CHOICE-01 exploratory TMB-high subgroup (122 patients), median progression-free survival was 13.1 months with toripalimab plus chemotherapy versus 5.5 months with placebo plus chemotherapy.",
    ],
    [
      "36206498-tmb-low-pfs-hr",
      "choice01",
      "progression-free-survival",
      "choice01Biomarker",
      "In the CHOICE-01 exploratory TMB-low subgroup, the progression-free survival hazard ratio for toripalimab plus chemotherapy versus placebo plus chemotherapy was 0.62 (95% CI 0.46 to 0.83).",
    ],
    [
      "36206498-tmb-low-pfs-median",
      "choice01",
      "progression-free-survival",
      "choice01Biomarker",
      "In the CHOICE-01 exploratory TMB-low subgroup, median progression-free survival was 8.3 months with toripalimab plus chemotherapy versus 6.5 months with placebo plus chemotherapy.",
    ],
    [
      "36206498-tmb-high-orr",
      "choice01",
      "objective-response",
      "choice01Biomarker",
      "In the CHOICE-01 exploratory TMB-high subgroup (122 patients), objective response rate was 72.7% with toripalimab plus chemotherapy versus 46.7% with placebo plus chemotherapy.",
    ],
    [
      "36206498-smarca4-nonscc-pfs-median",
      "choice01NonScc",
      "progression-free-survival",
      "choice01Biomarker",
      "In the CHOICE-01 exploratory subgroup of non-squamous NSCLC with SMARCA4 mutations (33 patients), median progression-free survival was 9.9 months with toripalimab plus chemotherapy versus 2.9 months with placebo plus chemotherapy.",
    ],
    [
      "36206498-rb1-scc-pfs-median",
      "choice01Scc",
      "progression-free-survival",
      "choice01Biomarker",
      "In the CHOICE-01 exploratory subgroup of squamous NSCLC with RB1 mutations (21 patients), median progression-free survival was 4.2 months with toripalimab plus chemotherapy versus 8.2 months with placebo plus chemotherapy.",
    ],

    // === 36413710: CASTOR final OS ===
    [
      "36413710-os-hr",
      "castor",
      "overall-survival",
      "castorOsMain",
      "In CASTOR for relapsed or refractory multiple myeloma (498 patients, median follow-up 72.6 months), adding daratumumab to bortezomib and dexamethasone prolonged overall survival versus bortezomib and dexamethasone alone (HR 0.74, 95% CI 0.59 to 0.92; P = 0.0075).",
    ],
    [
      "36413710-os-median",
      "castor",
      "overall-survival",
      "castorOsMain",
      "In CASTOR for relapsed or refractory multiple myeloma (251 vs 247 patients, median follow-up 72.6 months), median overall survival was 49.6 months (95% CI 42.2 to 62.3) with daratumumab, bortezomib, and dexamethasone versus 38.5 months (95% CI 31.2 to 46.2) with bortezomib and dexamethasone.",
    ],
    [
      "36413710-os-1prior-hr",
      "castorOnePrior",
      "overall-survival",
      "castorOsSubgroup",
      "In the CASTOR prespecified subgroup of patients with one prior line of therapy, the overall survival hazard ratio for daratumumab, bortezomib, and dexamethasone versus bortezomib and dexamethasone was 0.56 (95% CI 0.39 to 0.80).",
    ],
    [
      "36413710-mrd-neg",
      "castor",
      "mrd-negativity",
      "castorMrd",
      "In CASTOR for relapsed or refractory multiple myeloma (251 vs 247 patients), minimal residual disease negativity at the 10^-5 threshold was 15.1% with daratumumab, bortezomib, and dexamethasone versus 1.6% with bortezomib and dexamethasone (P < 0.0001).",
    ],
    [
      "36413710-pfs2-hr",
      "castor",
      "progression-free-survival",
      "castorPfs2",
      "In CASTOR for relapsed or refractory multiple myeloma (498 patients), progression-free survival on the next line of therapy was longer with daratumumab, bortezomib, and dexamethasone versus bortezomib and dexamethasone (HR 0.43, 95% CI 0.34 to 0.54; P < 0.0001).",
    ],
    [
      "36413710-pfs2-median",
      "castor",
      "progression-free-survival",
      "castorPfs2",
      "In CASTOR for relapsed or refractory multiple myeloma (251 vs 247 patients), median progression-free survival on the next line of therapy was 37.7 months with daratumumab, bortezomib, and dexamethasone versus 19.9 months with bortezomib and dexamethasone.",
    ],
    [
      "36413710-subsequent-tx",
      "castor",
      "treatment-received",
      "castorSubseq",
      "In the CASTOR safety population, 161 of 243 patients (66.3%) in the daratumumab, bortezomib, and dexamethasone arm and 200 of 237 patients (84.4%) in the bortezomib and dexamethasone arm received subsequent therapy.",
    ],
    [
      "36413710-vd-crossover-dara-os-median",
      "castorCrossover",
      "overall-survival",
      "castorCrossover",
      "Among 87 CASTOR control-arm patients who crossed over per protocol to single-agent daratumumab after progression, median overall survival was 63.4 months (95% CI 51.2 to 72.4) and 35 (40.2%) remained alive.",
    ],
    [
      "36413710-first-subsequent-pfs-median",
      "castor",
      "progression-free-survival",
      "castorFirstSubseqPfs",
      "Among CASTOR patients who started a first subsequent line of therapy, median progression-free survival on that next line was 13.2 months (95% CI 10.1 to 15.4) in the daratumumab, bortezomib, and dexamethasone group versus 9.2 months (95% CI 7.4 to 10.6) in the bortezomib and dexamethasone group.",
    ],
    [
      "36413710-thrombocytopenia-g34",
      "castor",
      "adverse-event",
      "castorSafety",
      "In the CASTOR safety population (243 vs 237 patients), grade 3 or 4 thrombocytopenia occurred in 46.1% of patients given daratumumab, bortezomib, and dexamethasone versus 32.9% given bortezomib and dexamethasone.",
    ],
    [
      "36413710-anemia-g34",
      "castor",
      "adverse-event",
      "castorSafety",
      "In the CASTOR safety population (243 vs 237 patients), grade 3 or 4 anaemia occurred in 16.0% of patients in the daratumumab, bortezomib, and dexamethasone arm and 16.0% in the bortezomib and dexamethasone arm.",
    ],
    [
      "36413710-neutropenia-g34",
      "castor",
      "adverse-event",
      "castorSafety",
      "In the CASTOR safety population (243 vs 237 patients), grade 3 or 4 neutropenia occurred in 13.6% of patients given daratumumab, bortezomib, and dexamethasone versus 4.6% given bortezomib and dexamethasone.",
    ],
    [
      "36413710-lymphopenia-g34",
      "castor",
      "adverse-event",
      "castorSafety",
      "In the CASTOR safety population (243 vs 237 patients), grade 3 or 4 lymphopenia occurred in 10.3% of patients given daratumumab, bortezomib, and dexamethasone versus 2.5% given bortezomib and dexamethasone.",
    ],
    [
      "36413710-pneumonia-g34",
      "castor",
      "adverse-event",
      "castorSafety",
      "In the CASTOR safety population (243 vs 237 patients), grade 3 or 4 pneumonia occurred in 10.7% of patients given daratumumab, bortezomib, and dexamethasone versus 10.1% given bortezomib and dexamethasone.",
    ],
    [
      "36413710-infections-g34",
      "castor",
      "adverse-event",
      "castorSafety",
      "In the CASTOR safety population (243 vs 237 patients), grade 3 or 4 infections occurred in 72 of 243 patients (29.6%) given daratumumab, bortezomib, and dexamethasone versus 45 of 237 (19.0%) given bortezomib and dexamethasone.",
    ],
    [
      "36413710-sae-any",
      "castor",
      "adverse-event",
      "castorSafety",
      "In the CASTOR safety population (243 vs 237 patients), serious treatment-emergent adverse events occurred in 134 of 243 patients (55.1%) given daratumumab, bortezomib, and dexamethasone versus 81 of 237 (34.2%) given bortezomib and dexamethasone.",
    ],
    [
      "36413710-teae-disc",
      "castor",
      "treatment-discontinuation",
      "castorSafety",
      "In the CASTOR safety population (243 vs 237 patients), treatment-emergent adverse events led to discontinuation in 10.7% of patients given daratumumab, bortezomib, and dexamethasone versus 9.3% given bortezomib and dexamethasone.",
    ],
    [
      "36413710-infections-disc",
      "castor",
      "treatment-discontinuation",
      "castorSafety",
      "In the CASTOR safety population (243 vs 237 patients), infections led to treatment discontinuation in 7 of 243 patients (2.9%) given daratumumab, bortezomib, and dexamethasone versus 5 of 237 (2.1%) given bortezomib and dexamethasone.",
    ],
    [
      "36413710-teae-death",
      "castor",
      "adverse-event",
      "castorSafety",
      "In the CASTOR safety population (243 vs 237 patients), treatment-emergent adverse events resulting in death occurred in 17 of 243 patients (7.0%) given daratumumab, bortezomib, and dexamethasone versus 14 of 237 (5.9%) given bortezomib and dexamethasone.",
    ],
    [
      "36413710-spm",
      "castor",
      "second-primary",
      "castorSecondCancer",
      "In the CASTOR safety population (243 vs 237 patients), second primary malignancies occurred in 20 of 243 patients (8.2%) given daratumumab, bortezomib, and dexamethasone versus 5 of 237 (2.1%) given bortezomib and dexamethasone.",
    ],

    // === 36418170: ABX-CT-301 crossover PET/CT imaging ===
    [
      "36418170-tx-plan-changed",
      "abxImaging",
      "treatment-received",
      "abxPlanChange",
      "In ABX-CT-301 for biochemical prostate cancer recurrence, treatment plans were changed after undergoing both PSMA-1007 and fluorocholine PET/CT scans in 100 of 187 patients with before-and-after plans recorded (89 major changes).",
    ],
    [
      "36418170-ae-events",
      "abxImaging",
      "adverse-event",
      "abxSafety",
      "In ABX-CT-301 for biochemical prostate cancer recurrence, 4 adverse events occurred in 4 patients after 18F-PSMA-1007 PET/CT and 1 adverse event occurred in 1 patient after 18F-fluorocholine PET/CT, with none attributed to either radiotracer.",
    ],
    [
      "36418170-sae-none",
      "abxImaging",
      "adverse-event",
      "abxSafety",
      "In ABX-CT-301 for biochemical prostate cancer recurrence, no serious adverse events occurred after PSMA-1007 or fluorocholine PET/CT.",
    ],
    [
      "36418170-ae-disc-none",
      "abxImaging",
      "treatment-discontinuation",
      "abxSafety",
      "In ABX-CT-301 for biochemical prostate cancer recurrence, no patient discontinued study participation because of an adverse event.",
    ],

    // === 36443540: LATITUDE subsequent therapies ===
    [
      "36443540-os-iptw-chemo-vs-nonchemo-hr",
      "latChemoVsNonChemo",
      "overall-survival",
      "latIptw",
      "In the LATITUDE post hoc IPTW-weighted observational analysis of subsequent therapy after abiraterone (597-patient AAP arm), the overall survival hazard ratio for chemotherapy versus non-chemotherapy was 1.212 (95% CI 0.742 to 1.979), crossing no effect.",
    ],
    [
      "36443540-os-iptw-chemo-vs-other-hr",
      "latChemoVsOther",
      "overall-survival",
      "latIptw",
      "In the LATITUDE post hoc IPTW-weighted observational analysis of subsequent therapy after abiraterone (597-patient AAP arm), the overall survival hazard ratio for chemotherapy versus other treatments was 0.635 (95% CI 0.317 to 1.271), crossing no effect.",
    ],
    [
      "36443540-os-iptw-nonchemo-vs-other-hr",
      "latNonChemoVsOther",
      "overall-survival",
      "latIptw",
      "In the LATITUDE post hoc IPTW-weighted observational analysis of subsequent therapy after abiraterone (597-patient AAP arm), the overall survival hazard ratio for non-chemotherapy versus other treatments was 0.534 (95% CI 0.267 to 1.066), crossing no effect.",
    ],
    [
      "36443540-os-iptw-median",
      "latSubseqAll",
      "overall-survival",
      "latIptw",
      "In the LATITUDE post hoc IPTW-weighted analysis of 217 men receiving first subsequent therapy after abiraterone, weighted median overall survival was 15.8 months (95% CI 13.5 to 19.6) for chemotherapy (n = 127), 20.7 months (95% CI 14.9 to 30.1) for non-chemotherapy (n = 49), and 12.4 months (95% CI 4.0 to not reached) for other treatments (n = 41).",
    ],
    [
      "36443540-os-unadj-chemo-vs-nonchemo-hr",
      "latChemoVsNonChemo",
      "overall-survival",
      "latUnadj",
      "In the unadjusted post hoc observational analysis of 217 LATITUDE patients starting subsequent therapy after abiraterone, the overall survival hazard ratio for chemotherapy versus non-chemotherapy was 1.754 (95% CI 1.162 to 2.649).",
    ],
    [
      "36443540-os-unadj-chemo-vs-other-hr",
      "latChemoVsOther",
      "overall-survival",
      "latUnadj",
      "In the unadjusted post hoc observational analysis of 217 LATITUDE patients starting subsequent therapy after abiraterone, the overall survival hazard ratio for chemotherapy versus other treatments was 0.820 (95% CI 0.478 to 1.408), crossing no effect.",
    ],
    [
      "36443540-os-unadj-nonchemo-vs-other-hr",
      "latNonChemoVsOther",
      "overall-survival",
      "latUnadj",
      "In the unadjusted post hoc observational analysis of 217 LATITUDE patients starting subsequent therapy after abiraterone, the overall survival hazard ratio for non-chemotherapy versus other treatments was 0.528 (95% CI 0.294 to 0.947).",
    ],
    [
      "36443540-os-unadj-median",
      "latSubseqAll",
      "overall-survival",
      "latUnadj",
      "In the unadjusted post hoc analysis of 217 LATITUDE patients receiving subsequent therapy after abiraterone, median overall survival was 14.7 months (95% CI 13.1 to 16.8) for chemotherapy (n = 127), 23.3 months (95% CI 16.6 to 31.2) for non-chemotherapy (n = 49), and 10.3 months (95% CI 4.0 to 15.4) for other treatments (n = 41).",
    ],
    [
      "36443540-os-iptc-chemo-vs-nonchemo-hr",
      "latChemoVsNonChemo",
      "overall-survival",
      "latIptc",
      "In the LATITUDE post hoc IPTC-weighted sensitivity analysis of subsequent therapy after abiraterone (597-patient AAP arm), the overall survival hazard ratio for chemotherapy versus non-chemotherapy was 1.174 (95% CI 0.701 to 1.964), crossing no effect.",
    ],
    [
      "36443540-os-iptc-chemo-vs-other-hr",
      "latChemoVsOther",
      "overall-survival",
      "latIptc",
      "In the LATITUDE post hoc IPTC-weighted sensitivity analysis of subsequent therapy after abiraterone (597-patient AAP arm), the overall survival hazard ratio for chemotherapy versus other treatments was 0.604 (95% CI 0.296 to 1.233), crossing no effect.",
    ],
    [
      "36443540-os-iptc-nonchemo-vs-other-hr",
      "latNonChemoVsOther",
      "overall-survival",
      "latIptc",
      "In the LATITUDE post hoc IPTC-weighted sensitivity analysis of subsequent therapy after abiraterone (597-patient AAP arm), the overall survival hazard ratio for non-chemotherapy versus other treatments was 0.538 (95% CI 0.270 to 1.072), crossing no effect.",
    ],
    [
      "36443540-aap-disc-ae",
      "latSubseqAll",
      "treatment-discontinuation",
      "latDiscAe",
      "Among LATITUDE patients who started subsequent therapy after abiraterone, prior abiraterone discontinuation due to adverse events occurred in 6 of 127 (4.7%) in the chemotherapy group, 9 of 49 (18.4%) in the non-chemotherapy group, and 1 of 41 (2.4%) in the other-treatments group.",
    ],
  ],
});
