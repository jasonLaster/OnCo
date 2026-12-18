import type { ClaimInput, ModelInputInput } from "@/lib/reasoning/argument";
import { RCB_II_AFTER_IO } from "./situations";

/**
 * A COMPOSED ESTIMATE, worked (docs/TRANSFERABILITY-ASSUMPTIONS.md): 36-month event-free survival for a person with
 * RCB-II after neoadjuvant pembrolizumab, had capecitabine been added. No trial measured it. It is composed from
 * KEYNOTE-522's pembrolizumab-arm rate in RCB-II (75.7%) and CREATE-X's triple-negative disease-free survival hazard
 * ratio (0.58, 95% CI 0.39 to 0.87) under proportional hazards, and it holds only as far as the typed assumptions named
 * below hold. `composeEstimate` gives it as a set of figures: about 85.1% centrally, 75.7% if capecitabine's effect does
 * not survive immunotherapy, and 78.5% to 89.7% across CREATE-X's interval.
 *
 * WIRED INTO PLANNING INPUTS ONLY (not onto any patient-facing decision card or decision model; `use` is
 * `"transferability-worked-example"`). Showing composed figures on a decision card remains a product change that waits
 * for the owner (docs/PRODUCT-APPROVAL.md, phase P2). `src/lib/reasoning/transferability.test.ts` checks every rule.
 */
export const COMPOSITION_HOLDER = "capecitabine-ratio-carried-to-rcb2-event-free-survival";

export const compositionClaims: ClaimInput[] = [
  {
    id: COMPOSITION_HOLDER,
    statement: "For RCB-II after neoadjuvant pembrolizumab, reading capecitabine's CREATE-X disease-free survival hazard ratio of 0.58 as its effect on KEYNOTE-522's 36-month event-free survival assumes that the ratio holds within RCB-II, on event-free rather than disease-free survival, and with the clock started at randomization; the slice holds no result that measures any of these.",
    kind: "translation",
    situation: RCB_II_AFTER_IO,
    outcome: { endpoint: "event-free-survival", timeOrigin: "randomization" },
    intervention: ["capecitabine"],
    // The neoadjuvant-immunotherapy difference from the CREATE-X premise is bridged by the translation premise's own
    // assumption (`ratio-holds-after-io`), which carries from the same source; it is not restated here.
    premises: ["capecitabine-dfs-residual-tnbc-without-io", "capecitabine-effect-carries-over-after-io", "residual-after-io-prognosis"],
    assumptions: [
      {
        id: "rcb2-rate-stands-for-patient",
        kind: "baseline-exchangeability",
        statement: "KEYNOTE-522's pembrolizumab-arm event-free survival in RCB-II stands for a person with RCB-II after neoadjuvant pembrolizumab: the trial randomized before neoadjuvant treatment and counts from randomization, so its clock includes the neoadjuvant course and surgery that a person at surgery has already come through.",
        from: ["residual-after-io-prognosis"],
        bridges: ["pathologicResponse", "phase", "timeOrigin"],
        carries: "absolute-risk",
        failsTo: "source-does-not-apply",
      },
      {
        id: "ratio-holds-in-rcb2",
        kind: "effect-homogeneity",
        statement: "Capecitabine's ratio, measured across residual disease of every burden, holds within RCB-II; CREATE-X's triple-negative estimate is not split by residual cancer burden.",
        from: ["capecitabine-dfs-residual-tnbc-without-io", "capecitabine-effect-carries-over-after-io"],
        bridges: ["pathologicResponse"],
        carries: "relative-effect",
        failsTo: "unknown-direction",
      },
      {
        id: "ratio-reads-as-efs",
        kind: "endpoint-equivalence",
        statement: "A ratio on CREATE-X's disease-free survival (recurrence, second cancer or death) is read as the ratio on KEYNOTE-522's event-free survival, which also counts progression that precluded surgery, an event that capecitabine given after surgery could not change.",
        from: ["capecitabine-dfs-residual-tnbc-without-io", "capecitabine-effect-carries-over-after-io"],
        bridges: ["endpoint"],
        carries: "relative-effect",
        failsTo: "smaller-effect",
      },
      {
        id: "ratio-holds-from-randomization",
        kind: "clock-shift",
        statement: "The ratio is read as unchanged when the clock starts at KEYNOTE-522's randomization; CREATE-X's abstract does not state where its clock starts, and under proportional hazards the start of the clock does not change a ratio, which no source here tests.",
        from: ["capecitabine-dfs-residual-tnbc-without-io", "capecitabine-effect-carries-over-after-io"],
        bridges: ["timeOrigin"],
        carries: "relative-effect",
        failsTo: "unknown-direction",
      },
      {
        id: "create-x-ratio-constant-over-follow-up",
        kind: "hazard-shape",
        statement: "CREATE-X's triple-negative hazard ratio (0.58) is used as one exponent on a 36-month rate, which assumes the hazards in its two groups kept one proportion across that follow-up; the abstract, which is all that has been read for this ratio, does not say whether they did.",
        from: ["capecitabine-dfs-residual-tnbc-without-io"],
        bridges: ["hazardShape"],
        carries: "hazard-shape",
        failsTo: "unknown-direction",
      },
    ],
  },
];

export const composedInputs: ModelInputInput[] = [
  {
    id: "capecitabine-rcb2-efs-36m-composed",
    use: "transferability-worked-example",
    label: "36-month event-free survival in RCB-II after neoadjuvant pembrolizumab with capecitabine added, composed from KEYNOTE-522's pembrolizumab-arm rate and CREATE-X's triple-negative hazard ratio",
    values: [85.1],
    basis: "claim",
    claim: COMPOSITION_HOLDER,
    derivation: "Under proportional hazards, 100 × 0.757 ^ 0.58 = 85.1; the figure holds only as far as each named assumption holds, and composeEstimate gives its value when each fails.",
    composition: {
      estimand: {
        situation: RCB_II_AFTER_IO,
        endpoint: "event-free-survival",
        timeOrigin: "randomization",
        landmark: { value: 36, unit: "months" },
      },
      baseline: {
        claim: "residual-after-io-prognosis",
        result: "keynote-522-efs-36m-rcb2",
        group: "Pembrolizumab plus chemotherapy",
        via: [{ claim: COMPOSITION_HOLDER, assumption: "rcb2-rate-stands-for-patient" }],
      },
      modifiers: [
        {
          claim: "capecitabine-dfs-residual-tnbc-without-io",
          result: "create-x-dfs-hr-tnbc",
          role: "treatment-effect",
          via: [
            { claim: "capecitabine-effect-carries-over-after-io", assumption: "ratio-holds-after-io" },
            { claim: COMPOSITION_HOLDER, assumption: "ratio-holds-in-rcb2" },
            { claim: COMPOSITION_HOLDER, assumption: "ratio-reads-as-efs" },
            { claim: COMPOSITION_HOLDER, assumption: "ratio-holds-from-randomization" },
            { claim: COMPOSITION_HOLDER, assumption: "create-x-ratio-constant-over-follow-up" },
          ],
        },
      ],
      operator: "proportional-hazards",
    },
  },
];
