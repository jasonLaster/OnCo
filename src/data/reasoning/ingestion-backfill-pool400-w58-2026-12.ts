import batch from "../paper-results-fulltext-pool400-w58-2026-12.json";
import { definePool } from "./ingestion-pool";

// JATS SHA-256 before parsing:
// PMC8674139 (PMID 34873345) 2351b6116c05700441d322445d702ceeb0ab3ac690e0e4cd4a58a73e2a86f94e
// PMC8843183 (PMID 35233276) c2fd5e4af89a513204299ac8c1b7f43203a65ac2fe4653cc29d94305e49a5083
//
// PATHFINDER (PMID 34873345, single-arm phase 2 trial of avapritinib in advanced
// systemic mastocytosis, NCT03580655) stays at paper level, consistent with EXPLORER
// (pool 280): the myeloproliferative treatment slice covers myelofibrosis and
// polycythaemia vera, not systemic mastocytosis. Uncached Europe PMC supplements
// (41591_2021_1539_MOESM1_ESM.pdf, 41591_2021_1539_MOESM2_ESM.pdf) and Extended Data
// figure panels remain backfill gaps.
//
// Zambia National Cancer Registry epidemiology (PMID 35233276, 2007 to 2014) is a
// descriptive population-based registry study with no treatment comparison.
export const pool400 = definePool({
  pool: 400,
  results: batch,
  additions: {},
  readings: [],
});
