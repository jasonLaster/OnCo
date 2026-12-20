import batch from "../paper-results-fulltext-pool593.json";
import { definePool, type SliceAdditions } from "./ingestion-pool";

const additions = {
  "breast-surgery": {
    cohorts: [
      { id: "p593-dcis", trial: "time-dcis", description: "Glencer intralesional pembrolizumab pilot before surgery for high-risk ductal carcinoma in situ.", n: 9 },
      { id: "p593-first", trial: "time-dcis", description: "First dose cohort in the Glencer pilot.", n: 3, containedIn: "p593-dcis" },
      { id: "p593-chemo", description: "Guirao García cohort at two hospitals with blood counts before and after chemotherapy for early breast cancer.", n: 801 },
      { id: "p593-follow", description: "Women from the first hospital with long-term follow-up.", n: 454, containedIn: "p593-chemo" },
    ], bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

const base = { slice: "breast-surgery", population: { cancer: "breast-cancer" }, comparatorKind: "none" } as const;
const designs = {
  pilot: { ...base, intervention: ["pembrolizumab"] },
  chemo: { ...base, population: { ...base.population, clinicalStage: ["I", "II", "III"] }, intervention: [{ kind: "observation", id: "guirao-blood-counts" }] },
} as const;
const limits = {
  pilot: "The first dose cohort was small and received injections directly into the lesion before surgery.",
  response: "The cohort included several breast cancer subtypes and chemotherapy regimens. A complete response at surgery does not establish longer survival.",
  marker: "Infections and medicines that affect blood counts were inconsistently recorded. The follow-up analysis found no clear link with survival.",
  baseline: "The interval includes one, so the association is uncertain. The researchers lacked consistent records of infections and steroid use.",
  survival: "Follow-up came from one hospital. Splitting blood results at the median does not establish a clinical threshold.",
};
export const pool593 = definePool({
  pool: 593, results: batch, designs, additions, limits,
  rules: {
    kind: () => "rate",
    inference: r => r.id === "34035311-sae" ? "single-arm" : r.id === "41838228-pcr" ? "observational-rate" : "prognostic-association",
    uncontrolled: { when: () => true, note: "There was no randomised treatment comparison." },
  },
  readings: [
    ["34035311-sae", "pilot", "adverse-event", "pilot", "Glencer and colleagues reported no serious adverse events among the first three people given intralesional pembrolizumab for high-risk ductal carcinoma in situ."],
    ["41838228-pcr", "chemo", "pathologic-complete-response", "response", "In the Guirao García cohort, 249 of 801 women with early breast cancer had no invasive disease in the breast or axillary nodes at surgery after chemotherapy."],
    ["41838228-nlr-pcr", "chemo", "pathologic-complete-response", "marker", "In the Guirao García early breast cancer cohort, the adjusted odds ratio for complete response at surgery per unit of the neutrophil-to-lymphocyte ratio after chemotherapy was 0.91 (95% confidence interval 0.84 to 0.98)."],
    ["41838228-sii-pcr", "chemo", "pathologic-complete-response", "marker", "In the Guirao García early breast cancer cohort, the adjusted odds ratio for complete response at surgery per unit of the systemic immune-inflammation index after chemotherapy was 0.65 (95% confidence interval 0.47 to 0.89)."],
    ["41838228-base-nlr-pcr", "chemo", "pathologic-complete-response", "baseline", "In the Guirao García early breast cancer cohort, the adjusted odds ratio for complete response at surgery per unit of the neutrophil-to-lymphocyte ratio before chemotherapy was 0.98 (95% confidence interval 0.86 to 1.12)."],
    ["41838228-base-sii-pcr", "chemo", "pathologic-complete-response", "baseline", "In the Guirao García early breast cancer cohort, the adjusted odds ratio for complete response at surgery per unit of the systemic immune-inflammation index before chemotherapy was 0.93 (95% confidence interval 0.61 to 1.42)."],
    ["41838228-nlr-os", "chemo", "overall-survival", "survival", "Among 454 women with early breast cancer in the Guirao García follow-up cohort, overall survival showed no clear difference between groups split at the median neutrophil-to-lymphocyte ratio after chemotherapy (log-rank p = 0.69)."],
    ["41838228-nlr-dfs", "chemo", "disease-free-survival", "survival", "Among 454 women with early breast cancer in the Guirao García follow-up cohort, disease-free survival showed no clear difference between groups split at the median neutrophil-to-lymphocyte ratio after chemotherapy (log-rank p = 0.66)."],
    ["41838228-sii-os", "chemo", "overall-survival", "survival", "Among 454 women with early breast cancer in the Guirao García follow-up cohort, overall survival showed no clear difference between groups split at the median systemic immune-inflammation index after chemotherapy (log-rank p = 0.78)."],
    ["41838228-sii-dfs", "chemo", "disease-free-survival", "survival", "Among 454 women with early breast cancer in the Guirao García follow-up cohort, disease-free survival showed no clear difference between groups split at the median systemic immune-inflammation index after chemotherapy (log-rank p = 0.64)."],
  ],
});
