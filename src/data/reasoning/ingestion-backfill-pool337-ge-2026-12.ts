import batch from "../paper-results-fulltext-pool337-ge-2026-12.json";
import { definePool } from "./ingestion-pool";

// A one-visit survey of financial burden in Georgia. It compares no treatment options.
// The pool's other paper, a fenbendazole case series (PMID 40605964), was retracted and contributes no results.
export const pool337 = definePool({
  pool: 337, results: batch, additions: {}, readings: [],
});
