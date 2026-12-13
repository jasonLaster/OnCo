import batch from "../paper-results-fulltext-pool214-pancreas-prostate-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC10506456 a33bab4fbac5169bacfc46792d6a468c2eb243216c85a8e9c194d762fac81e4c
// PMC9295199  9d855f8d30901f1197cfcdb0972de2c1bd9ef397be10c50056d8fc0fe1505424

// Disease control, stable/progressive disease and response timing are distinct from
// objective response. Gene frequencies and assay agreement are distinct from ctDNA
// detection. Keep these on the papers until the endpoint vocabulary can express them.
export const pool214 = definePool({
  pool: 214, results: batch, prefix: "p214-",
  additions: {
    "pancreatic-first": {
      cohorts: [
        { id: "p214-cb", trial: "codebreak-100", n: 38, description: "Previously treated metastatic KRAS G12C pancreatic cancer, both phases of CodeBreaK 100" },
        { id: "p214-cb1", containedIn: "p214-cb", n: 12, description: "Phase 1 pancreatic cohort" },
        { id: "p214-cb2", containedIn: "p214-cb", n: 26, description: "Phase 2 pancreatic cohort" },
        { id: "p214-responders", containedIn: "p214-cb", n: 8, description: "Patients with a centrally confirmed response across both phases" },
      ],
      bindings: [], claims: [], defeaters: [],
    },
    "metastatic-prostate": {
      cohorts: [
        { id: "p214-plasma", n: 3334, description: "Advanced prostate cancer, plasma samples from trial screening and routine clinical testing" },
        { id: "p214-panel", containedIn: "p214-plasma", n: 2213, description: "Plasma tested with the 70-gene panel" },
        { id: "p214-screen", containedIn: "p214-plasma", n: 1674, description: "TRITON2 and TRITON3 screening samples" },
        { id: "p214-screen-ar", containedIn: ["p214-screen", "p214-panel"], description: "Trial screening samples with androgen receptor testing" },
        { id: "p214-paired", containedIn: "p214-plasma", n: 837, description: "Patients with both tissue and plasma results" },
        { id: "p214-tissue", containedIn: "p214-paired", n: 5, description: "Patients with BRCA alterations detected in tissue alone" },
        { id: "p214-variants", description: "BRCA variants detected in tissue from the matched samples, counted by variant" },
        { id: "p214-ar-tissue", containedIn: "p214-paired", n: 72, description: "Tissue samples with androgen receptor amplification" },
        { id: "p214-ar-tissue-high", containedIn: "p214-ar-tissue", n: 35, description: "Tissue amplification with at least 20% circulating tumour DNA in paired plasma" },
      ],
      bindings: [], claims: [], defeaters: [],
    },
  },
  designs: {
    cb: {
      slice: "pancreatic-first",
      population: { cancer: "kras-g12c-pdac", clinicalStage: ["IV"], phase: ["metastatic-later-line"] },
      intervention: ["sotorasib"], comparator: [], comparatorKind: "none",
    },
    plasma: {
      slice: "metastatic-prostate",
      population: { cancer: "prostate" },
      intervention: [], comparator: [], comparatorKind: "none", regimen: "Plasma profiling in advanced prostate cancer",
    },
  },
  limits: {
    response: "The trial had no prespecified response benchmark. The small sample precluded subgroup analyses.",
    phase: "The phases enrolled separate groups with different eligibility criteria. The study did not compare them.",
    survival: "The survival estimate describes the treated group. It cannot show whether sotorasib prolonged life or delayed progression.",
    all: "These events include complications of the cancer and other events during follow-up. The timing alone cannot establish a cause.",
    related: "Investigators judged which events were related to treatment. This small group gives limited information about uncommon harms.",
    stop: "Most people who stopped did so because the cancer progressed. This count includes all reasons for stopping.",
    assay: "The routine-care samples included people outside the metastatic castration-resistant setting. Detection depends on how much tumour DNA enters the blood. The study did not measure treatment benefit.",
  },
  readings: [
    ["orr", "cb", "objective-response", "response", "Across both phases, independent reviewers confirmed partial responses in 8 of 38 people taking sotorasib for previously treated metastatic KRAS G12C pancreatic cancer."],
    ["orr-1", "cb", "objective-response", "phase", "In the first phase, 25% of the pancreatic cohort had a confirmed response to sotorasib."],
    ["orr-2", "cb", "objective-response", "phase", "In the second phase, 19% of the pancreatic cohort had a confirmed response to sotorasib."],
    ["pfs", "cb", "progression-free-survival", "survival", "Median progression-free survival was 4.0 months in the pancreatic cohort taking sotorasib."],
    ["pfsl6", "cb", "progression-free-survival", "survival", "At 6 months, an estimated 31.6% were alive without progression on the study."],
    ["pfsl9", "cb", "progression-free-survival", "survival", "At 9 months, an estimated 9.9% were alive without progression on the study."],
    ["os", "cb", "overall-survival", "survival", "Median overall survival was 6.9 months in the pancreatic cohort taking sotorasib."],
    ["osl12", "cb", "overall-survival", "survival", "At 12 months, an estimated 19.6% of the pancreatic cohort were alive."],
    ["stop", "cb", "treatment-discontinuation", "stop", "By the data cutoff, 36 of 38 people had stopped taking sotorasib."],
    ["any", "cb", "adverse-event", "all", "All 38 people had an adverse event during safety follow-up."],
    ["any-related", "cb", "adverse-event", "related", "Investigators attributed side effects to sotorasib in 16 of 38 people."],
    ["g3", "cb", "adverse-event", "all", "Grade 3 or higher adverse events occurred in 24 of 38 people, counting all causes."],
    ["g3-related", "cb", "adverse-event", "related", "Investigators attributed grade 3 or higher events to sotorasib in 6 of 38 people."],
    ["serious", "cb", "adverse-event", "all", "Serious adverse events occurred in 24 of 38 people, counting all causes."],
    ["serious-related", "cb", "adverse-event", "related", "Investigators attributed serious adverse events to sotorasib in 3 of 38 people."],
    ["dose", "cb", "adverse-event", "all", "Adverse events led to a lower dose or a pause in sotorasib for 14 of 38 people."],
    ["dose-related", "cb", "adverse-event", "related", "Side effects attributed to sotorasib led to a lower dose or a pause for 5 of 38 people."],
    ["discontinue", "cb", "treatment-discontinuation", "all", "Adverse events led 2 of 38 people to stop sotorasib permanently."],
    ["discontinue-related", "cb", "treatment-discontinuation", "related", "No one stopped sotorasib permanently because of a side effect attributed to the drug."],
    ["fatal", "cb", "adverse-event", "all", "The study recorded fatal events in 14 of 38 people, counting all causes."],
    ["fatal-related", "cb", "adverse-event", "related", "Investigators attributed no fatal events to sotorasib."],
    ["phase1-safety", "cb", "adverse-event", "phase", "In the first phase, investigators attributed side effects to sotorasib in 5 of 12 people."],
    ["phase1-g3", "cb", "adverse-event", "phase", "In the first phase, investigators attributed no grade 3 or higher events to sotorasib."],
    ["diarrhoea", "cb", "adverse-event", "related", "Two people had grade 3 diarrhoea attributed to sotorasib."],
    ["fatigue", "cb", "adverse-event", "related", "Two people had grade 3 fatigue attributed to sotorasib."],
    ["ctdna", "plasma", "ctdna-detection", "assay", "Plasma testing detected circulating tumour DNA in 94% of this group with advanced prostate cancer."],
  ],
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: r => r.endpointType === "biomarker" ? "rate-description" : "single-arm",
    uncontrolled: { when: r => r.endpointType !== "biomarker", note: "Everyone received sotorasib. There was no comparison group. " },
  },
});
