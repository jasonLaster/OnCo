import batch from "../paper-results-fulltext-pool717-imaging-prognosis-2026-12-20.json";
import { definePool } from "./ingestion-pool";

// Lesion response, unselected breast tumour specimens and mixed liver tumour
// ablations have no matching treatment decision population and endpoint.
export const pool717 = definePool({
  pool: 717, results: batch, additions: {}, readings: [],
});
