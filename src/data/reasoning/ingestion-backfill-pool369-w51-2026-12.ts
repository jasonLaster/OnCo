import batch from "../paper-results-fulltext-pool369-w51-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC10208156 (Syrian refugees in southern Türkiye): three tables and supplement eTables 1 to 8; both figures are images.
// Conflicts, kept as printed:
// - Women's overall survival is 25.7% at 5 years in the text and 21.3% at 60 months in eTable 5.
// - The body calls the follow-up intervals 95% CIs; the abstract calls the same figures IQRs.
// - The Discussion prints 65.5% late-stage admission; the adult results give 58.7% metastatic.
// - The text prints 12.5% abandonment for boys; Table 1 prints 12.6%.
// Not typed:
// - Children's survival by period of diagnosis: the text prints 41.0% at 5 years above 36.6% at 3 years before 2015,
//   which one survival curve cannot do. Only the test (P = .25) is kept.
// - Treatment counts (eTables 4 and 7): 1139 chemotherapy entries exceed the 1114 adults, so they are not patient counts.
// - eTables 2 and 3 by topography code, residence rows, and anything printed only inside the survival figures.
// The paper reports no hazard ratio, interaction test, adjusted model or sensitivity analysis, and compares no
// treatment options, so it stays at paper level.
//
// PMC10163383 (PMID 37145599, assigned to this pool) is not extracted here and still needs a pool.
export const pool369 = definePool({
  pool: 369, results: batch, additions: {}, readings: [],
});
