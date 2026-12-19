import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool558-trials-2026-12-19.json";
import {
  definePool,
  descriptiveAnalysis,
  intervalSpansOne,
  type PoolDesign,
  type PoolReading,
  type PoolRow,
  type SliceAdditions,
} from "./ingestion-pool";

// --- Populations ---
const cm649AllPop: Situation = {
  cancer: "gastric",
  phase: ["metastatic-first-line"],
  resectability: ["locally-advanced", "metastatic"],
  gastricHer2: ["negative"],
};
const cm649Cps1Pop: Situation = {
  ...cm649AllPop,
  gastricCps: ["1-to-4", "5-to-9", "10-or-more"],
};
const cm649Cps5Pop: Situation = {
  ...cm649AllPop,
  gastricCps: ["5-to-9", "10-or-more"],
};

const cm915AllPop: Situation = {
  cancer: "melanoma",
  clinicalStage: ["III", "IV"],
  phase: ["adjuvant-after-primary-surgery"],
};
const cm915Stage3Pop: Situation = {
  cancer: "melanoma",
  clinicalStage: ["III"],
  phase: ["adjuvant-after-primary-surgery"],
};
const cm915BrafMutPop: Situation = { ...cm915AllPop, brafV600: ["mutant"] };
const cm915BrafWtPop: Situation = { ...cm915AllPop, brafV600: ["wild-type"] };

const cm227Base: Situation = {
  cancer: "nsclc",
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line"],
  driverAlteration: ["no-egfr-alk"],
};
const cm227PosPop: Situation = { ...cm227Base, pdl1TumourCells: ["1-to-49", "50-or-more"] };
const cm227NegPop: Situation = { ...cm227Base, pdl1TumourCells: ["below-1"] };
const cm227Ge50Pop: Situation = { ...cm227Base, pdl1TumourCells: ["50-or-more"] };
const cm227MidPop: Situation = { ...cm227Base, pdl1TumourCells: ["1-to-49"] };
const cm227PosNonsqPop: Situation = { ...cm227PosPop, nsclcHistology: ["non-squamous"] };
const cm227PosSqPop: Situation = { ...cm227PosPop, nsclcHistology: ["squamous"] };
const cm227NegNonsqPop: Situation = { ...cm227NegPop, nsclcHistology: ["non-squamous"] };
const cm227NegSqPop: Situation = { ...cm227NegPop, nsclcHistology: ["squamous"] };

const fort1Pop: Situation = {
  cancer: "urothelial",
  phase: ["metastatic-later-line"],
};

// --- Interventions ---
const cm649Int: InterventionItem[] = ["nivolumab", "capox", "folfox"];
const cm649Comp: InterventionItem[] = ["capox", "folfox"];

const cm915Int: InterventionItem[] = ["nivolumab", "ipilimumab"];
const cm915Comp: InterventionItem[] = ["nivolumab"];

const cm227Int: InterventionItem[] = ["nivolumab", "ipilimumab"];
const cm227Chemo: InterventionItem[] = ["carboplatin", "cisplatin", "pemetrexed", "gemcitabine", "paclitaxel"];

const fort1Int: InterventionItem[] = [{ kind: "strategy", id: "rogaratinib" }];
const fort1Comp: InterventionItem[] = [{ kind: "strategy", id: "investigator-choice-paclitaxel-docetaxel-or-vinflunine" }];

type DesignKey =
  | "cm649All"
  | "cm649Cps1"
  | "cm649Cps5"
  | "cm915All"
  | "cm915Stage3"
  | "cm915BrafMut"
  | "cm915BrafWt"
  | "cm915Single"
  | "cm915Lm6"
  | "cm227Pos"
  | "cm227Neg"
  | "cm227Ge50"
  | "cm227Mid"
  | "cm227PosNonsq"
  | "cm227PosSq"
  | "cm227NegNonsq"
  | "cm227NegSq"
  | "cm227All"
  | "cm227CompPosSingle"
  | "cm227CompNegSingle"
  | "fort1";

const designs: Record<DesignKey, PoolDesign> = {
  cm649All: {
    slice: "gastric-gej-treatment",
    population: cm649AllPop,
    intervention: [...cm649Int],
    comparator: [...cm649Comp],
    comparatorKind: "active",
    regimen: "nivolumab plus XELOX or FOLFOX versus XELOX or FOLFOX in Chinese patients",
  },
  cm649Cps1: {
    slice: "gastric-gej-treatment",
    population: cm649Cps1Pop,
    intervention: [...cm649Int],
    comparator: [...cm649Comp],
    comparatorKind: "active",
    regimen: "nivolumab plus XELOX or FOLFOX versus XELOX or FOLFOX in Chinese patients with PD-L1 CPS >=1",
  },
  cm649Cps5: {
    slice: "gastric-gej-treatment",
    population: cm649Cps5Pop,
    intervention: [...cm649Int],
    comparator: [...cm649Comp],
    comparatorKind: "active",
    regimen: "nivolumab plus XELOX or FOLFOX versus XELOX or FOLFOX in Chinese patients with PD-L1 CPS >=5",
  },
  cm915All: {
    slice: "melanoma-io",
    population: cm915AllPop,
    intervention: [...cm915Int],
    comparator: [...cm915Comp],
    comparatorKind: "active",
    regimen: "adjuvant nivolumab 240 mg every 2 weeks plus ipilimumab 1 mg/kg every 6 weeks versus nivolumab 480 mg every 4 weeks",
  },
  cm915Stage3: {
    slice: "melanoma-io",
    population: cm915Stage3Pop,
    intervention: [...cm915Int],
    comparator: [...cm915Comp],
    comparatorKind: "active",
    regimen: "adjuvant nivolumab 240 mg every 2 weeks plus ipilimumab 1 mg/kg every 6 weeks versus nivolumab 480 mg every 4 weeks",
  },
  cm915BrafMut: {
    slice: "melanoma-io",
    population: cm915BrafMutPop,
    intervention: [...cm915Int],
    comparator: [...cm915Comp],
    comparatorKind: "active",
    regimen: "adjuvant nivolumab 240 mg every 2 weeks plus ipilimumab 1 mg/kg every 6 weeks versus nivolumab 480 mg every 4 weeks",
  },
  cm915BrafWt: {
    slice: "melanoma-io",
    population: cm915BrafWtPop,
    intervention: [...cm915Int],
    comparator: [...cm915Comp],
    comparatorKind: "active",
    regimen: "adjuvant nivolumab 240 mg every 2 weeks plus ipilimumab 1 mg/kg every 6 weeks versus nivolumab 480 mg every 4 weeks",
  },
  cm915Single: {
    slice: "melanoma-io",
    population: cm915AllPop,
    intervention: [...cm915Int],
    comparator: [],
    comparatorKind: "none",
    regimen: "adjuvant nivolumab 240 mg every 2 weeks plus ipilimumab 1 mg/kg every 6 weeks",
  },
  cm915Lm6: {
    slice: "melanoma-io",
    population: cm915AllPop,
    intervention: [...cm915Int],
    comparator: [],
    comparatorKind: "none",
    regimen: "adjuvant nivolumab plus ipilimumab landmark comparison by early toxicity discontinuation",
  },
  cm227Pos: {
    slice: "metastatic-nsclc",
    population: cm227PosPop,
    intervention: [...cm227Int],
    comparator: [...cm227Chemo],
    comparatorKind: "active",
    regimen: "dual-immunotherapy-vs-platinum-doublet",
  },
  cm227Neg: {
    slice: "metastatic-nsclc",
    population: cm227NegPop,
    intervention: [...cm227Int],
    comparator: [...cm227Chemo],
    comparatorKind: "active",
    regimen: "dual-immunotherapy-vs-platinum-doublet",
  },
  cm227Ge50: {
    slice: "metastatic-nsclc",
    population: cm227Ge50Pop,
    intervention: [...cm227Int],
    comparator: [...cm227Chemo],
    comparatorKind: "active",
    regimen: "dual-immunotherapy-vs-platinum-doublet",
  },
  cm227Mid: {
    slice: "metastatic-nsclc",
    population: cm227MidPop,
    intervention: [...cm227Int],
    comparator: [...cm227Chemo],
    comparatorKind: "active",
    regimen: "dual-immunotherapy-vs-platinum-doublet",
  },
  cm227PosNonsq: {
    slice: "metastatic-nsclc",
    population: cm227PosNonsqPop,
    intervention: [...cm227Int],
    comparator: [...cm227Chemo],
    comparatorKind: "active",
    regimen: "dual-immunotherapy-vs-platinum-doublet",
  },
  cm227PosSq: {
    slice: "metastatic-nsclc",
    population: cm227PosSqPop,
    intervention: [...cm227Int],
    comparator: [...cm227Chemo],
    comparatorKind: "active",
    regimen: "dual-immunotherapy-vs-platinum-doublet",
  },
  cm227NegNonsq: {
    slice: "metastatic-nsclc",
    population: cm227NegNonsqPop,
    intervention: [...cm227Int],
    comparator: [...cm227Chemo],
    comparatorKind: "active",
    regimen: "dual-immunotherapy-vs-platinum-doublet",
  },
  cm227NegSq: {
    slice: "metastatic-nsclc",
    population: cm227NegSqPop,
    intervention: [...cm227Int],
    comparator: [...cm227Chemo],
    comparatorKind: "active",
    regimen: "dual-immunotherapy-vs-platinum-doublet",
  },
  cm227All: {
    slice: "metastatic-nsclc",
    population: cm227Base,
    intervention: [...cm227Int],
    comparator: [...cm227Chemo],
    comparatorKind: "active",
    regimen: "dual-immunotherapy-vs-platinum-doublet",
  },
  cm227CompPosSingle: {
    slice: "metastatic-nsclc",
    population: cm227PosPop,
    intervention: [...cm227Int],
    comparator: [],
    comparatorKind: "none",
    regimen: "nivolumab plus ipilimumab completed two years (PD-L1 >=1%)",
  },
  cm227CompNegSingle: {
    slice: "metastatic-nsclc",
    population: cm227NegPop,
    intervention: [...cm227Int],
    comparator: [],
    comparatorKind: "none",
    regimen: "nivolumab plus ipilimumab completed two years (PD-L1 <1%)",
  },
  fort1: {
    slice: "urothelial-treatment",
    population: fort1Pop,
    intervention: [...fort1Int],
    comparator: [...fort1Comp],
    comparatorKind: "active",
    regimen: "rogaratinib versus investigator-choice docetaxel, paclitaxel or vinflunine in FGFR1/3 mRNA-positive urothelial carcinoma",
  },
};

