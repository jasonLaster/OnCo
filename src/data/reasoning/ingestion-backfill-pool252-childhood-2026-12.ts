import batch from "../paper-results-fulltext-pool252-childhood-2026-12.json";
import { definePool, type PoolDesign, type PoolReading } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC4228996  1d730c6b57e56323545c9a1a5beb7667e71f00463860644ec6d6a78d76693f3c
// PMC3685168  ed0c3fe227f6a2a1ed57590e595bf0aa31b3aef5a2469d98482349757cb6e553

const trial = "nct00996723";
const slice = "glioblastoma-mgmt";
const cohort = (key: string, n: number, description: string, parent = "sj") =>
  ({ id: "p252-" + key, trial, n, description, containedIn: "p252-" + parent });

const design = (regimen: string): PoolDesign => ({
  slice, population: { cancer: "dipg-dmg" },
  intervention: ["dasatinib", "vandetanib", { kind: "radiotherapy", id: "brain-radiotherapy" }],
  comparator: [], comparatorKind: "none", regimen,
});

const limits = {
  escalation: "The dose decision used a short observation window in small groups. Later serious effects could change that decision.",
  additional: "One child withdrew before starting vandetanib and another received a lower dose before the assessment ended. The denominator counts everyone who started at this dose.",
  expansion: "The investigators added this group after choosing the dose. These children were separate from those in the initial dose decision.",
  late: "This observation concerns only the first children treated at this dose. The later events fell outside the formal dose assessment.",
  survival: "Survival includes a child with medullary glioblastoma alongside children with pontine glioma. The study cannot establish whether the drugs extended survival.",
  reduction: "The early count includes an elective reduction as well as reductions for side effects.",
  repeat: "This count describes only children who had already needed a dose reduction for toxicity after the assessment period.",
  earlyTable: "These were small groups at the starting doses. A severe event did not necessarily meet the trial definition of a dose-limiting effect.",
  lateTable: "Only children continuing treatment contributed. Dose changes moved some children between groups, so rates at the same dose before and after the assessment describe different groups.",
  fourth: "Only continuing children contributed. The table omits a separate grade four column for one dose group. Its absence cannot be read as zero events.",
};
type Reading = PoolReading<string, keyof typeof limits>;

// These are descriptive counts by dose received, with no pairwise treatment contrasts.
const harms: Reading[] = batch["23536435"]
  .filter(r => r.id.startsWith("p252-t2-") || r.id.startsWith("p252-t3-"))
  .map(r => {
    const early = r.id.startsWith("p252-t2-");
    const gradeFour = r.adverseEventGrade?.minimum === 4;
    return [r.id.slice("p252-".length), early ? "early" : "later", "adverse-event",
      early ? "earlyTable" : gradeFour ? "fourth" : "lateTable",
      `The study recorded ${r.endpoint.replace(/^Grade/, "grade")} ${early ? "during" : "after"} the first six weeks of treatment.`];
  });

