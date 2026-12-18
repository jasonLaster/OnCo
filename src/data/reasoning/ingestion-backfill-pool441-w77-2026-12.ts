import type { Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool441-w77-2026-12.json";
import { definePool, intervalSpansOne, type PoolDesign } from "./ingestion-pool";

// Pool 441 (wave 2026-12-w77):
// - PMID 39785866 (PMC11994999; Elliott et al., Clin Cancer Res 2025; LIBERATE NCT03702309): retrospective
//   single-centre clinical validation of a tumour-informed WGS-designed structural-variant multiplex dPCR ctDNA
//   assay (Pathlight, SAGA Dx) in 100 women with stage I to III early-stage breast cancer receiving neoadjuvant
//   systemic therapy (28 TNBC, 33 ER+/HER2-, 39 HER2+; 568 longitudinal plasma timepoints; median follow-up
//   3.3 years from baseline). Baseline, preoperative and postoperative ctDNA detection rates, pre-C2/mid-NAT/
//   preoperative/postoperative/follow-up recurrence associations (DRFI, iDFI, landmark recurrence), and clinical
//   lead time to distant recurrence are wired into breast-survivorship. Analytical LoD95/specificity studies,
//   Genomics England 100,000 Genomes somatic SV burden and OS analyses, WGS design feasibility, baseline VAF
//   correlations, subtype/stage detection breakdowns, RCB/stage distributions and abstract-vs-Results sensitivity
//   comparison remain cleanly unbound at paper level.
// - PMID 38793063 (PMC11122407; Seager et al., J Pers Med 2024): retrospective age- and stage-matched cohort of
//   22 women with stage I to III triple-negative breast cancer treated with neoadjuvant chemotherapy alone
//   (NAC, n = 14) or neoadjuvant chemotherapy plus pembrolizumab (NAC+I, n = 8) with targeted RNA-seq immune
//   profiling of 395 immune genes. Overall pCR, NAC+I vs NAC pCR comparison, and stated null OS/RFS comparisons
//   are wired into tnbc-residual. Baseline TME biomarker comparisons (including baseline PD-L1 imbalance),
//   chemotherapy relative dose intensity summaries, within-arm TME biomarker trends, and within-arm differential
//   gene expression screens (Table 2; no treatment-by-biomarker interaction test) stay unbound at paper level.

const earlyBreastNat: Situation = {
  cancer: "breast-cancer",
  clinicalStage: ["I", "II", "III"],
  phase: ["neoadjuvant"],
};

const earlyBreastPostNat: Situation = {
  cancer: "breast-cancer",
  clinicalStage: ["I", "II", "III"],
  phase: ["post-neoadjuvant"],
  surveillanceContext: ["asymptomatic-curative-follow-up"],
};

const neoadjuvantTnbc: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  clinicalStage: ["I", "II", "III"],
  phase: ["neoadjuvant"],
};

const obs = (id: string) => ({ kind: "observation", id }) as const;
const strat = (id: string) => ({ kind: "strategy", id }) as const;

