import batch from "../paper-results-fulltext-pool290-breast-genetics-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC6093350 JATS SHA-256 e2332292e7039ed8fa2c1dfd8833554cabe7f964d9918494706213e525d903d7
// djy106_supp.pdf SHA-256 763d9b6e733627cd5f25a174272816c4194ba3836ee87163fbfef09903da42f0
// PMC6161833 JATS SHA-256 5fcd329a6aa3b897dcb75ba5e6bbe1be07d61bfb6c7696551f90d468e0796a75
// Both reports study inherited susceptibility. Neither compares treatment
// options or measures a change in outcomes from offering genetic testing.
export const pool290 = definePool({
  pool: 290, results: batch, additions: {}, readings: [],
});
