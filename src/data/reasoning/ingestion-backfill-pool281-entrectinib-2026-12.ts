import batch from "../paper-results-fulltext-pool281-entrectinib-2026-12.json";
import type { Cohort } from "@/lib/reasoning/argument";
import type { PoolDesign } from "./ingestion-pool";
import { definePool } from "./ingestion-pool";
import { secretory } from "./salivary-gland/situations";

// JATS SHA-256 before parsing
// PMC7461630  9b5203e1e842d1df75d9dbc03a4ef7a73f3d5b299c78c0c0c1d7905c7ecedac5
// PMC7811790  2996d8f7fcfd7389d83d1910caf2f6f24348b25370969df3a9f956a0fbadd190

// The four-trial safety report includes both molecular groups. The three-trial efficacy
// analyses are separate. Central and investigator brain assessments use different sets.
const cohorts: Cohort[] = [
  { id: "p281-n-all", n: 355, description: "All entrectinib recipients across the four trials at the May 2018 cutoff." },
  { id: "p281-n-safe", n: 68, containedIn: "p281-n-all", description: "NTRK fusion-positive safety population." },
  { id: "p281-r-safe", n: 134, containedIn: "p281-n-all", description: "ROS1 fusion-positive lung cancer safety population, any dose or follow-up." },
  { id: "p281-n", n: 54, containedIn: "p281-n-safe", description: "Adults with measurable advanced NTRK fusion-positive solid tumours and no previous TRK inhibitor." },
  { id: "p281-r", n: 53, containedIn: "p281-r-safe", description: "Advanced ROS1 fusion-positive lung cancer efficacy population, including two people with previous crizotinib." },
  { id: "p281-n-ic", n: 11, containedIn: "p281-n", description: "Brain metastases on central review in the NTRK analysis." },
  { id: "p281-r-ic", n: 20, containedIn: "p281-r", description: "Brain metastases on central review in the ROS1 analysis." },
  { id: "p281-r-ic-measurable", n: 12, containedIn: "p281-r-ic", description: "Measurable brain metastases on central review." },
  { id: "p281-r-ic-recent", n: 5, containedIn: "p281-r-ic-measurable", description: "Brain radiation within two months before treatment." },
  { id: "p281-r-ic-remote", n: 7, containedIn: "p281-r-ic-measurable", description: "No previous brain radiation or radiation more than two months earlier." },
  { id: "p281-r-cd74", n: 21, containedIn: "p281-r", description: "CD74 as the ROS1 fusion partner." },
  { id: "p281-r-non-cd74", n: 20, containedIn: "p281-r", description: "Known ROS1 fusion partner other than CD74." },
  { id: "p281-r-unknown", n: 12, containedIn: "p281-r", description: "Unknown ROS1 partner due to missing or insufficient tissue." },
  { id: "p281-n-ntrk1", n: 22, containedIn: "p281-n", description: "NTRK1 fusion." },
  { id: "p281-n-ntrk2", n: 1, containedIn: "p281-n", description: "NTRK2 fusion." },
  { id: "p281-n-ntrk3", n: 31, containedIn: "p281-n", description: "NTRK3 fusion." },
  { id: "p281-n-lung", n: 10, containedIn: "p281-n", description: "Non-small-cell lung cancer with an NTRK fusion." },
  { id: "p281-n-breast", n: 6, containedIn: "p281-n", description: "Breast cancer with an NTRK fusion." },
  { id: "p281-n-colon", n: 4, containedIn: "p281-n", description: "Colorectal cancer with an NTRK fusion." },
  { id: "p281-n-pancreas", n: 3, containedIn: "p281-n", description: "Pancreatic cancer with an NTRK fusion." },
  { id: "p281-n-sarcoma", n: 13, containedIn: "p281-n", description: "Sarcoma with an NTRK fusion." },
  { id: "p281-n-thyroid", n: 5, containedIn: "p281-n", description: "Thyroid cancer with an NTRK fusion." },
  { id: "p281-n-with", n: 12, containedIn: "p281-n", description: "NTRK group with baseline CNS disease by investigator." },
  { id: "p281-n-without", n: 42, containedIn: "p281-n", description: "NTRK group without baseline CNS disease by investigator." },
  { id: "p281-r-with", n: 23, containedIn: "p281-r", description: "ROS1 group with baseline CNS disease by investigator." },
  { id: "p281-r-without", n: 30, containedIn: "p281-r", description: "ROS1 group without baseline CNS disease by investigator." },
  { id: "p281-n-resp", n: 31, containedIn: "p281-n", description: "NTRK responders." },
  { id: "p281-r-resp", n: 41, containedIn: "p281-r", description: "ROS1 responders." },
  { id: "p281-n-with-resp", n: 6, containedIn: ["p281-n-with", "p281-n-resp"], description: "NTRK responders with baseline CNS disease." },
  { id: "p281-n-without-resp", n: 25, containedIn: ["p281-n-without", "p281-n-resp"], description: "NTRK responders without baseline CNS disease." },
  { id: "p281-r-with-resp", n: 17, containedIn: ["p281-r-with", "p281-r-resp"], description: "ROS1 responders with baseline CNS disease." },
  { id: "p281-r-without-resp", n: 24, containedIn: ["p281-r-without", "p281-r-resp"], description: "ROS1 responders without baseline CNS disease." },
];

