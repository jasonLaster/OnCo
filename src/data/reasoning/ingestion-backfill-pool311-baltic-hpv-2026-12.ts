import batch from "../paper-results-fulltext-pool311-baltic-hpv-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC13127107 JATS SHA-256 0793d527dc7d01e8adf0be0558632c8a2fef18b25c9adfd8d85b0d7e55bf2b02
// PMC13141220 JATS SHA-256 98570790e3671d1827bd680352fe6393b3ae9aae0b11e5749fa7e382315dd839
// A radiotherapy capacity census and a single-group HPV self-sampling pilot compare no treatment
// options, so the results stay at paper level and no claim cites them.
export const pool311 = definePool({
  pool: 311, results: batch, additions: {}, readings: [],
});
