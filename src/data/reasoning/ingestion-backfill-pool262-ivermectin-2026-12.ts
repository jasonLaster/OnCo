import batch from "../paper-results-fulltext-pool262-ivermectin-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the PMC JATS before parsing.
// PMC13169398  65be327bc82dd74930e816b4e7b757f451f377a14cfe224e28b17049f87382f7
// PMC13265026  db23ecc66bc4e85b5744506a0dc042682ca775ef31884dc9f3d9c976258af2d9

// Keep the order rates and serial observations from a single case on their
// papers. Neither study estimates treatment benefit or comparative harm.
export const pool262 = definePool({
  pool: 262, results: batch, additions: {}, readings: [],
});
