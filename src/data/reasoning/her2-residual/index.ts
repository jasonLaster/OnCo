import type { ClaimInput, Cohort, Defeater, ModelInputInput, ResultBindingInput } from "@/lib/reasoning/argument";
import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { bindings } from "./bindings";
import { claims } from "./claims";
import { cohorts } from "./cohorts";
import { composedInputs, compositionClaims } from "./compositions";
import { decisions } from "./decision";
import { defeaters } from "./defeaters";
import { inputs } from "./inputs";

/**
 * PILOT SLICE: adjuvant treatment for HER2-positive early breast cancer with residual invasive disease after
 * neoadjuvant chemotherapy with HER2-directed treatment. Unlike the triple-negative slice, randomized trials answer
 * the main question head-on (KATHERINE: T-DM1 against trastuzumab; DESTINY-Breast05: T-DXd against T-DM1); the
 * claims record what those trials measured, in whom, at which data cut, what ExteNET and APHINITY add from beside the
 * question, how residual cancer burden sets the baseline, and which comparisons no trial has made. See
 * docs/REASONING.md.
 *
 * No decision tool covers this decision yet, so no card consumes these claims; inputs.ts names a planning model instead.
 */
export const her2Residual: {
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
  defeaters,
  bindings,
  cohorts,
  consumers: [],
};
