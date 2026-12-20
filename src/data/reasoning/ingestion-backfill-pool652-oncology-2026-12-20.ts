import batch from "../paper-results-fulltext-pool652-oncology-2026-12-20.json";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import { DEFAULT_RULES, definePool, descriptiveAnalysis, type PoolDesign, type PoolReading, type SliceAdditions } from "./ingestion-pool";
import { hn, hpv } from "./hnscc-treatment/situations";
import { first, later, left, paradigm, right } from "./metastatic-colorectal/situations";

const defRt: InterventionItem = { kind: "radiotherapy", id: "definitive-radiotherapy" };
const rtHigh: InterventionItem = { kind: "radiotherapy", id: "definitive-radiotherapy", qualifier: "73.1 Gy dose-escalated" };
const rtStd: InterventionItem = { kind: "radiotherapy", id: "definitive-radiotherapy", qualifier: "68.0 Gy standard" };
const hoAntiReflux: InterventionItem = { kind: "strategy", id: "holmium-166-radioembolization-anti-reflux-catheter" };
const hoStandard: InterventionItem = { kind: "strategy", id: "holmium-166-radioembolization-standard-microcatheter" };
const hoAny: InterventionItem = { kind: "strategy", id: "holmium-166-radioembolization" };

const artscanPop: Situation = { ...hn, hnsccPathway: ["definitive-radiotherapy"], hnsccCisplatinFitness: ["eligible"] };
const simPop: Situation = { ...later, crcChemoRefractory: ["yes"] };

const cetRt = {
  slice: "hnscc-treatment",
  intervention: ["cetuximab", defRt],
  comparator: ["cisplatin", defRt],
  comparatorKind: "active",
} as const;

const fire3 = {
  slice: "metastatic-colorectal",
  intervention: ["folfiri", "cetuximab"],
  comparator: ["folfiri", "bevacizumab"],
  comparatorKind: "active",
} as const;

const designs = {
  artscan: { ...cetRt, population: artscanPop },
  artscanHpv: { ...cetRt, population: hpv },
  artscanDose: {
    slice: "hnscc-treatment",
    population: artscanPop,
    intervention: [rtHigh],
    comparator: [rtStd],
    comparatorKind: "active",
  },
  simSingle: {
    slice: "metastatic-colorectal",
    population: simPop,
    intervention: [hoAny],
    comparator: [],
    comparatorKind: "none",
  },
  simCatheter: {
    slice: "metastatic-colorectal",
    population: simPop,
    intervention: [hoAntiReflux],
    comparator: [hoStandard],
    comparatorKind: "active",
  },
  fireRas: { ...fire3, population: paradigm },
  fireLeft: { ...fire3, population: left },
  fireRight: { ...fire3, population: right },
  fireItt: { ...fire3, population: first },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  artscanPrimary: "ARTSCAN III stopped recruitment early after an unplanned interim analysis, leaving the primary overall survival comparison underpowered with a wide interval that crosses no effect.",
  artscanSecondary: "ARTSCAN III stopped early and did not show a statistically significant difference in its primary overall survival endpoint. Secondary endpoints were not adjusted for multiple testing.",
  artscanSubgroup: "ARTSCAN III stopped early and did not show a statistically significant difference in its primary overall survival endpoint. This subgroup analysis was post hoc without multiplicity adjustment.",
  artscanSafety: "ARTSCAN III was open-label and stopped early, with crossover allowed after toxicity; adverse events were analysed up to crossover.",
  simSingle: "The SIM study closed early with a small treated cohort and had no concurrent comparator arm for whole-patient survival or toxicity.",
  simDevice: "The SIM study closed early with a small within-patient cohort; for vasospasm, the adverse device effects table printed a lower combined count than the Results text.",
  firePp: "The per-protocol population excluded patients who did not complete the required cycles or post-baseline scan, with more exclusions in the cetuximab arm, which can bias post-randomisation comparisons.",
  firePpSide: "The per-protocol population excluded more patients in the cetuximab arm, and primary tumour sidedness analyses were retrospective without adjustment for multiple testing.",
  fireRas: "Extended RAS testing was performed post hoc on available tumour samples without adjustment for multiple testing, and time origin was not stated.",
  fireRasSide: "Extended RAS testing and primary tumour sidedness analyses were retrospective without adjustment for multiple testing, and time origin was not stated.",
  fireItt: "Final intention-to-treat analyses in KRAS exon 2 wild-type disease were secondary without alpha adjustment, and time origin was not stated.",
  fireSafety: "Safety figures reflect the retrospective extended RAS wild-type subset from an open-label trial.",
} as const;

