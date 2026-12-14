import batch from "../paper-results-fulltext-pool353-w50-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC11102167: JATS, five tables and two supplementary files (the questionnaire and the COST items).
// The second interview covers only patients who confirmed regular aid, with no group without aid.
// Two tests stay unrecorded: payment by income at baseline (shown as a figure, groups not tabulated) and the
// other second-interview variables (no p-values printed). Backfill if the authors' data file is read.
// PMC11153137: JATS and supplementary tables. Balanced accuracy, AUPRC, zero-shot and new colorectal cohort
// values are figures only.
// Neither study compares treatment options, so both stay at paper level.
export const pool353 = definePool({
  pool: 353, results: batch, additions: {}, readings: [],
});