export const pool252 = definePool({
  pool: 252, prefix: "p252-", results: batch,
  additions: {
    // The Windhoek series spans diagnoses. Keep its cohorts in the paediatric
    // collection without treating hospital case mix as a treatment endpoint.
    "neuroblastoma-treatment": {
      cohorts: [
        { id: "p252-wh", n: 191, description: "Children under 15 seen with cancer at Windhoek Central Hospital from 2003 to 2010" },
        { id: "p252-wh-leukaemia", n: 43, containedIn: "p252-wh", description: "Children with leukaemia in the Windhoek series" },
        { id: "p252-wh-hiv-2010", n: 6, containedIn: "p252-wh", description: "Children in the Windhoek series diagnosed with HIV in 2010" },
      ],
      bindings: [], claims: [], defeaters: [],
    },
    [slice]: {
      cohorts: [
        { id: "p252-sj", trial, n: 25, description: "St Jude phase 1 study, 24 children with diffuse intrinsic pontine glioma and one with medullary glioblastoma" },
        cohort("level1", 16, "Starting dose level 1, including expansion"),
        cohort("start", 6, "Initial dose level 1 group", "level1"),
        cohort("expansion", 10, "Expansion at the maximum tolerated dose", "level1"),
        cohort("2a", 3, "Starting dose level 2a"),
        cohort("2b", 6, "Starting dose level 2b"),
        cohort("2b-first", 3, "First children at dose level 2b, observed both during and after the formal assessment", "2b"),
        cohort("2b-additional", 3, "Additional children who started at dose level 2b, including one early withdrawal", "2b"),
        cohort("late", 24, "Children continuing after week six, grouped by the dose then received"),
        cohort("reduced", 6, "Children requiring dose reductions for toxicity after week six", "late"),
        cohort("autopsy", 12, "Children with autopsy tissue available"),
        cohort("fish", 10, "Tumours with successful hybridisation", "autopsy"),
        cohort("psrc", 17, "Children assessed for change in phosphorylated Src"),
        cohort("pk-d65-8", 19, "Dasatinib 65 mg per square metre on day 8"),
        cohort("pk-d85-8", 6, "Dasatinib 85 mg per square metre on day 8"),
        cohort("pk-d65-42", 18, "Dasatinib 65 mg per square metre at repeat sampling"),
        cohort("pk-d85-42", 4, "Dasatinib 85 mg per square metre at repeat sampling, including an earlier sample on day 28"),
        cohort("pk-v65-42", 21, "Vandetanib 65 mg per square metre at repeat sampling"),
        cohort("pk-v85-42", 3, "Vandetanib 85 mg per square metre at repeat sampling"),
      ],
      bindings: [], claims: [], defeaters: [],
    },
  },
  designs: {
    all: design("Dose escalation and expansion with radiotherapy"),
    early: design("First six weeks, grouped by starting dose"),
    later: design("After six weeks, grouped by dose received"),
    start: design("Initial cohort at dose level one"),
    expansion: design("Expansion at the maximum tolerated dose"),
    a: design("Dose level two A"),
    additional: design("Additional children at dose level two B"),
    b: design("First children at dose level two B"),
  },
  limits,
  // Drug exposure, time on treatment and laboratory findings stay on the
  // paper. No response or progression endpoint represents these measures.
  readings: [
    ["dlt-start", "start", "adverse-event", "escalation", "One of six children in the initial group had a dose-limiting rise in amylase."],
    ["dlt-2a", "a", "adverse-event", "escalation", "Two of three children at dose level two A had dose-limiting side effects."],
    ["dlt-2b", "b", "adverse-event", "escalation", "None of the first three children at dose level two B had a dose-limiting effect during the first six weeks."],
    ["late-2b", "b", "adverse-event", "late", "All of the first three children at dose level two B had significant side effects in the month after the initial safety assessment."],
    ["dlt-2b-additional", "additional", "adverse-event", "additional", "One of the three additional children starting at dose level two B had dose-limiting diarrhoea."],
    ["dlt-expansion", "expansion", "adverse-event", "expansion", "One of ten additional children at the selected dose developed a dose-limiting fall in blood albumin."],
    ["os-1y", "all", "overall-survival", "survival", "Estimated survival one year after starting treatment was 52% across the study."],
    ["os-2y", "all", "overall-survival", "survival", "Estimated survival two years after starting treatment was 9% across the study."],
    ["reduce-early", "early", "adverse-event", "reduction", "Six of 25 children had a dose reduction in the first six weeks."],
    ["reduce-late", "later", "adverse-event", "lateTable", "Six of 24 children continuing beyond six weeks needed a dose reduction for side effects."],
    ["reduce-diarrhoea", "later", "adverse-event", "repeat", "Diarrhoea contributed to five of the six later dose reductions."],
    ["reduce-again", "later", "adverse-event", "repeat", "Four of the six children with later dose reductions needed another reduction when side effects returned."],
    ...harms,
  ],
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: r => r.endpointType === "safety" ? "rate-description" : "single-arm",
    uncontrolled: { when: () => true, note: "This dose-finding study had no control group. " },
  },
});
