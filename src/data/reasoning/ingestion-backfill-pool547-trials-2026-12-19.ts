import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool547-trials-2026-12-19.json";
import {
  definePool,
  descriptiveAnalysis,
  intervalSpansOne,
  type PoolDesign,
  type PoolReading,
  type PoolRow,
  type SliceAdditions,
} from "./ingestion-pool";

const ql1209Pop = {
  cancer: "breast-cancer",
  receptorStatus: ["her2-positive"],
  clinicalStage: ["II", "III"],
  phase: ["neoadjuvant"],
  hormoneReceptor: ["negative"],
} as const satisfies Situation;

const e1105Pop = {
  cancer: "breast-cancer",
  receptorStatus: ["her2-positive"],
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line"],
} as const satisfies Situation;

const db03AsianPop = {
  cancer: "breast-cancer",
  receptorStatus: ["her2-positive"],
  phase: ["metastatic-first-line", "metastatic-later-line"],
  cnsMetastasisStatus: ["none", "stable-treated"],
} as const satisfies Situation;

const primaPop = {
  cancer: "ovarian",
  clinicalStage: ["III", "IV"],
  ovarianGrade: ["high-grade"],
  platinumResponse: ["complete-or-partial"],
} as const satisfies Situation;

const designs = {
  ql1209: {
    slice: "her2-residual",
    population: ql1209Pop,
    intervention: [{ kind: "drug", id: "pertuzumab", qualifier: "ql1209" }, "trastuzumab", "docetaxel"],
    comparator: ["pertuzumab", "trastuzumab", "docetaxel"],
    comparatorKind: "active",
    regimen: "four neoadjuvant cycles of QL1209 or reference pertuzumab with trastuzumab and docetaxel",
  },
  e1105: {
    slice: "metastatic-her2",
    population: e1105Pop,
    intervention: ["bevacizumab", "trastuzumab", "paclitaxel"],
    comparator: ["trastuzumab", "paclitaxel"],
    comparatorKind: "placebo",
    regimen: "first-line weekly paclitaxel (with optional carboplatin) and trastuzumab with bevacizumab or placebo, followed by maintenance",
  },
  db03Asian: {
    slice: "metastatic-her2",
    population: db03AsianPop,
    intervention: ["trastuzumab-deruxtecan"],
    comparator: ["trastuzumab-emtansine"],
    comparatorKind: "active",
    regimen: "trastuzumab deruxtecan versus trastuzumab emtansine in the Asian regional subgroup of DESTINY-Breast03",
  },
  primaSingle: {
    slice: "ovarian-maintenance",
    population: primaPop,
    intervention: ["niraparib"],
    comparator: [],
    comparatorKind: "none",
    regimen: "first-line niraparib maintenance arm in PRIMA",
  },
  primaBrca1Hrd: {
    slice: "ovarian-maintenance",
    population: primaPop,
    intervention: ["niraparib", { kind: "observation", id: "brca1-mutated-hrd" }],
    comparator: ["niraparib", { kind: "observation", id: "brca-wild-type-hrp-or-not-determined" }],
    comparatorKind: "observation",
    regimen: "post hoc baseline-factor association within the PRIMA niraparib arm",
  },
  primaBrca2Hrd: {
    slice: "ovarian-maintenance",
    population: primaPop,
    intervention: ["niraparib", { kind: "observation", id: "brca2-mutated-hrd" }],
    comparator: ["niraparib", { kind: "observation", id: "brca-wild-type-hrp-or-not-determined" }],
    comparatorKind: "observation",
    regimen: "post hoc baseline-factor association within the PRIMA niraparib arm",
  },
  primaBrcawtHrd: {
    slice: "ovarian-maintenance",
    population: primaPop,
    intervention: ["niraparib", { kind: "observation", id: "brca-wild-type-or-unknown-hrd" }],
    comparator: ["niraparib", { kind: "observation", id: "brca-wild-type-hrp-or-not-determined" }],
    comparatorKind: "observation",
    regimen: "post hoc baseline-factor association within the PRIMA niraparib arm",
  },
  primaFigoIii: {
    slice: "ovarian-maintenance",
    population: primaPop,
    intervention: ["niraparib", { kind: "observation", id: "figo-stage-iii" }],
    comparator: ["niraparib", { kind: "observation", id: "figo-stage-iv" }],
    comparatorKind: "observation",
    regimen: "post hoc baseline-factor association within the PRIMA niraparib arm",
  },
  primaNontarget0: {
    slice: "ovarian-maintenance",
    population: primaPop,
    intervention: ["niraparib", { kind: "observation", id: "zero-baseline-nontarget-lesions" }],
    comparator: ["niraparib", { kind: "observation", id: "two-or-more-baseline-nontarget-lesions" }],
    comparatorKind: "observation",
    regimen: "post hoc baseline-factor association within the PRIMA niraparib arm",
  },
  primaNontarget1: {
    slice: "ovarian-maintenance",
    population: primaPop,
    intervention: ["niraparib", { kind: "observation", id: "one-baseline-nontarget-lesion" }],
    comparator: ["niraparib", { kind: "observation", id: "two-or-more-baseline-nontarget-lesions" }],
    comparatorKind: "observation",
    regimen: "post hoc baseline-factor association within the PRIMA niraparib arm",
  },
  primaFallopian: {
    slice: "ovarian-maintenance",
    population: primaPop,
    intervention: ["niraparib", { kind: "observation", id: "fallopian-tube-primary" }],
    comparator: ["niraparib", { kind: "observation", id: "ovarian-primary" }],
    comparatorKind: "observation",
    regimen: "post hoc baseline-factor association within the PRIMA niraparib arm",
  },
  primaPeritoneal: {
    slice: "ovarian-maintenance",
    population: primaPop,
    intervention: ["niraparib", { kind: "observation", id: "primary-peritoneal-tumour" }],
    comparator: ["niraparib", { kind: "observation", id: "ovarian-primary" }],
    comparatorKind: "observation",
    regimen: "post hoc baseline-factor association within the PRIMA niraparib arm",
  },
  primaEcog0: {
    slice: "ovarian-maintenance",
    population: primaPop,
    intervention: ["niraparib", { kind: "observation", id: "ecog-ps-zero" }],
    comparator: ["niraparib", { kind: "observation", id: "ecog-ps-one" }],
    comparatorKind: "observation",
    regimen: "post hoc baseline-factor sensitivity association within the PRIMA niraparib arm",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  qlEquiv:
    "Equivalence was established on total pathological complete response, a short-term surrogate endpoint, and long-term survival outcomes remained immature.",
  qlSens:
    "This sensitivity or per-protocol analysis checks robustness of the primary pathological complete response equivalence finding and does not establish long-term survival equivalence.",
  qlSubgroup:
    "This stage or central-confirmation subgroup is descriptive and unpowered for independent equivalence testing, and measures a short-term surrogate endpoint.",
  qlSecondary:
    "This secondary pathological or radiographic response endpoint is a short-term surrogate; breast-only pathological response excludes nodal clearance, and survival follow-up was limited.",
  qlEfs:
    "Event-free survival was immature at study end with very few events, no median follow-up duration reported, and a wide confidence interval crossing no effect; later protocol adjuvant therapy gave QL1209 to both arms.",
  qlDfs:
    "Disease-free survival was assessed only in the post-surgery subset without residual lesions enrolled under the revised protocol, with very few events and immature follow-up.",
  qlSafety:
    "Both groups received trastuzumab and docetaxel alongside QL1209 or reference pertuzumab, and a subset later received open adjuvant QL1209; the trial was sized for pathological response rather than rare harms.",
  e1105Pfs:
    "ECOG-ACRIN E1105 closed early because of slow accrual, leaving the trial underpowered with a wide confidence interval crossing no effect; progression-free survival is also a surrogate endpoint without an overall survival gain.",
  e1105PfsMv:
    "This exploratory multivariable progression-free survival estimate comes from an underpowered trial and Table 2 prints figures identical to the univariate overall survival row, which is not explained in the text.",
  e1105Os:
    "ECOG-ACRIN E1105 closed early because of slow accrual, leaving the trial underpowered with a wide confidence interval crossing no effect.",
  e1105OsMv:
    "This exploratory multivariable overall survival estimate comes from an underpowered trial closed early for slow accrual, with a wide confidence interval crossing no effect.",
  e1105Resp:
    "Response rate is a short-term surrogate in an underpowered trial closed early for slow accrual, and no overall survival advantage was observed.",
  e1105Safety:
    "Adverse-event counts are descriptive in a small safety set from a trial closed early for slow accrual; reporting was limited by protocol thresholds for haematologic and non-haematologic events.",
  e1105Qol:
    "Quality-of-life mean scores at cycle 6 induction do not report the number of patients completing each questionnaire and come from an underpowered trial closed early for slow accrual.",
  db03AsianPfs:
    "This is a descriptive East Asian regional subgroup analysis of DESTINY-Breast03 using unstratified Cox models with no formal hypothesis testing, no stated progression-free survival time origin in this report, and progression-free survival is a surrogate endpoint; it does not supersede the global trial results.",
  db03AsianOs:
    "This is a descriptive East Asian regional subgroup analysis of DESTINY-Breast03 using unstratified Cox models with no formal hypothesis testing; median overall survival was not yet reached with trastuzumab deruxtecan and the time origin is not stated in this report.",
  db03AsianResp:
    "This is a descriptive East Asian regional subgroup analysis of DESTINY-Breast03 with no formal hypothesis testing, and objective or complete response is a short-term surrogate endpoint.",
  db03AsianSafety:
    "Safety rates in the Asian and Japanese subsets are descriptive subgroup observations with longer treatment exposure on trastuzumab deruxtecan than on trastuzumab emtansine.",
  primaProp:
    "This post hoc analysis examined only the niraparib arm of PRIMA with no placebo comparator, forming groups after randomisation at a two-year cutoff and combining progression with censoring; overall survival was not analysed here.",
  primaOr:
    "Outcome groups were defined after randomisation at a two-year cutoff within the niraparib arm alone with no placebo comparator, using stepwise backward elimination without external validation; these post hoc associations are hypothesis-generating and do not establish a treatment effect or a validated predictor.",
  primaSens:
    "This post hoc sensitivity analysis excluded niraparib patients censored before two years, still had no placebo comparator, formed groups after randomisation, and used stepwise backward elimination without external validation; it does not establish a treatment effect or a validated predictor.",
} as const;

type DesignKey = keyof typeof designs;
type LimitKey = keyof typeof limits;

const additions = {
  "her2-residual": {
    cohorts: [
      {
        id: "p547-ql1209-fas",
        trial: "ql1209-pertuzumab-biosimilar",
        n: 516,
        description:
          "Full analysis set and safety set of NCT04629846: all randomised patients with HER2-positive, ER/PR-negative early or locally advanced breast cancer who received at least one dose of QL1209 (n = 257) or reference pertuzumab (n = 259) with trastuzumab and docetaxel.",
      },
      {
        id: "p547-ql1209-pps",
        trial: "ql1209-pertuzumab-biosimilar",
        containedIn: "p547-ql1209-fas",
        n: 472,
        description:
          "Per-protocol set of NCT04629846: full analysis set patients without major protocol deviations who received at least four doses of study drug and completed primary efficacy evaluation (QL1209 n = 232, reference pertuzumab n = 240).",
      },
      {
        id: "p547-ql1209-central",
        trial: "ql1209-pertuzumab-biosimilar",
        containedIn: "p547-ql1209-fas",
        n: 462,
        description:
          "Full analysis set patients in NCT04629846 with centrally confirmed HER2-positive and ER/PR-negative breast cancer (QL1209 n = 225, reference pertuzumab n = 237).",
      },
      {
        id: "p547-ql1209-early",
        trial: "ql1209-pertuzumab-biosimilar",
        containedIn: "p547-ql1209-fas",
        n: 326,
        description:
          "Early-stage breast cancer subgroup (T2-3, N0-1, M0) in NCT04629846 (QL1209 n = 161 with 159 IRC-evaluable, reference pertuzumab n = 165).",
      },
      {
        id: "p547-ql1209-locally-advanced",
        trial: "ql1209-pertuzumab-biosimilar",
        containedIn: "p547-ql1209-fas",
        n: 190,
        description:
          "Locally advanced breast cancer subgroup (T2-3, N2-3, M0 or T4, any N, M0) in NCT04629846 (QL1209 n = 96, reference pertuzumab n = 94).",
      },
      {
        id: "p547-ql1209-dfs",
        trial: "ql1209-pertuzumab-biosimilar",
        containedIn: "p547-ql1209-fas",
        n: 123,
        description:
          "Protocol v3.0 patients in NCT04629846 who completed surgery without residual lesions for disease-free survival analysis (QL1209 n = 60, reference pertuzumab n = 63).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-her2": {
    cohorts: [
      {
        id: "p547-e1105-itt",
        trial: "ecog-acrin-e1105",
        n: 96,
        description:
          "Intent-to-treat population of ECOG-ACRIN E1105: patients with untreated HER2-positive metastatic breast cancer randomised to first-line chemotherapy plus trastuzumab with placebo (n = 48) or bevacizumab (n = 48).",
      },
      {
        id: "p547-e1105-treated",
        trial: "ecog-acrin-e1105",
        containedIn: "p547-e1105-itt",
        n: 93,
        description:
          "ECOG-ACRIN E1105 patients who began protocol therapy (placebo n = 47, bevacizumab n = 46).",
      },
      {
        id: "p547-e1105-safety",
        trial: "ecog-acrin-e1105",
        containedIn: "p547-e1105-treated",
        n: 92,
        description:
          "ECOG-ACRIN E1105 toxicity analysis population in Table 3 (placebo n = 47, bevacizumab n = 45; one treated patient on bevacizumab had no toxicities reported).",
      },
      {
        id: "p547-db03-asian-fas",
        trial: "destiny-breast03",
        containedIn: "mher2-db03",
        n: 309,
        description:
          "Asian subgroup full analysis set of DESTINY-Breast03: patients enrolled from Republic of Korea, Japan, China, Taiwan and Hong Kong (trastuzumab deruxtecan n = 149, trastuzumab emtansine n = 160).",
      },
      {
        id: "p547-db03-asian-safety",
        trial: "destiny-breast03",
        containedIn: "p547-db03-asian-fas",
        n: 306,
        description:
          "Asian subgroup safety analysis set of DESTINY-Breast03: randomised Asian patients who received at least one dose of study treatment (trastuzumab deruxtecan n = 147, trastuzumab emtansine n = 159).",
      },
      {
        id: "p547-db03-japan-safety",
        trial: "destiny-breast03",
        containedIn: "p547-db03-asian-safety",
        n: 67,
        description:
          "Japanese safety analysis subset of DESTINY-Breast03 (trastuzumab deruxtecan n = 36, trastuzumab emtansine n = 31).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "ovarian-maintenance": {
    cohorts: [
      {
        id: "p547-prima-niraparib",
        trial: "prima",
        containedIn: "prima-itt",
        n: 487,
        description:
          "Patients randomised to first-line niraparib maintenance in PRIMA/ENGOT-OV26/GOG-3012 (intent-to-treat population, clinical cutoff November 17, 2021).",
      },
      {
        id: "p547-prima-niraparib-sens",
        trial: "prima",
        containedIn: "p547-prima-niraparib",
        description:
          "Sensitivity analysis subset of the PRIMA niraparib arm excluding patients censored before two years after randomisation.",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const readings: readonly PoolReading<DesignKey, LimitKey>[] = [
  // ---- 38906970: QL1209 pertuzumab biosimilar phase III equivalence trial (NCT04629846) ----
  [
    "38906970-tpcr-irc-rr",
    "ql1209",
    "pathologic-complete-response",
    "qlEquiv",
    "In the QL1209 phase III equivalence trial in neoadjuvant HER2-positive, ER/PR-negative early or locally advanced breast cancer, independent-review total pathological complete response showed equivalence between QL1209 and reference pertuzumab (each with trastuzumab and docetaxel): risk ratio 0.95 (90% CI 0.80 to 1.11), entirely within the prespecified equivalence margins of 0.76 to 1.32.",
  ],
  [
    "38906970-tpcr-irc-rate",
    "ql1209",
    "pathologic-complete-response",
    "qlEquiv",
    "In the QL1209 phase III trial in neoadjuvant HER2-positive, ER/PR-negative early or locally advanced breast cancer, independent-review total pathological complete response was 42.75% (109 of 255; 90% CI 37.65 to 47.84) with QL1209 versus 45.17% (117 of 259; 90% CI 40.09 to 50.26) with reference pertuzumab, each with trastuzumab and docetaxel.",
  ],
  [
    "38906970-tpcr-pps-rr",
    "ql1209",
    "pathologic-complete-response",
    "qlSens",
    "In the per-protocol sensitivity analysis of the QL1209 phase III trial in neoadjuvant HER2-positive, ER/PR-negative breast cancer, the total pathological complete response risk ratio for QL1209 versus reference pertuzumab was 0.96 (90% CI 0.82 to 1.13).",
  ],
  [
    "38906970-tpcr-pps-rate",
    "ql1209",
    "pathologic-complete-response",
    "qlSens",
    "In the per-protocol sensitivity analysis of the QL1209 phase III trial in neoadjuvant HER2-positive, ER/PR-negative breast cancer, total pathological complete response was 46.12% (107 of 232; 90% CI 40.74 to 51.50) with QL1209 versus 47.92% (115 of 240; 90% CI 42.61 to 53.22) with reference pertuzumab.",
  ],
  [
    "38906970-tpcr-central-rr",
    "ql1209",
    "pathologic-complete-response",
    "qlSubgroup",
    "In the centrally confirmed HER2-positive, ER/PR-negative supplementary analysis of the QL1209 phase III trial, total pathological complete response was 41.78% (94 of 225) with QL1209 versus 44.30% (105 of 237) with reference pertuzumab (risk ratio 0.94, 90% CI 0.79 to 1.12).",
  ],
  [
    "38906970-tpcr-early-rate",
    "ql1209",
    "pathologic-complete-response",
    "qlSubgroup",
    "In the early-stage subgroup of the QL1209 phase III trial in HER2-positive, ER/PR-negative breast cancer, independent-review total pathological complete response was 43.40% (69 of 159; 90% CI 36.93 to 49.86) with QL1209 versus 48.48% (80 of 165; 90% CI 42.09 to 54.88) with reference pertuzumab.",
  ],
  [
    "38906970-tpcr-la-rate",
    "ql1209",
    "pathologic-complete-response",
    "qlSubgroup",
    "In the locally advanced subgroup of the QL1209 phase III trial in HER2-positive, ER/PR-negative breast cancer, independent-review total pathological complete response was 41.67% (40 of 96; 90% CI 33.39 to 49.94) with QL1209 versus 39.36% (37 of 94; 90% CI 31.07 to 47.65) with reference pertuzumab.",
  ],
  [
    "38906970-tpcr-inv-rr",
    "ql1209",
    "pathologic-complete-response",
    "qlSecondary",
    "In the QL1209 phase III trial in neoadjuvant HER2-positive, ER/PR-negative breast cancer, investigator-assessed total pathological complete response was 42.41% (109 of 257) with QL1209 versus 46.33% (120 of 259) with reference pertuzumab (risk ratio 0.92, 90% CI 0.78 to 1.08).",
  ],
  [
    "38906970-bpcr-irc-rate",
    "ql1209",
    "pathologic-complete-response",
    "qlSecondary",
    "In the QL1209 phase III trial in neoadjuvant HER2-positive, ER/PR-negative breast cancer, independent-review breast pathological complete response was 50.00% (128 of 256; 90% CI 44.86 to 55.14) with QL1209 versus 51.74% (134 of 259; 90% CI 46.63 to 56.84) with reference pertuzumab.",
  ],
  [
    "38906970-orr-rate",
    "ql1209",
    "objective-response",
    "qlSecondary",
    "In the QL1209 phase III trial in neoadjuvant HER2-positive, ER/PR-negative breast cancer, objective response rate was 82.49% (212 of 257; 90% CI 78.59 to 86.39) with QL1209 versus 81.85% (212 of 259; 90% CI 77.91 to 85.79) with reference pertuzumab.",
  ],
  [
    "38906970-cr-rate",
    "ql1209",
    "complete-response",
    "qlSecondary",
    "In the QL1209 phase III trial in neoadjuvant HER2-positive, ER/PR-negative breast cancer, radiographic complete response occurred in 5.06% (13 of 257) with QL1209 versus 5.02% (13 of 259) with reference pertuzumab.",
  ],
  [
    "38906970-efs-hr",
    "ql1209",
    "event-free-survival",
    "qlEfs",
    "In the QL1209 phase III trial in neoadjuvant HER2-positive, ER/PR-negative breast cancer, event-free survival events occurred in 6 of 257 (2.33%) patients on QL1209 versus 7 of 259 (2.70%) on reference pertuzumab (hazard ratio 0.86, 90% CI 0.35 to 2.16, crossing no effect).",
  ],
  [
    "38906970-dfs-events",
    "ql1209",
    "disease-free-survival",
    "qlDfs",
    "In the QL1209 phase III trial subset who completed surgery without residual lesions under the revised protocol (n = 60 QL1209, n = 63 reference pertuzumab), one disease-free survival event occurred in each group and median disease-free survival was not reached.",
  ],
  [
    "38906970-teae-any",
    "ql1209",
    "adverse-event",
    "qlSafety",
    "In the QL1209 phase III trial safety set (HER2-positive, ER/PR-negative breast cancer), any-grade treatment-emergent adverse events occurred in 245 of 257 (95.3%) patients with QL1209 versus 249 of 259 (96.1%) with reference pertuzumab, each with trastuzumab and docetaxel.",
  ],
  [
    "38906970-teae-g3",
    "ql1209",
    "adverse-event",
    "qlSafety",
    "In the QL1209 phase III trial safety set, grade 3 or higher treatment-emergent adverse events occurred in 94 of 257 (36.6%) patients with QL1209 versus 97 of 259 (37.5%) with reference pertuzumab.",
  ],
  [
    "38906970-teae-serious",
    "ql1209",
    "adverse-event",
    "qlSafety",
    "In the QL1209 phase III trial safety set, serious treatment-emergent adverse events occurred in 23 of 257 (8.9%) patients with QL1209 versus 25 of 259 (9.7%) with reference pertuzumab.",
  ],
  [
    "38906970-trae-any",
    "ql1209",
    "adverse-event",
    "qlSafety",
    "In the QL1209 phase III trial safety set, any-grade treatment-related adverse events occurred in 235 of 257 (91.4%) patients with QL1209 versus 239 of 259 (92.3%) with reference pertuzumab.",
  ],
  [
    "38906970-trae-g3",
    "ql1209",
    "adverse-event",
    "qlSafety",
    "In the QL1209 phase III trial safety set, grade 3 or higher treatment-related adverse events occurred in 70 of 257 (27.2%) patients with QL1209 versus 73 of 259 (28.2%) with reference pertuzumab.",
  ],
  [
    "38906970-trsae",
    "ql1209",
    "adverse-event",
    "qlSafety",
    "In the QL1209 phase III trial safety set, treatment-related serious adverse events occurred in 13 of 257 (5.1%) patients with QL1209 versus 12 of 259 (4.6%) with reference pertuzumab.",
  ],
  [
    "38906970-trae-disc",
    "ql1209",
    "treatment-discontinuation",
    "qlSafety",
    "In the QL1209 phase III trial safety set, treatment-related adverse events led to discontinuation in 1 of 257 (0.4%) patients with QL1209 versus 2 of 259 (0.8%) with reference pertuzumab.",
  ],
  [
    "38906970-irr",
    "ql1209",
    "adverse-event",
    "qlSafety",
    "In the QL1209 phase III trial safety set, infusion-related reactions occurred in 25 of 257 (9.7%) patients with QL1209 versus 15 of 259 (5.8%) with reference pertuzumab.",
  ],
  [
    "38906970-neutropenia-g3",
    "ql1209",
    "adverse-event",
    "qlSafety",
    "In the QL1209 phase III trial safety set (n = 257 versus 259), grade 3 or higher treatment-related decreased neutrophil count occurred in 10.9% with QL1209 versus 12.7% with reference pertuzumab.",
  ],
  [
    "38906970-wbc-g3",
    "ql1209",
    "adverse-event",
    "qlSafety",
    "In the QL1209 phase III trial safety set (n = 257 versus 259), grade 3 or higher treatment-related decreased white blood cell count occurred in 5.1% with QL1209 versus 6.9% with reference pertuzumab.",
  ],

  // ---- 38967884: ECOG-ACRIN E1105 (NCT00520975) ----
  [
    "38967884-pfs-hr",
    "e1105",
    "progression-free-survival",
    "e1105Pfs",
    "In ECOG-ACRIN E1105 in first-line HER2-positive metastatic breast cancer (n = 96, 83 events), adding bevacizumab to chemotherapy and trastuzumab did not significantly improve progression-free survival versus placebo (hazard ratio 0.73, 95% CI 0.43 to 1.23, P = 0.24, crossing no effect).",
  ],
  [
    "38967884-pfs-median",
    "e1105",
    "progression-free-survival",
    "e1105Pfs",
    "In ECOG-ACRIN E1105 in first-line HER2-positive metastatic breast cancer (n = 48 per arm), median progression-free survival was 13.8 months (95% CI 10.6 to 22.5) with bevacizumab versus 11.1 months (95% CI 8.7 to 12.4) with placebo added to chemotherapy and trastuzumab.",
  ],
  [
    "38967884-pfs-mv-hr",
    "e1105",
    "progression-free-survival",
    "e1105PfsMv",
    "In ECOG-ACRIN E1105 in first-line HER2-positive metastatic breast cancer (n = 96, 83 events), the printed multivariable progression-free survival hazard ratio for bevacizumab versus placebo was 1.09 (95% CI 0.61 to 1.97, P = 0.75, crossing no effect). The same table prints identical figures in its overall survival rows, so this value may be a printing error.",
  ],
  [
    "38967884-os-hr",
    "e1105",
    "overall-survival",
    "e1105Os",
    "In ECOG-ACRIN E1105 in first-line HER2-positive metastatic breast cancer (n = 96, 59 deaths, median follow-up 70.7 months), adding bevacizumab to chemotherapy and trastuzumab did not improve overall survival versus placebo (hazard ratio 1.09, 95% CI 0.61 to 1.97, P = 0.75, crossing no effect).",
  ],
  [
    "38967884-os-median",
    "e1105",
    "overall-survival",
    "e1105Os",
    "In ECOG-ACRIN E1105 in first-line HER2-positive metastatic breast cancer (n = 48 per arm, median follow-up 70.7 months), median overall survival was 62.9 months (95% CI 34.4 to 72.8+, upper limit not reached) with bevacizumab versus 49.1 months (95% CI 37.2 to 67.4) with placebo.",
  ],
  [
    "38967884-os-mv-hr",
    "e1105",
    "overall-survival",
    "e1105OsMv",
    "In ECOG-ACRIN E1105 in first-line HER2-positive metastatic breast cancer (n = 96, 59 deaths), the multivariable overall survival hazard ratio for bevacizumab versus placebo was 1.12 (95% CI 0.62 to 2.04, P = 0.69, crossing no effect).",
  ],
  [
    "38967884-orr",
    "e1105",
    "objective-response",
    "e1105Resp",
    "In ECOG-ACRIN E1105 in first-line HER2-positive metastatic breast cancer, best overall response rate (complete plus partial response) was 29 of 48 (printed as 61%) with bevacizumab versus 26 of 48 (54%) with placebo added to chemotherapy and trastuzumab.",
  ],
  [
    "38967884-cr",
    "e1105",
    "complete-response",
    "e1105Resp",
    "In ECOG-ACRIN E1105 in first-line HER2-positive metastatic breast cancer, complete response occurred in 6 of 48 (13%) patients with bevacizumab versus 4 of 48 (8%) with placebo.",
  ],
  [
    "38967884-ae-disc",
    "e1105",
    "treatment-discontinuation",
    "e1105Safety",
    "In ECOG-ACRIN E1105 in first-line HER2-positive metastatic breast cancer, treatment discontinuation due to adverse events occurred in 10 of 46 (22%) patients on bevacizumab versus 7 of 47 (15%) on placebo.",
  ],
  [
    "38967884-ae-g3-any",
    "e1105",
    "adverse-event",
    "e1105Safety",
    "In ECOG-ACRIN E1105, grade 3 or higher treatment-related adverse events occurring in at least 2 patients affected 30 of 45 (67%) patients on bevacizumab versus 22 of 47 (47%) on placebo.",
  ],
  [
    "38967884-htn-g3",
    "e1105",
    "adverse-event",
    "e1105Safety",
    "In ECOG-ACRIN E1105 (n = 45 bevacizumab, n = 47 placebo), grade 3 or higher hypertension occurred in 13.3% with bevacizumab versus 10.6% with placebo.",
  ],
  [
    "38967884-neut-g4",
    "e1105",
    "adverse-event",
    "e1105Safety",
    "In ECOG-ACRIN E1105 (n = 45 bevacizumab, n = 47 placebo), grade 3 or higher neutropenia occurred in 6.7% with bevacizumab versus 6.4% with placebo.",
  ],
  [
    "38967884-lvsd-g3",
    "e1105",
    "cardiac-event",
    "e1105Safety",
    "In ECOG-ACRIN E1105 (n = 45 bevacizumab, n = 47 placebo), grade 3 or higher left ventricular systolic dysfunction occurred in 8.9% with bevacizumab versus 0% with placebo.",
  ],
  [
    "38967884-chf",
    "e1105",
    "cardiac-event",
    "e1105Safety",
    "In ECOG-ACRIN E1105 (n = 45 bevacizumab, n = 47 placebo), clinical congestive heart failure occurred in 4 patients on bevacizumab versus 1 patient on placebo.",
  ],
  [
    "38967884-fatigue-g3",
    "e1105",
    "adverse-event",
    "e1105Safety",
    "In ECOG-ACRIN E1105 (n = 45 bevacizumab, n = 47 placebo), grade 3 or higher fatigue occurred in 11.1% with bevacizumab versus 2.1% with placebo.",
  ],
  [
    "38967884-neuropathy-g3",
    "e1105",
    "adverse-event",
    "e1105Safety",
    "In ECOG-ACRIN E1105 (n = 45 bevacizumab, n = 47 placebo), grade 3 or higher sensory neuropathy occurred in 11.1% with bevacizumab versus 6.4% with placebo.",
  ],
  [
    "38967884-fatal-ae",
    "e1105",
    "adverse-event",
    "e1105Safety",
    "In ECOG-ACRIN E1105, fatal treatment-related catheter infection occurred in 1 of 45 (2%) patients on bevacizumab versus 0 of 47 on placebo.",
  ],
  [
    "38967884-qol-fatigue",
    "e1105",
    "quality-of-life",
    "e1105Qol",
    "In ECOG-ACRIN E1105 in first-line HER2-positive metastatic breast cancer, Cycle 6 Induction mean FACIT-Fatigue score was worse with bevacizumab than placebo (30.2 versus 37.0, P = 0.02).",
  ],
  [
    "38967884-qol-gp5",
    "e1105",
    "quality-of-life",
    "e1105Qol",
    "In ECOG-ACRIN E1105 in first-line HER2-positive metastatic breast cancer, Cycle 6 Induction mean FACT-G item GP5 side-effect bother score was worse with bevacizumab than placebo (2.5 versus 3.2, P < 0.01).",
  ],

  // ---- 38979893: DESTINY-Breast03 Asian subgroup (NCT03529110) — PFS2 and CBR left unbound at paper level ----
  [
    "38979893-pfs-bicr-hr",
    "db03Asian",
    "progression-free-survival",
    "db03AsianPfs",
    "In the DESTINY-Breast03 Asian subgroup (n = 309; HER2-positive unresectable or metastatic breast cancer after trastuzumab and a taxane), the blinded independent central review progression-free survival hazard ratio for trastuzumab deruxtecan versus trastuzumab emtansine was 0.30 (95% CI 0.22 to 0.41).",
  ],
  [
    "38979893-pfs-bicr-median",
    "db03Asian",
    "progression-free-survival",
    "db03AsianPfs",
    "In the DESTINY-Breast03 Asian subgroup (n = 149 versus 160), blinded independent central review median progression-free survival was 25.1 months (95% CI 16.8 to not estimable) with trastuzumab deruxtecan versus 5.4 months (95% CI 4.1 to 6.9) with trastuzumab emtansine.",
  ],
  [
    "38979893-pfs-bicr-12m",
    "db03Asian",
    "progression-free-survival",
    "db03AsianPfs",
    "In the DESTINY-Breast03 Asian subgroup (n = 149 versus 160), blinded independent central review 12-month progression-free survival was 71.2% (95% CI 62.9 to 78.0) with trastuzumab deruxtecan versus 25.0% (95% CI 17.8 to 32.9) with trastuzumab emtansine.",
  ],
  [
    "38979893-pfs-bicr-24m",
    "db03Asian",
    "progression-free-survival",
    "db03AsianPfs",
    "In the DESTINY-Breast03 Asian subgroup (n = 149 versus 160), blinded independent central review 24-month progression-free survival was 50.4% (95% CI 41.3 to 58.9) with trastuzumab deruxtecan versus 18.0% (95% CI 11.6 to 25.6) with trastuzumab emtansine.",
  ],
  [
    "38979893-pfs-inv-hr",
    "db03Asian",
    "progression-free-survival",
    "db03AsianPfs",
    "In the DESTINY-Breast03 Asian subgroup (n = 309), investigator-assessed median progression-free survival was 26.3 months with trastuzumab deruxtecan versus 7.0 months with trastuzumab emtansine (hazard ratio 0.30, 95% CI 0.22 to 0.41).",
  ],
  [
    "38979893-os-hr",
    "db03Asian",
    "overall-survival",
    "db03AsianOs",
    "In the DESTINY-Breast03 Asian subgroup (n = 309; HER2-positive unresectable or metastatic breast cancer), the overall survival hazard ratio for trastuzumab deruxtecan versus trastuzumab emtansine was 0.62 (95% CI 0.42 to 0.91).",
  ],
  [
    "38979893-os-median",
    "db03Asian",
    "overall-survival",
    "db03AsianOs",
    "In the DESTINY-Breast03 Asian subgroup (n = 149 versus 160), median overall survival was not reached with trastuzumab deruxtecan versus 37.7 months (95% CI 30.3 to not estimable) with trastuzumab emtansine.",
  ],
  [
    "38979893-os-12m",
    "db03Asian",
    "overall-survival",
    "db03AsianOs",
    "In the DESTINY-Breast03 Asian subgroup (n = 149 versus 160), 12-month overall survival was 93.8% (95% CI 88.4 to 96.7) with trastuzumab deruxtecan versus 84.0% (95% CI 77.1 to 89.0) with trastuzumab emtansine.",
  ],
  [
    "38979893-os-24m",
    "db03Asian",
    "overall-survival",
    "db03AsianOs",
    "In the DESTINY-Breast03 Asian subgroup (n = 149 versus 160), 24-month overall survival was 76.6% (95% CI 68.7 to 82.8) with trastuzumab deruxtecan versus 65.9% (95% CI 57.6 to 73.0) with trastuzumab emtansine.",
  ],
  [
    "38979893-orr-bicr",
    "db03Asian",
    "objective-response",
    "db03AsianResp",
    "In the DESTINY-Breast03 Asian subgroup, confirmed objective response rate by blinded independent central review was 75.8% (113 of 149; 95% CI 68.2 to 82.5) with trastuzumab deruxtecan versus 31.3% (50 of 160; 95% CI 24.2 to 39.0) with trastuzumab emtansine.",
  ],
  [
    "38979893-cr-bicr",
    "db03Asian",
    "complete-response",
    "db03AsianResp",
    "In the DESTINY-Breast03 Asian subgroup, complete response by blinded independent central review occurred in 31 of 149 (20.8%) patients with trastuzumab deruxtecan versus 12 of 160 (7.5%) with trastuzumab emtansine.",
  ],
  [
    "38979893-dr-teae-any",
    "db03Asian",
    "adverse-event",
    "db03AsianSafety",
    "In the DESTINY-Breast03 Asian safety set, any-grade drug-related treatment-emergent adverse events occurred in 144 of 147 (98.0%) patients on trastuzumab deruxtecan versus 141 of 159 (88.7%) on trastuzumab emtansine.",
  ],
  [
    "38979893-dr-teae-g3",
    "db03Asian",
    "adverse-event",
    "db03AsianSafety",
    "In the DESTINY-Breast03 Asian safety set, grade 3 or higher drug-related treatment-emergent adverse events occurred in 72 of 147 (49.0%) patients on trastuzumab deruxtecan versus 74 of 159 (46.5%) on trastuzumab emtansine.",
  ],
  [
    "38979893-dr-teae-serious",
    "db03Asian",
    "adverse-event",
    "db03AsianSafety",
    "In the DESTINY-Breast03 Asian safety set, drug-related serious treatment-emergent adverse events occurred in 16 of 147 (10.9%) patients on trastuzumab deruxtecan versus 12 of 159 (7.5%) on trastuzumab emtansine.",
  ],
  [
    "38979893-dr-teae-disc",
    "db03Asian",
    "treatment-discontinuation",
    "db03AsianSafety",
    "In the DESTINY-Breast03 Asian safety set, drug-related treatment-emergent adverse events led to treatment discontinuation in 29 of 147 (19.7%) patients on trastuzumab deruxtecan versus 11 of 159 (6.9%) on trastuzumab emtansine.",
  ],
  [
    "38979893-dr-teae-fatal",
    "db03Asian",
    "adverse-event",
    "db03AsianSafety",
    "In the DESTINY-Breast03 Asian safety set, fatal drug-related treatment-emergent adverse events occurred in 0 of 147 patients on trastuzumab deruxtecan and 0 of 159 on trastuzumab emtansine.",
  ],
  [
    "38979893-ild-asian",
    "db03Asian",
    "adverse-event",
    "db03AsianSafety",
    "In the DESTINY-Breast03 Asian safety set, adjudicated drug-related interstitial lung disease or pneumonitis of any grade occurred in 19 of 147 (12.9%) patients on trastuzumab deruxtecan versus 4 of 159 (2.5%) on trastuzumab emtansine.",
  ],
  [
    "38979893-ild-asian-g3",
    "db03Asian",
    "adverse-event",
    "db03AsianSafety",
    "In the DESTINY-Breast03 Asian safety set, grade 3 adjudicated drug-related interstitial lung disease or pneumonitis occurred in 1 of 147 (0.7%) patients on trastuzumab deruxtecan versus 0 of 159 on trastuzumab emtansine.",
  ],
  [
    "38979893-ild-japan",
    "db03Asian",
    "adverse-event",
    "db03AsianSafety",
    "In the DESTINY-Breast03 Japanese safety subset, adjudicated drug-related interstitial lung disease or pneumonitis of any grade occurred in 8 of 36 (22.2%) patients on trastuzumab deruxtecan versus 3 of 31 (9.7%) on trastuzumab emtansine.",
  ],
  [
    "38979893-neutropenia-g3",
    "db03Asian",
    "adverse-event",
    "db03AsianSafety",
    "In the DESTINY-Breast03 Asian safety set (n = 147 versus 159), grade 3 or higher drug-related neutropenia occurred in 25.9% on trastuzumab deruxtecan versus 5.7% on trastuzumab emtansine.",
  ],
  [
    "38979893-thrombocytopenia-g3",
    "db03Asian",
    "adverse-event",
    "db03AsianSafety",
    "In the DESTINY-Breast03 Asian safety set (n = 147 versus 159), grade 3 or higher drug-related thrombocytopenia occurred in 12.9% on trastuzumab deruxtecan versus 34.6% on trastuzumab emtansine.",
  ],

  // ---- 38950925: PRIMA post hoc long-term PFS (>=2 years) in niraparib arm (NCT02655016) ----
  [
    "38950925-pfs-2y-prop",
    "primaSingle",
    "progression-free-survival",
    "primaProp",
    "In the PRIMA post hoc analysis of advanced ovarian cancer patients randomised to first-line niraparib maintenance, 152 of 487 (31.2%) had investigator-assessed progression-free survival or censoring of at least 2 years after randomisation.",
  ],
  [
    "38950925-or-brca1-hrd",
    "primaBrca1Hrd",
    "progression-free-survival",
    "primaOr",
    "In the PRIMA post hoc multivariable model within the niraparib arm (n = 487), BRCA1-mutated/HRD versus BRCA wild-type/HRP or not determined tumours had an odds ratio of 3.73 (95% CI 2.19 to 6.34) for progression-free survival of at least 2 years.",
  ],
  [
    "38950925-or-brca2-hrd",
    "primaBrca2Hrd",
    "progression-free-survival",
    "primaOr",
    "In the PRIMA post hoc multivariable model within the niraparib arm (n = 487), BRCA2-mutated/HRD versus BRCA wild-type/HRP or not determined tumours had an odds ratio of 10.75 (95% CI 5.16 to 22.41) for progression-free survival of at least 2 years.",
  ],
  [
    "38950925-or-brcawt-hrd",
    "primaBrcawtHrd",
    "progression-free-survival",
    "primaOr",
    "In the PRIMA post hoc multivariable model within the niraparib arm (n = 487), BRCA wild-type or not determined/HRD versus BRCA wild-type/HRP or not determined tumours had an odds ratio of 2.49 (95% CI 1.42 to 4.37) for progression-free survival of at least 2 years.",
  ],
  [
    "38950925-or-figo-iii",
    "primaFigoIii",
    "progression-free-survival",
    "primaOr",
    "In the PRIMA post hoc multivariable model within the niraparib arm (n = 487), FIGO stage III versus stage IV at diagnosis had an odds ratio of 1.62 (95% CI 1.02 to 2.57, overall P = 0.041) for progression-free survival of at least 2 years.",
  ],
  [
    "38950925-or-nontarget-0",
    "primaNontarget0",
    "progression-free-survival",
    "primaOr",
    "In the PRIMA post hoc multivariable model within the niraparib arm (n = 487), 0 versus at least 2 baseline non-target lesions had an odds ratio of 4.67 (95% CI 2.08 to 10.49) for progression-free survival of at least 2 years.",
  ],
  [
    "38950925-or-nontarget-1",
    "primaNontarget1",
    "progression-free-survival",
    "primaOr",
    "In the PRIMA post hoc multivariable model within the niraparib arm (n = 487), 1 versus at least 2 baseline non-target lesions had an odds ratio of 2.20 (95% CI 0.86 to 5.65, crossing no effect) for progression-free survival of at least 2 years.",
  ],
  [
    "38950925-or-fallopian",
    "primaFallopian",
    "progression-free-survival",
    "primaOr",
    "In the PRIMA post hoc multivariable model within the niraparib arm (n = 487), fallopian tube versus ovarian primary tumour location had an odds ratio of 0.54 (95% CI 0.28 to 1.05, crossing no effect) for progression-free survival of at least 2 years.",
  ],
  [
    "38950925-or-peritoneal",
    "primaPeritoneal",
    "progression-free-survival",
    "primaOr",
    "In the PRIMA post hoc multivariable model within the niraparib arm (n = 487), primary peritoneal versus ovarian primary tumour location had an odds ratio of 0.53 (95% CI 0.21 to 1.33, crossing no effect) for progression-free survival of at least 2 years.",
  ],
  [
    "38950925-sens-ecog0",
    "primaEcog0",
    "progression-free-survival",
    "primaSens",
    "In the PRIMA post hoc sensitivity analysis within the niraparib arm (excluding early-censored patients), ECOG performance status 0 versus 1 had an odds ratio of 1.54 (95% CI 0.94 to 2.52, P = 0.086, crossing no effect) for long-term progression-free survival.",
  ],
  [
    "38950925-sens-figo-iii",
    "primaFigoIii",
    "progression-free-survival",
    "primaSens",
    "In the PRIMA post hoc sensitivity analysis within the niraparib arm, FIGO stage III versus stage IV at diagnosis had an odds ratio of 1.79 (95% CI 1.11 to 2.88, P = 0.018) for long-term progression-free survival.",
  ],
  [
    "38950925-sens-brca1-hrd",
    "primaBrca1Hrd",
    "progression-free-survival",
    "primaSens",
    "In the PRIMA post hoc sensitivity analysis within the niraparib arm, BRCA1-mutated/HRD versus BRCA wild-type/HRP or not determined tumours had an odds ratio of 3.81 (95% CI 2.20 to 6.62) for long-term progression-free survival.",
  ],
  [
    "38950925-sens-brca2-hrd",
    "primaBrca2Hrd",
    "progression-free-survival",
    "primaSens",
    "In the PRIMA post hoc sensitivity analysis within the niraparib arm, BRCA2-mutated/HRD versus BRCA wild-type/HRP or not determined tumours had an odds ratio of 12.55 (95% CI 5.62 to 28.06) for long-term progression-free survival.",
  ],
  [
    "38950925-sens-brcawt-hrd",
    "primaBrcawtHrd",
    "progression-free-survival",
    "primaSens",
    "In the PRIMA post hoc sensitivity analysis within the niraparib arm, BRCA wild-type or not determined/HRD versus BRCA wild-type/HRP or not determined tumours had an odds ratio of 2.95 (95% CI 1.63 to 5.35) for long-term progression-free survival.",
  ],
  [
    "38950925-sens-nontarget-0",
    "primaNontarget0",
    "progression-free-survival",
    "primaSens",
    "In the PRIMA post hoc sensitivity analysis within the niraparib arm, 0 versus at least 2 baseline non-target lesions had an odds ratio of 5.52 (95% CI 2.42 to 12.56) for long-term progression-free survival.",
  ],
  [
    "38950925-sens-nontarget-1",
    "primaNontarget1",
    "progression-free-survival",
    "primaSens",
    "In the PRIMA post hoc sensitivity analysis within the niraparib arm, 1 versus at least 2 baseline non-target lesions had an odds ratio of 2.43 (95% CI 0.93 to 6.37, crossing no effect) for long-term progression-free survival.",
  ],
  [
    "38950925-sens-peritoneal",
    "primaPeritoneal",
    "progression-free-survival",
    "primaSens",
    "In the PRIMA post hoc sensitivity analysis within the niraparib arm, primary peritoneal versus ovarian primary tumour location had an odds ratio of 0.49 (95% CI 0.18 to 1.30, crossing no effect) for long-term progression-free survival.",
  ],
  [
    "38950925-sens-fallopian",
    "primaFallopian",
    "progression-free-survival",
    "primaSens",
    "In the PRIMA post hoc sensitivity analysis within the niraparib arm, fallopian tube versus ovarian primary tumour location had an odds ratio of 0.53 (95% CI 0.26 to 1.07, crossing no effect) for long-term progression-free survival.",
  ],
];

const isQlEquivRow = (r: PoolRow) =>
  r.id === "38906970-tpcr-irc-rr" ||
  r.id === "38906970-tpcr-pps-rr" ||
  r.id === "38906970-tpcr-central-rr" ||
  r.id === "38906970-tpcr-inv-rr";

export const pool547 = definePool({
  pool: 547,
  results: batch,
  additions,
  designs,
  limits,
  readings,
  rules: {
    applicability(r, { limit }) {
      const notes: Record<string, string> = {};
      if ("subgroup" in r && r.subgroup && !r.subgroup.prespecified) notes.subgroup = limit;
      if ("analysis" in r && (r.analysis === "exploratory" || r.analysis === "post-hoc")) {
        notes.analysis = limit;
      }
      if ("maturity" in r && r.maturity?.final === false) notes.immature = limit;
      if (intervalSpansOne(r)) {
        notes.imprecise = isQlEquivRow(r)
          ? "The confidence interval crosses no effect, which is expected in an equivalence comparison and stayed inside the prespecified equivalence bounds."
          : "The confidence interval crosses no effect and cannot rule out benefit or harm.";
      }
      return notes;
    },
    kind: (r) =>
      r.endpointType === "safety"
        ? "safety"
        : r.groupBasis === "single-group" ||
            r.groupBasis === "measured-characteristic" ||
            descriptiveAnalysis(r) ||
            r.id === "38906970-dfs-events" ||
            r.id === "38967884-qol-fatigue" ||
            r.id === "38967884-qol-gp5"
          ? "rate"
          : "effect",
    inference: (r) =>
      r.endpointType === "safety"
        ? "rate-description"
        : r.groupBasis === "single-group"
          ? "single-arm"
          : r.groupBasis === "measured-characteristic"
            ? "prognostic-association"
            : "subgroup" in r && r.subgroup
              ? "randomized-subgroup"
              : "randomized-comparison",
    uncontrolled: {
      when: (r) => r.groupBasis === "single-group" || r.groupBasis === "measured-characteristic",
      note: "No concurrent placebo or untreated comparison group was analysed in this post hoc report.",
    },
  },
});
