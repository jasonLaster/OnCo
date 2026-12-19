import type { Situation } from "@/lib/reasoning/situation";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import { definePool, descriptiveAnalysis, type PoolDesign, type PoolRow, type SliceAdditions } from "./ingestion-pool";
import batch from "../paper-results-fulltext-pool545-trials-2026-12-19.json";

const checkedOn = "2026-12-19";

const leapUrl = "https://pmc.ncbi.nlm.nih.gov/articles/PMC11328923/";
const palomaUrl = "https://pmc.ncbi.nlm.nih.gov/articles/PMC11215206/";

const leapPop: Situation = {
  cancer: "colorectal",
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
  mismatchRepair: ["proficient"],
};

const primaPop: Situation = {
  cancer: "ovarian",
  clinicalStage: ["III", "IV"],
  ovarianGrade: ["high-grade"],
  platinumResponse: ["complete-or-partial"],
};
const primaHrdPop: Situation = { ...primaPop, hrdStatus: ["hrd-positive"] };
const primaHrpPop: Situation = { ...primaPop, hrdStatus: ["hrd-negative"] };

const kn590Pop: Situation = {
  cancer: "esophageal",
  phase: ["metastatic-first-line"],
  resectability: ["locally-advanced", "metastatic"],
};
const kn590EsccPop: Situation = { ...kn590Pop, oesophagealHistology: ["squamous"] };
const kn590Cps10Pop: Situation = { ...kn590Pop, oesophagealCps: ["10-or-more"] };
const kn590EsccCps10Pop: Situation = { ...kn590Pop, oesophagealHistology: ["squamous"], oesophagealCps: ["10-or-more"] };

const pal2Her2ZeroPop: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line"],
  menopausalStatus: ["postmenopausal"],
  her2LowStatus: ["her2-zero"],
};
const pal2Her2LowPop: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line"],
  menopausalStatus: ["postmenopausal"],
  her2LowStatus: ["her2-low"],
};
const pal3Her2ZeroPop: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
  her2LowStatus: ["her2-zero"],
};
const pal3Her2LowPop: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
  her2LowStatus: ["her2-low"],
};

const pal2Pop: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line"],
  menopausalStatus: ["postmenopausal"],
};
const pal3Pop: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
};

const leapInt: InterventionItem[] = ["lenvatinib", "pembrolizumab"];
const leapComp: InterventionItem[] = [{ kind: "strategy", id: "investigator-choice-regorafenib-or-trifluridine-tipiracil" }];

const primaInt: InterventionItem[] = ["niraparib"];
const primaComp: InterventionItem[] = [{ kind: "strategy", id: "placebo" }];

const kn590Int: InterventionItem[] = ["pembrolizumab", "cisplatin", "fluorouracil"];
const kn590Comp: InterventionItem[] = ["cisplatin", "fluorouracil"];

const pal2Int: InterventionItem[] = ["palbociclib", "letrozole"];
const pal2Comp: InterventionItem[] = ["letrozole"];

const pal3Int: InterventionItem[] = ["palbociclib", "fulvestrant"];
const pal3Comp: InterventionItem[] = ["fulvestrant"];

const designs = {
  leapItt: {
    slice: "metastatic-colorectal",
    population: leapPop,
    intervention: [...leapInt],
    comparator: [...leapComp],
    comparatorKind: "active",
    regimen: "lenvatinib plus pembrolizumab versus investigator's choice of regorafenib or trifluridine/tipiracil",
  },
  primaAge: {
    slice: "ovarian-maintenance",
    population: primaPop,
    intervention: [...primaInt],
    comparator: [...primaComp],
    comparatorKind: "placebo",
    regimen: "niraparib first-line maintenance versus placebo",
  },
  primaHrd: {
    slice: "ovarian-maintenance",
    population: primaHrdPop,
    intervention: [...primaInt],
    comparator: [...primaComp],
    comparatorKind: "placebo",
    regimen: "niraparib first-line maintenance versus placebo",
  },
  primaHrp: {
    slice: "ovarian-maintenance",
    population: primaHrpPop,
    intervention: [...primaInt],
    comparator: [...primaComp],
    comparatorKind: "placebo",
    regimen: "niraparib first-line maintenance versus placebo",
  },
  primaNiraparibOnly: {
    slice: "ovarian-maintenance",
    population: primaPop,
    intervention: [...primaInt],
    comparator: [],
    comparatorKind: "none",
    regimen: "niraparib first-line maintenance (within-arm comparison by age or starting dose)",
  },
  primaProgHrd: {
    slice: "ovarian-maintenance",
    population: primaPop,
    intervention: [{ kind: "observation", id: "hrd-positive" }],
    comparator: [{ kind: "observation", id: "hr-proficient-or-not-determined" }],
    comparatorKind: "observation",
    regimen: "multivariable Cox model within niraparib arm",
  },
  primaProgCr: {
    slice: "ovarian-maintenance",
    population: primaPop,
    intervention: [{ kind: "observation", id: "complete-response-to-first-line-platinum" }],
    comparator: [{ kind: "observation", id: "partial-response-to-first-line-platinum" }],
    comparatorKind: "observation",
    regimen: "multivariable Cox model within niraparib arm",
  },
  kn590All: {
    slice: "oesophageal-treatment",
    population: kn590Pop,
    intervention: [...kn590Int],
    comparator: [...kn590Comp],
    comparatorKind: "placebo",
    regimen: "pembrolizumab plus cisplatin and fluorouracil versus placebo plus cisplatin and fluorouracil",
  },
  kn590Escc: {
    slice: "oesophageal-treatment",
    population: kn590EsccPop,
    intervention: [...kn590Int],
    comparator: [...kn590Comp],
    comparatorKind: "placebo",
    regimen: "pembrolizumab plus cisplatin and fluorouracil versus placebo plus cisplatin and fluorouracil",
  },
  kn590Cps10: {
    slice: "oesophageal-treatment",
    population: kn590Cps10Pop,
    intervention: [...kn590Int],
    comparator: [...kn590Comp],
    comparatorKind: "placebo",
    regimen: "pembrolizumab plus cisplatin and fluorouracil versus placebo plus cisplatin and fluorouracil",
  },
  kn590EsccCps10: {
    slice: "oesophageal-treatment",
    population: kn590EsccCps10Pop,
    intervention: [...kn590Int],
    comparator: [...kn590Comp],
    comparatorKind: "placebo",
    regimen: "pembrolizumab plus cisplatin and fluorouracil versus placebo plus cisplatin and fluorouracil",
  },
  pal2All: {
    slice: "metastatic-hrpos",
    population: pal2Pop,
    intervention: [...pal2Int],
    comparator: [...pal2Comp],
    comparatorKind: "placebo",
    regimen: "palbociclib plus letrozole versus placebo plus letrozole",
  },
  pal3All: {
    slice: "metastatic-hrpos",
    population: pal3Pop,
    intervention: [...pal3Int],
    comparator: [...pal3Comp],
    comparatorKind: "placebo",
    regimen: "palbociclib plus fulvestrant versus placebo plus fulvestrant",
  },
  pal2Her2Zero: {
    slice: "metastatic-hrpos",
    population: pal2Her2ZeroPop,
    intervention: [...pal2Int],
    comparator: [...pal2Comp],
    comparatorKind: "placebo",
    regimen: "palbociclib plus letrozole versus placebo plus letrozole",
  },
  pal2Her2Low: {
    slice: "metastatic-hrpos",
    population: pal2Her2LowPop,
    intervention: [...pal2Int],
    comparator: [...pal2Comp],
    comparatorKind: "placebo",
    regimen: "palbociclib plus letrozole versus placebo plus letrozole",
  },
  pal3Her2Zero: {
    slice: "metastatic-hrpos",
    population: pal3Her2ZeroPop,
    intervention: [...pal3Int],
    comparator: [...pal3Comp],
    comparatorKind: "placebo",
    regimen: "palbociclib plus fulvestrant versus placebo plus fulvestrant",
  },
  pal3Her2Low: {
    slice: "metastatic-hrpos",
    population: pal3Her2LowPop,
    intervention: [...pal3Int],
    comparator: [...pal3Comp],
    comparatorKind: "placebo",
    regimen: "palbociclib plus fulvestrant versus placebo plus fulvestrant",
  },
} as const satisfies Record<string, PoolDesign>;