const additions = {
  "breast-survivorship": {
    claims: [],
    bindings: [],
    defeaters: [],
    cohorts: [
      {
        id: "p441-elliott-ge-pancancer",
        n: 16247,
        description:
          "Genomics England 100,000 Genomes Project (National Genomic Research Library v5.1 / release v18) pan-cancer paired tumour-normal WGS cohort evaluated for somatic structural variant burden.",
      },
      {
        id: "p441-elliott-ge-breast",
        n: 3009,
        containedIn: "p441-elliott-ge-pancancer",
        description:
          "Genomics England 100,000 Genomes Project breast cancer subset evaluated for somatic structural variant burden and overall survival.",
      },
      {
        id: "p441-elliott-ge-breast-subtype",
        n: 1180,
        containedIn: "p441-elliott-ge-breast",
        description:
          "Genomics England 100,000 Genomes Project breast cancer subset with available ER and HER2 receptor status.",
      },
      {
        id: "p441-elliott-ebc-screened",
        n: 111,
        description:
          "Princess Margaret Cancer Centre / LIBERATE (NCT03702309) early-stage breast cancer participants whose FFPE tumour specimens underwent Pathlight WGS structural-variant assay preparation (105 of 111 successfully designed; 6 failed with fewer than 4 SVs).",
      },
      {
        id: "p441-elliott-ebc",
        n: 100,
        containedIn: "p441-elliott-ebc-screened",
        description:
          "Princess Margaret Cancer Centre / LIBERATE (NCT03702309) retrospective clinical validation cohort of 100 women with stage I to III early-stage breast cancer receiving neoadjuvant systemic therapy (28 TNBC, 33 ER+/HER2-, 39 HER2+; 568 plasma timepoints; median follow-up 3.3 years from baseline).",
      },
      {
        id: "p441-elliott-ebc-baseline",
        n: 95,
        containedIn: "p441-elliott-ebc",
        description:
          "Participants in the Elliott et al. early-stage breast cancer cohort with baseline pre-treatment plasma samples available for structural-variant ctDNA testing (5 of 100 lacked baseline plasma).",
      },
      {
        id: "p441-elliott-ebc-prec2",
        n: 77,
        containedIn: "p441-elliott-ebc",
        description:
          "Participants in the Elliott et al. early-stage breast cancer cohort with evaluable pre-cycle 2 on-treatment plasma samples for ctDNA clearance assessment (12 cleared, 65 not cleared).",
      },
      {
        id: "p441-elliott-ebc-midnat",
        n: 73,
        containedIn: "p441-elliott-ebc",
        description:
          "Participants in the Elliott et al. early-stage breast cancer cohort with evaluable mid-neoadjuvant therapy plasma samples for ctDNA clearance assessment (32 cleared, 41 not cleared).",
      },
      {
        id: "p441-elliott-ebc-preop",
        n: 38,
        containedIn: "p441-elliott-ebc",
        description:
          "Participants in the Elliott et al. early-stage breast cancer cohort with preoperative plasma samples collected at the last cycle or after finishing neoadjuvant therapy before surgery.",
      },
      {
        id: "p441-elliott-ebc-postop",
        n: 34,
        containedIn: "p441-elliott-ebc",
        description:
          "Participants in the Elliott et al. early-stage breast cancer cohort with postoperative landmark plasma samples collected within 60 days after definitive surgery.",
      },
      {
        id: "p441-elliott-ebc-leadtime",
        n: 19,
        containedIn: "p441-elliott-ebc",
        description:
          "Nineteen of 24 participants with clinical recurrence in the Elliott et al. cohort who had postoperative and/or adjuvant follow-up plasma samples evaluable for ctDNA lead time (including 2 local recurrences without ctDNA detection).",
      },
    ],
  },
  "tnbc-residual": {
    claims: [],
    bindings: [],
    defeaters: [],
    cohorts: [
      {
        id: "p441-seager-tnbc-all",
        n: 22,
        description:
          "Retrospective age- and stage-matched cohort (BDR 162722) of 22 women with stage I to III triple-negative breast cancer and pre-treatment FFPE tumour RNA-seq immune profiling (395 immune genes), comparing neoadjuvant chemotherapy alone (n = 14) and neoadjuvant chemotherapy plus pembrolizumab (n = 8).",
      },
      {
        id: "p441-seager-tnbc-nac",
        n: 14,
        containedIn: "p441-seager-tnbc-all",
        description:
          "Fourteen women with stage I to III triple-negative breast cancer treated with neoadjuvant chemotherapy alone (only 2 received carboplatin), matched 1:2 or 1:1 on age and stage to NAC+I cases.",
      },
      {
        id: "p441-seager-tnbc-naci",
        n: 8,
        containedIn: "p441-seager-tnbc-all",
        description:
          "Eight women with stage I to III triple-negative breast cancer treated with neoadjuvant chemotherapy plus pembrolizumab (mean 7.3 pembrolizumab cycles).",
      },
    ],
  },
};

