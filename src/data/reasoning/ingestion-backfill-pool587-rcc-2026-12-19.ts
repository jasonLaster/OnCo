import batch from "../paper-results-fulltext-pool587-rcc-2026-12-19.json";
import { definePool, type SliceAdditions } from "./ingestion-pool";

const additions = {
  "rcc-treatment": {
    cohorts: [{ id: "p587-vaccinated", n: 9, description: "Braun, first two vaccine cohorts after complete resection of high-risk clear cell renal cell carcinoma" }],
    bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

const setting = "In Braun’s study of NeoVax with or without local ipilimumab after surgery for high-risk clear cell kidney cancer, ";
export const pool587 = definePool({
  pool: 587, results: batch, additions,
  designs: {
    vaccine: { slice: "rcc-treatment", population: { cancer: "rcc", rccHistology: ["clear-cell"], phase: ["adjuvant-after-primary-surgery"] },
      intervention: ["neovax"], comparator: [], comparatorKind: "none" },
  },
  limits: {
    safety: "This small study at one centre pooled vaccine alone with vaccine plus local ipilimumab. It excluded the higher dose cohort.",
    outcome: "This small study at one centre pooled two vaccine regimens. It cannot establish whether vaccination prevented recurrence or extended life.",
  },
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: () => "single-arm",
    uncontrolled: { when: () => true, note: "There was no unvaccinated control group. " },
  },
  readings: [
    ["39910301-dlt", "vaccine", "adverse-event", "safety", setting + "none of 9 people had dose-limiting toxicity."],
    ["39910301-reaction", "vaccine", "adverse-event", "safety", setting + "all 9 people had low-grade injection site reactions."],
    ["39910301-flu", "vaccine", "adverse-event", "safety", setting + "8 of 9 people had temporary flu-like symptoms."],
    ["39910301-recurrence", "vaccine", "time-to-recurrence", "outcome", setting + "none of 9 people had a recurrence after a median follow-up of 40.2 months from surgery."],
    ["39910301-death", "vaccine", "overall-survival", "outcome", setting + "1 of 9 people died from a cause unrelated to cancer or treatment."],
    ["39910301-dfs", "vaccine", "disease-free-survival", "outcome", setting + "median disease-free survival among 9 people had not been reached after a median follow-up of 34.7 months from first vaccination."],
  ],
});
