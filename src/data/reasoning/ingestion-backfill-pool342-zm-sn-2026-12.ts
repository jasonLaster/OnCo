import batch from "../paper-results-fulltext-pool342-zm-sn-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC12643875 and PMC12684039: JATS. A questionnaire of medicine assessors at
// Zambia's regulator and a registry feasibility study in the Dakar region
// compare no treatment options, so both stay at paper level.
export const pool342 = definePool({
  pool: 342, results: batch, additions: {}, readings: [],
});