const additions = {
  "hnscc-treatment": {
    cohorts: [
      {
        id: "p652-artscan3-itt",
        n: 291,
        trial: "artscan-iii",
        description: "ARTSCAN III intention-to-treat population with previously untreated locoregionally advanced (stage III to IV) HNSCC receiving definitive radiotherapy.",
      },
      {
        id: "p652-artscan3-t3t4",
        trial: "artscan-iii",
        containedIn: "p652-artscan3-itt",
        description: "ARTSCAN III patients with T3 to T4 tumours undergoing second randomisation to dose-escalated versus standard-dose radiotherapy.",
      },
      {
        id: "p652-artscan3-p16pos",
        n: 221,
        trial: "artscan-iii",
        containedIn: "p652-artscan3-itt",
        description: "ARTSCAN III patients with p16-positive oropharyngeal squamous cell carcinoma.",
      },
      {
        id: "p652-artscan3-p16neg",
        trial: "artscan-iii",
        containedIn: "p652-artscan3-itt",
        description: "ARTSCAN III patients with p16-negative oropharyngeal squamous cell carcinoma.",
      },
      {
        id: "p652-artscan3-nonoroph",
        trial: "artscan-iii",
        containedIn: "p652-artscan3-itt",
        description: "ARTSCAN III patients with nonoropharyngeal locoregionally advanced HNSCC.",
      },
      {
        id: "p652-artscan3-cisplatin-treated",
        n: 144,
        trial: "artscan-iii",
        containedIn: "p652-artscan3-itt",
        description: "ARTSCAN III patients treated in the radiotherapy plus cisplatin arm.",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-colorectal": {
    cohorts: [
      {
        id: "p652-sim-treated",
        n: 21,
        trial: "sim-166ho-radioembolization",
        description: "SIM study treated patients with unresectable, chemorefractory, liver-dominant metastatic colorectal cancer receiving holmium-166 radioembolization.",
      },
      {
        id: "p652-sim-itt",
        n: 19,
        trial: "sim-166ho-radioembolization",
        containedIn: "p652-sim-treated",
        description: "SIM study intention-to-treat evaluable patients.",
      },
      {
        id: "p652-sim-pp",
        n: 17,
        trial: "sim-166ho-radioembolization",
        containedIn: "p652-sim-itt",
        description: "SIM study per-protocol evaluable patients.",
      },
      {
        id: "p652-sim-rha",
        n: 12,
        trial: "sim-166ho-radioembolization",
        containedIn: "p652-sim-pp",
        description: "SIM study per-protocol patients with the anti-reflux catheter deployed in the right hepatic artery.",
      },
      {
        id: "p652-fire3-itt",
        n: 593,
        trial: "crystal-fire3",
        description: "FIRE-3 intention-to-treat population with KRAS exon 2 wild-type metastatic colorectal cancer at final survival analysis.",
      },
      {
        id: "p652-fire3-raswt",
        n: 400,
        trial: "crystal-fire3",
        containedIn: "p652-fire3-itt",
        overlapsWith: ["p197-fire-all"],
        description: "FIRE-3 extended RAS wild-type population at final survival analysis.",
      },
      {
        id: "p652-fire3-raswt-left",
        n: 307,
        trial: "crystal-fire3",
        containedIn: "p652-fire3-raswt",
        overlapsWith: ["p197-fire-left"],
        description: "FIRE-3 extended RAS wild-type patients with left-sided primary tumours at final survival analysis.",
      },
      {
        id: "p652-fire3-raswt-right",
        n: 88,
        trial: "crystal-fire3",
        containedIn: "p652-fire3-raswt",
        overlapsWith: ["p197-fire-right"],
        description: "FIRE-3 extended RAS wild-type patients with right-sided primary tumours at final survival analysis.",
      },
      {
        id: "p652-fire3-pp",
        n: 352,
        trial: "crystal-fire3",
        containedIn: "p652-fire3-raswt",
        description: "FIRE-3 extended RAS wild-type per-protocol population evaluable for response.",
      },
      {
        id: "p652-fire3-pp-left",
        n: 273,
        trial: "crystal-fire3",
        containedIn: "p652-fire3-pp",
        overlapsWith: ["p652-fire3-raswt-left"],
        description: "FIRE-3 extended RAS wild-type per-protocol patients with left-sided primary tumours.",
      },
      {
        id: "p652-fire3-pp-right",
        n: 75,
        trial: "crystal-fire3",
        containedIn: "p652-fire3-pp",
        overlapsWith: ["p652-fire3-raswt-right"],
        description: "FIRE-3 extended RAS wild-type per-protocol patients with right-sided primary tumours.",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const readings: PoolReading<keyof typeof designs, keyof typeof limits>[] = [
  // ARTSCAN III (33052757)
  [
    "33052757-os-hr",
    "artscan",
    "overall-survival",
    "artscanPrimary",
    "In ARTSCAN III for locoregionally advanced head and neck squamous cell carcinoma, the adjusted hazard ratio for death with radiotherapy plus cetuximab versus radiotherapy plus cisplatin was 1.63 (95% CI 0.93 to 2.86; P = 0.086).",
  ],
  [
    "33052757-os-3y",
    "artscan",
    "overall-survival",
    "artscanPrimary",
    "In ARTSCAN III for locoregionally advanced head and neck squamous cell carcinoma, 3-year overall survival was 78% (95% CI 71% to 85%) with radiotherapy plus cetuximab versus 88% (95% CI 83% to 94%) with radiotherapy plus cisplatin (log-rank P = 0.075).",
  ],
  [
    "33052757-lrf-hr",
    "artscan",
    "locoregional-recurrence",
    "artscanSecondary",
    "In ARTSCAN III for locoregionally advanced head and neck squamous cell carcinoma, the adjusted cause-specific hazard ratio for locoregional failure with radiotherapy plus cetuximab versus radiotherapy plus cisplatin was 2.49 (95% CI 1.33 to 4.66; P = 0.0045).",
  ],
  [
    "33052757-lrf-3y",
    "artscan",
    "locoregional-recurrence",
    "artscanSecondary",
    "In ARTSCAN III for locoregionally advanced head and neck squamous cell carcinoma, the 3-year cumulative incidence of locoregional failure was 23% (95% CI 16% to 31%) with radiotherapy plus cetuximab versus 9% (95% CI 4% to 14%) with radiotherapy plus cisplatin (Gray's test P = 0.0036).",
  ],
  [
    "33052757-df-hr",
    "artscan",
    "distant-metastasis",
    "artscanSecondary",
    "In ARTSCAN III for locoregionally advanced head and neck squamous cell carcinoma, the adjusted cause-specific hazard ratio for distant failure with radiotherapy plus cetuximab versus radiotherapy plus cisplatin was 1.45 (95% CI 0.63 to 3.32; P = 0.39).",
  ],
  [
    "33052757-df-3y",
    "artscan",
    "distant-metastasis",
    "artscanSecondary",
    "In ARTSCAN III for locoregionally advanced head and neck squamous cell carcinoma, the 3-year cumulative incidence of distant failure was 9% (95% CI 4% to 13%) with radiotherapy plus cetuximab versus 6% (95% CI 2% to 9%) with radiotherapy plus cisplatin (Gray's test P = 0.52).",
  ],
  [
    "33052757-efs-hr",
    "artscan",
    "event-free-survival",
    "artscanSecondary",
    "In ARTSCAN III for locoregionally advanced head and neck squamous cell carcinoma, the adjusted hazard ratio for event-free survival with radiotherapy plus cetuximab versus radiotherapy plus cisplatin was 1.99 (95% CI 1.23 to 3.22; P = 0.0053).",
  ],
  [
    "33052757-efs-3y",
    "artscan",
    "event-free-survival",
    "artscanSecondary",
    "In ARTSCAN III for locoregionally advanced head and neck squamous cell carcinoma, 3-year event-free survival was 67% (95% CI 59% to 76%) with radiotherapy plus cetuximab versus 85% (95% CI 79% to 91%) with radiotherapy plus cisplatin (log-rank P = 0.0054).",
  ],
  [
    "33052757-dose-esc-lc",
    "artscanDose",
    "local-recurrence",
    "artscanSecondary",
    "In ARTSCAN III for T3 to T4 head and neck squamous cell carcinoma, the stratified hazard ratio for local control with 73.1 Gy dose-escalated radiotherapy versus 68.0 Gy standard radiotherapy was 0.77 (95% CI 0.35 to 1.67; P = 0.50).",
  ],
  [
    "33052757-os-p16pos",
    "artscanHpv",
    "overall-survival",
    "artscanSubgroup",
    "In ARTSCAN III patients with p16-positive oropharyngeal squamous cell carcinoma (n = 221), the hazard ratio for death with radiotherapy plus cetuximab versus radiotherapy plus cisplatin was 5.70 (95% CI 1.67 to 19.5).",
  ],
  [
    "33052757-os-p16neg",
    "artscan",
    "overall-survival",
    "artscanSubgroup",
    "In ARTSCAN III patients with p16-negative oropharyngeal squamous cell carcinoma, the hazard ratio for death with radiotherapy plus cetuximab versus radiotherapy plus cisplatin was 1.03 (95% CI 0.36 to 3.00).",
  ],
  [
    "33052757-os-nonoroph",
    "artscan",
    "overall-survival",
    "artscanSubgroup",
    "In ARTSCAN III patients with nonoropharyngeal head and neck squamous cell carcinoma, the hazard ratio for death with radiotherapy plus cetuximab versus radiotherapy plus cisplatin was 1.02 (95% CI 0.41 to 2.58).",
  ],
  [
    "33052757-early-deaths",
    "artscan",
    "early-death",
    "artscanSafety",
    "In ARTSCAN III for locoregionally advanced head and neck squamous cell carcinoma, early deaths within 30 days after finished treatment occurred in two patients in the cisplatin group and one patient in the cetuximab group.",
  ],

  // SIM study (33128132)
  [
    "33128132-os-median",
    "simSingle",
    "overall-survival",
    "simSingle",
    "In the SIM study of holmium-166 radioembolization for chemorefractory liver-dominant metastatic colorectal cancer (n = 21), median overall survival was 7.8 months (95% CI 6.4 to 12.9).",
  ],
  [
    "33128132-grade3-lab-tox",
    "simSingle",
    "adverse-event",
    "simSingle",
    "In the SIM study of holmium-166 radioembolization for chemorefractory liver-dominant metastatic colorectal cancer, grade 3 or higher laboratory toxicity occurred in three of 21 treated patients (14%).",
  ],
  [
    "33128132-grade3-clin-tox",
    "simSingle",
    "adverse-event",
    "simSingle",
    "In the SIM study of holmium-166 radioembolization for chemorefractory liver-dominant metastatic colorectal cancer, grade 3 or higher clinical toxicity occurred in four of 21 treated patients (19%).",
  ],
  [
    "33128132-early-deaths-3m",
    "simSingle",
    "early-death",
    "simSingle",
    "In the SIM study of holmium-166 radioembolization for chemorefractory liver-dominant metastatic colorectal cancer, two of 21 treated patients died within 3 months after treatment (one from disease progression and one from radioembolization-induced liver disease).",
  ],
  [
    "33128132-device-spasm",
    "simCatheter",
    "adverse-event",
    "simDevice",
    "In the SIM study of holmium-166 radioembolization for chemorefractory metastatic colorectal cancer, arterial vasospasm occurred in six of 21 treated patients (29%) with the anti-reflux catheter (Results text; the adverse device effects table printed 5/21 versus 1/21 with the standard microcatheter).",
  ],
  [
    "33128132-device-inability-reach",
    "simCatheter",
    "adverse-event",
    "simDevice",
    "In the SIM study of holmium-166 radioembolization for chemorefractory metastatic colorectal cancer, inability to reach the desired injection position occurred in 5/21 patients with the anti-reflux catheter versus 0/21 with the standard microcatheter.",
  ],

  // FIRE-3 final survival & per-protocol (33154570)
  [
    "33154570-pp-orr",
    "fireRas",
    "objective-response",
    "firePp",
    "In the FIRE-3 RAS wild-type per-protocol population with first-line metastatic colorectal cancer, objective response occurred in 130 of 169 patients (77%) with FOLFIRI plus cetuximab versus 118 of 183 (65%) with FOLFIRI plus bevacizumab (P = 0.014).",
  ],
  [
    "33154570-pp-orr-or",
    "fireRas",
    "objective-response",
    "firePp",
    "In the FIRE-3 RAS wild-type per-protocol population with first-line metastatic colorectal cancer (n = 352), the odds ratio for objective response with FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab was 1.84 (95% CI 1.15 to 2.93; P = 0.014).",
  ],
  [
    "33154570-pp-pfs-hr",
    "fireRas",
    "progression-free-survival",
    "firePp",
    "In the FIRE-3 RAS wild-type per-protocol population with first-line metastatic colorectal cancer (n = 352), the hazard ratio for progression-free survival with FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab was 0.99 (95% CI 0.81 to 1.24; P = 1.00).",
  ],
  [
    "33154570-pp-pfs-median",
    "fireRas",
    "progression-free-survival",
    "firePp",
    "In the FIRE-3 RAS wild-type per-protocol population with first-line metastatic colorectal cancer (n = 352), median progression-free survival was 10 months (95% CI 10 to 12) with FOLFIRI plus cetuximab versus 11 months (95% CI 10 to 12) with FOLFIRI plus bevacizumab.",
  ],
  [
    "33154570-pp-os-hr",
    "fireRas",
    "overall-survival",
    "firePp",
    "In the FIRE-3 RAS wild-type per-protocol population with first-line metastatic colorectal cancer (n = 352), the hazard ratio for death with FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab was 0.75 (95% CI 0.59 to 0.94; P = 0.011).",
  ],
  [
    "33154570-pp-os-median",
    "fireRas",
    "overall-survival",
    "firePp",
    "In the FIRE-3 RAS wild-type per-protocol population with first-line metastatic colorectal cancer (n = 352), median overall survival was 33 months (95% CI 26 to 38) with FOLFIRI plus cetuximab versus 26 months (95% CI 24 to 29) with FOLFIRI plus bevacizumab.",
  ],
  [
    "33154570-pp-left-orr",
    "fireLeft",
    "objective-response",
    "firePpSide",
    "In the FIRE-3 RAS wild-type per-protocol population with left-sided metastatic colorectal cancer, objective response occurred in 108 of 137 patients (79%) with FOLFIRI plus cetuximab versus 92 of 136 (68%) with FOLFIRI plus bevacizumab (P = 0.041).",
  ],
  [
    "33154570-pp-left-pfs-hr",
    "fireLeft",
    "progression-free-survival",
    "firePpSide",
    "In the FIRE-3 RAS wild-type per-protocol population with left-sided metastatic colorectal cancer, the hazard ratio for progression-free survival with FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab was 0.97 (95% CI 0.76 to 1.24; P = 0.79).",
  ],
  [
    "33154570-pp-left-os-hr",
    "fireLeft",
    "overall-survival",
    "firePpSide",
    "In the FIRE-3 RAS wild-type per-protocol population with left-sided metastatic colorectal cancer, the hazard ratio for death with FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab was 0.71 (95% CI 0.55 to 0.92; P = 0.01).",
  ],
  [
    "33154570-pp-right-orr",
    "fireRight",
    "objective-response",
    "firePpSide",
    "In the FIRE-3 RAS wild-type per-protocol population with right-sided metastatic colorectal cancer, objective response occurred in 20 of 30 patients (67%) with FOLFIRI plus cetuximab versus 25 of 45 (56%) with FOLFIRI plus bevacizumab (P = 0.47).",
  ],
  [
    "33154570-pp-right-pfs-hr",
    "fireRight",
    "progression-free-survival",
    "firePpSide",
    "In the FIRE-3 RAS wild-type per-protocol population with right-sided metastatic colorectal cancer, the hazard ratio for progression-free survival with FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab was 1.56 (95% CI 0.97 to 2.52; P = 0.06).",
  ],
  [
    "33154570-pp-right-os-hr",
    "fireRight",
    "overall-survival",
    "firePpSide",
    "In the FIRE-3 RAS wild-type per-protocol population with right-sided metastatic colorectal cancer, the hazard ratio for death with FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab was 1.14 (95% CI 0.71 to 1.84; P = 0.60).",
  ],
  [
    "33154570-raswt-os-hr",
    "fireRas",
    "overall-survival",
    "fireRas",
    "In the FIRE-3 final survival analysis of extended RAS wild-type metastatic colorectal cancer (n = 400), the hazard ratio for death with FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab was 0.76 (95% CI 0.62 to 0.94; P = 0.012).",
  ],
  [
    "33154570-raswt-os-median",
    "fireRas",
    "overall-survival",
    "fireRas",
    "In the FIRE-3 final survival analysis of extended RAS wild-type metastatic colorectal cancer (n = 400), median overall survival was 31 months (95% CI 25 to 36) with FOLFIRI plus cetuximab versus 26 months (95% CI 23 to 29) with FOLFIRI plus bevacizumab.",
  ],
  [
    "33154570-raswt-left-os-hr",
    "fireLeft",
    "overall-survival",
    "fireRasSide",
    "In the FIRE-3 final survival analysis of left-sided extended RAS wild-type metastatic colorectal cancer (n = 307), the hazard ratio for death with FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab was 0.70 (P = 0.004).",
  ],
  [
    "33154570-raswt-right-os-hr",
    "fireRight",
    "overall-survival",
    "fireRasSide",
    "In the FIRE-3 final survival analysis of right-sided extended RAS wild-type metastatic colorectal cancer (n = 88), the hazard ratio for death with FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab was 1.27 (P = 0.29).",
  ],
  [
    "33154570-itt-os-hr",
    "fireItt",
    "overall-survival",
    "fireItt",
    "In the FIRE-3 final intention-to-treat analysis of KRAS exon 2 wild-type metastatic colorectal cancer (n = 593), the hazard ratio for death with FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab was 0.84 (P = 0.051).",
  ],
  [
    "33154570-itt-pfs-hr",
    "fireItt",
    "progression-free-survival",
    "fireItt",
    "In the FIRE-3 final intention-to-treat analysis of KRAS exon 2 wild-type metastatic colorectal cancer (n = 593), the hazard ratio for progression-free survival with FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab was 1.06 (P = 0.46).",
  ],
  [
    "33154570-itt-orr-or",
    "fireItt",
    "objective-response",
    "fireItt",
    "In the FIRE-3 final intention-to-treat analysis of KRAS exon 2 wild-type metastatic colorectal cancer (n = 593), the odds ratio for centrally reviewed objective response with FOLFIRI plus cetuximab versus FOLFIRI plus bevacizumab was 1.62 (P = 0.01).",
  ],
  [
    "33154570-raswt-trae-grade3",
    "fireRas",
    "adverse-event",
    "fireSafety",
    "In the FIRE-3 extended RAS wild-type safety population (n = 400), grade 3 or higher treatment-related adverse events occurred in 127 of 199 patients (64%) with FOLFIRI plus cetuximab and 103 of 201 (51%) with FOLFIRI plus bevacizumab.",
  ],
  [
    "33154570-raswt-trae-discont",
    "fireRas",
    "treatment-discontinuation",
    "fireSafety",
    "In the FIRE-3 extended RAS wild-type safety population, withdrawal due to treatment-related adverse events occurred in 15% of FOLFIRI plus cetuximab recipients and 8% of FOLFIRI plus bevacizumab recipients.",
  ],
  [
    "33154570-raswt-trae-deaths",
    "fireRas",
    "adverse-event",
    "fireSafety",
    "In the FIRE-3 extended RAS wild-type safety population, treatment-related deaths occurred in three of 201 patients (1.5%) in the FOLFIRI plus bevacizumab arm and in no patients in the FOLFIRI plus cetuximab arm.",
  ],
];

export const pool652 = definePool({
  pool: 652,
  results: batch,
  designs,
  limits,
  additions,
  readings,
  rules: {
    ...DEFAULT_RULES,
    kind: r => r.endpointType === "safety" ? "safety" : descriptiveAnalysis(r) || r.groupBasis === "single-group" ? "rate" : "effect",
    inference: r => r.endpointType === "safety" || r.groupBasis === "single-group" ? "rate-description" : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
    uncontrolled: {
      when: r => r.groupBasis === "single-group",
      note: "This result comes from a single-group summary without a concurrent untreated comparator arm.",
    },
  },
});
