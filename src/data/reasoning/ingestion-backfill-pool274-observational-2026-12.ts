import batch from "../paper-results-fulltext-pool274-observational-2026-12.json";
import { definePool } from "./ingestion-pool";

// JATS SHA-256 before parsing
// PMC8776579  b1b975b7a7a592063ddd63bb214cc77782e43f398fe80664ae52fc84588f5918
// PMC9272643  2fff7adaa93105d6e88e425b743717e19a3665d8e31a5e64e989d73f9fdc1f62

// Neither study compares treatments. Keep the genomic associations and
// registry observations at paper level. Incidence is per population, so
// the summaries retain that unit instead of assigning person-years.
export const pool274 = definePool({
  pool: 274, results: batch, additions: {}, readings: [],
});
