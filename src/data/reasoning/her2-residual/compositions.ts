import type { ClaimInput, ModelInputInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { RESIDUAL_HER2, RESIDUAL_HER2_ON_TRASTUZUMAB } from "./situations";

/**
 * COMPOSED PLANNING ESTIMATES for HER2-positive residual disease (docs/TRANSFERABILITY-ASSUMPTIONS.md).
 *
 * Neither composition is wired onto a patient-facing decision card or decision model; both target the slice's
 * planning model (`her2-residual-adjuvant-plan`) and replace two earlier free-text `judgment` entries with explicit,
 * checkable proportional-hazards compositions whose assumptions `composeEstimate()` and `assumptionAudit()` verify.
 */
const MODEL = "her2-residual-adjuvant-plan";

const HER2_RCB2_ON_TRASTUZUMAB: Situation = { ...RESIDUAL_HER2_ON_TRASTUZUMAB, pathologicResponse: ["rcb-ii"] };
const HER2_OPERABLE_YPN0: Situation = { ...RESIDUAL_HER2, clinicalStage: ["II"], residualNodes: ["ypn0"] };

export const HER2_TDM1_RCB2_HOLDER = "her2-tdm1-ratio-carried-to-rcb2-rfs-10y";
export const HER2_TDXD_YPN0_HOLDER = "her2-tdxd-ratio-carried-to-ypn0-operable-idfs-3y";

export const compositionClaims: ClaimInput[] = [
  {
    id: HER2_TDM1_RCB2_HOLDER,
    statement: "For HER2-positive RCB-II residual disease after single-agent neoadjuvant trastuzumab, carrying KATHERINE's final T-DM1 invasive disease-free survival hazard ratio of 0.54 (95% CI 0.44 to 0.66) onto Symmans's 10-year trastuzumab-era relapse-free survival rate assumes that the ratio holds within RCB-II, across single-blockade neoadjuvant therapy, on relapse-free survival, and from diagnosis.",
    kind: "translation",
    situation: HER2_RCB2_ON_TRASTUZUMAB,
    outcome: { endpoint: "recurrence-free-survival", timeOrigin: "diagnosis" },
    intervention: ["trastuzumab-emtansine"],
    comparator: ["trastuzumab"],
    premises: ["her2-rcb-separates-outcome-on-trastuzumab", "her2-tdm1-idfs-residual"],
    assumptions: [
      {
        id: "symmans-rcb2-baseline-stands-for-patient",
        kind: "baseline-exchangeability",
        statement: "Symmans's H+T/FEC 10-year relapse-free survival rate for RCB-II (47%, counted from diagnosis before neoadjuvant treatment and surgery) stands for a person with RCB-II at surgery after neoadjuvant chemotherapy plus trastuzumab.",
        from: ["her2-rcb-separates-outcome-on-trastuzumab"],
        bridges: ["pathologicResponse", "phase", "timeOrigin"],
        carries: "absolute-risk",
        failsTo: "source-does-not-apply",
      },
      {
        id: "katherine-ratio-holds-in-rcb2-single-blockade",
        kind: "effect-homogeneity",
        statement: "KATHERINE's whole-trial T-DM1 hazard ratio (0.54) holds within RCB-II and for patients given single-agent neoadjuvant trastuzumab; no RCB-specific KATHERINE estimate has been read.",
        from: ["her2-tdm1-idfs-residual"],
        bridges: ["pathologicResponse", "neoadjuvantHer2Therapy", "adjuvantHer2Therapy"],
        carries: "relative-effect",
        failsTo: "no-effect",
      },
      {
        id: "katherine-idfs-reads-as-rfs",
        kind: "endpoint-equivalence",
        statement: "KATHERINE's invasive disease-free survival hazard ratio reads as the ratio on Symmans's relapse-free survival endpoint.",
        from: ["her2-tdm1-idfs-residual"],
        bridges: ["endpoint"],
        carries: "relative-effect",
        failsTo: "smaller-effect",
      },
      {
        id: "katherine-ratio-holds-from-diagnosis",
        kind: "clock-shift",
        statement: "KATHERINE randomized after surgery (and the abstract does not state its time origin), whereas Symmans starts the clock at diagnosis; carrying the ratio assumes proportional hazards across that clock shift.",
        from: ["her2-tdm1-idfs-residual"],
        bridges: ["timeOrigin"],
        carries: "relative-effect",
        failsTo: "unknown-direction",
      },
      {
        id: "katherine-ratio-constant-to-10y",
        kind: "hazard-shape",
        statement: "KATHERINE's final hazard ratio (0.54), estimated at a median follow-up of 8.4 years, is used as one exponent on a 10-year rate, which assumes the hazards in its two groups kept one proportion to 10 years; the abstract, which is all that has been read for this ratio, does not say whether they did.",
        from: ["her2-tdm1-idfs-residual"],
        bridges: ["hazardShape"],
        carries: "hazard-shape",
        failsTo: "unknown-direction",
      },
    ],
  },
  {
    id: HER2_TDXD_YPN0_HOLDER,
    statement: "For operable stage II HER2-positive residual disease that is node-negative at surgery (ypN0), carrying DESTINY-Breast05's T-DXd versus T-DM1 invasive disease-free survival hazard ratio of 0.47 (95% CI 0.34 to 0.66) onto KATHERINE's 3-year T-DM1 baseline extrapolates outside DESTINY-Breast05's node-positive or inoperable eligibility.",
    kind: "translation",
    situation: HER2_OPERABLE_YPN0,
    outcome: { endpoint: "invasive-disease-free-survival", timeOrigin: "randomization" },
    premises: ["her2-tdm1-idfs-residual", "her2-tdxd-idfs-vs-tdm1"],
    assumptions: [
      {
        id: "katherine-tdm1-3y-stands-for-ypn0",
        kind: "baseline-exchangeability",
        statement: "KATHERINE's whole-trial 3-year T-DM1 invasive disease-free survival rate (88.3%) stands in as the baseline for operable stage II ypN0 disease, where the abstract does not print a separate ypN0 rate or clock origin.",
        from: ["her2-tdm1-idfs-residual"],
        bridges: ["clinicalStage", "residualNodes", "timeOrigin"],
        carries: "absolute-risk",
        failsTo: "source-does-not-apply",
      },
      {
        id: "db05-ratio-holds-in-operable-ypn0",
        kind: "effect-homogeneity",
        statement: "DESTINY-Breast05's hazard ratio (0.47), measured in residual disease that was node-positive at surgery or inoperable at diagnosis, holds in operable stage II ypN0 disease.",
        from: ["her2-tdxd-idfs-vs-tdm1"],
        bridges: ["clinicalStage", "residualNodes"],
        carries: "relative-effect",
        failsTo: "no-effect",
      },
      {
        id: "db05-ratio-clock-from-randomization",
        kind: "clock-shift",
        statement: "DESTINY-Breast05's abstract does not state its time origin; carrying the ratio assumes it holds from randomization under proportional hazards.",
        from: ["her2-tdxd-idfs-vs-tdm1"],
        bridges: ["timeOrigin"],
        carries: "relative-effect",
        failsTo: "unknown-direction",
      },
      {
        id: "db05-ratio-constant-to-3y",
        kind: "hazard-shape",
        statement: "DESTINY-Breast05's hazard ratio (0.47), estimated at a median follow-up of about 30 months, is used as one exponent on a 3-year rate, which assumes the hazards in its two groups kept one proportion to 3 years; the abstract, which is all that has been read for this ratio, does not say whether they did.",
        from: ["her2-tdxd-idfs-vs-tdm1"],
        bridges: ["hazardShape"],
        carries: "hazard-shape",
        failsTo: "unknown-direction",
      },
    ],
  },
];

export const composedInputs: ModelInputInput[] = [
  {
    id: "her2-tdm1-effect-constant-by-rcb",
    use: MODEL,
    label: "10-year relapse-free survival in HER2-positive RCB-II residual disease with T-DM1, composed from Symmans's trastuzumab-era RCB-II rate (47%) and KATHERINE's final hazard ratio (0.54)",
    values: [66.5],
    basis: "claim",
    claim: HER2_TDM1_RCB2_HOLDER,
    derivation: "Under proportional hazards, 100 × 0.47 ^ 0.54 = 66.5%. At the two ends of KATHERINE's 95% interval for the ratio (0.44 to 0.66) the figure is 71.7% and 60.8%; that span holds the ratio's sampling error only, not the baseline's, and is not a confidence interval for the composed rate. 47.0% if T-DM1 has no effect in RCB-II; no RCB-specific KATHERINE estimate has been read.",
    composition: {
      estimand: {
        situation: HER2_RCB2_ON_TRASTUZUMAB,
        endpoint: "recurrence-free-survival",
        timeOrigin: "diagnosis",
        landmark: { value: 10, unit: "years" },
      },
      baseline: {
        claim: "her2-rcb-separates-outcome-on-trastuzumab",
        result: "symmans-rfs-10y-by-rcb-class-her2-htfec",
        group: "RCB-II",
        via: [{ claim: HER2_TDM1_RCB2_HOLDER, assumption: "symmans-rcb2-baseline-stands-for-patient" }],
      },
      modifiers: [
        {
          claim: "her2-tdm1-idfs-residual",
          result: "katherine-idfs-hr-itt-2025",
          role: "treatment-effect",
          via: [
            { claim: HER2_TDM1_RCB2_HOLDER, assumption: "katherine-ratio-holds-in-rcb2-single-blockade" },
            { claim: HER2_TDM1_RCB2_HOLDER, assumption: "katherine-idfs-reads-as-rfs" },
            { claim: HER2_TDM1_RCB2_HOLDER, assumption: "katherine-ratio-holds-from-diagnosis" },
            { claim: HER2_TDM1_RCB2_HOLDER, assumption: "katherine-ratio-constant-to-10y" },
          ],
        },
      ],
      operator: "proportional-hazards",
    },
  },
  {
    id: "her2-tdxd-effect-in-ypn0-operable",
    use: MODEL,
    label: "3-year invasive disease-free survival with T-DXd in operable stage II ypN0 residual disease, composed from KATHERINE's 3-year T-DM1 rate (88.3%) and DESTINY-Breast05's hazard ratio (0.47)",
    values: [94.3],
    basis: "claim",
    claim: HER2_TDXD_YPN0_HOLDER,
    derivation: "Under proportional hazards, 100 × 0.883 ^ 0.47 = 94.3%. At the two ends of DESTINY-Breast05's 95% interval for the ratio (0.34 to 0.66) the figure is 95.9% and 92.1%; that span holds the ratio's sampling error only, not the baseline's, and is not a confidence interval for the composed rate. 88.3% if T-DXd adds no benefit outside DESTINY-Breast05's ypN+ or inoperable eligibility.",
    composition: {
      estimand: {
        situation: HER2_OPERABLE_YPN0,
        endpoint: "invasive-disease-free-survival",
        timeOrigin: "randomization",
        landmark: { value: 3, unit: "years" },
      },
      baseline: {
        claim: "her2-tdm1-idfs-residual",
        result: "katherine-idfs-3y-itt-2019",
        group: "T-DM1 (trastuzumab emtansine, 14 cycles)",
        via: [{ claim: HER2_TDXD_YPN0_HOLDER, assumption: "katherine-tdm1-3y-stands-for-ypn0" }],
      },
      modifiers: [
        {
          claim: "her2-tdxd-idfs-vs-tdm1",
          result: "db05-idfs-hr-itt",
          role: "treatment-effect",
          via: [
            { claim: HER2_TDXD_YPN0_HOLDER, assumption: "db05-ratio-holds-in-operable-ypn0" },
            { claim: HER2_TDXD_YPN0_HOLDER, assumption: "db05-ratio-clock-from-randomization" },
            { claim: HER2_TDXD_YPN0_HOLDER, assumption: "db05-ratio-constant-to-3y" },
          ],
        },
      ],
      operator: "proportional-hazards",
    },
  },
];
