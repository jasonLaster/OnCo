import batch from "../paper-results-fulltext-pool349-cm-bo-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC10927099 and PMC10919649: JATS. A Burkitt lymphoma registry series in
// Cameroon, all on one protocol, and an HPV self-sampling prevalence pilot in
// Bolivia compare no treatment or screening options, so both stay at paper level.
export const pool349 = definePool({
  pool: 349, results: batch, additions: {}, readings: [],
});
