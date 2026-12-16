import batch from "../paper-results-fulltext-pool384-w54-2026-12.json";
import { definePool } from "./ingestion-pool";

// Senegal's national HPV vaccine introduction review (PMID 34593269) and
// Kampala, Uganda cancer incidence projections to 2030 (PMID 35296484) are
// descriptive program-implementation and population-registry studies.
// Neither compares clinical treatment options.
export const pool384 = definePool({
  pool: 384, results: batch, additions: {}, readings: [],
});
