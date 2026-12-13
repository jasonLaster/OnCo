import batch from "../paper-results-fulltext-pool213-detection-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC11027492  2085273f8b7814286b6fd29784c914c0fd81f1efc4554e3fd9c05868df335cdb
// PMC12226006  8e4e773bbbcf78ba984fc5a4a5553b9048b50892c37cc8b7b77ca4c45ee913ea

// Neither population has a cancer treatment slice. PATHFINDER followed diagnostic
// workups after screening. The TSC registry included cases only, and predictive
// values for relatives came from a model. Neither study estimates treatment benefit.
export const pool213 = definePool({
  pool: 213, results: batch, additions: {}, readings: [],
});
