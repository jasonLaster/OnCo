import batch from "../paper-results-fulltext-pool366-w51-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC10308207 (Vave campaign, Samoa): uncontrolled before-and-after and survey figures. Not typed: the overall
// pre/post p = 0.038, which names no composite score; session reach; Figure 1 (an image). The text prints 60% for
// April enquiries against counts of 24 of 34; kept as a source conflict.
//
// PMC10419602 (Sybil lung cancer risk model): the nine tables are images and were not quoted; the separate data
// supplement is not in the open archive, which holds only image files. Tables A2 and A5 were checked against the PDF and saved in research/paper-archive/review/36634294.json.
// - Table 1: yearly areas under the curve for all three test sets (no six-year value at MGH).
// - Table A2: subgroups, with no age 70 to 80 row and no interaction tests.
// - Table A5: baseline and follow-up rows; follow-up shows no advantage over Lung-RADS.
// - Tables A4 and A6: intermediate years and laterality.
// Conflicts: MGH patient count differs between Methods and Figure 1; cancer counts in the text differ from the
// future-cancer examination counts in Table A3; Results cites Table 2 for values that are in Table 1.
// Neither study compares treatment options, so both stay at paper level.
export const pool366 = definePool({
  pool: 366, results: batch, additions: {}, readings: [],
});
