import batch from "../paper-results-fulltext-pool248-saint-lucia-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC8124473  b547bd3c0b15de7d0a911610fda10ad2e8670ca350a49ef109ac49ba429c2ad3
// PMC9180699  51c84eb8b064514ef39cc28d328bc0d04cdb3a01deac0d701bbc99c9b9a1a855

// The social support analysis reused 44 of the 50 Saint Lucia interviews.
// Keep these mixed-cancer observations on the papers. Neither report compared treatments.
export const pool248 = definePool({
  pool: 248, results: batch, additions: {}, readings: [],
});
