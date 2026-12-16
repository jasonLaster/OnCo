import batch from "../paper-results-fulltext-pool406-w61-2026-12.json";
import { definePool } from "./ingestion-pool";

// Gynaecological cancer incidence in Eritrea (Medhin et al., Sci Rep 2020) and the pan-cancer
// repertoire of mutational signatures (Alexandrov et al., Nature 2020) are descriptive studies.
// Neither paper compares clinical treatment options.
export const pool406 = definePool({
  pool: 406,
  results: batch,
  additions: {},
  readings: [],
});
