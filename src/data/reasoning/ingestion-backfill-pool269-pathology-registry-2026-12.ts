import batch from "../paper-results-fulltext-pool269-pathology-registry-2026-12.json";
import { definePool } from "./ingestion-pool";

// JATS SHA-256 before parsing
// PMC11485232  ed805c55cbe2a2c1de5cdd4fcd298240a89a4648b86f4edb1754fc513a98a489
// PMC11420287  4eaa0daecbcd6e4d5c38f7487a3b9df91c5dbc67f7f34f18c349e8ea5ea2187d

// Neither the retrospective image benchmarks nor the hospital registry
// estimates a treatment contrast in an existing reasoning slice.
export const pool269 = definePool({
  pool: 269, results: batch, additions: {}, readings: [],
});
