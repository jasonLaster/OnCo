import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool560-trials-2026-12-19.json";
import { definePool, descriptiveAnalysis, type PoolDesign, type PoolReading, type SliceAdditions } from "./ingestion-pool";

const ewingLocal: Situation = { cancer: "ewing-sarcoma", boneSarcomaSetting: ["localised-at-diagnosis"] };
const gbmMaint: Situation = { cancer: "glioblastoma", gbmSetting: ["maintenance-without-progression"] };
const gbmMaintMeth: Situation = { cancer: "glioblastoma", gbmSetting: ["maintenance-without-progression"], mgmtMethylation: ["methylated"] };
const gbmRecurrent: Situation = { cancer: "glioblastoma" };
const cllRelapsed: Situation = {
  cancer: "cll",
  cllLine: ["relapsed-refractory"],
  cllPriorTargeted: ["targeted-therapy-naive", "venetoclax-exposed"],
};
const cllRelapsedTp53: Situation = {
  ...cllRelapsed,
  cllTp53Status: ["del17p-or-tp53-mutated"],
};
const esccAll: Situation = {
  cancer: "esophageal",
  phase: ["metastatic-first-line"],
  resectability: ["locally-advanced", "metastatic"],
  oesophagealHistology: ["squamous"],
};
const esccPdl1Pos: Situation = {
  ...esccAll,
  pdl1TumourCells: ["1-to-49", "50-or-more"],
};
const esccPdl1Neg: Situation = {
  ...esccAll,
  pdl1TumourCells: ["below-1"],
};

type DesignKey =
  | "ee99Single"
  | "ee99VacVsVai"
  | "ee99VaiVsVac"
  | "dcvaxNgbmEcp"
  | "dcvaxNgbmMethEcp"
  | "dcvaxRgbmEcp"
  | "dcvaxNgbmRct"
  | "dcvaxSafetySingle"
  | "alpineInterim"
  | "alpineInterimTp53"
  | "cm648JpNivoIpiPos"
  | "cm648JpNivoIpiAll"
  | "cm648JpNivoIpiNeg"
  | "cm648JpNivoChemoPos"
  | "cm648JpNivoChemoAll"
  | "cm648JpNivoChemoNeg";

const designs: Record<DesignKey, PoolDesign> = {
  ee99Single: {
    slice: "bone-sarcoma",
    population: ewingLocal,
    intervention: ["vincristine", "ifosfamide", "doxorubicin", "etoposide", "dactinomycin", "cyclophosphamide"],
    comparator: [],
    comparatorKind: "none",
    regimen: "vide-induction-then-vac-or-vai-consolidation-5-year-survivors",
  },
  ee99VacVsVai: {
    slice: "bone-sarcoma",
    population: ewingLocal,
    intervention: ["vincristine", "dactinomycin", "cyclophosphamide"],
    comparator: ["vincristine", "dactinomycin", "ifosfamide"],
    comparatorKind: "active",
    regimen: "consolidation-after-common-vide-ifosfamide-induction",
  },
  ee99VaiVsVac: {
    slice: "bone-sarcoma",
    population: ewingLocal,
    intervention: ["vincristine", "dactinomycin", "ifosfamide"],
    comparator: ["vincristine", "dactinomycin", "cyclophosphamide"],
    comparatorKind: "active",
    regimen: "consolidation-after-common-vide-ifosfamide-induction",
  },
  dcvaxNgbmEcp: {
    slice: "glioblastoma-mgmt",
    population: gbmMaint,
    intervention: ["dcvax-l", "temozolomide"],
    comparator: ["temozolomide"],
    comparatorKind: "active",
    regimen: "dcvax-l-plus-soc-vs-external-controls-from-other-trials",
  },
  dcvaxNgbmMethEcp: {
    slice: "glioblastoma-mgmt",
    population: gbmMaintMeth,
    intervention: ["dcvax-l", "temozolomide"],
    comparator: ["temozolomide"],
    comparatorKind: "active",
    regimen: "dcvax-l-plus-soc-vs-external-controls-from-other-trials",
  },
  dcvaxRgbmEcp: {
    slice: "glioblastoma-mgmt",
    population: gbmRecurrent,
    intervention: ["dcvax-l"],
    comparator: [{ kind: "strategy", id: "external-recurrent-glioblastoma-control-care" }],
    comparatorKind: "active",
    regimen: "placebo-crossover-to-dcvax-l-at-recurrence-vs-external-controls",
  },
  dcvaxNgbmRct: {
    slice: "glioblastoma-mgmt",
    population: gbmMaint,
    intervention: ["dcvax-l", "temozolomide"],
    comparator: ["temozolomide"],
    comparatorKind: "placebo",
    regimen: "within-trial-randomised-dcvax-l-vs-placebo-with-temozolomide",
  },
  dcvaxSafetySingle: {
    slice: "glioblastoma-mgmt",
    population: gbmMaint,
    intervention: ["dcvax-l", "temozolomide"],
    comparator: [],
    comparatorKind: "none",
  },
  alpineInterim: {
    slice: "cll-treatment",
    population: cllRelapsed,
    intervention: ["zanubrutinib"],
    comparator: ["ibrutinib"],
    comparatorKind: "active",
  },
  alpineInterimTp53: {
    slice: "cll-treatment",
    population: cllRelapsedTp53,
    intervention: ["zanubrutinib"],
    comparator: ["ibrutinib"],
    comparatorKind: "active",
  },
  cm648JpNivoIpiPos: {
    slice: "oesophageal-treatment",
    population: esccPdl1Pos,
    intervention: ["nivolumab", "ipilimumab"],
    comparator: ["fluorouracil", "cisplatin"],
    comparatorKind: "active",
  },
  cm648JpNivoIpiAll: {
    slice: "oesophageal-treatment",
    population: esccAll,
    intervention: ["nivolumab", "ipilimumab"],
    comparator: ["fluorouracil", "cisplatin"],
    comparatorKind: "active",
  },
  cm648JpNivoIpiNeg: {
    slice: "oesophageal-treatment",
    population: esccPdl1Neg,
    intervention: ["nivolumab", "ipilimumab"],
    comparator: ["fluorouracil", "cisplatin"],
    comparatorKind: "active",
  },
  cm648JpNivoChemoPos: {
    slice: "oesophageal-treatment",
    population: esccPdl1Pos,
    intervention: ["nivolumab", "fluorouracil", "cisplatin"],
    comparator: ["fluorouracil", "cisplatin"],
    comparatorKind: "active",
  },
  cm648JpNivoChemoAll: {
    slice: "oesophageal-treatment",
    population: esccAll,
    intervention: ["nivolumab", "fluorouracil", "cisplatin"],
    comparator: ["fluorouracil", "cisplatin"],
    comparatorKind: "active",
  },
  cm648JpNivoChemoNeg: {
    slice: "oesophageal-treatment",
    population: esccPdl1Neg,
    intervention: ["nivolumab", "fluorouracil", "cisplatin"],
    comparator: ["fluorouracil", "cisplatin"],
    comparatorKind: "active",
  },
};

