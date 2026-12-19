import batch from "../paper-results-fulltext-pool514-trials-2026-12-18.json";
import { definePool, type PoolDesign } from "./ingestion-pool";

// RIAltO randomised therapy. These comparisons concern measured cell frequencies.
function frequency(marker: string): PoolDesign {
  return {
    slice: "cll-treatment", population: { cancer: "cll", cllLine: ["first-line"] },
    intervention: [{ kind: "observation", id: marker, qualifier: "Higher pretreatment frequency" }],
    comparator: [{ kind: "observation", id: marker, qualifier: "Lower pretreatment frequency" }],
    comparatorKind: "observation",
  };
}

// No slice spans all the transplant diagnoses and no treatment endpoint represents
// drug exposure, diagnostic accuracy, scan uptake or time to progression alone.
export const pool514 = definePool({
  pool: 514, results: batch,
  additions: {
    "cll-treatment": {
      cohorts: [
        { id: "p514-rialto", trial: "nct01678430", description: "RIAltO participants with pretreatment blood samples in the immune study", n: 138 },
        { id: "p514-rialto-discovery", trial: "nct01678430", description: "Discovery samples before first chemoimmunotherapy", n: 79, containedIn: "p514-rialto" },
        { id: "p514-rialto-validation", trial: "nct01678430", description: "Validation samples before bendamustine and ofatumumab", n: 59, containedIn: "p514-rialto" },
      ],
      bindings: [], claims: [], defeaters: [],
    },
  },
  designs: {
    helperCluster: frequency("rialto-h1"), helper: frequency("rialto-gated-helper"),
    memoryCluster: frequency("rialto-t10"), memory: frequency("rialto-gated-memory"),
    terminalCluster: frequency("rialto-t12"), terminal: frequency("rialto-gated-terminal"),
  },
  limits: {
    discovery: "Researchers screened many cell groups before treatment. The cell frequencies were measured and other differences between patients could explain the association.",
    uncertain: "The confidence interval crosses no effect. The researchers explored multiple cell groups in the same discovery samples.",
    validation: "The validation sample came from the same trial and included only people receiving bendamustine and ofatumumab. Other differences between patients could explain the association.",
    survival: "The confidence interval crosses no effect despite the log-rank result. The validation group came from the same trial and received a single regimen.",
    second: "Too few second cancers occurred in the validation group to check this exploratory association. Other differences between patients could explain it.",
  },
  rules: { kind: () => "prognosis", inference: () => "prognostic-association" },
  readings: [
    ["40313965-h1", "helperCluster", "adverse-event", "discovery",
      "In the RIAltO discovery group starting chemoimmunotherapy for chronic lymphocytic leukaemia, the hazard ratio for severe infection with higher versus lower H1 cell frequency was 0.082 (95% confidence interval 0.01 to 0.643)."],
    ["40313965-helper", "helper", "adverse-event", "uncertain",
      "In the RIAltO discovery group starting chemoimmunotherapy for chronic lymphocytic leukaemia, the hazard ratio for severe infection with more versus fewer of the selected helper T cells was 0.358 (95% confidence interval 0.109 to 1.186)."],
    ["40313965-helper-validation", "helper", "adverse-event", "validation",
      "In the RIAltO validation group starting bendamustine and ofatumumab for chronic lymphocytic leukaemia, the hazard ratio for severe infection with more versus fewer of the selected helper T cells was 0.245 (95% confidence interval 0.061 to 0.981)."],
    ["40313965-t10", "memoryCluster", "second-primary", "second",
      "In the RIAltO discovery group starting chemoimmunotherapy for chronic lymphocytic leukaemia, the hazard ratio for a severe second cancer with higher versus lower T10 cell frequency was 0.108 (95% confidence interval 0.013 to 0.881)."],
    ["40313965-memory", "memory", "second-primary", "second",
      "In the RIAltO discovery group starting chemoimmunotherapy for chronic lymphocytic leukaemia, the hazard ratio for a severe second cancer with more versus fewer of the selected memory T cells was 0.089 (95% confidence interval 0.011 to 0.728)."],
    ["40313965-t12", "terminalCluster", "overall-survival", "uncertain",
      "In the RIAltO discovery group starting chemoimmunotherapy for chronic lymphocytic leukaemia, the hazard ratio for death with higher versus lower T12 cell frequency was 0.440 (95% confidence interval 0.184 to 1.051)."],
    ["40313965-terminal", "terminal", "overall-survival", "discovery",
      "In the RIAltO discovery group starting chemoimmunotherapy for chronic lymphocytic leukaemia, the hazard ratio for death with more versus fewer of the selected terminal effector T cells was 0.404 (95% confidence interval 0.173 to 0.947)."],
    ["40313965-terminal-validation", "terminal", "overall-survival", "survival",
      "In the RIAltO validation group starting bendamustine and ofatumumab for chronic lymphocytic leukaemia, the hazard ratio for death with more versus fewer of the selected terminal effector T cells was 0.352 (95% confidence interval 0.123 to 1.005)."],
  ],
});
