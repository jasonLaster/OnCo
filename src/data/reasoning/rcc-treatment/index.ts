import type { ClaimInput, Cohort, Defeater, ModelInputInput, ResultBindingInput } from "@/lib/reasoning/argument";
import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { bindings } from "./bindings";
import { claims } from "./claims";
import { cohorts } from "./cohorts";
import { decisions } from "./decision";
import { defeaters } from "./defeaters";
import { inputs } from "./inputs";

/**
 * PILOT SLICE: immunotherapy for clear-cell renal cell carcinoma, after nephrectomy and as first-line treatment for
 * advanced disease. The adjuvant arm tests conflicting trials of one drug class (pembrolizumab positive in KEYNOTE-564;
 * atezolizumab, nivolumab with and without ipilimumab null) with a three-cut overall survival chain. The first-line
 * arm tests four sunitinib-controlled trials whose results are reported separately by IMDC risk group, longitudinal
 * data cuts linked by `supersedes` (hazard ratios that narrow as follow-up lengthens), the favourable-risk group where
 * the whole-trial and subgroup results part ways, and absence claims for the comparison no trial has finished (a
 * checkpoint inhibitor plus VEGFR inhibitor against nivolumab plus ipilimumab) and the one nobody has designed (a
 * favourable-risk-only survival trial).
 *
 * No existing decision tool in src/data/decision-tools/ covers these decisions, so `consumers` is empty and `inputs`
 * targets a named planning model (`rcc-treatment-plan`).
 */
export const rccTreatment: {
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
