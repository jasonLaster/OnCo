import batch from "../paper-results-fulltext-pool405-w61-2026-12.json";
import { definePool } from "./ingestion-pool";

// Cervical cancer screening test accuracy in Cochabamba, Bolivia (Allende et al. 2020)
// and regulatory review performance of the Turkish Medicines and Medical Devices Agency
// (Koyuncu et al. 2020) are diagnostic-accuracy and regulatory-system studies; neither
// compares cancer treatment options in an existing treatment slice.
export const pool405 = definePool({
  pool: 405, results: batch, additions: {}, readings: [],
});
