import batch from "../paper-results-fulltext-pool193-breast-2026-12.json";
import { LIMITED } from "./breast-surgery/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { DEFAULT_RULES, definePool, type PoolDesign, type PoolReading } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC5672806 0cdb9b4b7f0b98bc5ae312a14cdd9717846005033777f55207b6c5341f8dc8e9
// PMC4086643 50e6232bb9e4421655e7f52f33b5f80dc4becf1e32d3766a7bc4c581e1818fa3

const surgery: PoolDesign = {
  slice: "breast-surgery", comparatorKind: "active",
  population: { ...LIMITED, axillaryFinding: ["sentinel-micro", "sentinel-1-2-macro"] },
};

// TBCRC 011 allowed HER2-positive tumours and included unresectable local disease.
// The safety series includes two women subsequently found to be ER-positive.
const treated: PoolDesign = {
  slice: "metastatic-tnbc", population: { cancer: "breast-cancer", clinicalStage: ["III", "IV"] },
  intervention: ["bicalutamide"], comparatorKind: "none",
  regimen: "Bicalutamide alone in the androgen receptor-selected study of advanced breast cancer",
};

const additions: Record<string, SliceAddition> = {
  "breast-surgery": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p193-z-dfs", n: 853, containedIn: "bsurg-z0011", description: "Z0011 disease-free survival analysis, 435 assigned sentinel surgery alone and 418 assigned axillary dissection." },
    { id: "p193-z-lrrfs", n: 854, containedIn: "bsurg-z0011", description: "Z0011 locoregional relapse-free survival analysis, 436 assigned sentinel surgery alone and 418 assigned axillary dissection." },
  ] },
  "metastatic-tnbc": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p193-ar-screen", n: 424, description: "TBCRC 011 participants screened for androgen receptor expression." },
    { id: "p193-ar-treated", n: 28, containedIn: "p193-ar-screen", description: "All women who started bicalutamide, including two later found to have oestrogen receptor-positive disease." },
    { id: "p193-ar-evaluable", n: 26, containedIn: "p193-ar-treated", description: "Women evaluable for clinical benefit under the trial's hormone receptor criteria." },
    { id: "p193-ar-pfs", containedIn: "p193-ar-treated", description: "Women in the progression-free survival analysis. The text does not specify the number analysed." },
  ] },
};

const dfs = "This measure counts death or the first breast cancer recurrence. The confidence interval allows both benefit and harm.";
const regional = "The authors did not specify the starting point for this measure. The confidence interval allows both benefit and harm.";
const toxicity = "The researchers considered a link to bicalutamide possible. This small study cannot establish the cause or estimate the risk precisely.";
const liver = "All severe liver test abnormalities occurred in the same woman. Cancer was progressing in her liver, so the cause was uncertain.";

