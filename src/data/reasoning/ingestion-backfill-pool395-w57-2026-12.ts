import batch from "../paper-results-fulltext-pool395-w57-2026-12.json";
import { definePool } from "./ingestion-pool";

// Chemotherapy unit implementation in Kinshasa (DRC, PMID 34221117) and SAHPRA
// regulatory review timelines in South Africa (PMID 34366850) are descriptive
// health-system and regulatory reports; neither compares oncology treatment options.
export const pool395 = definePool({
  pool: 395, results: batch, additions: {}, readings: [],
});
