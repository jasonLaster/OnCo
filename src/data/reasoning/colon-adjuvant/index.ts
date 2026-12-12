import type { ClaimInput, Cohort, Defeater, ModelInputInput, ResultBindingInput } from "@/lib/reasoning/argument";
import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { bindings } from "./bindings";
import { claims } from "./claims";
import { cohorts } from "./cohorts";
import { decisions } from "./decision";
import { defeaters } from "./defeaters";
import { inputs } from "./inputs";

/**
 * PILOT SLICE: adjuvant chemotherapy after surgery for stage III and high-risk stage II colon cancer. Tests whether
 * the argument-graph vocabulary built for triple-negative breast cancer generalizes to another solid tumour: IDEA
 * duration (3 vs 6 months, risk group, CAPOX vs FOLFOX, neuropathy), MOSAIC and ACCENT oxaliplatin (stage II/III and
 * older patients), mismatch repair deficiency and ATOMIC immunotherapy, QUASAR, and ctDNA-guided adjuvant therapy
 * (DYNAMIC, DYNAMIC-III, GALAXY). See docs/REASONING.md.
 */
export const colonAdjuvant: {
  claims: ClaimInput[];
  defeaters: Defeater[];
  bindings: ResultBindingInput[];
  cohorts: Cohort[];
  consumers: { tool: string; card: string; claims: string[] }[];
  inputs: ModelInputInput[];
  decisions: DecisionModelInput[];
} = {
  claims,
  inputs,
  decisions,
  defeaters,
  bindings,
  cohorts,
  /** The colon-relevant cards of colorectal-adjuvant-chemotherapy, and the claims each rests on. */
  consumers: [
    { tool: "colorectal-adjuvant-chemotherapy", card: "colon-stage3-capox",
      claims: [
        "colon-practice-ng151-stage3-offer", "colon-oxaliplatin-dfs-stage2-3", "colon-oxaliplatin-os-stage3",
        "colon-duration-stage3-dfs", "colon-duration-stage3-os", "colon-duration-low-risk",
        "colon-duration-low-risk-capox", "colon-duration-high-risk", "colon-duration-high-risk-capox",
        "colon-duration-depends-on-regimen", "colon-dmmr-stage3-atomic-dfs",
      ] },
    { tool: "colorectal-adjuvant-chemotherapy", card: "no-oxaliplatin",
      claims: [
        "colon-practice-ng151-stage3-offer", "colon-oxaliplatin-older", "colon-oxaliplatin-translation-to-older",
        "colon-oxaliplatin-neuropathy-persistence", "colon-duration-neurotoxicity",
        "colon-no-reported-rct-oxaliplatin-dedicated-older-stage3",
      ] },
    { tool: "colorectal-adjuvant-chemotherapy", card: "duration-choice",
      claims: [
        "colon-practice-ng151-stage3-offer", "colon-stage3-prognosis-by-risk-group",
        "colon-duration-low-risk-capox", "colon-duration-high-risk", "colon-duration-neurotoxicity",
        "colon-duration-older", "colon-capox-diarrhoea-older",
      ] },
    { tool: "colorectal-adjuvant-chemotherapy", card: "off-label-note",
      claims: ["colon-practice-ng151-off-label"] },
    { tool: "colorectal-adjuvant-chemotherapy", card: "stage2-no-recommendation",
      claims: [
        "colon-stage2-quasar-fluorouracil", "colon-oxaliplatin-no-os-stage2", "colon-duration-high-risk-stage2",
        "colon-duration-scot-whole-trial", "colon-dmmr-stage2-no-fluorouracil-benefit",
        "colon-stage2-dynamic-rfs-os", "colon-stage2-dynamic-chemo-reduction", "colon-ctdna-prognosis-after-surgery",
        "colon-no-reported-rct-adjuvant-immunotherapy-stage2-dmmr",
      ] },
    { tool: "colorectal-adjuvant-chemotherapy", card: "stage1-colon",
      claims: [
        "colon-stage2-quasar-fluorouracil", "colon-stage2-dynamic-rfs-os",
        "colon-stage2-dynamic-chemo-reduction", "colon-dmmr-stage2-no-fluorouracil-benefit",
      ] },
    { tool: "colorectal-adjuvant-chemotherapy", card: "dpd-and-monitoring",
      claims: ["colon-dpd-testing", "colon-duration-neurotoxicity", "colon-oxaliplatin-neuropathy-persistence"] },
    { tool: "colorectal-adjuvant-chemotherapy", card: "follow-up",
      claims: ["colon-practice-ng151-followup"] },
  ],
};
