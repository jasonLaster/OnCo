import batch from "../paper-results-fulltext-pool275-costs-incidence-2026-12.json";
import { definePool } from "./ingestion-pool";

// JATS SHA-256 before parsing
// PMC9004055  0cab6982a0dba28f22fcbda8cdac2687da8b2633fd2b5f2124cbadaa3b841574
// PMC9587886  5d072529e8ee2498d8b9fba3e622a3eedd2f54404f1ac7c1681d09e344e8ebba

// National costs and registry incidence describe populations. Neither paper
// estimates a treatment contrast for an existing reasoning slice.
export const pool275 = definePool({
  pool: 275, results: batch, additions: {}, readings: [],
});