const designs = {
  baselineRate: {
    slice: "breast-survivorship",
    population: earlyBreastNat,
    intervention: [obs("sv-dpcr-ctdna-baseline-testing")],
    comparator: [],
    comparatorKind: "none",
    regimen: "Pathlight tumour-informed structural-variant dPCR ctDNA test before neoadjuvant systemic therapy",
  },
  prec2Contrast: {
    slice: "breast-survivorship",
    population: earlyBreastNat,
    intervention: [obs("pre-c2-ctdna-persistent")],
    comparator: [obs("pre-c2-ctdna-cleared")],
    comparatorKind: "observation",
    regimen: "Persistent versus cleared structural-variant ctDNA prior to cycle 2 of neoadjuvant systemic therapy",
  },
  prec2RcbContrast: {
    slice: "breast-survivorship",
    population: earlyBreastPostNat,
    intervention: [obs("pre-c2-ctdna-with-residual-disease")],
    comparator: [obs("pre-c2-ctdna-cleared-or-pcr")],
    comparatorKind: "observation",
    regimen: "Pre-cycle 2 structural-variant ctDNA detection combined with surgical residual cancer burden status",
  },
  midnatContrast: {
    slice: "breast-survivorship",
    population: earlyBreastNat,
    intervention: [obs("mid-nat-ctdna-persistent")],
    comparator: [obs("mid-nat-ctdna-cleared")],
    comparatorKind: "observation",
    regimen: "Persistent versus cleared structural-variant ctDNA at mid-neoadjuvant systemic therapy",
  },
  midnatRcbContrast: {
    slice: "breast-survivorship",
    population: earlyBreastPostNat,
    intervention: [obs("mid-nat-ctdna-persistent-by-rcb")],
    comparator: [obs("mid-nat-ctdna-cleared-by-rcb")],
    comparatorKind: "observation",
    regimen: "Mid-neoadjuvant structural-variant ctDNA clearance stratified by surgical residual cancer burden status",
  },
  preopRate: {
    slice: "breast-survivorship",
    population: earlyBreastNat,
    intervention: [obs("sv-dpcr-ctdna-preoperative-testing")],
    comparator: [],
    comparatorKind: "none",
    regimen: "Pathlight tumour-informed structural-variant dPCR ctDNA test before surgery after neoadjuvant therapy",
  },
  preopContrast: {
    slice: "breast-survivorship",
    population: earlyBreastNat,
    intervention: [obs("preoperative-ctdna-detected")],
    comparator: [obs("preoperative-ctdna-not-detected")],
    comparatorKind: "observation",
    regimen: "Preoperative structural-variant ctDNA detected versus not detected after neoadjuvant therapy",
  },
  postopRate: {
    slice: "breast-survivorship",
    population: earlyBreastPostNat,
    intervention: [obs("sv-dpcr-ctdna-postoperative-testing")],
    comparator: [],
    comparatorKind: "none",
    regimen: "Pathlight tumour-informed structural-variant dPCR ctDNA landmark test within 60 days after surgery",
  },
  postopLandmarkContrast: {
    slice: "breast-survivorship",
    population: earlyBreastPostNat,
    intervention: [obs("postoperative-landmark-ctdna-detected")],
    comparator: [obs("postoperative-landmark-ctdna-not-detected")],
    comparatorKind: "observation",
    regimen: "Postoperative landmark structural-variant ctDNA detected versus not detected within 60 days after surgery",
  },
  postopFollowupContrast: {
    slice: "breast-survivorship",
    population: earlyBreastPostNat,
    intervention: [obs("any-postoperative-or-followup-ctdna-detected")],
    comparator: [obs("no-postoperative-or-followup-ctdna-detected")],
    comparatorKind: "observation",
    regimen: "Binary ever-positive versus never-positive structural-variant ctDNA after surgery or during follow-up",
  },
  leadTimeRate: {
    slice: "breast-survivorship",
    population: earlyBreastPostNat,
    intervention: [obs("sv-dpcr-ctdna-surveillance-lead-time")],
    comparator: [],
    comparatorKind: "none",
    regimen: "Serial postoperative and adjuvant structural-variant dPCR ctDNA surveillance prior to distant recurrence",
  },
  seagerOverall: {
    slice: "tnbc-residual",
    population: neoadjuvantTnbc,
    intervention: [strat("neoadjuvant-chemotherapy-with-or-without-pembrolizumab")],
    comparator: [],
    comparatorKind: "none",
    regimen: "Neoadjuvant chemotherapy with or without pembrolizumab in stage I to III triple-negative breast cancer",
  },
  seagerArmContrast: {
    slice: "tnbc-residual",
    population: neoadjuvantTnbc,
    intervention: ["pembrolizumab", strat("neoadjuvant-chemotherapy")],
    comparator: [strat("neoadjuvant-chemotherapy")],
    comparatorKind: "active",
    regimen: "Neoadjuvant chemotherapy plus pembrolizumab (NAC+I) versus neoadjuvant chemotherapy alone (NAC)",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  elliottBaseline:
    "Retrospective single-centre validation cohort (n = 100; 95 with baseline plasma) pooling all three breast cancer receptor subtypes (ER-positive, HER2-positive and triple-negative). Six of 111 screened tumours failed WGS fingerprint design because fewer than 4 structural variants were detected, and baseline detection does not show whether ctDNA-guided care improves outcomes.",
  elliottOnTreatment:
    "Retrospective single-centre cohort pooling ER-positive, HER2-positive and triple-negative breast cancer with no adjustment for baseline stage or clinical confounders and no multiple-testing correction; initial clinical stage differed significantly between patients who did and did not clear ctDNA. Results were not returned to treating clinicians, so prognostic separation does not establish clinical utility for changing treatment.",
  elliottPreop:
    "Only 38 of 100 participants had preoperative plasma samples collected (largely during COVID-19 restrictions), giving limited statistical power and no adjustment for subtype, stage or residual disease burden.",
  elliottPostopLandmark:
    "Only 34 of 100 participants had postoperative landmark samples within 60 days after surgery (only 5 tested positive), yielding a wide confidence interval (1.09 to 49.79) without multivariable adjustment; the paper does not state the time origin for the postoperative landmark survival clock, and the study did not test whether intervening on postoperative ctDNA improves survival.",
  elliottPostopBinary:
    "Binary ever-positive versus never-positive surveillance analysis combines postoperative and follow-up blood draws across sparse COVID-19-era visits without time-dependent modelling and without reporting exact denominator counts; 5 of 24 patients with clinical recurrence lacked postsurgical samples, follow-up was short for ER-positive disease (median 2.9 years), and one baseline-negative patient with positive follow-up ctDNA had not relapsed after 342 days.",
  elliottLeadTime:
    "Only 19 of 24 patients with clinical recurrence had postsurgical plasma samples available for lead-time evaluation (5 lacked postsurgical blood draws), and neither of the 2 local recurrences was detected by ctDNA. Detecting relapse earlier on blood testing does not prove that earlier treatment improves survival.",
  seagerOverall:
    "Small retrospective single-institution matched series (n = 22) selected by availability of pre-treatment FFPE tumour tissue and combining patients treated with and without pembrolizumab.",
  seagerArm:
    "Very small retrospective non-randomised cohort (n = 22: 8 NAC+I versus 14 NAC) with imperfect stage matching and substantial baseline imbalances: baseline RNA-seq PD-L1 was higher in NAC+I (mean 61.5 versus 31, P = 0.04), only 2 of 14 NAC patients received carboplatin, White race differed (87.5% versus 28.6%), and survival outcomes print no follow-up duration, event counts, hazard ratios or p-values.",
} as const;

const ctdna: Endpoint = "ctdna-detection";
const drfi: Endpoint = "distant-metastasis";
const idfi: Endpoint = "invasive-breast-cancer-recurrence-free-interval";
const ttr: Endpoint = "time-to-recurrence";
const pcr: Endpoint = "pathologic-complete-response";
const os: Endpoint = "overall-survival";
const rfs: Endpoint = "recurrence-free-survival";

const elliott = "In the Elliott et al. Princess Margaret early-stage breast cancer cohort of 100 women receiving neoadjuvant therapy";
const seager = "In the Seager et al. retrospective matched cohort of 22 women with stage I to III triple-negative breast cancer";

export const pool441 = definePool({
  pool: 441,
  prefix: "p441-",
  results: batch,
  additions,
  designs,
  limits,
  readings: [
    [
      "elliott-baseline-ctdna",
      "baselineRate",
      ctdna,
      "elliottBaseline",
      `${elliott}, the Pathlight structural-variant digital PCR assay detected baseline ctDNA before treatment in 91 of 95 evaluable participants (96%).`,
    ],
    [
      "elliott-prec2-drfi",
      "prec2Contrast",
      drfi,
      "elliottOnTreatment",
      `${elliott} (median follow-up 3.3 years), ctDNA clearance prior to cycle 2 (12 cleared versus 65 persistent) was associated with longer distant recurrence-free interval (log-rank P = 0.047; hazard ratio undefined).`,
    ],
    [
      "elliott-prec2-rcb-drfi",
      "prec2RcbContrast",
      drfi,
      "elliottOnTreatment",
      `${elliott} (median follow-up 3.3 years), detectable pre-C2 ctDNA combined with residual disease at surgery was associated with the highest risk of distant recurrence when stratified by residual cancer burden (log-rank P = 0.041).`,
    ],
    [
      "elliott-midnat-drfi",
      "midnatContrast",
      drfi,
      "elliottOnTreatment",
      `${elliott} (median follow-up 3.3 years), persistent versus cleared ctDNA at mid-neoadjuvant therapy (41 not cleared versus 32 cleared) carried a hazard ratio of 3.13 (95% CI 1.24 to 7.90; P = 0.033) for distant recurrence-free interval.`,
    ],
    [
      "elliott-midnat-rcb-drfi",
      "midnatRcbContrast",
      drfi,
      "elliottOnTreatment",
      `${elliott} (median follow-up 3.3 years), mid-neoadjuvant ctDNA clearance further separated distant recurrence-free interval when stratified by surgical residual cancer burden status (P = 0.027).`,
    ],
    [
      "elliott-preop-ctdna",
      "preopRate",
      ctdna,
      "elliottPreop",
      `${elliott}, preoperative ctDNA after neoadjuvant therapy was detected in 9 of 38 evaluable participants (23.7%), exclusively among patients with residual disease.`,
    ],
    [
      "elliott-preop-drfi",
      "preopContrast",
      drfi,
      "elliottPreop",
      `${elliott} (median follow-up 3.3 years), preoperative ctDNA detection (9 of 38 evaluable participants) was not significantly associated with distant recurrence (P = 0.17).`,
    ],
    [
      "elliott-postop-ctdna",
      "postopRate",
      ctdna,
      "elliottPostopLandmark",
      `${elliott}, postoperative landmark ctDNA was detected in 5 of 34 evaluable participants (14.7%), and all 5 subsequently experienced disease recurrence.`,
    ],
    [
      "elliott-postop-landmark-recurrence",
      "postopLandmarkContrast",
      ttr,
      "elliottPostopLandmark",
      `${elliott} (median follow-up 3.3 years), postoperative landmark ctDNA detection within 60 days after surgery (5 of 34 evaluable participants; 14.7%) carried a recurrence hazard ratio of 7.37 (95% CI 1.09 to 49.79; P = 0.0002).`,
    ],
    [
      "elliott-postop-followup-drfi",
      "postopFollowupContrast",
      drfi,
      "elliottPostopBinary",
      `${elliott} (median follow-up 3.3 years), any postoperative or follow-up ctDNA detection in a binary analysis was strongly associated with shorter distant recurrence-free interval (hazard ratio undefined; P < 0.0001).`,
    ],
    [
      "elliott-postop-followup-idfi",
      "postopFollowupContrast",
      idfi,
      "elliottPostopBinary",
      `${elliott} (median follow-up 3.3 years), any postoperative or follow-up ctDNA detection in a binary analysis carried a hazard ratio of 43.60 (95% CI 12.2 to 156.2; P < 0.0001) for invasive disease-free interval.`,
    ],
    [
      "elliott-lead-time",
      "leadTimeRate",
      ctdna,
      "elliottLeadTime",
      `${elliott} (median follow-up 3.3 years), among 19 of 24 participants with recurrence who had postsurgical plasma samples (22 distant and 2 local recurrences overall), postoperative or follow-up ctDNA preceded all evaluable distant recurrences by a median lead time of 417 days (range 4 to 1,931 days).`,
    ],
    [
      "seager-pcr-overall",
      "seagerOverall",
      pcr,
      "seagerOverall",
      `${seager} treated with neoadjuvant chemotherapy with or without pembrolizumab, pathological complete response occurred in 16 of 22 patients (72.7%).`,
    ],
    [
      "seager-pcr-by-arm",
      "seagerArmContrast",
      pcr,
      "seagerArm",
      `${seager}, pathological complete response occurred in 6 of 8 patients (75.0%) receiving neoadjuvant chemotherapy plus pembrolizumab and 10 of 14 patients (71.4%) receiving neoadjuvant chemotherapy alone (Fisher exact P = 1).`,
    ],
    [
      "seager-os-by-arm",
      "seagerArmContrast",
      os,
      "seagerArm",
      `${seager}, no statistically significant difference in overall survival was observed between neoadjuvant chemotherapy plus pembrolizumab (n = 8) and neoadjuvant chemotherapy alone (n = 14); no survival estimates, follow-up duration or p-value were printed.`,
    ],
    [
      "seager-rfs-by-arm",
      "seagerArmContrast",
      rfs,
      "seagerArm",
      `${seager}, no statistically significant difference in recurrence-free survival was observed between neoadjuvant chemotherapy plus pembrolizumab (n = 8) and neoadjuvant chemotherapy alone (n = 14); no survival estimates, follow-up duration or p-value were printed.`,
    ],
  ],
  rules: {
    applicability(r, { limit }) {
      const notes: Record<string, string> = {};
      if (r.groupBasis !== "single-group" && r.groupBasis !== "measured-characteristic") notes.confounded = limit;
      if (intervalSpansOne(r)) notes.imprecise = limit;
      return notes;
    },
    kind: r =>
      r.groupBasis === "single-group"
        ? "rate"
        : r.groupBasis === "measured-characteristic"
          ? "prognosis"
          : "effect",
    inference: r =>
      r.groupBasis === "single-group"
        ? "observational-rate"
        : r.groupBasis === "measured-characteristic"
          ? "prognostic-association"
          : "observational-comparison",
    uncontrolled: {
      when: r => r.groupBasis === "single-group",
      note: "This descriptive rate has no concurrent control group. ",
    },
  },
});
