import type { ClaimInput, ModelInputInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { RESIDUAL_GBRCA } from "./situations";

/**
 * COMPOSED PLANNING ESTIMATE for sequential or combined olaparib and abemaciclib in germline BRCA1/2-mutated,
 * node-positive HR-positive/HER2-negative breast cancer with residual disease after neoadjuvant chemotherapy
 * (docs/TRANSFERABILITY-ASSUMPTIONS.md).
 *
 * Replaces the free-text `judgment` entry `hrpos-input-cdk46-after-olaparib-gbrca` in `inputs.ts` with a two-modifier
 * proportional-hazards composition reusing `hrpos-cdk46-after-olaparib-gbrca`'s existing `modifier-independence`
 * assumption (`olaparib-and-cdk46-effects-add`). Targets the planning model (`hr-positive-cdk46-model`), not any
 * patient-facing decision card.
 */
const model = (section: string) => `hr-positive-cdk46-model#${section}`;

const RESIDUAL_GBRCA_NODE_POSITIVE: Situation = { ...RESIDUAL_GBRCA, axillaryNodes: ["1-3", "4-or-more"] };

export const HRPOS_OLAPARIB_ABEMACICLIB_HOLDER = "hrpos-olaparib-plus-abemaciclib-idfs-7y-gbrca";

export const compositionClaims: ClaimInput[] = [
  {
    id: HRPOS_OLAPARIB_ABEMACICLIB_HOLDER,
    statement: "For node-positive HR-positive, HER2-negative breast cancer with residual disease after neoadjuvant chemotherapy and a pathogenic germline BRCA variant, combining OlympiA's neoadjuvant invasive disease-free survival hazard ratio of 0.648 (95% CI 0.508 to 0.823) and monarchE's post-neoadjuvant hazard ratio of 0.61 (95% CI 0.47 to 0.80) on monarchE's 7-year endocrine-therapy baseline assumes that the two effects multiply independently and hold across nodal burden and clock origin.",
    kind: "translation",
    situation: RESIDUAL_GBRCA_NODE_POSITIVE,
    outcome: { endpoint: "invasive-disease-free-survival", timeOrigin: "randomization" },
    premises: [
      "hrpos-abemaciclib-idfs-node-positive",
      "hrpos-abemaciclib-idfs-residual-after-nac",
      "olaparib-idfs-gbrca-residual-without-io",
      "hrpos-cdk46-after-olaparib-gbrca",
    ],
    assumptions: [
      {
        id: "monarche-7y-endocrine-baseline-stands-for-gbrca-residual",
        kind: "baseline-exchangeability",
        statement: "monarchE's 7-year endocrine-therapy-alone invasive disease-free survival rate (70.9% across ITT node-positive disease) stands in as the baseline for post-neoadjuvant residual disease in germline BRCA carriers, where no separate 7-year endocrine-only landmark rate is extracted.",
        from: ["hrpos-abemaciclib-idfs-node-positive"],
        bridges: ["phase", "pathologicResponse", "germlineBrca", "timeOrigin"],
        carries: "absolute-risk",
        failsTo: "source-does-not-apply",
      },
      {
        id: "olympia-and-monarche-ratios-hold-across-nodes",
        kind: "effect-homogeneity",
        statement: "OlympiA's neoadjuvant hazard ratio (0.648) and monarchE's post-neoadjuvant hazard ratio (0.61) hold within node-positive (1 to 3 or 4 or more axillary nodes) residual disease.",
        from: ["olaparib-idfs-gbrca-residual-without-io", "hrpos-abemaciclib-idfs-residual-after-nac", "hrpos-cdk46-after-olaparib-gbrca"],
        bridges: ["axillaryNodes"],
        carries: "relative-effect",
        failsTo: "smaller-effect",
      },
      {
        id: "monarche-nac-clock-from-randomization",
        kind: "clock-shift",
        statement: "monarchE's post-neoadjuvant report does not state its time origin, and neither premise claim records a claim-level clock; carrying the ratios assumes proportional hazards from randomization.",
        from: ["hrpos-abemaciclib-idfs-residual-after-nac", "olaparib-idfs-gbrca-residual-without-io", "hrpos-cdk46-after-olaparib-gbrca"],
        bridges: ["timeOrigin"],
        carries: "relative-effect",
        failsTo: "unknown-direction",
      },
    ],
  },
];

export const composedInputs: ModelInputInput[] = [
  {
    id: "hrpos-input-cdk46-after-olaparib-gbrca",
    use: model("choice-and-sequencing"),
    label: "7-year invasive disease-free survival with olaparib plus abemaciclib in germline BRCA node-positive residual disease, composed from monarchE's endocrine baseline (70.9%), OlympiA's neoadjuvant hazard ratio (0.648) and monarchE's post-neoadjuvant hazard ratio (0.61)",
    values: [87.3],
    basis: "claim",
    claim: HRPOS_OLAPARIB_ABEMACICLIB_HOLDER,
    derivation: "Under proportional hazards with multiplicative independence, 100 × 0.709 ^ (0.648 × 0.61) = 87.3%; if effects do not add, the estimate lies between single-agent addition (80.0% to 81.1%) and 87.3% (no RCT exists: hrpos-no-cdk46-after-olaparib-gbrca).",
    composition: {
      estimand: {
        situation: RESIDUAL_GBRCA_NODE_POSITIVE,
        endpoint: "invasive-disease-free-survival",
        timeOrigin: "randomization",
        landmark: { value: 7, unit: "years" },
      },
      baseline: {
        claim: "hrpos-abemaciclib-idfs-node-positive",
        result: "monarche-idfs-7y-itt-2026",
        group: "Endocrine therapy alone",
        via: [{ claim: HRPOS_OLAPARIB_ABEMACICLIB_HOLDER, assumption: "monarche-7y-endocrine-baseline-stands-for-gbrca-residual" }],
      },
      modifiers: [
        {
          claim: "olaparib-idfs-gbrca-residual-without-io",
          result: "olympia-idfs-hr-neoadjuvant-2026",
          role: "treatment-effect",
          via: [
            { claim: "hrpos-cdk46-after-olaparib-gbrca", assumption: "olaparib-and-cdk46-effects-add" },
            { claim: HRPOS_OLAPARIB_ABEMACICLIB_HOLDER, assumption: "olympia-and-monarche-ratios-hold-across-nodes" },
          ],
        },
        {
          claim: "hrpos-abemaciclib-idfs-residual-after-nac",
          result: "monarche-idfs-hr-nac-2022",
          role: "treatment-effect",
          via: [
            { claim: "hrpos-cdk46-after-olaparib-gbrca", assumption: "olaparib-and-cdk46-effects-add" },
            { claim: HRPOS_OLAPARIB_ABEMACICLIB_HOLDER, assumption: "olympia-and-monarche-ratios-hold-across-nodes" },
            { claim: HRPOS_OLAPARIB_ABEMACICLIB_HOLDER, assumption: "monarche-nac-clock-from-randomization" },
          ],
        },
      ],
      operator: "proportional-hazards",
    },
  },
];
