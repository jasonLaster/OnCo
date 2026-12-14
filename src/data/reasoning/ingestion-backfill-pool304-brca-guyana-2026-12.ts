import batch from "../paper-results-fulltext-pool304-brca-guyana-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC2948529 JATS e7147704bd705b827f85062d60e2c87b647fcea75bc605ed20164d90b9854e04
// PMC2638466 JATS 2343402dee9fc71e8d3b3cb7d08edc7a321b5df9134289a35091d88cc00738d2
// The PROSE surgery comparisons have no slice to bind to, and its follow-up clock
// differs between groups. The Guyana counts compare no treatment options. Keep
// both at paper level.
export const pool304 = definePool({
  pool: 304, results: batch, additions: {}, readings: [],
});
