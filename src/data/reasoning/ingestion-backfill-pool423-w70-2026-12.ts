import batch from "../paper-results-fulltext-pool423-w70-2026-12.json";
import { definePool } from "./ingestion-pool";

// Blantyre, Malawi cancer registry incidence (2008 to 2010) and Madagascar HPV
// self-testing VIA/VILI triage compliance are descriptive epidemiology and
// screening implementation studies. Neither study compares clinical treatments.
export const pool423 = definePool({
  pool: 423,
  results: batch,
  additions: {},
  readings: [],
});
