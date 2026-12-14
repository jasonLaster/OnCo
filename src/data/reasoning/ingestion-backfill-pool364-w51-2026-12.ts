import batch from "../paper-results-fulltext-pool364-w51-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC12067558 (Nigeria breast cancer costs): JATS prose and seven tables; no open supplement, no figures.
// Not typed: the logistic-regression tests of length of stay, stage and age (no comparison groups or estimates are
// named), and the one, three and five year lifetime utility values, which the methods describe and nowhere report.
// Conflicts kept on rows: mean age, household size median or mean, the capacity-to-pay definition and its standard
// deviation, the regional average (652.51 in text, 1230.90 in Table 3), chemotherapy 68 or 66, and the direction
// of the Table 7 percentages (read as row shares because rows, not columns, add to 100).
//
// PMC11664511 (Zambia screening): prose and three tables. The two supplements are a STROBE checklist and an ethics
// letter. No interaction test, sensitivity analysis or printed omnibus test; the abnormal-result model named in the
// methods has no results. Table 3 adjusted rows that differ from the text keep both readings.
// Neither study compares treatment options, so both stay at paper level.
export const pool364 = definePool({
  pool: 364, results: batch, additions: {}, readings: [],
});
