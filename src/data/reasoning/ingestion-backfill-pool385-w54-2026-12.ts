import batch from "../paper-results-fulltext-pool385-w54-2026-12.json";
import { definePool } from "./ingestion-pool";

// Pool 385 (wave 2026-12-w54):
// - PMID 34873875 (PMC9575496): descriptive cancer incidence and risk-factor cohort
//   among people living with HIV initiating ART in Harare, Zimbabwe (ZNCR linkage).
// - PMID 35817480 (PMC9274542): preclinical pharmacology (human primary cells,
//   CT26/MC38 mouse models, cynomolgus monkeys) of TransCon IL-2 beta/gamma.
// Neither paper compares clinical cancer treatment options in an oncology slice,
// so their results remain unbound in the reasoning graph.
export const pool385 = definePool({
  pool: 385,
  results: batch,
  additions: {},
  readings: [],
});
