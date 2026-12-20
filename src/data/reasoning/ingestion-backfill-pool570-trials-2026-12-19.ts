import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool570-trials-2026-12-19.json";
import { definePool, descriptiveAnalysis, intervalSpansOne, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const gbmPop = {
  cancer: "glioblastoma",
} as const satisfies Situation;

const prostatePop = {
  cancer: "prostate",
} as const satisfies Situation;

const breastAdjuvantPop = {
  cancer: "breast-cancer",
  phase: ["adjuvant-after-primary-surgery"],
} as const satisfies Situation;

const kn059AllPop = {
  cancer: "gastric",
  phase: ["metastatic-later-line"],
  resectability: ["locally-advanced", "metastatic"],
} as const satisfies Situation;

const kn059Cps1Pop = {
  cancer: "gastric",
  phase: ["metastatic-later-line"],
  resectability: ["locally-advanced", "metastatic"],
  gastricCps: ["1-to-4", "5-to-9", "10-or-more"],
} as const satisfies Situation;

const kn061Cps1Pop = {
  cancer: "gastric",
  phase: ["metastatic-later-line"],
  resectability: ["locally-advanced", "metastatic"],
  gastricCps: ["1-to-4", "5-to-9", "10-or-more"],
} as const satisfies Situation;

const kn061Cps10Pop = {
  cancer: "gastric",
  phase: ["metastatic-later-line"],
  resectability: ["locally-advanced", "metastatic"],
  gastricCps: ["10-or-more"],
} as const satisfies Situation;

const kn062Cps1Pop = {
  cancer: "gastric",
  phase: ["metastatic-first-line"],
  resectability: ["locally-advanced", "metastatic"],
  gastricHer2: ["negative"],
  gastricCps: ["1-to-4", "5-to-9", "10-or-more"],
} as const satisfies Situation;

const kn062Cps10Pop = {
  cancer: "gastric",
  phase: ["metastatic-first-line"],
  resectability: ["locally-advanced", "metastatic"],
  gastricHer2: ["negative"],
  gastricCps: ["10-or-more"],
} as const satisfies Situation;

const designs = {
  dsfVsSoc: {
    slice: "glioblastoma-mgmt",
    population: gbmPop,
    intervention: [{ kind: "strategy", id: "disulfiram-and-copper-plus-alkylating-chemotherapy" }],
    comparator: [{ kind: "strategy", id: "alkylating-chemotherapy" }],
    comparatorKind: "active",
    regimen: "Standard-of-care alkylating chemotherapy plus disulfiram and copper versus alkylating chemotherapy alone at first recurrence",
  },
  dsfArmOnly: {
    slice: "glioblastoma-mgmt",
    population: gbmPop,
    intervention: [{ kind: "strategy", id: "disulfiram-and-copper-plus-alkylating-chemotherapy" }],
    comparator: [],
    comparatorKind: "none",
    regimen: "Disulfiram and copper plus standard-of-care alkylating chemotherapy arm only",
  },
  lyVsGoserelin: {
    slice: "metastatic-prostate",
    population: prostatePop,
    intervention: [{ kind: "strategy", id: "ly01005-goserelin-microspheres" }],
    comparator: ["goserelin"],
    comparatorKind: "active",
    regimen: "Intramuscular LY01005 goserelin microspheres versus subcutaneous goserelin implant every four weeks with bicalutamide flare protection",
  },
  secrabSyncVsSeq: {
    slice: "breast-radiotherapy",
    population: breastAdjuvantPop,
    intervention: [{ kind: "strategy", id: "synchronous-chemoradiotherapy" }],
    comparator: [{ kind: "strategy", id: "sequential-chemoradiotherapy" }],
    comparatorKind: "active",
    regimen: "Adjuvant synchronous chemoradiotherapy versus sequential chemotherapy followed by radiotherapy",
  },
  kn059All: {
    slice: "gastric-gej-treatment",
    population: kn059AllPop,
    intervention: ["pembrolizumab"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Third-line or later pembrolizumab monotherapy in Japanese patients (KEYNOTE-059 cohort one)",
  },
  kn059Cps1: {
    slice: "gastric-gej-treatment",
    population: kn059Cps1Pop,
    intervention: ["pembrolizumab"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Third-line or later pembrolizumab monotherapy in Japanese patients with PD-L1 CPS one or higher (KEYNOTE-059 cohort one)",
  },
  kn061Cps1: {
    slice: "gastric-gej-treatment",
    population: kn061Cps1Pop,
    intervention: ["pembrolizumab"],
    comparator: ["paclitaxel"],
    comparatorKind: "active",
    regimen: "Second-line pembrolizumab monotherapy versus paclitaxel in Japanese patients with PD-L1 CPS one or higher",
  },
  kn061Cps10: {
    slice: "gastric-gej-treatment",
    population: kn061Cps10Pop,
    intervention: ["pembrolizumab"],
    comparator: ["paclitaxel"],
    comparatorKind: "active",
    regimen: "Second-line pembrolizumab monotherapy versus paclitaxel in Japanese patients with PD-L1 CPS ten or higher",
  },
  kn061Safety: {
    slice: "gastric-gej-treatment",
    population: kn059AllPop,
    intervention: ["pembrolizumab"],
    comparator: ["paclitaxel"],
    comparatorKind: "active",
    regimen: "Second-line pembrolizumab monotherapy versus paclitaxel in all treated Japanese patients in KEYNOTE-061",
  },
  kn062Cps1: {
    slice: "gastric-gej-treatment",
    population: kn062Cps1Pop,
    intervention: ["pembrolizumab"],
    comparator: ["cisplatin", { kind: "strategy", id: "fluorouracil-or-capecitabine" }],
    comparatorKind: "active",
    regimen: "First-line pembrolizumab monotherapy versus cisplatin plus fluorouracil or capecitabine in Japanese patients with PD-L1 CPS one or higher",
  },
  kn062Cps10: {
    slice: "gastric-gej-treatment",
    population: kn062Cps10Pop,
    intervention: ["pembrolizumab"],
    comparator: ["cisplatin", { kind: "strategy", id: "fluorouracil-or-capecitabine" }],
    comparatorKind: "active",
    regimen: "First-line pembrolizumab monotherapy versus cisplatin plus fluorouracil or capecitabine in Japanese patients with PD-L1 CPS ten or higher",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "glioblastoma-mgmt": {
    cohorts: [
      {
        id: "p570-dsf-itt",
        trial: "disulfiram-copper-gbm",
        n: 88,
        description: "Werlenius et al. Nordic randomised trial intention-to-treat population with glioblastoma at first recurrence (43 SOC plus disulfiram and copper, 45 SOC alone).",
      },
      {
        id: "p570-dsf-safety",
        trial: "disulfiram-copper-gbm",
        containedIn: "p570-dsf-itt",
        n: 85,
        description: "Werlenius et al. safety population who started trial treatment (41 SOC plus disulfiram and copper, 44 SOC alone).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-prostate": {
    cohorts: [
      {
        id: "p570-ly-rand",
        trial: "ly01005-goserelin-prostate",
        n: 290,
        description: "Gu et al. Chinese phase three non-inferiority trial randomised population with localised, locally advanced, or metastatic prostate cancer.",
      },
      {
        id: "p570-ly-fas",
        trial: "ly01005-goserelin-prostate",
        containedIn: "p570-ly-rand",
        n: 283,
        description: "Gu et al. full analysis set with at least one dose and post-dose testosterone evaluation (143 LY01005, 140 goserelin implant).",
      },
      {
        id: "p570-ly-safety",
        trial: "ly01005-goserelin-prostate",
        containedIn: "p570-ly-rand",
        n: 289,
        description: "Gu et al. safety set who received at least one dose (144 LY01005, 145 goserelin implant).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "breast-radiotherapy": {
    cohorts: [
      {
        id: "p570-secrab-itt",
        trial: "secrab",
        n: 2297,
        description: "SECRAB UK phase three trial randomised population with early-stage invasive breast cancer receiving synchronous or sequential adjuvant chemoradiotherapy.",
      },
      {
        id: "p570-secrab-qol",
        trial: "secrab",
        containedIn: "p570-secrab-itt",
        n: 571,
        description: "SECRAB quality of life sub-study evaluable patients with baseline and follow-up questionnaires.",
      },
      {
        id: "p570-secrab-cosmesis",
        trial: "secrab",
        containedIn: "p570-secrab-itt",
        n: 324,
        description: "SECRAB cosmesis sub-study patients with baseline clinician assessment (135 with independent photographic review, 255 with end-of-radiotherapy acute skin assessment).",
      },
      {
        id: "p570-secrab-cddi",
        trial: "secrab",
        containedIn: "p570-secrab-itt",
        n: 831,
        description: "SECRAB patients with calculable chemotherapy course-delivered dose intensity from pharmacy records (421 synchronous, 410 sequential).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "gastric-gej-treatment": {
    cohorts: [
      {
        id: "p570-kn059-jp",
        n: 34,
        description: "KEYNOTE-059 cohort one Japanese subgroup treated with third-line or later single-arm pembrolizumab monotherapy.",
      },
      {
        id: "p570-kn059-jp-cps1",
        containedIn: "p570-kn059-jp",
        n: 13,
        description: "KEYNOTE-059 cohort one Japanese subgroup with PD-L1 CPS one or higher.",
      },
      {
        id: "p570-kn061-jp-safety",
        n: 97,
        description: "KEYNOTE-061 all treated Japanese patients in the safety population (47 pembrolizumab, 50 paclitaxel).",
      },
      {
        id: "p570-kn061-jp-cps1",
        containedIn: "p570-kn061-jp-safety",
        n: 65,
        description: "KEYNOTE-061 Japanese patients with PD-L1 CPS one or higher (27 pembrolizumab, 38 paclitaxel).",
      },
      {
        id: "p570-kn061-jp-cps10",
        containedIn: "p570-kn061-jp-cps1",
        n: 19,
        description: "KEYNOTE-061 Japanese patients with PD-L1 CPS ten or higher (12 pembrolizumab, 7 paclitaxel).",
      },
      {
        id: "p570-kn062-jp-cps1",
        trial: "keynote-062",
        n: 70,
        description: "KEYNOTE-062 Japanese patients with PD-L1 CPS one or higher assigned pembrolizumab monotherapy or chemotherapy (38 pembrolizumab, 32 chemotherapy).",
      },
      {
        id: "p570-kn062-jp-cps10",
        trial: "keynote-062",
        containedIn: "p570-kn062-jp-cps1",
        n: 30,
        description: "KEYNOTE-062 Japanese patients with PD-L1 CPS ten or higher (16 pembrolizumab, 14 chemotherapy).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const limits = {
  dsfPrimary: "The open-label Nordic trial stopped early at interim analysis for futility and excess serious adverse events before reaching planned accrual, and three control patients had shorter follow-up than the primary window.",
  dsfSecondary: "The open-label trial missed its primary survival endpoint and stopped early for futility and excess serious adverse events; secondary endpoints were exploratory without multiplicity adjustment.",
  dsfSafety: "The trial missed its primary survival endpoint and stopped early for futility and excess serious adverse events. Investigators knew which treatment patients received, which could influence reporting.",
  lySafety: "Open-label single-country trial in a mixed localised, locally advanced, and metastatic prostate cancer population with concurrent bicalutamide and short follow-up; rare or late metabolic and cardiovascular events could not be assessed.",
  secrabSub: "Exploratory, unpowered sub-study from self-selected UK centres with baseline differences from the parent SECRAB trial, incomplete follow-up, and non-taxane chemotherapy regimens.",
  kn059Single: "Small retrospective Japanese subgroup from single-arm KEYNOTE-059 cohort one with no comparator arm, no formal statistical testing, and unstated survival time origin.",
  kn061Sub: "Small retrospective Japanese subgroup without formal testing; the global KEYNOTE-061 trial missed its primary overall survival and progression-free survival endpoints, and most patients received subsequent therapy.",
  kn062Sub: "Small retrospective Japanese subgroup without formal testing; the global KEYNOTE-062 trial did not establish superiority of pembrolizumab monotherapy over chemotherapy, and most patients received subsequent therapy.",
} as const;

export const pool570 = definePool({
  pool: 570,
  results: batch,
  additions,
  designs,
  limits,
  prefix: "p570-",
  rules: {
    applicability: (r) => {
      const notes: Record<string, string> = {};
      if ("subgroup" in r && r.subgroup) {
        notes.subgroup = r.subgroup.prespecified
          ? "Prespecified subgroup estimate rather than the overall trial population."
          : "Post hoc or retrospective regional subgroup estimate without formal statistical testing.";
      }
      if (r.analysis === "exploratory" || r.analysis === "post-hoc") {
        notes.analysis = r.analysis === "exploratory"
          ? "Exploratory sub-study analysis without formal power."
          : "Post hoc retrospective subgroup analysis.";
      }
      if (intervalSpansOne(r)) {
        notes.imprecise = "Confidence interval spans no effect.";
      }
      return notes;
    },
    kind: (r) => (r.id.startsWith("p570-kn") ? "rate" : r.endpointType === "safety" ? "safety" : descriptiveAnalysis(r) ? "rate" : "effect"),
    inference: (r) => {
      if (r.groupBasis === "single-group") return "single-arm";
      if ("subgroup" in r && r.subgroup) return "randomized-subgroup";
      return "randomized-comparison";
    },
    uncontrolled: {
      when: (r) => r.groupBasis === "single-group",
      note: "Single-arm or single-group figure without a concurrent control arm.",
    },
  },
  readings: [
    // 37000452 - Disulfiram + copper in recurrent GBM
    [
      "dsf-os-6m",
      "dsfVsSoc",
      "overall-survival",
      "dsfPrimary",
      "In the Werlenius et al. recurrent glioblastoma trial, 6-month survival from randomisation was 44% (19 of 43) with standard-of-care alkylating chemotherapy plus disulfiram and copper versus 62% (26 of 42) with alkylating chemotherapy alone (P = 0.10).",
    ],
    [
      "dsf-os-median",
      "dsfVsSoc",
      "overall-survival",
      "dsfSecondary",
      "In the Werlenius et al. recurrent glioblastoma trial (88 randomised patients), median overall survival was 164 days (95% CI 117 to 278) with alkylating chemotherapy plus disulfiram and copper (43 patients) versus 246 days (95% CI 163 to 307) with alkylating chemotherapy alone (45 patients).",
    ],
    [
      "dsf-pfs-median",
      "dsfVsSoc",
      "progression-free-survival",
      "dsfSecondary",
      "In the Werlenius et al. recurrent glioblastoma trial, median progression-free survival was 68 days (95% CI 50 to 78) with alkylating chemotherapy plus disulfiram and copper (43 patients) versus 77 days (95% CI 73 to 138) with alkylating chemotherapy alone (45 patients; P = 0.07).",
    ],
    [
      "dsf-ae-g3",
      "dsfVsSoc",
      "adverse-event",
      "dsfSafety",
      "In the Werlenius et al. recurrent glioblastoma trial safety population, CTCAE grade 3 or higher adverse events occurred in 14 of 41 patients (34%) receiving alkylating chemotherapy plus disulfiram and copper versus 5 of 44 (11%) receiving alkylating chemotherapy alone (P = 0.02).",
    ],
    [
      "dsf-sae",
      "dsfVsSoc",
      "adverse-event",
      "dsfSafety",
      "In the Werlenius et al. recurrent glioblastoma trial safety population, any serious adverse event occurred in 17 of 41 patients (41%) receiving alkylating chemotherapy plus disulfiram and copper versus 7 of 44 (16%) receiving alkylating chemotherapy alone (P = 0.02).",
    ],
    [
      "dsf-disc-ae",
      "dsfArmOnly",
      "treatment-discontinuation",
      "dsfSafety",
      "In the Werlenius et al. recurrent glioblastoma trial, 10 of 41 patients (24%) in the alkylating chemotherapy plus disulfiram and copper safety population discontinued disulfiram because of adverse effects.",
    ],
    // 37010251 - LY01005 vs goserelin implant in prostate cancer (safety bound; testosterone castration surrogate unbound)
    [
      "ly-ae-g3",
      "lyVsGoserelin",
      "adverse-event",
      "lySafety",
      "In the Gu et al. prostate cancer trial safety set, grade 3 or higher treatment-emergent adverse events occurred in 23 of 144 patients (16.0%) with intramuscular LY01005 versus 26 of 145 (17.9%) with subcutaneous goserelin implant (P = 0.6572).",
    ],
    [
      "ly-adr-g3",
      "lyVsGoserelin",
      "adverse-event",
      "lySafety",
      "In the Gu et al. prostate cancer trial safety set, grade 3 or higher drug-related adverse reactions occurred in 10 of 144 patients (6.9%) with intramuscular LY01005 versus 11 of 145 (7.6%) with subcutaneous goserelin implant (P = 0.8336).",
    ],
    [
      "ly-disc-ae",
      "lyVsGoserelin",
      "treatment-discontinuation",
      "lySafety",
      "In the Gu et al. prostate cancer trial safety set, treatment-emergent adverse events led to discontinuation in 0 of 144 patients (0%) with intramuscular LY01005 versus 3 of 145 (2.1%) with subcutaneous goserelin implant (P = 0.0827).",
    ],
    [
      "ly-inj-site",
      "lyVsGoserelin",
      "adverse-event",
      "lySafety",
      "In the Gu et al. prostate cancer trial safety set, injection-site pain occurred in 0 of 144 patients (0%) with intramuscular LY01005 versus 2 of 145 (1.4%) with subcutaneous goserelin implant.",
    ],
    // 37012180 - SECRAB exploratory sub-studies
    [
      "secrab-qol-ghs",
      "secrabSyncVsSeq",
      "quality-of-life",
      "secrabSub",
      "In the SECRAB early breast cancer quality of life sub-study (571 evaluable patients), adjusted EORTC QLQ-C30 Global Health Status change from baseline over 2 years showed a difference of -0.05 (95% CI -2.16 to 2.06; P = 0.963) for synchronous versus sequential chemoradiotherapy.",
    ],
    [
      "secrab-cosmesis-indep",
      "secrabSyncVsSeq",
      "cosmetic-outcome",
      "secrabSub",
      "In the SECRAB early breast cancer cosmesis sub-study (135 patients with independent blinded photographic review after wide local excision), the odds ratio for marked or mild versus minimal cosmetic change was 1.04 (95% CI 0.49 to 2.22; P = 0.918) for synchronous versus sequential chemoradiotherapy.",
    ],
    [
      "secrab-acute-skin",
      "secrabSyncVsSeq",
      "adverse-event",
      "secrabSub",
      "In the SECRAB early breast cancer cosmesis sub-study (255 patients assessed at end of radiotherapy), the odds ratio for moderate or severe versus none or mild acute skin reaction was 1.20 (95% CI 0.66 to 2.21; P = 0.551) for synchronous versus sequential chemoradiotherapy.",
    ],
    [
      "secrab-cddi",
      "secrabSyncVsSeq",
      "treatment-received",
      "secrabSub",
      "In the SECRAB early breast cancer chemotherapy dose intensity sub-study (831 patients), optimal course-delivered dose intensity of 85% or higher was achieved in 372 of 421 patients (88%) with synchronous versus 369 of 410 (90%) with sequential chemoradiotherapy (P = 0.503).",
    ],
    // 37037952 - KEYNOTE-059 / 061 / 062 Japanese subgroups
    [
      "kn059-jp-os",
      "kn059All",
      "overall-survival",
      "kn059Single",
      "In the KEYNOTE-059 cohort 1 Japanese subgroup (34 patients with advanced gastric or gastro-oesophageal junction cancer), median overall survival with pembrolizumab monotherapy was 10 months.",
    ],
    [
      "kn059-jp-pfs",
      "kn059All",
      "progression-free-survival",
      "kn059Single",
      "In the KEYNOTE-059 cohort 1 Japanese subgroup (34 patients with advanced gastric or gastro-oesophageal junction cancer), median progression-free survival by independent central review with pembrolizumab monotherapy was 2 months.",
    ],
    [
      "kn059-jp-orr",
      "kn059All",
      "objective-response",
      "kn059Single",
      "In the KEYNOTE-059 cohort 1 Japanese subgroup (34 patients with advanced gastric or gastro-oesophageal junction cancer), objective response rate with pembrolizumab monotherapy was 9% (3 of 34).",
    ],
    [
      "kn059-jp-orr-cps1",
      "kn059Cps1",
      "objective-response",
      "kn059Single",
      "In the KEYNOTE-059 cohort 1 Japanese subgroup with PD-L1 CPS 1 or higher (13 patients), objective response rate with pembrolizumab monotherapy was 15% (2 of 13).",
    ],
    [
      "kn059-jp-trae-g3",
      "kn059All",
      "adverse-event",
      "kn059Single",
      "In the KEYNOTE-059 cohort 1 Japanese safety subgroup (34 patients), grade 3 to 5 treatment-related adverse events occurred in 6 of 34 patients (18%) on pembrolizumab monotherapy, with no grade 5 events.",
    ],
    [
      "kn059-jp-disc-trae",
      "kn059All",
      "treatment-discontinuation",
      "kn059Single",
      "In the KEYNOTE-059 cohort 1 Japanese safety subgroup (34 patients), treatment-related adverse events led to discontinuation in 2 of 34 patients (6%) on pembrolizumab monotherapy.",
    ],
    [
      "kn061-jp-os-cps1",
      "kn061Cps1",
      "overall-survival",
      "kn061Sub",
      "In the KEYNOTE-061 Japanese PD-L1 CPS 1 or higher subgroup (65 patients with advanced gastric or gastro-oesophageal junction cancer), the overall survival hazard ratio for pembrolizumab versus paclitaxel was 0.67 (95% CI 0.39 to 1.15; medians 12 versus 10 months).",
    ],
    [
      "kn061-jp-os-cps10",
      "kn061Cps10",
      "overall-survival",
      "kn061Sub",
      "In the KEYNOTE-061 Japanese PD-L1 CPS 10 or higher subgroup with advanced gastric or gastro-oesophageal junction cancer, the overall survival hazard ratio for pembrolizumab versus paclitaxel was 2.06 (95% CI 0.63 to 6.78; medians 10 versus 18 months).",
    ],
    [
      "kn061-jp-pfs-cps1",
      "kn061Cps1",
      "progression-free-survival",
      "kn061Sub",
      "In the KEYNOTE-061 Japanese PD-L1 CPS 1 or higher subgroup (65 patients with advanced gastric or gastro-oesophageal junction cancer), the progression-free survival hazard ratio for pembrolizumab versus paclitaxel was 1.21 (95% CI 0.69 to 2.13; medians 2 versus 4 months).",
    ],
    [
      "kn061-jp-orr-cps1",
      "kn061Cps1",
      "objective-response",
      "kn061Sub",
      "In the KEYNOTE-061 Japanese PD-L1 CPS 1 or higher subgroup, objective response rate was 7% (2 of 27) with pembrolizumab versus 18% (7 of 38) with paclitaxel.",
    ],
    [
      "kn061-jp-trae-g3",
      "kn061Safety",
      "adverse-event",
      "kn061Sub",
      "In the KEYNOTE-061 Japanese safety subgroup, grade 3 to 5 treatment-related adverse events occurred in 2 of 47 patients (4%) with pembrolizumab versus 22 of 50 (44%) with paclitaxel.",
    ],
    [
      "kn061-jp-disc-trae",
      "kn061Safety",
      "treatment-discontinuation",
      "kn061Sub",
      "In the KEYNOTE-061 Japanese safety subgroup, treatment-related adverse events led to discontinuation in 0 of 47 patients (0%) with pembrolizumab versus 3 of 50 (6%) with paclitaxel.",
    ],
    [
      "kn062-jp-os-cps1",
      "kn062Cps1",
      "overall-survival",
      "kn062Sub",
      "In the KEYNOTE-062 Japanese PD-L1 CPS 1 or higher subgroup (70 patients with untreated advanced gastric or gastro-oesophageal junction cancer), the overall survival hazard ratio for pembrolizumab monotherapy versus chemotherapy was 0.76 (95% CI 0.43 to 1.33; medians 20 versus 18 months).",
    ],
    [
      "kn062-jp-os-cps10",
      "kn062Cps10",
      "overall-survival",
      "kn062Sub",
      "In the KEYNOTE-062 Japanese PD-L1 CPS 10 or higher subgroup with untreated advanced gastric or gastro-oesophageal junction cancer, the overall survival hazard ratio for pembrolizumab monotherapy versus chemotherapy was 0.63 (95% CI 0.25 to 1.60; median not reached versus 17 months).",
    ],
    [
      "kn062-jp-pfs-cps1",
      "kn062Cps1",
      "progression-free-survival",
      "kn062Sub",
      "In the KEYNOTE-062 Japanese PD-L1 CPS 1 or higher subgroup (70 patients with untreated advanced gastric or gastro-oesophageal junction cancer), the progression-free survival hazard ratio for pembrolizumab monotherapy versus chemotherapy was 1.03 (95% CI 0.61 to 1.74; medians 6 versus 7 months).",
    ],
    [
      "kn062-jp-pfs-cps10",
      "kn062Cps10",
      "progression-free-survival",
      "kn062Sub",
      "In the KEYNOTE-062 Japanese PD-L1 CPS 10 or higher subgroup with untreated advanced gastric or gastro-oesophageal junction cancer, the progression-free survival hazard ratio for pembrolizumab monotherapy versus chemotherapy was 0.63 (95% CI 0.27 to 1.48; medians 7 versus 7 months).",
    ],
    [
      "kn062-jp-orr-cps1",
      "kn062Cps1",
      "objective-response",
      "kn062Sub",
      "In the KEYNOTE-062 Japanese PD-L1 CPS 1 or higher subgroup, objective response rate was 29% (11 of 38) with pembrolizumab monotherapy versus 34% (11 of 32) with chemotherapy.",
    ],
    [
      "kn062-jp-orr-cps10",
      "kn062Cps10",
      "objective-response",
      "kn062Sub",
      "In the KEYNOTE-062 Japanese PD-L1 CPS ten or higher subgroup, objective response rate was 31% (5 of 16) with pembrolizumab monotherapy versus 29% (4 of 14) with chemotherapy.",
    ],
    [
      "kn062-jp-trae-g3",
      "kn062Cps1",
      "adverse-event",
      "kn062Sub",
      "In the KEYNOTE-062 Japanese safety subgroup, grade 3 to 5 treatment-related adverse events occurred in 8 of 38 patients (21%) with pembrolizumab monotherapy versus 19 of 32 (59%) with chemotherapy.",
    ],
    [
      "kn062-jp-disc-trae",
      "kn062Cps1",
      "treatment-discontinuation",
      "kn062Sub",
      "In the KEYNOTE-062 Japanese safety subgroup, treatment-related adverse events led to discontinuation in 2 of 38 patients (5%) with pembrolizumab monotherapy versus 9 of 32 (28%) with chemotherapy.",
    ],
  ],
});
