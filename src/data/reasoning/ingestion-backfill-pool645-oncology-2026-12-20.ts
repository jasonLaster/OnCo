import batch from "../paper-results-fulltext-pool645-oncology-2026-12-20.json";
import { DEFAULT_RULES, definePool } from "./ingestion-pool";

const dex = (schedule: string) => ({
  slice: "metastatic-nsclc",
  population: { cancer: "nsclc" },
  intervention: ["netupitant-palonosetron", "dexamethasone"],
  comparator: ["netupitant-palonosetron", "dexamethasone"],
  comparatorKind: "active",
  regimen: `NEPA with dexamethasone for ${schedule} versus four days during cisplatin`,
} as const);

export const pool645 = definePool({
  pool: 645,
  results: batch,
  designs: {
    aza: { slice: "aml-mds-treatment", population: { cancer: "aml" }, intervention: ["azacitidine"], comparator: [], comparatorKind: "placebo", regimen: "Oral azacitidine maintenance versus placebo in first remission" },
    one: dex("one day"),
    three: dex("three days"),
  },
  additions: {
    "aml-mds-treatment": {
      cohorts: [
        { id: "p645-npm1mut", trial: "quazar-aml-001", n: 137, description: "QUAZAR AML-001 with an NPM1 mutation at diagnosis" },
        { id: "p645-flt3mut", trial: "quazar-aml-001", n: 66, description: "QUAZAR AML-001 with an FLT3 mutation at diagnosis" },
      ], bindings: [], claims: [], defeaters: [],
    },
    "metastatic-nsclc": {
      cohorts: [{ id: "p645-flie", trial: "lung-nepa", n: 212, description: "LUNG-NEPA participants with valid questionnaires after the first cisplatin cycle" }],
      bindings: [], claims: [], defeaters: [],
    },
  },
  limits: {
    mutation: "These exploratory subgroups overlap. The study was not powered to establish whether the treatment effect differs by mutation.",
    wide: "The confidence interval crosses no effect. This exploratory subgroup was too small to establish whether treatment effects differ by mutation.",
    function: "This open-label secondary analysis included only patients with usable questionnaires. The confidence interval crosses no effect and does not establish equivalent daily functioning.",
  },
  rules: {
    applicability(r, ctx) {
      const notes = DEFAULT_RULES.applicability(r, ctx);
      if (ctx.limit.includes("crosses")) notes.imprecise = ctx.limit;
      return notes;
    },
    kind: () => "rate",
    inference: r => r.subgroup ? "randomized-subgroup" : "randomized-comparison",
  },
  readings: [
    ["35960871-npm1mut-hr-0", "aza", "overall-survival", "mutation", "In QUAZAR AML-001, among people in first remission from acute myeloid leukaemia with an NPM1 mutation, the hazard ratio for overall survival with oral azacitidine versus placebo was 0.63 (95% confidence interval 0.41 to 0.98)."],
    ["35960871-npm1mut-hr-1", "aza", "recurrence-free-survival", "mutation", "In QUAZAR AML-001, among people in first remission from acute myeloid leukaemia with an NPM1 mutation, the hazard ratio for relapse-free survival with oral azacitidine versus placebo was 0.55 (95% confidence interval 0.35 to 0.84)."],
    ["35960871-flt3mut-hr-0", "aza", "overall-survival", "wide", "In QUAZAR AML-001, among people in first remission from acute myeloid leukaemia with an FLT3 mutation, the hazard ratio for overall survival with oral azacitidine versus placebo was 0.63 (95% confidence interval 0.35 to 1.12)."],
    ["35960871-flt3mut-hr-1", "aza", "recurrence-free-survival", "mutation", "In QUAZAR AML-001, among people in first remission from acute myeloid leukaemia with an FLT3 mutation, the hazard ratio for relapse-free survival with oral azacitidine versus placebo was 0.51 (95% confidence interval 0.27 to 0.95)."],
    ["35999527-overall-dex1", "one", "quality-of-life", "function", "In LUNG-NEPA for non-small-cell lung cancer treated with cisplatin, the 95% confidence interval for the difference in overall daily functioning scores with NEPA and one day of dexamethasone versus four days was -13.5 to 0.05 points."],
    ["35999527-overall-dex3", "three", "quality-of-life", "function", "In LUNG-NEPA for non-small-cell lung cancer treated with cisplatin, the 95% confidence interval for the difference in overall daily functioning scores with NEPA and three days of dexamethasone versus four days was -10.6 to 1.5 points."],
  ],
});
