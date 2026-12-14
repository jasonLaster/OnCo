import batch from "../paper-results-fulltext-pool376-w52-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMID 38249409 describes cervical screening uptake in Serbia and PMID 33962839 describes Tanzania's HPV
// vaccine introduction. Neither compares treatment options, so their results stay on the papers and no claim
// cites them.
export const pool376 = definePool({
  pool: 376, results: batch, additions: {}, readings: [],
});
