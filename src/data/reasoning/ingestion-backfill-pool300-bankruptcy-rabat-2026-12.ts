import batch from "../paper-results-fulltext-pool300-bankruptcy-rabat-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC4240626 JATS f227cb6f7a57611daf4ebd72aaa2f5e098a6ca2ad4684a95f255cb4047773001
// PMC3737118 JATS fb6c7397e7ea4b362afc1079f0eaa718d5e8f5f085eed2fe15652743884111b8
// Bankruptcy after a diagnosis and registry incidence compare no treatment
// options. Keep both at paper level.
export const pool300 = definePool({
  pool: 300, results: batch, additions: {}, readings: [],
});
