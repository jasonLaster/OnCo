import batch from "../paper-results-fulltext-pool582-cohorts-2026-12-19.json";
import { definePool, type SliceAdditions } from "./ingestion-pool";

const additions = {
  "melanoma-io": {
    cohorts: [{ id: "p582-neo", n: 8, description: "Hu, vaccinated after melanoma resection" }],
    bindings: [], claims: [], defeaters: [],
  },
  "breast-survivorship": {
    cohorts: [
      { id: "p582-all", n: 1289, description: "Malorni, early breast cancer receptor groups" },
      { id: "p582-treated", description: "Received systemic adjuvant therapy", containedIn: "p582-all" },
      { id: "p582-untreated", description: "No systemic adjuvant therapy", containedIn: "p582-all" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

const observation = (id: string) => ({ kind: "observation", id }) as const;
export const pool582 = definePool({
  pool: 582, results: batch, additions,
  designs: {
    neo: { slice: "melanoma-io", population: { cancer: "melanoma", clinicalStage: ["III", "IV"], phase: ["adjuvant-after-primary-surgery"] },
      intervention: [observation("neovax")], comparator: [], comparatorKind: "none" },
    breast: { slice: "breast-survivorship", population: { cancer: "breast-cancer", clinicalStage: ["I", "II", "III"], receptorStatus: ["triple-negative", "hr-positive-her2-negative"] },
      intervention: [observation("oestrogen-driven")], comparator: [observation("triple-negative")], comparatorKind: "observation" },
  },
  limits: {
    neo: "This small study followed vaccinated people at one centre. Some received further treatment after recurrence.",
    scale: "Treatment varied by subtype. The authors label the estimates as odds ratios in the table, while the methods describe adjusted hazard ratios. The scale is uncertain and the comparison cannot establish treatment benefit.",
  },
  rules: {
    kind: () => "rate",
    inference: r => r.kind === "relative-effect" ? "prognostic-association" : "single-arm",
    uncontrolled: { when: (_, c) => c.design.comparatorKind === "none", note: "NeoVax had no control group. " },
  },
  readings: [
    ["33479501-alive", "neo", "overall-survival", "neo", "In Hu’s NeoVax study, all 8 of 8 people vaccinated after surgery for high-risk melanoma were alive at last contact, a median of 55 months after surgery."],
    ["33479501-recur", "neo", "time-to-recurrence", "neo", "In Hu’s NeoVax study, melanoma returned in 5 of 8 people vaccinated after surgery for high-risk melanoma over a median follow-up of 55 months."],
    ["23124476-all-ttfr-unadjusted", "breast", "time-to-recurrence", "scale", "In Malorni’s early breast cancer cohort, among all participants, the unadjusted ratio labelled as an odds ratio for time to first recurrence was 0.503 (95% CI 0.371 to 0.682) for oestrogen-driven versus triple-negative disease."],
    ["23124476-all-os-unadjusted", "breast", "overall-survival", "scale", "In Malorni’s early breast cancer cohort, among all participants, the unadjusted ratio labelled as an odds ratio for overall survival was 0.624 (95% CI 0.481 to 0.810) for oestrogen-driven versus triple-negative disease."],
    ["23124476-all-ttfr-adjusted", "breast", "time-to-recurrence", "scale", "In Malorni’s early breast cancer cohort, among all participants, the adjusted ratio labelled as an odds ratio for time to first recurrence was 0.598 (95% CI 0.405 to 0.883) for oestrogen-driven versus triple-negative disease."],
    ["23124476-all-os-adjusted", "breast", "overall-survival", "scale", "In Malorni’s early breast cancer cohort, among all participants, the adjusted ratio labelled as an odds ratio for overall survival was 0.621 (95% CI 0.442 to 0.873) for oestrogen-driven versus triple-negative disease."],
    ["23124476-treated-ttfr-unadjusted", "breast", "time-to-recurrence", "scale", "In Malorni’s early breast cancer cohort, among participants who received systemic adjuvant therapy, the unadjusted ratio labelled as an odds ratio for time to first recurrence was 0.495 (95% CI 0.339 to 0.722) for oestrogen-driven versus triple-negative disease."],
    ["23124476-treated-os-unadjusted", "breast", "overall-survival", "scale", "In Malorni’s early breast cancer cohort, among participants who received systemic adjuvant therapy, the unadjusted ratio labelled as an odds ratio for overall survival was 0.574 (95% CI 0.406 to 0.812) for oestrogen-driven versus triple-negative disease."],
    ["23124476-treated-ttfr-adjusted", "breast", "time-to-recurrence", "scale", "In Malorni’s early breast cancer cohort, among participants who received systemic adjuvant therapy, the adjusted ratio labelled as an odds ratio for time to first recurrence was 0.619 (95% CI 0.385 to 0.997) for oestrogen-driven versus triple-negative disease."],
    ["23124476-treated-os-adjusted", "breast", "overall-survival", "scale", "In Malorni’s early breast cancer cohort, among participants who received systemic adjuvant therapy, the adjusted ratio labelled as an odds ratio for overall survival was 0.596 (95% CI 0.380 to 0.936) for oestrogen-driven versus triple-negative disease."],
    ["23124476-untreated-ttfr-unadjusted", "breast", "time-to-recurrence", "scale", "In Malorni’s early breast cancer cohort, among participants who received no systemic adjuvant therapy, the unadjusted ratio labelled as an odds ratio for time to first recurrence was 0.699 (95% CI 0.381 to 1.282) for oestrogen-driven versus triple-negative disease. The interval shows no clear difference."],
    ["23124476-untreated-os-unadjusted", "breast", "overall-survival", "scale", "In Malorni’s early breast cancer cohort, among participants who received no systemic adjuvant therapy, the unadjusted ratio labelled as an odds ratio for overall survival was 0.721 (95% CI 0.453 to 1.147) for oestrogen-driven versus triple-negative disease. The interval shows no clear difference."],
    ["23124476-untreated-ttfr-adjusted", "breast", "time-to-recurrence", "scale", "In Malorni’s early breast cancer cohort, among participants who received no systemic adjuvant therapy, the adjusted ratio labelled as an odds ratio for time to first recurrence was 0.738 (95% CI 0.332 to 1.643) for oestrogen-driven versus triple-negative disease. The interval shows no clear difference."],
    ["23124476-untreated-os-adjusted", "breast", "overall-survival", "scale", "In Malorni’s early breast cancer cohort, among participants who received no systemic adjuvant therapy, the adjusted ratio labelled as an odds ratio for overall survival was 0.651 (95% CI 0.365 to 1.162) for oestrogen-driven versus triple-negative disease. The interval shows no clear difference."],
  ],
});
