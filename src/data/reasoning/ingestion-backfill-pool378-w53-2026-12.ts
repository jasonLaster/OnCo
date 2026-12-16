import batch from "../paper-results-fulltext-pool378-w53-2026-12.json";
import { definePool } from "./ingestion-pool";

// A systematic review of MSI/dMMR prevalence in pancreatic cancer and a Norwegian registry count of cancer
// deaths with metastases are descriptive. Neither compares treatment options.
export const pool378 = definePool({
  pool: 378, results: batch, additions: {}, readings: [],
});
