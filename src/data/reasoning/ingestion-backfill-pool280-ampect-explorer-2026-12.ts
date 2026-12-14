import batch from "../paper-results-fulltext-pool280-ampect-explorer-2026-12.json";
import { definePool } from "./ingestion-pool";

// JATS SHA-256 before parsing
// PMC8601264  d8a5c7e77291c649f8e943c13de257bcedaf12d3c04f2191d4e827d33c2825ac
// PMC8674134  9f81470a4c533f4f95e9a12e8e8a1242638dcc24c847d6cfddc3685ae1bae359
// 41591_2021_1538_MOESM1_ESM.pdf  bf3b5a61ae8126315837f4b13cff71f1b1c10efe9c961b103c8a21d4c7266b12

// EXPLORER stays at paper level. The myeloproliferative treatment slice
// covers myelofibrosis and polycythaemia vera, not systemic mastocytosis.
// AMPECT concerns PEComa specifically. Its marker comparisons within one arm
// cannot tell us whether the treatment effect varies with mutation status.
export const pool280 = definePool({
  pool: 280, results: batch, prefix: "p280-",
  additions: {
    "soft-tissue-sarcoma": {
      claims: [], bindings: [], defeaters: [],
      cohorts: [
        { id: "p280-a", trial: "ampect", n: 34, description: "AMPECT participants who received nab-sirolimus" },
        { id: "p280-ae", trial: "ampect", n: 31, containedIn: "p280-a", description: "Centrally confirmed malignant PEComa" },
        { id: "p280-ar", trial: "ampect", n: 12, containedIn: "p280-ae", description: "Confirmed responders" },
        { id: "p280-am", trial: "ampect", n: 25, containedIn: "p280-ae", description: "Tumour tissue sufficient for mutation profiling" },
        { id: "p280-ai", trial: "ampect", n: 25, containedIn: "p280-ae", description: "Tissue assessed by immunohistochemistry" },
        { id: "p280-ap", trial: "ampect", containedIn: ["p280-am", "p280-ai"], description: "Paired mutation and staining results" },
        { id: "p280-at", trial: "ampect", n: 8, containedIn: ["p280-ar", "p280-am"], description: "Responders with a TSC2 mutation" },
      ],
    },
  },
  designs: {
    ampect: { slice: "soft-tissue-sarcoma", population: { cancer: "pecoma" }, intervention: ["sirolimus-albumin-bound"], comparator: [], comparatorKind: "none" },
  },
  limits: {
    response: "Independent review included only people with centrally confirmed advanced malignant PEComa. Tumour shrinkage alone cannot establish a survival benefit.",
    safety: "Safety reporting included everyone treated, even when central review could not confirm the diagnosis.",
    survival: "These estimates reflect the follow-up in this report. The starting point of the survival clock was not specified.",
  },
  readings: [
    ["a-orr", "ampect", "objective-response", "response", "In AMPECT, 12 of 31 people with confirmed advanced malignant PEComa responded to nab-sirolimus."],
    ["a-pfs", "ampect", "progression-free-survival", "survival", "In AMPECT, median time alive without progression was 10.6 months."],
    ["a-os", "ampect", "overall-survival", "survival", "Median overall survival among people treated in AMPECT was 40.8 months at this analysis."],
    ["a-serious", "ampect", "adverse-event", "safety", "In AMPECT, 8 of 34 people had serious adverse events attributed to nab-sirolimus."],
    ["a-stop", "ampect", "treatment-discontinuation", "safety", "In AMPECT, 2 of 34 people stopped nab-sirolimus because of treatment-related adverse events."],
  ],
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: r => r.endpointType === "safety" ? "rate-description" : "single-arm",
    uncontrolled: { when: () => true, note: "AMPECT had no comparison group. " },
  },
});
