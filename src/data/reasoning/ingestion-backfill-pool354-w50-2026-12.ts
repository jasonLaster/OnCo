import batch from "../paper-results-fulltext-pool354-w50-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC11132438: JATS tables and prose; the one supplement file in the open archive is an ethics checklist.
// PMC11145953: JATS; the three figures are images, read for checking only, and the questionnaire was not available.
// Registry rates and a single-hospital questionnaire compare no treatment options, so both stay at paper level.
export const pool354 = definePool({
  pool: 354, results: batch, additions: {}, readings: [],
});
