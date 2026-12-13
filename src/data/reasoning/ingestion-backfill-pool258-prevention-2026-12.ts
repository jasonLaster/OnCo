import batch from "../paper-results-fulltext-pool258-prevention-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC13034293  3afd6a72c692664f0c900ae7e4e6abe5b476ba746b27ace835d3ab055bdabfc1
// PMC13075976  9214ea762319792ccce10a6a4581e99cc54ac4a1b1265b1141ba0ff9c0f69f00

// HPV vaccination and screening attendance have no cervical cancer treatment
// population. The paper records carry the survey cohorts and their limitations.
export const pool258 = definePool({
  pool: 258, results: batch, additions: {}, readings: [],
});
