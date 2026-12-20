import batch from "../paper-results-fulltext-pool634-trials-2026-12-20.json";
import { definePool } from "./ingestion-pool";

const designs = {
  sanet: { slice: "neuroendocrine-treatment", population: { cancer: "neuroendocrine" }, intervention: ["surufatinib"], comparator: [], comparatorKind: "none" },
  columba: { slice: "myeloma-treatment", population: { cancer: "multiple-myeloma", myelomaSetting: ["relapsed-refractory"] }, intervention: [{kind:"drug",id:"daratumumab",qualifier:"subcutaneous"}], comparator: [{kind:"drug",id:"daratumumab",qualifier:"intravenous"}], comparatorKind: "active", regimen: "Subcutaneous versus intravenous daratumumab" },
  tappas: { slice: "soft-tissue-sarcoma", population: { cancer: "angiosarcoma" }, intervention: ["carotuximab", "pazopanib"], comparator: ["pazopanib"], comparatorKind: "active" },
  resonate: { slice: "cll-treatment", population: { cancer: "cll", cllLine: ["first-line"], cllFitness: ["older-or-comorbid"] }, intervention: ["ibrutinib"], comparator: ["chlorambucil"], comparatorKind: "active" },
} as const;

export const pool634 = definePool({
  pool: 634, results: batch, designs,
  additions: {
    "neuroendocrine-treatment": { cohorts: [{"id": "p634-35344750", "n": 242, "description": "SANET-p and SANET-ep participants who received surufatinib"}], bindings: [], claims: [], defeaters: [] },
    "myeloma-treatment": { cohorts: [{"id": "p634-35354247", "n": 522, "description": "COLUMBA randomised population"}], bindings: [], claims: [], defeaters: [] },
    "soft-tissue-sarcoma": { cohorts: [{"id": "p634-35357396", "n": 123, "description": "TAPPAS randomised population at interim analysis", "trial": "tappas"}], bindings: [], claims: [], defeaters: [] },
    "cll-treatment": { cohorts: [{"id": "p634-35377947", "n": 269, "description": "RESONATE-2 randomised population", "trial": "resonate-2"}], bindings: [], claims: [], defeaters: [] },
  },
  rules: {
    applicability: (r, c): Record<string, string> => r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1 ? { imprecise: c.limit } : {},
    kind: r => r.endpointType === "safety" ? "safety" : r.id.startsWith("35344750") ? "rate" : "effect",
    inference: r => r.id.startsWith("35344750") ? "prognostic-association" : "randomized-comparison",
  },
  limits: {
    sanet: "Only people receiving surufatinib were grouped by early side effects. The groups formed after treatment began, so the association cannot establish cause.",
    columba: "This update compares routes of administration in relapsed or refractory disease. The original trial tested non-inferiority. The survival intervals cross no effect.",
    tappas: "The trial missed its primary endpoint. The interval crosses no effect and allows substantial benefit or harm.",
    resonate: "The trial enrolled older adults without deletion of the short arm of chromosome seventeen. Some people switched from chlorambucil to ibrutinib.",
  },
  readings: [
    ["35344750-investigator-pfs", "sanet", "progression-free-survival", "sanet", "In the pooled SANET trials of surufatinib for advanced neuroendocrine tumours, the hazard ratio for progression or death with early side effects versus none was 0.67 (95% CI 0.47 to 0.97)."],
    ["35344750-landmark", "sanet", "progression-free-survival", "sanet", "In the SANET landmark analysis of surufatinib for advanced neuroendocrine tumours, the hazard ratio for progression or death with early side effects versus none was 0.66 (95% CI 0.46 to 0.96)."],
    ["35354247-orr", "columba", "objective-response", "columba", "In COLUMBA for relapsed or refractory myeloma, response was 43.7% among 263 people assigned to daratumumab injection and 39.8% among 259 assigned to infusion."],
    ["35354247-pfs", "columba", "progression-free-survival", "columba", "In COLUMBA for relapsed or refractory myeloma, the hazard ratio for progression or death with daratumumab injection versus infusion was 0.98 (95% CI 0.81 to 1.19)."],
    ["35354247-os", "columba", "overall-survival", "columba", "In COLUMBA for relapsed or refractory myeloma, the hazard ratio for death with daratumumab injection versus infusion was 0.92 (95% CI 0.72 to 1.18)."],
    ["35354247-irr", "columba", "adverse-event", "columba", "In COLUMBA for relapsed or refractory myeloma, 33 people (12.7%) receiving daratumumab injection and 89 (34.5%) receiving infusion had infusion reactions."],
    ["35357396-os", "tappas", "overall-survival", "tappas", "In TAPPAS for advanced angiosarcoma, the hazard ratio for death with carotuximab plus pazopanib versus pazopanib alone was 0.79 (95% CI 0.41 to 1.51)."],
    ["35357396-pfs", "tappas", "progression-free-survival", "tappas", "In TAPPAS for advanced angiosarcoma, the hazard ratio for progression or death with carotuximab plus pazopanib versus pazopanib alone was 0.98 (95% CI 0.52 to 1.84)."],
    ["35377947-pfs", "resonate", "progression-free-survival", "resonate", "In RESONATE-2 for previously untreated chronic lymphocytic leukaemia, the hazard ratio for progression or death with ibrutinib versus chlorambucil was 0.154 (95% CI 0.108 to 0.220)."],
    ["35377947-os", "resonate", "overall-survival", "resonate", "In RESONATE-2 for previously untreated chronic lymphocytic leukaemia, the hazard ratio for death with ibrutinib versus chlorambucil was 0.453 (95% CI 0.276 to 0.743)."],
  ],
});
