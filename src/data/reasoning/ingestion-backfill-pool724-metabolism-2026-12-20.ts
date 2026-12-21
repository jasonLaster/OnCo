import batch from "../paper-results-fulltext-pool724-metabolism-2026-12-20.json";
import { definePool } from "./ingestion-pool";

// PMID 34136522 is an uncontrolled N=1 case report of self-administered ketogenic therapy plus delayed debulking;
// PMID 26853473 is a 9-patient intraoperative 13C-glucose metabolic tracer study without clinical treatment outcomes.
// Neither paper tests a treatment contrast against a reasoning slice endpoint, so results remain unbound at paper level.
export const pool724 = definePool({
  pool: 724, results: batch, additions: {}, readings: [],
});
