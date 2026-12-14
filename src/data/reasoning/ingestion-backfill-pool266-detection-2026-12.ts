import batch from "../paper-results-fulltext-pool266-detection-2026-12.json";
import { definePool } from "./ingestion-pool";

// JATS SHA-256 before parsing
// PMC12728497  2176123f0d9f971006d96c1642b50315efb42688de1496ef54d14366da8d67db
// CAC2-45-1645-s001.docx  3b4dd3e4977c171485b2e90419f45125c20b5a4fcd26359cc99d7e171c18eace
// PMC12676274  3846c687ca057c07cbb5b8268821c9ff391bbb82a864eb8d1ee99f2b0d662bee

// Diagnostic performance and a descriptive hospital series have no treatment
// contrast. The subgroup tests compare accuracy, not differences in benefit.
export const pool266 = definePool({
  pool: 266, results: batch, additions: {}, readings: [],
});
