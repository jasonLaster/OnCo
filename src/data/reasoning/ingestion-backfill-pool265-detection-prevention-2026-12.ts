import batch from "../paper-results-fulltext-pool265-detection-prevention-2026-12.json";
import { definePool } from "./ingestion-pool";

// JATS SHA-256 before parsing
// PMC12139136  288de21508173fe22ea519b23aa217db7007645b2c608419f9c7a84542cd6793
// PMC12374526  80b8e968958eee1b9391e3505be27c6f6fa3b5efc60cd269cd26f0ae33d49f7c
// GUIDE supplementary DOCX  4d183495da8f43cd9d6c3b91bcfe1f7c9ff234433829d7df9a1aac6c10f49e0b

// Assay performance and campaign uptake are paper-level observations.
// Neither report estimates a treatment effect in a clinical decision slice.
export const pool265 = definePool({
  pool: 265, results: batch, additions: {}, readings: [],
});