const additions: SliceAdditions = {
  "bone-sarcoma": {
    cohorts: [
      { id: "p560-ee99-fr-surv", trial: "euro-ewing99", n: 172, description: "Euro-EWING99-R1 French 5-year relapse-free survivors with long-term follow-up data (84 VAC, 88 VAI)." },
      { id: "p560-ee99-fr-cardiac", trial: "euro-ewing99", containedIn: "p560-ee99-fr-surv", n: 111, description: "Euro-EWING99-R1 French 5-year survivors with cardiac evaluation at least 5 years after diagnosis (52 VAC, 59 VAI)." },
      { id: "p560-ee99-fr-glomerular", trial: "euro-ewing99", containedIn: "p560-ee99-fr-surv", n: 130, description: "Euro-EWING99-R1 French 5-year survivors with glomerular evaluation at least 5 years after diagnosis (59 VAC, 71 VAI)." },
      { id: "p560-ee99-fr-proteinuria", trial: "euro-ewing99", containedIn: "p560-ee99-fr-surv", n: 65, description: "Euro-EWING99-R1 French 5-year survivors evaluated for proteinuria at least 5 years after diagnosis (30 VAC, 35 VAI)." },
      { id: "p560-ee99-fr-men-pubertal", trial: "euro-ewing99", containedIn: "p560-ee99-fr-surv", n: 66, description: "Euro-EWING99-R1 French pubertal or postpubertal male 5-year survivors at last evaluation (28 VAC, 38 VAI)." },
      { id: "p560-ee99-fr-men-eval", trial: "euro-ewing99", containedIn: "p560-ee99-fr-men-pubertal", n: 43, description: "Euro-EWING99-R1 French pubertal male 5-year survivors evaluated for gonadal toxicity." },
      { id: "p560-ee99-fr-women-pubertal", trial: "euro-ewing99", containedIn: "p560-ee99-fr-surv", n: 67, description: "Euro-EWING99-R1 French pubertal or postpubertal female 5-year survivors at last evaluation (34 VAC, 33 VAI)." },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "glioblastoma-mgmt": {
    cohorts: [
      { id: "p560-dcvax-itt", trial: "nct00045968", n: 331, description: "NCT00045968 enrolled and randomised newly diagnosed glioblastoma patients (232 DCVax-L, 99 placebo)." },
      { id: "p560-dcvax-ngbm-ecp", trial: "nct00045968", n: 1598, description: "NCT00045968 newly diagnosed glioblastoma DCVax-L cohort (232) compared with external control population from 5 randomised trials (1,366)." },
      { id: "p560-dcvax-ngbm-mgmt-meth", trial: "nct00045968", containedIn: "p560-dcvax-ngbm-ecp", n: 289, description: "MGMT-methylated newly diagnosed glioblastoma DCVax-L cohort (90) compared with external controls (199)." },
      { id: "p560-dcvax-rgbm-ecp", trial: "nct00045968", n: 704, description: "NCT00045968 placebo patients who crossed over to DCVax-L at recurrence (64) compared with external controls from 10 recurrent glioblastoma trials (640)." },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "cll-treatment": {
    cohorts: [
      { id: "p560-alpine-interim-itt", trial: "alpine", containedIn: "cll-alpine", n: 415, description: "ALPINE preplanned interim efficacy set: first 415 of 652 randomised patients (207 zanubrutinib, 208 ibrutinib)." },
      { id: "p560-alpine-interim-safety", trial: "alpine", containedIn: "p560-alpine-interim-itt", n: 411, description: "ALPINE interim safety set among the first 415 randomised patients (204 zanubrutinib, 207 ibrutinib)." },
      { id: "p560-alpine-interim-tp53", trial: "alpine", containedIn: ["p560-alpine-interim-itt", "cll-alpine-tp53"], n: 79, description: "ALPINE interim del(17p) and/or TP53-mutated subset among the first 415 randomised patients (41 zanubrutinib, 38 ibrutinib)." },
      { id: "p560-alpine-interim-del11q", trial: "alpine", containedIn: "p560-alpine-interim-itt", n: 116, description: "ALPINE interim del(11q) subset among the first 415 randomised patients (61 zanubrutinib, 55 ibrutinib)." },
    ],
    // Bound interim cuts superseded by the 2023/2024 full-population ALPINE cuts (history lives on `supersedes`, not standalone superseded claims).
    bindings: [
      { result: "36395435-orr-inv", population: cllRelapsed, endpoint: "objective-response", intervention: ["zanubrutinib"], comparator: ["ibrutinib"], comparatorKind: "active" },
      { result: "36395435-pfs-hr", population: cllRelapsed, endpoint: "progression-free-survival", intervention: ["zanubrutinib"], comparator: ["ibrutinib"], comparatorKind: "active" },
      { result: "36395435-os-hr", population: cllRelapsed, endpoint: "overall-survival", intervention: ["zanubrutinib"], comparator: ["ibrutinib"], comparatorKind: "active" },
      { result: "36395435-ae-cardiac", population: cllRelapsed, endpoint: "cardiac-event", intervention: ["zanubrutinib"], comparator: ["ibrutinib"], comparatorKind: "active" },
      { result: "36395435-ae-afib", population: cllRelapsed, endpoint: "cardiac-event", intervention: ["zanubrutinib"], comparator: ["ibrutinib"], comparatorKind: "active" },
    ],
    claims: [],
    defeaters: [],
  },
  "oesophageal-treatment": {
    cohorts: [
      { id: "p560-cm648-jp-all", trial: "checkmate-648", containedIn: "oes-cm", n: 394, description: "CheckMate 648 Japanese subpopulation: all randomised Japanese patients (131 NIVO+IPI, 126 NIVO+Chemo, 137 Chemo)." },
      { id: "p560-cm648-jp-pdl1-pos", trial: "checkmate-648", containedIn: ["p560-cm648-jp-all", "oes-cm-pos"], n: 193, description: "CheckMate 648 Japanese subpopulation with tumour-cell PD-L1 >= 1% (66 NIVO+IPI, 62 NIVO+Chemo, 65 Chemo)." },
      { id: "p560-cm648-jp-pdl1-neg", trial: "checkmate-648", containedIn: "p560-cm648-jp-all", n: 198, description: "CheckMate 648 Japanese subpopulation with tumour-cell PD-L1 < 1% (62 NIVO+IPI, 64 NIVO+Chemo, 72 Chemo in Table S3)." },
      { id: "p560-cm648-jp-safety", trial: "checkmate-648", containedIn: ["p560-cm648-jp-all", "oes-cm-safety"], n: 386, description: "CheckMate 648 Japanese safety population receiving at least one dose (130 NIVO+IPI, 121 NIVO+Chemo, 135 Chemo)." },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
};

const limits = {
  ee99PostRand:
    "Selection occurred after randomisation in a single country and required survival without relapse to five years plus available long-term follow-up data. A non-significant difference does not establish equivalence, and Table 1 conflicts with the text on how many late-relapse deaths occurred among included versus excluded survivors.",
  ee99ToxPostRand:
    "Selection occurred after randomisation in a single country and required survival without relapse to five years plus available long-term follow-up data. Both arms received ifosfamide during induction, evaluation completeness varied widely across organ systems, and cumulative curves used the whole cohort as denominator.",
  ee99CardiacCurve:
    "Selection occurred after randomisation in a single country and required survival without relapse to five years plus available long-term follow-up data. Both arms received ifosfamide during induction, only part of the cohort had cardiac evaluation, and the curves used the whole cohort as denominator. The figure prints a larger p value than the text and supplement, although neither shows a clear difference.",
  ee99KidneyCurve:
    "Selection occurred after randomisation in a single country and required survival without relapse to five years plus available long-term follow-up data. Both arms received ifosfamide during induction, only part of the cohort had kidney evaluation, and the curves used the whole cohort as denominator. The figure prints a smaller p value than the text and supplement.",
  ee99KidneyTreatment:
    "Selection occurred after randomisation in a single country and required survival without relapse to five years plus available long-term follow-up data. The paper does not define this treatment and graded all persistent kidney toxicity as mild or moderate, so the counts should not be read as dialysis or transplant.",
  ee99Gonadal:
    "Selection occurred after randomisation in a single country, evaluation completeness was incomplete for hormonal and semen tests, and non-significant p values do not establish similarity between regimens.",
  dcvaxNgbmEcp:
    "This survival comparison is not randomised: after the protocol primary endpoint changed from progression-free survival to overall survival and crossover depleted the placebo arm, DCVax-L patients were compared with external controls reconstructed from published curves of other trials without patient-level data. The Abstract prints a wider confidence-interval level than the Results text for the same bounds, and published critiques note stricter resection and early-progression exclusion criteria in the DCVax-L cohort than in external trials.",
  dcvaxNgbmLate:
    "This survival comparison is not randomised: DCVax-L patients were compared with external controls reconstructed from published curves of other trials, after the protocol primary endpoint was changed. The paper itself notes that few patients were still being followed at the late time points, and at the last of them its figure shows no external controls left at risk.",
  dcvaxRgbmLate:
    "This recurrent glioblastoma comparison is not randomised: placebo patients who crossed over to DCVax-L after recurrence were compared with external controls from other trials, after an endpoint change. Very few patients were still being followed at this time point, so the percentages are unstable.",
  dcvaxNgbmMethEcp:
    "This MGMT-methylated subgroup comparison is non-randomised against external controls from other trials after an endpoint change and lacks patient-level external control data; the Abstract and Results text print conflicting confidence-interval levels for the same bounds, and the upper bound reaches unity. The paper does not say whether the p value is one-sided, and its size fits a one-sided test.",
  dcvaxRgbmEcp:
    "This recurrent glioblastoma comparison is non-randomised: the treated group consists of placebo patients who crossed over to DCVax-L after recurrence, compared against external controls from other trials without patient-level data and after an endpoint change.",
  dcvaxPfsRct:
    "Although this progression-free survival comparison reflects the original randomised allocation, the authors note that more than half of suspected progression scans required adjudication because distinguishing true progression from pseudoprogression or immune infiltration proved difficult, leading to an endpoint change to overall survival.",
  dcvaxSafety:
    "Serious adverse events were summarised across total administered vaccine doses rather than as per-patient rates against a concurrent control arm.",
  alpineInterimEff:
    "This preplanned interim analysis covers only the first enrolled subset in an open-label trial at short follow-up, and investigator-assessed overall response excluded partial response with lymphocytosis; later analyses of the full randomised population supersede this interim cut.",
  alpineInterimIcr:
    "This preplanned interim analysis covers only the first enrolled subset in an open-label trial at short follow-up; blinded central review met non-inferiority but did not cross the prespecified interim superiority boundary.",
  alpineInterimSubgroup:
    "This subgroup analysis comes from the preplanned interim subset of an open-label trial at short follow-up and is descriptive.",
  alpineInterimEarlyTte:
    "This progression-free survival estimate is an early, immature interim look in the first enrolled subset of an open-label trial with a descriptive p value; later analyses of the full randomised population supersede this interim cut.",
  alpineInterimOs:
    "This overall survival estimate is an immature interim look in the first enrolled subset of an open-label trial with few deaths and a confidence interval crossing no effect; later analyses of the full randomised population supersede this interim cut.",
  alpineInterimSafety:
    "This safety summary covers only the treated patients in the preplanned interim subset of an open-label trial at short follow-up; later full-population reports supersede the interim cardiac and atrial fibrillation cuts.",
  cm648JpNivoIpi:
    "This regional subgroup analysis of an open-label trial was descriptive with unstratified hazard ratios and no formal hypothesis testing, survival clock origin and Japanese median follow-up were not stated, and visual inspection of the Kaplan-Meier curves shows early crossing where nivolumab plus ipilimumab dipped below chemotherapy during the initial months (non-proportional hazards). The two nivolumab regimens were not compared with each other.",
  cm648JpNivoIpiImprecise:
    "This regional subgroup analysis of an open-label trial was descriptive with unstratified hazard ratios and no formal hypothesis testing, the confidence interval crosses no effect, survival clock origin and Japanese median follow-up were not stated, and the Kaplan-Meier curves cross early with nivolumab plus ipilimumab below chemotherapy initially. The two nivolumab regimens were not compared with each other.",
  cm648JpNivoChemo:
    "This regional subgroup analysis of an open-label trial was descriptive with unstratified hazard ratios and no formal hypothesis testing, survival clock origin and Japanese median follow-up were not stated, and the two nivolumab regimens were not compared with each other.",
  cm648JpNivoChemoImprecise:
    "This regional subgroup analysis of an open-label trial was descriptive with unstratified hazard ratios and no formal hypothesis testing, the confidence interval crosses no effect, survival clock origin and Japanese median follow-up were not stated, and the two nivolumab regimens were not compared with each other.",
  cm648JpSafety:
    "This regional safety summary was descriptive among treated patients in an open-label trial; median treatment duration differed across arms, and the two nivolumab regimens were not compared with each other.",
};

type LimitKey = keyof typeof limits;

const SUPERSEDED_ALPINE = new Set([
  "36395435-orr-inv",
  "36395435-pfs-hr",
  "36395435-os-hr",
  "36395435-ae-cardiac",
  "36395435-ae-afib",
]);

const NON_RAND_DCVAX = new Set<DesignKey>(["dcvaxNgbmEcp", "dcvaxNgbmMethEcp", "dcvaxRgbmEcp"]);
const EE99_ARM_DESIGNS = new Set<DesignKey>(["ee99VacVsVai", "ee99VaiVsVac"]);

const readings: readonly PoolReading<DesignKey, LimitKey>[] = [
  // 36250317: Euro-EWING99-R1 French late toxicity
  ["36250317-efs-10y-overall", "ee99Single", "event-free-survival", "ee99PostRand", "Among 172 French 5-year relapse-free survivors from Euro-EWING99-R1 with long-term follow-up data, conditional 10-year event-free survival from diagnosis was 94% (95% CI 90% to 98%) over a median follow-up of 10 years."],
  ["36250317-efs-10y-arms", "ee99VacVsVai", "event-free-survival", "ee99PostRand", "Among 172 French 5-year relapse-free survivors from Euro-EWING99-R1 with long-term follow-up data, conditional 10-year event-free survival from diagnosis was 93% among 84 assigned VAC (median cumulative 59.4 g/m2 ifosfamide and 9.7 g/m2 cyclophosphamide) versus 95% among 88 assigned VAI (median 97.1 g/m2 ifosfamide; log-rank p = 0.63)."],
  ["36250317-late-relapse", "ee99VacVsVai", "clinical-progression", "ee99PostRand", "Among 172 French 5-year relapse-free survivors from Euro-EWING99-R1 with long-term follow-up data, late Ewing sarcoma relapses occurred in 3 of 84 assigned VAC versus 2 of 88 assigned VAI over a median follow-up of 10 years."],
  ["36250317-smn", "ee99VacVsVai", "second-primary", "ee99PostRand", "Among 172 French 5-year relapse-free survivors from Euro-EWING99-R1 with long-term follow-up data, second malignant neoplasms occurred in 2 of 84 assigned VAC versus 3 of 88 assigned VAI over a median follow-up of 10 years."],
  ["36250317-cardiac-10y-overall", "ee99Single", "cardiac-event", "ee99ToxPostRand", "Among 172 French 5-year relapse-free survivors from Euro-EWING99-R1 with long-term follow-up data, the 10-year cumulative probability of persistent cardiac dysfunction from diagnosis was 4.4% (95% CI 1.1% to 7.6%)."],
  ["36250317-cardiac-10y-arms", "ee99VacVsVai", "cardiac-event", "ee99CardiacCurve", "Among 172 French 5-year relapse-free survivors from Euro-EWING99-R1 with long-term follow-up data, the 10-year cumulative probability of persistent cardiac dysfunction was 6.8% (95% CI 0.7% to 12.5%) among 84 assigned VAC (median 59.4 g/m2 ifosfamide and 9.7 g/m2 cyclophosphamide) versus 2.3% (95% CI 0% to 5.4%) among 88 assigned VAI (median 97.1 g/m2 ifosfamide; log-rank p = 0.21)."],
  ["36250317-cardiac-persistent-counts", "ee99VacVsVai", "cardiac-event", "ee99ToxPostRand", "Among 111 French Euro-EWING99-R1 5-year relapse-free survivors evaluated by echocardiography at least 5 years after diagnosis, persistent cardiac left ventricular dysfunction was present at last evaluation in 5 of 52 assigned VAC versus 3 of 59 assigned VAI."],
  ["36250317-kidney-10y-overall", "ee99Single", "adverse-event", "ee99ToxPostRand", "Among 172 French 5-year relapse-free survivors from Euro-EWING99-R1 with long-term follow-up data, the 10-year cumulative probability of persistent kidney toxicity from diagnosis was 34.8% (95% CI 26.8% to 42.0%)."],
  ["36250317-kidney-10y-arms", "ee99VaiVsVac", "adverse-event", "ee99KidneyCurve", "Among 172 French 5-year relapse-free survivors from Euro-EWING99-R1 with long-term follow-up data, the 10-year cumulative probability of persistent kidney toxicity was 43.0% (95% CI 31.2% to 52.8%) among 88 assigned VAI (median 97.1 g/m2 ifosfamide) versus 25.7% (95% CI 14.7% to 35.2%) among 84 assigned VAC (median 59.4 g/m2 ifosfamide and 9.7 g/m2 cyclophosphamide; log-rank p = 0.02)."],
  ["36250317-glomerular-10y-arms", "ee99VaiVsVac", "adverse-event", "ee99ToxPostRand", "Among 172 French 5-year relapse-free survivors from Euro-EWING99-R1 with long-term follow-up data, the 10-year cumulative probability of persistent glomerular kidney toxicity was 31.1% (95% CI 20.3% to 40.5%) among 88 assigned VAI (median 97.1 g/m2 ifosfamide) versus 13.1% (95% CI 5.0% to 20.4%) among 84 assigned VAC (median 59.4 g/m2 ifosfamide and 9.7 g/m2 cyclophosphamide; log-rank p < 0.01)."],
  ["36250317-glomerular-eval-counts", "ee99VaiVsVac", "adverse-event", "ee99ToxPostRand", "Among 130 French Euro-EWING99-R1 5-year relapse-free survivors with glomerular evaluation at least 5 years after diagnosis, persistent glomerular dysfunction occurred in 27 of 71 (38.0%) assigned VAI versus 11 of 59 (18.6%) assigned VAC (p = 0.02)."],
  ["36250317-tubular-10y-arms", "ee99VaiVsVac", "adverse-event", "ee99ToxPostRand", "Among 172 French 5-year relapse-free survivors from Euro-EWING99-R1 with long-term follow-up data, the 10-year cumulative probability of persistent tubular kidney toxicity was 19.1% (95% CI 9.8% to 27.4%) among 88 assigned VAI versus 15.8% (95% CI 6.6% to 24.1%) among 84 assigned VAC (log-rank p = 0.54)."],
  ["36250317-proteinuria-counts", "ee99VaiVsVac", "adverse-event", "ee99ToxPostRand", "Among 65 French Euro-EWING99-R1 5-year relapse-free survivors evaluated for proteinuria at least 5 years after diagnosis, persistent proteinuria occurred in 10 of 35 (28.6%) assigned VAI versus 4 of 30 (13.3%) assigned VAC (p = 0.24)."],
  ["36250317-kidney-failure-tx", "ee99VaiVsVac", "adverse-event", "ee99KidneyTreatment", "Among 142 French Euro-EWING99-R1 five-year relapse-free survivors with kidney treatment data, the paper counted treatment for kidney failure, which it does not define, in 9 of 75 (12.0%) assigned VAI versus 1 of 67 (1.5%) assigned VAC (p = 0.02)."],
  ["36250317-gonadal-men-eval", "ee99VaiVsVac", "adverse-event", "ee99Gonadal", "Among 43 evaluated pubertal male French Euro-EWING99-R1 five-year relapse-free survivors, male gonadal toxicity was identified in 54.2% assigned VAI versus 26.3% assigned VAC (p = 0.12; 18 of 43 overall)."],
  ["36250317-gonadal-men-pubertal", "ee99VaiVsVac", "adverse-event", "ee99Gonadal", "Among 66 pubertal or postpubertal male French Euro-EWING99-R1 five-year relapse-free survivors, gonadal toxicity was documented in 13 of 38 (34.2%) assigned VAI versus 5 of 28 (17.9%) assigned VAC (p = 0.17; 18 of 66 overall)."],
  ["36250317-gonadal-women", "ee99VacVsVai", "adverse-event", "ee99Gonadal", "Among 67 pubertal or postpubertal female French Euro-EWING99-R1 five-year relapse-free survivors, gonadal toxicity was documented in 13 of 34 (38.2%) assigned VAC versus 6 of 33 (18.2%) assigned VAI (p = 0.10; 19 of 67 overall)."],
  ["36250317-poi-women", "ee99VacVsVai", "premature-ovarian-insufficiency", "ee99Gonadal", "Among 67 pubertal or postpubertal female French Euro-EWING99-R1 five-year relapse-free survivors, premature ovarian insufficiency occurred in 5 of 34 (14.7%) assigned VAC versus 2 of 33 (6.1%) assigned VAI (p = 0.43; 7 of 67 overall)."],

  // 36394838: DCVax-L in glioblastoma (NCT00045968)
  ["36394838-ngbm-os-hr", "dcvaxNgbmEcp", "overall-survival", "dcvaxNgbmEcp", "In NCT00045968 for newly diagnosed glioblastoma, the non-randomised overall survival hazard ratio from randomisation for 232 patients given DCVax-L plus temozolomide compared with external controls from other trials was 0.80 (printed 98% CI 0.00 to 0.94 in one-sided form, one-sided log-rank p = 0.002)."],
  ["36394838-ngbm-os-median", "dcvaxNgbmEcp", "overall-survival", "dcvaxNgbmEcp", "In NCT00045968 for newly diagnosed glioblastoma, median overall survival from randomisation was 19.3 months (95% CI 17.5 to 21.3) among 232 patients assigned DCVax-L plus temozolomide compared with 16.5 months (95% CI 16.0 to 17.5) among 1,366 external controls from other trials."],
  ["36394838-ngbm-os-36m", "dcvaxNgbmEcp", "overall-survival", "dcvaxNgbmLate", "In NCT00045968 for newly diagnosed glioblastoma, 36-month overall survival from randomisation was 20.2% among 232 patients assigned DCVax-L compared with 15.5% among 1,366 external controls from other trials."],
  ["36394838-ngbm-os-48m", "dcvaxNgbmEcp", "overall-survival", "dcvaxNgbmLate", "In NCT00045968 for newly diagnosed glioblastoma, 48-month overall survival from randomisation was 15.7% among 232 patients assigned DCVax-L compared with 9.9% among 1,366 external controls from other trials."],
  ["36394838-ngbm-os-60m", "dcvaxNgbmEcp", "overall-survival", "dcvaxNgbmLate", "In NCT00045968 for newly diagnosed glioblastoma, 60-month overall survival from randomisation was 13.0% among 232 patients assigned DCVax-L compared with 5.7% among 1,366 external controls from other trials."],
  ["36394838-ngbm-mgmt-meth-os-hr", "dcvaxNgbmMethEcp", "overall-survival", "dcvaxNgbmMethEcp", "In NCT00045968 for MGMT-methylated newly diagnosed glioblastoma, the non-randomised overall survival hazard ratio for DCVax-L plus temozolomide compared with external controls from other trials was 0.74 (printed 98% CI 0.55 to 1.00 in Abstract, p = 0.03)."],
  ["36394838-ngbm-mgmt-meth-os-median", "dcvaxNgbmMethEcp", "overall-survival", "dcvaxNgbmMethEcp", "In NCT00045968 for MGMT-methylated newly diagnosed glioblastoma, median overall survival from randomisation was 30.2 months (95% CI 23.7 to 33.9) among 90 patients given DCVax-L compared with 21.3 months (95% CI 18.3 to 25.1) among 199 external controls from other trials."],
  ["36394838-rgbm-os-hr", "dcvaxRgbmEcp", "overall-survival", "dcvaxRgbmEcp", "In NCT00045968 for recurrent glioblastoma, the non-randomised overall survival hazard ratio from relapse for 64 placebo patients who crossed over to DCVax-L compared with external controls from other trials was 0.58 (printed 98% CI 0.00 to 0.76 in one-sided form, one-sided log-rank p < 0.001)."],
  ["36394838-rgbm-os-median", "dcvaxRgbmEcp", "overall-survival", "dcvaxRgbmEcp", "In NCT00045968 for recurrent glioblastoma, median overall survival from relapse was 13.2 months (95% CI 9.7 to 16.8) among 64 crossover patients receiving DCVax-L compared with 7.8 months (95% CI 7.2 to 8.2) among 640 external controls from other trials."],
  ["36394838-rgbm-os-24m", "dcvaxRgbmEcp", "overall-survival", "dcvaxRgbmLate", "In NCT00045968 for recurrent glioblastoma, 24-month overall survival from progression was 20.7% among 64 crossover patients receiving DCVax-L compared with 9.6% among 640 external controls from other trials."],
  ["36394838-rgbm-os-30m", "dcvaxRgbmEcp", "overall-survival", "dcvaxRgbmLate", "In NCT00045968 for recurrent glioblastoma, 30-month overall survival from progression was 11.1% among 64 crossover patients receiving DCVax-L compared with 5.1% among 640 external controls from other trials."],
  ["36394838-ngbm-pfs-median-rct", "dcvaxNgbmRct", "progression-free-survival", "dcvaxPfsRct", "In the within-trial randomised comparison of NCT00045968 for newly diagnosed glioblastoma, median progression-free survival was 6.2 months (95% CI 5.7 to 7.4) among 232 patients assigned DCVax-L plus temozolomide versus 7.6 months (95% CI 5.6 to 10.9) among 99 assigned placebo plus temozolomide (p = 0.47)."],
  ["36394838-sae-related-count", "dcvaxSafetySingle", "adverse-event", "dcvaxSafety", "In NCT00045968 for glioblastoma, 5 serious adverse events across 2,151 administered DCVax-L doses were judged at least possibly related to treatment (3 intracranial oedema, 1 grade 3 nausea, and 1 grade 3 lymph node infection)."],

  // 36395435: ALPINE interim analysis (first 415 of 652 patients)
  // Note: 36395435-orr-inv, 36395435-pfs-hr, 36395435-os-hr, 36395435-ae-cardiac and 36395435-ae-afib are bound in
  // additions["cll-treatment"].bindings and superseded by the 2023/2024 full-population cuts; they do not spawn
  // standalone superseded-only claims.
  ["36395435-orr-icr", "alpineInterim", "objective-response", "alpineInterimIcr", "In the ALPINE interim analysis of the first 415 enrolled patients with relapsed or refractory CLL or SLL, blinded independent central review overall response rate was 76.3% among 207 assigned zanubrutinib versus 64.4% among 208 assigned ibrutinib (superiority p = 0.0121 against two-sided alpha 0.0099)."],
  ["36395435-orr-tp53", "alpineInterimTp53", "objective-response", "alpineInterimSubgroup", "In the ALPINE interim analysis among patients with del(17p) or TP53 mutation in the first 415 enrolled patients with relapsed or refractory CLL or SLL, investigator-assessed overall response rate was 80.5% with zanubrutinib versus 50.0% with ibrutinib."],
  ["36395435-orr-del11q", "alpineInterim", "objective-response", "alpineInterimSubgroup", "In the ALPINE interim analysis among patients with del(11q) in the first 415 enrolled patients with relapsed or refractory CLL or SLL, investigator-assessed overall response rate was 83.6% with zanubrutinib versus 69.1% with ibrutinib."],
  ["36395435-pfs-12m", "alpineInterim", "progression-free-survival", "alpineInterimEarlyTte", "In an early interim look at the first 415 enrolled patients in ALPINE with relapsed or refractory CLL or SLL, 12-month investigator-assessed progression-free survival was 94.9% (95% CI 90.7% to 97.2%) among 207 assigned zanubrutinib versus 84.0% (95% CI 78.1% to 88.5%) among 208 assigned ibrutinib."],
  ["36395435-pfs-12m-icr", "alpineInterim", "progression-free-survival", "alpineInterimEarlyTte", "In an early interim look at the first 415 enrolled patients in ALPINE with relapsed or refractory CLL or SLL, 12-month blinded independent central review progression-free survival was 92.2% among 207 assigned zanubrutinib versus 82.4% among 208 assigned ibrutinib."],
  ["36395435-pfs-12m-tp53", "alpineInterimTp53", "progression-free-survival", "alpineInterimSubgroup", "In an early interim look among patients with del(17p) or TP53 mutation in the first 415 enrolled patients in ALPINE, 12-month investigator-assessed progression-free survival was 91.5% with zanubrutinib versus 74.4% with ibrutinib."],
  ["36395435-os-12m", "alpineInterim", "overall-survival", "alpineInterimOs", "In an early interim look at the first 415 enrolled patients in ALPINE with relapsed or refractory CLL or SLL, 12-month overall survival was 97.0% among 207 assigned zanubrutinib versus 92.7% among 208 assigned ibrutinib."],
  ["36395435-ae-any", "alpineInterim", "adverse-event", "alpineInterimSafety", "In the ALPINE interim safety set among the first 415 enrolled patients with relapsed or refractory CLL or SLL, any-grade adverse events occurred in 95.6% treated with zanubrutinib versus 99.0% treated with ibrutinib."],
  ["36395435-ae-grade3", "alpineInterim", "adverse-event", "alpineInterimSafety", "In the ALPINE interim safety set among the first 415 enrolled patients with relapsed or refractory CLL or SLL, grade 3 or higher adverse events occurred in 55.9% treated with zanubrutinib versus 51.2% treated with ibrutinib."],
  ["36395435-ae-disc", "alpineInterim", "treatment-discontinuation", "alpineInterimSafety", "In the ALPINE interim safety set among the first 415 enrolled patients with relapsed or refractory CLL or SLL, adverse events leading to treatment discontinuation occurred in 7.8% treated with zanubrutinib versus 13.0% treated with ibrutinib."],
  ["36395435-ae-fatal", "alpineInterim", "adverse-event", "alpineInterimSafety", "In the ALPINE interim safety set among the first 415 enrolled patients with relapsed or refractory CLL or SLL, fatal adverse events occurred in 8 patients treated with zanubrutinib versus 12 patients treated with ibrutinib."],
  ["36395435-ae-afib-g3", "alpineInterim", "cardiac-event", "alpineInterimSafety", "In the ALPINE interim safety set among the first 415 enrolled patients with relapsed or refractory CLL or SLL, grade 3 or higher atrial fibrillation or flutter occurred in 1.0% (2 patients) treated with zanubrutinib versus 1.9% (4 patients) treated with ibrutinib."],
  ["36395435-ae-neutropenia-g3", "alpineInterim", "adverse-event", "alpineInterimSafety", "In the ALPINE interim safety set among the first 415 enrolled patients with relapsed or refractory CLL or SLL, grade 3 or higher neutropenia occurred in 18.6% treated with zanubrutinib versus 15.0% treated with ibrutinib."],
  ["36395435-ae-infections-g3", "alpineInterim", "adverse-event", "alpineInterimSafety", "In the ALPINE interim safety set among the first 415 enrolled patients with relapsed or refractory CLL or SLL, grade 3 or higher infections occurred in 12.7% treated with zanubrutinib versus 17.9% treated with ibrutinib."],
  ["36395435-ae-major-hemorrhage", "alpineInterim", "adverse-event", "alpineInterimSafety", "In the ALPINE interim safety set among the first 415 enrolled patients with relapsed or refractory CLL or SLL, major hemorrhagic events occurred in 2.9% treated with zanubrutinib versus 3.9% treated with ibrutinib."],
  ["36395435-ae-hypertension", "alpineInterim", "adverse-event", "alpineInterimSafety", "In the ALPINE interim safety set among the first 415 enrolled patients with relapsed or refractory CLL or SLL, any-grade hypertensive adverse events occurred in 16.7% treated with zanubrutinib versus 16.4% treated with ibrutinib."],
  ["36395435-ae-spm", "alpineInterim", "second-primary", "alpineInterimSafety", "In the ALPINE interim safety set among the first 415 enrolled patients with relapsed or refractory CLL or SLL, second primary malignancies were diagnosed in 17 patients treated with zanubrutinib versus 13 patients treated with ibrutinib."],

  // 36401133: CheckMate 648 Japanese subgroup (394 of 970 patients)
  ["36401133-nivo-ipi-pdl1pos-os-hr", "cm648JpNivoIpiPos", "overall-survival", "cm648JpNivoIpi", "In the CheckMate 648 Japanese subgroup with tumour-cell PD-L1 >= 1% advanced oesophageal squamous cell carcinoma (66 nivolumab plus ipilimumab versus 65 chemotherapy), the unstratified overall survival hazard ratio was 0.46 (95% CI 0.30 to 0.71)."],
  ["36401133-nivo-ipi-pdl1pos-os-median", "cm648JpNivoIpiPos", "overall-survival", "cm648JpNivoIpi", "In the CheckMate 648 Japanese subgroup with tumour-cell PD-L1 >= 1% advanced oesophageal squamous cell carcinoma, median overall survival was 20.2 months among 66 assigned nivolumab plus ipilimumab versus 9.0 months among 65 assigned chemotherapy."],
  ["36401133-nivo-ipi-pdl1pos-os-12m", "cm648JpNivoIpiPos", "overall-survival", "cm648JpNivoIpi", "In the CheckMate 648 Japanese subgroup with tumour-cell PD-L1 >= 1% advanced oesophageal squamous cell carcinoma, the 12-month overall survival rate was 70% among 66 assigned nivolumab plus ipilimumab versus 36% among 65 assigned chemotherapy."],
  ["36401133-nivo-ipi-pdl1pos-pfs-hr", "cm648JpNivoIpiPos", "progression-free-survival", "cm648JpNivoIpiImprecise", "In the CheckMate 648 Japanese subgroup with tumour-cell PD-L1 >= 1% advanced oesophageal squamous cell carcinoma (66 nivolumab plus ipilimumab versus 65 chemotherapy), the blinded central review progression-free survival hazard ratio was 0.84 (95% CI 0.54 to 1.32), which crosses no effect."],
  ["36401133-nivo-ipi-pdl1pos-pfs-median", "cm648JpNivoIpiPos", "progression-free-survival", "cm648JpNivoIpi", "In the CheckMate 648 Japanese subgroup with tumour-cell PD-L1 >= 1% advanced oesophageal squamous cell carcinoma, median blinded central review progression-free survival was 5.4 months among 66 assigned nivolumab plus ipilimumab versus 4.2 months among 65 assigned chemotherapy."],
  ["36401133-nivo-ipi-pdl1pos-orr", "cm648JpNivoIpiPos", "objective-response", "cm648JpNivoIpi", "In the CheckMate 648 Japanese subgroup with tumour-cell PD-L1 >= 1% advanced oesophageal squamous cell carcinoma, blinded central review objective response occurred in 29 of 66 (43.9%, 95% CI 31.7% to 56.7%) assigned nivolumab plus ipilimumab versus 11 of 65 (16.9%, 95% CI 8.8% to 28.3%) assigned chemotherapy."],
  ["36401133-nivo-ipi-pdl1pos-cr", "cm648JpNivoIpiPos", "complete-response", "cm648JpNivoIpi", "In the CheckMate 648 Japanese subgroup with tumour-cell PD-L1 >= 1% advanced oesophageal squamous cell carcinoma, blinded central review complete response occurred in 14 of 66 (21.2%) assigned nivolumab plus ipilimumab versus 3 of 65 (4.6%) assigned chemotherapy."],

  ["36401133-nivo-ipi-all-os-hr", "cm648JpNivoIpiAll", "overall-survival", "cm648JpNivoIpi", "In all randomised Japanese patients in CheckMate 648 with advanced oesophageal squamous cell carcinoma (131 nivolumab plus ipilimumab versus 137 chemotherapy), the unstratified overall survival hazard ratio was 0.68 (95% CI 0.51 to 0.92)."],
  ["36401133-nivo-ipi-all-os-median", "cm648JpNivoIpiAll", "overall-survival", "cm648JpNivoIpi", "In all randomised Japanese patients in CheckMate 648 with advanced oesophageal squamous cell carcinoma, median overall survival was 17.6 months among 131 assigned nivolumab plus ipilimumab versus 11.0 months among 137 assigned chemotherapy."],
  ["36401133-nivo-ipi-all-os-12m", "cm648JpNivoIpiAll", "overall-survival", "cm648JpNivoIpi", "In all randomised Japanese patients in CheckMate 648 with advanced oesophageal squamous cell carcinoma, the 12-month overall survival rate was 63% among 131 assigned nivolumab plus ipilimumab versus 47% among 137 assigned chemotherapy."],
  ["36401133-nivo-ipi-all-pfs-hr", "cm648JpNivoIpiAll", "progression-free-survival", "cm648JpNivoIpiImprecise", "In all randomised Japanese patients in CheckMate 648 with advanced oesophageal squamous cell carcinoma (131 nivolumab plus ipilimumab versus 137 chemotherapy), the blinded central review progression-free survival hazard ratio was 1.16 (95% CI 0.85 to 1.57), which crosses no effect."],
  ["36401133-nivo-ipi-all-pfs-median", "cm648JpNivoIpiAll", "progression-free-survival", "cm648JpNivoIpi", "In all randomised Japanese patients in CheckMate 648 with advanced oesophageal squamous cell carcinoma, median blinded central review progression-free survival was 4.2 months among 131 assigned nivolumab plus ipilimumab versus 4.3 months among 137 assigned chemotherapy."],
  ["36401133-nivo-ipi-all-orr", "cm648JpNivoIpiAll", "objective-response", "cm648JpNivoIpi", "In all randomised Japanese patients in CheckMate 648 with advanced oesophageal squamous cell carcinoma, blinded central review objective response occurred in 47 of 131 (35.9%, 95% CI 27.7% to 44.7%) assigned nivolumab plus ipilimumab versus 33 of 137 (24.1%, 95% CI 17.2% to 32.1%) assigned chemotherapy."],
  ["36401133-nivo-ipi-all-cr", "cm648JpNivoIpiAll", "complete-response", "cm648JpNivoIpi", "In all randomised Japanese patients in CheckMate 648 with advanced oesophageal squamous cell carcinoma, blinded central review complete response occurred in 20 of 131 (15.3%) assigned nivolumab plus ipilimumab versus 6 of 137 (4.4%) assigned chemotherapy."],

  ["36401133-nivo-ipi-pdl1neg-os-hr", "cm648JpNivoIpiNeg", "overall-survival", "cm648JpNivoIpiImprecise", "In the CheckMate 648 Japanese subgroup with tumour-cell PD-L1 < 1% advanced oesophageal squamous cell carcinoma, the overall survival hazard ratio for nivolumab plus ipilimumab versus chemotherapy was 1.01 (95% CI 0.66 to 1.54), which crosses no effect."],
  ["36401133-nivo-ipi-pdl1neg-pfs-hr", "cm648JpNivoIpiNeg", "progression-free-survival", "cm648JpNivoIpiImprecise", "In the CheckMate 648 Japanese subgroup with tumour-cell PD-L1 < 1% advanced oesophageal squamous cell carcinoma, the blinded central review progression-free survival hazard ratio for nivolumab plus ipilimumab versus chemotherapy was 1.51 (95% CI 0.99 to 2.31), which crosses no effect."],

  ["36401133-nivo-chemo-pdl1pos-os-hr", "cm648JpNivoChemoPos", "overall-survival", "cm648JpNivoChemo", "In the CheckMate 648 Japanese subgroup with tumour-cell PD-L1 >= 1% advanced oesophageal squamous cell carcinoma (62 nivolumab plus chemotherapy versus 65 chemotherapy), the unstratified overall survival hazard ratio was 0.53 (95% CI 0.35 to 0.82)."],
  ["36401133-nivo-chemo-pdl1pos-os-median", "cm648JpNivoChemoPos", "overall-survival", "cm648JpNivoChemo", "In the CheckMate 648 Japanese subgroup with tumour-cell PD-L1 >= 1% advanced oesophageal squamous cell carcinoma, median overall survival was 17.3 months among 62 assigned nivolumab plus chemotherapy versus 9.0 months among 65 assigned chemotherapy."],
  ["36401133-nivo-chemo-pdl1pos-os-12m", "cm648JpNivoChemoPos", "overall-survival", "cm648JpNivoChemo", "In the CheckMate 648 Japanese subgroup with tumour-cell PD-L1 >= 1% advanced oesophageal squamous cell carcinoma, the 12-month overall survival rate was 64% among 62 assigned nivolumab plus chemotherapy versus 36% among 65 assigned chemotherapy."],
  ["36401133-nivo-chemo-pdl1pos-pfs-hr", "cm648JpNivoChemoPos", "progression-free-survival", "cm648JpNivoChemo", "In the CheckMate 648 Japanese subgroup with tumour-cell PD-L1 >= 1% advanced oesophageal squamous cell carcinoma (62 nivolumab plus chemotherapy versus 65 chemotherapy), the blinded central review progression-free survival hazard ratio was 0.56 (95% CI 0.36 to 0.89)."],
  ["36401133-nivo-chemo-pdl1pos-pfs-median", "cm648JpNivoChemoPos", "progression-free-survival", "cm648JpNivoChemo", "In the CheckMate 648 Japanese subgroup with tumour-cell PD-L1 >= 1% advanced oesophageal squamous cell carcinoma, median blinded central review progression-free survival was 7.0 months among 62 assigned nivolumab plus chemotherapy versus 4.2 months among 65 assigned chemotherapy."],
  ["36401133-nivo-chemo-pdl1pos-orr", "cm648JpNivoChemoPos", "objective-response", "cm648JpNivoChemo", "In the CheckMate 648 Japanese subgroup with tumour-cell PD-L1 >= 1% advanced oesophageal squamous cell carcinoma, blinded central review objective response occurred in 40 of 62 (64.5%, 95% CI 51.3% to 76.3%) assigned nivolumab plus chemotherapy versus 11 of 65 (16.9%, 95% CI 8.8% to 28.3%) assigned chemotherapy."],
  ["36401133-nivo-chemo-pdl1pos-cr", "cm648JpNivoChemoPos", "complete-response", "cm648JpNivoChemo", "In the CheckMate 648 Japanese subgroup with tumour-cell PD-L1 >= 1% advanced oesophageal squamous cell carcinoma, blinded central review complete response occurred in 16 of 62 (25.8%) assigned nivolumab plus chemotherapy versus 3 of 65 (4.6%) assigned chemotherapy."],

  ["36401133-nivo-chemo-all-os-hr", "cm648JpNivoChemoAll", "overall-survival", "cm648JpNivoChemo", "In all randomised Japanese patients in CheckMate 648 with advanced oesophageal squamous cell carcinoma (126 nivolumab plus chemotherapy versus 137 chemotherapy), the unstratified overall survival hazard ratio was 0.73 (95% CI 0.54 to 0.99)."],
  ["36401133-nivo-chemo-all-os-median", "cm648JpNivoChemoAll", "overall-survival", "cm648JpNivoChemo", "In all randomised Japanese patients in CheckMate 648 with advanced oesophageal squamous cell carcinoma, median overall survival was 15.5 months among 126 assigned nivolumab plus chemotherapy versus 11.0 months among 137 assigned chemotherapy."],
  ["36401133-nivo-chemo-all-os-12m", "cm648JpNivoChemoAll", "overall-survival", "cm648JpNivoChemo", "In all randomised Japanese patients in CheckMate 648 with advanced oesophageal squamous cell carcinoma, the 12-month overall survival rate was 61% among 126 assigned nivolumab plus chemotherapy versus 47% among 137 assigned chemotherapy."],
  ["36401133-nivo-chemo-all-pfs-hr", "cm648JpNivoChemoAll", "progression-free-survival", "cm648JpNivoChemoImprecise", "In all randomised Japanese patients in CheckMate 648 with advanced oesophageal squamous cell carcinoma (126 nivolumab plus chemotherapy versus 137 chemotherapy), the blinded central review progression-free survival hazard ratio was 0.76 (95% CI 0.56 to 1.03), which crosses no effect."],
  ["36401133-nivo-chemo-all-pfs-median", "cm648JpNivoChemoAll", "progression-free-survival", "cm648JpNivoChemo", "In all randomised Japanese patients in CheckMate 648 with advanced oesophageal squamous cell carcinoma, median blinded central review progression-free survival was 6.8 months among 126 assigned nivolumab plus chemotherapy versus 4.3 months among 137 assigned chemotherapy."],
  ["36401133-nivo-chemo-all-orr", "cm648JpNivoChemoAll", "objective-response", "cm648JpNivoChemo", "In all randomised Japanese patients in CheckMate 648 with advanced oesophageal squamous cell carcinoma, blinded central review objective response occurred in 71 of 126 (56.3%, 95% CI 47.2% to 65.2%) assigned nivolumab plus chemotherapy versus 33 of 137 (24.1%, 95% CI 17.2% to 32.1%) assigned chemotherapy."],
  ["36401133-nivo-chemo-all-cr", "cm648JpNivoChemoAll", "complete-response", "cm648JpNivoChemo", "In all randomised Japanese patients in CheckMate 648 with advanced oesophageal squamous cell carcinoma, blinded central review complete response occurred in 25 of 126 (19.8%) assigned nivolumab plus chemotherapy versus 6 of 137 (4.4%) assigned chemotherapy."],

  ["36401133-nivo-chemo-pdl1neg-os-hr", "cm648JpNivoChemoNeg", "overall-survival", "cm648JpNivoChemoImprecise", "In the CheckMate 648 Japanese subgroup with tumour-cell PD-L1 < 1% advanced oesophageal squamous cell carcinoma, the overall survival hazard ratio for nivolumab plus chemotherapy versus chemotherapy was 0.99 (95% CI 0.65 to 1.51), which crosses no effect."],
  ["36401133-nivo-chemo-pdl1neg-pfs-hr", "cm648JpNivoChemoNeg", "progression-free-survival", "cm648JpNivoChemoImprecise", "In the CheckMate 648 Japanese subgroup with tumour-cell PD-L1 < 1% advanced oesophageal squamous cell carcinoma, the blinded central review progression-free survival hazard ratio for nivolumab plus chemotherapy versus chemotherapy was 0.96 (95% CI 0.63 to 1.47), which crosses no effect."],

  // 36401133 safety (Japanese safety set)
  ["36401133-nivo-ipi-trae-any", "cm648JpNivoIpiAll", "adverse-event", "cm648JpSafety", "In the CheckMate 648 Japanese safety population for advanced oesophageal squamous cell carcinoma, any-grade treatment-related adverse events occurred in 110 of 130 (84.6%) treated with nivolumab plus ipilimumab versus 126 of 135 (93.3%) treated with chemotherapy."],
  ["36401133-nivo-ipi-trae-g34", "cm648JpNivoIpiAll", "adverse-event", "cm648JpSafety", "In the CheckMate 648 Japanese safety population for advanced oesophageal squamous cell carcinoma, grade 3 to 4 treatment-related adverse events occurred in 48 of 130 (36.9%) treated with nivolumab plus ipilimumab versus 49 of 135 (36.3%) treated with chemotherapy."],
  ["36401133-nivo-ipi-trae-serious", "cm648JpNivoIpiAll", "adverse-event", "cm648JpSafety", "In the CheckMate 648 Japanese safety population for advanced oesophageal squamous cell carcinoma, serious treatment-related adverse events occurred in 55 of 130 (42.3%) treated with nivolumab plus ipilimumab versus 16 of 135 (11.9%) treated with chemotherapy."],
  ["36401133-nivo-ipi-trae-disc", "cm648JpNivoIpiAll", "treatment-discontinuation", "cm648JpSafety", "In the CheckMate 648 Japanese safety population for advanced oesophageal squamous cell carcinoma, treatment-related adverse events leading to discontinuation occurred in 32 of 130 (24.6%) treated with nivolumab plus ipilimumab versus 32 of 135 (23.7%) treated with chemotherapy."],
  ["36401133-nivo-ipi-trae-death", "cm648JpNivoIpiAll", "adverse-event", "cm648JpSafety", "In the CheckMate 648 Japanese safety population for advanced oesophageal squamous cell carcinoma, treatment-related deaths occurred in 1 of 130 (0.8%) treated with nivolumab plus ipilimumab versus 0 of 135 (0%) treated with chemotherapy."],
  ["36401133-nivo-chemo-trae-any", "cm648JpNivoChemoAll", "adverse-event", "cm648JpSafety", "In the CheckMate 648 Japanese safety population for advanced oesophageal squamous cell carcinoma, any-grade treatment-related adverse events occurred in 120 of 121 (99.2%) treated with nivolumab plus chemotherapy versus 126 of 135 (93.3%) treated with chemotherapy."],
  ["36401133-nivo-chemo-trae-g34", "cm648JpNivoChemoAll", "adverse-event", "cm648JpSafety", "In the CheckMate 648 Japanese safety population for advanced oesophageal squamous cell carcinoma, grade 3 to 4 treatment-related adverse events occurred in 59 of 121 (48.8%) treated with nivolumab plus chemotherapy versus 49 of 135 (36.3%) treated with chemotherapy."],
  ["36401133-nivo-chemo-trae-serious", "cm648JpNivoChemoAll", "adverse-event", "cm648JpSafety", "In the CheckMate 648 Japanese safety population for advanced oesophageal squamous cell carcinoma, serious treatment-related adverse events occurred in 25 of 121 (20.7%) treated with nivolumab plus chemotherapy versus 16 of 135 (11.9%) treated with chemotherapy."],
  ["36401133-nivo-chemo-trae-disc", "cm648JpNivoChemoAll", "treatment-discontinuation", "cm648JpSafety", "In the CheckMate 648 Japanese safety population for advanced oesophageal squamous cell carcinoma, treatment-related adverse events leading to discontinuation occurred in 44 of 121 (36.4%) treated with nivolumab plus chemotherapy versus 32 of 135 (23.7%) treated with chemotherapy."],
  ["36401133-nivo-chemo-trae-death", "cm648JpNivoChemoAll", "adverse-event", "cm648JpSafety", "In the CheckMate 648 Japanese safety population for advanced oesophageal squamous cell carcinoma, treatment-related deaths occurred in 2 of 121 (1.7%) treated with nivolumab plus chemotherapy versus 0 of 135 (0%) treated with chemotherapy."],
];

const designKeyOf = (d: PoolDesign): DesignKey =>
  (Object.entries(designs).find(([, v]) => v === d)?.[0] ?? "ee99Single") as DesignKey;

export const pool560 = definePool({
  pool: 560,
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    applicability(r, { limit }) {
      const notes: Record<string, string> = {};
      if (SUPERSEDED_ALPINE.has(r.id)) {
        notes.superseded = "Superseded by later analyses of the full randomised ALPINE population at longer follow-up.";
      }
      if ("subgroup" in r && r.subgroup && !r.subgroup.prespecified) {
        notes.subgroup = limit;
      }
      if ("analysis" in r && (r.analysis === "exploratory" || r.analysis === "post-hoc")) {
        notes.analysis = limit;
      }
      if ("analysis" in r && r.analysis === "interim") {
        notes.immature = "Preplanned interim analysis of the first enrolled subset at short follow-up.";
      }
      if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower <= 1 && r.confidenceInterval.upper >= 1) {
        notes.imprecise = "The confidence interval spans or touches no effect.";
      }
      return notes;
    },
    kind(r, { design }) {
      if (r.endpointType === "safety") return "safety";
      const dk = designKeyOf(design);
      if (EE99_ARM_DESIGNS.has(dk) || dk === "ee99Single") return "rate";
      if (NON_RAND_DCVAX.has(dk)) return "rate";
      if (r.id.startsWith("36395435-pfs") || r.id.startsWith("36395435-os")) return "rate";
      if (descriptiveAnalysis(r) || design.comparatorKind === "none") return "rate";
      return "effect";
    },
    inference(r, { design }) {
      const dk = designKeyOf(design);
      if (r.endpointType === "safety") {
        return EE99_ARM_DESIGNS.has(dk) ? "observational-comparison" : "rate-description";
      }
      if (dk === "ee99Single") return "observational-rate";
      if (EE99_ARM_DESIGNS.has(dk) || NON_RAND_DCVAX.has(dk)) return "observational-comparison";
      if (design.comparatorKind === "none") return "rate-description";
      if ("subgroup" in r && r.subgroup) return "randomized-subgroup";
      return "randomized-comparison";
    },
    uncontrolled: {
      when: (_r, { design }) => {
        const dk = designKeyOf(design);
        return design.comparatorKind === "none" || NON_RAND_DCVAX.has(dk);
      },
      note: "There was no concurrent randomised control group in this comparison. ",
    },
  },
  readings,
});
