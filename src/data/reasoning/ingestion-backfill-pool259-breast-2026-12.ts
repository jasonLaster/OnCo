import batch from "../paper-results-fulltext-pool259-breast-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC11773541  20bfe3ea6aef873d313e8275e491775d94080c73fc67b84965f514adcbb275bb
// PMC12123598  21b4d98e5549c061a75edd701f93272f727bbdb609516331bfc8f9c719d03610

// Brazzaville describes presentation at a hospital. Hanoi estimates population
// incidence. Neither study compares treatments or screening strategies.
export const pool259 = definePool({
  pool: 259, results: batch, additions: {}, readings: [],
});
