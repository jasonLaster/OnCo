import batch from "../paper-results-fulltext-pool247-tsc-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC7875483  63c7def248c2c59195a9b9754a22b08fbebb6cd16814899bec164d1bfb751539
// PMC6398114  297cd63b1cfbebe61b199e233fda83ef1a6a9274f427bda2759bba0c1802bca4

// Neither TSC phenotype nor seizure control has a matching cancer treatment
// slice. Keep the observational groups on the papers. TOSCA's early diagnoses
// are a subset of the baseline cohort and its treatment categories overlap.
export const pool247 = definePool({
  pool: 247, results: batch, additions: {}, readings: [],
});
