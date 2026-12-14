import batch from "../paper-results-fulltext-pool357-w50-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC11254413 (Gedaref, Sudan): JATS, three tables. Withheld: triple-positive (151 of the receptor-tested patients,
// more than the 67 recorded as HER2-positive, so it cannot be right). Figure 1's yearly shares are in the figure
// only, apart from 2016 and 2018 in the text. The logistic model states no fitted number. No interaction test.
// PMC11257105 (Philippines NDHS 2022): JATS, four tables. Table 2 sample composition other than screening, IPV and
// access is not typed. Table 4 stars have no legend, so no p-value is read from them. Percentages are weighted and
// do not follow from the printed counts. No interaction test.
// Neither study compares treatment options, so both stay at paper level.
export const pool357 = definePool({
  pool: 357, results: batch, additions: {}, readings: [],
});
