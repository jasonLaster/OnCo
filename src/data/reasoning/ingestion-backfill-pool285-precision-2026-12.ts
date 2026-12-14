import batch from "../paper-results-fulltext-pool285-precision-2026-12.json";
import { newlyDiagnosed } from "./aml-mds-treatment/situations";
import { definePool, type PoolDesign } from "./ingestion-pool";

// JATS SHA-256 before parsing
// PMC7676882 c54daf00b3b8de4ace4b769ef028ef46303113b8fc2c9a759228c095d4b77436
// PMC8530434 b3f6731dd5190817b72684333b5627f40f4b1cb634dca0ef3cdd6b39f4a60caf

// NCI-MATCH spans many cancers. Neither a match nor an assignment is treatment
// receipt. Keep that screening flow and its denominators on the paper.
// Beat AML Table 1 tests baseline differences by later choice, not interactions.
const slice = "aml-mds-treatment";
const trial = "beat-aml-master-trial";
const enrolled = { slice, population: newlyDiagnosed, intervention: [{ kind: "strategy", id: "beat-aml-screening" }], comparatorKind: "none" } satisfies PoolDesign;
const versus = (id: string): PoolDesign => ({
  slice, population: newlyDiagnosed, intervention: [{ kind: "strategy", id: "beat-aml-sub-study" }],
  comparator: [{ kind: "strategy", id }], comparatorKind: "active",
});

export const pool285 = definePool({
  pool: 285, results: batch, prefix: "p285-",
  additions: {
    [slice]: {
      cohorts: [
        { id: "p285-beat-screened", trial, n: 487, description: "Older adults with suspected acute myeloid leukaemia who consented to screening." },
        { id: "p285-beat", trial, n: 395, containedIn: "p285-beat-screened", description: "All eligible patients, including those who did not start the assigned treatment." },
        { id: "p285-beat-outside", trial, n: 171, containedIn: "p285-beat", description: "Patients who did not join their assigned sub-study." },
        { id: "p285-beat-negative", trial, n: 146, containedIn: "p285-beat", description: "Marker-negative assignments given the arms available at the time." },
        { id: "p285-beat-soc", trial, containedIn: "p285-beat", overlapsWith: ["p285-beat-other", "p285-beat-pall"], description: "Sub-study and standard care groups." },
        { id: "p285-beat-other", trial, containedIn: "p285-beat", overlapsWith: ["p285-beat-pall"], description: "Sub-study and other investigational therapy groups." },
        { id: "p285-beat-pall", trial, containedIn: "p285-beat", description: "Sub-study and palliative care or unknown treatment groups." },
      ],
      bindings: [], claims: [], defeaters: [],
    },
  },
  designs: { enrolled, soc: versus("standard-care"), other: versus("other-investigational-therapy"), pall: versus("palliative-care-or-unknown") },
  limits: {
    safety: "Some people needing urgent treatment were ineligible. Deaths and clinical deterioration during screening cannot be attributed to waiting for results.",
    receipt: "Patients could decline their assignment. Availability of study arms changed during recruitment.",
    overall: "The cohort included older adults eligible for the master trial. Follow-up was short and treatment varied.",
    choice: "Patients chose their treatment after the survival clock started. The authors reported similar findings after excluding early complications or restricting the analysis to longer survivors. Selection could still explain the difference.",
    exclusion: "This estimate excludes people who chose palliative care. The report does not specify how it handled unknown treatment in this analysis.",
    pall: "This group included people whose treatment was unknown. People choosing palliative care were older and had higher white blood cell counts. The comparison cannot isolate a treatment effect.",
    other: "Few people chose another investigational treatment. The study could not establish equivalence between treatments.",
  },
  readings: [
    ["aesi", "enrolled", "adverse-event", "safety", "In Beat AML, 26 eligible patients had an event of special interest before assignment, such as worsening leukaemia requiring urgent therapy."],
    ["beat-death", "enrolled", "early-death", "safety", "In Beat AML, nine eligible patients died before treatment assignment."],
    ["beat-urgent", "enrolled", "treatment-received", "safety", "In Beat AML, 32 eligible patients started treatment before assignment."],
    ["beat-treated", "enrolled", "treatment-received", "receipt", "Of 395 eligible patients in Beat AML, 224 received treatment on their assigned sub-study."],
    ["mortality-all", "enrolled", "early-death", "overall", "Across eligible Beat AML patients, estimated mortality within 30 days of screening enrolment was 14.1%."],
    ["mortality-exclude", "enrolled", "early-death", "exclusion", "After excluding people who chose palliative care, the Beat AML investigators estimated that 7.5% had died by 30 days."],
    ["os-all", "enrolled", "overall-survival", "overall", "Across eligible Beat AML patients, median survival from consent was 10 months."],
    ["mortality-choice", "soc", "early-death", "choice", "Estimated mortality within 30 days of screening enrolment was 3.7% among people choosing a Beat AML sub-study and 20.4% among those choosing standard care."],
    ["os-soc", "soc", "overall-survival", "choice", "Median survival from consent was 12.8 months among people who chose a Beat AML sub-study and 3.9 months among those who chose standard care."],
    ["year-soc", "soc", "overall-survival", "choice", "Estimated survival at 12 months was 54.7% among people who chose a Beat AML sub-study and 27.6% among those who chose standard care."],
    ["os-pall", "pall", "overall-survival", "pall", "Median survival from consent was 12.8 months in the Beat AML sub-study group and 0.6 months in the palliative care or unknown treatment group."],
    ["year-pall", "pall", "overall-survival", "pall", "Estimated survival at 12 months was 54.7% in the Beat AML sub-study group and 11% in the palliative care or unknown treatment group."],
    ["os-other", "other", "overall-survival", "other", "Median survival from consent was 12.8 months in the Beat AML sub-study group and had not been reached in the other investigational therapy group."],
    ["year-other", "other", "overall-survival", "other", "Estimated survival at 12 months was 54.7% in the Beat AML sub-study group and 57.4% in the other investigational therapy group."],
  ],
  rules: {
    kind: (row, { endpoint }) => row.endpointType === "safety" ? "safety" : endpoint === "overall-survival" ? "prognosis" : "rate",
    inference: (_, { design }) => design === enrolled ? "rate-description" : "observational-comparison",
    uncontrolled: { when: (_, { design }) => design === enrolled, note: "There was no concurrent control for this estimate. " },
  },
});
