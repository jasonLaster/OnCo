import batch from "../paper-results-fulltext-pool282-golestan-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC7196888 JATS SHA-256 ccda4aa4f6fcd7ff8263ed1b42d136577c899c937afce5beacda833955f968a2
// mmc1.pdf SHA-256 8120450b97c5cc0c8fabc7185689b87a91a3560d19ca9ce0ca9d5bff9f229e8b
// Golestan measures exposure before a first cancer. No treatment situation
// describes that contrast. The neuroscience commentary reviews other studies.
export const pool282 = definePool({
  pool: 282, results: batch, additions: {}, readings: [],
});
