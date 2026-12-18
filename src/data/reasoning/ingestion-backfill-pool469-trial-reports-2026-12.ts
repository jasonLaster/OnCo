import batch from "../paper-results-abstract-pool469-trial-reports-2026-12-18.json";
import { definePool } from "./ingestion-pool";

// Every span is from the abstract, because the full text of all twelve trial reports was not available to us. No row is
// bound to a slice: each is held at paper level until a reader of the full text can place its cohort, so the results
// carry no claim or decision. Details the abstracts leave out (arm sizes and time origins for FORTE and the single-arm
// studies, sample sizes behind the median response and survival figures) are named gaps on the rows, not guesses.
export const pool469 = definePool({
  pool: 469, results: batch, additions: {}, readings: [],
});
