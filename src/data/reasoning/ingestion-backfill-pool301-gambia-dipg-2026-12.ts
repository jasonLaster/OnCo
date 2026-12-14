import batch from "../paper-results-fulltext-pool301-gambia-dipg-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC3787012 ae9580fd714a1d266f55fbe8963a2092b6c55722745bbb7ccd7d6daf45c39337
// PMC3290731 b91d75b4973ea216065add17c6ca239cabc12b19dbc9f97cb791de2c4cc27de3
// The Gambia registry reports incidence, so no treatment claim reads it.
// Time to progression has no endpoint in the graph (it is not progression-free survival), so it stays unbound.
const population = { cancer: "dipg-dmg" };
const design = {
  slice: "glioblastoma-mgmt", population, intervention: ["peginterferon-alfa-2b"], comparatorKind: "none" as const,
  regimen: "Weekly low-dose PEG-Intron after radiotherapy",
};

export const pool301 = definePool({
  pool: 301, results: batch, prefix: "p301-peg-",
  additions: {
    "glioblastoma-mgmt": {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p301-peg", trial: "nct00036569", n: 32, description: "Children with diffuse intrinsic pontine glioma given PEG-Intron after radiotherapy" },
        { id: "p301-peg-not-delayed", containedIn: "p301-peg", description: "The same children without the two who delayed radiotherapy" },
        { id: "p301-peg-biomarker", containedIn: "p301-peg", n: 27, description: "Children with serial serum and urine samples" },
        { id: "p301-peg-qol", containedIn: "p301-peg", n: 7, description: "Children with parent quality of life ratings at baseline and before cycle 3" },
      ],
    },
  },
  readings: [
    ["os-2y", design, "overall-survival", "The trial compared one group with older studies, and the authors say the older survival figures may be too high.", "In a single-group trial of children with diffuse intrinsic pontine glioma given PEG-Intron after radiotherapy, the 2-year survival from diagnosis was 14.3%. The authors found this was not significantly better than the historical figure."],
    ["os-median", design, "overall-survival", "Every child received the same treatment, so this cannot show whether it changed how long they lived.", "In the same trial, median overall survival from diagnosis was 351 days."],
    ["grade3", design, "adverse-event", "The paper counts events, not children, and its list of event types adds to one fewer than its total.", "The trial reported 20 grade 3 toxic events at least possibly caused by PEG-Intron."],
  ],
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: r => r.endpointType === "safety" ? "rate-description" : "single-arm",
    uncontrolled: { when: () => true, note: "The trial had no control group. " },
  },
});
