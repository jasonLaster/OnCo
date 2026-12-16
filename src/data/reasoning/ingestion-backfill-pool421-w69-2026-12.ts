import batch from "../paper-results-fulltext-pool421-w69-2026-12.json";
import { definePool } from "./ingestion-pool";

// The IACC hospital-based cancer registry in Luanda, Angola (2012 to 2016) and the Eritrean National
// Health Laboratory colorectal cancer incidence audit (2011 to 2017) are descriptive registry studies.
// Neither paper compares clinical treatment options.
export const pool421 = definePool({
  pool: 421,
  results: batch,
  additions: {},
  readings: [],
});
