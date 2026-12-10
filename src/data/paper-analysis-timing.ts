import type { Paper } from "@/lib/schema";

/** Publication-specific analysis timing, verified in each PMID's abstract.
 * Use a common median only where the report gives one for the analysis population.
 * A report can update an earlier analysis of the same trial.
 */
export const paperAnalysisTiming: Record<string, NonNullable<Paper["analysisTiming"]>> = {
  "30345906": { medianFollowUpMonths: 12.9 },
  "32101663": { medianFollowUpMonths: 15.5 },
  "32966830": {
    dataCutoff: "2020-04-03",
    arms: [
      { name: "Atezolizumab plus chemotherapy", medianFollowUpMonths: 20.6 },
      { name: "Placebo plus chemotherapy", medianFollowUpMonths: 19.8 },
    ],
  },
  "33278935": {
    dataCutoff: "2019-12-11",
    arms: [
      { name: "Pembrolizumab plus chemotherapy", medianFollowUpMonths: 25.9 },
      { name: "Placebo plus chemotherapy", medianFollowUpMonths: 26.3 },
    ],
  },
  "35093516": { medianFollowUpMonths: 54 }, // Reported as 4.5 years.
  "35857659": { medianFollowUpMonths: 44.1 },
  "38246194": {
    arms: [
      { name: "Individualised neoantigen therapy mRNA-4157 plus pembrolizumab", medianFollowUpMonths: 23 },
      { name: "Pembrolizumab", medianFollowUpMonths: 24 },
    ],
  },
  "38211606": { dataCutoff: "2023-05-31", medianFollowUpMonths: 22.5 },
  "39282906": { dataCutoff: "2024-03-22", medianFollowUpMonths: 75.1 },
  "41213939": { medianFollowUpMonths: 17.8 },
};
