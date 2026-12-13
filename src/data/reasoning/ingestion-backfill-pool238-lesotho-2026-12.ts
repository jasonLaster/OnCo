import batch from "../paper-results-fulltext-pool238-lesotho-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC13713295  d9bb23898aa8772d54949876a206bb7789dc2c817fb31c5d8b94deebff5aab95
// PMC12231998  c1e07f0f63b40eb3115c9467fd41bf9b352ed85337c616cb4c384cb67cbf7240

// Neither survey measures a cancer treatment effect. The cervical cancer
// treatment slice has no endpoint for screening uptake, visit costs or waits.
// Keep these on their papers, with the screening subset separate from all visits.
export const pool238 = definePool({
  pool: 238, results: batch, additions: {}, readings: [],
});