const ros: PoolDesign = {
  slice: "metastatic-nsclc", intervention: ["entrectinib"], comparator: [], comparatorKind: "none",
  population: { cancer: "nsclc", resectability: ["locally-advanced", "metastatic"], driverAlteration: ["ros1-rearranged"] },
};
const designs: Record<string, PoolDesign> = {
  ros,
  ntrk: { ...ros, population: { ...ros.population, driverAlteration: ["ntrk-fusion"] } },
  salivary: { ...ros, slice: "salivary-gland", population: secretory },
  clear: { ...ros, population: { ...ros.population, cnsMetastasisStatus: ["none"] } },
};
const limits = {
  small: "The subgroup was small. Its response rate cannot establish whether one tumour type responds better than another.",
  response: "Some responses could not be assessed. The trials allowed earlier cancer treatments and the analysis included two people who had taken crizotinib.",
  survival: "Follow-up was limited and survival data were still developing at this analysis.",
  safety: "This wider safety group includes people who had already taken a ROS1 inhibitor and people with shorter follow-up.",
  clear: "Investigators classified brain involvement at the start. Routine repeat brain imaging was required only for known brain disease.",
};

// The pooled NTRK outcome spans ten tumour types. Only its matching site-specific
// estimates belong here. Intracranial outcomes and response duration have no
// matching endpoint family and remain on the papers.
export const pool281 = definePool({
  pool: 281, results: batch, prefix: "p281-", designs, limits,
  additions: {
    "metastatic-nsclc": { cohorts, claims: [], bindings: [], defeaters: [] },
    "salivary-gland": { cohorts: [{ id: "p281-n-salivary", n: 7, containedIn: "p281-n", description: "Salivary secretory carcinoma with an NTRK fusion." }], claims: [], bindings: [], defeaters: [] },
  },
  readings: [
    ["n-lung", "ntrk", "objective-response", "small", "In the early pooled analysis, 7 of 10 people with NTRK fusion-positive lung cancer had a response to entrectinib."],
    ["n-salivary", "salivary", "objective-response", "small", "In the early pooled analysis, 6 of 7 people with NTRK fusion-positive salivary secretory carcinoma had a response to entrectinib."],
    ["r-orr", "ros", "objective-response", "response", "Independent reviewers found a response to entrectinib in 41 of 53 people with advanced ROS1 fusion-positive lung cancer."],
    ["r-cr", "ros", "complete-response", "response", "Three people with ROS1 fusion-positive lung cancer had a complete response to entrectinib."],
    ["r-pfs", "ros", "progression-free-survival", "survival", "Median time from starting entrectinib to disease progression or death was 19 months in the ROS1 lung cancer group."],
    ["r-os", "ros", "overall-survival", "survival", "Researchers could not yet estimate median overall survival in the ROS1 lung cancer group taking entrectinib."],
    ["r-os-12", "ros", "overall-survival", "survival", "Estimated survival one year after starting entrectinib was 85% in the ROS1 lung cancer group."],
    ["r-os-18", "ros", "overall-survival", "survival", "Estimated survival at 18 months was 82% in the ROS1 lung cancer group taking entrectinib."],
    ["r-orr-without", "clear", "objective-response", "clear", "Among people with ROS1 fusion-positive lung cancer and no known brain metastases at entry, 24 of 30 had a response to entrectinib."],
    ["r-pfs-without", "clear", "progression-free-survival", "clear", "In the ROS1 group without known brain metastases, median time to progression or death was 26.3 months from starting entrectinib."],
    ["r-serious", "ros", "adverse-event", "safety", "Serious side effects attributed to entrectinib affected 15 of 134 people in the ROS1 lung cancer safety group."],
    ["r-grade-3", "ros", "adverse-event", "safety", "In the ROS1 lung cancer safety group, 41 people had grade 3 side effects attributed to entrectinib."],
    ["r-grade-4", "ros", "adverse-event", "safety", "Five people in the ROS1 lung cancer safety group had grade 4 side effects attributed to entrectinib."],
    ["r-reduce", "ros", "adverse-event", "safety", "Side effects attributed to entrectinib led to dose reductions for 46 of 134 people in the ROS1 lung cancer safety group."],
    ["r-stop", "ros", "treatment-discontinuation", "safety", "Seven people in the ROS1 lung cancer safety group stopped entrectinib because of side effects attributed to the drug."],
  ],
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: r => r.endpointType === "safety" ? "rate-description" : "single-arm",
    uncontrolled: { when: () => true, note: "The trials had no comparison group. " },
  },
});
