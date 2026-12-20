import type { Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool606-breast-2026-12-20.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

// Pool 606 (wave 2026-12-w90):
// - PMID 40229998 (PMC12134193; Özkurt et al., World J Surg 2025; NCT03986268): single-centre
//   prospective quasi-randomised study of weekly oral vitamin D3 (50,000 IU) during neoadjuvant
//   systemic therapy in 227 analysed (of 237 enrolled) stage I to III breast cancer patients.
// - PMID 42531804 (PMC13452295; Cabel et al., ESMO Open 2026; SCANDARE NCT03017573): retrospective
//   ultrasensitive tumour-informed WGS ctDNA analysis in 86 stage I to III TNBC patients treated
//   with neoadjuvant therapy (mostly without immunotherapy).
// - PMID 40116350 (PMC12133403; Ademuyiwa et al., Clin Cancer Res 2025; NCT02124902): prospective
//   tissue-free epigenomic ctDNA (Guardant Reveal) substudy in 119 stage II to III TNBC patients
//   treated with neoadjuvant docetaxel and carboplatin.
// - PMID 41224782 (PMC12612218; Lee et al., npj Breast Cancer 2025): post hoc analysis of 123
//   stage I to III breast cancer patients receiving chemotherapy with Paxman scalp cooling for
//   persistent chemotherapy-induced alopecia (PCIA) at 6 months. Continuous hair thickness and
//   density score-difference rows and the diagnostic-accuracy row remain unbound at paper level.

const tnbcSlice = "tnbc-residual";
const survSlice = "breast-survivorship";

const additions = {
  [tnbcSlice]: {
    cohorts: [
      { id: "p606-ozkurt-analysed", description: "Özkurt et al. single-centre neoadjuvant breast cancer cohort (analysed of 237 enrolled)", n: 227 },
      { id: "p606-ozkurt-cnpos", description: "Özkurt et al. initially clinical node-positive (cN+) subgroup", n: 197, containedIn: "p606-ozkurt-analysed" },
      { id: "p606-scandare-all", description: "SCANDARE stage I to III TNBC neoadjuvant chemotherapy ctDNA cohort", n: 86 },
      { id: "p606-scandare-baseline", description: "SCANDARE TNBC patients with pretreatment baseline plasma sample", n: 84, containedIn: "p606-scandare-all" },
      { id: "p606-scandare-postnat", description: "SCANDARE TNBC patients with post-NAT presurgery plasma sample", n: 68, containedIn: "p606-scandare-all" },
      { id: "p606-scandare-nonpcr-postnat", description: "SCANDARE TNBC non-pCR patients with post-NAT presurgery plasma sample", n: 39, containedIn: "p606-scandare-postnat" },
      { id: "p606-scandare-rcb23-postnat", description: "SCANDARE TNBC RCB-II/III patients with post-NAT presurgery plasma sample", n: 31, containedIn: "p606-scandare-postnat" },
      { id: "p606-ademuyiwa-all", description: "NCT02124902 stage II to III TNBC patients with QC-passing ctDNA samples", n: 119 },
      { id: "p606-ademuyiwa-baseline", description: "NCT02124902 TNBC patients with evaluable baseline plasma sample", n: 72, containedIn: "p606-ademuyiwa-all" },
      { id: "p606-ademuyiwa-c1d3", description: "NCT02124902 TNBC patients with evaluable C1D3 plasma sample", n: 83, containedIn: "p606-ademuyiwa-all" },
      { id: "p606-ademuyiwa-postnat", description: "NCT02124902 TNBC patients with evaluable post-NAT presurgery plasma sample", n: 55, containedIn: "p606-ademuyiwa-all" },
      { id: "p606-ademuyiwa-dynamics", description: "NCT02124902 TNBC patients with paired baseline and post-NAT ctDNA samples", n: 24, containedIn: "p606-ademuyiwa-postnat" },
      { id: "p606-ademuyiwa-postsurg", description: "NCT02124902 TNBC patients in post-surgical surveillance analysis", n: 85, containedIn: "p606-ademuyiwa-all" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  [survSlice]: {
    cohorts: [
      { id: "p606-lee-scalp-cooling", description: "Lee et al. stage I to III breast cancer scalp-cooling cohort (Samsung Medical Center)", n: 123 },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const strat = (id: string) => ({ kind: "strategy", id }) as const;
const chemo = strat("chemotherapy");

const earlyBreastNat: Situation = {
  cancer: "breast-cancer",
  clinicalStage: ["I", "II", "III"],
  phase: ["neoadjuvant"],
};

const scandareNat: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  clinicalStage: ["I", "II", "III"],
  phase: ["neoadjuvant"],
};

const scandareNonPcr: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  clinicalStage: ["I", "II", "III"],
  phase: ["post-neoadjuvant"],
  pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"],
};

const scandareRcb23: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  clinicalStage: ["I", "II", "III"],
  phase: ["post-neoadjuvant"],
  pathologicResponse: ["rcb-ii", "rcb-iii"],
};

const ademuyiwaNat: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  clinicalStage: ["II", "III"],
  phase: ["neoadjuvant"],
};

const ademuyiwaPostNat: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  clinicalStage: ["II", "III"],
  phase: ["post-neoadjuvant"],
};

const ademuyiwaNonPcr: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  clinicalStage: ["II", "III"],
  phase: ["post-neoadjuvant"],
  pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"],
};

const leeBreast: Situation = {
  cancer: "breast-cancer",
  clinicalStage: ["I", "II", "III"],
};

const designs = {
  ozkurtArm: {
    slice: tnbcSlice,
    population: earlyBreastNat,
    intervention: [strat("vitamin-d-supplementation"), chemo],
    comparator: [chemo],
    comparatorKind: "active",
    regimen: "Weekly oral vitamin D3 (50,000 IU) during neoadjuvant systemic therapy versus no supplementation",
  },
  ozkurtPrognostic: {
    slice: tnbcSlice,
    population: earlyBreastNat,
    intervention: [chemo],
    comparator: [],
    comparatorKind: "none",
    regimen: "Neoadjuvant systemic therapy with or without weekly vitamin D3 supplementation",
  },
  scandareAll: {
    slice: tnbcSlice,
    population: scandareNat,
    intervention: [chemo],
    comparator: [],
    comparatorKind: "none",
    regimen: "Neoadjuvant chemotherapy with ultrasensitive tumour-informed ctDNA monitoring",
  },
  scandareNonPcr: {
    slice: tnbcSlice,
    population: scandareNonPcr,
    intervention: [chemo],
    comparator: [],
    comparatorKind: "none",
    regimen: "Post-neoadjuvant presurgery ctDNA stratification among non-pCR TNBC patients",
  },
  scandareRcb23: {
    slice: tnbcSlice,
    population: scandareRcb23,
    intervention: [chemo],
    comparator: [],
    comparatorKind: "none",
    regimen: "Post-neoadjuvant presurgery ctDNA stratification among RCB-II or RCB-III TNBC patients",
  },
  ademuyiwaNat: {
    slice: tnbcSlice,
    population: ademuyiwaNat,
    intervention: ["docetaxel", "carboplatin"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Neoadjuvant docetaxel and carboplatin with tissue-free epigenomic ctDNA monitoring (Guardant Reveal)",
  },
  ademuyiwaPostNat: {
    slice: tnbcSlice,
    population: ademuyiwaPostNat,
    intervention: ["docetaxel", "carboplatin"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Post-surgical tissue-free epigenomic ctDNA surveillance (Guardant Reveal) after neoadjuvant docetaxel and carboplatin",
  },
  ademuyiwaNonPcr: {
    slice: tnbcSlice,
    population: ademuyiwaNonPcr,
    intervention: ["docetaxel", "carboplatin"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Post-neoadjuvant presurgery ctDNA stratification among non-pCR TNBC patients",
  },
  leeOverall: {
    slice: survSlice,
    population: leeBreast,
    intervention: [strat("scalp-cooling"), chemo],
    comparator: [],
    comparatorKind: "none",
    regimen: "Anthracycline- and/or taxane-based chemotherapy with Paxman scalp cooling",
  },
  leeTam: {
    slice: survSlice,
    population: leeBreast,
    intervention: ["tamoxifen", strat("scalp-cooling"), chemo],
    comparator: [strat("scalp-cooling"), chemo],
    comparatorKind: "active",
    regimen: "Adjuvant tamoxifen monotherapy versus no endocrine therapy after chemotherapy with scalp cooling",
  },
  leeEndocrine: {
    slice: survSlice,
    population: leeBreast,
    intervention: [strat("scalp-cooling"), chemo],
    comparator: [],
    comparatorKind: "none",
    regimen: "Adjuvant endocrine therapy or clinical/genetic predictors after chemotherapy with scalp cooling",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  ozkurtPrimary:
    "Single-centre open-label study using quasi-randomised alternate allocation by order of clinic admission performed by the primary surgeon, excluding patients who discontinued follow-up before surgery. ClinicalTrials.gov registration NCT03986268 lists a non-randomised design with a smaller enrolment.",
  ozkurtSurvival:
    "Quasi-randomised single-centre completer analysis with unstated survival time origin and immature follow-up; survival differences did not reach statistical significance.",
  ozkurtSafety:
    "The post-treatment vitamin D table reports 3 of 114 (2.6%) study-group patients with hypervitaminosis D (>100 ng/mL) and prints Total as 9 (4.9%) despite 0 in control, contradicting the Results text statement that there were no harms or unintended effects.",
  scandare:
    "Retrospective single-centre biomarker analysis from SCANDARE (NCT03017573), mostly treated without neoadjuvant immunotherapy; small subgroup sizes yielded wide confidence intervals and adjuvant chemotherapy could have influenced outcomes.",
  ademuyiwa:
    "Prospective translational substudy of NCT02124902 with small event counts, unprinted confidence intervals for hazard ratios, unstated time origin for recurrence-free interval, and inaccessible supplementary files. Post-surgical denominators differ between the abstract and Results.",
  leePostHoc:
    "Post hoc analysis of Korean women from two single-centre scalp-cooling trials with few persistent alopecia events, producing wide confidence intervals; endocrine therapy adherence outside visits was not verified.",
  leeChemoConflict:
    "Post hoc single-centre analysis with few persistent alopecia events; the Results text reverses the chemotherapy reference group shown in the regression table.",
};

const pcr: Endpoint = "pathologic-complete-response";
const os: Endpoint = "overall-survival";
const dfs: Endpoint = "disease-free-survival";
const lrfs: Endpoint = "locoregional-recurrence-free";
const drfi: Endpoint = "distant-disease-free-survival";
const rfi: Endpoint = "time-to-recurrence";
const ctdna: Endpoint = "ctdna-detection";
const dmet: Endpoint = "distant-metastasis";
const ae: Endpoint = "adverse-event";

const ozkurtLead = "In the Özkurt et al. single-centre neoadjuvant breast cancer study (NCT03986268)";
const scandareLead = "In the Cabel et al. SCANDARE stage I to III triple-negative breast cancer cohort (NCT03017573)";
const ademuyiwaLead = "In the Ademuyiwa et al. stage II to III triple-negative breast cancer cohort (NCT02124902)";
const leeLead = "In the Lee et al. stage I to III breast cancer scalp-cooling cohort";

export const pool606 = definePool({
  pool: 606,
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: r => {
      if (r.groupBasis === "single-group") return "observational-rate";
      if (r.id.startsWith("40229998-") && r.groupBasis === "assigned-treatment") return "observational-comparison";
      if (r.id.startsWith("41224782-") && r.groupBasis === "received-treatment") return "observational-comparison";
      return "prognostic-association";
    },
    uncontrolled: {
      when: r => r.id.startsWith("42531804-") || r.id.startsWith("40116350-") || r.id.startsWith("41224782-"),
      note: "There was no randomised comparison.",
    },
  },
  readings: [
    // PMID 40229998 (Özkurt et al.)
    [
      "40229998-pcr-breast",
      "ozkurtArm",
      pcr,
      "ozkurtPrimary",
      `${ozkurtLead}, breast pathological complete response occurred in 45 of 114 patients (39.5%) allocated to weekly vitamin D supplementation versus 19 of 113 patients (16.8%) in the control group (p < 0.001).`,
    ],
    [
      "40229998-pcr-breast-axilla",
      "ozkurtArm",
      pcr,
      "ozkurtPrimary",
      `${ozkurtLead}, among 197 initially clinical node-positive patients, combined breast and axillary pathological complete response occurred in 25 of 103 patients (24.3%) allocated to vitamin D supplementation versus 10 of 94 patients (10.6%) in the control group (p = 0.012).`,
    ],
    [
      "40229998-pcr-axilla",
      "ozkurtArm",
      pcr,
      "ozkurtPrimary",
      `${ozkurtLead}, among 197 initially clinical node-positive patients, axillary pathological complete response occurred in 44 of 103 patients (42.7%) allocated to vitamin D supplementation versus 29 of 94 patients (30.9%) in the control group (p = 0.085).`,
    ],
    [
      "40229998-pcr-or-vitd",
      "ozkurtArm",
      pcr,
      "ozkurtPrimary",
      `${ozkurtLead} (n = 227), multivariable logistic regression yielded an adjusted odds ratio of 2.329 (95% CI 1.199 to 4.526; p = 0.013) for pathological complete response with vitamin D supplementation versus control.`,
    ],
    [
      "40229998-pcr-or-hr",
      "ozkurtPrognostic",
      pcr,
      "ozkurtPrimary",
      `${ozkurtLead} (n = 227), hormone receptor-negative subtypes had an adjusted odds ratio of 2.218 (95% CI 1.111 to 4.428; p = 0.024) for pathological complete response compared with hormone receptor-positive disease.`,
    ],
    [
      "40229998-pcr-or-ki67",
      "ozkurtPrognostic",
      pcr,
      "ozkurtPrimary",
      `${ozkurtLead} (n = 227), Ki-67 at least 20% had an adjusted odds ratio of 3.268 (95% CI 1.033 to 10.336; p = 0.044) for pathological complete response compared with Ki-67 below 20%.`,
    ],
    [
      "40229998-os-5y",
      "ozkurtArm",
      os,
      "ozkurtSurvival",
      `${ozkurtLead} (n = 227), 5-year overall survival was 86.1% in the vitamin D group (n = 114) versus 78.4% in the control group (n = 113; log-rank p = 0.06).`,
    ],
    [
      "40229998-dfs-5y",
      "ozkurtArm",
      dfs,
      "ozkurtSurvival",
      `${ozkurtLead} (n = 227), 5-year disease-free survival was 81.6% in the vitamin D group (n = 114) versus 79.1% in the control group (n = 113; log-rank p = 0.66).`,
    ],
    [
      "40229998-lrfs-5y",
      "ozkurtArm",
      lrfs,
      "ozkurtSurvival",
      `${ozkurtLead} (n = 227), 5-year local-regional recurrence-free survival was 98% in the vitamin D group (n = 114) versus 91.8% in the control group (n = 113; log-rank p = 0.08).`,
    ],
    [
      "40229998-safety-hypervitaminosis",
      "ozkurtArm",
      ae,
      "ozkurtSafety",
      `${ozkurtLead}, post-treatment hypervitaminosis D (>100 ng/mL) was reported for 3 of 114 patients (2.6%) in the vitamin D group versus 0 of 103 patients in the control group.`,
    ],

    // PMID 42531804 (Cabel et al., SCANDARE)
    [
      "42531804-baseline-ctdna",
      "scandareAll",
      ctdna,
      "scandare",
      `${scandareLead}, ultrasensitive tumour-informed circulating tumour DNA was detected at pretreatment baseline in 84 of 84 evaluable patients (100%).`,
    ],
    [
      "42531804-pcr-rate",
      "scandareAll",
      pcr,
      "scandare",
      `${scandareLead}, pathological complete response after neoadjuvant therapy was achieved in 36 of 86 patients (41.9%).`,
    ],
    [
      "42531804-distant-met-rate",
      "scandareAll",
      dmet,
      "scandare",
      `${scandareLead}, 15 of 86 patients (17.4%) developed distant metastases over a median follow-up of 5.1 years.`,
    ],
    [
      "42531804-drfi-postnat-ultrasens",
      "scandareAll",
      drfi,
      "scandare",
      `${scandareLead} (68 post-NAT evaluable; median follow-up 5.1 years), detectable post-neoadjuvant presurgery ctDNA below 100 PPM versus undetectable ctDNA had a distant recurrence-free interval hazard ratio of 32.1 (95% CI 3.8 to 268.2; p = 0.0014).`,
    ],
    [
      "42531804-drfi-5y-postnat",
      "scandareAll",
      drfi,
      "scandare",
      `${scandareLead} (median follow-up 5.1 years), 5-year distant relapse-free survival was 98% among 46 patients with undetectable post-neoadjuvant ctDNA versus 50% among 12 patients with detectable ctDNA below 100 PPM.`,
    ],
    [
      "42531804-drfi-nonpcr-ctdna",
      "scandareNonPcr",
      drfi,
      "scandare",
      `${scandareLead}, among non-pCR patients with post-neoadjuvant presurgery plasma (21 ctDNA-positive versus 18 ctDNA-negative; median follow-up 5.1 years), detectable ctDNA had a distant recurrence-free interval hazard ratio of 14.8 (95% CI 1.9 to 114.3; p = 0.0098).`,
    ],
    [
      "42531804-drfi-mva-ctdna",
      "scandareAll",
      drfi,
      "scandare",
      `${scandareLead} (n = 68; median follow-up 5.1 years), higher post-neoadjuvant presurgery ctDNA level remained associated with shorter distant recurrence-free interval after adjusting for stage, grade, pCR and adjuvant treatment (hazard ratio 2.0, 95% CI 1.4 to 2.8; p = 0.0000969).`,
    ],
    [
      "42531804-drfi-baseline-mva",
      "scandareAll",
      drfi,
      "scandare",
      `${scandareLead} (n = 84; median follow-up 5.1 years), pretreatment baseline ctDNA level adjusted for tumour stage and grade was not significantly associated with distant recurrence-free interval (hazard ratio 1.7, 95% CI 0.9 to 3.1; Wald p = 0.09; interval crosses no effect).`,
    ],
    [
      "42531804-os-postnat-ultrasens",
      "scandareAll",
      os,
      "scandare",
      `${scandareLead} (median follow-up 5.1 years), post-neoadjuvant presurgery ctDNA below 100 PPM (n = 12) versus undetectable ctDNA (n = 46) had an overall survival hazard ratio of 9.5 (95% CI 2.6 to 34.8; p = 0.000622).`,
    ],
    [
      "42531804-dfs-postnat-ultrasens",
      "scandareAll",
      dfs,
      "scandare",
      `${scandareLead} (median follow-up 5.1 years), post-neoadjuvant presurgery ctDNA below 100 PPM (n = 12) versus undetectable ctDNA (n = 46) had a disease-free survival hazard ratio of 11.7 (95% CI 3.3 to 40.9; p = 0.000124).`,
    ],
    [
      "42531804-os-nonpcr-ctdna",
      "scandareNonPcr",
      os,
      "scandare",
      `${scandareLead} (median follow-up 5.1 years), among non-pCR patients, post-neoadjuvant ctDNA positivity (n = 21) versus negativity (n = 18) had an overall survival hazard ratio of 5.5 (95% CI 1.6 to 19.6; p = 0.00775).`,
    ],
    [
      "42531804-dfs-nonpcr-ctdna",
      "scandareNonPcr",
      dfs,
      "scandare",
      `${scandareLead} (median follow-up 5.1 years), among non-pCR patients, post-neoadjuvant ctDNA positivity (n = 21) versus negativity (n = 18) had a disease-free survival hazard ratio of 5.8 (95% CI 1.9 to 17.7; p = 0.00211).`,
    ],
    [
      "42531804-drfi-rcb23-ctdna",
      "scandareRcb23",
      drfi,
      "scandare",
      `${scandareLead} (median follow-up 5.1 years), among RCB-II or RCB-III patients, post-neoadjuvant ctDNA positivity (n = 20) versus negativity (n = 11) had a distant recurrence-free interval hazard ratio of 8.4 (95% CI 1.1 to 65.4; p = 0.04).`,
    ],

    // PMID 40116350 (Ademuyiwa et al., NCT02124902)
    [
      "40116350-baseline-ctdna",
      "ademuyiwaNat",
      ctdna,
      "ademuyiwa",
      `${ademuyiwaLead}, the tissue-free epigenomic assay detected baseline pre-neoadjuvant ctDNA in 56 of 72 evaluable patients (78%).`,
    ],
    [
      "40116350-c1d3-ctdna",
      "ademuyiwaNat",
      ctdna,
      "ademuyiwa",
      `${ademuyiwaLead}, the tissue-free epigenomic assay detected ctDNA at C1D3 of neoadjuvant chemotherapy in 65 of 83 evaluable patients (78%).`,
    ],
    [
      "40116350-postnat-ctdna",
      "ademuyiwaNat",
      ctdna,
      "ademuyiwa",
      `${ademuyiwaLead}, the tissue-free epigenomic assay detected post-neoadjuvant presurgery ctDNA in 2 of 55 evaluable patients (3.6%).`,
    ],
    [
      "40116350-baseline-rfi-hr",
      "ademuyiwaNat",
      rfi,
      "ademuyiwa",
      `${ademuyiwaLead} (n = 72; median follow-up 50 months), baseline ctDNA detection was not significantly associated with recurrence-free interval (hazard ratio 2.5; p = 0.380).`,
    ],
    [
      "40116350-c1d3-rfi-hr",
      "ademuyiwaNat",
      rfi,
      "ademuyiwa",
      `${ademuyiwaLead} (n = 83; median follow-up 50 months), C1D3 ctDNA detection was not significantly associated with recurrence-free interval (hazard ratio 0.68; p = 0.516).`,
    ],
    [
      "40116350-postnat-nonpcr-rfi-hr",
      "ademuyiwaNonPcr",
      rfi,
      "ademuyiwa",
      `${ademuyiwaLead} (median follow-up 50 months), among non-pCR patients, post-neoadjuvant ctDNA positivity versus negativity was associated with shorter recurrence-free interval (hazard ratio 28.2; p < 0.0001).`,
    ],
    [
      "40116350-postnat-nonpcr-vs-pcr-rfi-hr",
      "ademuyiwaPostNat",
      rfi,
      "ademuyiwa",
      `${ademuyiwaLead} (median follow-up 50 months), among post-neoadjuvant ctDNA-negative patients, non-pCR versus pCR yielded a recurrence-free interval hazard ratio of 0.25 (p = 0.17).`,
    ],
    [
      "40116350-persist-vs-clear-rfi-hr",
      "ademuyiwaPostNat",
      rfi,
      "ademuyiwa",
      `${ademuyiwaLead} (median follow-up 50 months), persistent ctDNA positivity from baseline to post-neoadjuvant therapy (2 patients) versus ctDNA clearance (22 patients) had a recurrence-free interval hazard ratio of 45.3 (p < 0.0001).`,
    ],
    [
      "40116350-postsurg-first-rfi-hr",
      "ademuyiwaPostNat",
      rfi,
      "ademuyiwa",
      `${ademuyiwaLead} (85 patients in post-surgical surveillance; median follow-up 50 months), detectable ctDNA at the first post-surgical time point had a recurrence-free interval hazard ratio of 38.8 (p < 0.0001; median 10.8 months versus not reached).`,
    ],
    [
      "40116350-postsurg-any-rfi-hr",
      "ademuyiwaPostNat",
      rfi,
      "ademuyiwa",
      `${ademuyiwaLead} (85 patients in Results, though the abstract prints a smaller denominator; median follow-up 50 months), detectable ctDNA at any post-surgical time point had a recurrence-free interval hazard ratio of 37.7 (p < 0.0001; median 8.2 months versus not reached).`,
    ],
    [
      "40116350-postsurg-any-rfi-3y",
      "ademuyiwaPostNat",
      rfi,
      "ademuyiwa",
      `${ademuyiwaLead} (n = 85; median follow-up 50 months), 3-year recurrence-free interval was 14.3% for patients with any post-surgical ctDNA detection versus 94.3% for those who remained ctDNA-negative.`,
    ],

    // PMID 41224782 (Lee et al., scalp cooling PCIA)
    [
      "41224782-pcia-overall",
      "leeOverall",
      ae,
      "leePostHoc",
      `${leeLead} (n = 123), persistent chemotherapy-induced alopecia at 6 months post-chemotherapy occurred in 15 of 123 patients (12%).`,
    ],
    [
      "41224782-pcia-or-tam-adj",
      "leeTam",
      ae,
      "leePostHoc",
      `${leeLead} (n = 123), adjuvant tamoxifen monotherapy was associated with higher odds of persistent chemotherapy-induced alopecia at six months versus no endocrine therapy (adjusted odds ratio 11.66, 95% CI 1.87 to 120.20).`,
    ],
    [
      "41224782-pcia-or-tamlhrh-adj",
      "leeEndocrine",
      ae,
      "leePostHoc",
      `${leeLead} (n = 123), adjuvant tamoxifen plus an LHRH agonist versus no endocrine therapy yielded an adjusted odds ratio of 1.99 (95% CI 0.16 to 29.56; interval crosses no effect) for persistent chemotherapy-induced alopecia.`,
    ],
    [
      "41224782-pcia-or-ai-adj",
      "leeEndocrine",
      ae,
      "leePostHoc",
      `${leeLead} (n = 123), adjuvant aromatase inhibitor monotherapy versus no endocrine therapy yielded an adjusted odds ratio of 1.94 (95% CI 0.24 to 16.41; interval crosses no effect) for persistent chemotherapy-induced alopecia.`,
    ],
    [
      "41224782-pcia-or-ailhrh-adj",
      "leeEndocrine",
      ae,
      "leePostHoc",
      `${leeLead} (n = 123), adjuvant aromatase inhibitor plus an LHRH agonist versus no endocrine therapy yielded an adjusted odds ratio of 1.10 (95% CI 0.05 to 15.44; interval crosses no effect) for persistent chemotherapy-induced alopecia.`,
    ],
    [
      "41224782-pcia-or-chemo-adj",
      "leeEndocrine",
      ae,
      "leeChemoConflict",
      `${leeLead} (n = 123), TC or TCH versus doxorubicin-containing chemotherapy (AC, TAC or AC followed by T) yielded an adjusted odds ratio of 0.96 (95% CI 0.24 to 4.24; interval crosses no effect) for persistent chemotherapy-induced alopecia.`,
    ],
    [
      "41224782-pcia-or-chr20p11-adj",
      "leeEndocrine",
      ae,
      "leePostHoc",
      `${leeLead} (n = 123), presence of the chr20p11 variant yielded an adjusted odds ratio of 1.84 (95% CI 0.42 to 7.10; interval crosses no effect) for persistent chemotherapy-induced alopecia.`,
    ],
    [
      "41224782-pcia-or-hladqb1-adj",
      "leeEndocrine",
      ae,
      "leePostHoc",
      `${leeLead} (n = 123), presence of the HLA-DQB1 variant yielded an adjusted odds ratio of 1.70 (95% CI 0.50 to 6.16; interval crosses no effect) for persistent chemotherapy-induced alopecia.`,
    ],
  ],
});
