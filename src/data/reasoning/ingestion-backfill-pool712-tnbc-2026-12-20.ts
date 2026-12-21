import batch from "../paper-results-fulltext-pool712-tnbc-2026-12-20.json";
import { definePool } from "./ingestion-pool";

// The discovery pairs describe sample selection. No treatment contrast was tested.
export const pool712 = definePool({
  pool: 712, results: batch, additions: {}, readings: [],
});
