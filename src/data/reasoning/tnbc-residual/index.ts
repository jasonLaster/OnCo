import type { ClaimInput, Cohort, Defeater, ModelInputInput, ResultBindingInput } from "@/lib/reasoning/argument";
import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { bindings } from "./bindings";
import { perioperativeBindings } from "./bindings-perioperative";
import { perioperativeDefeaters } from "./defeaters-perioperative";
import { claims } from "./claims";
import { cohorts } from "./cohorts";
import { composedInputs, compositionClaims } from "./compositions";
import { decisions } from "./decision";
import { defeaters } from "./defeaters";
import { inputs } from "./inputs";

/**
 * PILOT SLICE: adjuvant treatment for triple-negative breast cancer with residual invasive disease after neoadjuvant
 * chemotherapy, in the era of neoadjuvant pembrolizumab (KEYNOTE-522). The claims are the ones an adjuvant plan rests
 * on: what pembrolizumab, capecitabine, olaparib and the antibody-drug conjugates do in this situation, how the residual
 * disease itself shapes the outlook, what the timing of treatment costs, and which trials have and have not answered
 * the questions. See docs/REASONING.md.
 */
export const tnbcResidual: {
  claims: ClaimInput[];
  defeaters: Defeater[];
  bindings: ResultBindingInput[];
  cohorts: Cohort[];
  consumers: { tool: string; card: string; claims: string[] }[];
  inputs: ModelInputInput[];
  decisions: DecisionModelInput[];
} = {
  claims: [...claims, ...compositionClaims],
  inputs: [...inputs, ...composedInputs],
  decisions,
  defeaters: [...defeaters, ...perioperativeDefeaters],
  bindings: [...bindings, ...perioperativeBindings],
  cohorts,
  /** The cards of the decision tool for triple-negative disease after chemotherapy, and the claims each rests on. */
  consumers: [
    { tool: "tnbc-after-chemotherapy", card: "capecitabine", claims: ["capecitabine-dfs-residual-tnbc-without-io", "capecitabine-os-residual-tnbc-without-io", "capecitabine-effect-carries-over-after-io", "capecitabine-plus-pembrolizumab-toxicity", "capecitabine-hand-foot-syndrome-create-x", "capecitabine-benefit-non-basal", "capecitabine-association-by-lvi-rcb3-risk"] },
    { tool: "tnbc-after-chemotherapy", card: "olaparib", claims: ["olaparib-idfs-gbrca-residual-without-io", "olaparib-os-gbrca-residual-without-io", "olaparib-effect-carries-over-after-io", "tnbc-ta886-olaparib"] },
    { tool: "tnbc-after-chemotherapy", card: "pembro-continues", claims: ["no-reported-rct-adjuvant-pembrolizumab-in-residual-disease-after-io", "pembrolizumab-efs-rcb2", "pembrolizumab-no-signal-rcb3", "pembrolizumab-os-5y-whole-trial", "tnbc-ta851-pembrolizumab"] },
    { tool: "tnbc-after-chemotherapy", card: "no-pembro", claims: ["tnbc-ta851-pembrolizumab"] },
    { tool: "tnbc-after-chemotherapy", card: "pcr-brca", claims: ["tnbc-ta886-olaparib"] },
    { tool: "tnbc-after-chemotherapy", card: "get-tested", claims: ["tnbc-ng101-brca-testing", "tnbc-ta886-olaparib"] },
    { tool: "tnbc-after-chemotherapy", card: "follow-up", claims: ["tnbc-ng101-follow-up"] },
    { tool: "tnbc-after-chemotherapy", card: "rcb-class", claims: ["residual-after-io-prognosis", "rcb-separates-outcome-without-io", "rcb-still-prognostic-after-io"] },
  ],
};
