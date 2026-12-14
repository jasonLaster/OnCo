import batch from "../paper-results-fulltext-pool371-w51-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC10303325 and PMC10300313. Registry rates, stage and ethnicity counts (PMID 37370167) and a retrospective
// case-control study of a blood test (PMID 37387788). Neither compares treatment options, so both stay at paper
// level. Not read: the figures of both papers, the OncoSeek supplementary spreadsheet (Tables S1 to S3), and the
// Trinidad and Tobago mortality crosstabulation by age, whose column headings do not survive text extraction.
export const pool371 = definePool({
  pool: 371, results: batch, additions: {}, readings: [],
});
