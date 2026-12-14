import batch from "../paper-results-fulltext-pool293-genomic-profiling-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC5833945 JATS SHA-256 26c19e1095739806c4c78079a720980c29f3d0f766798748ad91568f712a9fb0
// PMC5482929 JATS SHA-256 d746c17b2c714b1ce1798913fc6ae64dd23cacf8f0d507dcf691d6da7b82b76b
// HRDetect measures tumour characteristics. The lung series reports treatment
// uptake and chart-defined benefit among selected recipients across regimens.
// Neither study estimates a treatment effect for a defined regimen and comparator.
export const pool293 = definePool({
  pool: 293, results: batch, additions: {}, readings: [],
});
