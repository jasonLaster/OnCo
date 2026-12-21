import batch from "../paper-results-fulltext-pool708-breast-2026-12-20.json";
import { definePool } from "./ingestion-pool";

// The assay comparisons and the operation in a single patient stay at paper level.
export const pool708 = definePool({
  pool: 708, results: batch,
  additions: {
    "tnbc-residual": {
      cohorts: [
        { id: "p708-wang", description: "Shanghai triple-negative breast cancer cohort treated with weekly paclitaxel and carboplatin", n: 280 },
        { id: "p708-residual", description: "Residual disease at surgery", n: 185, containedIn: "p708-wang" },
      ],
      bindings: [], claims: [], defeaters: [],
    },
  },
  designs: {
    weekly: { slice: "tnbc-residual", population: { cancer: "tnbc", clinicalStage: ["II", "III"] },
      intervention: ["paclitaxel", "carboplatin"], comparator: [], comparatorKind: "none" },
  },
  rules: {
    applicability: () => ({}), kind: () => "rate", inference: () => "single-arm",
    uncontrolled: { when: () => true, note: "Everyone received the same preoperative chemotherapy." },
  },
  readings: [
    ["27426056-pcr", "weekly", "pathologic-complete-response", "This cohort cannot establish how often another regimen would clear invasive disease.",
      "In Wang’s triple-negative breast cancer cohort, 95 of 280 patients had no invasive cancer in the breast or lymph nodes at surgery after weekly paclitaxel and carboplatin."],
  ],
});
