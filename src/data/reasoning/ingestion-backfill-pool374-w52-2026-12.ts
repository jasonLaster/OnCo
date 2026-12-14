import batch from "../paper-results-fulltext-pool374-w52-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC10516323 (Peru, childhood cancer initiative): a documentary account with no tables. The one outcome figure,
// treatment abandonment 18.6% to 8.5%, is attributed in the article to outside sources and has no years, counts or
// test. Survival (63.7%) and out-of-pocket figures are cited background and are not typed; training and registry
// counts are programme activity, not cancer outcomes.
//
// PMC10584276 (Yemen, Cureus): five tables, no figures or supplement. Conflicts, kept as printed:
// - Title and Results describe admitted patients; Methods recruit from an outpatient clinic and exclude anyone
//   hospitalised for more than 24 hours. Recruitment ends 31 March in one sentence and 31 May 2022 in another.
// - Methods compute body mass index from habitual weight.
// - Breast cancer: crude underweight 12/122 against 36/174, adjusted odds ratio 2.60 (above 1).
// - "96% decreased chance" in the text is an odds ratio of 0.96 per year of age.
// - The text reads the underweight counts (37 women, 11 men) as "49% malnourished" by weight loss.
// - Table 3 totals differ from Table 1 (married, widowed, qat, uncle); 83.3% comorbidity against 38.5% in Table 3.
// Not typed: Table 2 age 60 or over (the group counts sum to 77, not 64), family income mean, sociodemographic
// baseline rows, and the Discussion's radiotherapy and chemotherapy association, for which no data are printed.
// Collected but never reported: metastasis, performance status, previous and current treatment.
// The paper reports no interaction test and no sensitivity analysis, and compares no treatments.
export const pool374 = definePool({
  pool: 374, results: batch, additions: {}, readings: [],
});