// Keep screening and best-response categories in the paper data. There is no matching
// endpoint for clinical benefit including stable disease. No objective response was confirmed.
const readings: PoolReading<never, string>[] = [
  ["z-morbidity", surgery, "adverse-event",
    "The follow-up report gives no numerical rates or severity grades for this comparison.",
    "In Z0011 for early breast cancer, the authors described avoiding the additional morbidity of axillary dissection with sentinel node surgery alone."],
  ["z-deaths", surgery, "overall-survival",
    "The study closed early with fewer deaths than planned. The authors did not prespecify this follow-up analysis.",
    "At a median follow-up of 9.3 years, Z0011 recorded 51 deaths after assignment to sentinel surgery alone and 59 after assignment to axillary dissection."],
  ["z-os-adjusted", surgery, "overall-survival",
    "The researchers adjusted for age and treatment after surgery. This secondary analysis uses a one-sided confidence bound.",
    "For sentinel surgery alone versus axillary dissection, the adjusted hazard ratio for death was 0.93 with a one-sided 95% upper bound of 1.28."],
  ["z-receptors", surgery, "overall-survival",
    "The exploratory test compared all groups together. It did not directly test whether hormone receptor status changed the effect of surgery.",
    "When Z0011 grouped women by surgery and hormone receptor status, the researchers found no statistically significant difference in overall survival across the groups."],
  ["z-dfs", surgery, "disease-free-survival",
    "Disease-free survival counts death or first breast cancer recurrence. The trial tested noninferiority for overall survival.",
    "At 10 years, estimated disease-free survival was 80.2% with sentinel surgery alone and 78.2% with axillary dissection."],
  ["z-dfs-events", surgery, "disease-free-survival",
    "Disease-free survival counts death or first breast cancer recurrence. Crude event proportions do not account for follow-up time or censoring.",
    "In Z0011, disease-free survival events were recorded in 73 of 435 women assigned sentinel surgery alone and 82 of 418 assigned axillary dissection."],
  ["z-dfs-unadjusted", surgery, "disease-free-survival", dfs,
    "For sentinel surgery alone versus axillary dissection, the hazard ratio for recurrence or death was 0.85 (95% confidence interval 0.62 to 1.17)."],
  ["z-dfs-adjusted", surgery, "disease-free-survival", dfs,
    "After adjustment for age and treatment after surgery, the hazard ratio for recurrence or death with sentinel surgery alone versus axillary dissection was 0.90 (95% confidence interval 0.68 to 1.18)."],
  ["z-lrrfs", surgery, "locoregional-recurrence-free",
    "The report does not give a separate starting point for this measure. The percentages cannot be read as the risk of a recurrence in the lymph nodes alone.",
    "Estimated locoregional relapse-free survival at 10 years was 83.0% with sentinel surgery alone and 81.2% with axillary dissection."],
  ["z-lrrfs-unadjusted", surgery, "locoregional-recurrence-free", regional,
    "For locoregional relapse-free survival, the hazard ratio with sentinel surgery alone versus axillary dissection was 0.87 (95% confidence interval 0.62 to 1.22)."],
  ["z-lrrfs-adjusted", surgery, "locoregional-recurrence-free", regional,
    "For locoregional relapse-free survival, the adjusted hazard ratio with sentinel surgery alone versus axillary dissection was 0.93 (95% confidence interval 0.66 to 1.31)."],
  ["z-systemic", surgery, "treatment-received",
    "The trial assigned the type of surgery. It cannot show whether leaving out systemic treatment is safe.",
    "After surgery, 423 of 436 women assigned sentinel surgery alone and 403 of 420 assigned axillary dissection received systemic treatment."],
  ["pfs", treated, "progression-free-survival",
    "The paper does not give a separate count for this analysis. The study selected tumours by androgen receptor staining and allowed HER2-positive disease.",
    "In the androgen receptor-selected breast cancer study, median progression-free survival from the start of bicalutamide was 12 weeks (95% confidence interval 11 to 22 weeks)."],
  ["fatigue", treated, "adverse-event", toxicity, "During bicalutamide treatment for advanced breast cancer, 6 of 28 women reported fatigue."],
  ["flush", treated, "adverse-event", toxicity, "During bicalutamide treatment for advanced breast cancer, 6 of 28 women had hot flashes."],
  ["edema", treated, "adverse-event", toxicity, "During bicalutamide treatment for advanced breast cancer, 6 of 28 women had swelling in their limbs."],
  ["ast", treated, "adverse-event", toxicity, "During bicalutamide treatment for advanced breast cancer, 7 of 28 women had a rise in the liver enzyme AST."],
  ["alt", treated, "adverse-event", toxicity, "During bicalutamide treatment for advanced breast cancer, 6 of 28 women had a rise in the liver enzyme ALT."],
  ["ast3", treated, "adverse-event", liver, "The bicalutamide breast cancer study recorded grade 3 elevation of AST in 1 woman."],
  ["bili3", treated, "adverse-event", liver, "The bicalutamide breast cancer study recorded grade 3 elevation of bilirubin in 1 woman."],
  ["alp3", treated, "adverse-event", liver, "The bicalutamide breast cancer study recorded grade 3 elevation of alkaline phosphatase in 1 woman."],
  ["nausea3", treated, "adverse-event", toxicity, "The bicalutamide breast cancer study recorded grade 3 nausea in 1 woman."],
  ["liver3", treated, "adverse-event", liver, "During bicalutamide treatment for advanced breast cancer, 1 of 28 women had grade 3 liver test abnormalities."],
  ["delay", treated, "adverse-event",
    "The researchers later attributed the enzyme elevations to cancer progression in the liver.",
    "A rise in the liver enzyme AST led to dose delays in 2 of 28 women taking bicalutamide for advanced breast cancer."],
  ["reduction", treated, "adverse-event",
    "The researchers later attributed the event to poorly controlled high blood pressure.",
    "Reduced blood flow to the brain led to a dose reduction in 1 of 28 women taking bicalutamide for advanced breast cancer."],
];

export const pool193 = definePool({
  pool: 193, prefix: "p193-", results: batch, additions, readings,
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : r.groupBasis === "single-group" || r.kind === "reported-percentage" || r.kind === "event-count" || r.kind === "observed-proportion" ? "rate" : "effect",
    inference: (r, c) => r.groupBasis === "single-group" ? "single-arm" :
      r.kind === "reported-percentage" || r.kind === "event-count" || r.kind === "observed-proportion" ? "rate-description" : DEFAULT_RULES.inference(r, c),
    uncontrolled: { when: r => r.groupBasis === "single-group", note: "Everyone in this study group received bicalutamide. There was no comparison group. " },
  },
});
