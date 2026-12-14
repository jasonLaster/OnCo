import batch from "../paper-results-fulltext-pool309-olomorasib-hpv-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC13121619 JATS 8a2db4fb88a05ba09249d3662b7f79c0c5674bec862ac65fc8999221b2b5d19c
// PMC13000116 (South African HPV vaccination impact, two cross-sectional surveys)
// Olomorasib is reported from one open-label arm and the HPV paper measures infection
// after a national programme. Neither compares treatment options, so no claim cites them.
export const pool309 = definePool({
  pool: 309, results: batch, additions: {}, readings: [],
});
