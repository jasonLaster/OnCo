import batch from "../paper-results-fulltext-pool408-w62-2026-12.json";
import { definePool } from "./ingestion-pool";

// PanSeer (PMID 32694610) is a multi-cancer blood-test accuracy study and the Dschang 3T pilot
// (PMID 32757469) evaluates cervical screening implementation KPIs in Cameroon. Neither study
// compares oncology treatments in an existing reasoning slice, so results remain unbound.
export const pool408 = definePool({
  pool: 408, results: batch, additions: {}, readings: [],
});
