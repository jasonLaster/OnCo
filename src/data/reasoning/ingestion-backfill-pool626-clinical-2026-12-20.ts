import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool626-clinical-2026-12-20.json";
import {
  DEFAULT_RULES,
  definePool,
  type PoolDesign,
  type PoolRules,
  type SliceAdditions,
} from "./ingestion-pool";

const mpnHighRisk: Situation = {
  cancer: "myeloproliferative-neoplasms",
};

const pvHighRiskNaive: Situation = {
  cancer: "polycythaemia-vera",
  pvRisk: ["high"],
  pvHydroxyurea: ["naive"],
};

const etHighRisk: Situation = {
  cancer: "essential-thrombocythaemia",
};

const egfrNsclcMixedLine: Situation = {
  cancer: "nsclc",
  clinicalStage: ["III", "IV"],
  phase: ["metastatic-first-line", "metastatic-later-line"],
  driverAlteration: ["egfr-sensitizing"],
};

const designs = {
  mpdrcAll: {
    slice: "mpn-treatment",
    population: mpnHighRisk,
    intervention: [{ kind: "strategy", id: "pegylated-interferon-alfa-2a" }],
    comparator: ["hydroxyurea"],
    comparatorKind: "active",
  },
  mpdrcPv: {
    slice: "mpn-treatment",
    population: pvHighRiskNaive,
    intervention: [{ kind: "strategy", id: "pegylated-interferon-alfa-2a" }],
    comparator: ["hydroxyurea"],
    comparatorKind: "active",
  },
  mpdrcEt: {
    slice: "mpn-treatment",
    population: etHighRisk,
    intervention: [{ kind: "strategy", id: "pegylated-interferon-alfa-2a" }],
    comparator: ["hydroxyurea"],
    comparatorKind: "active",
  },
  afatOverall: {
    slice: "metastatic-nsclc",
    population: egfrNsclcMixedLine,
    intervention: ["afatinib"],
    comparator: [],
    comparatorKind: "none",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  mpdrcPrimary:
    "Enrolment in MPD-RC-112 stopped early after the manufacturer halted pegylated interferon alfa-2a access, leaving a wide confidence interval around the twelve-month complete response difference.",
  mpdrcSecondary:
    "MPD-RC-112 did not meet its primary twelve-month complete response endpoint and stopped enrolment early; secondary, disease-stratum, and later-timepoint analyses were not adjusted for multiplicity and later cohorts were reduced by study closure.",
  mpdrcSafety:
    "MPD-RC-112 was open-label and stopped early due to drug supply closure; some patients in the hydroxyurea arm withdrew before starting treatment.",
  afatSingleArm:
    "NCT01953913 was an open-label, single-arm phase 3b study with investigator-assessed progression and mixed lines of therapy, including patients with prior chemotherapy and uncommon EGFR mutations.",
  afatSubgroup:
    "Post hoc subgroup analysis from the open-label, single-arm NCT01953913 phase 3b study with investigator-assessed progression and no randomised comparator.",
  afatPostBaseline:
    "Post hoc, post-baseline subgroup comparison (dose reduction during the first 6 months of treatment) from a single-arm phase 3b study, which is susceptible to immortal-time bias and confounding.",
} as const;

const additions = {
  "mpn-treatment": {
    cohorts: [
      {
        id: "p626-mpdrc-itt",
        trial: "mpd-rc-112",
        description: "MPD-RC 112 intention-to-treat population: 168 treatment-naive adults with high-risk PV (87) or ET (81) randomised to hydroxyurea (86) or pegylated interferon alfa-2a (82)",
        n: 168,
      },
      {
        id: "p626-mpdrc-pv",
        trial: "mpd-rc-112",
        description: "MPD-RC 112 polycythaemia vera stratum: 87 patients (hydroxyurea 44, pegylated interferon alfa-2a 43)",
        containedIn: "p626-mpdrc-itt",
        n: 87,
      },
      {
        id: "p626-mpdrc-et",
        trial: "mpd-rc-112",
        description: "MPD-RC 112 essential thrombocythaemia stratum: 81 patients (hydroxyurea 42, pegylated interferon alfa-2a 39)",
        containedIn: "p626-mpdrc-itt",
        n: 81,
      },
      {
        id: "p626-mpdrc-24m",
        trial: "mpd-rc-112",
        description: "MPD-RC 112 24-month evaluable ITT cohort (enrolled before June 2015): 106 patients (hydroxyurea 54, pegylated interferon alfa-2a 52)",
        containedIn: "p626-mpdrc-itt",
        n: 106,
      },
      {
        id: "p626-mpdrc-36m",
        trial: "mpd-rc-112",
        description: "MPD-RC 112 36-month evaluable ITT cohort (enrolled before June 2014): 57 patients (hydroxyurea 30, pegylated interferon alfa-2a 27)",
        containedIn: "p626-mpdrc-24m",
        n: 57,
      },
      {
        id: "p626-mpdrc-safety",
        trial: "mpd-rc-112",
        description: "MPD-RC 112 safety population assessed for adverse events: 162 patients (hydroxyurea 80, pegylated interferon alfa-2a 82)",
        containedIn: "p626-mpdrc-itt",
        n: 162,
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-nsclc": {
    cohorts: [
      {
        id: "p626-afat-overall",
        trial: "nct01953913-afatinib-nsclc",
        description: "NCT01953913 overall treated population: 541 EGFR TKI-naive Asian adults with locally advanced or metastatic EGFR-mutated NSCLC treated with afatinib",
        n: 541,
      },
      {
        id: "p626-afat-china",
        trial: "nct01953913-afatinib-nsclc",
        description: "NCT01953913 China subgroup: 412 EGFR TKI-naive adults enrolled at 12 sites in China treated with afatinib",
        containedIn: "p626-afat-overall",
        n: 412,
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const rules: PoolRules = {
  ...DEFAULT_RULES,
  applicability() {
    return {};
  },
  kind(r, c) {
    if (c.endpoint === "adverse-event" || c.endpoint === "treatment-discontinuation") return "safety";
    if (c.design.comparatorKind === "none") return "rate";
    if (r.cohort === "p626-mpdrc-pv" || r.cohort === "p626-mpdrc-et" || r.cohort === "p626-mpdrc-24m" || r.cohort === "p626-mpdrc-36m") {
      return "rate";
    }
    return "effect";
  },
  inference(r, c) {
    if (c.design.comparatorKind === "none") return "single-arm";
    if (r.cohort === "p626-mpdrc-pv" || r.cohort === "p626-mpdrc-et" || r.cohort === "p626-mpdrc-24m" || r.cohort === "p626-mpdrc-36m") {
      return "randomized-subgroup";
    }
    return "randomized-comparison";
  },
  uncontrolled: {
    when(_r, c) {
      return c.design.comparatorKind === "none";
    },
    note: "Single-arm phase 3b study without a concurrent randomised comparator.",
  },
};

export const pool626 = definePool({
  pool: 626,
  prefix: "p626-",
  results: batch,
  designs,
  limits,
  additions,
  rules,
  readings: [
    // MPD-RC 112 (PMID 35007321)
    [
      "mpdrc-cr-12m",
      "mpdrcAll",
      "complete-response",
      "mpdrcPrimary",
      "In MPD-RC-112, 12-month intention-to-treat complete response in high-risk polycythaemia vera and essential thrombocythaemia was 35% (29 of 82) with pegylated interferon alfa-2a versus 37% (32 of 86) with hydroxyurea (difference -2%, 95% CI -16% to 13%; p = 0.80).",
    ],
    [
      "mpdrc-cr-12m-et",
      "mpdrcEt",
      "complete-response",
      "mpdrcSecondary",
      "In the essential thrombocythaemia stratum of MPD-RC-112, twelve-month complete response was 44% (17 of 39) with pegylated interferon alfa-2a and 45% (19 of 42) with hydroxyurea.",
    ],
    [
      "mpdrc-cr-12m-pv",
      "mpdrcPv",
      "complete-response",
      "mpdrcSecondary",
      "In the polycythaemia vera stratum of MPD-RC-112, twelve-month complete response was 28% (12 of 43) with pegylated interferon alfa-2a and 30% (13 of 44) with hydroxyurea.",
    ],
    [
      "mpdrc-orr-12m",
      "mpdrcAll",
      "objective-response",
      "mpdrcSecondary",
      "In MPD-RC-112, 12-month overall clinicohematologic response in high-risk polycythaemia vera and essential thrombocythaemia was 78% (64 of 82) with pegylated interferon alfa-2a versus 70% (60 of 86) with hydroxyurea (difference 8%, 95% CI -5% to 21%; p = 0.22).",
    ],
    [
      "mpdrc-cr-24m",
      "mpdrcAll",
      "complete-response",
      "mpdrcSecondary",
      "In the 24-month evaluable cohort of MPD-RC-112 (n = 106), complete response was 29% (15 of 52) with pegylated interferon alfa-2a versus 20% (11 of 54) with hydroxyurea (difference 9%, 95% CI -9% to 26%).",
    ],
    [
      "mpdrc-orr-24m",
      "mpdrcAll",
      "objective-response",
      "mpdrcSecondary",
      "In the 24-month evaluable cohort of MPD-RC-112 (n = 106), overall response was 60% (31 of 52) with pegylated interferon alfa-2a versus 41% (22 of 54) with hydroxyurea (difference 19%, 95% CI 1% to 37%; p = 0.045).",
    ],
    [
      "mpdrc-cr-36m",
      "mpdrcAll",
      "complete-response",
      "mpdrcSecondary",
      "In the 36-month evaluable cohort of MPD-RC-112 (n = 57), complete response was 33% (9 of 27) with pegylated interferon alfa-2a versus 17% (5 of 30) with hydroxyurea (difference 17%, 95% CI -8% to 40%).",
    ],
    [
      "mpdrc-orr-36m",
      "mpdrcAll",
      "objective-response",
      "mpdrcSecondary",
      "In the 36-month evaluable cohort of MPD-RC-112 (n = 57), overall response was 59% (16 of 27) with pegylated interferon alfa-2a versus 47% (14 of 30) with hydroxyurea (difference 13%, 95% CI -15% to 38%; p = 0.34).",
    ],
    [
      "mpdrc-ae-g34",
      "mpdrcAll",
      "adverse-event",
      "mpdrcSafety",
      "In MPD-RC-112, grade 3 or higher adverse events of any attribution occurred in 46% (38 of 82) of patients assessed with pegylated interferon alfa-2a versus 28% (22 of 80) with hydroxyurea (p = 0.01).",
    ],
    [
      "mpdrc-discont-ae",
      "mpdrcAll",
      "treatment-discontinuation",
      "mpdrcSafety",
      "In MPD-RC-112, treatment discontinuation due to adverse events occurred in 15% (12 of 82) with pegylated interferon alfa-2a versus 11% (9 of 86) with hydroxyurea.",
    ],

    // Afatinib Phase IIIb NSCLC (PMID 35020119)
    [
      "afat-sae-overall",
      "afatOverall",
      "adverse-event",
      "afatSingleArm",
      "In the NCT01953913 phase 3b study of afatinib in TKI-naive Asian patients with locally advanced or metastatic EGFR-mutated NSCLC, serious adverse events occurred in 30.3% (164 of 541) of treated patients.",
    ],
    [
      "afat-trae-overall",
      "afatOverall",
      "adverse-event",
      "afatSingleArm",
      "In the NCT01953913 phase 3b study of afatinib in TKI-naive Asian patients with EGFR-mutated NSCLC (n = 541), treatment-related adverse events of any grade occurred in 97.6% of patients.",
    ],
    [
      "afat-discont-ae-overall",
      "afatOverall",
      "treatment-discontinuation",
      "afatSingleArm",
      "In the NCT01953913 phase 3b study of afatinib in TKI-naive Asian patients with EGFR-mutated NSCLC, all-cause adverse events led to treatment discontinuation in 8.7% (47 of 541) of patients.",
    ],
    [
      "afat-discont-trae-overall",
      "afatOverall",
      "treatment-discontinuation",
      "afatSingleArm",
      "In the NCT01953913 phase 3b study of afatinib in TKI-naive Asian patients with EGFR-mutated NSCLC, treatment-related adverse events led to discontinuation in 3.1% (17 of 541) of patients.",
    ],
    [
      "afat-sae-china",
      "afatOverall",
      "adverse-event",
      "afatSubgroup",
      "In the China subgroup of the NCT01953913 phase 3b afatinib study in EGFR-mutated NSCLC, serious adverse events occurred in 25.2% (104 of 412) of patients.",
    ],
    [
      "afat-discont-trae-china",
      "afatOverall",
      "treatment-discontinuation",
      "afatSubgroup",
      "In the China subgroup of the NCT01953913 phase 3b afatinib study in EGFR-mutated NSCLC, drug-related adverse events led to discontinuation in 2.7% (11 of 412) of patients.",
    ],
    [
      "afat-pfs-overall",
      "afatOverall",
      "progression-free-survival",
      "afatSingleArm",
      "In the NCT01953913 phase 3b study of afatinib in TKI-naive Asian patients with locally advanced or metastatic EGFR-mutated NSCLC (n = 541; 416 events), median investigator-assessed progression-free survival was 12.1 months (95% CI 11.0 to 13.6).",
    ],
    [
      "afat-orr-overall",
      "afatOverall",
      "objective-response",
      "afatSingleArm",
      "In the NCT01953913 phase 3b study of afatinib in TKI-naive Asian patients with EGFR-mutated NSCLC (n = 541), investigator-assessed objective response rate was 59.1% (95% CI 54.9 to 63.3).",
    ],
    [
      "afat-pfs-china",
      "afatOverall",
      "progression-free-survival",
      "afatSubgroup",
      "In the China subgroup of the NCT01953913 phase 3b afatinib study in EGFR-mutated NSCLC (n = 412; 310 events), median investigator-assessed progression-free survival was 11.4 months (95% CI 10.9 to 13.7).",
    ],
    [
      "afat-pfs-egfr-subgroups",
      "afatOverall",
      "progression-free-survival",
      "afatSubgroup",
      "In post hoc subgroup analysis of the NCT01953913 afatinib study in EGFR-mutated NSCLC, median progression-free survival was 12.68 months (95% CI 11.10 to 13.83; n = 477) with common EGFR mutations versus 9.06 months (95% CI 5.58 to 12.94; n = 64) with uncommon mutations only.",
    ],
    [
      "afat-pfs-brain-overall",
      "afatOverall",
      "progression-free-survival",
      "afatSubgroup",
      "In post hoc subgroup analysis of the NCT01953913 afatinib study in EGFR-mutated NSCLC, median progression-free survival was 10.08 months (95% CI 8.31 to 12.05; n = 103) with baseline brain metastases versus 12.94 months (95% CI 11.30 to 14.09; n = 438) without.",
    ],
    [
      "afat-pfs-china-brain-hr",
      "afatOverall",
      "progression-free-survival",
      "afatSubgroup",
      "In the China subgroup of NCT01953913 (n = 412), baseline brain metastases (n = 84) were associated with shorter progression-free survival on afatinib compared with no brain metastases (9.2 versus 12.9 months; hazard ratio 1.45, 95% CI 1.10 to 1.90; p = 0.0075).",
    ],
    [
      "afat-pfs-china-dose-hr",
      "afatOverall",
      "progression-free-survival",
      "afatPostBaseline",
      "In a post hoc China subgroup analysis of NCT01953913 (n = 412), patients without afatinib dose reduction in the first 6 months had shorter progression-free survival than the 66 patients with dose reduction (11.1 versus 13.9 months; hazard ratio 1.46, 95% CI 1.04 to 2.04; p = 0.0275).",
    ],
  ],
});
