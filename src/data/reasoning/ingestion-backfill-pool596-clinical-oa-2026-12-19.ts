import type { ClaimInput, Endpoint, EvidenceLine } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool596-clinical-oa-2026-12-19.json";
import {
  definePool,
  type PoolContext,
  type PoolDesign,
  type PoolReading,
  type PoolRow,
  type SliceAdditions,
} from "./ingestion-pool";

// Wave 2026-12-w90 Pool 596 (Obsidian Tier 3 clinical OA papers):
// - PMID 42816529 (PMC13838683, NCT02264678): Study 4 Module 2 — ceralasertib +/- olaparib in advanced solid tumours and breast cancer
// - PMID 42550611 (PMC13574147, NCT00861705): CALGB 40603 (Alliance) — molecular evaluation of residual disease in TNBC
// - PMID 42487497 (PMC13392588, NCT03729596): CP-MGC-018-01 — vobramitamab duocarmazine phase 1/2 in advanced solid tumours
// - PMID 42463607 (PMC13630962, NCT05720039): SP NSM RCT — da Vinci SP robotic vs open nipple-sparing mastectomy in early breast cancer

const solidTumours = { cancer: "metastatic-cancer", disease: ["solid-tumours"] } as const satisfies Situation;
const her2NegAdvancedBreast = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative", "triple-negative"],
  clinicalStage: ["III", "IV"],
  phase: ["metastatic-later-line"],
} as const satisfies Situation;
const advancedTnbc = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  clinicalStage: ["III", "IV"],
  phase: ["metastatic-later-line"],
} as const satisfies Situation;
const tnbcResidual = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  clinicalStage: ["II", "III"],
  phase: ["post-neoadjuvant"],
  pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"],
  neoadjuvantImmunotherapy: ["not-given"],
} as const satisfies Situation;
const tnbcBasalPre = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  clinicalStage: ["II", "III"],
  phase: ["post-neoadjuvant"],
  neoadjuvantImmunotherapy: ["not-given"],
  intrinsicSubtype: ["basal"],
} as const satisfies Situation;
const mcrpc = { cancer: "prostate", prostateDiseaseState: ["mcrpc"] } as const satisfies Situation;
const metastaticNsclc = { cancer: "nsclc", clinicalStage: ["IV"] } as const satisfies Situation;
const metastaticMelanoma = { cancer: "melanoma", clinicalStage: ["IV"] } as const satisfies Situation;
const rmHnscc = { cancer: "recurrent-metastatic-hnscc" } as const satisfies Situation;
const nsmBreast = { cancer: "breast-cancer", mastectomyType: ["nipple-sparing"] } as const satisfies Situation;

const vobra = [{ kind: "strategy", id: "vobramitamab-duocarmazine" }] as const;
const rnsm = [{ kind: "procedure", id: "robotic-nipple-sparing-mastectomy" }] as const;
const openNsm = [{ kind: "procedure", id: "nipple-sparing-mastectomy", qualifier: "open" }] as const;

