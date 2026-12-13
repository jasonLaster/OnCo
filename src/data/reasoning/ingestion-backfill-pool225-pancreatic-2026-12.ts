import batch from "../paper-results-fulltext-pool225-pancreatic-2026-12.json";
import { definePool, type PoolDesign } from "./ingestion-pool";

// Cached PMC JATS, SHA-256 before parsing.
// PMC6120785 654721fd376591d05107d7a10d6f0de42626fd79032ab1a2ca4dc05c6751f5b5
// PMC7403524 369eb582962a5bc721c9c74166c4c9f6351b9cb7b9dd2d16ae03e99ffc54d44d

const slice = "pancreatic-first";
const observation = (id: string) => ({ kind: "observation" as const, id });
const design = (exposure: string, reference?: string): PoolDesign => ({
  slice,
  population: { cancer: "pancreatic", resectability: ["resectable", "borderline"], phase: ["adjuvant-after-primary-surgery", "post-neoadjuvant"] },
  intervention: [observation(exposure)],
  comparator: reference ? [observation(reference)] : [],
  comparatorKind: reference ? "active" : "none",
});

const designs = {
  all: design("pancreatic-resection-cohort"),
  pre: design("preincision-kras-ctdna-detected", "preincision-kras-ctdna-negative"),
  early: design("early-postoperative-kras-ctdna-detected", "early-postoperative-kras-ctdna-negative"),
  serial: design("follow-up-kras-ctdna-ever-detected", "follow-up-kras-ctdna-always-negative"),
  monitored: design("early-postoperative-plasma-collected"),
  treated: design("preoperative-chemotherapy-received", "no-preoperative-chemotherapy"),
  persistent: { ...design("kras-ctdna-detected-after-neoadjuvant-therapy"),
    population: { cancer: "pancreatic", resectability: ["resectable", "borderline"], phase: ["post-neoadjuvant"] } },
  concordant: design("recurrence-with-detectable-kras-ctdna"),
} satisfies Record<string, PoolDesign>;

const limits = {
  all: "This single hospital followed people who reached surgery. Its results cannot tell us which treatment works best.",
  pre: "The test counted borderline results as detectable. People with detectable tumour DNA also tended to have larger tumours and more lymph node involvement.",
  adjusted: "The researchers adjusted for factors available before surgery. They left out tumour and lymph node stages from the surgical specimen. The association cannot identify who benefits from a treatment.",
  early: "Only some patients gave an early sample. The researchers counted time from surgery, before the blood draw. Clinicians chose treatment without seeing these results.",
  serial: "The groups depended on later blood tests, but the survival clock started at surgery. People had different opportunities to test positive. This study cannot tell us whether acting on a result improves survival.",
  treated: "Patients received chemotherapy as part of their usual care. Differences in who received it and who reached surgery could affect these rates.",
  small: "This small group included only people with detectable tumour DNA after chemotherapy who reached surgery. It cannot establish whether chemotherapy helped.",
  lead: "This comparison excludes recurrences the blood test missed. Finding a signal earlier does not establish that earlier treatment helps.",
};