const additions: SliceAdditions = {
  "gastric-gej-treatment": {
    cohorts: [
      {
        id: "p558-cm649-cn-all",
        trial: "checkmate-649",
        containedIn: "gge-cm",
        n: 208,
        description: "CheckMate 649 Chinese subgroup: all concurrently randomised Chinese patients (nivolumab plus chemotherapy n = 99, chemotherapy n = 109).",
      },
      {
        id: "p558-cm649-cn-cps1",
        trial: "checkmate-649",
        containedIn: ["p558-cm649-cn-all", "gge-cm-one"],
        n: 183,
        description: "CheckMate 649 Chinese subgroup with PD-L1 CPS of at least 1 (n = 89 versus n = 94).",
      },
      {
        id: "p558-cm649-cn-cps5",
        trial: "checkmate-649",
        containedIn: ["p558-cm649-cn-cps1", "gge-cm-high"],
        n: 156,
        description: "CheckMate 649 Chinese subgroup with PD-L1 CPS of at least 5 (n = 75 versus n = 81).",
      },
      {
        id: "p558-cm649-cn-meas",
        trial: "checkmate-649",
        containedIn: ["p558-cm649-cn-all", "p43-cm-measurable"],
        n: 185,
        description: "CheckMate 649 Chinese subgroup with baseline target lesions per BICR (n = 88 versus n = 97).",
      },
      {
        id: "p558-cm649-cn-meas-cps5",
        trial: "checkmate-649",
        containedIn: ["p558-cm649-cn-meas", "p558-cm649-cn-cps5", "p43-cm-measurable-high"],
        n: 140,
        description: "CheckMate 649 Chinese subgroup with PD-L1 CPS of at least 5 and baseline target lesions per BICR (n = 69 versus n = 71).",
      },
      {
        id: "p558-cm649-cn-resp-all",
        trial: "checkmate-649",
        containedIn: "p558-cm649-cn-meas",
        n: 102,
        description: "CheckMate 649 Chinese patients achieving an objective response per BICR (n = 58 versus n = 44).",
      },
      {
        id: "p558-cm649-cn-resp-cps5",
        trial: "checkmate-649",
        containedIn: ["p558-cm649-cn-resp-all", "p558-cm649-cn-meas-cps5"],
        n: 81,
        description: "CheckMate 649 Chinese patients with PD-L1 CPS of at least 5 achieving an objective response per BICR (n = 47 versus n = 34).",
      },
      {
        id: "p558-cm649-cn-safety",
        trial: "checkmate-649",
        containedIn: ["p558-cm649-cn-all", "gge-cm-safety"],
        n: 205,
        description: "CheckMate 649 Chinese safety population receiving at least one dose of study treatment (n = 99 versus n = 106).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "melanoma-io": {
    cohorts: [
      {
        id: "p558-cm915-pdl1-low",
        trial: "checkmate-915",
        containedIn: "p07-gu-cm915-itt",
        n: 700,
        description: "CheckMate 915 randomly assigned patients with tumour PD-L1 expression below 1% (combination n = 349, nivolumab n = 351).",
      },
      {
        id: "p558-cm915-safety",
        trial: "checkmate-915",
        containedIn: "p07-gu-cm915-itt",
        n: 1833,
        description: "CheckMate 915 safety population receiving at least one dose of study treatment (combination n = 916, nivolumab n = 917).",
      },
      {
        id: "p558-cm915-stage3",
        trial: "checkmate-915",
        containedIn: "p07-gu-cm915-itt",
        description: "CheckMate 915 randomly assigned patients with baseline stage III melanoma evaluated for distant metastasis-free survival.",
      },
      {
        id: "p558-cm915-stage3-pdl1-low",
        trial: "checkmate-915",
        containedIn: ["p558-cm915-stage3", "p558-cm915-pdl1-low"],
        description: "CheckMate 915 randomly assigned patients with baseline stage III melanoma and tumour PD-L1 expression below 1%.",
      },
      {
        id: "p558-cm915-braf-mut",
        trial: "checkmate-915",
        containedIn: "p07-gu-cm915-itt",
        n: 567,
        description: "CheckMate 915 patients with BRAF-mutated resected melanoma.",
      },
      {
        id: "p558-cm915-braf-wt",
        trial: "checkmate-915",
        containedIn: "p07-gu-cm915-itt",
        description: "CheckMate 915 patients with BRAF wild-type resected melanoma.",
      },
      {
        id: "p558-cm915-intransit",
        trial: "checkmate-915",
        containedIn: "p07-gu-cm915-itt",
        description: "CheckMate 915 patients with in-transit metastases at baseline.",
      },
      {
        id: "p558-cm915-no-intransit",
        trial: "checkmate-915",
        containedIn: "p07-gu-cm915-itt",
        description: "CheckMate 915 patients without in-transit metastases at baseline.",
      },
      {
        id: "p558-cm915-lm6",
        trial: "checkmate-915",
        containedIn: "p558-cm915-safety",
        description: "CheckMate 915 combination-treated patients recurrence-free at the six-month landmark.",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-nsclc": {
    cohorts: [
      {
        id: "p558-cm227-resp-pos",
        trial: "checkmate-227",
        containedIn: "checkmate-227-positive",
        description: "CheckMate 227 Part 1 responders in the tumour PD-L1 at least 1% population.",
      },
      {
        id: "p558-cm227-resp-neg",
        trial: "checkmate-227",
        containedIn: "checkmate-227-negative",
        description: "CheckMate 227 Part 1 responders in the tumour PD-L1 below 1% population.",
      },
      {
        id: "p558-cm227-pos-nonsq",
        trial: "checkmate-227",
        containedIn: "checkmate-227-positive",
        description: "CheckMate 227 Part 1 patients with tumour PD-L1 at least 1% and nonsquamous histology.",
      },
      {
        id: "p558-cm227-pos-sq",
        trial: "checkmate-227",
        containedIn: "checkmate-227-positive",
        description: "CheckMate 227 Part 1 patients with tumour PD-L1 at least 1% and squamous histology.",
      },
      {
        id: "p558-cm227-pdl1-ge50",
        trial: "checkmate-227",
        containedIn: "checkmate-227-positive",
        description: "CheckMate 227 Part 1 patients with tumour PD-L1 expression of at least 50%.",
      },
      {
        id: "p558-cm227-pdl1-1to49",
        trial: "checkmate-227",
        containedIn: "checkmate-227-positive",
        description: "CheckMate 227 Part 1 patients with tumour PD-L1 expression of 1% to 49%.",
      },
      {
        id: "p558-cm227-neg-nonsq",
        trial: "checkmate-227",
        containedIn: "checkmate-227-negative",
        description: "CheckMate 227 Part 1 patients with tumour PD-L1 below 1% and nonsquamous histology.",
      },
      {
        id: "p558-cm227-neg-sq",
        trial: "checkmate-227",
        containedIn: "checkmate-227-negative",
        description: "CheckMate 227 Part 1 patients with tumour PD-L1 below 1% and squamous histology.",
      },
      {
        id: "p558-cm227-disc-pos",
        trial: "checkmate-227",
        containedIn: "checkmate-227-positive",
        description: "CheckMate 227 Part 1 PD-L1 at least 1% patients who discontinued study therapy for any reason (nivolumab plus ipilimumab n = 391, chemotherapy n = 386).",
      },
      {
        id: "p558-cm227-disc-neg",
        trial: "checkmate-227",
        containedIn: "checkmate-227-negative",
        description: "CheckMate 227 Part 1 PD-L1 below 1% patients who discontinued study therapy for any reason (nivolumab plus ipilimumab n = 185, chemotherapy n = 183).",
      },
      {
        id: "p558-cm227-surv5yr-pos",
        trial: "checkmate-227",
        containedIn: "checkmate-227-positive",
        n: 198,
        description: "CheckMate 227 Part 1 patients in the PD-L1 at least 1% group alive five years after randomisation (n = 89, 59 and 50).",
      },
      {
        id: "p558-cm227-comp2yr-pos",
        trial: "checkmate-227",
        containedIn: "checkmate-227-positive",
        description: "CheckMate 227 Part 1 PD-L1 at least 1% patients who completed two years of immunotherapy.",
      },
      {
        id: "p558-cm227-comp2yr-neg",
        trial: "checkmate-227",
        containedIn: "checkmate-227-negative",
        description: "CheckMate 227 Part 1 PD-L1 below 1% patients who completed two years of immunotherapy.",
      },
      {
        id: "p558-cm227-trae-disc",
        trial: "checkmate-227",
        containedIn: "p152-cm-safe",
        n: 145,
        description: "CheckMate 227 Part 1 patients who discontinued all study drugs because of treatment-related adverse events across combined PD-L1 populations (nivolumab plus ipilimumab n = 97, chemotherapy n = 48).",
      },
    ],
    bindings: [
      {
        result: "36223558-os-hr-pdl1-pos",
        population: cm227PosPop,
        intervention: [...cm227Int],
        comparator: [...cm227Chemo],
        comparatorKind: "active",
        endpoint: "overall-survival",
        regimen: "dual-immunotherapy-vs-platinum-doublet",
      },
      {
        result: "36223558-os-hr-pdl1-neg",
        population: cm227NegPop,
        intervention: [...cm227Int],
        comparator: [...cm227Chemo],
        comparatorKind: "active",
        endpoint: "overall-survival",
        regimen: "dual-immunotherapy-vs-platinum-doublet",
      },
    ],
    claims: [],
    defeaters: [],
  },
  "urothelial-treatment": {
    cohorts: [
      {
        id: "p558-fort1-fas",
        trial: "fort-1",
        n: 175,
        description: "FORT-1 full analysis set: randomly assigned patients with FGFR1/3 mRNA-positive locally advanced or metastatic urothelial carcinoma after platinum chemotherapy (rogaratinib n = 87, chemotherapy n = 88).",
      },
      {
        id: "p558-fort1-responders",
        trial: "fort-1",
        containedIn: "p558-fort1-fas",
        n: 35,
        description: "FORT-1 patients achieving an objective response per central review (rogaratinib n = 18, chemotherapy n = 17).",
      },
      {
        id: "p558-fort1-fgfr3-dna",
        trial: "fort-1",
        containedIn: "p558-fort1-fas",
        n: 36,
        description: "FORT-1 retrospective post hoc exploratory subgroup with high FGFR3 mRNA expression and FGFR3 DNA alterations (rogaratinib n = 21, chemotherapy n = 15).",
      },
      {
        id: "p558-fort1-safety",
        trial: "fort-1",
        containedIn: "p558-fort1-fas",
        n: 168,
        description: "FORT-1 safety population receiving at least one dose of study treatment (rogaratinib n = 86, chemotherapy n = 82).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
};

const limits = {
  cm649Sub:
    "Preplanned Chinese subgroup analysis from open-label CheckMate 649; not powered for China, with descriptive analyses only and no formal statistical testing or multiplicity adjustment. Patients given nivolumab plus ipilimumab are not reported.",
  cm649MedAll:
    "Preplanned Chinese subgroup analysis from open-label CheckMate 649; not powered for China, with descriptive analyses only and no formal statistical testing or multiplicity adjustment. The Abstract prints a slightly lower chemotherapy median than the 10.3 months reported in Results. Patients given nivolumab plus ipilimumab are not reported.",
  cm649Safe:
    "Open-label Chinese safety subgroup of CheckMate 649; lack of blinding may influence investigator-assessed adverse event causality, and the nivolumab plus ipilimumab arm is not reported.",
  cm915Primary:
    "The dual primary recurrence-free survival endpoint was not met and the confidence interval crosses no effect. The two arms used different nivolumab doses and schedules, with no dose modifications permitted and simultaneous discontinuation required, so the trial does not isolate adding ipilimumab at a fixed nivolumab schedule. The Abstract labels the same bounds as a 95% confidence interval rather than the 97.295% interval reported in Results.",
  cm915PrimaryRate:
    "The dual primary recurrence-free survival endpoint was not met. The two arms used different nivolumab doses and schedules with shorter therapy duration in the combination arm, so the trial does not isolate adding ipilimumab at a fixed nivolumab schedule.",
  cm915Pdl1Primary:
    "Both dual primary recurrence-free survival endpoints were missed (including PD-L1 below 1% at an earlier Data Monitoring Committee review); these figures are descriptive at the all-randomised database lock and the interval crosses no effect. Different nivolumab doses and schedules across arms prevent isolating the effect of adding ipilimumab.",
  cm915Pdl1Desc:
    "Both dual primary recurrence-free survival endpoints were missed (including PD-L1 below 1% at an earlier Data Monitoring Committee review); these figures are descriptive at the all-randomised database lock. Different nivolumab doses and schedules across arms prevent isolating the effect of adding ipilimumab.",
  cm915OsImmature:
    "Both dual primary recurrence-free survival endpoints were missed, overall survival was immature with fewer deaths than planned for power, and the interval crosses no effect. The printed hazard ratio (1.09) is asymmetric inside its 95% confidence interval (0.80 to 1.32). The trial registry posts a lower ratio, close to one, with the same interval, so the printed ratio may be a misprint. Different nivolumab doses and schedules across arms also confound the comparison.",
  cm915OsSub:
    "Both dual primary recurrence-free survival endpoints were missed, overall survival remained immature, and the interval crosses no effect. Different nivolumab doses and schedules across arms prevent isolating the effect of adding ipilimumab.",
  cm915Sec:
    "Both dual primary recurrence-free survival endpoints were missed; this secondary or exploratory subgroup analysis is descriptive, with intervals crossing no effect where reported, and different nivolumab doses and schedules across arms prevent isolating the effect of adding ipilimumab.",
  cm915Lm6:
    "Both dual primary recurrence-free survival endpoints were missed. This post hoc landmark analysis selects patients recurrence-free after treatment initiation and groups them by early toxicity discontinuation after randomisation, so it is observational rather than a randomised treatment effect.",
  cm915Safe:
    "Safety population of CheckMate 915; both drugs had to be discontinued simultaneously without dose modification and nivolumab doses and schedules differed between arms.",
  cm227Exp:
    "Exploratory five-year analysis of CheckMate 227 Part One without formal hypothesis testing; PD-L1 cohorts were randomised separately with different third arms and the trial was not powered for cross-immunotherapy comparisons.",
  cm227Sub:
    "Exploratory five-year subgroup analysis of CheckMate 227 Part One using unstratified models; the study was not powered to assess efficacy within subgroups.",
  cm227SubNull:
    "Exploratory five-year subgroup analysis of CheckMate 227 Part One using an unstratified model; the study was not powered for subgroups and the confidence interval crosses no effect.",
  cm227PostRand:
    "Post hoc descriptive analysis in a subset selected after randomisation (five-year survivors, treatment completers, or patients who discontinued for toxicity); reflects post-randomisation selection rather than a randomised treatment effect.",
  cm227Completer:
    "Post hoc descriptive analysis of patients who completed two years of immunotherapy. They had to survive and tolerate treatment to join this group, and the groups were small (fewer than fifty-one people in any arm, and fewer than twenty-five with PD-L1 below one per cent). The figures describe these patients and do not show a treatment effect.",
  cm227Safe:
    "Post hoc pooled safety summary combining patients treated across the separately randomised PD-L1 cohorts; no new safety signals or treatment-related deaths occurred during extended follow-up.",
  fort1Primary:
    "Open-label phase two interim analysis; enrolment stopped before phase three because prespecified efficacy criteria were not met, so there is no phase three result. FORT-1 was a superiority trial rather than an equivalence design, and the wide confidence interval crosses no effect. Time origin for overall survival is not stated in the paper.",
  fort1Orr:
    "Open-label phase two interim analysis; enrolment stopped before phase three because prespecified efficacy criteria were not met, so there is no phase three result. FORT-1 was not designed to show equivalence, and retrospective rescoring could not exclude inclusion of patients without high FGFR mRNA expression.",
  fort1Fgfr3:
    "Enrolment stopped before phase three because prespecified efficacy criteria were not met. This FGFR3 DNA-altered subset is retrospective, post hoc, exploratory and very small, and the authors note overall survival was slightly lower with rogaratinib in this subset.",
  fort1Safe:
    "Safety population from the open-label phase two interim analysis of FORT-1 (enrolment stopped before phase three); more patients in the rogaratinib group had stage IV B disease at entry.",
} as const;

type LimitKey = keyof typeof limits;

const isPostRandomization = (r: PoolRow): boolean =>
  ("subgroup" in r && r.subgroup?.formedAt === "after-randomization") || r.groupBasis === "observed-outcome";

const readings: readonly PoolReading<DesignKey, LimitKey>[] = [
  // === PMID 36121651: CheckMate 649 Chinese subgroup ===
  [
    "36121651-os-hr-cps5",
    "cm649Cps5",
    "overall-survival",
    "cm649Sub",
    "In the CheckMate 649 Chinese subgroup with PD-L1 CPS of at least 5 (n = 156), the overall survival hazard ratio for nivolumab plus chemotherapy versus chemotherapy was 0.54 (95% CI 0.36 to 0.79) at 12.1 months minimum follow-up.",
  ],
  [
    "36121651-os-median-cps5",
    "cm649Cps5",
    "overall-survival",
    "cm649Sub",
    "In the CheckMate 649 Chinese subgroup with PD-L1 CPS of at least 5 (n = 75 versus n = 81), median overall survival was 15.5 months (95% CI 11.9 to 25.5) with nivolumab plus chemotherapy versus 9.6 months (95% CI 8.0 to 12.1) with chemotherapy.",
  ],
  [
    "36121651-os-12mo-cps5",
    "cm649Cps5",
    "overall-survival",
    "cm649Sub",
    "In the CheckMate 649 Chinese subgroup with PD-L1 CPS of at least 5 (n = 75 versus n = 81), 12-month overall survival was 61% (95% CI 49 to 71) with nivolumab plus chemotherapy versus 41% (95% CI 30 to 52) with chemotherapy.",
  ],
  [
    "36121651-os-hr-cps1",
    "cm649Cps1",
    "overall-survival",
    "cm649Sub",
    "In the CheckMate 649 Chinese subgroup with PD-L1 CPS of at least 1 (n = 183), the overall survival hazard ratio for nivolumab plus chemotherapy versus chemotherapy was 0.62 (95% CI 0.43 to 0.87).",
  ],
  [
    "36121651-os-median-cps1",
    "cm649Cps1",
    "overall-survival",
    "cm649Sub",
    "In the CheckMate 649 Chinese subgroup with PD-L1 CPS of at least 1 (n = 89 versus n = 94), median overall survival was 14.3 months (95% CI 11.5 to 17.5) with nivolumab plus chemotherapy versus 9.9 months (95% CI 8.1 to 12.1) with chemotherapy.",
  ],
  [
    "36121651-os-12mo-cps1",
    "cm649Cps1",
    "overall-survival",
    "cm649Sub",
    "In the CheckMate 649 Chinese subgroup with PD-L1 CPS of at least 1 (n = 89 versus n = 94), 12-month overall survival was 57% (95% CI 46 to 67) with nivolumab plus chemotherapy versus 42% (95% CI 32 to 52) with chemotherapy.",
  ],
  [
    "36121651-os-hr-all",
    "cm649All",
    "overall-survival",
    "cm649Sub",
    "Across all 208 concurrently randomised Chinese patients in CheckMate 649 (n = 99 versus n = 109), the overall survival hazard ratio for nivolumab plus chemotherapy versus chemotherapy was 0.61 (95% CI 0.44 to 0.85).",
  ],
  [
    "36121651-os-median-all",
    "cm649All",
    "overall-survival",
    "cm649MedAll",
    "Across all 208 concurrently randomised Chinese patients in CheckMate 649 (n = 99 versus n = 109), median overall survival was 14.3 months (95% CI 11.5 to 17.5) with nivolumab plus chemotherapy versus 10.3 months (95% CI 8.1 to 12.1) with chemotherapy.",
  ],
  [
    "36121651-os-12mo-all",
    "cm649All",
    "overall-survival",
    "cm649Sub",
    "Across all 208 concurrently randomised Chinese patients in CheckMate 649 (n = 99 versus n = 109), 12-month overall survival was 57% (95% CI 46 to 66) with nivolumab plus chemotherapy versus 43% (95% CI 33 to 52) with chemotherapy.",
  ],
  [
    "36121651-pfs-hr-cps5",
    "cm649Cps5",
    "progression-free-survival",
    "cm649Sub",
    "In the CheckMate 649 Chinese subgroup with PD-L1 CPS of at least 5 (n = 156), the blinded independent central review progression-free survival hazard ratio for nivolumab plus chemotherapy versus chemotherapy was 0.52 (95% CI 0.34 to 0.77).",
  ],
  [
    "36121651-pfs-median-cps5",
    "cm649Cps5",
    "progression-free-survival",
    "cm649Sub",
    "In the CheckMate 649 Chinese subgroup with PD-L1 CPS of at least 5 (n = 75 versus n = 81), median progression-free survival per blinded independent central review was 8.5 months (95% CI 5.9 to 12.4) with nivolumab plus chemotherapy versus 4.3 months (95% CI 4.1 to 6.5) with chemotherapy.",
  ],
  [
    "36121651-pfs-12mo-cps5",
    "cm649Cps5",
    "progression-free-survival",
    "cm649Sub",
    "In the CheckMate 649 Chinese subgroup with PD-L1 CPS of at least 5 (n = 75 versus n = 81), 12-month progression-free survival was 42% (95% CI 30 to 53) with nivolumab plus chemotherapy versus 16% (95% CI 9 to 26) with chemotherapy.",
  ],
  [
    "36121651-pfs-hr-cps1",
    "cm649Cps1",
    "progression-free-survival",
    "cm649Sub",
    "In the CheckMate 649 Chinese subgroup with PD-L1 CPS of at least 1 (n = 183), the progression-free survival hazard ratio for nivolumab plus chemotherapy versus chemotherapy was 0.57 (95% CI 0.40 to 0.82).",
  ],
  [
    "36121651-pfs-median-cps1",
    "cm649Cps1",
    "progression-free-survival",
    "cm649Sub",
    "In the CheckMate 649 Chinese subgroup with PD-L1 CPS of at least 1 (n = 89 versus n = 94), median progression-free survival was 8.3 months (95% CI 6.0 to 12.3) with nivolumab plus chemotherapy versus 4.9 months (95% CI 4.1 to 6.8) with chemotherapy.",
  ],
  [
    "36121651-pfs-12mo-cps1",
    "cm649Cps1",
    "progression-free-survival",
    "cm649Sub",
    "In the CheckMate 649 Chinese subgroup with PD-L1 CPS of at least 1 (n = 89 versus n = 94), 12-month progression-free survival was 40% (95% CI 29 to 50) with nivolumab plus chemotherapy versus 16% (95% CI 9 to 25) with chemotherapy.",
  ],
  [
    "36121651-pfs-hr-all",
    "cm649All",
    "progression-free-survival",
    "cm649Sub",
    "Across all 208 concurrently randomised Chinese patients in CheckMate 649, the progression-free survival hazard ratio for nivolumab plus chemotherapy versus chemotherapy was 0.57 (95% CI 0.40 to 0.80).",
  ],
  [
    "36121651-pfs-median-all",
    "cm649All",
    "progression-free-survival",
    "cm649Sub",
    "Across all 208 concurrently randomised Chinese patients in CheckMate 649 (n = 99 versus n = 109), median progression-free survival was 8.3 months (95% CI 6.2 to 12.3) with nivolumab plus chemotherapy versus 5.6 months (95% CI 4.2 to 6.8) with chemotherapy.",
  ],
  [
    "36121651-pfs-12mo-all",
    "cm649All",
    "progression-free-survival",
    "cm649Sub",
    "Across all 208 concurrently randomised Chinese patients in CheckMate 649 (n = 99 versus n = 109), 12-month progression-free survival was 40% (95% CI 30 to 50) with nivolumab plus chemotherapy versus 16% (95% CI 9 to 25) with chemotherapy.",
  ],
  [
    "36121651-orr-cps5",
    "cm649Cps5",
    "objective-response",
    "cm649Sub",
    "In CheckMate 649 Chinese patients with PD-L1 CPS of at least 5 and baseline target lesions, objective response per blinded independent central review was 68% (47 of 69; 95% CI 56 to 79) with nivolumab plus chemotherapy versus 48% (34 of 71; 95% CI 36 to 60) with chemotherapy.",
  ],
  [
    "36121651-cr-cps5",
    "cm649Cps5",
    "complete-response",
    "cm649Sub",
    "In CheckMate 649 Chinese patients with PD-L1 CPS of at least 5 and baseline target lesions, complete response per blinded independent central review occurred in 12 of 69 (17%) with nivolumab plus chemotherapy versus 9 of 71 (13%) with chemotherapy.",
  ],
  [
    "36121651-orr-all",
    "cm649All",
    "objective-response",
    "cm649Sub",
    "In all randomised CheckMate 649 Chinese patients with baseline target lesions, objective response per blinded independent central review was 66% (58 of 88; 95% CI 55 to 76) with nivolumab plus chemotherapy versus 45% (44 of 97; 95% CI 35 to 56) with chemotherapy.",
  ],
  [
    "36121651-cr-all",
    "cm649All",
    "complete-response",
    "cm649Sub",
    "In all randomised CheckMate 649 Chinese patients with baseline target lesions, complete response per blinded independent central review occurred in 13 of 88 (15%) with nivolumab plus chemotherapy versus 9 of 97 (9%) with chemotherapy.",
  ],
  [
    "36121651-trae-any",
    "cm649All",
    "adverse-event",
    "cm649Safe",
    "In treated Chinese patients in CheckMate 649, any-grade treatment-related adverse events occurred in 98 of 99 (99%) with nivolumab plus chemotherapy versus 100 of 106 (94%) with chemotherapy.",
  ],
  [
    "36121651-trae-g34",
    "cm649All",
    "adverse-event",
    "cm649Safe",
    "In treated Chinese patients in CheckMate 649, grade 3 or 4 treatment-related adverse events occurred in 64 of 99 (65%) with nivolumab plus chemotherapy versus 53 of 106 (50%) with chemotherapy.",
  ],
  [
    "36121651-trae-serious-any",
    "cm649All",
    "adverse-event",
    "cm649Safe",
    "In treated Chinese patients in CheckMate 649, any-grade serious treatment-related adverse events occurred in 26 of 99 (26%) with nivolumab plus chemotherapy versus 14 of 106 (13%) with chemotherapy.",
  ],
  [
    "36121651-trae-serious-g34",
    "cm649All",
    "adverse-event",
    "cm649Safe",
    "In treated Chinese patients in CheckMate 649, grade 3 or 4 serious treatment-related adverse events occurred in 19 of 99 (19%) with nivolumab plus chemotherapy versus 11 of 106 (10%) with chemotherapy.",
  ],
  [
    "36121651-trae-disc-any",
    "cm649All",
    "treatment-discontinuation",
    "cm649Safe",
    "In treated Chinese patients in CheckMate 649, any-grade treatment-related adverse events led to discontinuation in 50 of 99 (51%) with nivolumab plus chemotherapy versus 27 of 106 (25%) with chemotherapy.",
  ],
  [
    "36121651-trae-disc-g34",
    "cm649All",
    "treatment-discontinuation",
    "cm649Safe",
    "In treated Chinese patients in CheckMate 649, grade 3 or 4 treatment-related adverse events led to discontinuation in 20 of 99 (20%) with nivolumab plus chemotherapy versus 11 of 106 (10%) with chemotherapy.",
  ],
  [
    "36121651-trae-deaths",
    "cm649All",
    "adverse-event",
    "cm649Safe",
    "In treated Chinese patients in CheckMate 649, one of 99 patients in the nivolumab plus chemotherapy group (infection) and one of 106 in the chemotherapy group (diarrhoea) had a treatment-related death.",
  ],

  // === PMID 36162037: CheckMate 915 primary report ===
  [
    "36162037-rfs-hr-all",
    "cm915All",
    "recurrence-free-survival",
    "cm915Primary",
    "In CheckMate 915 for resected stage IIIB to IV melanoma (n = 920 versus n = 924), adjuvant nivolumab plus ipilimumab did not improve recurrence-free survival over nivolumab alone (327 versus 347 events; hazard ratio 0.92, 97.295% CI 0.77 to 1.09; P = 0.269).",
  ],
  [
    "36162037-rfs-24mo-all",
    "cm915All",
    "recurrence-free-survival",
    "cm915PrimaryRate",
    "In CheckMate 915 for resected stage IIIB to IV melanoma (n = 920 versus n = 924), 24-month recurrence-free survival was 64.6% with adjuvant nivolumab plus ipilimumab versus 63.2% with nivolumab alone.",
  ],
  [
    "36162037-rfs-hr-pdl1-low",
    "cm915All",
    "recurrence-free-survival",
    "cm915Pdl1Primary",
    "In CheckMate 915 patients with tumour PD-L1 expression below 1% (n = 349 versus n = 351), the recurrence-free survival hazard ratio for adjuvant nivolumab plus ipilimumab versus nivolumab alone was 0.91 (95% CI 0.73 to 1.14; 159 versus 166 events).",
  ],
  [
    "36162037-rfs-median-pdl1-low",
    "cm915All",
    "recurrence-free-survival",
    "cm915Pdl1Desc",
    "In CheckMate 915 patients with tumour PD-L1 expression below 1% (n = 349 versus n = 351), median recurrence-free survival was 33.2 months (95% CI 22.2 to not reached) with nivolumab plus ipilimumab versus 25.3 months (95% CI 19.8 to not reached) with nivolumab alone.",
  ],
  [
    "36162037-rfs-24mo-pdl1-low",
    "cm915All",
    "recurrence-free-survival",
    "cm915Pdl1Desc",
    "In CheckMate 915 patients with tumour PD-L1 expression below 1% (n = 349 versus n = 351), 24-month recurrence-free survival was 53.6% with nivolumab plus ipilimumab versus 52.4% with nivolumab alone.",
  ],
  [
    "36162037-os-hr-all",
    "cm915All",
    "overall-survival",
    "cm915OsImmature",
    "In CheckMate 915 across all randomly assigned patients with resected stage IIIB to IV melanoma (243 of 630 planned deaths), the immature overall survival hazard ratio for nivolumab plus ipilimumab versus nivolumab alone was 1.09 (95% CI 0.80 to 1.32).",
  ],
  [
    "36162037-os-24mo-all",
    "cm915All",
    "overall-survival",
    "cm915OsSub",
    "In CheckMate 915 across all randomly assigned patients (n = 920 versus n = 924), twenty-four-month overall survival was 89.8% with adjuvant nivolumab plus ipilimumab versus 91.8% with nivolumab alone.",
  ],
  [
    "36162037-os-hr-pdl1-low",
    "cm915All",
    "overall-survival",
    "cm915OsSub",
    "In CheckMate 915 patients with tumour PD-L1 expression below 1% (n = 349 versus n = 351), the immature overall survival hazard ratio for nivolumab plus ipilimumab versus nivolumab alone was 1.22 (95% CI 0.85 to 1.73).",
  ],
  [
    "36162037-os-24mo-pdl1-low",
    "cm915All",
    "overall-survival",
    "cm915OsSub",
    "In CheckMate 915 patients with tumour PD-L1 expression below 1% (n = 349 versus n = 351), twenty-four-month overall survival was 85.3% with nivolumab plus ipilimumab versus 89.6% with nivolumab alone.",
  ],
  [
    "36162037-dmfs-hr-all",
    "cm915Stage3",
    "distant-disease-free-survival",
    "cm915Sec",
    "In CheckMate 915 patients with baseline stage III melanoma, the exploratory distant metastasis-free survival hazard ratio for adjuvant nivolumab plus ipilimumab versus nivolumab alone was 1.01 (95% CI 0.83 to 1.23).",
  ],
  [
    "36162037-dmfs-24mo-all",
    "cm915Stage3",
    "distant-disease-free-survival",
    "cm915Sec",
    "In CheckMate 915 patients with baseline stage III melanoma, twenty-four-month distant metastasis-free survival was 75.4% with adjuvant nivolumab plus ipilimumab versus 77.4% with nivolumab alone.",
  ],
  [
    "36162037-dmfs-hr-pdl1-low",
    "cm915Stage3",
    "distant-disease-free-survival",
    "cm915Sec",
    "In CheckMate 915 patients with baseline stage III melanoma and tumour PD-L1 below 1%, the exploratory distant metastasis-free survival hazard ratio for nivolumab plus ipilimumab versus nivolumab alone was 0.94 (95% CI 0.70 to 1.25).",
  ],
  [
    "36162037-dmfs-24mo-pdl1-low",
    "cm915Stage3",
    "distant-disease-free-survival",
    "cm915Sec",
    "In CheckMate 915 patients with baseline stage III melanoma and tumour PD-L1 below 1%, twenty-four-month distant metastasis-free survival was 67.9% with nivolumab plus ipilimumab versus 68.4% with nivolumab alone.",
  ],
  [
    "36162037-rfs-24mo-braf-mut",
    "cm915BrafMut",
    "recurrence-free-survival",
    "cm915Sec",
    "In CheckMate 915 patients with BRAF-mutated resected melanoma (n = 567), twenty-four-month recurrence-free survival was 54.0% with nivolumab plus ipilimumab versus 62.3% with nivolumab alone.",
  ],
  [
    "36162037-rfs-24mo-braf-wt",
    "cm915BrafWt",
    "recurrence-free-survival",
    "cm915Sec",
    "In CheckMate 915 patients with BRAF wild-type resected melanoma, twenty-four-month recurrence-free survival was 69.3% with nivolumab plus ipilimumab versus 62.2% with nivolumab alone.",
  ],
  [
    "36162037-rfs-24mo-no-intransit",
    "cm915All",
    "recurrence-free-survival",
    "cm915Sec",
    "In CheckMate 915 patients without in-transit metastases, 24-month recurrence-free survival was 66.0% with nivolumab plus ipilimumab versus 66.6% with nivolumab alone.",
  ],
  [
    "36162037-rfs-24mo-intransit",
    "cm915All",
    "recurrence-free-survival",
    "cm915Sec",
    "In CheckMate 915 patients with in-transit metastases, 24-month recurrence-free survival was 61.8% with nivolumab plus ipilimumab versus 56.1% with nivolumab alone.",
  ],
  [
    "36162037-rfs-24mo-lm6-tox",
    "cm915Lm6",
    "recurrence-free-survival",
    "cm915Lm6",
    "In a CheckMate 915 landmark analysis of patients recurrence-free at 6 months, 24-month recurrence-free survival was 74.9% among those who discontinued for toxicity within 6 months versus 79.6% among those who did not.",
  ],
  [
    "36162037-trae-any",
    "cm915All",
    "adverse-event",
    "cm915Safe",
    "In CheckMate 915 treated patients (n = 916 versus n = 917), any-grade treatment-related adverse events occurred in 94.2% with nivolumab plus ipilimumab versus 85.9% with nivolumab alone.",
  ],
  [
    "36162037-trae-g34",
    "cm915All",
    "adverse-event",
    "cm915Safe",
    "In CheckMate 915 treated patients (n = 916 versus n = 917), grade 3 or 4 treatment-related adverse events occurred in 32.6% with nivolumab plus ipilimumab versus 12.8% with nivolumab alone.",
  ],
  [
    "36162037-disc-toxicity",
    "cm915All",
    "treatment-discontinuation",
    "cm915Safe",
    "In CheckMate 915 treated patients, treatment was discontinued because of study drug toxicity in 317 of 916 (34.6%) with nivolumab plus ipilimumab versus 104 of 917 (11.3%) with nivolumab alone.",
  ],
  [
    "36162037-trae-disc-any",
    "cm915All",
    "treatment-discontinuation",
    "cm915Safe",
    "In CheckMate 915 treated patients (n = 916 versus n = 917), any-grade treatment-related adverse events led to discontinuation in 31.6% with nivolumab plus ipilimumab versus 10.4% with nivolumab alone.",
  ],
  [
    "36162037-trae-disc-g34",
    "cm915All",
    "treatment-discontinuation",
    "cm915Safe",
    "In CheckMate 915 treated patients (n = 916 versus n = 917), grade 3 or 4 treatment-related adverse events led to discontinuation in 18.9% with nivolumab plus ipilimumab versus 5.9% with nivolumab alone.",
  ],
  [
    "36162037-trae-deaths",
    "cm915Single",
    "adverse-event",
    "cm915Safe",
    "In CheckMate 915 treated patients, investigators attributed four deaths (0.4% of 916) to study drug toxicity in the nivolumab plus ipilimumab group and none in the 917 nivolumab-treated patients.",
  ],
  [
    "36162037-select-gi-g34",
    "cm915All",
    "adverse-event",
    "cm915Safe",
    "In CheckMate 915 treated patients (n = 916 versus n = 917), select grade 3 or 4 gastrointestinal treatment-related adverse events occurred in 6.9% with nivolumab plus ipilimumab versus 1.4% with nivolumab alone.",
  ],
  [
    "36162037-select-hepatic-g34",
    "cm915All",
    "adverse-event",
    "cm915Safe",
    "In CheckMate 915 treated patients (n = 916 versus n = 917), select grade 3 or 4 hepatic treatment-related adverse events occurred in 7.9% with nivolumab plus ipilimumab versus 1.4% with nivolumab alone.",
  ],
  [
    "36162037-select-endo-g34",
    "cm915All",
    "adverse-event",
    "cm915Safe",
    "In CheckMate 915 treated patients (n = 916 versus n = 917), select grade 3 or 4 endocrine treatment-related adverse events occurred in 4.4% with nivolumab plus ipilimumab versus 1.5% with nivolumab alone.",
  ],
  [
    "36162037-imae-renal",
    "cm915All",
    "adverse-event",
    "cm915Safe",
    "In CheckMate 915 treated patients, immune-mediated nephritis and renal dysfunction occurred in 8 of 916 (0.9%) with nivolumab plus ipilimumab versus 11 of 917 (1.2%) with nivolumab alone.",
  ],

  // === PMID 36223558: CheckMate 227 Part One five-year outcomes ===
  // 36223558-os-hr-pdl1-pos and 36223558-os-hr-pdl1-neg are superseded by the final 7.5-year
  // CheckMate 227 results (checkmate-227-os-hr-positive / checkmate-227-os-hr-negative) and
  // remain bound in additions["metastatic-nsclc"].bindings without separate claims.
  [
    "36223558-os-5yr-pdl1-pos",
    "cm227Pos",
    "overall-survival",
    "cm227Exp",
    "In CheckMate 227 for metastatic NSCLC with PD-L1 at least 1% (n = 1,189), exploratory five-year overall survival rates were 24% with nivolumab plus ipilimumab (n = 396), 17% with nivolumab alone (n = 396), and 14% with chemotherapy (n = 397).",
  ],
  [
    "36223558-os-hr-pdl1-pos-nonsq",
    "cm227PosNonsq",
    "overall-survival",
    "cm227Sub",
    "In CheckMate 227 patients with PD-L1 at least 1% and nonsquamous NSCLC, the exploratory five-year overall survival hazard ratio for nivolumab plus ipilimumab versus chemotherapy was 0.82 (95% CI 0.67 to 0.99).",
  ],
  [
    "36223558-os-hr-pdl1-pos-sq",
    "cm227PosSq",
    "overall-survival",
    "cm227Sub",
    "In CheckMate 227 patients with PD-L1 at least 1% and squamous NSCLC, the exploratory five-year overall survival hazard ratio for nivolumab plus ipilimumab versus chemotherapy was 0.69 (95% CI 0.52 to 0.91).",
  ],
  [
    "36223558-os-hr-pdl1-ge50",
    "cm227Ge50",
    "overall-survival",
    "cm227Sub",
    "In CheckMate 227 patients with tumour PD-L1 at least 50%, the exploratory five-year overall survival hazard ratio for nivolumab plus ipilimumab versus chemotherapy was 0.69 (95% CI 0.54 to 0.86).",
  ],
  [
    "36223558-os-hr-pdl1-1to49",
    "cm227Mid",
    "overall-survival",
    "cm227SubNull",
    "In CheckMate 227 patients with tumour PD-L1 1% to 49%, the exploratory five-year overall survival hazard ratio for nivolumab plus ipilimumab versus chemotherapy was 0.90 (95% CI 0.72 to 1.12).",
  ],
  [
    "36223558-os-5yr-pdl1-neg",
    "cm227Neg",
    "overall-survival",
    "cm227Exp",
    "In CheckMate 227 for metastatic NSCLC with PD-L1 below 1% (n = 550), exploratory five-year overall survival rates were 19% with nivolumab plus ipilimumab (n = 187), 10% with nivolumab plus chemotherapy (n = 177), and 7% with chemotherapy (n = 186).",
  ],
  [
    "36223558-os-hr-pdl1-neg-nonsq",
    "cm227NegNonsq",
    "overall-survival",
    "cm227Sub",
    "In CheckMate 227 patients with PD-L1 below 1% and nonsquamous NSCLC, the exploratory five-year overall survival hazard ratio for nivolumab plus ipilimumab versus chemotherapy was 0.70 (95% CI 0.54 to 0.90).",
  ],
  [
    "36223558-os-hr-pdl1-neg-sq",
    "cm227NegSq",
    "overall-survival",
    "cm227Sub",
    "In CheckMate 227 patients with PD-L1 below 1% and squamous NSCLC, the exploratory five-year overall survival hazard ratio for nivolumab plus ipilimumab versus chemotherapy was 0.52 (95% CI 0.34 to 0.82).",
  ],
  [
    "36223558-surv5yr-orr-pdl1-pos",
    "cm227Pos",
    "objective-response",
    "cm227PostRand",
    "Among 198 CheckMate 227 five-year survivors with PD-L1 at least 1%, objective response rates were 80% with nivolumab plus ipilimumab (n = 89), 73% with nivolumab alone (n = 59), and 54% with chemotherapy (n = 50).",
  ],
  [
    "36223558-comp2yr-os5yr-pdl1-pos",
    "cm227Pos",
    "overall-survival",
    "cm227Completer",
    "Among CheckMate 227 PD-L1 at least 1% patients who completed two years of immunotherapy, five-year overall survival rates were 72% with nivolumab plus ipilimumab and 72% with nivolumab alone.",
  ],
  [
    "36223558-comp2yr-os5yr-pdl1-neg",
    "cm227Neg",
    "overall-survival",
    "cm227Completer",
    "Among CheckMate 227 PD-L1 below 1% patients who completed two years of immunotherapy, five-year overall survival rates were 56% with nivolumab plus ipilimumab and 64% with nivolumab plus chemotherapy.",
  ],
  [
    "36223558-comp2yr-orr-pdl1-pos",
    "cm227CompPosSingle",
    "objective-response",
    "cm227Completer",
    "Among CheckMate 227 PD-L1 at least 1% patients who completed two years of nivolumab plus ipilimumab, the objective response rate was 88%.",
  ],
  [
    "36223558-comp2yr-orr-pdl1-neg",
    "cm227CompNegSingle",
    "objective-response",
    "cm227Completer",
    "Among CheckMate 227 PD-L1 below 1% patients who completed two years of nivolumab plus ipilimumab, the objective response rate was 94%.",
  ],
  [
    "36223558-trae-disc-all",
    "cm227All",
    "treatment-discontinuation",
    "cm227Safe",
    "Across combined PD-L1 populations in CheckMate 227, treatment-related adverse events led to discontinuation of all study drugs in 97 (17%) patients treated with nivolumab plus ipilimumab versus 48 (8%) treated with chemotherapy.",
  ],
  [
    "36223558-trae-disc-os5yr",
    "cm227All",
    "overall-survival",
    "cm227PostRand",
    "Among CheckMate 227 patients who discontinued all study drugs because of treatment-related adverse events (combined PD-L1 populations), five-year overall survival was 39% with nivolumab plus ipilimumab (n = 97) versus 20% with chemotherapy (n = 48).",
  ],

  // === PMID 36240478: FORT-1 ===
  [
    "36240478-os-hr",
    "fort1",
    "overall-survival",
    "fort1Primary",
    "In the FORT-1 phase two interim analysis for FGFR1/3 mRNA-positive urothelial carcinoma after platinum chemotherapy (n = 175), there was no clear difference in overall survival between rogaratinib and chemotherapy (hazard ratio 1.11, 95% CI 0.71 to 1.72; one-sided P = 0.67).",
  ],
  [
    "36240478-os-median",
    "fort1",
    "overall-survival",
    "fort1Primary",
    "In the FORT-1 phase two interim analysis (n = 87 versus n = 88; median follow-up 10.8 months), median overall survival was 8.3 months (95% CI 6.5 to not evaluable) with rogaratinib versus 9.8 months (95% CI 6.8 to not evaluable) with chemotherapy (one-sided P = 0.67).",
  ],
  [
    "36240478-orr",
    "fort1",
    "objective-response",
    "fort1Orr",
    "In the FORT-1 phase two interim analysis for FGFR1/3 mRNA-positive urothelial carcinoma, objective response rates were 20.7% (18 of 87; 95% CI 12.7 to 30.7) with rogaratinib versus 19.3% (17 of 88; 95% CI 11.7 to 29.1) with chemotherapy (rate difference 1.4 percentage points; one-sided P = 0.48).",
  ],
  [
    "36240478-orr-fgfr3-dna",
    "fort1",
    "objective-response",
    "fort1Fgfr3",
    "In the retrospective exploratory FORT-1 subgroup with FGFR3 DNA alterations, objective response rates were 52.4% (11 of 21; 95% CI 29.8 to 74.3) with rogaratinib versus 26.7% (4 of 15; 95% CI 7.8 to 55.1) with chemotherapy.",
  ],
  [
    "36240478-teae-g3",
    "fort1",
    "adverse-event",
    "fort1Safe",
    "In the FORT-1 safety population, grade 3 treatment-emergent adverse events occurred in 37 of 86 (43.0%) patients receiving rogaratinib versus 32 of 82 (39.0%) receiving chemotherapy.",
  ],
  [
    "36240478-teae-g4",
    "fort1",
    "adverse-event",
    "fort1Safe",
    "In the FORT-1 safety population, grade 4 treatment-emergent adverse events occurred in 4 of 86 (4.7%) patients receiving rogaratinib versus 15 of 82 (18.3%) receiving chemotherapy.",
  ],
  [
    "36240478-teae-g5",
    "fort1",
    "adverse-event",
    "fort1Safe",
    "In the FORT-1 safety population, grade 5 treatment-emergent adverse events occurred in 14 of 86 (16.3%) patients receiving rogaratinib versus five of 82 (6.1%) receiving chemotherapy.",
  ],
  [
    "36240478-teae-deaths-related",
    "fort1",
    "adverse-event",
    "fort1Safe",
    "In the FORT-1 safety population, no grade 5 adverse events were considered drug-related among 86 patients receiving rogaratinib versus one (respiratory tract infection) among 82 patients receiving chemotherapy.",
  ],
  [
    "36240478-teae-disc",
    "fort1",
    "treatment-discontinuation",
    "fort1Safe",
    "In the FORT-1 safety population, treatment-emergent adverse events led to permanent discontinuation in 15 of 86 (17.4%) patients receiving rogaratinib versus nine of 82 (11.0%) receiving chemotherapy.",
  ],
  [
    "36240478-retinal-g2plus",
    "fort1",
    "adverse-event",
    "fort1Safe",
    "In the FORT-1 safety population, grade 2 or higher retinal disorders occurred in six of 86 (7.0%) patients receiving rogaratinib versus zero of 82 receiving chemotherapy.",
  ],
  [
    "36240478-retinal-any",
    "fort1",
    "adverse-event",
    "fort1Safe",
    "In the FORT-1 safety population, any-grade retinal disorders occurred in 26 of 86 (30.2%) patients receiving rogaratinib versus three of 82 (3.7%) receiving chemotherapy.",
  ],
];

export const pool558 = definePool({
  pool: 558,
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
      if (("analysis" in r && r.analysis === "interim") || ("maturity" in r && r.maturity?.final === false)) {
        notes.immature = limit;
      }
      if (intervalSpansOne(r)) notes.imprecise = limit;
      return notes;
    },
    kind: r => (r.endpointType === "safety" ? "safety" : descriptiveAnalysis(r) ? "rate" : "effect"),
    inference: r => {
      if (r.endpointType === "safety") return "rate-description";
      if (isPostRandomization(r)) {
        return r.groupBasis === "single-group" ? "observational-rate" : "observational-comparison";
      }
      return "subgroup" in r && r.subgroup ? "randomized-subgroup" : "randomized-comparison";
    },
  },
});