type DesignKey = keyof typeof designs;

const limits = {
  leapOs:
    "Open-label phase three trial; the primary overall survival difference did not cross the prespecified superiority boundary, and subsequent anticancer therapy was more frequent in the standard-of-care arm. The trial had no lenvatinib-alone or pembrolizumab-alone arm.",
  leapSubgroup:
    "Exploratory prespecified subgroup analysis from an open-label trial whose primary overall survival test was negative; not powered or adjusted for multiplicity.",
  leapSecondary:
    "Secondary endpoint from an open-label trial that was not formally tested for statistical significance under the prespecified multiplicity hierarchy after the primary overall survival null hypothesis was not rejected.",
  leapSafety:
    "Descriptive safety summary in the open-label as-treated population; median treatment exposure was longer with lenvatinib plus pembrolizumab than with standard of care.",
  primaPostHoc:
    "Post hoc age subgroup analysis of the primary PRIMA data cut; not prespecified or powered for age comparisons, older patients were underrepresented relative to real-world incidence, and overall survival is not evaluated here. The analysis did not account for risk factors such as BRCA mutation, which is linked with a younger age at diagnosis.",
  primaSafetyAge:
    "Post hoc safety breakdown by age from PRIMA; older patients had worse baseline performance status, differences in health between the age groups could have contributed, and the comparisons are not formally tested.",
  primaStartingDose:
    "Post hoc within-arm comparison by starting dose (fixed versus individualised after a protocol amendment) without randomisation between dosing schedules, and exact raw counts are shown only in figures.",
  primaProg:
    "Post hoc backward-selection multivariable Cox prognostic model within the niraparib arm only; observational within-arm association without a concurrent control comparison.",
  kn590Hrqol:
    "Prespecified secondary or exploratory health-related quality-of-life analysis without formal hypothesis testing or multiplicity control (all P values are nominal); completion declined over time and the longitudinal model assumes data are missing at random.",
  kn590Ttd:
    "Prespecified secondary time-to-confirmed-deterioration analysis without formal hypothesis testing or multiplicity control; the paper does not print median follow-up duration or an explicit clock origin.",
  kn590Subgroup:
    "Prespecified subgroup health-related quality-of-life analysis without formal hypothesis testing or multiplicity control, and completion declined over time.",
  pal2Subgroup:
    "Post hoc exploratory secondary analysis of PALOMA-2 using local non-centralised HER2 immunohistochemistry without multiplicity adjustment; the HER2-0 subgroup was small with high censoring and the additive interaction test was not statistically significant.",
  pal3Subgroup:
    "Post hoc exploratory secondary analysis of PALOMA-3 using local non-centralised HER2 immunohistochemistry without multiplicity adjustment; PFS censoring was high, multivariable adjustment attenuated the HER2-0 PFS result, and additive interaction tests were not statistically significant.",
  pal2Interaction:
    "Post hoc test in PALOMA-2 with few people in the HER2-0 group and HER2 scored locally. It had little power, so it can neither show nor rule out a different effect by HER2 level.",
  pal3Interaction:
    "Post hoc test in PALOMA-3 with few people in the HER2-0 group and HER2 scored locally. It had little power, so it can neither show nor rule out a different effect by HER2 level.",
  pal3Bicr:
    "Post hoc exploratory secondary analysis restricted to the audited blinded independent central review subset of PALOMA-3 without multiplicity adjustment and with small subgroup event counts.",
  pal3Os:
    "Post hoc exploratory secondary overall survival analysis of PALOMA-3 using local non-centralised HER2 immunohistochemistry without multiplicity adjustment; neither subgroup reached statistical significance and the additive interaction test was null.",
} as const;

type LimitKey = keyof typeof limits;

const isPrognostic = (r: PoolRow) => r.groupBasis === "measured-characteristic" && r.endpointType !== "safety";

