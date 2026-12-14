import batch from "../paper-results-fulltext-pool273-registries-2026-12.json";
import { definePool } from "./ingestion-pool";

// JATS SHA-256 before parsing
// PMC10201047  15e7241ff859f448bb641f08dfe083f45c831aa781b61327ec5c9b357d8ce318
// PMC10308319  0b822be3da65e5041c43c8110e17264d9afeccfb12921bed4df88e4aa044d346

// Brunei reports population rates. Kinshasa reports the mix of diagnoses
// in pathology registers. Neither study compares treatment options.
export const pool273 = definePool({
  pool: 273, results: batch, additions: {}, readings: [],
});
