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
 * PILOT SLICE: adding a CDK4/6 inhibitor to adjuvant endocrine therapy for hormone-receptor-positive, HER2-negative
 * early breast cancer at high risk of recurrence, including residual disease after neoadjuvant chemotherapy. Tests
 * conflicting trials of the same drug class — positive (monarchE, NATALEE) against negative (PALLAS, PENELOPE-B) —
 * with population-dependent eligibility, longitudinal data cuts linked by `supersedes`, residual-disease prognosis
 * reused from Symmans and Yau, defeaters stating each source's explanations for the split, and absence claims for
 * untested comparisons (head-to-head CDK4/6; CDK4/6 after olaparib in germline BRCA carriers).
 *
 * No existing decision tool in src/data/decision-tools/ covers adjuvant CDK4/6 inhibitors in HR-positive early breast
 * cancer, so `consumers` is empty and `inputs` targets a named planning model (`hr-positive-cdk46-model`).
 */
export const hrPositiveCdk46: {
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
