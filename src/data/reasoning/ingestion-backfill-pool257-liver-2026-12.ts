import batch from "../paper-results-fulltext-pool257-liver-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the PMC JATS before parsing.
// PMC13062556  dab9c492685ba8aac089b24a9df19069d29512407d8cc9acd5c2cea296bacad4
// PMC13124000  20311f6c804ed7611d1f62c8754d187732568edd1f78f4d62cc522a25f3db8bc

// The Kyrgyz hospital series and Georgian registry describe infection and
// case mix. Neither compares HCC treatments. Keep these cohorts on the papers.
export const pool257 = definePool({
  pool: 257, results: batch, additions: {}, readings: [],
});
