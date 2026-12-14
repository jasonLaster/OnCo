import batch from "../paper-results-fulltext-pool360-w50-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC11362303 (Hungarian lung cancer registry): JATS prose and three tables; the three figures are images.
// Not typed: the age-group rows of Table 1 (no 65 to 69 row, and the listed rows contradict the 82.5% the text
// gives for ages 55 to 79), survival by stage (curves only), the case-count corrections for other years, and the
// Discussion's "75 percent" advanced stage, which does not match Table 2.
//
// PMC12186853 (CHIEF pathology model): main text and captions in JATS. The supplementary information is not in the
// open archive (HTTP 404), so no per-dataset table or adjusted survival analysis was read.
// Backfill, printed only in figure captions, which the span verifier cannot check:
// - Figure 2: cancer detection against three methods, Wilcoxon P = 0.000061.
// - Extended Data Figure 1: origin accuracy 0.895, AUROC 0.9853, Wilcoxon P = 0.000015 and 0.003906.
// - Figure 5a: fifteen per-cohort log-rank P values (stages I and II); Figure 5b: per-cohort sample sizes.
// - Extended Data Figure 7: mixed-stage log-rank tests, 9,404 slides from 6,464 patients.
// - Extended Data Figure 9: lymphocyte and necrosis tests by cohort.
// Also untyped: MSI AUROC is given only as a range across three cohorts, IDH and independent-cohort mutation
// AUROCs are figure images, and the BRAF thyroid interval is printed without its dash.
// Neither study compares treatment options, so both stay at paper level.
export const pool360 = definePool({
  pool: 360, results: batch, additions: {}, readings: [],
});
