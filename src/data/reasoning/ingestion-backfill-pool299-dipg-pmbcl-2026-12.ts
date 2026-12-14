import batch from "../paper-results-fulltext-pool299-dipg-pmbcl-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the cached JATS XML the spans were read from.
// PMC3529324  db9e984de8e8ac74b92cac4d5434ac01ee76c474ff9526f331c8f45b7ae931b0
// PMC4568999  38f79095942019d157f14e62d0d1c600d890660bc332217e66afb67478695478
// Neither paper has a readable supplement: PMC4568999 is not in the open-access subset. The Kaplan-Meier figures
// were not transcribed. The motexafin gadolinium report prints a toxicity table without identifiers, so the grade 3
// to 4 percentages stay on the paper; the death-free treatment period is stated in words and is not typed.
const dipg = "glioblastoma-mgmt";
const lymphoma = "dlbcl-treatment";
const daEpochR = ["rituximab", "etoposide", "doxorubicin", "cyclophosphamide", "vincristine", "prednisone"];
const pmbcl = { cancer: "primary-mediastinal-b-cell-lymphoma" };

export const pool299 = definePool({
  pool: 299, results: batch, prefix: "p299-",
  additions: {
    [dipg]: {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p299-dipg-enrolled", trial: "nct00387790", n: 64, description: "All children enrolled on ACNS0222." },
        { id: "p299-dipg-eligible", trial: "nct00387790", n: 60, containedIn: "p299-dipg-enrolled", description: "Eligible children who received motexafin gadolinium." },
        { id: "p299-dipg-pr", trial: "nct00387790", n: 18, containedIn: "p299-dipg-eligible", description: "Children with a partial response at week 12." },
        { id: "p299-dipg-sd", trial: "nct00387790", n: 24, containedIn: "p299-dipg-eligible", description: "Children with stable disease at week 12." },
        { id: "p299-dipg-ccg-comparison", overlapsWith: ["p299-dipg-eligible"], description: "ACNS0222 set beside the earlier CCG-9941 trial. The two were never randomised against each other." },
      ],
    },
    [lymphoma]: {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p299-pm-da-epoch-r", n: 67, description: "The NCI and Stanford DA-EPOCH-R cohorts together." },
        { id: "p299-pm-nci", n: 51, containedIn: "p299-pm-da-epoch-r", description: "Patients in the prospective NCI study." },
        { id: "p299-pm-stanford", n: 16, containedIn: "p299-pm-da-epoch-r", description: "Patients in the Stanford chart review." },
        { id: "p299-pm-epoch", n: 18, description: "Patients given DA-EPOCH without rituximab in an earlier NCI study." },
        { id: "p299-pm-rituximab-comparison", overlapsWith: ["p299-pm-nci", "p299-pm-epoch", "p299-pm-da-epoch-r"], description: "The two NCI studies compared across time." },
        { id: "p299-pm-mass", n: 36, containedIn: "p299-pm-nci", description: "NCI patients with a residual mediastinal mass after treatment." },
        { id: "p299-pm-high", n: 18, containedIn: "p299-pm-mass", description: "Scans with uptake above the mediastinal blood pool." },
        { id: "p299-pm-false-positive", n: 15, containedIn: "p299-pm-high", description: "Raised uptake without lymphoma." },
        { id: "p299-pm-repeat", n: 10, containedIn: "p299-pm-false-positive", description: "Patients without lymphoma who had repeat scans." },
        { id: "p299-pm-echo", n: 42, containedIn: "p299-pm-nci", description: "NCI patients whose ejection fraction was measured." },
      ],
    },
  },
  designs: {
    mgd: { slice: dipg, population: { cancer: "dipg-dmg" }, intervention: [], comparatorKind: "none",
      regimen: "ACNS0222, motexafin gadolinium before each fraction of 54 Gy radiotherapy" },
    mgdPast: { slice: dipg, population: { cancer: "dipg-dmg" }, intervention: [], comparatorKind: "none",
      regimen: "ACNS0222 motexafin gadolinium and radiotherapy set beside the earlier CCG-9941 trial" },
    nci: { slice: lymphoma, population: pmbcl, intervention: daEpochR, comparatorKind: "none", regimen: "DA-EPOCH-R without radiotherapy, NCI phase 2" },
    stanford: { slice: lymphoma, population: pmbcl, intervention: daEpochR, comparatorKind: "none", regimen: "DA-EPOCH-R, Stanford retrospective series" },
    epoch: { slice: lymphoma, population: pmbcl, intervention: daEpochR.slice(1), comparatorKind: "none", regimen: "DA-EPOCH without rituximab or radiotherapy, earlier NCI phase 2" },
    across: { slice: lymphoma, population: pmbcl, intervention: daEpochR, comparatorKind: "none", regimen: "DA-EPOCH-R set beside DA-EPOCH in an earlier study" },
  },
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: r => r.kind === "comparison-test" || r.id === "p299-mgd-efs-1y-test" || r.id === "p299-mgd-os-historical" ? "cross-trial"
      : r.endpointType === "safety" ? "rate-description" : "single-arm",
    uncontrolled: { when: () => true, note: "No randomised comparison group. " },
  },
  limits: {
    dipg: "Sixty children had no biopsy to confirm the tumour type, and there was no control group.",
    past: "The earlier trial enrolled at another time and gave different treatment.",
    one: "A study from one centre with about fifty patients estimates late or uncommon events poorly.",
    review: "A small chart review can miss harms and is open to selection.",
    old: "The earlier study followed only a small group with this lymphoma.",
    across: "Rituximab was not assigned at random. The studies ran at different times.",
    cycles: "The share counts treatment cycles, so it is not the share of patients who had the problem.",
    heart: "Heart scans started years into the study, missed some patients and were done at different times after treatment.",
  },
  readings: [
    ["mgd-efs-1y", "mgd", "event-free-survival", "dipg", "In the ACNS0222 study, an estimated 18 percent of children with pontine glioma were alive without progression at one year."],
    ["mgd-efs-1y-count", "mgd", "event-free-survival", "dipg", "In ACNS0222, 11 of 60 children were alive without progression at one year."],
    ["mgd-efs-1y-test", "mgdPast", "event-free-survival", "past", "Adding motexafin gadolinium did not raise one-year event-free survival above the rate expected from an earlier trial."],
    ["mgd-os-1y", "mgd", "overall-survival", "dipg", "In the ACNS0222 study, an estimated 53 percent of children were alive at one year."],
    ["mgd-os-historical", "mgdPast", "overall-survival", "past", "One-year survival was 53 percent on ACNS0222 and 32 percent in an earlier trial, and no test of this difference is reported."],
    ["mgd-deaths", "mgd", "overall-survival", "dipg", "In ACNS0222, 53 of 60 children had died by the time of the analysis."],
    ["mgd-alive-progression-free", "mgd", "event-free-survival", "dipg", "Only 2 of 60 children were alive without progression at last contact."],
    ["mgd-off-for-toxicity", "mgd", "treatment-discontinuation", "dipg", "Side effects led 5 of 60 children to stop study treatment."],
    ["pm-nci-efs", "nci", "event-free-survival", "one", "In the NCI study of DA-EPOCH-R, event-free survival was 93 percent at a median follow-up of 63 months."],
    ["pm-nci-os", "nci", "overall-survival", "one", "In the NCI study of DA-EPOCH-R, overall survival was 97 percent at a median follow-up of 63 months."],
    ["pm-stanford-efs", "stanford", "event-free-survival", "review", "All patients in the Stanford series of DA-EPOCH-R were alive and event-free over a median of 37 months."],
    ["pm-stanford-os", "stanford", "overall-survival", "review", "All patients in the Stanford series of DA-EPOCH-R were alive over a median of 37 months."],
    ["pm-epoch-efs", "epoch", "event-free-survival", "old", "With DA-EPOCH without rituximab, event-free survival was 67 percent over a median of 16 years."],
    ["pm-epoch-os", "epoch", "overall-survival", "old", "With DA-EPOCH without rituximab, overall survival was 78 percent over a median of 16 years."],
    ["pm-rituximab-efs", "across", "event-free-survival", "across", "Event-free survival was higher with DA-EPOCH-R than in an earlier study of DA-EPOCH without rituximab."],
    ["pm-rituximab-os", "across", "overall-survival", "across", "Overall survival was higher with DA-EPOCH-R than in an earlier study of DA-EPOCH without rituximab."],
    ["pm-aml-death", "nci", "second-primary", "one", "One of 51 patients died of acute myeloid leukaemia 49 months after DA-EPOCH-R."],
    ["pm-neutropenia", "nci", "adverse-event", "cycles", "Very low neutrophil counts occurred during 50 percent of DA-EPOCH-R cycles."],
    ["pm-thrombocytopenia", "nci", "adverse-event", "cycles", "Very low platelet counts occurred during 6 percent of DA-EPOCH-R cycles."],
    ["pm-febrile-neutropenia", "nci", "adverse-event", "cycles", "Fever with low neutrophils led to hospital admission in 13 percent of DA-EPOCH-R cycles."],
    ["pm-ejection-normal", "nci", "adverse-event", "heart", "All 42 patients whose heart pumping was measured after DA-EPOCH-R had normal results."],
    ["pm-ejection-interaction", "nci", "adverse-event", "heart", "Time since treatment did not significantly change how doxorubicin dose related to heart pumping."],
  ],
});
