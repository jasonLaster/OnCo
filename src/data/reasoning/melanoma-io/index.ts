import type { ClaimInput, Cohort, Defeater, ModelInputInput, ResultBindingInput } from "@/lib/reasoning/argument";
import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { bindings } from "./bindings";
import { claims } from "./claims";
import { cohorts } from "./cohorts";
import { decisions } from "./decision";
import { defeaters } from "./defeaters";
import { inputs } from "./inputs";

/**
 * PILOT SLICE: immunotherapy and BRAF/MEK inhibitors for cutaneous melanoma, from resectable stage III to untreated
 * metastatic disease. Around surgery, the claims set NADINA and S1801 (treatment before surgery) beside KEYNOTE-054,
 * CheckMate 238 and COMBI-AD (after surgery), which enrolled different people at a different moment. For advanced
 * disease, they read CheckMate 067 to its final 10-year analysis, RELATIVITY-047 across four cuts, and DREAMseq and
 * SECOMBIT on the order of the two drug classes. Each later data cut supersedes the earlier one. See docs/REASONING.md.
 *
 * No decision tool covers these decisions yet, so no card consumes these claims; inputs.ts names a planning model.
 */
export const melanomaIo: {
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
  consumers: [],
};
