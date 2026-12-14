import batch from "../paper-results-fulltext-pool375-w52-2026-12.json";
import { definePool, type PoolDesign } from "./ingestion-pool";

// A backfill of the Marhold series of pembrolizumab before surgery for triple-negative breast cancer (PMID 38025838),
// and stage and diagnosis figures from one Syrian cancer hospital (PMID 38097985). The Syrian study compares no
// treatments, so it has no readings.
const additions = { "tnbc-residual": { cohorts: [], bindings: [], claims: [], defeaters: [] } };

const designs = {
  marhold: {
    slice: "tnbc-residual", intervention: ["pembrolizumab"], comparator: [], comparatorKind: "none",
    regimen: "Neoadjuvant pembrolizumab plus chemotherapy",
    population: { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["neoadjuvant"] },
  },
} satisfies Record<string, PoolDesign>;

const limits = {
  safety: "A review of records at three hospitals with 35 patients and no comparison treatment. Local investigators graded the side effects.",
  response: "A review of records with 35 patients who all had surgery before the data cutoff, so people who did not reach surgery are not counted.",
  groups: "The groups were not assigned at random and are very small. The difference may come from who could stay on treatment, and it does not show that changing treatment would change the result.",
};

const who = "35 patients with early triple-negative breast cancer given pembrolizumab with chemotherapy before surgery in Austria and England";

export const pool375 = definePool({
  pool: 375, results: batch, additions, designs, limits, prefix: "38025838-",
  readings: [
    ["irae-any", "marhold", "adverse-event", "safety", `An immune-related side effect of any grade was recorded in 22 of ${who}.`],
    ["irae-g3", "marhold", "adverse-event", "safety", `An immune-related side effect of grade 3 or higher was recorded in 7 of ${who}.`],
    ["pembro-stop", "marhold", "treatment-discontinuation", "safety", `Pembrolizumab was stopped before surgery in 13 of ${who}.`],
    ["chemo-stop", "marhold", "treatment-discontinuation", "safety", `Chemotherapy before surgery was stopped for good in 6 of ${who}.`],
    ["pcr-all", "marhold", "pathologic-complete-response", "response", `No invasive cancer was found at surgery (a pathological complete response) in 20 of ${who}.`],
    ["pcr-early-stop", "marhold", "pathologic-complete-response", "groups", "None of 4 patients who stopped treatment by week 12 had a pathological complete response, compared with 20 of 31 who did not stop by then."],
    ["pcr-dose-reduction", "marhold", "pathologic-complete-response", "groups", "A pathological complete response was recorded in 17 of 27 patients with a chemotherapy dose reduction and 3 of 8 without one, a difference that was not statistically significant."],
  ],
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : r.groupBasis === "measured-characteristic" ? "prognosis" : "rate",
    inference: r => r.endpointType === "safety" ? "rate-description" : r.groupBasis === "measured-characteristic" ? "prognostic-association" : "single-arm",
    uncontrolled: { when: () => true, note: "The study had no comparison treatment. " },
  },
});
