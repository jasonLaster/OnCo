import batch from "../paper-results-fulltext-pool336-w48-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC12200705 and PMC12211446: JATS, plus supplement DOCX files that hold checklists, a codebook,
// method notes, a questionnaire and a specimen guideline, with no further results.
// Household costs of childhood cancer care and HPV prevalence in one district compare no
// treatment options, so both stay at paper level.
export const pool336 = definePool({
  pool: 336, results: batch, additions: {}, readings: [],
});
