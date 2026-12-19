import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool562-trials-2026-12-19.json";
import { DEFAULT_RULES, definePool, descriptiveAnalysis, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const KN394_POP = {
  cancer: "hcc",
  phase: ["metastatic-later-line"],
  childPugh: ["a"],
  performanceStatus: ["0-1"],
} as const satisfies Situation;

const CM651_ALL_POP = {
  cancer: "recurrent-metastatic-hnscc",
  phase: ["metastatic-first-line"],
  hnsccPlatinumStatus: ["not-refractory"],
} as const satisfies Situation;

const CM651_CPS20_POP = {
  cancer: "recurrent-metastatic-hnscc",
  phase: ["metastatic-first-line"],
  hnsccCps: ["20-or-more"],
  hnsccPlatinumStatus: ["not-refractory"],
} as const satisfies Situation;

const CM651_CPS1_POP = {
  cancer: "recurrent-metastatic-hnscc",
  phase: ["metastatic-first-line"],
  hnsccCps: ["1-to-9", "10-to-19", "20-or-more"],
  hnsccPlatinumStatus: ["not-refractory"],
} as const satisfies Situation;

const APACT_POP = {
  cancer: "pancreatic",
  phase: ["adjuvant-after-primary-surgery"],
  performanceStatus: ["0-1"],
} as const satisfies Situation;

const HAIC_POP = {
  cancer: "hcc",
  phase: ["adjuvant-after-primary-surgery"],
  hccSetting: ["high-risk-after-resection"],
  performanceStatus: ["0-1", "2"],
} as const satisfies Situation;

const extremeComparator = ["cetuximab", "cisplatin", "carboplatin", "fluorouracil"] as const;

const designs = {
  kn394: {
    slice: "hcc-treatment",
    population: KN394_POP,
    intervention: ["pembrolizumab"],
    comparator: [],
    comparatorKind: "placebo",
    regimen: "Pembrolizumab every three weeks plus best supportive care versus placebo plus best supportive care",
  },
  cm651All: {
    slice: "hnscc-treatment",
    population: CM651_ALL_POP,
    intervention: ["nivolumab", "ipilimumab"],
    comparator: [...extremeComparator],
    comparatorKind: "active",
    regimen: "First-line nivolumab plus ipilimumab versus EXTREME (cetuximab plus platinum and fluorouracil, then cetuximab maintenance)",
  },
  cm651Cps20: {
    slice: "hnscc-treatment",
    population: CM651_CPS20_POP,
    intervention: ["nivolumab", "ipilimumab"],
    comparator: [...extremeComparator],
    comparatorKind: "active",
    regimen: "First-line nivolumab plus ipilimumab versus EXTREME in PD-L1 CPS 20 or higher",
  },
  cm651Cps1: {
    slice: "hnscc-treatment",
    population: CM651_CPS1_POP,
    intervention: ["nivolumab", "ipilimumab"],
    comparator: [...extremeComparator],
    comparatorKind: "active",
    regimen: "First-line nivolumab plus ipilimumab versus EXTREME in PD-L1 CPS 1 or higher",
  },
  apact: {
    slice: "pancreatic-first",
    population: APACT_POP,
    intervention: ["gemcitabine-nab-paclitaxel"],
    comparator: ["gemcitabine"],
    comparatorKind: "active",
    regimen: "Adjuvant nab-paclitaxel plus gemcitabine versus gemcitabine alone after pancreatic ductal adenocarcinoma resection",
  },
  haicVsObs: {
    slice: "hcc-treatment",
    population: HAIC_POP,
    intervention: [{ kind: "strategy", id: "adjuvant-folfox-haic" }],
    comparator: [{ kind: "observation", id: "active-surveillance" }],
    comparatorKind: "observation",
    regimen: "Postoperative adjuvant FOLFOX hepatic arterial infusion chemotherapy versus routine follow-up",
  },
  haicSingleArm: {
    slice: "hcc-treatment",
    population: HAIC_POP,
    intervention: [{ kind: "strategy", id: "adjuvant-folfox-haic" }],
    comparator: [],
    comparatorKind: "none",
    regimen: "Postoperative adjuvant FOLFOX hepatic arterial infusion chemotherapy (treated safety set)",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "hcc-treatment": {
    bindings: [],
    claims: [],
    defeaters: [],
    cohorts: [
      {
        id: "p562-kn394-itt",
        trial: "keynote-394",
        n: 453,
        description: "KEYNOTE-394 intention-to-treat population: patients from Asia with previously treated advanced hepatocellular carcinoma (300 pembrolizumab plus best supportive care, 153 placebo plus best supportive care)",
      },
      {
        id: "p562-kn394-safety",
        trial: "keynote-394",
        n: 452,
        containedIn: "p562-kn394-itt",
        description: "KEYNOTE-394 safety population receiving at least one dose (299 pembrolizumab plus best supportive care, 153 placebo plus best supportive care)",
      },
      {
        id: "p562-kn394-responders",
        trial: "keynote-394",
        n: 43,
        containedIn: "p562-kn394-itt",
        description: "KEYNOTE-394 confirmed responders at final analysis (41 pembrolizumab, 2 placebo)",
      },
      {
        id: "p562-haic-itt",
        trial: "nct03192618-folfox-haic-mvi-hcc",
        n: 315,
        description: "NCT03192618 intention-to-treat population: Chinese patients with resected hepatocellular carcinoma and microvascular invasion (157 adjuvant FOLFOX-HAIC, 158 routine follow-up)",
      },
      {
        id: "p562-haic-pp",
        trial: "nct03192618-folfox-haic-mvi-hcc",
        containedIn: "p562-haic-itt",
        description: "NCT03192618 per-protocol population after excluding 14 treatment and 15 control patients from the intention-to-treat set",
      },
      {
        id: "p562-haic-safety",
        trial: "nct03192618-folfox-haic-mvi-hcc",
        n: 148,
        containedIn: "p562-haic-itt",
        description: "NCT03192618 safety population receiving at least one cycle of adjuvant FOLFOX-HAIC",
      },
    ],
  },
  "hnscc-treatment": {
    bindings: [],
    claims: [],
    defeaters: [],
    cohorts: [
      {
        id: "p562-cm651-all",
        trial: "checkmate-651",
        n: 947,
        description: "CheckMate 651 all randomly assigned patients with previously untreated recurrent or metastatic head and neck squamous cell carcinoma (472 nivolumab plus ipilimumab, 475 EXTREME)",
      },
      {
        id: "p562-cm651-cps20",
        trial: "checkmate-651",
        n: 363,
        containedIn: "p562-cm651-all",
        description: "CheckMate 651 co-primary PD-L1 CPS >= 20 population (Dako 28-8 pharmDx)",
      },
      {
        id: "p562-cm651-cps1",
        trial: "checkmate-651",
        containedIn: "p562-cm651-all",
        description: "CheckMate 651 PD-L1 CPS >= 1 population (Dako 28-8 pharmDx)",
      },
      {
        id: "p562-cm651-safety",
        trial: "checkmate-651",
        n: 909,
        containedIn: "p562-cm651-all",
        description: "CheckMate 651 all treated patients receiving at least one dose (468 nivolumab plus ipilimumab, 441 EXTREME)",
      },
    ],
  },
  "pancreatic-first": {
    bindings: [],
    claims: [],
    defeaters: [],
    cohorts: [
      {
        id: "p562-apact-itt",
        trial: "apact",
        n: 866,
        description: "APACT intention-to-treat population: patients with resected pancreatic ductal adenocarcinoma (432 nab-paclitaxel plus gemcitabine, 434 gemcitabine)",
      },
      {
        id: "p562-apact-safety",
        trial: "apact",
        containedIn: "p562-apact-itt",
        description: "APACT treated safety population (primary data cutoff December 31, 2018)",
      },
    ],
  },
} as const satisfies SliceAdditions;

const limits = {
  kn394Eff:
    "KEYNOTE-394 enrolled exclusively patients from Asia with predominantly hepatitis B virus-related hepatocellular carcinoma after sorafenib or oxaliplatin-based chemotherapy, changed its analysis stratification factors during enrolment without an original-strata sensitivity analysis, predated first-line immunotherapy standards, and allowed post-study PD-1 or PD-L1 therapy in both arms.",
  kn394PostHoc:
    "Post hoc unstratified sensitivity analysis without multiplicity adjustment; KEYNOTE-394 enrolled exclusively patients from Asia with predominantly hepatitis B virus-related hepatocellular carcinoma after sorafenib or oxaliplatin-based chemotherapy.",
  kn394Safe:
    "Safety was assessed in treated patients from Asia in KEYNOTE-394 with longer treatment duration in the pembrolizumab arm.",
  cm651PrimAll:
    "CheckMate 651 missed both co-primary overall survival endpoints in this open-label trial; in people whose tumours had little or no PD-L1, the paper's subgroup figure shows shorter survival with the two immunotherapy drugs than with chemotherapy plus cetuximab; subsequent immunotherapy was much more frequent in the EXTREME arm, and the body text does not state the survival time origin.",
  cm651PrimCps20:
    "CheckMate 651 missed both co-primary overall survival endpoints; in this open-label trial the high PD-L1 cohort was smaller than the planned event target, the trial split its significance threshold between two endpoints, so the printed p value did not reach it, subsequent immunotherapy was common in the EXTREME arm, and the body text does not state the survival time origin.",
  cm651Sec:
    "CheckMate 651 missed both co-primary overall survival endpoints, so secondary and exploratory efficacy estimates are descriptive without formal superiority confirmation; in people whose tumours had little or no PD-L1, the paper's subgroup figure shows shorter survival with the two immunotherapy drugs than with chemotherapy plus cetuximab; the trial was open-label and the body text does not state the survival time origin.",
  cm651Pro:
    "CheckMate 651 missed both co-primary overall survival endpoints, so this patient-reported result is descriptive. The trial was open-label, which can affect how people answer symptom questions.",
  cm651PostHocAdj:
    "CheckMate 651 missed both co-primary overall survival endpoints; this post hoc analysis adjusts for post-randomisation subsequent immunotherapy, making it an observational comparison without multiplicity control.",
  cm651Safe:
    "Safety in open-label CheckMate 651 describes treatment-related harms in treated patients and does not represent a survival benefit; both co-primary overall survival endpoints were missed.",
  apactPrim:
    "Open-label trial with no central pathology review for resection margin status; patients starting subsequent therapy after investigator-called recurrence were censored in the independent review, contributing to higher independent-review censoring.",
  apactDesc:
    "APACT missed its primary endpoint of independently assessed disease-free survival, so this secondary or sensitivity estimate is descriptive without multiplicity adjustment; the trial was open-label without central pathology review, and final overall survival had not yet been reached.",
  apactSafe:
    "Open-label safety comparison at the primary cutoff in treated patients; APACT missed its primary endpoint of independently assessed disease-free survival.",
  haicItt:
    "Open-label trial conducted exclusively at five centres in China using sequentially numbered, opaque, sealed envelopes without central interactive randomisation; microvascular invasion grade was not a stratification factor, five patients in the treatment arm had recurrence found on pre-infusion hepatic arteriography while controls had no routine arteriography, and overall survival follow-up remains immature with no demonstrated survival benefit.",
  haicPp:
    "Secondary per-protocol analysis excluding patients after randomisation in an open-label five-centre Chinese trial using sealed-envelope allocation; some per-protocol patients did not complete both planned cycles, and overall survival showed no statistically significant difference.",
  haicSafe:
    "Open-label five-centre Chinese trial; detailed hepatic arterial infusion adverse-event tables are in the unavailable online Data Supplement.",
} as const;

const POST_RAND_OBS_IDS = new Set(["36473143-os-hr-all-adj-subsequent-io", "36473143-os-hr-cps20-adj-subsequent-io"]);

export const pool562 = definePool({
  pool: 562,
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    ...DEFAULT_RULES,
    kind: (r, c) => {
      if (r.endpointType === "safety") return "safety";
      if (c.design.comparatorKind === "none") return "rate";
      if (POST_RAND_OBS_IDS.has(r.id)) return "rate";
      return descriptiveAnalysis(r) ? "rate" : "effect";
    },
    inference: (r, c) => {
      if (c.design.comparatorKind === "none") return "single-arm";
      if (POST_RAND_OBS_IDS.has(r.id)) return "observational-comparison";
      if ("subgroup" in r && r.subgroup) return "randomized-subgroup";
      return DEFAULT_RULES.inference(r, c);
    },
    applicability: (r, c) => ({ ...DEFAULT_RULES.applicability(r, c) }),
    uncontrolled: {
      when: (_r, c) => c.design.comparatorKind === "none",
      note: "Single-arm safety summary of patients who received adjuvant hepatic arterial infusion chemotherapy, with no concurrent control arm.",
    },
  },
  readings: [
    // --- KEYNOTE-394 (PMID 36455168) ---
    [
      "36455168-os-hr-final",
      "kn394",
      "overall-survival",
      "kn394Eff",
      "In KEYNOTE-394 (Qin and colleagues) for Asian patients with previously treated advanced hepatocellular carcinoma (n = 453), second-line pembrolizumab plus best supportive care prolonged overall survival versus placebo plus best supportive care at final analysis (hazard ratio 0.79, 95% CI 0.63 to 0.99; one-sided P = 0.0180 against the prespecified one-sided significance threshold of 0.0193).",
    ],
    [
      "36455168-os-median-final",
      "kn394",
      "overall-survival",
      "kn394Eff",
      "In KEYNOTE-394 (Qin and colleagues) for Asian patients with previously treated advanced hepatocellular carcinoma (n = 453), median overall survival at final analysis was 14.6 months (95% CI 12.6 to 18.0) with pembrolizumab plus best supportive care (n = 300) versus 13.0 months (95% CI 10.5 to 15.1) with placebo plus best supportive care (n = 153).",
    ],
    [
      "36455168-os-hr-unstratified-posthoc",
      "kn394",
      "overall-survival",
      "kn394PostHoc",
      "In a post hoc unstratified sensitivity analysis of KEYNOTE-394 (Qin and colleagues) in Asian patients with previously treated advanced hepatocellular carcinoma (n = 453), the overall survival hazard ratio for pembrolizumab versus placebo was 0.79 (95% CI 0.63 to 0.98; nominal one-sided P = 0.0156).",
    ],
    [
      "36455168-os-12m-final",
      "kn394",
      "overall-survival",
      "kn394Eff",
      "In KEYNOTE-394 (Qin and colleagues) for Asian patients with previously treated advanced hepatocellular carcinoma (n = 453), estimated 12-month overall survival was 57.0% (95% CI 51.2 to 62.4) with pembrolizumab plus best supportive care (n = 300) versus 52.9% (95% CI 44.7 to 60.5) with placebo plus best supportive care (n = 153).",
    ],
    [
      "36455168-os-24m-final",
      "kn394",
      "overall-survival",
      "kn394Eff",
      "In KEYNOTE-394 (Qin and colleagues) for Asian patients with previously treated advanced hepatocellular carcinoma (n = 453), estimated 24-month overall survival was 34.3% (95% CI 28.8 to 39.8) with pembrolizumab plus best supportive care (n = 300) versus 24.9% (95% CI 18.3 to 32.1) with placebo plus best supportive care (n = 153).",
    ],
    [
      "36455168-os-36m-final",
      "kn394",
      "overall-survival",
      "kn394Eff",
      "In KEYNOTE-394 (Qin and colleagues) for Asian patients with previously treated advanced hepatocellular carcinoma (n = 453), estimated 36-month overall survival was 23.4% (95% CI 18.0 to 29.3) with pembrolizumab plus best supportive care (n = 300) versus 11.0% (95% CI 5.9 to 17.9) with placebo plus best supportive care (n = 153).",
    ],
    [
      "36455168-pfs-median-ia2",
      "kn394",
      "progression-free-survival",
      "kn394Eff",
      "In KEYNOTE-394 (Qin and colleagues) at the second interim analysis (n = 453), median blinded central-review progression-free survival was 2.6 months (95% CI 1.5 to 2.8) with pembrolizumab plus best supportive care (n = 300) versus 2.3 months (95% CI 1.4 to 2.8) with placebo plus best supportive care (n = 153).",
    ],
    [
      "36455168-pfs-12m-ia2",
      "kn394",
      "progression-free-survival",
      "kn394Eff",
      "In KEYNOTE-394 (Qin and colleagues) at the second interim analysis (n = 453), estimated 12-month progression-free survival was 15.9% (95% CI 11.6 to 20.9) with pembrolizumab plus best supportive care (n = 300) versus 1.4% (95% CI 0.1 to 6.4) with placebo plus best supportive care (n = 153).",
    ],
    [
      "36455168-pfs-18m-ia2",
      "kn394",
      "progression-free-survival",
      "kn394Eff",
      "In KEYNOTE-394 (Qin and colleagues) at the second interim analysis (n = 453), estimated 18-month progression-free survival was 11.8% (95% CI 7.8 to 16.7) with pembrolizumab plus best supportive care (n = 300) versus 0% with placebo plus best supportive care (n = 153).",
    ],
    [
      "36455168-pfs-hr-final",
      "kn394",
      "progression-free-survival",
      "kn394Eff",
      "In KEYNOTE-394 (Qin and colleagues; n = 453), blinded central-review progression-free survival was formally tested at the second interim analysis (hazard ratio 0.74, 95% CI 0.60 to 0.92; one-sided P = 0.0032 against threshold 0.0134) and maintained at final analysis (hazard ratio 0.74, 95% CI 0.59 to 0.92) for pembrolizumab plus best supportive care versus placebo.",
    ],
    [
      "36455168-pfs-24m-final",
      "kn394",
      "progression-free-survival",
      "kn394Eff",
      "In KEYNOTE-394 (Qin and colleagues) at final analysis (n = 453), estimated 24-month progression-free survival was 11.2% (95% CI 7.6 to 15.6) with pembrolizumab plus best supportive care (n = 300) versus 0% with placebo plus best supportive care (n = 153).",
    ],
    [
      "36455168-orr-final",
      "kn394",
      "objective-response",
      "kn394Eff",
      "In KEYNOTE-394 (Qin and colleagues; n = 453), confirmed objective response rate was formally tested at the second interim analysis (12.7% versus 1.3%, difference 11.4%, one-sided P < 0.0001 against threshold 0.0091) and reached 13.7% (95% CI 10.0 to 18.1) versus 1.3% (95% CI 0.2 to 4.6; difference 12.3%, 95% CI 7.5 to 17.1) at final analysis for pembrolizumab plus best supportive care versus placebo.",
    ],
    [
      "36455168-cr-final",
      "kn394",
      "complete-response",
      "kn394Eff",
      "In KEYNOTE-394 (Qin and colleagues) at final analysis (n = 453), confirmed complete responses occurred in 9 of 300 patients with pembrolizumab plus best supportive care versus 1 of 153 with placebo plus best supportive care.",
    ],
    [
      "36455168-ae-any",
      "kn394",
      "adverse-event",
      "kn394Safe",
      "In KEYNOTE-394 (Qin and colleagues) for Asian patients with previously treated advanced hepatocellular carcinoma, any-cause adverse events occurred in 283 of 299 treated patients (94.6%) with pembrolizumab plus best supportive care versus 147 of 153 (96.1%) with placebo plus best supportive care.",
    ],
    [
      "36455168-ae-discont",
      "kn394",
      "treatment-discontinuation",
      "kn394Safe",
      "In KEYNOTE-394 (Qin and colleagues) for Asian patients with previously treated advanced hepatocellular carcinoma, any-cause adverse events led to discontinuation in 38 of 299 treated patients (12.7%) with pembrolizumab plus best supportive care versus 12 of 153 (7.8%) with placebo plus best supportive care.",
    ],
    [
      "36455168-ae-grade5",
      "kn394",
      "adverse-event",
      "kn394Safe",
      "In KEYNOTE-394 (Qin and colleagues) for Asian patients with previously treated advanced hepatocellular carcinoma, any-cause adverse events led to death in 10 of 299 treated patients (3.3%) with pembrolizumab plus best supportive care versus 2 of 153 (1.3%) with placebo plus best supportive care.",
    ],
    [
      "36455168-trae-any",
      "kn394",
      "adverse-event",
      "kn394Safe",
      "In KEYNOTE-394 (Qin and colleagues) for Asian patients with previously treated advanced hepatocellular carcinoma, treatment-related adverse events occurred in 66.9% of 299 treated patients with pembrolizumab plus best supportive care versus 76 of 153 (49.7%) with placebo plus best supportive care.",
    ],
    [
      "36455168-trae-grade3",
      "kn394",
      "adverse-event",
      "kn394Safe",
      "In KEYNOTE-394 (Qin and colleagues) for Asian patients with previously treated advanced hepatocellular carcinoma, grade 3 treatment-related adverse events occurred in 12.0% of 299 treated patients with pembrolizumab plus best supportive care versus 5.9% of 153 with placebo plus best supportive care.",
    ],
    [
      "36455168-trae-grade4",
      "kn394",
      "adverse-event",
      "kn394Safe",
      "In KEYNOTE-394 (Qin and colleagues) for Asian patients with previously treated advanced hepatocellular carcinoma, grade 4 treatment-related adverse events occurred in 1.3% of 299 treated patients with pembrolizumab plus best supportive care versus 0% of 153 with placebo plus best supportive care.",
    ],
    [
      "36455168-trae-grade5",
      "kn394",
      "adverse-event",
      "kn394Safe",
      "In KEYNOTE-394 (Qin and colleagues) for Asian patients with previously treated advanced hepatocellular carcinoma, investigator-attributed grade 5 treatment-related adverse events occurred in 3 of 299 treated patients with pembrolizumab plus best supportive care versus 0 of 153 with placebo plus best supportive care.",
    ],
    [
      "36455168-trae-discont",
      "kn394",
      "treatment-discontinuation",
      "kn394Safe",
      "In KEYNOTE-394 (Qin and colleagues) for Asian patients with previously treated advanced hepatocellular carcinoma, treatment-related adverse events led to discontinuation in 12 of 299 treated patients (4.0%) with pembrolizumab plus best supportive care versus 1 of 153 (0.7%) with placebo plus best supportive care.",
    ],
    [
      "36455168-imae-any",
      "kn394",
      "adverse-event",
      "kn394Safe",
      "In KEYNOTE-394 (Qin and colleagues) for Asian patients with previously treated advanced hepatocellular carcinoma, sponsor-defined all-cause immune-mediated adverse events and infusion reactions occurred in 54 of 299 treated patients (18.1%) with pembrolizumab plus best supportive care versus 16 of 153 (10.5%) with placebo plus best supportive care.",
    ],

    // --- CheckMate 651 (PMID 36473143) ---
    [
      "36473143-os-hr-all",
      "cm651All",
      "overall-survival",
      "cm651PrimAll",
      "In CheckMate 651 (Haddad and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma (n = 947), nivolumab plus ipilimumab missed its co-primary overall survival endpoint versus EXTREME in all randomly assigned patients (hazard ratio 0.95, 97.9% CI 0.80 to 1.13; P = 0.4951; interval crosses no effect).",
    ],
    [
      "36473143-os-median-all",
      "cm651All",
      "overall-survival",
      "cm651PrimAll",
      "In CheckMate 651 (Haddad and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma (n = 947), where both primary endpoints were missed, median overall survival was 13.9 months (95% CI 12.1 to 15.8) with nivolumab plus ipilimumab (n = 472) versus 13.5 months (95% CI 12.6 to 15.2) with EXTREME (n = 475).",
    ],
    [
      "36473143-os-hr-cps20",
      "cm651Cps20",
      "overall-survival",
      "cm651PrimCps20",
      "In CheckMate 651 (Haddad and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma with PD-L1 CPS 20 or higher (n = 363), nivolumab plus ipilimumab missed its co-primary overall survival endpoint versus EXTREME (hazard ratio 0.78, 97.51% CI 0.59 to 1.03; P = 0.0469; not statistically significant because parallel testing used two-sided alpha 0.025 with O'Brien-Fleming spending and the adjusted 97.51% CI crosses no effect).",
    ],
    [
      "36473143-os-median-cps20",
      "cm651Cps20",
      "overall-survival",
      "cm651PrimCps20",
      "In CheckMate 651 (Haddad and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma with PD-L1 CPS 20 or higher (n = 363), where both primary endpoints were missed, median overall survival was 17.6 months (95% CI 13.8 to 22.0) with nivolumab plus ipilimumab versus 14.6 months (95% CI 12.3 to 16.0) with EXTREME.",
    ],
    [
      "36473143-os-hr-cps1",
      "cm651Cps1",
      "overall-survival",
      "cm651Sec",
      "In CheckMate 651 (Haddad and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma with PD-L1 CPS 1 or higher, the overall survival hazard ratio for nivolumab plus ipilimumab versus EXTREME was 0.82 (95% CI 0.69 to 0.97); this endpoint could not be formally tested under the hierarchy because both primary endpoints were missed.",
    ],
    [
      "36473143-os-median-cps1",
      "cm651Cps1",
      "overall-survival",
      "cm651Sec",
      "In CheckMate 651 (Haddad and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma with PD-L1 CPS 1 or higher, where both primary endpoints were missed and formal testing was not performed, median overall survival was 15.7 months (95% CI 13.7 to 18.8) with nivolumab plus ipilimumab versus 13.2 months (95% CI 11.1 to 14.6) with EXTREME.",
    ],
    [
      "36473143-os-hr-all-adj-subsequent-io",
      "cm651All",
      "overall-survival",
      "cm651PostHocAdj",
      "In CheckMate 651 (Haddad and colleagues), where both primary endpoints were missed, a post hoc analysis adjusting all randomly assigned patients (n = 947) for subsequent immunotherapy estimated an overall survival hazard ratio of 0.80 (95% CI 0.68 to 0.92) for nivolumab plus ipilimumab versus EXTREME.",
    ],
    [
      "36473143-os-hr-cps20-adj-subsequent-io",
      "cm651Cps20",
      "overall-survival",
      "cm651PostHocAdj",
      "In CheckMate 651 (Haddad and colleagues), where both primary endpoints were missed, a post hoc analysis adjusting the PD-L1 CPS 20 or higher population (n = 363) for subsequent immunotherapy estimated an overall survival hazard ratio of 0.71 (95% CI 0.55 to 0.91) for nivolumab plus ipilimumab versus EXTREME.",
    ],
    [
      "36473143-pfs-hr-all",
      "cm651All",
      "progression-free-survival",
      "cm651Sec",
      "In CheckMate 651 (Haddad and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma (n = 947), where both primary overall survival endpoints were missed, the blinded central-review progression-free survival hazard ratio for nivolumab plus ipilimumab versus EXTREME was 1.41 (95% CI 1.21 to 1.65).",
    ],
    [
      "36473143-pfs-median-all",
      "cm651All",
      "progression-free-survival",
      "cm651Sec",
      "In CheckMate 651 (Haddad and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma (n = 947), where both primary overall survival endpoints were missed, median blinded central-review progression-free survival was 3.3 months (95% CI 2.8 to 4.2) with nivolumab plus ipilimumab (n = 472) versus 6.7 months (95% CI 5.8 to 7.0) with EXTREME (n = 475).",
    ],
    [
      "36473143-pfs-hr-cps20",
      "cm651Cps20",
      "progression-free-survival",
      "cm651Sec",
      "In CheckMate 651 (Haddad and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma with PD-L1 CPS 20 or higher (n = 363), where both primary overall survival endpoints were missed, the blinded central-review progression-free survival hazard ratio for nivolumab plus ipilimumab versus EXTREME was 1.02 (95% CI 0.78 to 1.33; crosses no effect).",
    ],
    [
      "36473143-pfs-median-cps20",
      "cm651Cps20",
      "progression-free-survival",
      "cm651Sec",
      "In CheckMate 651 (Haddad and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma with PD-L1 CPS 20 or higher (n = 363), where both primary overall survival endpoints were missed, median blinded central-review progression-free survival was 5.4 months (95% CI 3.1 to 6.9) with nivolumab plus ipilimumab versus 7.0 months (95% CI 5.6 to 8.7) with EXTREME.",
    ],
    [
      "36473143-pfs-2yr-cps20",
      "cm651Cps20",
      "progression-free-survival",
      "cm651Sec",
      "In CheckMate 651 (Haddad and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma with PD-L1 CPS 20 or higher (n = 363), where both primary overall survival endpoints were missed, 2-year progression-free survival was 26% with nivolumab plus ipilimumab versus 16% with EXTREME.",
    ],
    [
      "36473143-pfs-hr-cps1",
      "cm651Cps1",
      "progression-free-survival",
      "cm651Sec",
      "In CheckMate 651 (Haddad and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma with PD-L1 CPS 1 or higher, where both primary overall survival endpoints were missed, the exploratory progression-free survival hazard ratio for nivolumab plus ipilimumab versus EXTREME was 1.23 (95% CI 1.03 to 1.47).",
    ],
    [
      "36473143-orr-all",
      "cm651All",
      "objective-response",
      "cm651Sec",
      "In CheckMate 651 (Haddad and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma (n = 947), where both primary overall survival endpoints were missed, blinded central-review objective response rate was 24.2% (95% CI 20.4 to 28.3) with nivolumab plus ipilimumab (n = 472) versus 36.8% (95% CI 32.5 to 41.4) with EXTREME (n = 475).",
    ],
    [
      "36473143-cr-all",
      "cm651All",
      "complete-response",
      "cm651Sec",
      "In CheckMate 651 (Haddad and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma (n = 947), where both primary overall survival endpoints were missed, blinded central-review complete response rate was 7.2% with nivolumab plus ipilimumab (n = 472) versus 4.6% with EXTREME (n = 475).",
    ],
    [
      "36473143-orr-cps20",
      "cm651Cps20",
      "objective-response",
      "cm651Sec",
      "In CheckMate 651 (Haddad and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma with PD-L1 CPS 20 or higher (n = 363), where both primary overall survival endpoints were missed, blinded central-review objective response rate was 34.1% (95% CI 27.3 to 41.4) with nivolumab plus ipilimumab versus 36.0% (95% CI 28.9 to 43.5) with EXTREME.",
    ],
    [
      "36473143-cr-cps20",
      "cm651Cps20",
      "complete-response",
      "cm651Sec",
      "In CheckMate 651 (Haddad and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma with PD-L1 CPS 20 or higher (n = 363), where both primary overall survival endpoints were missed, blinded central-review complete response rate was 12.4% with nivolumab plus ipilimumab versus 7.3% with EXTREME.",
    ],
    [
      "36473143-pro-fhnsi10-ttsd-cps20",
      "cm651Cps20",
      "quality-of-life",
      "cm651Pro",
      "In CheckMate 651 (Haddad and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma with PD-L1 CPS 20 or higher, where both primary overall survival endpoints were missed, exploratory median time to FHNSI-10 symptom deterioration was 16.7 months with nivolumab plus ipilimumab versus 7.6 months with EXTREME.",
    ],
    [
      "36473143-trae-any",
      "cm651All",
      "adverse-event",
      "cm651Safe",
      "In CheckMate 651 (Haddad and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma, any-grade treatment-related adverse events occurred in 72.2% of 468 treated patients with nivolumab plus ipilimumab versus 97.5% of 441 with EXTREME.",
    ],
    [
      "36473143-trae-grade3-4",
      "cm651All",
      "adverse-event",
      "cm651Safe",
      "In CheckMate 651 (Haddad and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma, grade 3 or 4 treatment-related adverse events occurred in 28.2% of 468 treated patients with nivolumab plus ipilimumab versus 70.7% of 441 with EXTREME.",
    ],
    [
      "36473143-trae-discont-any",
      "cm651All",
      "treatment-discontinuation",
      "cm651Safe",
      "In CheckMate 651 (Haddad and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma, any-grade treatment-related adverse events led to discontinuation of any regimen component in 12.4% of 468 treated patients with nivolumab plus ipilimumab versus 12.9% of 441 with EXTREME.",
    ],
    [
      "36473143-trae-serious-grade3-4",
      "cm651All",
      "adverse-event",
      "cm651Safe",
      "In CheckMate 651 (Haddad and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma, grade 3 or 4 serious treatment-related adverse events occurred in 12.2% of 468 treated patients with nivolumab plus ipilimumab versus 23.8% of 441 with EXTREME.",
    ],
    [
      "36473143-trae-deaths",
      "cm651All",
      "adverse-event",
      "cm651Safe",
      "In CheckMate 651 (Haddad and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma, treatment-related deaths occurred in 1.3% of 468 treated patients with nivolumab plus ipilimumab versus 1.8% of 441 with EXTREME.",
    ],

    // --- APACT (PMID 36521097) ---
    [
      "36521097-dfs-indep-hr",
      "apact",
      "disease-free-survival",
      "apactPrim",
      "In APACT (Tempero and colleagues) for resected pancreatic ductal adenocarcinoma (n = 866), adjuvant nab-paclitaxel plus gemcitabine missed its primary endpoint of independently assessed disease-free survival versus gemcitabine alone (439 events; hazard ratio 0.88, 95% CI 0.729 to 1.063; P = 0.18; crosses no effect).",
    ],
    [
      "36521097-dfs-indep-median",
      "apact",
      "disease-free-survival",
      "apactPrim",
      "In APACT (Tempero and colleagues) for resected pancreatic ductal adenocarcinoma (n = 866), where the primary endpoint was not met, median independently assessed disease-free survival was 19.4 months (95% CI 16.62 to 21.91) with nab-paclitaxel plus gemcitabine (n = 432) versus 18.8 months (95% CI 13.83 to 20.30) with gemcitabine alone (n = 434).",
    ],
    [
      "36521097-dfs-inv-hr",
      "apact",
      "disease-free-survival",
      "apactDesc",
      "In APACT (Tempero and colleagues) for resected pancreatic ductal adenocarcinoma (n = 866), where the primary endpoint of independently assessed disease-free survival was missed, the prespecified sensitivity analysis of investigator-assessed disease-free survival estimated a hazard ratio of 0.82 (95% CI 0.694 to 0.965; descriptive P = 0.02; 571 events) for nab-paclitaxel plus gemcitabine versus gemcitabine.",
    ],
    [
      "36521097-dfs-inv-median",
      "apact",
      "disease-free-survival",
      "apactDesc",
      "In APACT (Tempero and colleagues) for resected pancreatic ductal adenocarcinoma (n = 866), where the primary endpoint of independently assessed disease-free survival was missed, median investigator-assessed disease-free survival was 16.6 months (95% CI 14.55 to 19.29) with nab-paclitaxel plus gemcitabine (n = 432) versus 13.7 months (95% CI 11.24 to 16.00) with gemcitabine (n = 434).",
    ],
    [
      "36521097-os-hr-5yr",
      "apact",
      "overall-survival",
      "apactDesc",
      "In APACT (Tempero and colleagues) for resected pancreatic ductal adenocarcinoma (n = 866), where the primary endpoint of independently assessed disease-free survival was missed, descriptive 5-year follow-up overall survival (555 events, 88% mature, cutoff April 9, 2021) estimated a hazard ratio of 0.80 (95% CI 0.678 to 0.947; descriptive P = 0.0091) for nab-paclitaxel plus gemcitabine versus gemcitabine.",
    ],
    [
      "36521097-os-median-5yr",
      "apact",
      "overall-survival",
      "apactDesc",
      "In APACT (Tempero and colleagues) for resected pancreatic ductal adenocarcinoma (n = 866), where the primary endpoint of independently assessed disease-free survival was missed, descriptive 5-year follow-up median overall survival (555 events, 88% mature) was 41.8 months with nab-paclitaxel plus gemcitabine (n = 432) versus 37.7 months with gemcitabine (n = 434).",
    ],
    [
      "36521097-os-5yr-rate",
      "apact",
      "overall-survival",
      "apactDesc",
      "In APACT (Tempero and colleagues) for resected pancreatic ductal adenocarcinoma (n = 866), where the primary endpoint of independently assessed disease-free survival was missed, descriptive 5-year overall survival rate estimates at the 5-year cutoff (88% mature) were 38% with nab-paclitaxel plus gemcitabine (n = 432) versus 31% with gemcitabine (n = 434).",
    ],
    [
      "36521097-teae-grade3plus",
      "apact",
      "adverse-event",
      "apactSafe",
      "In APACT (Tempero and colleagues) for resected pancreatic ductal adenocarcinoma, grade 3 or higher treatment-emergent adverse events occurred in 86% of treated patients with nab-paclitaxel plus gemcitabine versus 68% with gemcitabine alone.",
    ],
    [
      "36521097-teae-serious",
      "apact",
      "adverse-event",
      "apactSafe",
      "In APACT (Tempero and colleagues) for resected pancreatic ductal adenocarcinoma, at least one serious treatment-emergent adverse event occurred in 41% of treated patients with nab-paclitaxel plus gemcitabine versus 23% with gemcitabine alone.",
    ],
    [
      "36521097-teae-discont",
      "apact",
      "treatment-discontinuation",
      "apactSafe",
      "In APACT (Tempero and colleagues) for resected pancreatic ductal adenocarcinoma, treatment-emergent adverse events led to discontinuation of nab-paclitaxel in 27% and gemcitabine in 17% of the combination arm versus 10% in the gemcitabine arm.",
    ],
    [
      "36521097-teae-deaths",
      "apact",
      "adverse-event",
      "apactSafe",
      "In APACT (Tempero and colleagues) for resected pancreatic ductal adenocarcinoma, 2 patients died from treatment-emergent adverse events in the nab-paclitaxel plus gemcitabine arm and 2 died in the gemcitabine arm.",
    ],
    [
      "36521097-teae-neuropathy-grade3plus",
      "apact",
      "adverse-event",
      "apactSafe",
      "In APACT (Tempero and colleagues) for resected pancreatic ductal adenocarcinoma, grade 3 or higher treatment-emergent peripheral neuropathy occurred in 15% of treated patients with nab-paclitaxel plus gemcitabine versus 0% with gemcitabine alone.",
    ],
    [
      "36521097-teae-neutropenia-grade3plus",
      "apact",
      "adverse-event",
      "apactSafe",
      "In APACT (Tempero and colleagues) for resected pancreatic ductal adenocarcinoma, grade 3 or higher treatment-emergent neutropenia occurred in 49% of treated patients with nab-paclitaxel plus gemcitabine versus 43% with gemcitabine alone.",
    ],

    // --- Adjuvant FOLFOX-HAIC in HCC with MVI (PMID 36525610, NCT03192618) ---
    [
      "36525610-dfs-hr-itt",
      "haicVsObs",
      "disease-free-survival",
      "haicItt",
      "In NCT03192618 (Li and colleagues) for resected hepatocellular carcinoma with microvascular invasion (n = 315), postoperative adjuvant FOLFOX hepatic arterial infusion chemotherapy prolonged intention-to-treat disease-free survival versus routine follow-up (hazard ratio 0.59, 95% CI 0.43 to 0.81; P = 0.001).",
    ],
    [
      "36525610-dfs-median-itt",
      "haicVsObs",
      "disease-free-survival",
      "haicItt",
      "In NCT03192618 (Li and colleagues) for resected hepatocellular carcinoma with microvascular invasion (n = 315), intention-to-treat median disease-free survival was 20.3 months (95% CI 10.4 to 30.3) with adjuvant FOLFOX hepatic arterial infusion chemotherapy (n = 157) versus 10.0 months (95% CI 6.8 to 13.2) with routine follow-up (n = 158).",
    ],
    [
      "36525610-dfs-1yr-itt",
      "haicVsObs",
      "disease-free-survival",
      "haicItt",
      "In NCT03192618 (Li and colleagues) for resected hepatocellular carcinoma with microvascular invasion (n = 315), intention-to-treat 1-year disease-free survival was 62.2% (95% CI 54.2 to 71.3) with adjuvant FOLFOX hepatic arterial infusion chemotherapy (n = 157) versus 47.2% (95% CI 39.2 to 56.7) with routine follow-up (n = 158).",
    ],
    [
      "36525610-dfs-2yr-itt",
      "haicVsObs",
      "disease-free-survival",
      "haicItt",
      "In NCT03192618 (Li and colleagues) for resected hepatocellular carcinoma with microvascular invasion (n = 315), intention-to-treat 2-year disease-free survival was 46.8% (95% CI 38.0 to 57.6) with adjuvant FOLFOX hepatic arterial infusion chemotherapy (n = 157) versus 30.1% (95% CI 22.1 to 41.0) with routine follow-up (n = 158).",
    ],
    [
      "36525610-dfs-3yr-itt",
      "haicVsObs",
      "disease-free-survival",
      "haicItt",
      "In NCT03192618 (Li and colleagues) for resected hepatocellular carcinoma with microvascular invasion (n = 315), intention-to-treat 3-year disease-free survival was 41.1% (95% CI 31.8 to 53.0) with adjuvant FOLFOX hepatic arterial infusion chemotherapy (n = 157) versus 22.6% (95% CI 14.8 to 34.5) with routine follow-up (n = 158).",
    ],
    [
      "36525610-os-hr-itt",
      "haicVsObs",
      "overall-survival",
      "haicItt",
      "In NCT03192618 (Li and colleagues) for resected hepatocellular carcinoma with microvascular invasion (n = 315; 47 deaths), there was no clear difference in overall survival between adjuvant FOLFOX hepatic arterial infusion chemotherapy and routine follow-up (hazard ratio 0.64, 95% CI 0.36 to 1.14; P = 0.130; crosses no effect).",
    ],
    [
      "36525610-os-1yr-itt",
      "haicVsObs",
      "overall-survival",
      "haicItt",
      "In NCT03192618 (Li and colleagues) for resected hepatocellular carcinoma with microvascular invasion (n = 315), where overall survival showed no clear difference, intention-to-treat 1-year overall survival was 93.8% (95% CI 89.8 to 98.1) with adjuvant FOLFOX hepatic arterial infusion chemotherapy (n = 157) versus 92.0% (95% CI 87.6 to 96.7) with routine follow-up (n = 158).",
    ],
    [
      "36525610-os-2yr-itt",
      "haicVsObs",
      "overall-survival",
      "haicItt",
      "In NCT03192618 (Li and colleagues) for resected hepatocellular carcinoma with microvascular invasion (n = 315), where overall survival showed no clear difference, intention-to-treat 2-year overall survival was 86.4% (95% CI 80.0 to 93.2) with adjuvant FOLFOX hepatic arterial infusion chemotherapy (n = 157) versus 86.0% (95% CI 79.9 to 92.6) with routine follow-up (n = 158).",
    ],
    [
      "36525610-os-3yr-itt",
      "haicVsObs",
      "overall-survival",
      "haicItt",
      "In NCT03192618 (Li and colleagues) for resected hepatocellular carcinoma with microvascular invasion (n = 315), where overall survival showed no clear difference, intention-to-treat 3-year overall survival was 80.4% (95% CI 71.9 to 89.9) with adjuvant FOLFOX hepatic arterial infusion chemotherapy (n = 157) versus 74.9% (95% CI 65.5 to 85.7) with routine follow-up (n = 158).",
    ],
    [
      "36525610-dfs-hr-pp",
      "haicVsObs",
      "disease-free-survival",
      "haicPp",
      "In the secondary per-protocol analysis of NCT03192618 (Li and colleagues) for resected hepatocellular carcinoma with microvascular invasion, the disease-free survival hazard ratio for adjuvant FOLFOX hepatic arterial infusion chemotherapy versus routine follow-up was 0.52 (95% CI 0.38 to 0.72; P < 0.001).",
    ],
    [
      "36525610-dfs-median-pp",
      "haicVsObs",
      "disease-free-survival",
      "haicPp",
      "In the secondary per-protocol analysis of NCT03192618 (Li and colleagues) for resected hepatocellular carcinoma with microvascular invasion, median disease-free survival was 19.3 months (95% CI 12.2 to 26.4) with adjuvant FOLFOX hepatic arterial infusion chemotherapy versus 8.9 months (95% CI 5.9 to 11.8) with routine follow-up.",
    ],
    [
      "36525610-os-hr-pp",
      "haicVsObs",
      "overall-survival",
      "haicPp",
      "In the secondary per-protocol analysis of NCT03192618 (Li and colleagues) for resected hepatocellular carcinoma with microvascular invasion (44 deaths), there was no clear difference in overall survival between adjuvant FOLFOX hepatic arterial infusion chemotherapy and routine follow-up (hazard ratio 0.57, 95% CI 0.31 to 1.04; P = 0.067; crosses no effect).",
    ],
    [
      "36525610-ae-operation-grade1",
      "haicVsObs",
      "adverse-event",
      "haicSafe",
      "In NCT03192618 (Li and colleagues) for resected hepatocellular carcinoma with microvascular invasion (n = 315), grade 1 operation-related adverse events occurred in 110 of 157 patients (70.1%) in the adjuvant FOLFOX hepatic arterial infusion group versus 117 of 158 (74.1%) in the routine follow-up group (overall operation-related adverse events P = 0.597).",
    ],
    [
      "36525610-ae-haic-grade0-1",
      "haicSingleArm",
      "adverse-event",
      "haicSafe",
      "In NCT03192618 (Li and colleagues) among 148 patients who received at least one cycle of adjuvant FOLFOX hepatic arterial infusion chemotherapy, 124 (83.8%) experienced grade 0 to 1 adverse events associated with hepatic arterial infusion.",
    ],
    [
      "36525610-ae-haic-deaths",
      "haicSingleArm",
      "adverse-event",
      "haicSafe",
      "In NCT03192618 (Li and colleagues) among 148 patients who received at least one cycle of adjuvant FOLFOX hepatic arterial infusion chemotherapy, 0 deaths due to hepatic arterial infusion chemotherapy or surgery occurred.",
    ],
  ],
});
