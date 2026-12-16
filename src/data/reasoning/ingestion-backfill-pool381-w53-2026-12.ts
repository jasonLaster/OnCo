import batch from "../paper-results-fulltext-pool381-w53-2026-12.json";
import { definePool } from "./ingestion-pool";

// An umbrella review of coffee and health (PMID 29167102) and a pathology foundation model (PMID 38504018) do not
// compare treatment options, and no slice holds a coffee or pathology-AI situation, so the results stay unbound.
// The review's four supplements and the model paper's one supplement could not be fetched (Europe PMC unreachable)
// and are left for backfill.
export const pool381 = definePool({
  pool: 381, results: batch, additions: {}, readings: [],
});
