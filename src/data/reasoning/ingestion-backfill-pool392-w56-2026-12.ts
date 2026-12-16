import batch from "../paper-results-fulltext-pool392-w56-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC9911041 (PMID 36776359) is a descriptive registry review of Libyan cancer patients
// treated at King Hussein Cancer Center in Jordan (2006 to 2019), with a descriptive
// stage-at-presentation comparison against Jordanian KHCC patients and no treatment comparison.
// PMC8172025 (PMID 34077436) is an observational survival cohort of Gaza cancer patients
// stratified by Israeli exit permit approval status across all cancer types rather than
// comparing oncology treatment regimens. Neither study fits a clinical treatment slice,
// so results stay at paper level with no slice claims.
export const pool392 = definePool({
  pool: 392, results: batch, additions: {}, readings: [],
});
