import batch from "../paper-results-fulltext-pool202-screening-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC7513694 990c53d9397048c366bab7b89be4374e2763bc1b1fe65d4bcfed31b69df7f08e
// PMC7276668 a7b678df4f99585affd2a8f4ad780ab3b2bb6fbd82ea766732ce4cbf712a1949

// ERSPC randomised an invitation to screening before diagnosis. The localised prostate
// slice concerns treatment after diagnosis. Attendance analyses also depend on assumptions.
// The breast study compared two exams in the same women at routine screening. Only exam
// order was randomised. The survivorship slice concerns follow-up after cancer treatment.
// Neither situation describes these populations, so retain the results at paper level.
export const pool202 = definePool({
  pool: 202, results: batch, additions: {}, readings: [],
});