const additions: SliceAdditions = {
  "metastatic-colorectal": {
    cohorts: [
      {
        id: "p545-leap017-itt",
        description:
          "LEAP-017 intention-to-treat population of adults with previously treated unresectable pMMR or not MSI-H metastatic colorectal cancer (lenvatinib plus pembrolizumab n = 241, investigator's choice regorafenib or trifluridine/tipiracil n = 239).",
        n: 480,
        trial: "leap-017",
        envelope: {
          ageMin: 18,
          ecogMax: 1,
          cns: "excluded",
          sources: [
            {
              label: "LEAP-017 Methods (PMC11328923)",
              url: leapUrl,
              text: "Eligible patients were age 18 years and older with histologically or cytologically confirmed diagnosis of unresectable and metastatic colorectal adenocarcinoma (stage IV A-C as defined by American Joint Committee on Cancer 2017 classification, 8th edition) that was pMMR or not MSI-H by local testing, with Eastern Cooperative Oncology Group performance status of 0 to 1, and measurable disease per RECIST v1.1 as assessed by the investigator.",
              checkedOn,
            },
            {
              label: "LEAP-017 Methods exclusions (PMC11328923)",
              url: leapUrl,
              text: "Patients with brain metastases; a gastrointestinal condition that may affect study drug absorption; and who received previous treatment with a combination of anti–PD-1, anti–PD-L1, or anti–PD-L2 with anti-VEGF monoclonal antibodies or inhibitors, or had previously received regorafenib or trifluridine/tipiracil, were excluded.",
              checkedOn,
            },
          ],
        },
      },
      {
        id: "p545-leap017-safety",
        description:
          "LEAP-017 as-treated safety population receiving at least one dose of study treatment (lenvatinib plus pembrolizumab n = 238, standard of care n = 235).",
        n: 473,
        containedIn: "p545-leap017-itt",
        trial: "leap-017",
      },
      {
        id: "p545-leap017-asia",
        description: "LEAP-017 prespecified geographic region subgroup of patients enrolled in Asia (77 vs 77 in baseline Table 1).",
        n: 154,
        containedIn: "p545-leap017-itt",
        trial: "leap-017",
      },
      {
        id: "p545-leap017-no-liver-mets",
        description: "LEAP-017 prespecified subgroup without liver metastases at baseline (73 vs 71 in baseline Table 1).",
        n: 144,
        containedIn: "p545-leap017-itt",
        trial: "leap-017",
      },
      {
        id: "p545-leap017-responders",
        description: "LEAP-017 patients achieving a BICR objective response for duration-of-response evaluation (25 vs 4).",
        n: 29,
        containedIn: "p545-leap017-itt",
        trial: "leap-017",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "ovarian-maintenance": {
    cohorts: [
      {
        id: "p545-prima-lt65",
        description: "PRIMA ITT patients aged <65 years at baseline (niraparib n = 297, placebo n = 147).",
        n: 444,
        containedIn: "prima-itt",
        trial: "prima",
      },
      {
        id: "p545-prima-ge65",
        description: "PRIMA ITT patients aged >=65 years at baseline (niraparib n = 190, placebo n = 99).",
        n: 289,
        containedIn: "prima-itt",
        trial: "prima",
      },
      {
        id: "p545-prima-hrd-lt65",
        description: "PRIMA HR-deficient subgroup aged <65 years at baseline (niraparib n = 173, placebo n = 88).",
        n: 261,
        containedIn: "p545-prima-lt65",
        trial: "prima",
      },
      {
        id: "p545-prima-hrd-ge65",
        description: "PRIMA HR-deficient subgroup aged >=65 years at baseline (niraparib n = 74, placebo n = 38).",
        n: 112,
        containedIn: "p545-prima-ge65",
        trial: "prima",
      },
      {
        id: "p545-prima-hrp-lt65",
        description: "PRIMA HR-proficient subgroup aged <65 years at baseline (niraparib n = 88, placebo n = 41).",
        n: 129,
        containedIn: "p545-prima-lt65",
        trial: "prima",
      },
      {
        id: "p545-prima-hrp-ge65",
        description: "PRIMA HR-proficient subgroup aged >=65 years at baseline (niraparib n = 81, placebo n = 39).",
        n: 120,
        containedIn: "p545-prima-ge65",
        trial: "prima",
      },
      {
        id: "p545-prima-safety-lt65",
        description: "PRIMA safety population aged <65 years at baseline (niraparib n = 294, placebo n = 145).",
        n: 439,
        containedIn: "prima-safety",
        trial: "prima",
      },
      {
        id: "p545-prima-safety-ge65",
        description: "PRIMA safety population aged >=65 years at baseline (niraparib n = 190, placebo n = 99).",
        n: 289,
        containedIn: "prima-safety",
        trial: "prima",
      },
      {
        id: "p545-prima-safety-lt75",
        description: "PRIMA safety population aged <75 years at baseline (niraparib n = 430, placebo n = 222; Supplement Table S4).",
        n: 652,
        containedIn: "prima-safety",
        trial: "prima",
      },
      {
        id: "p545-prima-safety-ge75",
        description: "PRIMA safety population aged >=75 years at baseline (niraparib n = 54, placebo n = 22; Supplement Table S4).",
        n: 76,
        containedIn: "prima-safety",
        trial: "prima",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "oesophageal-treatment": {
    cohorts: [
      {
        id: "p545-kn590-hrqol",
        description:
          "KEYNOTE-590 total HRQoL analysis population who received at least one dose of study treatment and completed at least one HRQoL assessment (n = 730 of 749 randomised).",
        n: 730,
        containedIn: "oes-key",
        trial: "keynote-590",
      },
      {
        id: "p545-kn590-hrqol-escc",
        description: "KEYNOTE-590 HRQoL subgroup with oesophageal squamous cell carcinoma (n = 535).",
        n: 535,
        containedIn: "p545-kn590-hrqol",
        trial: "keynote-590",
      },
      {
        id: "p545-kn590-hrqol-cps10",
        description: "KEYNOTE-590 HRQoL subgroup with PD-L1 combined positive score 10 or higher (n = 376).",
        n: 376,
        containedIn: "p545-kn590-hrqol",
        trial: "keynote-590",
      },
      {
        id: "p545-kn590-hrqol-escc-cps10",
        description: "KEYNOTE-590 HRQoL subgroup with oesophageal squamous cell carcinoma and PD-L1 CPS 10 or higher (n = 281).",
        n: 281,
        containedIn: "p545-kn590-hrqol",
        trial: "keynote-590",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-hrpos": {
    cohorts: [
      {
        id: "p545-pal2-her2-0",
        description: "PALOMA-2 HER2-0 (IHC 0) subgroup (palbociclib plus letrozole n = 104, placebo plus letrozole n = 49).",
        n: 153,
        containedIn: "mhrpos-pal2",
        trial: "paloma-2",
      },
      {
        id: "p545-pal2-her2-low",
        description:
          "PALOMA-2 HER2-low-positive (IHC 1+ or IHC 2+/ISH-negative) subgroup (palbociclib plus letrozole n = 340, placebo plus letrozole n = 173).",
        n: 513,
        containedIn: "mhrpos-pal2",
        trial: "paloma-2",
      },
      {
        id: "p545-pal3-her2-eval",
        description:
          "PALOMA-3 HER2-evaluable population of women with HR-positive, HER2-negative metastatic breast cancer after prior endocrine therapy with available HER2 IHC and/or ISH status (n = 520 of 521 randomised).",
        n: 520,
        trial: "paloma-3",
        envelope: {
          sources: [
            {
              label: "PALOMA-2/3 secondary analysis Methods (PMC11215206)",
              url: palomaUrl,
              text: "In the PALOMA-3 trial, 521 women with HR-positive/HER2-negative MBC who had previously received ET were randomised 2:1 to receive either palbociclib (125 mg/day for 3 weeks, followed by 1 week off in a 28-day cycle) plus fulvestrant (500 mg) or placebo plus fulvestrant. … Our analysis included 666 patients from the PALOMA-2 trial and 520 patients from the PALOMA-3 trial, who had available data regarding HER2 immunohistochemistry (IHC) score and/or in situ hybridization (ISH) status (Appendix p 12).",
              checkedOn,
            },
          ],
        },
      },
      {
        id: "p545-pal3-her2-0",
        description: "PALOMA-3 HER2-0 (IHC 0) subgroup (palbociclib plus fulvestrant n = 107, placebo plus fulvestrant n = 46).",
        n: 153,
        containedIn: "p545-pal3-her2-eval",
        trial: "paloma-3",
      },
      {
        id: "p545-pal3-her2-low",
        description:
          "PALOMA-3 HER2-low-positive (IHC 1+ or IHC 2+/ISH-negative) subgroup (palbociclib plus fulvestrant n = 239, placebo plus fulvestrant n = 128).",
        n: 367,
        containedIn: "p545-pal3-her2-eval",
        trial: "paloma-3",
      },
      {
        id: "p545-pal3-bicr",
        description: "PALOMA-3 ~40% BICR-audited progression-free survival subset (211 patients, 58 events).",
        n: 211,
        containedIn: "p545-pal3-her2-eval",
        trial: "paloma-3",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
};

export const pool545 = definePool<DesignKey, LimitKey>({
  pool: 545,
  results: batch,
  designs,
  limits,
  additions,
  rules: {
    kind: (r) => {
      if (r.endpointType === "safety") return "safety";
      if (isPrognostic(r)) return "prognosis";
      if (descriptiveAnalysis(r)) return "rate";
      return "effect";
    },
    inference: (r) => {
      if (r.endpointType === "safety") return "rate-description";
      if (isPrognostic(r)) return "prognostic-association";
      if (r.subgroup || r.kind === "interaction-test") return "randomized-subgroup";
      return "randomized-comparison";
    },
    uncontrolled: {
      when: (_r, c) => c.design.comparatorKind === "none",
      note: "Within-arm descriptive comparison without a randomised concurrent control.",
    },
  },
  readings: [
    // LEAP-017 (PMID 38833658) — 23 readings in metastatic-colorectal (38833658-dor-median left unbound)
    ["38833658-os-hr", "leapItt", "overall-survival", "leapOs",
      "In LEAP-017 for previously treated pMMR or not MSI-H metastatic colorectal cancer (n = 480, 366 deaths, median follow-up 18.6 months), lenvatinib plus pembrolizumab did not significantly improve overall survival over regorafenib or trifluridine/tipiracil (HR 0.83, 95% CI 0.68 to 1.02, crossing no effect; one-sided P = 0.0379 vs boundary 0.0214)."],
    ["38833658-os-median", "leapItt", "overall-survival", "leapOs",
      "In LEAP-017 for previously treated pMMR or not MSI-H metastatic colorectal cancer (n = 480, median follow-up 18.6 months), median overall survival was 9.8 months (95% CI 8.4 to 11.6; n = 241) with lenvatinib plus pembrolizumab versus 9.3 months (95% CI 8.2 to 10.9; n = 239) with standard of care."],
    ["38833658-os-12m", "leapItt", "overall-survival", "leapOs",
      "In LEAP-017 for previously treated pMMR or not MSI-H metastatic colorectal cancer (n = 480), 12-month overall survival was 42.7% (95% CI 36.4 to 48.9; n = 241) with lenvatinib plus pembrolizumab versus 40.3% (95% CI 34.1 to 46.5; n = 239) with standard of care."],
    ["38833658-os-18m", "leapItt", "overall-survival", "leapOs",
      "In LEAP-017 for previously treated pMMR or not MSI-H metastatic colorectal cancer (n = 480), 18-month overall survival was 28.4% (95% CI 22.6 to 34.4; n = 241) with lenvatinib plus pembrolizumab versus 19.8% (95% CI 14.6 to 25.5; n = 239) with standard of care."],
    ["38833658-os-sg-asia-hr", "leapItt", "overall-survival", "leapSubgroup",
      "In the LEAP-017 prespecified regional subgroup of patients from Asia with previously treated pMMR or not MSI-H metastatic colorectal cancer (median follow-up 18.6 months), the overall survival hazard ratio for lenvatinib plus pembrolizumab versus standard of care was 0.66 (95% CI 0.45 to 0.96)."],
    ["38833658-os-sg-no-liver-hr", "leapItt", "overall-survival", "leapSubgroup",
      "In the LEAP-017 prespecified subgroup without liver metastases in previously treated pMMR or not MSI-H metastatic colorectal cancer (median follow-up 18.6 months), the overall survival hazard ratio for lenvatinib plus pembrolizumab versus standard of care was 0.65 (95% CI 0.42 to 0.99)."],
    ["38833658-pfs-hr", "leapItt", "progression-free-survival", "leapSecondary",
      "In LEAP-017 for previously treated pMMR or not MSI-H metastatic colorectal cancer (n = 480, median follow-up 18.6 months), the BICR-assessed progression-free survival hazard ratio for lenvatinib plus pembrolizumab versus standard of care was 0.69 (95% CI 0.56 to 0.85), not formally tested after negative overall survival."],
    ["38833658-pfs-median", "leapItt", "progression-free-survival", "leapSecondary",
      "In LEAP-017 for previously treated pMMR or not MSI-H metastatic colorectal cancer (n = 480), BICR-assessed median progression-free survival was 3.8 months (95% CI 3.7 to 5.1; n = 241) with lenvatinib plus pembrolizumab versus 3.3 months (95% CI 2.0 to 3.7; n = 239) with standard of care."],
    ["38833658-pfs-12m", "leapItt", "progression-free-survival", "leapSecondary",
      "In LEAP-017 for previously treated pMMR or not MSI-H metastatic colorectal cancer (n = 480), BICR-assessed 12-month progression-free survival was 12.8% (95% CI 8.6 to 17.8; n = 241) with lenvatinib plus pembrolizumab versus 4.4% (95% CI 1.6 to 9.7; n = 239) with standard of care."],
    ["38833658-pfs-18m", "leapItt", "progression-free-survival", "leapSecondary",
      "In LEAP-017 for previously treated pMMR or not MSI-H metastatic colorectal cancer (n = 480), BICR-assessed 18-month progression-free survival was 7.9% (95% CI 4.4 to 12.7; n = 241) with lenvatinib plus pembrolizumab versus 1.5% (95% CI 0.1 to 6.6; n = 239) with standard of care."],
    ["38833658-orr", "leapItt", "objective-response", "leapSecondary",
      "In LEAP-017 for previously treated pMMR or not MSI-H metastatic colorectal cancer, BICR-assessed objective response rate was 25 of 241 patients (10.4%, 95% CI 6.8 to 14.9) with lenvatinib plus pembrolizumab versus 4 of 239 (1.7%, 95% CI 0.5 to 4.2) with standard of care (difference 8.7 percentage points, 95% CI 4.7 to 13.5)."],
    ["38833658-ae-any", "leapItt", "adverse-event", "leapSafety",
      "In the LEAP-017 as-treated safety population for metastatic colorectal cancer, any-cause adverse events occurred in 237 of 238 patients (100%) with lenvatinib plus pembrolizumab versus 230 of 235 (98%) with standard of care."],
    ["38833658-ae-g3plus", "leapItt", "adverse-event", "leapSafety",
      "In the LEAP-017 as-treated safety population for metastatic colorectal cancer, grade 3 or higher any-cause adverse events occurred in 183 of 238 patients (77%) with lenvatinib plus pembrolizumab versus 138 of 235 (59%) with standard of care."],
    ["38833658-trae-any", "leapItt", "adverse-event", "leapSafety",
      "In the LEAP-017 as-treated safety population for metastatic colorectal cancer, any treatment-related adverse event occurred in 226 of 238 patients (95%) with lenvatinib plus pembrolizumab versus 201 of 235 (86%) with standard of care."],
    ["38833658-trae-g34", "leapItt", "adverse-event", "leapSafety",
      "In the LEAP-017 as-treated safety population for metastatic colorectal cancer, grade 3 to 4 treatment-related adverse events occurred in 138 of 238 patients (58%) with lenvatinib plus pembrolizumab versus 99 of 235 (42%) with standard of care."],
    ["38833658-trae-discont", "leapItt", "treatment-discontinuation", "leapSafety",
      "In the LEAP-017 as-treated safety population for metastatic colorectal cancer, treatment-related adverse events led to discontinuation of any drug in 30 of 238 patients (13%) with lenvatinib plus pembrolizumab versus 5 of 235 (2%) with standard of care."],
    ["38833658-trae-death", "leapItt", "adverse-event", "leapSafety",
      "In the LEAP-017 as-treated safety population for metastatic colorectal cancer, treatment-related adverse events led to death in 2 of 238 patients (1%) with lenvatinib plus pembrolizumab versus 0 of 235 with standard of care."],
    ["38833658-imae-any", "leapItt", "adverse-event", "leapSafety",
      "In the LEAP-017 as-treated safety population for metastatic colorectal cancer, adverse events of interest (immune-mediated events and infusion reactions) occurred in 115 of 238 patients (48%) with lenvatinib plus pembrolizumab versus 23 of 235 (10%) with standard of care."],
    ["38833658-imae-g3plus", "leapItt", "adverse-event", "leapSafety",
      "In the LEAP-017 as-treated safety population for metastatic colorectal cancer, grade 3 or higher immune-mediated adverse events or infusion reactions occurred in 18 of 238 patients (8%) with lenvatinib plus pembrolizumab versus 5 of 235 (2%) with standard of care."],
    ["38833658-trae-hypertension-g3plus", "leapItt", "adverse-event", "leapSafety",
      "In the LEAP-017 as-treated safety population for metastatic colorectal cancer, treatment-related grade 3 or higher hypertension occurred in 58 of 238 patients (24%) with lenvatinib plus pembrolizumab versus 14 of 235 (6%) with standard of care."],
    ["38833658-trae-proteinuria-g3plus", "leapItt", "adverse-event", "leapSafety",
      "In the LEAP-017 as-treated safety population for metastatic colorectal cancer, treatment-related grade 3 or higher proteinuria occurred in 26 of 238 patients (11%) with lenvatinib plus pembrolizumab versus 1 of 235 (<1%) with standard of care."],
    ["38833658-trae-diarrhea-g3plus", "leapItt", "adverse-event", "leapSafety",
      "In the LEAP-017 as-treated safety population for metastatic colorectal cancer, treatment-related grade 3 or higher diarrhoea occurred in 16 of 238 patients (7%) with lenvatinib plus pembrolizumab versus 8 of 235 (3%) with standard of care."],
    ["38833658-trae-neutropenia-g3plus", "leapItt", "adverse-event", "leapSafety",
      "In the LEAP-017 as-treated safety population for metastatic colorectal cancer, treatment-related grade 3 or higher neutropenia occurred in 4 of 238 patients (2%) with lenvatinib plus pembrolizumab versus 23 of 235 (10%) with standard of care."],

    // PRIMA age subgroup (PMID 38833992) — 32 readings in ovarian-maintenance
    ["38833992-pfs-lt65-hr", "primaAge", "progression-free-survival", "primaPostHoc",
      "In post hoc PRIMA age subgroup analyses for newly diagnosed advanced ovarian cancer aged <65 years (297 niraparib vs 147 placebo; overall median follow-up 13.8 months), BICR-assessed progression-free survival favoured niraparib over placebo (HR 0.61, 95% CI 0.47 to 0.81)."],
    ["38833992-pfs-lt65-median", "primaAge", "progression-free-survival", "primaPostHoc",
      "In post hoc PRIMA age subgroup analyses for newly diagnosed advanced ovarian cancer aged <65 years (297 niraparib vs 147 placebo), BICR-assessed median progression-free survival was 13.9 months with niraparib versus 8.2 months with placebo."],
    ["38833992-pfs-ge65-hr", "primaAge", "progression-free-survival", "primaPostHoc",
      "In post hoc PRIMA age subgroup analyses for newly diagnosed advanced ovarian cancer aged >=65 years (n = 289; overall median follow-up 13.8 months), BICR-assessed progression-free survival favoured niraparib over placebo (HR 0.53, 95% CI 0.39 to 0.74)."],
    ["38833992-pfs-ge65-median", "primaAge", "progression-free-survival", "primaPostHoc",
      "In post hoc PRIMA age subgroup analyses for newly diagnosed advanced ovarian cancer aged >=65 years (n = 289: 190 niraparib vs 99 placebo), BICR-assessed median progression-free survival was 13.7 months with niraparib versus 8.1 months with placebo."],
    ["38833992-pfs-hrd-lt65-hr", "primaHrd", "progression-free-survival", "primaPostHoc",
      "In post hoc PRIMA analyses for HR-deficient advanced ovarian cancer aged <65 years (overall median follow-up 13.8 months), BICR-assessed progression-free survival favoured niraparib over placebo (HR 0.50, 95% CI 0.34 to 0.74)."],
    ["38833992-pfs-hrd-ge65-hr", "primaHrd", "progression-free-survival", "primaPostHoc",
      "In post hoc PRIMA analyses for HR-deficient advanced ovarian cancer aged >=65 years (overall median follow-up 13.8 months), BICR-assessed progression-free survival favoured niraparib over placebo (HR 0.25, 95% CI 0.14 to 0.46)."],
    ["38833992-pfs-hrp-lt65-hr", "primaHrp", "progression-free-survival", "primaPostHoc",
      "In post hoc PRIMA analyses for HR-proficient advanced ovarian cancer aged <65 years (overall median follow-up 13.8 months), the BICR-assessed progression-free survival hazard ratio for niraparib versus placebo was 0.73 (95% CI 0.45 to 1.17), crossing no effect."],
    ["38833992-pfs-hrp-ge65-hr", "primaHrp", "progression-free-survival", "primaPostHoc",
      "In post hoc PRIMA analyses for HR-proficient advanced ovarian cancer aged >=65 years (overall median follow-up 13.8 months), BICR-assessed progression-free survival favoured niraparib over placebo (HR 0.51, 95% CI 0.32 to 0.84)."],
    ["38833992-teae-any-lt65", "primaAge", "adverse-event", "primaSafetyAge",
      "In the PRIMA safety population aged <65 years with advanced ovarian cancer, any treatment-emergent adverse event occurred in 289 of 294 patients (98.3%) with niraparib versus 136 of 145 (93.8%) with placebo."],
    ["38833992-teae-any-ge65", "primaAge", "adverse-event", "primaSafetyAge",
      "In the PRIMA safety population aged >=65 years with advanced ovarian cancer, any treatment-emergent adverse event occurred in 189 of 190 patients (99.5%) with niraparib versus 88 of 99 (88.9%) with placebo."],
    ["38833992-teae-g3plus-lt65", "primaAge", "adverse-event", "primaSafetyAge",
      "In the PRIMA safety population aged <65 years with advanced ovarian cancer, grade 3 or higher treatment-emergent adverse events occurred in 203 of 294 patients (69.0%) with niraparib versus 28 of 145 (19.3%) with placebo."],
    ["38833992-teae-g3plus-ge65", "primaAge", "adverse-event", "primaSafetyAge",
      "In the PRIMA safety population aged >=65 years with advanced ovarian cancer, grade 3 or higher treatment-emergent adverse events occurred in 138 of 190 patients (72.6%) with niraparib versus 18 of 99 (18.2%) with placebo."],
    ["38833992-teae-serious-lt65", "primaAge", "adverse-event", "primaSafetyAge",
      "In the PRIMA safety population aged <65 years with advanced ovarian cancer, serious treatment-emergent adverse events occurred in 88 of 294 patients (29.9%) with niraparib versus 18 of 145 (12.4%) with placebo."],
    ["38833992-teae-serious-ge65", "primaAge", "adverse-event", "primaSafetyAge",
      "In the PRIMA safety population aged >=65 years with advanced ovarian cancer, serious treatment-emergent adverse events occurred in 68 of 190 patients (35.8%) with niraparib versus 14 of 99 (14.1%) with placebo."],
    ["38833992-teae-death-lt65", "primaAge", "adverse-event", "primaSafetyAge",
      "In the PRIMA safety population aged <65 years with advanced ovarian cancer, treatment-emergent adverse events leading to death occurred in 2 of 294 patients (0.7%) with niraparib versus 0 of 145 with placebo."],
    ["38833992-teae-death-ge65", "primaAge", "adverse-event", "primaSafetyAge",
      "In the PRIMA safety population aged >=65 years with advanced ovarian cancer, treatment-emergent adverse events leading to death occurred in 0 of 190 patients with niraparib versus 1 of 99 (1.0%) with placebo."],
    ["38833992-teae-discont-lt65", "primaAge", "treatment-discontinuation", "primaSafetyAge",
      "In the PRIMA safety population aged <65 years with advanced ovarian cancer, treatment-emergent adverse events leading to treatment discontinuation occurred in 23 of 294 patients (7.8%) with niraparib versus 4 of 145 (2.8%) with placebo."],
    ["38833992-teae-discont-ge65", "primaAge", "treatment-discontinuation", "primaSafetyAge",
      "In the PRIMA safety population aged >=65 years with advanced ovarian cancer, treatment-emergent adverse events leading to treatment discontinuation occurred in 35 of 190 patients (18.4%) with niraparib versus 2 of 99 (2.0%) with placebo."],
    ["38833992-niraparib-g3plus-thrombocytopenia-age", "primaNiraparibOnly", "adverse-event", "primaSafetyAge",
      "In PRIMA niraparib-treated patients with advanced ovarian cancer, grade 3 or higher thrombocytopenia occurred in 34.4% of patients aged <65 years versus 45.8% of patients aged >=65 years."],
    ["38833992-niraparib-g3plus-anemia-age", "primaNiraparibOnly", "adverse-event", "primaSafetyAge",
      "In PRIMA niraparib-treated patients with advanced ovarian cancer, grade 3 or higher anaemia occurred in 33.3% of patients aged <65 years versus 27.4% of patients aged >=65 years."],
    ["38833992-niraparib-g3plus-neutropenia-age", "primaNiraparibOnly", "adverse-event", "primaSafetyAge",
      "In PRIMA niraparib-treated patients with advanced ovarian cancer, grade 3 or higher neutropenia occurred in 20.4% of patients aged <65 years versus 21.1% of patients aged >=65 years."],
    ["38833992-niraparib-g3plus-thrombocytopenia-fsd-isd-lt65", "primaNiraparibOnly", "adverse-event", "primaStartingDose",
      "In PRIMA niraparib-treated patients aged <65 years with advanced ovarian cancer, grade 3 or higher thrombocytopenia occurred in 18.0% with individualised starting dosing versus 42.8% with fixed starting dosing."],
    ["38833992-niraparib-g3plus-thrombocytopenia-fsd-isd-ge65", "primaNiraparibOnly", "adverse-event", "primaStartingDose",
      "In PRIMA niraparib-treated patients aged >=65 years with advanced ovarian cancer, grade 3 or higher thrombocytopenia occurred in 26.1% with individualised starting dosing versus 57.0% with fixed starting dosing."],
    ["38833992-niraparib-g3plus-anemia-fsd-isd-lt65", "primaNiraparibOnly", "adverse-event", "primaStartingDose",
      "In PRIMA niraparib-treated patients aged <65 years with advanced ovarian cancer, grade 3 or higher anaemia occurred in 29.0% with individualised starting dosing versus 35.6% with fixed starting dosing."],
    ["38833992-niraparib-g3plus-anemia-fsd-isd-ge65", "primaNiraparibOnly", "adverse-event", "primaStartingDose",
      "In PRIMA niraparib-treated patients aged >=65 years with advanced ovarian cancer, grade 3 or higher anaemia occurred in 13.0% with individualised starting dosing versus 35.5% with fixed starting dosing."],
    ["38833992-mv-pfs-hrd-lt65", "primaProgHrd", "progression-free-survival", "primaProg",
      "In a PRIMA multivariable Cox model among niraparib-treated patients aged <65 years with advanced ovarian cancer, HR-deficient versus HR-proficient or undetermined tumours were associated with longer progression-free survival (HR 0.31, 95% CI 0.21 to 0.43; P < 0.0001)."],
    ["38833992-mv-pfs-hrd-ge65", "primaProgHrd", "progression-free-survival", "primaProg",
      "In a PRIMA multivariable Cox model among niraparib-treated patients aged >=65 years with advanced ovarian cancer (n = 190), HR-deficient versus HR-proficient or undetermined tumours were associated with longer progression-free survival (HR 0.35, 95% CI 0.22 to 0.56; P < 0.0001)."],
    ["38833992-mv-pfs-cr-ge65", "primaProgCr", "progression-free-survival", "primaProg",
      "In a PRIMA multivariable Cox model among niraparib-treated patients aged >=65 years with advanced ovarian cancer (n = 190), complete versus partial response to first-line platinum chemotherapy was associated with longer progression-free survival (HR 0.50, 95% CI 0.33 to 0.76; P = 0.0010)."],
    ["38833992-teae-g3plus-lt75", "primaAge", "adverse-event", "primaSafetyAge",
      "In the PRIMA safety population aged <75 years with advanced ovarian cancer, grade 3 or higher treatment-emergent adverse events occurred in 303 of 430 patients (70.5%) with niraparib versus 42 of 222 (18.9%) with placebo."],
    ["38833992-teae-g3plus-ge75", "primaAge", "adverse-event", "primaSafetyAge",
      "In the PRIMA safety population aged >=75 years with advanced ovarian cancer, grade 3 or higher treatment-emergent adverse events occurred in 38 of 54 patients (70.4%) with niraparib versus 4 of 22 (18.2%) with placebo."],
    ["38833992-teae-discont-lt75", "primaAge", "treatment-discontinuation", "primaSafetyAge",
      "In the PRIMA safety population aged <75 years with advanced ovarian cancer, treatment-emergent adverse events leading to treatment discontinuation occurred in 48 of 430 patients (11.2%) with niraparib versus 5 of 222 (2.3%) with placebo."],
    ["38833992-teae-discont-ge75", "primaAge", "treatment-discontinuation", "primaSafetyAge",
      "In the PRIMA safety population aged >=75 years with advanced ovarian cancer, treatment-emergent adverse events leading to treatment discontinuation occurred in 10 of 54 patients (18.5%) with niraparib versus 1 of 22 (4.5%) with placebo."],

    // KEYNOTE-590 HRQoL (PMID 38815152) — 18 readings in oesophageal-treatment
    ["38815152-c30-ghs-lsm-diff", "kn590All", "quality-of-life", "kn590Hrqol",
      "In KEYNOTE-590 for untreated advanced oesophageal cancer (n = 730 total HRQoL population; 366 vs 363 in the week-18 model), least-squares mean change from baseline to week 18 in EORTC QLQ-C30 global health status/QoL did not differ between pembrolizumab plus chemotherapy and placebo plus chemotherapy (difference -0.10 points, 95% CI -3.40 to 3.20, crossing no effect; nominal P = 0.9530)."],
    ["38815152-c30-pf-lsm-diff", "kn590All", "quality-of-life", "kn590Hrqol",
      "In KEYNOTE-590 for untreated advanced oesophageal cancer (n = 730 HRQoL population), week-18 least-squares mean change in EORTC QLQ-C30 physical functioning did not differ between pembrolizumab plus chemotherapy and placebo plus chemotherapy (difference 0.85 points, 95% CI -2.56 to 4.27, crossing no effect; nominal P = 0.6244)."],
    ["38815152-oes18-reflux-lsm-diff", "kn590All", "quality-of-life", "kn590Hrqol",
      "In KEYNOTE-590 for untreated advanced oesophageal cancer (n = 730 HRQoL population), week-18 least-squares mean change in EORTC QLQ-OES18 reflux did not differ between pembrolizumab plus chemotherapy and placebo plus chemotherapy (difference -0.93 points, 95% CI -4.36 to 2.49, crossing no effect; nominal P = 0.5932)."],
    ["38815152-oes18-dysphagia-lsm-diff", "kn590All", "quality-of-life", "kn590Hrqol",
      "In KEYNOTE-590 for untreated advanced oesophageal cancer (n = 730 HRQoL population), week-18 least-squares mean change in EORTC QLQ-OES18 dysphagia favoured pembrolizumab plus chemotherapy over placebo plus chemotherapy (difference -5.54 points, 95% CI -10.93 to -0.16; nominal P = 0.0436)."],
    ["38815152-oes18-pain-lsm-diff", "kn590All", "quality-of-life", "kn590Hrqol",
      "In KEYNOTE-590 for untreated advanced oesophageal cancer (n = 730 HRQoL population), week-18 least-squares mean change in EORTC QLQ-OES18 pain favoured pembrolizumab plus chemotherapy over placebo plus chemotherapy (difference -2.94 points, 95% CI -5.86 to -0.02; nominal P = 0.0487)."],
    ["38815152-eq-vas-lsm-diff", "kn590All", "quality-of-life", "kn590Hrqol",
      "In KEYNOTE-590 for untreated advanced oesophageal cancer (n = 730 total HRQoL population; 367 vs 359 in the week-18 model), exploratory week-18 least-squares mean change in EQ-5D-5L VAS did not differ between pembrolizumab plus chemotherapy and placebo plus chemotherapy (difference 1.20 points, 95% CI -1.61 to 4.01, crossing no effect; nominal P = 0.4016)."],
    ["38815152-c30-ghs-ttd-events", "kn590All", "quality-of-life", "kn590Hrqol",
      "In KEYNOTE-590 for untreated advanced oesophageal cancer, confirmed 10-point or greater deterioration in EORTC QLQ-C30 global health status/QoL occurred in 106 of 356 patients (29.8%) with pembrolizumab plus chemotherapy versus 116 of 355 (32.7%) with placebo plus chemotherapy."],
    ["38815152-c30-ghs-ttd-hr", "kn590All", "quality-of-life", "kn590Ttd",
      "In KEYNOTE-590 for untreated advanced oesophageal cancer (n = 730 HRQoL population), time to confirmed deterioration in EORTC QLQ-C30 global health status/QoL did not differ between pembrolizumab plus chemotherapy and placebo plus chemotherapy (HR 0.87, 95% CI 0.67 to 1.13, crossing no effect; nominal P = 0.2864)."],
    ["38815152-c30-pf-ttd-hr", "kn590All", "quality-of-life", "kn590Ttd",
      "In KEYNOTE-590 for untreated advanced oesophageal cancer (n = 730 HRQoL population), time to confirmed deterioration in EORTC QLQ-C30 physical functioning did not differ between pembrolizumab plus chemotherapy and placebo plus chemotherapy (HR 0.89, 95% CI 0.69 to 1.15, crossing no effect; nominal P = 0.3693)."],
    ["38815152-oes18-dysphagia-ttd-hr", "kn590All", "quality-of-life", "kn590Ttd",
      "In KEYNOTE-590 for untreated advanced oesophageal cancer (n = 730 HRQoL population), time to confirmed deterioration in EORTC QLQ-OES18 dysphagia did not differ between pembrolizumab plus chemotherapy and placebo plus chemotherapy (HR 1.14, 95% CI 0.89 to 1.47, crossing no effect; nominal P = 0.2915)."],
    ["38815152-oes18-reflux-ttd-hr", "kn590All", "quality-of-life", "kn590Ttd",
      "In KEYNOTE-590 for untreated advanced oesophageal cancer (n = 730 HRQoL population), time to confirmed deterioration in EORTC QLQ-OES18 reflux did not differ between pembrolizumab plus chemotherapy and placebo plus chemotherapy (HR 0.92, 95% CI 0.69 to 1.24, crossing no effect; nominal P = 0.6130)."],
    ["38815152-oes18-pain-ttd-hr", "kn590All", "quality-of-life", "kn590Ttd",
      "In KEYNOTE-590 for untreated advanced oesophageal cancer (n = 730 HRQoL population), the hazard ratio for time to confirmed deterioration on the EORTC QLQ-OES18 pain scale was 0.69 (95% CI 0.51 to 0.95; nominal P = 0.0212, not formally tested) with pembrolizumab plus chemotherapy versus placebo plus chemotherapy."],
    ["38815152-escc-ghs-lsm-diff", "kn590Escc", "quality-of-life", "kn590Subgroup",
      "In the KEYNOTE-590 oesophageal squamous cell carcinoma HRQoL subgroup (n = 535), week-18 EORTC QLQ-C30 global health status/QoL change did not differ between pembrolizumab plus chemotherapy and placebo plus chemotherapy (LSM difference -0.06 points, 95% CI -3.93 to 3.81, crossing no effect; nominal P = 0.9742)."],
    ["38815152-cps10-ghs-lsm-diff", "kn590Cps10", "quality-of-life", "kn590Subgroup",
      "In the KEYNOTE-590 PD-L1 CPS >=10 HRQoL subgroup (n = 376), week-18 EORTC QLQ-C30 global health status/QoL change did not differ between pembrolizumab plus chemotherapy and placebo plus chemotherapy (LSM difference -1.77 points, 95% CI -6.71 to 3.17, crossing no effect; nominal P = 0.4810)."],
    ["38815152-escc-cps10-ghs-lsm-diff", "kn590EsccCps10", "quality-of-life", "kn590Subgroup",
      "In the KEYNOTE-590 oesophageal squamous cell carcinoma PD-L1 CPS >=10 HRQoL subgroup (n = 281), week-18 EORTC QLQ-C30 global health status/QoL change did not differ between pembrolizumab plus chemotherapy and placebo plus chemotherapy (LSM difference -1.95 points, 95% CI -7.72 to 3.82, crossing no effect; nominal P = 0.5053)."],
    ["38815152-escc-ghs-ttd-hr", "kn590Escc", "quality-of-life", "kn590Ttd",
      "In the KEYNOTE-590 oesophageal squamous cell carcinoma HRQoL subgroup (n = 535), time to confirmed deterioration in EORTC QLQ-C30 global health status/QoL did not differ between pembrolizumab plus chemotherapy and placebo plus chemotherapy (HR 0.89, 95% CI 0.66 to 1.20, crossing no effect; nominal P = 0.4458)."],
    ["38815152-cps10-ghs-ttd-hr", "kn590Cps10", "quality-of-life", "kn590Ttd",
      "In the KEYNOTE-590 PD-L1 CPS >=10 HRQoL subgroup (n = 376), time to confirmed deterioration in EORTC QLQ-C30 global health status/QoL did not differ between pembrolizumab plus chemotherapy and placebo plus chemotherapy (HR 1.04, 95% CI 0.72 to 1.50, crossing no effect; nominal P = 0.8563)."],
    ["38815152-escc-cps10-ghs-ttd-hr", "kn590EsccCps10", "quality-of-life", "kn590Ttd",
      "In the KEYNOTE-590 oesophageal squamous cell carcinoma PD-L1 CPS >=10 HRQoL subgroup (n = 281), time to confirmed deterioration in EORTC QLQ-C30 global health status/QoL did not differ between pembrolizumab plus chemotherapy and placebo plus chemotherapy (HR 1.06, 95% CI 0.69 to 1.62, crossing no effect; nominal P = 0.7984)."],

    // PALOMA-2 and PALOMA-3 HER2-0 / HER2-low secondary analysis (PMID 38861871) — 28 readings in metastatic-hrpos
    // (CBR rows left unbound at paper level)
    ["38861871-pal2-her2-0-pfs-hr", "pal2Her2Zero", "progression-free-survival", "pal2Subgroup",
      "In a post hoc PALOMA-2 subgroup analysis of first-line HR-positive, HER2-0 metastatic breast cancer (n = 153: 104 vs 49; median follow-up 23.0 months), investigator-assessed progression-free survival did not differ significantly between palbociclib plus letrozole and placebo plus letrozole (HR 0.79, 95% CI 0.48 to 1.30, crossing no effect; P = 0.34)."],
    ["38861871-pal2-her2-0-pfs-median", "pal2Her2Zero", "progression-free-survival", "pal2Subgroup",
      "In a post hoc PALOMA-2 subgroup analysis of first-line HR-positive, HER2-0 metastatic breast cancer (n = 153; median follow-up 23.0 months), investigator-assessed median progression-free survival was not reached (95% CI 16.4 months to not reached; n = 104) with palbociclib plus letrozole versus 22.2 months (95% CI 11.0 to 24.7; n = 49) with placebo plus letrozole."],
    ["38861871-pal2-her2-low-pfs-hr", "pal2Her2Low", "progression-free-survival", "pal2Subgroup",
      "In a post hoc PALOMA-2 subgroup analysis of first-line HR-positive, HER2-low-positive metastatic breast cancer (n = 513: 340 vs 173; median follow-up 23.0 months), investigator-assessed progression-free survival favoured palbociclib plus letrozole over placebo plus letrozole (HR 0.52, 95% CI 0.41 to 0.66; P < 0.0001)."],
    ["38861871-pal2-her2-low-pfs-median", "pal2Her2Low", "progression-free-survival", "pal2Subgroup",
      "In a post hoc PALOMA-2 subgroup analysis of first-line HR-positive, HER2-low-positive metastatic breast cancer (n = 513; median follow-up 23.0 months), investigator-assessed median progression-free survival was 24.8 months (95% CI 22.0 to 27.6; n = 340) with palbociclib plus letrozole versus 13.8 months (95% CI 11.1 to 16.8; n = 173) with placebo plus letrozole."],
    ["38861871-pal2-her2-0-bicr-pfs-hr", "pal2Her2Zero", "progression-free-survival", "pal2Subgroup",
      "In a post hoc PALOMA-2 subgroup analysis of first-line HR-positive, HER2-0 metastatic breast cancer (n = 153; median follow-up 23.0 months), BICR-assessed progression-free survival did not differ significantly between palbociclib plus letrozole and placebo plus letrozole (HR 1.10, 95% CI 0.62 to 1.97, crossing no effect; log-rank P = 0.74)."],
    ["38861871-pal2-her2-low-bicr-pfs-hr", "pal2Her2Low", "progression-free-survival", "pal2Subgroup",
      "In a post hoc PALOMA-2 subgroup analysis of first-line HR-positive, HER2-low-positive metastatic breast cancer (n = 513; median follow-up 23.0 months), BICR-assessed progression-free survival favoured palbociclib plus letrozole over placebo plus letrozole (HR 0.57, 95% CI 0.43 to 0.76; log-rank P = 0.0001)."],
    ["38861871-pal2-her2-0-orr", "pal2Her2Zero", "objective-response", "pal2Subgroup",
      "In a post hoc PALOMA-2 subgroup analysis of first-line HR-positive, HER2-0 metastatic breast cancer (n = 153), confirmed objective response rate was 36.5% (95% CI 27.3 to 46.6; n = 104) with palbociclib plus letrozole versus 30.6% (95% CI 18.3 to 45.4; n = 49) with placebo plus letrozole (P = 0.47)."],
    ["38861871-pal2-her2-low-orr", "pal2Her2Low", "objective-response", "pal2Subgroup",
      "In a post hoc PALOMA-2 subgroup analysis of first-line HR-positive, HER2-low-positive metastatic breast cancer (n = 513), confirmed objective response rate was 43.8% (95% CI 38.5 to 49.3; n = 340) with palbociclib plus letrozole versus 35.8% (95% CI 28.7 to 43.5; n = 173) with placebo plus letrozole (P = 0.082)."],
    ["38861871-pal3-her2-0-pfs-hr", "pal3Her2Zero", "progression-free-survival", "pal3Subgroup",
      "In a post hoc PALOMA-3 subgroup analysis of HR-positive, HER2-0 metastatic breast cancer after prior endocrine therapy (n = 153: 107 vs 46), univariable investigator-assessed progression-free survival favoured palbociclib plus fulvestrant over placebo plus fulvestrant (HR 0.54, 95% CI 0.30 to 0.95; P = 0.034)."],
    ["38861871-pal3-her2-0-pfs-median", "pal3Her2Zero", "progression-free-survival", "pal3Subgroup",
      "In a post hoc PALOMA-3 subgroup analysis of HR-positive, HER2-0 metastatic breast cancer after prior endocrine therapy (n = 153), investigator-assessed median progression-free survival was not reached (95% CI 7.3 months to not reached; n = 107) with palbociclib plus fulvestrant versus 5.4 months (95% CI 3.6 to not reached; n = 46) with placebo plus fulvestrant."],
    ["38861871-pal3-her2-low-pfs-hr", "pal3Her2Low", "progression-free-survival", "pal3Subgroup",
      "In a post hoc PALOMA-3 subgroup analysis of HR-positive, HER2-low-positive metastatic breast cancer after prior endocrine therapy (n = 367: 239 vs 128), investigator-assessed progression-free survival favoured palbociclib plus fulvestrant over placebo plus fulvestrant (HR 0.39, 95% CI 0.28 to 0.54; P < 0.0001)."],
    ["38861871-pal3-her2-low-pfs-median", "pal3Her2Low", "progression-free-survival", "pal3Subgroup",
      "In a post hoc PALOMA-3 subgroup analysis of HR-positive, HER2-low-positive metastatic breast cancer after prior endocrine therapy (n = 367), investigator-assessed median progression-free survival was 8.0 months (95% CI 7.4 to 11.0; n = 239) with palbociclib plus fulvestrant versus 3.5 months (95% CI 2.1 to 5.5; n = 128) with placebo plus fulvestrant."],
    ["38861871-pal3-her2-0-bicr-pfs-hr", "pal3Her2Zero", "progression-free-survival", "pal3Bicr",
      "In the PALOMA-3 BICR-audited subset (211 total patients, 58 events), progression-free survival in HR-positive, HER2-0 metastatic breast cancer did not differ significantly between palbociclib plus fulvestrant and placebo plus fulvestrant (HR 0.45, 95% CI 0.18 to 1.13, crossing no effect; log-rank P = 0.081)."],
    ["38861871-pal3-her2-low-bicr-pfs-hr", "pal3Her2Low", "progression-free-survival", "pal3Bicr",
      "In the PALOMA-3 BICR-audited subset (211 total patients, 58 events), progression-free survival in HR-positive, HER2-low-positive metastatic breast cancer favoured palbociclib plus fulvestrant over placebo plus fulvestrant (HR 0.20, 95% CI 0.11 to 0.37; log-rank P < 0.0001)."],
    ["38861871-pal3-her2-0-os-hr", "pal3Her2Zero", "overall-survival", "pal3Os",
      "In a post hoc PALOMA-3 subgroup analysis of HR-positive, HER2-0 metastatic breast cancer after prior endocrine therapy (n = 153; median follow-up 44.8 months), overall survival did not differ significantly between palbociclib plus fulvestrant and placebo plus fulvestrant (HR 0.79, 95% CI 0.51 to 1.22, crossing no effect; P = 0.29)."],
    ["38861871-pal3-her2-0-os-median", "pal3Her2Zero", "overall-survival", "pal3Os",
      "In a post hoc PALOMA-3 subgroup analysis of HR-positive, HER2-0 metastatic breast cancer after prior endocrine therapy (n = 153; median follow-up 44.8 months), median overall survival was 36.5 months (95% CI 27.2 to 43.7; n = 107) with palbociclib plus fulvestrant versus 34.6 months (95% CI 22.2 to 39.5; n = 46) with placebo plus fulvestrant."],
    ["38861871-pal3-her2-0-os-3y", "pal3Her2Zero", "overall-survival", "pal3Os",
      "In a post hoc PALOMA-3 subgroup analysis of HR-positive, HER2-0 metastatic breast cancer after prior endocrine therapy (n = 153; median follow-up 44.8 months), 3-year overall survival was 52% (95% CI 43 to 63; n = 107) with palbociclib plus fulvestrant versus 44% (95% CI 31 to 63; n = 46) with placebo plus fulvestrant."],
    ["38861871-pal3-her2-low-os-hr", "pal3Her2Low", "overall-survival", "pal3Os",
      "In a post hoc PALOMA-3 subgroup analysis of HR-positive, HER2-low-positive metastatic breast cancer after prior endocrine therapy (n = 367; median follow-up 44.8 months), overall survival did not differ significantly between palbociclib plus fulvestrant and placebo plus fulvestrant (HR 0.79, 95% CI 0.60 to 1.04, crossing no effect; P = 0.093)."],
    ["38861871-pal3-her2-low-os-median", "pal3Her2Low", "overall-survival", "pal3Os",
      "In a post hoc PALOMA-3 subgroup analysis of HR-positive, HER2-low-positive metastatic breast cancer after prior endocrine therapy (n = 367; median follow-up 44.8 months), median overall survival was 34.8 months (95% CI 27.7 to 40.4; n = 239) with palbociclib plus fulvestrant versus 27.4 months (95% CI 22.2 to 33.0; n = 128) with placebo plus fulvestrant."],
    ["38861871-pal3-her2-low-os-3y", "pal3Her2Low", "overall-survival", "pal3Os",
      "In a post hoc PALOMA-3 subgroup analysis of HR-positive, HER2-low-positive metastatic breast cancer after prior endocrine therapy (n = 367; median follow-up 44.8 months), 3-year overall survival was 49% (95% CI 43 to 56; n = 239) with palbociclib plus fulvestrant versus 40% (95% CI 31 to 50; n = 128) with placebo plus fulvestrant."],
    ["38861871-pal3-her2-0-orr", "pal3Her2Zero", "objective-response", "pal3Subgroup",
      "In a post hoc PALOMA-3 subgroup analysis of HR-positive, HER2-0 metastatic breast cancer after prior endocrine therapy, confirmed objective response rate was 8.4% (95% CI 3.9 to 15.4; n = 107) with palbociclib plus fulvestrant versus 8.7% (95% CI 2.4 to 20.8; n = 46) with placebo plus fulvestrant (P = 1.00)."],
    ["38861871-pal3-her2-low-orr", "pal3Her2Low", "objective-response", "pal3Subgroup",
      "In a post hoc PALOMA-3 subgroup analysis of HR-positive, HER2-low-positive metastatic breast cancer after prior endocrine therapy, confirmed objective response rate was 11.3% (95% CI 7.6 to 16.0; n = 239) with palbociclib plus fulvestrant versus 5.5% (95% CI 2.2 to 10.9; n = 128) with placebo plus fulvestrant (P = 0.066)."],
    ["38861871-pal3-her2-0-pfs-mv1-hr", "pal3Her2Zero", "progression-free-survival", "pal3Subgroup",
      "In a PALOMA-3 multivariable Cox sensitivity analysis (model 1) for HR-positive, HER2-0 metastatic breast cancer (n = 153), the progression-free survival hazard ratio for palbociclib plus fulvestrant versus placebo plus fulvestrant was 0.56 (95% CI 0.31 to 1.00; P = 0.051)."],
    ["38861871-pal3-her2-0-pfs-mv2-hr", "pal3Her2Zero", "progression-free-survival", "pal3Subgroup",
      "In a PALOMA-3 multivariable Cox sensitivity analysis (model 2) for HR-positive, HER2-0 metastatic breast cancer (n = 153), the progression-free survival hazard ratio for palbociclib plus fulvestrant versus placebo plus fulvestrant was 0.59 (95% CI 0.33 to 1.04, crossing no effect; P = 0.070)."],
    ["38861871-pal3-her2-low-pfs-mv1-hr", "pal3Her2Low", "progression-free-survival", "pal3Subgroup",
      "In a PALOMA-3 multivariable Cox sensitivity analysis (model 1) for HR-positive, HER2-low-positive metastatic breast cancer (n = 367), investigator-assessed progression-free survival favoured palbociclib plus fulvestrant over placebo plus fulvestrant (HR 0.40, 95% CI 0.29 to 0.55; P < 0.0001)."],
    ["38861871-pal2-pfs-reri", "pal2All", "progression-free-survival", "pal2Interaction",
      "In a post hoc PALOMA-2 analysis, a test of whether the effect of adding palbociclib to letrozole on progression-free survival differed between HER2-low-positive and HER2-0 metastatic breast cancer was not statistically significant (interaction P = 0.078)."],
    ["38861871-pal3-pfs-reri", "pal3All", "progression-free-survival", "pal3Interaction",
      "In a post hoc PALOMA-3 analysis, a test of whether the effect of adding palbociclib to fulvestrant on progression-free survival differed between HER2-low-positive and HER2-0 metastatic breast cancer was not statistically significant (interaction P = 0.12)."],
    ["38861871-pal3-os-reri", "pal3All", "overall-survival", "pal3Interaction",
      "In a post hoc PALOMA-3 analysis, a test of whether the effect of adding palbociclib to fulvestrant on overall survival differed between HER2-low-positive and HER2-0 metastatic breast cancer was not statistically significant (interaction P = 0.90)."],
  ],
});
