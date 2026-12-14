import batch from "../paper-results-fulltext-pool339-w49-2026-12.json";
import { definePool } from "./ingestion-pool";

// Cancer drug approval and reimbursement times in South Korea, and a validation study of a protein-marker blood test.
// Neither study compares treatment options.
export const pool339 = definePool({
  pool: 339, results: batch, additions: {}, readings: [],
});