// People being assessed for new-onset diabetes do not have an established cancer.
// Record their denominators here, but keep detection and prediction outside treatment
// claims. The combined score distributions have inconsistent totals, so give no sum.
export const pool225 = definePool({
  pool: 225, results: batch, prefix: "p225-", designs, limits,
  additions: {
    [slice]: {
      claims: [], bindings: [], defeaters: [],
      cohorts: [
        { id: "p225-county", n: 1561, description: "Olmsted County residents aged 50 or older first meeting glucose criteria for diabetes in 2000 to 2015" },
        { id: "p225-paired", n: 1288, containedIn: "p225-county", description: "Weight and glucose at onset and 3 to 18 months earlier" },
        { id: "p225-controls", n: 192, containedIn: "p225-paired", description: "END-PAC discovery controls with type 2 diabetes from 2007 and 2008" },
        { id: "p225-cases", n: 64, description: "END-PAC discovery cases with pancreatic cancer and new-onset diabetes from the wider 28-county region" },
        { id: "p225-validation", n: 1096, containedIn: "p225-paired", description: "Independent validation in the remaining years with the score and threshold fixed" },
        { id: "p225-mid", n: 370, containedIn: "p225-validation", description: "Validation participants with an END-PAC score of one or two" },
        { id: "p225-pooled", description: "Reported score distributions across discovery and validation by diabetes type" },
        { id: "p225-false", n: 100, containedIn: "p225-pooled", description: "Random review of false positive END-PAC scores" },
        { id: "p225-expand", n: 74, description: "Prospective EXPAND pilot subset in the score analysis" },
        { id: "p225-groot", n: 59, description: "Johns Hopkins prospective resection cohort with plasma tested before incision for mutant KRAS" },
        { id: "p225-treated", n: 24, containedIn: "p225-groot", description: "Patients who received chemotherapy before surgery" },
        { id: "p225-nat", n: 5, containedIn: "p225-treated", description: "Detectable circulating tumour DNA before incision after chemotherapy" },
        { id: "p225-serial", n: 46, containedIn: "p225-groot", description: "Patients with serial postoperative samples and median follow-up of 15 months" },
        { id: "p225-early", n: 41, containedIn: "p225-serial", description: "Plasma collected before adjuvant therapy or within a month if none was given, at a median of 24 days after surgery" },
        { id: "p225-true-positive", n: 27, containedIn: "p225-serial", description: "People with both clinical recurrence and detectable tumour DNA during surveillance" },
      ],
    },
  },
  readings: [
    ["all-rfs", "all", "recurrence-free-survival", "all", "Median time from pancreatic surgery to recurrence was 10 months. Follow-up for recurrence ended at the last scan for people without a recurrence."],
    ["all-os", "all", "overall-survival", "all", "Median survival after pancreatic surgery was 22 months. At the time of analysis, 26 of 59 patients had died."],
    ["pre-rfs", "pre", "recurrence-free-survival", "pre", "Median time from surgery to recurrence was 8 months with detectable tumour DNA before incision and 19 months with a negative test."],
    ["pre-os", "pre", "overall-survival", "pre", "Median survival from surgery was 14 months with detectable tumour DNA before incision. The group with a negative test had yet to reach the median."],
    ["pre-rfs-hr", "pre", "recurrence-free-survival", "adjusted", "After adjustment, detectable tumour DNA before incision was linked to a higher rate of recurrence after surgery. The hazard ratio was 2.67."],
    ["pre-os-hr", "pre", "overall-survival", "adjusted", "After adjustment, detectable tumour DNA before incision was linked to a higher death rate after surgery. The hazard ratio was 2.37."],
    ["early-rfs", "early", "recurrence-free-survival", "early", "Median time from surgery to recurrence was 5 months with detectable tumour DNA in the early postoperative sample and 15 months with a negative test."],
    ["serial-os", "serial", "overall-survival", "serial", "Median survival from surgery was 17 months among people with detectable tumour DNA at any follow-up visit. The median remained unreached among those who always tested negative."],
    ["nat-rfs", "persistent", "recurrence-free-survival", "small", "All 5 patients with detectable tumour DNA before surgery after chemotherapy had a recurrence. Median time from surgery to recurrence was 5 months."],
    ["pre-detect", "all", "ctdna-detection", "pre", "The blood test detected tumour DNA in 29 of 59 patients before incision, including borderline results."],
    ["early-detect", "monitored", "ctdna-detection", "early", "Tumour DNA persisted or appeared in 11 of 41 people with an early postoperative blood sample."],
    ["nat-detect", "treated", "ctdna-detection", "treated", "The test detected tumour DNA before incision in 5 of 24 people who had received chemotherapy and 24 of 35 who had gone straight to surgery."],
    ["pre-recur", "pre", "recurrence-free-survival", "pre", "During follow-up, cancer returned in 26 of 29 people with detectable tumour DNA before incision and 15 of 30 with a negative test."],
    ["pre-death", "pre", "overall-survival", "pre", "During follow-up, 18 of 29 people with detectable tumour DNA before incision died, compared with 8 of 30 with a negative test."],
    ["early-recur", "early", "recurrence-free-survival", "early", "Cancer returned in 10 of 11 patients with detectable tumour DNA soon after surgery and 17 of 30 with a negative early test."],
    ["serial-death", "serial", "overall-survival", "serial", "During follow-up, 16 of 29 patients who ever tested positive or borderline died, compared with 3 of 17 who always tested negative."],
    ["before-imaging", "concordant", "ctdna-detection", "lead", "Among 27 patients whose cancer returned and whose blood test detected tumour DNA, the blood test came first in 22."],
  ],
  rules: {
    kind: r => r.groupBasis === "single-group" || r.groupBasis === "received-treatment" ? "rate" : "prognosis",
    inference: r => r.groupBasis === "single-group" ? "rate-description" : r.groupBasis === "received-treatment" ? "observational-comparison" : "prognostic-association",
    uncontrolled: { when: r => r.groupBasis === "single-group", note: "There was no comparison group. " },
  },
});
