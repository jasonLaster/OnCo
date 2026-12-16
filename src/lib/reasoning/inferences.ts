/**
 * The kind of step from a result to a claim. It decides which doubts apply: a cross-trial comparison is never
 * evidence of a difference between treatments, and an observational association is confounded by why people were
 * treated.
 */
export const INFERENCES = [
  "randomized-comparison", "randomized-subgroup", "single-arm", "observational-comparison", "prognostic-association",
  // Selected surgical series and syntheses of nonrandomised studies start low even for a reported rate.
  "observational-rate", "systematic-review",
  "cross-trial", "surrogate", "rate-description", "guideline", "regulatory",
] as const;
