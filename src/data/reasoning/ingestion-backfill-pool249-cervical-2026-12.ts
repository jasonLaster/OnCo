import batch from "../paper-results-fulltext-pool249-cervical-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the PMC JATS used for the table rows and denominators.
// PMC8849510  7a0cc07f094880ca792f2abca5a46f4a396b448636ce9e4dac585b0a93d61b38
// PMC8049330  c06a0cb584a41d023c35739752d188d27f4d19809279070a676796aaf6617239

// The cervical treatment slice covers advanced disease. Screening registers
// and a national cost model have no corresponding treatment comparison there.
export const pool249 = definePool({
  pool: 249, results: batch, additions: {}, readings: [],
});
