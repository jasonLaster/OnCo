import batch from "../paper-results-fulltext-pool254-detection-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the verified PMC JATS before parsing.
// PMC13440513  b58723186b6c75b821b7e4d0cdba50acefc57455a7ad1d4eefb9a98151f21869
// PMC13821158  5d3f1b544f65842309651be1b6047b26954dcf392a9654c8b2ffcfd714e9e322

// Staging scans count lesions and management decisions. The survivorship
// slice concerns surveillance after treatment. Neither it nor a treatment
// comparison represents these scans or the multicancer specimen sets.
export const pool254 = definePool({
  pool: 254, results: batch, additions: {}, readings: [],
});
