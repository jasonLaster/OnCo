import batch from "../paper-results-fulltext-pool363-w51-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC11508132 (Puerto Rico hurricane disruption): six tables; no supplement; the two figures are images.
// The p-values are chi-square, Fisher or t-test comparisons; the paper reports no interaction test or survival curve.
// Model 2 names its reference "San Juan" in Table 6 and the San Juan Metropolitan Area in the text.
// Table 6 adjusts for age and marital status although the text says the unadjusted models fitted best.
// The text gives stage counts for disrupted chemotherapy and radiotherapy "excluding" 31 and 20 missing observations;
// Table 4 shows those are missing delays, and the stage counts add to everyone disrupted.
// The 50% over 30 days and 14% over 90 days have no printed denominator and cannot be rebuilt from Table 4.
// Not typed: Figure 2's percentages for three regions (image), Table 1 (municipalities), and the adjustments for
// insurance, preparedness and medicine, which are described with no estimates.
//
// PMC11526534 (Kazakhstan mortality): Table 1 and the supplement DOCX (Tables S2 to S6) are text.
// Figures 1 to 3 and S1 to S7 are images, so under-18 and 75-and-over trends are not typed.
// Conflicts, kept as printed and said on the paper record:
// - Table 1 totals 123,622 deaths; the site shares match 123,077, the sum of Table S2, which equals 123,622 less the
//   thyroid row. The yearly differences also equal the thyroid row. The paper does not explain it.
// - The count includes D00 to D48, which are not all cancers.
// - The Discussion names West Kazakhstan among the largest regional increases; Table S6 gives it -0.93.
// - The Results say the mortality-to-incidence ratio rose from 2020 to 2021; Table S2 shows 0.42, then 0.40.
// - The limitations give "nine-time points (2014-2020)"; the study runs 2014 to 2022.
// Not typed: Table S4's leukaemia row (printed as 0.00 with no interval) and Table S1 (code list).
// Neither study compares treatment options, so both stay at paper level.
export const pool363 = definePool({
  pool: 363, results: batch, additions: {}, readings: [],
});
