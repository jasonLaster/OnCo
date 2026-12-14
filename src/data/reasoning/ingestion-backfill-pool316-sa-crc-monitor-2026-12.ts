import batch from "../paper-results-fulltext-pool316-sa-crc-monitor-2026-12.json";
import type { Situation } from "@/lib/reasoning/situation";
import { definePool, type PoolDesign } from "./ingestion-pool";

// PMC13199659 JATS and Supplementary Tables S1 to S6; PMC13390526 JATS and Supplemental Table 1.
// The Saudi registry trends compare no treatment options and stay at paper level.

const early: Situation = { cancer: "breast-cancer", clinicalStage: ["I", "II", "III"], phase: ["neoadjuvant"] };
const designs: Record<"blood", PoolDesign> = {
  blood: { slice: "breast-survivorship", population: early, comparatorKind: "observation", regimen: "Tumour-informed whole-genome ctDNA testing during neoadjuvant therapy" },
};

const limits = {
  single: "One exploratory observational study of one test. It does not show that acting on the result helps anyone.",
  association: "An exploratory observational association with no adjustment for multiple tests. Treatment differed from person to person and no long-term outcome is reported.",
  outcome: "The groups were formed by what surgery later showed, so this describes people after the fact and cannot predict an individual result.",
  model: "An exploratory model without external validation. Its interval is for one study only.",
  timing: "Sampling was timed by days of treatment, and treatment differed between people.",
};

const pcr = "pathologic-complete-response" as const;
const blood = "ctdna-detection" as const;

export const pool316 = definePool({
  pool: 316, results: batch, prefix: "p316-mb-", designs, limits,
  additions: {
    "breast-survivorship": {
      cohorts: [
        { id: "p316-mb-enrolled", n: 154, description: "People with stage I to III breast cancer enrolled in MONITOR-Breast before neoadjuvant therapy." },
        { id: "p316-mb", n: 125, containedIn: "p316-mb-enrolled", description: "MONITOR-Breast participants with a personalised panel and at least three plasma timepoints." },
        { id: "p316-mb-postnat", n: 102, containedIn: "p316-mb", description: "Participants with a post-treatment plasma result and a pathological response." },
        { id: "p316-mb-postop", n: 100, containedIn: "p316-mb", description: "Participants with a plasma sample after surgery." },
        { id: "p316-mb-pattern", containedIn: "p316-mb", description: "Participants classed by their ctDNA pattern across neoadjuvant therapy." },
      ],
      bindings: [], claims: [], defeaters: [],
    },
  },
  rules: {
    applicability(r, { limit }) {
      const notes: Record<string, string> = {};
      if (r.analysis === "exploratory") notes.analysis = limit;
      return notes;
    },
    kind: (r, c) => r.groupBasis === "single-group" || c.endpoint === "ctdna-detection" ? "rate" : "prognosis",
    inference: r => r.groupBasis === "single-group" ? "observational-rate"
      : r.groupBasis === "measured-characteristic" ? "prognostic-association" : "observational-comparison",
    uncontrolled: { when: r => r.groupBasis === "single-group", note: "This estimate has no control group. " },
  },
  readings: [
    ["baseline", "blood", blood, "single", "In MONITOR-Breast, the blood test found tumour DNA before treatment in 112 of 121 people (93%)."],
    ["detect-subtype", "blood", blood, "association", "Before treatment, tumour DNA was found in 25 of 32 people with HR-positive, HER2-positive disease and in 45 of 46 with triple-negative disease."],
    ["detect-stage", "blood", blood, "association", "Before treatment, tumour DNA was found in 12 of 15 people with stage I disease and 18 of 18 with stage III disease."],
    ["base-detect-pcr", "blood", pcr, "association", "Whether tumour DNA was found before treatment was not associated with a complete pathological response."],
    ["base-us-pcr", "blood", pcr, "association", "A very low tumour DNA level before treatment was not associated with a complete pathological response."],
    ["postnat-response", "blood", pcr, "association", "A negative blood test after neoadjuvant therapy went with a complete pathological response."],
    ["postnat-pcr-neg", "blood", blood, "outcome", "All 56 people with a complete pathological response and a result had no tumour DNA detected after treatment."],
    ["postnat-rd-pos", "blood", blood, "outcome", "Among 46 people with cancer left at surgery, the test after treatment was positive in only 16 (35%), so a negative result does not rule it out."],
    ["mv-tf", "blood", pcr, "model", "In a model that also held stage, node status and subtype, a higher tumour DNA level after treatment went with lower odds of a complete response (odds ratio 0.34)."],
    ["postop-pos", "blood", blood, "single", "Tumour DNA was still detected after surgery in 11 of 100 people."],
    ["or-postop", "blood", blood, "association", "People positive after treatment had 47 times the odds of being positive after surgery."],
    ["sustained", "blood", blood, "single", "Tumour DNA cleared and stayed undetected during treatment in 97 of 125 people (78%)."],
    ["pcr-sustained", "blood", pcr, "association", "Among people whose tumour DNA cleared and stayed cleared, 58 of 87 had a complete pathological response."],
    ["pcr-nonsustained", "blood", pcr, "association", "Among people with persistent or intermittent tumour DNA, 1 of 28 had a complete pathological response."],
    ["or-sustained", "blood", pcr, "association", "Sustained clearance went with 52 times the odds of a complete pathological response."],
    ["clear-timing", "blood", pcr, "timing", "How early tumour DNA cleared was not significantly associated with a complete pathological response."],
    ["rd-persistent", "blood", pcr, "association", "All 14 people whose tumour DNA stayed detectable had cancer left at surgery."],
    ["rd-intermittent", "blood", pcr, "association", "Of 14 people whose tumour DNA came and went, 13 had cancer left at surgery."],
    ["int-vs-pers", "blood", pcr, "association", "The rate of cancer left at surgery did not differ significantly between intermittent and persistent positivity."],
    ["found-every", "blood", blood, "timing", "Testing at every treatment cycle flagged 23 people with cancer left at surgery, against 16 with a single test after treatment."],
    ["found-four", "blood", blood, "timing", "Testing at a few selected timepoints flagged 20 people with cancer left at surgery, against 16 with a single test after treatment."],
    ["postop-pattern", "blood", blood, "association", "After surgery the test was positive in 7 of 11 people with persistent positivity and 2 of 11 with intermittent positivity."],
  ],
});
