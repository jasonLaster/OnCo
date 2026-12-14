import batch from "../paper-results-fulltext-pool323-w47-2026-12.json";
import { itc } from "./breast-axilla-nodal-rt/situations";
import { definePool } from "./ingestion-pool";

// PMC11856002 JATS; PMC13703561 JATS and supplement PDF.
// Only two ICARO rates fit a typed endpoint. The comparisons by surgery are confounded by who was offered
// dissection, and the printed three-year arm pairs do not reconcile with the whole-cohort rates, so no
// comparative claim is made. The Venezuelan HPV survey compares no options and stays at paper level.
export const pool323 = definePool({
  pool: 323, results: batch,
  additions: { "breast-axilla-nodal-rt": { cohorts: [], bindings: [], claims: [], defeaters: [] } },
  designs: { itc: { slice: "breast-axilla-nodal-rt", population: itc, comparatorKind: "none" } },
  limits: {
    pooled: "The rate pools people who had completion dissection with people who did not. It is retrospective, and it does not show that either operation is safer.",
    late: "The five-year figure was an exploratory analysis with median follow-up short of five years, and it pools both operations.",
  },
  readings: [
    ["p323-icaro-isolated-axillary-3y", "itc", "axillary-recurrence", "pooled",
      "In ICARO, the three-year risk of recurrence in the armpit alone was 0.58% across patients with isolated tumour cells after chemotherapy, with or without further dissection."],
    ["p323-icaro-any-axillary-5y", "itc", "axillary-recurrence", "late",
      "In ICARO, an exploratory estimate put the five-year risk of any axillary recurrence at 4.4% across patients with isolated tumour cells after chemotherapy."],
  ],
  rules: { kind: () => "rate", inference: () => "rate-description" },
});
