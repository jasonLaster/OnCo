import batch from "../paper-results-fulltext-pool341-w49-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC12578847 and PMC12646092: JATS, plus the Georgia supplement DOCX (rural and urban tables).
// Company real-world follow-up of a screening blood test and a survey of primary care staff
// compare no treatment options, so both stay at paper level.
export const pool341 = definePool({
  pool: 341, results: batch, additions: {}, readings: [],
});
