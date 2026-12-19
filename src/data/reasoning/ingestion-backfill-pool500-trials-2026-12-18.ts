import batch from "../paper-results-fulltext-pool500-trials-2026-12-18.json";
import { definePool, DEFAULT_RULES } from "./ingestion-pool";

// A haemoglobin change and an extrapolated cure fraction have no corresponding
// endpoint in the slices. The indirect comparison stays with the paper.
export const pool500 = definePool({
  pool: 500, results: batch,
  additions: {
    "myeloma-treatment": {
      cohorts: [
        { id: "p500-auriga", trial: "auriga", description: "AURIGA randomised population", n: 200 },
        { id: "p500-auriga-safety", containedIn: "p500-auriga", description: "Received maintenance", n: 194 },
        { id: "p500-auriga-evaluable", containedIn: "p500-auriga", description: "Evaluable marrow samples before and after assignment", n: 170 },
        { id: "p500-auriga-responders", containedIn: "p500-auriga", description: "Complete response or better at any time", n: 137 },
        { id: "p500-auriga-vgpr", containedIn: "p500-auriga", description: "Very good partial response at baseline", n: 142 },
        { id: "p500-auriga-combination", containedIn: "p500-auriga", description: "Assigned daratumumab with lenalidomide", n: 99 },
        { id: "p500-auriga-lenalidomide", containedIn: "p500-auriga", description: "Assigned lenalidomide alone", n: 101 },
      ], bindings: [], claims: [], defeaters: [],
    },
    "aml-mds-treatment": {
      cohorts: [
        { id: "p500-apl", trial: "apl-rif-consolidation", description: "Participants who entered consolidation after remission", n: 108 },
        { id: "p500-apl-pp", containedIn: "p500-apl", description: "Completed consolidation as planned", n: 94 },
        { id: "p500-apl-survey", containedIn: "p500-apl", description: "Consolidation adverse event surveys available", n: 99 },
      ], bindings: [], claims: [], defeaters: [],
    },
    "melanoma-io": {
      cohorts: [
        { id: "p500-melanoma", description: "CheckMate 238 and EORTC 18071 pooled for the indirect comparison", overlapsWith: ["checkmate-238-itt"] },
        { id: "p500-eortc", trial: "eortc-18071", description: "EORTC 18071 randomised population", n: 951, containedIn: "p500-melanoma" },
        { id: "p500-eortc-stage", description: "Stage IIIB or IIIC in EORTC 18071", containedIn: "p500-eortc" },
        { id: "p500-cm-stage", description: "Stage IIIB or IIIC in CheckMate 238", containedIn: "checkmate-238-itt" },
        { id: "p500-cm-mut", description: "BRAF mutant in CheckMate 238", containedIn: "checkmate-238-itt" },
        { id: "p500-cm-wt", description: "BRAF wild-type in CheckMate 238", containedIn: "checkmate-238-itt" },
        { id: "p500-cm-joint", description: "BRAF mutant and stage IIIB or IIIC in CheckMate 238", containedIn: ["p500-cm-mut", "p500-cm-stage"] },
        { id: "p500-cm-uncured", description: "Modelled uncured population in CheckMate 238", containedIn: "checkmate-238-itt" },
      ], bindings: [], claims: [], defeaters: [],
    },
  },
  designs: {
    maintenance: {
      slice: "myeloma-treatment", population: { cancer: "multiple-myeloma", myelomaSetting: ["newly-diagnosed"], myelomaTransplant: ["eligible"] },
      intervention: ["daratumumab", "lenalidomide"], comparator: ["lenalidomide"], comparatorKind: "active",
    },
    consolidation: {
      slice: "aml-mds-treatment", population: { cancer: "apl" },
      intervention: ["tretinoin-atra", "realgar-indigo-naturalis"], comparator: ["tretinoin-atra", "arsenic-trioxide"], comparatorKind: "active",
    },
    model: {
      slice: "melanoma-io", population: { cancer: "melanoma", clinicalStage: ["III", "IV"], phase: ["adjuvant-after-primary-surgery"] },
      intervention: ["nivolumab"], comparator: ["ipilimumab"], comparatorKind: "active",
    },
  },
  rules: {
    kind: (r, c) => r.analysisSet === "per-protocol" || c.design.slice === "melanoma-io" ? "rate" : DEFAULT_RULES.kind(r, c),
    inference: (r, c) => r.analysisSet === "per-protocol" || c.design.slice === "melanoma-io" ? "rate-description" : DEFAULT_RULES.inference(r, c),
    uncontrolled: {
      when: (_, c) => c.design.slice === "melanoma-io",
      note: "The model divides people into groups whose future recurrences cannot be observed at the time of surgery.",
    },
  },
  limits: {
    marrow: "The trial enrolled people with detectable disease after transplant and no previous exposure to this class of antibody. A negative marrow test alone cannot show whether people live longer.",
    response: "This secondary analysis used the same participants as the main marrow comparison. It cannot independently confirm a survival benefit.",
    interim: "The interim analysis did not meet the trial’s stopping threshold. Few people remained under observation near the end of treatment.",
    survival: "The confidence interval crosses no effect. Few deaths had occurred when the researchers compared survival.",
    safety: "These rates describe treated participants. People on the combination received treatment for longer, giving more time for side effects to appear.",
    margin: "The methods and results give different non-inferiority margins. The comparison excluded people who died before consolidation.",
    protocol: "Only people who completed treatment as planned contributed to this analysis. They also contributed to the main comparison.",
    apl: "The comparison covers people who reached consolidation after initial therapy. It excludes early deaths during induction.",
    survey: "Some participants had no survey data. The difference was statistically uncertain.",
    model: "This post hoc estimate depends on the chosen survival curve and the assumption that people classed as cured have the mortality of the general population.",
  },
  readings: [
    ["39331724-mrd", "maintenance", "mrd-negativity", "marrow", "In AURIGA, the marrow test for myeloma turned negative by 12 months after transplant maintenance began in 50 of 99 people assigned daratumumab plus lenalidomide and 19 of 101 assigned lenalidomide alone."],
    ["39331724-mrd-or", "maintenance", "mrd-negativity", "marrow", "In AURIGA after myeloma transplant, the odds ratio for a negative marrow test by 12 months with daratumumab plus lenalidomide versus lenalidomide alone was 4.51 (95% confidence interval 2.37 to 8.57)."],
    ["39331724-mrd-cr", "maintenance", "mrd-negative-complete-response", "response", "In AURIGA after myeloma transplant, 44 of 99 people on daratumumab plus lenalidomide and 15 of 101 on lenalidomide alone had a complete response or better with a negative marrow test by 12 months."],
    ["39331724-mrd-ever", "maintenance", "mrd-negativity", "marrow", "During maintenance after myeloma transplant in AURIGA, the marrow test turned negative in 60 of 99 people assigned daratumumab plus lenalidomide and 28 of 101 assigned lenalidomide alone."],
    ["39331724-sustained-six", "maintenance", "mrd-negativity", "marrow", "In AURIGA after myeloma transplant, marrow tests stayed negative for at least six months in 35 of 99 people assigned daratumumab plus lenalidomide and 14 of 101 assigned lenalidomide alone."],
    ["39331724-sustained-year", "maintenance", "mrd-negativity", "marrow", "In AURIGA after myeloma transplant, marrow tests stayed negative for at least a year in 17 of 99 people assigned daratumumab plus lenalidomide and 5 of 101 assigned lenalidomide alone."],
    ["39331724-deep", "maintenance", "mrd-negativity", "marrow", "At the more sensitive threshold in AURIGA after myeloma transplant, 23 of 99 people on daratumumab plus lenalidomide and 5 of 101 on lenalidomide alone had a negative marrow test by 12 months."],
    ["39331724-deep-ever", "maintenance", "mrd-negativity", "marrow", "During maintenance after myeloma transplant in AURIGA, the more sensitive marrow test turned negative in 36 of 99 people on daratumumab plus lenalidomide and 13 of 101 on lenalidomide alone."],
    ["39331724-cr", "maintenance", "complete-response-or-better", "response", "In AURIGA after myeloma transplant, 75 of 99 people assigned daratumumab plus lenalidomide and 62 of 101 assigned lenalidomide alone had a confirmed complete response or better."],
    ["39331724-pfs", "maintenance", "progression-free-survival", "interim", "In AURIGA after myeloma transplant, the interim hazard ratio for progression or death with daratumumab plus lenalidomide versus lenalidomide alone was 0.53 (95% confidence interval 0.29 to 0.97)."],
    ["39331724-pfs-month", "maintenance", "progression-free-survival", "interim", "In AURIGA after myeloma transplant, an estimated 82.7% of 99 people assigned daratumumab plus lenalidomide and 66.4% of 101 assigned lenalidomide alone were alive without progression at 30 months."],
    ["39331724-os", "maintenance", "overall-survival", "survival", "In AURIGA after myeloma transplant, the hazard ratio for death with daratumumab plus lenalidomide versus lenalidomide alone was 0.50 (95% confidence interval 0.17 to 1.50)."],
    ["39331724-stop", "maintenance", "treatment-discontinuation", "safety", "In AURIGA after myeloma transplant, 32 of 96 people taking daratumumab plus lenalidomide and 47 of 98 taking lenalidomide alone stopped at least one drug for any reason."],
    ["39331724-ae-stop", "maintenance", "treatment-discontinuation", "safety", "In AURIGA after myeloma transplant, adverse events led 14.6% of 96 people taking daratumumab plus lenalidomide and 8.2% of 98 taking lenalidomide alone to stop at least one drug."],
    ["39331724-grade", "maintenance", "adverse-event", "safety", "In AURIGA after myeloma transplant, grade 3 or 4 adverse events affected 74.0% of 96 people taking daratumumab plus lenalidomide and 67.3% of 98 taking lenalidomide alone."],
    ["39331724-related", "maintenance", "adverse-event", "safety", "In AURIGA after myeloma transplant, treatment-related adverse events affected 99.0% of both the 96 people taking daratumumab plus lenalidomide and the 98 taking lenalidomide alone."],
    ["39331724-serious", "maintenance", "adverse-event", "safety", "In AURIGA after myeloma transplant, serious adverse events affected 30.2% of 96 people taking daratumumab plus lenalidomide and 22.4% of 98 taking lenalidomide alone."],
    ["39331724-fatal", "maintenance", "adverse-event", "safety", "In AURIGA after myeloma transplant, fatal adverse events occurred in 2 of 96 people taking daratumumab plus lenalidomide and 1 of 98 taking lenalidomide alone."],
    ["39331724-cytopenias", "maintenance", "adverse-event", "safety", "In AURIGA after myeloma transplant, grade 3 or 4 low blood counts affected 54.2% of 96 people taking daratumumab plus lenalidomide and 46.9% of 98 taking lenalidomide alone."],
    ["39331724-infections", "maintenance", "adverse-event", "safety", "In AURIGA after myeloma transplant, grade 3 or 4 infections affected 18.8% of 96 people taking daratumumab plus lenalidomide and 13.3% of 98 taking lenalidomide alone."],
    ["39331724-spm", "maintenance", "second-primary", "safety", "In AURIGA after myeloma transplant, a second primary cancer occurred in 7.3% of 96 people taking daratumumab plus lenalidomide and 4.1% of 98 taking lenalidomide alone."],
    ["39506905-dfs", "consolidation", "disease-free-survival", "margin", "Among 108 people in Chen’s study of acute promyelocytic leukaemia after remission, two-year disease-free survival with retinoic acid was 97% with oral Realgar-Indigo naturalis and 98% with intravenous arsenic trioxide."],
    ["39506905-dfs-pp", "consolidation", "disease-free-survival", "protocol", "In Chen’s study of acute promyelocytic leukaemia after remission, two-year disease-free survival among the 47 people per group who completed treatment was 97% with oral Realgar-Indigo naturalis and 98% with intravenous arsenic trioxide, each with retinoic acid."],
    ["39506905-os", "consolidation", "overall-survival", "apl", "Among 108 people in Chen’s study of acute promyelocytic leukaemia after remission, estimated two-year survival was 100% with both oral Realgar-Indigo naturalis and intravenous arsenic trioxide, each with retinoic acid."],
    ["39506905-diarrhoea", "consolidation", "adverse-event", "survey", "Among 99 people surveyed in Chen’s study of acute promyelocytic leukaemia after remission, 18% reported diarrhoea with oral Realgar-Indigo naturalis and 6% with intravenous arsenic trioxide, each with retinoic acid."],
    ["39378385-rfs-overall", "model", "recurrence-free-survival", "model", "Using CheckMate 238 data from a trial of 906 people after melanoma surgery, Weber and colleagues modelled median recurrence-free survival at 63.1 months with nivolumab and 20.8 months with ipilimumab."],
  ],
});
