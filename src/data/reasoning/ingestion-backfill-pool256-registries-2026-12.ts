import batch from "../paper-results-fulltext-pool256-registries-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC13047240  3099b32fed7a6a411475b15e7c29e45b2c37c4bb3df2cfd8c680eb20ea4f9822
// PMC13281576  905f569cbd695beaacfb9dfafc62e8443bc045b0dbe0df8874f711bb00ac4e93

// Bhutan reports population rates and separate counts of diagnoses and deaths.
// Laos describes cases at one centre. Neither study compares treatments.
export const pool256 = definePool({
  pool: 256, results: batch, additions: {}, readings: [],
});
