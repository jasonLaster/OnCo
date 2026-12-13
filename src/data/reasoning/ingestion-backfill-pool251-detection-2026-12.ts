import batch from "../paper-results-fulltext-pool251-detection-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC8274402  ef49c89ca0c923606bf0f713a33c5028c76392764817bcdcc4e1499d06f157eb
// PMC4306669  c10ffe3f656a3d1ef1709d3b94bea5115227e9c33484c9e216fef63a2d81953a

// Test performance across cancers and associations in people unselected for
// blood disorders have no matching treatment slice. Cohorts live on each paper.
export const pool251 = definePool({
  pool: 251, results: batch, additions: {}, readings: [],
});