const designs = {
  study4Mono: {
    slice: "cup-treatment",
    population: solidTumours,
    intervention: ["ceralasertib"],
    comparator: [],
    comparatorKind: "none",
  },
  study4ComboSolid: {
    slice: "cup-treatment",
    population: solidTumours,
    intervention: ["ceralasertib", "olaparib"],
    comparator: [],
    comparatorKind: "none",
  },
  study4B3: {
    slice: "metastatic-tnbc",
    population: her2NegAdvancedBreast,
    intervention: ["ceralasertib", "olaparib"],
    comparator: [],
    comparatorKind: "none",
  },
  study4B4: {
    slice: "metastatic-tnbc",
    population: advancedTnbc,
    intervention: ["ceralasertib", "olaparib"],
    comparator: [],
    comparatorKind: "none",
  },
  calgbRdProlif: {
    slice: "tnbc-residual",
    population: tnbcResidual,
    intervention: [{ kind: "observation", id: "high-proliferation-residual-disease" }],
    comparator: [{ kind: "observation", id: "low-proliferation-residual-disease" }],
    comparatorKind: "observation",
  },
  calgbRdPam50: {
    slice: "tnbc-residual",
    population: tnbcResidual,
    intervention: [{ kind: "observation", id: "basal-like-residual-disease" }],
    comparator: [{ kind: "observation", id: "normal-like-residual-disease" }],
    comparatorKind: "observation",
  },
  calgbBasalPre: {
    slice: "tnbc-residual",
    population: tnbcBasalPre,
    intervention: [{ kind: "observation", id: "basal-like-residual-disease" }],
    comparator: [{ kind: "observation", id: "nonbasal-posttreatment-status" }],
    comparatorKind: "observation",
  },
  calgbBasalRd: {
    slice: "tnbc-residual",
    population: { ...tnbcResidual, intrinsicSubtype: ["basal"] } as const satisfies Situation,
    intervention: [{ kind: "observation", id: "basal-like-residual-disease" }],
    comparator: [{ kind: "observation", id: "nonbasal-residual-disease" }],
    comparatorKind: "observation",
  },
  vobraSolid: {
    slice: "cup-treatment",
    population: solidTumours,
    intervention: vobra,
    comparator: [],
    comparatorKind: "none",
  },
  vobraMcrpc: {
    slice: "metastatic-prostate",
    population: mcrpc,
    intervention: vobra,
    comparator: [],
    comparatorKind: "none",
  },
  vobraNsclc: {
    slice: "metastatic-nsclc",
    population: metastaticNsclc,
    intervention: vobra,
    comparator: [],
    comparatorKind: "none",
  },
  vobraTnbc: {
    slice: "metastatic-tnbc",
    population: advancedTnbc,
    intervention: vobra,
    comparator: [],
    comparatorKind: "none",
  },
  vobraMelanoma: {
    slice: "melanoma-io",
    population: metastaticMelanoma,
    intervention: vobra,
    comparator: [],
    comparatorKind: "none",
  },
  vobraScchn: {
    slice: "hnscc-treatment",
    population: rmHnscc,
    intervention: vobra,
    comparator: [],
    comparatorKind: "none",
  },
  spNsmRct: {
    slice: "mastectomy-type",
    population: nsmBreast,
    intervention: rnsm,
    comparator: openNsm,
    comparatorKind: "active",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  study4Solid:
    "This open-label dose-escalation cohort mixed multiple solid tumour types across ascending dose levels and reported descriptive estimates with no formal hypothesis testing.",
  study4B3:
    "This single-arm expansion cohort enrolled patients naive to PARP inhibitors without an olaparib-only control arm, reported descriptive estimates without formal hypothesis testing, and did not state survival time origins or median follow-up.",
  study4B4:
    "Enrolment in this single-arm cohort was curtailed early because patients were being recruited to VIOLETTE, efficacy was reported descriptively without formal hypothesis testing, and survival time origins and median follow-up were not stated.",
  calgbBio:
    "This exploratory biomarker analysis comes from a chemotherapy-era trial conducted without neoadjuvant immunotherapy, uses a small subset with matched residual disease specimens, and did not state the survival time origin.",
  vobraSolid:
    "This open-label early-phase study mixed multiple tumour types, had substantial toxicity that limited dosing duration, and development of vobramitamab duocarmazine was later discontinued.",
  vobraCohort:
    "This small single-arm tumour expansion cohort had no control arm, and development of vobramitamab duocarmazine was later discontinued after safety and efficacy review.",
  vobraCohortTte:
    "This small single-arm tumour expansion cohort had no control arm, reported median survival with ranges rather than confidence intervals without stating the time origin, and development of the drug was later discontinued.",
  spNsmSafety:
    "Enrolment stopped early after FDA clearance before reaching the planned sample size, and the report presents two-sided superiority p-values rather than the planned non-inferiority test.",
  spNsmPro:
    "Enrolment stopped early before reaching the planned sample size, and six-month questionnaires were completed by a subset of randomised patients without blinding.",
  spNsmImmature:
    "Enrolment stopped early before reaching the planned sample size and follow-up is too short to evaluate cancer recurrence or overall survival.",
} as const;

type D = keyof typeof designs;
type L = keyof typeof limits;

const additions = {
  "cup-treatment": {
    cohorts: [
      { id: "p596-study4-a1", description: "Study 4 Module 2 Part A1 safety population with advanced solid tumours receiving ceralasertib monotherapy", n: 13 },
      { id: "p596-study4-a1-eval", description: "Study 4 Module 2 Part A1 response-evaluable patients receiving ceralasertib monotherapy", n: 11, containedIn: "p596-study4-a1" },
      { id: "p596-study4-a2", description: "Study 4 Module 2 Part A2 safety population with advanced solid tumours receiving ceralasertib plus olaparib", n: 67 },
      { id: "p596-study4-a2-eval", description: "Study 4 Module 2 Part A2 response-evaluable patients receiving ceralasertib plus olaparib", n: 61, containedIn: "p596-study4-a2" },
      { id: "p596-vobra-all", description: "CP-MGC-018-01 overall safety population with advanced solid tumours receiving vobramitamab duocarmazine", n: 143 },
      { id: "p596-vobra-rde", description: "CP-MGC-018-01 patients treated with vobramitamab duocarmazine 3.0 mg/kg every 3 weeks", n: 121, containedIn: "p596-vobra-all" },
      { id: "p596-vobra-rde-eval", description: "CP-MGC-018-01 response-evaluable patients treated at 3.0 mg/kg every 3 weeks", n: 97, containedIn: "p596-vobra-rde" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-tnbc": {
    cohorts: [
      { id: "p596-study4-b3", description: "Study 4 Module 2 Part B3 expansion cohort with PARPi-naive BRCA1/2-mutated HER2-negative advanced breast cancer", n: 37 },
      { id: "p596-study4-b3-central", description: "Study 4 Module 2 Part B3 patients with centrally confirmed BRCA1/2-mutated breast cancer", n: 30, containedIn: "p596-study4-b3" },
      { id: "p596-study4-b4", description: "Study 4 Module 2 Part B4 expansion cohort with PARPi-naive BRCA1/2 wild-type advanced triple-negative breast cancer", n: 25 },
      { id: "p596-vobra-tnbc-eval", description: "CP-MGC-018-01 response-evaluable TNBC expansion cohort treated with vobramitamab duocarmazine 3.0 mg/kg", n: 16, containedIn: "p596-vobra-rde-eval" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "tnbc-residual": {
    cohorts: [
      { id: "p596-calgb40603-rd", trial: "calgb-40603", description: "CALGB 40603 patients with matched pretreatment and posttreatment residual-disease RNA-seq specimens", n: 70, containedIn: "calgb-40603-itt" },
      { id: "p596-calgb40603-basal-pre", trial: "calgb-40603", description: "CALGB 40603 patients with basal-like pretreatment tumours and matched posttreatment status", n: 123, containedIn: "calgb-40603-itt" },
      { id: "p596-calgb40603-basal-rd", trial: "calgb-40603", description: "CALGB 40603 patients with basal-like pretreatment tumours and residual disease in the breast", n: 54, containedIn: "p596-calgb40603-rd" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-prostate": {
    cohorts: [
      { id: "p596-vobra-mcrpc", description: "CP-MGC-018-01 mCRPC expansion cohort treated with vobramitamab duocarmazine 3.0 mg/kg", n: 41, containedIn: "p596-vobra-rde" },
      { id: "p596-vobra-mcrpc-eval", description: "CP-MGC-018-01 mCRPC expansion cohort with measurable disease evaluable for RECIST v1.1 response", n: 24, containedIn: "p596-vobra-mcrpc" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-nsclc": {
    cohorts: [
      { id: "p596-vobra-nsclc-eval", description: "CP-MGC-018-01 response-evaluable NSCLC expansion cohort treated with vobramitamab duocarmazine 3.0 mg/kg", n: 20, containedIn: "p596-vobra-rde-eval" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "melanoma-io": {
    cohorts: [
      { id: "p596-vobra-melanoma-eval", description: "CP-MGC-018-01 response-evaluable melanoma expansion cohort treated with vobramitamab duocarmazine 3.0 mg/kg", n: 21, containedIn: "p596-vobra-rde-eval" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "hnscc-treatment": {
    cohorts: [
      { id: "p596-vobra-scchn-eval", description: "CP-MGC-018-01 response-evaluable SCCHN expansion cohort treated with vobramitamab duocarmazine 3.0 mg/kg", n: 13, containedIn: "p596-vobra-rde-eval" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "mastectomy-type": {
    cohorts: [
      { id: "p596-spnsm-itt", description: "SP NSM RCT (NCT05720039) women with clinical Tis to T2, N0 breast cancer randomised to da Vinci SP rNSM versus open NSM and completing surgery", n: 74 },
      { id: "p596-spnsm-rnsm", description: "SP NSM RCT patients randomised to da Vinci SP robotic nipple-sparing mastectomy", n: 37, containedIn: "p596-spnsm-itt" },
      { id: "p596-spnsm-breasts", description: "SP NSM RCT operated breasts (65 rNSM and 66 open NSM) among 74 randomised patients", n: 131, containedIn: "p596-spnsm-itt" },
      { id: "p596-spnsm-6m", description: "SP NSM RCT patients completing 6-month postoperative follow-up (29 rNSM and 30 open NSM)", n: 59, containedIn: "p596-spnsm-itt" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const readings: readonly PoolReading<D, L>[] = [
  // 42816529 — Lopez et al. (ceralasertib +/- olaparib)
  [
    "42816529-a2-dlt",
    "study4ComboSolid",
    "adverse-event",
    "study4Solid",
    "In Lopez and colleagues' Part A2 study of ceralasertib plus olaparib in advanced solid tumours, dose-limiting toxicities occurred in 2 of 6 patients in Cohort 4, 1 of 6 in Cohort 6, 1 of 3 in Cohort 8, 3 of 5 in Cohort 11, and 2 of 9 in Cohort 12.",
  ],
  [
    "42816529-a1-teae-g3",
    "study4Mono",
    "adverse-event",
    "study4Solid",
    "In Lopez and colleagues' Part A1 study of ceralasertib monotherapy in advanced solid tumours, 4 of 13 patients (30.8%) had grade 3 or higher treatment-emergent adverse events.",
  ],
  [
    "42816529-a1-disc",
    "study4Mono",
    "treatment-discontinuation",
    "study4Solid",
    "In Lopez and colleagues' Part A1 study of ceralasertib monotherapy in advanced solid tumours, 2 of 13 patients (15.4%) discontinued ceralasertib because of adverse events.",
  ],
  [
    "42816529-a1-orr",
    "study4Mono",
    "objective-response",
    "study4Solid",
    "In Lopez and colleagues' Part A1 study of ceralasertib monotherapy in advanced solid tumours, 0 of 11 response-evaluable patients had an objective response.",
  ],
  [
    "42816529-a2-teae-g3",
    "study4ComboSolid",
    "adverse-event",
    "study4Solid",
    "In Lopez and colleagues' Part A2 study of ceralasertib plus olaparib in advanced solid tumours, 40 of 67 patients (59.7%) had grade 3 or higher treatment-emergent adverse events.",
  ],
  [
    "42816529-a2-disc",
    "study4ComboSolid",
    "treatment-discontinuation",
    "study4Solid",
    "In Lopez and colleagues' Part A2 study of ceralasertib plus olaparib in advanced solid tumours, 3 of 67 patients (4.5%) discontinued ceralasertib because of adverse events.",
  ],
  [
    "42816529-a2-orr",
    "study4ComboSolid",
    "objective-response",
    "study4Solid",
    "In Lopez and colleagues' Part A2 study of ceralasertib plus olaparib in advanced solid tumours, 10 of 61 response-evaluable patients (16.4%; 80% confidence interval 10.45% to 24.13%) had an objective response.",
  ],
  [
    "42816529-a2-pfs",
    "study4ComboSolid",
    "progression-free-survival",
    "study4Solid",
    "In Lopez and colleagues' Part A2 study of ceralasertib plus olaparib in 67 patients with advanced solid tumours, median progression-free survival was 3.7 months (80% confidence interval 3.5 to 3.9 months).",
  ],
  [
    "42816529-b3-teae-g3",
    "study4B3",
    "adverse-event",
    "study4B3",
    "In Lopez and colleagues' Part B3 expansion of ceralasertib plus olaparib in BRCA1/2-mutated HER2-negative advanced breast cancer, 16 of 37 patients (43.2%) had grade 3 or higher treatment-emergent adverse events.",
  ],
  [
    "42816529-b3-disc",
    "study4B3",
    "treatment-discontinuation",
    "study4B3",
    "In Lopez and colleagues' Part B3 expansion of ceralasertib plus olaparib in BRCA1/2-mutated HER2-negative advanced breast cancer, 2 of 37 patients (5.4%) discontinued treatment because of adverse events.",
  ],
  [
    "42816529-b3-orr",
    "study4B3",
    "objective-response",
    "study4B3",
    "In Lopez and colleagues' Part B3 expansion of ceralasertib plus olaparib in BRCA1/2-mutated HER2-negative advanced breast cancer, 14 of 37 patients (37.8%; 80% confidence interval 27.02% to 49.71%) had a confirmed objective response.",
  ],
  [
    "42816529-b3-central-orr",
    "study4B3",
    "objective-response",
    "study4B3",
    "In Lopez and colleagues' Part B3 expansion of ceralasertib plus olaparib, among 30 patients with centrally confirmed BRCA1/2-mutated HER2-negative advanced breast cancer, 12 (40.0%) had an objective response.",
  ],
  [
    "42816529-b3-pfs",
    "study4B3",
    "progression-free-survival",
    "study4B3",
    "In Lopez and colleagues' Part B3 expansion of ceralasertib plus olaparib in 37 patients with BRCA1/2-mutated HER2-negative advanced breast cancer, median progression-free survival was 8.5 months (80% confidence interval 5.8 to 11.2 months).",
  ],
  [
    "42816529-b3-os",
    "study4B3",
    "overall-survival",
    "study4B3",
    "In Lopez and colleagues' Part B3 expansion of ceralasertib plus olaparib in 37 patients with BRCA1/2-mutated HER2-negative advanced breast cancer, median overall survival was 23.9 months (80% confidence interval 18.9 to 31.2 months).",
  ],
  [
    "42816529-b4-teae-g3",
    "study4B4",
    "adverse-event",
    "study4B4",
    "In Lopez and colleagues' Part B4 expansion of ceralasertib plus olaparib in BRCA1/2 wild-type advanced triple-negative breast cancer, 9 of 25 patients (36.0%) had grade 3 or higher treatment-emergent adverse events.",
  ],
  [
    "42816529-b4-fatal",
    "study4B4",
    "adverse-event",
    "study4B4",
    "In Lopez and colleagues' Part B4 expansion of ceralasertib plus olaparib in BRCA1/2 wild-type advanced triple-negative breast cancer, 2 of 25 patients (8.0%) had adverse events leading to death.",
  ],
  [
    "42816529-b4-disc",
    "study4B4",
    "treatment-discontinuation",
    "study4B4",
    "In Lopez and colleagues' Part B4 expansion of ceralasertib plus olaparib in BRCA1/2 wild-type advanced triple-negative breast cancer, 1 of 25 patients (4.0%) discontinued treatment because of an adverse event.",
  ],
  [
    "42816529-b4-orr",
    "study4B4",
    "objective-response",
    "study4B4",
    "In Lopez and colleagues' Part B4 expansion of ceralasertib plus olaparib in BRCA1/2 wild-type advanced triple-negative breast cancer, 0 of 25 patients had an objective response.",
  ],
  [
    "42816529-b4-pfs",
    "study4B4",
    "progression-free-survival",
    "study4B4",
    "In Lopez and colleagues' Part B4 expansion of ceralasertib plus olaparib in 25 patients with BRCA1/2 wild-type advanced triple-negative breast cancer, median progression-free survival was 3.1 months (80% confidence interval 2.0 to 3.9 months).",
  ],
  [
    "42816529-b4-os",
    "study4B4",
    "overall-survival",
    "study4B4",
    "In Lopez and colleagues' Part B4 expansion of ceralasertib plus olaparib in 25 patients with BRCA1/2 wild-type advanced triple-negative breast cancer, median overall survival was 13.2 months (80% confidence interval 9.6 to 14.1 months).",
  ],

  // 42550611 — CALGB 40603 residual disease molecular evaluation
  [
    "42550611-prolif-os-5y",
    "calgbRdProlif",
    "overall-survival",
    "calgbBio",
    "In CALGB 40603 among 70 patients with residual triple-negative breast cancer after neoadjuvant chemotherapy, 5-year overall survival was 39.1% for high-proliferation, 69.6% for moderate-proliferation, and 68.8% for low-proliferation residual disease (log-rank P = 0.0039).",
  ],
  [
    "42550611-prolif-os-hr",
    "calgbRdProlif",
    "overall-survival",
    "calgbBio",
    "In CALGB 40603 among 70 patients with residual triple-negative breast cancer after neoadjuvant chemotherapy, the hazard ratio for death comparing high-proliferation with low-proliferation residual disease was 2.9 (95% confidence interval 1.24 to 6.81; P = 0.014).",
  ],
  [
    "42550611-pam50-os-5y",
    "calgbRdPam50",
    "overall-survival",
    "calgbBio",
    "In CALGB 40603 among 70 patients with residual triple-negative breast cancer after neoadjuvant chemotherapy, 5-year overall survival by residual-disease PAM50 subtype was 36.4% for basal-like, 65.6% for Claudin-low, 62.5% for luminal A, and 78.9% for normal-like (log-rank P = 0.0018).",
  ],
  [
    "42550611-pam50-basal-vs-normal-os-hr",
    "calgbRdPam50",
    "overall-survival",
    "calgbBio",
    "In CALGB 40603 among 70 patients with residual triple-negative breast cancer after neoadjuvant chemotherapy, the hazard ratio for death comparing basal-like with normal-like residual disease was 6.04 (95% confidence interval 2.00 to 18.19; P = 0.0014).",
  ],
  [
    "42550611-basal-basal-vs-nonbasal-os-5y",
    "calgbBasalPre",
    "overall-survival",
    "calgbBio",
    "In CALGB 40603 among 123 patients with basal-like pretreatment triple-negative breast cancer, 5-year overall survival was 33.3% in 21 patients with basal-like residual disease versus 75.1% in 102 patients with nonbasal-like posttreatment status (log-rank P < 0.0001).",
  ],
  [
    "42550611-basal-basal-vs-nonbasal-os-hr",
    "calgbBasalPre",
    "overall-survival",
    "calgbBio",
    "In CALGB 40603 among 123 patients with basal-like pretreatment triple-negative breast cancer, the hazard ratio for death comparing basal-like residual disease with nonbasal-like posttreatment status was 4.86 (95% confidence interval 2.59 to 9.11; P < 0.0001).",
  ],
  [
    "42550611-basal-rd-os-hr",
    "calgbBasalRd",
    "overall-survival",
    "calgbBio",
    "In CALGB 40603 among 54 patients with basal-like pretreatment triple-negative breast cancer and residual disease in the breast, the hazard ratio for death comparing basal-like with nonbasal-like residual disease was 2.71 (95% confidence interval 1.57 to 7.43; P = 0.0019).",
  ],

  // 42487497 — Shenderov et al. (vobramitamab duocarmazine)
  [
    "42487497-all-trae-g3",
    "vobraSolid",
    "adverse-event",
    "vobraSolid",
    "In Shenderov and colleagues' study of vobramitamab duocarmazine in advanced solid tumours, 93 of 143 treated patients (65.0%) had grade 3 or higher treatment-related adverse events.",
  ],
  [
    "42487497-rde-trae-g3",
    "vobraSolid",
    "adverse-event",
    "vobraSolid",
    "In Shenderov and colleagues' study of vobramitamab duocarmazine at 3.0 mg/kg in advanced solid tumours, 79 of 121 treated patients (65.3%) had grade 3 or higher treatment-related adverse events.",
  ],
  [
    "42487497-rde-fatal",
    "vobraSolid",
    "adverse-event",
    "vobraSolid",
    "In Shenderov and colleagues' study of vobramitamab duocarmazine at 3.0 mg/kg in advanced solid tumours, 4 of 121 treated patients (3.3%) died because of adverse events within 30 days of the last dose.",
  ],
  [
    "42487497-rde-disc",
    "vobraSolid",
    "treatment-discontinuation",
    "vobraSolid",
    "In Shenderov and colleagues' study of vobramitamab duocarmazine at 3.0 mg/kg in advanced solid tumours, 34 of 121 treated patients (28.1%) discontinued treatment because of treatment-emergent adverse events.",
  ],
  [
    "42487497-rde-orr",
    "vobraSolid",
    "objective-response",
    "vobraSolid",
    "In Shenderov and colleagues' study of vobramitamab duocarmazine at 3.0 mg/kg in advanced solid tumours, 7 of 97 response-evaluable patients (7.2%; 95% confidence interval 3.0% to 14.3%) had a confirmed objective response.",
  ],
  [
    "42487497-mcrpc-orr",
    "vobraMcrpc",
    "objective-response",
    "vobraCohort",
    "In Shenderov and colleagues' study of vobramitamab duocarmazine in metastatic castration-resistant prostate cancer, 2 of 24 response-evaluable patients (8.3%; 95% confidence interval 1.0% to 27.0%) had a confirmed objective response.",
  ],
  [
    "42487497-mcrpc-psa50",
    "vobraMcrpc",
    "psa-response",
    "vobraCohort",
    "In Shenderov and colleagues' study of vobramitamab duocarmazine in metastatic castration-resistant prostate cancer, 18 of 41 evaluable patients (43.9%; 95% confidence interval 28.5% to 60.1%) had a confirmed PSA50 response.",
  ],
  [
    "42487497-nsclc-orr",
    "vobraNsclc",
    "objective-response",
    "vobraCohort",
    "In Shenderov and colleagues' study of vobramitamab duocarmazine in non-small cell lung cancer, 3 of 20 response-evaluable patients (15.0%; 95% confidence interval 3.2% to 37.9%) had a confirmed objective response.",
  ],
  [
    "42487497-tnbc-orr",
    "vobraTnbc",
    "objective-response",
    "vobraCohort",
    "In Shenderov and colleagues' study of vobramitamab duocarmazine in triple-negative breast cancer, 0 of 16 response-evaluable patients (0%; 95% confidence interval 0% to 20.6%) had a confirmed objective response.",
  ],
  [
    "42487497-melanoma-orr",
    "vobraMelanoma",
    "objective-response",
    "vobraCohort",
    "In Shenderov and colleagues' study of vobramitamab duocarmazine in melanoma, 1 of 21 response-evaluable patients (4.8%; 95% confidence interval 0.1% to 23.8%) had a confirmed objective response.",
  ],
  [
    "42487497-scchn-orr",
    "vobraScchn",
    "objective-response",
    "vobraCohort",
    "In Shenderov and colleagues' study of vobramitamab duocarmazine in squamous cell carcinoma of the head and neck, 1 of 13 response-evaluable patients (7.7%; 95% confidence interval 0.2% to 36.0%) had a confirmed objective response.",
  ],
  [
    "42487497-mcrpc-pfs",
    "vobraMcrpc",
    "progression-free-survival",
    "vobraCohortTte",
    "In Shenderov and colleagues' expansion cohort of vobramitamab duocarmazine in 41 patients with metastatic castration-resistant prostate cancer, median progression-free survival was 5.5 months.",
  ],
  [
    "42487497-mcrpc-os",
    "vobraMcrpc",
    "overall-survival",
    "vobraCohortTte",
    "In Shenderov and colleagues' expansion cohort of vobramitamab duocarmazine in 41 patients with metastatic castration-resistant prostate cancer, median overall survival was 12.3 months.",
  ],

  // 42463607 — SP NSM RCT (da Vinci SP vs open nipple-sparing mastectomy)
  [
    "42463607-sae",
    "spNsmRct",
    "adverse-event",
    "spNsmSafety",
    "In the SP NSM randomised trial in early-stage breast cancer, serious adverse events by the 42-day postoperative visit occurred in 3 of 37 patients (8.1%) undergoing robotic nipple-sparing mastectomy versus 8 of 37 patients (21.6%) undergoing open nipple-sparing mastectomy (p = 0.19).",
  ],
  [
    "42463607-reoperation",
    "spNsmRct",
    "reconstruction-complication",
    "spNsmSafety",
    "In the SP NSM randomised trial in early-stage breast cancer, unplanned reoperations by the 42-day visit occurred in 2 of 37 patients (5.4%) after robotic nipple-sparing mastectomy versus 8 of 37 patients (21.6%) after open nipple-sparing mastectomy (p = 0.085).",
  ],
  [
    "42463607-readmission",
    "spNsmRct",
    "adverse-event",
    "spNsmSafety",
    "In the SP NSM randomised trial in early-stage breast cancer, postoperative hospital readmissions occurred in 0 of 37 patients (0.0%) after robotic nipple-sparing mastectomy versus 2 of 37 patients (5.4%) after open nipple-sparing mastectomy.",
  ],
  [
    "42463607-nac-preservation",
    "spNsmRct",
    "reconstruction-complication",
    "spNsmSafety",
    "In the SP NSM randomised trial in early-stage breast cancer, nipple-areolar complex preservation at 42 days was 65 of 65 breasts (100.0%) after robotic nipple-sparing mastectomy versus 65 of 66 breasts (98.5%) after open nipple-sparing mastectomy (p > 0.9).",
  ],
  [
    "42463607-breastq-sat",
    "spNsmRct",
    "quality-of-life",
    "spNsmPro",
    "In the SP NSM randomised trial in early-stage breast cancer, mean six-month change from baseline in BREAST-Q Satisfaction with Breasts was -0.6 points after robotic nipple-sparing mastectomy versus -6.3 points after open nipple-sparing mastectomy (p = 0.3).",
  ],
  [
    "42463607-breastq-chest",
    "spNsmRct",
    "quality-of-life",
    "spNsmPro",
    "In the SP NSM randomised trial in early-stage breast cancer, mean six-month change from baseline in BREAST-Q Physical Well-Being of the chest was -9.1 points after robotic nipple-sparing mastectomy versus -16.6 points after open nipple-sparing mastectomy (p = 0.10).",
  ],
  [
    "42463607-mortality-6m",
    "spNsmRct",
    "overall-survival",
    "spNsmImmature",
    "In the SP NSM randomised trial in early-stage breast cancer, mortality through six months was 0 of 37 patients (0.0%) after robotic nipple-sparing mastectomy and 0 of 37 patients (0.0%) after open nipple-sparing mastectomy.",
  ],
];

const SAFETY_ENDPOINTS = new Set<Endpoint>(["adverse-event", "treatment-discontinuation", "reconstruction-complication"]);

function isRandomised(r: PoolRow): boolean {
  return r.id.startsWith("42463607-");
}

function isBiomarker(r: PoolRow): boolean {
  return r.id.startsWith("42550611-");
}

export const pool596 = definePool({
  pool: 596,
  results: batch,
  additions,
  designs,
  limits,
  readings,
  rules: {
    applicability(r: PoolRow, _c: PoolContext): Record<string, string> {
      if (isBiomarker(r)) {
        return {
          analysis: "Exploratory correlative biomarker analysis from a randomised chemotherapy trial.",
        };
      }
      return {};
    },
    kind(_r: PoolRow, c: PoolContext): ClaimInput["kind"] {
      if (SAFETY_ENDPOINTS.has(c.endpoint)) return "safety";
      return "rate";
    },
    inference(r: PoolRow, _c: PoolContext): EvidenceLine["inference"] {
      if (isRandomised(r)) return "randomized-comparison";
      if (isBiomarker(r)) {
        return r.kind === "relative-effect" ? "prognostic-association" : "observational-rate";
      }
      return "single-arm";
    },
    uncontrolled: {
      when(r: PoolRow): boolean {
        return !isRandomised(r);
      },
      note: "There was no concurrent control arm for this comparison.",
    },
  },
});
