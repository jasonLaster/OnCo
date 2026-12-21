import batch from "../paper-results-fulltext-pool704-immune-microenvironment-2026-12-20.json";
import { definePool } from "./ingestion-pool";

// Pan-cancer TCGA germline-TME association study (32130895) and single-cohort longitudinal
// neoadjuvant breast cancer immune-dynamics study (33268821); no treatment-comparison slice applies.
export const pool704 = definePool({
  pool: 704,
  results: batch,
  additions: {},
  readings: [],
});
