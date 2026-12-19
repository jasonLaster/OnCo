import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool565-trials-2026-12-19.json";
import { definePool, descriptiveAnalysis, intervalSpansOne, type PoolDesign, type PoolReading, type PoolRow, type SliceAdditions } from "./ingestion-pool";

const saulPop = {
  cancer: "urothelial",
  phase: ["metastatic-later-line"],
} as const satisfies Situation;

const kristinePop = {
  cancer: "breast-cancer",
  receptorStatus: ["her2-positive"],
  clinicalStage: ["II", "III"],
  phase: ["neoadjuvant"],
} as const satisfies Situation;

const s0226Pop = {
  cancer: "breast-cancer",
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line"],
  menopausalStatus: ["postmenopausal"],
} as const satisfies Situation;

const s8814Pop = {
  cancer: "breast-cancer",
  phase: ["adjuvant-after-primary-surgery"],
  axillaryNodes: ["1-3", "4-or-more"],
  menopausalStatus: ["postmenopausal"],
} as const satisfies Situation;

const designs = {
  saulArm: {
    slice: "urothelial-treatment",
    population: saulPop,
    intervention: ["atezolizumab"],
    comparator: [],
    comparatorKind: "none",
  },
  kristineRct: {
    slice: "her2-residual",
    population: kristinePop,
    intervention: ["trastuzumab-emtansine", "pertuzumab"],
    comparator: ["docetaxel", "carboplatin", "trastuzumab", "pertuzumab"],
    comparatorKind: "active",
  },
  kristinePooled: {
    slice: "her2-residual",
    population: kristinePop,
    intervention: ["trastuzumab-emtansine", "pertuzumab", "docetaxel", "carboplatin", "trastuzumab"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Pooled KRISTINE neoadjuvant arms (T-DM1 plus pertuzumab and TCH plus pertuzumab)",
  },
  s0226Pooled: {
    slice: "metastatic-hrpos",
    population: s0226Pop,
    intervention: ["anastrozole", "fulvestrant"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Pooled SWOG S0226 first-line endocrine therapy arms (anastrozole alone or anastrozole plus fulvestrant)",
  },
  s8814Pooled: {
    slice: "hr-positive-cdk46",
    population: s8814Pop,
    intervention: ["tamoxifen", "cyclophosphamide", "doxorubicin", "fluorouracil"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Pooled SWOG S8814 adjuvant arms (CAF followed by tamoxifen and tamoxifen alone)",
  },
  s8814Rct: {
    slice: "hr-positive-cdk46",
    population: s8814Pop,
    intervention: ["cyclophosphamide", "doxorubicin", "fluorouracil", "tamoxifen"],
    comparator: ["tamoxifen"],
    comparatorKind: "active",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  saulCohort:
    "Post hoc analysis of a single-arm phase IIIb study of atezolizumab with no control arm; nothing here establishes atezolizumab efficacy or predicts immunotherapy benefit over alternative treatments, follow-up was relatively short, and no patient received newer post-platinum agents.",
  saulModel:
    "Post hoc prognostic model from single-arm SAUL with internal bootstrap validation only and no external validation; factors reflect baseline associations within an atezolizumab-treated cohort and do not show treatment efficacy or predictive benefit.",
  saulBellmunt:
    "Post hoc risk-tier estimate from single-arm SAUL with internal validation only; comparison with the Bellmunt score used the same patient cohort, and nothing here shows that atezolizumab works or that the score predicts benefit from it. Very few people were still being followed at eighteen months.",
  saulBellmuntScore:
    "Post hoc risk-tier estimate from single-arm SAUL, where nothing shows that atezolizumab works or that the score predicts benefit from it. The Bellmunt groups add up to the size of the smaller set that also had PD-L1 results, not the set used for the new model beside them, and the paper does not say why. Very few people were still being followed at eighteen months.",
  saulModelDropped:
    "Post hoc prognostic model from single-arm SAUL with internal bootstrap validation only and no external validation. The authors left this factor out of their final model with PD-L1, because resampling kept it in too few samples. The association does not show treatment efficacy or predictive benefit.",
  kristineItt:
    "Open-label phase III trial with locally assessed pathological complete response; KRISTINE favoured TCH plus pertuzumab over T-DM1 plus pertuzumab for pathological complete response and had more pre-surgical progression events in the T-DM1 arm.",
  kristineSubgroup:
    "Exploratory descriptive analysis from open-label KRISTINE, which favoured TCH plus pertuzumab over T-DM1 plus pertuzumab for pathological complete response; pooled biomarker associations across both arms are prognostic rather than proof that a marker selects treatment, and no multiplicity adjustment was applied.",
  kristinePostSurgery:
    "Doctors chose who received chemotherapy after surgery. It was counted only in people in the T-DM1 arm who had surgery, so it does not compare the arms as randomised.",
  kristineEfs:
    "Exploratory pooled-arm event-free survival analysis from open-label KRISTINE, which favoured TCH plus pertuzumab over T-DM1 plus pertuzumab for pathological complete response; event counts were small, some patients in the T-DM1 arm received post-surgical chemotherapy, and pooled associations are prognostic rather than proof of treatment selection.",
  s0226Surv:
    "Prognostic association comparing high against low serum thymidine kinase activity across pooled SWOG S0226 endocrine-therapy arms, never a treatment effect; no patient received modern CDK4/6, mTOR or PI3K inhibitors, fulvestrant dosing was lower than contemporary schedules, HER2 status was mixed, and the assay validation was funded by Biovica with company-employed authors.",
  s8814Prognostic:
    "Retrospective RNA-sequencing subset of SWOG S8814 where proportional hazards held only during the initial five-year endocrine-therapy period; treatments predated taxanes, aromatase inhibitors and routine HER2 testing, and findings require confirmation in a contemporary cohort.",
  s8814Late:
    "Retrospective RNA-sequencing subset of SWOG S8814 examining events beyond the initial five-year proportional-hazards window; treatments predated taxanes, aromatase inhibitors and routine HER2 testing, and only the tumour size and lymph node component stayed clearly linked to outcome after five years.",
  s8814Interaction:
    "Retrospective subset analysis of SWOG S8814 restricted to the initial five-year proportional-hazards window; a non-significant interaction test is not proof of equal chemotherapy benefit across biomarker levels, and treatments predated taxanes, aromatase inhibitors and HER2 testing.",
} as const;

type D = keyof typeof designs;
type L = keyof typeof limits;

const additions = {
  "urothelial-treatment": {
    cohorts: [
      {
        id: "p565-saul-eligible",
        trial: "saul",
        n: 936,
        description: "SAUL post-platinum advanced urothelial carcinoma substudy cohort treated with atezolizumab (936 of 997 treated patients).",
      },
      {
        id: "p565-saul-mv-nopdl1",
        trial: "saul",
        n: 888,
        containedIn: "p565-saul-eligible",
        description: "SAUL post-platinum urothelial carcinoma patients with complete non-PD-L1 covariates (n = 888).",
      },
      {
        id: "p565-saul-mv-pdl1",
        trial: "saul",
        n: 828,
        containedIn: "p565-saul-mv-nopdl1",
        description: "SAUL post-platinum urothelial carcinoma patients with complete covariates including PD-L1 expression (n = 828).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "her2-residual": {
    cohorts: [
      {
        id: "p565-kristine-itt",
        trial: "kristine",
        n: 444,
        description: "KRISTINE intention-to-treat population with stage II to III HER2-positive operable breast cancer (n = 444; T-DM1 + P 223, TCH + P 221).",
      },
      {
        id: "p565-kristine-mv-pcr",
        trial: "kristine",
        n: 314,
        containedIn: "p565-kristine-itt",
        description: "KRISTINE complete-case multivariate logistic model cohort for pathological complete response (n = 314).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-hrpos": {
    cohorts: [
      {
        id: "p565-s0226-pts",
        trial: "swog-s0226",
        n: 454,
        description: "SWOG S0226 postmenopausal HR-positive metastatic breast cancer cohort with archived serum samples for DiviTum TKa validation (n = 454 patients).",
      },
      {
        id: "p565-s0226-bl",
        trial: "swog-s0226",
        n: 382,
        containedIn: "p565-s0226-pts",
        description: "SWOG S0226 biomarker cohort with baseline (< 21 days) serum TKa specimen (n = 382 patients).",
      },
      {
        id: "p565-s0226-samples",
        trial: "swog-s0226",
        n: 1546,
        containedIn: "p565-s0226-pts",
        description: "SWOG S0226 analysable serum specimens across baseline and four on-treatment visits (1,546 samples from 454 patients).",
      },
      {
        id: "p565-s0226-healthy",
        n: 123,
        description: "Apparently healthy US postmenopausal women reference cohort used to establish the DiviTum TKa 95th percentile cut-off (n = 123).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "hr-positive-cdk46": {
    cohorts: [
      {
        id: "p565-s8814-set",
        trial: "swog-s8814",
        n: 283,
        description: "SWOG S8814 retrospective RNA-sequencing subset of postmenopausal node-positive ER-positive breast cancer patients with calibrated SET2,3 and 21-gene Recurrence Score (n = 283).",
      },
      {
        id: "p565-s8814-rs-low",
        trial: "swog-s8814",
        n: 175,
        containedIn: "p565-s8814-set",
        description: "SWOG S8814 SET2,3 subset with 21-gene Recurrence Score ≤ 25 (n = 175).",
      },
      {
        id: "p565-s8814-rs-high",
        trial: "swog-s8814",
        n: 108,
        containedIn: "p565-s8814-set",
        description: "SWOG S8814 SET2,3 subset with 21-gene Recurrence Score > 25 (n = 108).",
      },
      {
        id: "p565-s8814-tam",
        trial: "swog-s8814",
        n: 117,
        containedIn: "p565-s8814-set",
        description: "SWOG S8814 SET2,3 subset randomly assigned to tamoxifen alone (117 in Table 1).",
      },
      {
        id: "p565-s8814-caft",
        trial: "swog-s8814",
        n: 166,
        containedIn: "p565-s8814-set",
        description: "SWOG S8814 SET2,3 subset randomly assigned to CAF chemotherapy followed by tamoxifen (166 in Table 1).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const readings: readonly PoolReading<D, L>[] = [
  // --- PMID 36627145: SAUL (NCT02928406) ---
  [
    "p565-saul-os-median", "saulArm", "overall-survival", "saulCohort",
    "In the SAUL single-arm post-platinum advanced urothelial carcinoma cohort treated with atezolizumab (n = 936; median follow-up 12.6 months, 515 deaths), median overall survival was 8.7 months.",
  ],
  [
    "p565-saul-pfs-median", "saulArm", "progression-free-survival", "saulCohort",
    "In the SAUL single-arm post-platinum advanced urothelial carcinoma cohort treated with atezolizumab (n = 936; median follow-up 12.6 months), median progression-free survival was 2.2 months.",
  ],
  [
    "p565-saul-orr", "saulArm", "objective-response", "saulCohort",
    "In the SAUL single-arm post-platinum advanced urothelial carcinoma cohort treated with atezolizumab (n = 936), the reported overall response rate was 13.6%.",
  ],
  [
    "p565-saul-poststudy-tx", "saulArm", "treatment-received", "saulCohort",
    "In the SAUL post-platinum advanced urothelial carcinoma cohort (n = 936), 143 patients (15%) received poststudy systemic therapy, and none received enfortumab vedotin, sacituzumab govitecan, or erdafitinib.",
  ],
  [
    "p565-saul-mv1-ecog", "saulArm", "overall-survival", "saulModel",
    "In SAUL post-platinum advanced urothelial carcinoma (multivariable model with PD-L1, n = 828), baseline ECOG performance status ≥ 1 (n = 476) versus 0 (n = 352) was associated with shorter overall survival (HR 1.9, 95% CI 1.55 to 2.33, p < 0.001).",
  ],
  [
    "p565-saul-mv1-hb", "saulArm", "overall-survival", "saulModel",
    "In SAUL post-platinum advanced urothelial carcinoma (multivariable model with PD-L1, n = 828), baseline haemoglobin printed as < 10 g/L in Table 1 (n = 133; Introduction cites Bellmunt < 10 g/dL) versus ≥ 10 g/L (n = 695) was associated with shorter overall survival (HR 1.49, 95% CI 1.18 to 1.88, p = 0.001).",
  ],
  [
    "p565-saul-mv1-liver", "saulArm", "overall-survival", "saulModel",
    "In SAUL post-platinum advanced urothelial carcinoma (multivariable model with PD-L1, n = 828), baseline liver metastases (n = 225) versus no liver metastases (n = 603) was associated with shorter overall survival (HR 1.8, 95% CI 1.47 to 2.19, p < 0.001).",
  ],
  [
    "p565-saul-mv1-tflc", "saulArm", "overall-survival", "saulModel",
    "In SAUL post-platinum advanced urothelial carcinoma (multivariable model with PD-L1, n = 828), time from last chemotherapy ≤ 6 months (n = 505) versus > 6 months (n = 323) was associated with shorter overall survival (HR 1.41, 95% CI 1.16 to 1.72, p = 0.001).",
  ],
  [
    "p565-saul-mv1-nlr", "saulArm", "overall-survival", "saulModel",
    "In SAUL post-platinum advanced urothelial carcinoma (multivariable model with PD-L1, n = 828), baseline neutrophil-to-lymphocyte ratio > 5 (n = 267) versus ≤ 5 (n = 561) was associated with shorter overall survival (HR 1.93, 95% CI 1.59 to 2.35, p < 0.001).",
  ],
  [
    "p565-saul-mv1-pdl1", "saulArm", "overall-survival", "saulModel",
    "In SAUL post-platinum advanced urothelial carcinoma (multivariable model with PD-L1, n = 828), PD-L1 immune-cell expression IC0/1 (n = 590) versus IC2/3 (n = 238) was associated with shorter overall survival (HR 1.35, 95% CI 1.09 to 1.67, p = 0.006).",
  ],
  [
    "p565-saul-mv1-alp", "saulArm", "overall-survival", "saulModel",
    "In SAUL post-platinum advanced urothelial carcinoma (multivariable model with PD-L1, n = 828), high baseline alkaline phosphatase (n = 194) versus low or normal levels (n = 634) was associated with shorter overall survival (HR 1.7, 95% CI 1.38 to 2.09, p < 0.001).",
  ],
  [
    "p565-saul-mv1-bone", "saulArm", "overall-survival", "saulModelDropped",
    "In SAUL post-platinum advanced urothelial carcinoma (multivariable model with PD-L1, n = 828), baseline bone metastases (n = 212) versus no bone metastases (n = 616) was associated with shorter overall survival (HR 1.24, 95% CI 1.01 to 1.52, p = 0.037).",
  ],
  [
    "p565-saul-mv1-tnm", "saulArm", "overall-survival", "saulModelDropped",
    "In SAUL post-platinum advanced urothelial carcinoma (multivariable model with PD-L1, n = 828), TNM stage III or IV at diagnosis (n = 534) versus stage 0, I, or II (n = 294) had an overall survival HR of 1.22 (95% CI 1.001 to 1.48, p = 0.049).",
  ],
  [
    "p565-saul-mv2-ecog", "saulArm", "overall-survival", "saulModel",
    "In SAUL post-platinum advanced urothelial carcinoma (multivariable model without PD-L1, n = 888), baseline ECOG performance status ≥ 1 (n = 515) versus 0 (n = 373) was associated with shorter overall survival (HR 1.83, 95% CI 1.5 to 2.24, p < 0.001).",
  ],
  [
    "p565-saul-mv2-hb", "saulArm", "overall-survival", "saulModel",
    "In SAUL post-platinum advanced urothelial carcinoma (multivariable model without PD-L1, n = 888), baseline haemoglobin printed as < 10 g/L in Table 1 (n = 143; Introduction cites Bellmunt < 10 g/dL) versus ≥ 10 g/L (n = 745) was associated with shorter overall survival (HR 1.61, 95% CI 1.28 to 2.02, p < 0.001).",
  ],
  [
    "p565-saul-mv2-liver", "saulArm", "overall-survival", "saulModel",
    "In SAUL post-platinum advanced urothelial carcinoma (multivariable model without PD-L1, n = 888), baseline liver metastases (n = 245) versus no liver metastases (n = 643) was associated with shorter overall survival (HR 1.87, 95% CI 1.54 to 2.26, p < 0.001).",
  ],
  [
    "p565-saul-mv2-tflc", "saulArm", "overall-survival", "saulModel",
    "In SAUL post-platinum advanced urothelial carcinoma (multivariable model without PD-L1, n = 888), time from last chemotherapy ≤ 6 months (n = 541) versus > 6 months (n = 347) was associated with shorter overall survival (HR 1.39, 95% CI 1.15 to 1.68, p = 0.001).",
  ],
  [
    "p565-saul-mv2-nlr", "saulArm", "overall-survival", "saulModel",
    "In SAUL post-platinum advanced urothelial carcinoma (multivariable model without PD-L1, n = 888), baseline neutrophil-to-lymphocyte ratio > 5 (n = 286) versus ≤ 5 (n = 602) was associated with shorter overall survival (HR 1.79, 95% CI 1.48 to 2.17, p < 0.001).",
  ],
  [
    "p565-saul-mv2-bone", "saulArm", "overall-survival", "saulModel",
    "In SAUL post-platinum advanced urothelial carcinoma (multivariable model without PD-L1, n = 888), baseline bone metastases (n = 228) versus no bone metastases (n = 660) was associated with shorter overall survival (HR 1.33, 95% CI 1.1 to 1.62, p = 0.004).",
  ],
  [
    "p565-saul-mv2-alp", "saulArm", "overall-survival", "saulModel",
    "In SAUL post-platinum advanced urothelial carcinoma (multivariable model without PD-L1, n = 888), high baseline alkaline phosphatase (n = 212) versus low or normal levels (n = 676) was associated with shorter overall survival (HR 1.67, 95% CI 1.37 to 2.04, p < 0.001).",
  ],
  [
    "p565-saul-t3-med-r01", "saulArm", "overall-survival", "saulBellmunt",
    "In SAUL post-platinum advanced urothelial carcinoma (n = 888), patients with 0 to 1 risk factors in the new prognostic model (n = 271) had a median overall survival of 18.6 months (95% CI 18 to not reached).",
  ],
  [
    "p565-saul-t3-med-r2", "saulArm", "overall-survival", "saulBellmunt",
    "In SAUL post-platinum advanced urothelial carcinoma (n = 888), patients with 2 risk factors in the new prognostic model (n = 215) had a median overall survival of 10.4 months (95% CI 8.2 to 13.9).",
  ],
  [
    "p565-saul-t3-med-r34", "saulArm", "overall-survival", "saulBellmunt",
    "In SAUL post-platinum advanced urothelial carcinoma (n = 888), patients with 3 to 4 risk factors in the new prognostic model (n = 304) had a median overall survival of 4.8 months (95% CI 4 to 6.1).",
  ],
  [
    "p565-saul-t3-med-r57", "saulArm", "overall-survival", "saulBellmunt",
    "In SAUL post-platinum advanced urothelial carcinoma (n = 888), patients with 5 to 7 risk factors in the new prognostic model (n = 98) had a median overall survival of 2.1 months (95% CI 1.5 to 2.6).",
  ],
  [
    "p565-saul-t3-bell-med-0", "saulArm", "overall-survival", "saulBellmuntScore",
    "In SAUL post-platinum advanced urothelial carcinoma, patients with 0 Bellmunt risk factors (n = 257) had a median overall survival of 18 months (95% CI 14.2 to not reached).",
  ],
  [
    "p565-saul-t3-bell-med-1", "saulArm", "overall-survival", "saulBellmuntScore",
    "In SAUL post-platinum advanced urothelial carcinoma, patients with 1 Bellmunt risk factor (n = 339) had a median overall survival of 9 months (95% CI 7.8 to 11.2).",
  ],
  [
    "p565-saul-t3-bell-med-2", "saulArm", "overall-survival", "saulBellmuntScore",
    "In SAUL post-platinum advanced urothelial carcinoma, patients with 2 Bellmunt risk factors (n = 201) had a median overall survival of 3.5 months (95% CI 2.9 to 4.4).",
  ],
  [
    "p565-saul-t3-bell-med-3", "saulArm", "overall-survival", "saulBellmuntScore",
    "In SAUL post-platinum advanced urothelial carcinoma, patients with 3 Bellmunt risk factors (n = 31) had a median overall survival of 2.2 months (95% CI 1.2 to 2.8).",
  ],
  [
    "p565-saul-t3-18m-r01", "saulArm", "overall-survival", "saulBellmunt",
    "In SAUL post-platinum advanced urothelial carcinoma (n = 888), patients with 0 to 1 risk factors in the new prognostic model (n = 271) had an 18-month overall survival rate of 52% (95% CI 36.2 to 65.6).",
  ],
  [
    "p565-saul-t3-18m-r2", "saulArm", "overall-survival", "saulBellmunt",
    "In SAUL post-platinum advanced urothelial carcinoma (n = 888), patients with 2 risk factors in the new prognostic model (n = 215) had an 18-month overall survival rate of 39.9% (95% CI 31.7 to 47.9).",
  ],
  [
    "p565-saul-t3-18m-r34", "saulArm", "overall-survival", "saulBellmunt",
    "In SAUL post-platinum advanced urothelial carcinoma (n = 888), patients with 3 to 4 risk factors in the new prognostic model (n = 304) had an 18-month overall survival rate of 21% (95% CI 15.3 to 27.4).",
  ],
  [
    "p565-saul-t3-18m-r57", "saulArm", "overall-survival", "saulBellmunt",
    "In SAUL post-platinum advanced urothelial carcinoma (n = 888), patients with 5 to 7 risk factors in the new prognostic model (n = 98) had an 18-month overall survival rate of 4.5% (95% CI 1.1 to 11.8).",
  ],
  [
    "p565-saul-t3-bell-18m-0", "saulArm", "overall-survival", "saulBellmuntScore",
    "In SAUL post-platinum advanced urothelial carcinoma, patients with 0 Bellmunt risk factors (n = 257) had an 18-month overall survival rate of 49.2% (95% CI 36.7 to 60.5).",
  ],
  [
    "p565-saul-t3-bell-18m-1", "saulArm", "overall-survival", "saulBellmuntScore",
    "In SAUL post-platinum advanced urothelial carcinoma, patients with 1 Bellmunt risk factor (n = 339) had an 18-month overall survival rate of 37.3% (95% CI 31 to 43.7).",
  ],
  [
    "p565-saul-t3-bell-18m-2", "saulArm", "overall-survival", "saulBellmuntScore",
    "In SAUL post-platinum advanced urothelial carcinoma, patients with 2 Bellmunt risk factors (n = 201) had an 18-month overall survival rate of 13.2% (95% CI 7.9 to 20.1).",
  ],
  [
    "p565-saul-t3-bell-18m-3", "saulArm", "overall-survival", "saulBellmuntScore",
    "In SAUL post-platinum advanced urothelial carcinoma, the 18-month overall survival rate for patients with 3 Bellmunt risk factors (n = 31) was printed as not reached (not estimable).",
  ],

  // --- PMID 36631725: KRISTINE biomarkers (NCT02131064) ---
  [
    "p565-kristine-itt-pcr", "kristineRct", "pathologic-complete-response", "kristineItt",
    "In KRISTINE (stage II to III HER2-positive early breast cancer, N = 444), pathological complete response was lower with neoadjuvant T-DM1 + P (99/223, 44.4%) than with TCH + P (123/221, 55.7%; absolute difference -11.3 percentage points, 95% CI -20.5 to -2.0, P = 0.016).",
  ],
  [
    "p565-kristine-postsurg-chemo", "kristineRct", "treatment-received", "kristinePostSurgery",
    "In KRISTINE, physician-discretion post-surgical chemotherapy was administered to 50/204 patients (24.5%) in the T-DM1 + P arm (41/124 [33.1%] with residual disease and 9/80 [11.3%] with pCR) and to no patients in the TCH + P arm.",
  ],
  [
    "p565-kristine-mv-tx", "kristineRct", "pathologic-complete-response", "kristineSubgroup",
    "In the KRISTINE complete-case multivariable logistic model for pCR (n = 314), the adjusted odds ratio for T-DM1 + P (n = 154) versus TCH + P (n = 160) was 0.68 (95% CI 0.41 to 1.12, crossing no effect).",
  ],
  [
    "p565-kristine-mv-her2e", "kristinePooled", "pathologic-complete-response", "kristineSubgroup",
    "In the KRISTINE complete-case multivariable logistic model (n = 314, pooled across arms), PAM50 HER2-enriched subtype (n = 177) versus other subtypes (n = 137) had an adjusted pCR odds ratio of 4.02 (95% CI 2.41 to 6.70).",
  ],
  [
    "p565-kristine-mv-ratio", "kristinePooled", "pathologic-complete-response", "kristineSubgroup",
    "In the KRISTINE complete-case multivariable logistic model (n = 314, pooled across arms), HER2 gene ratio ≥ 4 (n = 243) versus 2 to 4 (n = 71) had an adjusted pCR odds ratio of 4.08 (95% CI 2.12 to 7.84).",
  ],
  [
    "p565-kristine-mv-pdl1", "kristinePooled", "pathologic-complete-response", "kristineSubgroup",
    "In the KRISTINE complete-case multivariable logistic model (n = 314, pooled across arms), PD-L1 immune-cell positivity IC 1, 2, 3 (n = 142) versus IC 0 (n = 172) had an adjusted pCR odds ratio of 2.48 (95% CI 1.48 to 4.14).",
  ],
  [
    "p565-kristine-uni-pik3ca", "kristinePooled", "pathologic-complete-response", "kristineSubgroup",
    "In KRISTINE pooled univariate analysis across both arms, PIK3CA-mutated tumours achieved pCR in 48/114 patients (42.1%) versus 167/311 (53.7%) for non-mutated tumours (OR 0.6, 95% CI 0.4 to 1.0).",
  ],
  [
    "p565-kristine-uni-her2-mrna", "kristinePooled", "pathologic-complete-response", "kristineSubgroup",
    "In KRISTINE pooled univariate analysis across both arms, HER2 mRNA expression above median achieved pCR in 124/215 patients (57.7%) versus 93/215 (43.3%) at or below median (OR 1.8, 95% CI 1.2 to 2.6).",
  ],
  [
    "p565-kristine-uni-her3-mrna", "kristinePooled", "pathologic-complete-response", "kristineSubgroup",
    "In KRISTINE pooled univariate analysis across both arms, HER3 mRNA expression above median achieved pCR in 87/213 patients (40.8%) versus 130/217 (59.9%) at or below median (OR 0.5, 95% CI 0.3 to 0.7).",
  ],
  [
    "p565-kristine-uni-her2-ratio", "kristinePooled", "pathologic-complete-response", "kristineSubgroup",
    "In KRISTINE pooled univariate analysis across both arms, HER2 gene ratio ≥ 4 achieved pCR in 187/324 patients (57.7%) versus 25/97 (25.8%) for ratio 2 to 4 (OR 3.9, 95% CI 2.4 to 6.5).",
  ],
  [
    "p565-kristine-uni-her2-hscore", "kristinePooled", "pathologic-complete-response", "kristineSubgroup",
    "In KRISTINE pooled univariate analysis across both arms, HER2 H-score at or above median achieved pCR in 148/240 patients (61.7%) versus 74/204 (36.3%) below median (OR 2.8, 95% CI 1.9 to 4.2).",
  ],
  [
    "p565-kristine-uni-her2-ihc", "kristinePooled", "pathologic-complete-response", "kristineSubgroup",
    "In KRISTINE pooled univariate analysis across both arms, HER2 IHC3+ tumours achieved pCR in 215/389 patients (55.3%) versus 7/55 (12.7%) for IHC1+/2+ tumours (OR 8.5, 95% CI 3.7 to 19.2).",
  ],
  [
    "p565-kristine-uni-her2-homog", "kristinePooled", "pathologic-complete-response", "kristineSubgroup",
    "In KRISTINE pooled univariate analysis across both arms, homogeneous HER2 staining achieved pCR in 203/359 patients (56.5%) versus 19/85 (22.4%) for non-homogeneous staining (OR 4.5, 95% CI 2.6 to 7.8).",
  ],
  [
    "p565-kristine-uni-erpr", "kristinePooled", "pathologic-complete-response", "kristineSubgroup",
    "In KRISTINE pooled univariate analysis across both arms, centrally hormone receptor-positive tumours achieved pCR in 102/259 patients (39.4%) versus 120/185 (64.9%) for negative or unknown tumours (OR 0.4, 95% CI 0.2 to 0.5).",
  ],
  [
    "p565-kristine-uni-pam50", "kristinePooled", "pathologic-complete-response", "kristineSubgroup",
    "In KRISTINE pooled univariate analysis across both arms, PAM50 HER2-enriched tumours achieved pCR in 131/194 patients (67.5%) versus 47/160 (29.4%) for other subtypes (OR 5.0, 95% CI 3.2 to 7.9).",
  ],
  [
    "p565-kristine-uni-pdl1-ihc", "kristinePooled", "pathologic-complete-response", "kristineSubgroup",
    "In KRISTINE pooled univariate analysis across both arms, PD-L1 IHC IC 1, 2, 3 tumours achieved pCR in 101/173 patients (58.4%) versus 101/223 (45.3%) for IC 0 tumours (OR 1.7, 95% CI 1.1 to 2.5).",
  ],
  [
    "p565-kristine-uni-stils", "kristinePooled", "pathologic-complete-response", "kristineSubgroup",
    "In KRISTINE pooled univariate analysis across both arms, stromal TILs > 10% achieved pCR in 102/178 patients (57.3%) versus 119/262 (45.4%) for ≤ 10% (OR 1.6, 95% CI 1.1 to 2.4).",
  ],
  [
    "p565-kristine-uni-ttils", "kristinePooled", "pathologic-complete-response", "kristineSubgroup",
    "In KRISTINE pooled univariate analysis across both arms, tumour mass TILs > 10% achieved pCR in 18/27 patients (66.7%) versus 201/410 (49.0%) for ≤ 10% (OR 2.1, 95% CI 0.9 to 4.7, crossing no effect).",
  ],
  [
    "p565-kristine-uni-teff", "kristinePooled", "pathologic-complete-response", "kristineSubgroup",
    "In KRISTINE pooled univariate analysis across both arms, T-effector immune signature above median achieved pCR in 112/201 patients (55.7%) versus 90/202 (44.6%) at or below median (OR 1.6, 95% CI 1.1 to 2.3).",
  ],
  [
    "p565-kristine-uni-3gene", "kristinePooled", "pathologic-complete-response", "kristineSubgroup",
    "In KRISTINE pooled univariate analysis across both arms, the PD-L1/IFNG/CXCL9 immune signature above median achieved pCR in 111/201 patients (55.2%) versus 91/202 (45.0%) at or below median (OR 1.5, 95% CI 1.0 to 2.2).",
  ],
  [
    "p565-kristine-uni-fcy2a", "kristinePooled", "pathologic-complete-response", "kristineSubgroup",
    "In KRISTINE pooled univariate analysis across both arms, FCγR IIA AA genotype achieved pCR in 64/133 patients (48.1%) versus 145/285 (50.9%) for other genotypes (OR 0.9, 95% CI 0.6 to 1.4, crossing no effect).",
  ],
  [
    "p565-kristine-uni-fcy3a", "kristinePooled", "pathologic-complete-response", "kristineSubgroup",
    "In KRISTINE pooled univariate analysis across both arms, FCγR IIIA CC genotype achieved pCR in 23/41 patients (56.1%) versus 186/377 (49.3%) for other genotypes (OR 1.3, 95% CI 0.7 to 2.5, crossing no effect).",
  ],
  [
    "p565-kristine-efs-her2ihc", "kristinePooled", "event-free-survival", "kristineEfs",
    "In KRISTINE pooled across both arms, HER2 IHC 3+ (n = 389; 30 events) versus HER2 IHC 2+ (n = 53; 14 events) had an unstratified event-free survival HR of 0.23 (95% CI 0.12 to 0.44).",
  ],
  [
    "p565-kristine-efs-pdl1", "kristinePooled", "event-free-survival", "kristineEfs",
    "In KRISTINE pooled across both arms (n = 396), PD-L1 IHC IC 1/2/3 (n = 173; 11 events) versus IC 0 (n = 223; 25 events) had an unstratified event-free survival HR of 0.55 (95% CI 0.27 to 1.11, crossing no effect).",
  ],
  [
    "p565-kristine-efs-pik3ca", "kristinePooled", "event-free-survival", "kristineEfs",
    "In KRISTINE pooled across both arms, PIK3CA-mutated (n = 114; 14 events) versus non-mutated tumours (n = 312; 29 events) had an unstratified event-free survival HR of 1.34 (95% CI 0.71 to 2.53, crossing no effect).",
  ],
  [
    "p565-kristine-efs-pam50", "kristinePooled", "event-free-survival", "kristineEfs",
    "In KRISTINE pooled post hoc analysis across both arms (n = 354), PAM50 HER2-enriched (n = 194; 13 events) versus non-HER2-enriched tumours (n = 160; 25 events) had an unstratified event-free survival HR of 0.39 (95% CI 0.20 to 0.76).",
  ],
  [
    "p565-kristine-efs3y-her2ihc", "kristinePooled", "event-free-survival", "kristineEfs",
    "In KRISTINE pooled across both arms, 3-year event-free survival was 92.0% (95% CI 89.3 to 94.8) for HER2 IHC 3+ (n = 389) and 71.6% (95% CI 59.0 to 84.3) for HER2 IHC 2+ (n = 53).",
  ],
  [
    "p565-kristine-efs3y-pdl1", "kristinePooled", "event-free-survival", "kristineEfs",
    "In KRISTINE pooled across both arms, 3-year event-free survival was 93.4% (95% CI 89.6 to 97.2) for PD-L1 IC 1/2/3 (n = 173) and 88.0% (95% CI 83.6 to 92.4) for PD-L1 IC 0 (n = 223).",
  ],
  [
    "p565-kristine-efs3y-pik3ca", "kristinePooled", "event-free-survival", "kristineEfs",
    "In KRISTINE pooled across both arms, 3-year event-free survival was 87.4% (95% CI 81.0 to 93.8) for PIK3CA-mutated (n = 114) and 90.3% (95% CI 86.9 to 93.6) for non-mutated tumours (n = 312).",
  ],
  [
    "p565-kristine-efs3y-pam50", "kristinePooled", "event-free-survival", "kristineEfs",
    "In KRISTINE pooled post hoc analysis across both arms, 3-year event-free survival was 92.7% (95% CI 88.9 to 96.5) for PAM50 HER2-enriched (n = 194) and 83.5% (95% CI 77.6 to 89.4) for non-HER2-enriched tumours (n = 160).",
  ],

  // --- PMID 36647745: SWOG S0226 DiviTum TKa (NCT00075764) ---
  [
    "p565-s0226-bl-pfs-hr", "s0226Pooled", "progression-free-survival", "s0226Surv",
    "In SWOG S0226 postmenopausal HR-positive metastatic breast cancer (n = 382 patients with baseline < 21-day serum sample, pooled arms), baseline serum TKa ≥ 250 DuA (n = 172) versus < 250 DuA was associated with shorter progression-free survival (HR 1.61, 95% CI 1.30 to 1.99, p < 0.001).",
  ],
  [
    "p565-s0226-bl-pfs-med", "s0226Pooled", "progression-free-survival", "s0226Surv",
    "In SWOG S0226 postmenopausal HR-positive metastatic breast cancer (n = 382 patients with baseline < 21-day serum sample, pooled arms), median progression-free survival was 11.7 months with baseline serum TKa ≥ 250 DuA (n = 172) versus 16.7 months with TKa < 250 DuA (p < 0.001).",
  ],
  [
    "p565-s0226-bl-os-hr", "s0226Pooled", "overall-survival", "s0226Surv",
    "In SWOG S0226 postmenopausal HR-positive metastatic breast cancer (n = 382 patients with baseline serum sample, pooled arms), baseline serum TKa ≥ 250 DuA (n = 172) versus < 250 DuA was associated with shorter overall survival (HR 2.22, 95% CI 1.75 to 2.83, p < 0.001).",
  ],
  [
    "p565-s0226-bl-os-med", "s0226Pooled", "overall-survival", "s0226Surv",
    "In SWOG S0226 postmenopausal HR-positive metastatic breast cancer (n = 382 patients with baseline serum sample, pooled arms), median overall survival was 34.0 months with baseline serum TKa ≥ 250 DuA (n = 172) versus 59.9 months with TKa < 250 DuA (p < 0.001).",
  ],
  [
    "p565-s0226-fu1-pfs-med", "s0226Pooled", "progression-free-survival", "s0226Surv",
    "In SWOG S0226 postmenopausal HR-positive metastatic breast cancer (first follow-up 21 to 70 days, per-patient landmark analysis, pooled arms), median progression-free survival was 7.7 months with serum TKa ≥ 250 DuA versus 17.5 months with TKa < 250 DuA (p < 0.001).",
  ],
  [
    "p565-s0226-fu1-os-med", "s0226Pooled", "overall-survival", "s0226Surv",
    "In SWOG S0226 postmenopausal HR-positive metastatic breast cancer (first follow-up 21 to 70 days, per-patient landmark analysis, pooled arms), median overall survival was 27.4 months with serum TKa ≥ 250 DuA versus 56.6 months with TKa < 250 DuA (p < 0.001).",
  ],

  // --- PMID 36649570: SWOG S8814 SET2,3 & RS (NCT00929591) ---
  [
    "p565-s8814-set-adj-tx", "s8814Pooled", "disease-free-survival", "s8814Prognostic",
    "In the SWOG S8814 retrospective subset of postmenopausal node-positive ER-positive breast cancer (n = 283; 57 events in years 0 to 5), continuous SET2,3 index adjusted for treatment arm was associated with disease-free survival (HR 0.46 per unit, 95% CI 0.32 to 0.66, P < 0.001).",
  ],
  [
    "p565-s8814-mv-set", "s8814Pooled", "disease-free-survival", "s8814Prognostic",
    "In SWOG S8814 multivariable Cox analysis adjusting for treatment arm and Recurrence Score (n = 283; 57 events in years 0 to 5), continuous SET2,3 index had a disease-free survival HR of 0.48 per unit (95% CI 0.34 to 0.68, P < 0.001).",
  ],
  [
    "p565-s8814-mv-rs", "s8814Pooled", "disease-free-survival", "s8814Prognostic",
    "In SWOG S8814 multivariable Cox analysis adjusting for treatment arm and SET2,3 index (n = 283; 57 events in years 0 to 5), continuous Recurrence Score (RS) had a disease-free survival HR of 1.28 per 10 units (95% CI 1.14 to 1.44, P < 0.001).",
  ],
  [
    "p565-s8814-set-rs-low", "s8814Pooled", "disease-free-survival", "s8814Prognostic",
    "In the SWOG S8814 subset with Recurrence Score (RS) ≤ 25 (n = 175, years 0 to 5), continuous SET2,3 index adjusted for treatment arm had a disease-free survival HR of 0.34 per unit (95% CI 0.18 to 0.62, P < 0.001).",
  ],
  [
    "p565-s8814-set-rs-high", "s8814Pooled", "disease-free-survival", "s8814Prognostic",
    "In the SWOG S8814 subset with Recurrence Score (RS) > 25 (n = 108, years 0 to 5), continuous SET2,3 index adjusted for treatment arm had a disease-free survival HR of 0.53 per unit (95% CI 0.33 to 0.84, P = 0.007).",
  ],
  [
    "p565-s8814-mv-bpi-05", "s8814Pooled", "disease-free-survival", "s8814Prognostic",
    "In SWOG S8814 multivariable Cox analysis adjusting for treatment arm and Recurrence Score (n = 283; 57 events in years 0 to 5), continuous Baseline Prognostic Index (BPI) had a disease-free survival HR of 0.45 per unit (95% CI 0.31 to 0.64, P < 0.001).",
  ],
  [
    "p565-s8814-mv-bpi-gt5", "s8814Pooled", "disease-free-survival", "s8814Late",
    "In SWOG S8814 multivariable Cox analysis adjusting for treatment arm and Recurrence Score (n = 283), continuous Baseline Prognostic Index (BPI) remained associated with disease-free survival after 5 years (HR 0.50 per unit, P = 0.001).",
  ],
  [
    "p565-s8814-mv-seterpr-05", "s8814Pooled", "disease-free-survival", "s8814Prognostic",
    "In SWOG S8814 multivariable Cox analysis adjusting for treatment arm and Recurrence Score (n = 283; 57 events in years 0 to 5), continuous SETER/PR index had a disease-free survival HR of 0.65 per unit (95% CI 0.46 to 0.92, P = 0.014).",
  ],
  [
    "p565-s8814-set-chemo-interaction", "s8814Rct", "disease-free-survival", "s8814Interaction",
    "In the SWOG S8814 retrospective subset (n = 283; 57 events in years 0 to 5), the interaction test between continuous SET2,3 index and CAF chemotherapy followed by tamoxifen versus tamoxifen alone was not statistically significant (interaction P = 0.77), which is not proof of equal chemotherapy benefit.",
  ],
  [
    "p565-s8814-dfs5y-tam", "s8814Pooled", "disease-free-survival", "s8814Prognostic",
    "In the SWOG S8814 SET2,3 subset receiving tamoxifen alone, 5-year disease-free survival was 91.4% (95% CI 80.5 to 96.3) with high SET2,3 versus 71.2% (95% CI 57.8 to 81.0) with low SET2,3 (P = 0.0026).",
  ],
  [
    "p565-s8814-dfs5y-caft", "s8814Pooled", "disease-free-survival", "s8814Prognostic",
    "In the SWOG S8814 SET2,3 subset receiving CAF chemotherapy followed by tamoxifen, 5-year disease-free survival was 89.5% (95% CI 80.8 to 94.4) with high SET2,3 versus 68.0% (95% CI 56.4 to 77.1) with low SET2,3 (P = 0.0005).",
  ],
  [
    "p565-s8814-dfs5y-concordant-low", "s8814Pooled", "disease-free-survival", "s8814Prognostic",
    "In the SWOG S8814 SET2,3 subset with concordant favourable scores (RS ≤ 25 and high SET2,3; n = 93 of 283 [33%]), 5-year disease-free survival was 97%.",
  ],
  [
    "p565-s8814-dfs5y-concordant-high", "s8814Pooled", "disease-free-survival", "s8814Prognostic",
    "In the SWOG S8814 SET2,3 subset with concordant high-risk scores (RS > 25 and low SET2,3; n = 55 of 108 [51%] with RS > 25), 5-year disease-free survival was 53% in the Abstract (with a lower approximate figure reported in Results).",
  ],
];

const PROGNOSTIC_KIND_IDS = new Set([
  "p565-saul-mv1-ecog", "p565-saul-mv1-hb", "p565-saul-mv1-liver", "p565-saul-mv1-tflc",
  "p565-saul-mv1-nlr", "p565-saul-mv1-pdl1", "p565-saul-mv1-alp", "p565-saul-mv1-bone", "p565-saul-mv1-tnm",
  "p565-saul-mv2-ecog", "p565-saul-mv2-hb", "p565-saul-mv2-liver", "p565-saul-mv2-tflc",
  "p565-saul-mv2-nlr", "p565-saul-mv2-bone", "p565-saul-mv2-alp",
  "p565-saul-t3-med-r01", "p565-saul-t3-med-r2", "p565-saul-t3-med-r34", "p565-saul-t3-med-r57",
  "p565-saul-t3-bell-med-0", "p565-saul-t3-bell-med-1", "p565-saul-t3-bell-med-2", "p565-saul-t3-bell-med-3",
  "p565-saul-t3-18m-r01", "p565-saul-t3-18m-r2", "p565-saul-t3-18m-r34", "p565-saul-t3-18m-r57",
  "p565-saul-t3-bell-18m-0", "p565-saul-t3-bell-18m-1", "p565-saul-t3-bell-18m-2", "p565-saul-t3-bell-18m-3",
  "p565-s0226-bl-pfs-hr", "p565-s0226-bl-pfs-med", "p565-s0226-bl-os-hr", "p565-s0226-bl-os-med",
  "p565-s0226-fu1-pfs-med", "p565-s0226-fu1-os-med",
  "p565-s8814-set-adj-tx", "p565-s8814-mv-set", "p565-s8814-mv-rs", "p565-s8814-set-rs-low",
  "p565-s8814-set-rs-high", "p565-s8814-mv-bpi-05", "p565-s8814-mv-bpi-gt5", "p565-s8814-mv-seterpr-05",
  "p565-s8814-dfs5y-tam", "p565-s8814-dfs5y-caft", "p565-s8814-dfs5y-concordant-low", "p565-s8814-dfs5y-concordant-high",
]);

/** Pooled KRISTINE biomarker groups are prognostic associations, like the SAUL, S0226 and S8814 markers above. */
const isPrognostic = (r: PoolRow) =>
  PROGNOSTIC_KIND_IDS.has(r.id) || r.id.startsWith("p565-kristine-uni-") || r.id.startsWith("p565-kristine-efs")
  || ["p565-kristine-mv-her2e", "p565-kristine-mv-ratio", "p565-kristine-mv-pdl1"].includes(r.id);

export const pool565 = definePool({
  pool: 565,
  results: batch,
  additions,
  designs,
  limits,
  readings,
  rules: {
    applicability(r, { limit }) {
      const notes: Record<string, string> = {};
      if ("subgroup" in r && r.subgroup && !r.subgroup.prespecified) notes.subgroup = limit;
      if ("analysis" in r && (r.analysis === "exploratory" || r.analysis === "post-hoc")) notes.analysis = limit;
      if (intervalSpansOne(r)) notes.imprecise = limit;
      if ("effectTime" in r && r.effectTime) notes["time-specific"] = limit;
      return notes;
    },
    kind(r, { design }) {
      if (r.endpointType === "safety") return "safety";
      if (r.id === "p565-kristine-itt-pcr") return "effect";
      if (isPrognostic(r)) return "prognosis";
      if (design.comparatorKind === "none" || descriptiveAnalysis(r)) return "rate";
      return "rate";
    },
    inference(r) {
      if (r.id === "p565-kristine-itt-pcr") return "randomized-comparison";
      if (r.id === "p565-kristine-mv-tx" || r.id === "p565-s8814-set-chemo-interaction") return "randomized-subgroup";
      if (r.id === "p565-kristine-postsurg-chemo") return "rate-description";
      if (r.groupBasis === "single-group") return "single-arm";
      return "prognostic-association";
    },
    uncontrolled: {
      when: (r, { design }) => design.comparatorKind === "none" && r.groupBasis === "single-group",
      note: "Single-arm cohort without a concurrent control group.",
    },
  },
});
