import batch from "../paper-results-fulltext-pool241-tnbc-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC4171847  8b0285a6ccd00b562979c697fe141fcc9ad6469995a2baee9a2b1659265372b9
// PMC7196096  f8a7e33fc42358a9ee1823f844b6abde5b7bf4e1c825f6248c6a812fe647d2d5

// Germline testing in people with known cancer and marker prevalence in
// resection specimens have no matching treatment or screening endpoint.
// Keep the cohorts and assay definitions on the two papers.
export const pool241 = definePool({
  pool: 241, results: batch, additions: {}, readings: [],
});
