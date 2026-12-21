import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool722-hcc-2026-12-20.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const hccLaterLine = {
  cancer: "hcc",
  phase: ["metastatic-later-line"],
  hccSetting: ["other"],
  childPugh: ["a", "b7"],
  performanceStatus: ["0-1"],
} as const satisfies Situation;

const pd1Mono = { kind: "strategy", id: "anti-pd-1-monotherapy" } as const;
const subtotalAblation = { kind: "procedure", id: "subtotal-thermal-ablation" } as const;

const designs = {
  mono: {
    slice: "hcc-treatment",
    population: hccLaterLine,
    intervention: [pd1Mono],
    comparator: [],
    comparatorKind: "none",
    regimen: "Nivolumab 3 mg/kg every 2 weeks or pembrolizumab 3 mg/kg every 3 weeks",
  },
  combined: {
    slice: "hcc-treatment",
    population: hccLaterLine,
    intervention: [pd1Mono, subtotalAblation],
    comparator: [],
    comparatorKind: "none",
    regimen: "Nivolumab or pembrolizumab with CT-guided subtotal thermal ablation (RFA or MWA) for stable disease or atypical progression",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "hcc-treatment": {
    cohorts: [
      {
        id: "p722-lyu-all",
        n: 50,
        description: "NCT03939975 — All enrolled patients with advanced hepatocellular carcinoma after sorafenib failure who received anti-PD-1 monotherapy (nivolumab or pembrolizumab) with optional subtotal thermal ablation.",
      },
      {
        id: "p722-lyu-ablation",
        n: 33,
        containedIn: "p722-lyu-all",
        description: "NCT03939975 — Patients with stable disease or atypical progression during anti-PD-1 monotherapy who underwent additional subtotal thermal ablation (47 sessions).",
      },
      {
        id: "p722-lyu-responders",
        n: 12,
        containedIn: "p722-lyu-all",
        description: "NCT03939975 — Patients achieving complete or partial response with anti-PD-1 therapy alone or combined with subtotal thermal ablation.",
      },
      {
        id: "p722-lyu-tgk",
        n: 41,
        containedIn: "p722-lyu-all",
        description: "NCT03939975 — Patients with tumours evaluable for tumour growth kinetics both on the last prior treatment and on anti-PD-1 therapy.",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const limits = {
  singleArm:
    "This small single-arm proof-of-concept study had no comparison arm, enrolled predominantly hepatitis B-related hepatocellular carcinoma at three centres in China, and pooled nivolumab and pembrolizumab.",
  ablationSubset:
    "Only patients with stable disease or atypical progression who had eligible lesions and consented underwent subtotal thermal ablation, without a randomised control arm.",
  postHocDc:
    "This post-hoc comparison grouped patients by achieved disease control lasting at least 3 months, a post-treatment outcome subject to immortal-time and responder bias.",
  safety:
    "Safety counts are descriptive in a small single-arm cohort and combine patients treated with nivolumab or pembrolizumab.",
} as const;

export const pool722 = definePool({
  pool: 722,
  results: batch,
  designs,
  additions,
  limits,
  readings: [
    [
      "33163408-orr-mono",
      "mono",
      "objective-response",
      "singleArm",
      "In NCT03939975, patients with advanced hepatocellular carcinoma after sorafenib failure received anti-PD-1 monotherapy (nivolumab or pembrolizumab); 5 of 50 (10%) achieved an objective response before any thermal ablation.",
    ],
    [
      "33163408-orr-combined",
      "combined",
      "objective-response",
      "singleArm",
      "In NCT03939975, across all 50 patients with advanced hepatocellular carcinoma treated with anti-PD-1 therapy plus optional subtotal thermal ablation, 12 of 50 (24%) achieved an objective response.",
    ],
    [
      "33163408-cr-combined",
      "combined",
      "complete-response",
      "singleArm",
      "In NCT03939975, across all 50 patients with advanced hepatocellular carcinoma treated with anti-PD-1 therapy plus optional subtotal thermal ablation, 4 of 50 (8%) achieved a complete response.",
    ],
    [
      "33163408-orr-ablation-subset",
      "combined",
      "objective-response",
      "ablationSubset",
      "In NCT03939975, among 33 patients with advanced hepatocellular carcinoma who underwent additional subtotal thermal ablation for stable disease or atypical progression on anti-PD-1 therapy, 7 of 33 (21.2%) achieved an objective response.",
    ],
    [
      "33163408-cr-ablation-subset",
      "combined",
      "complete-response",
      "ablationSubset",
      "In NCT03939975, among 33 patients with advanced hepatocellular carcinoma who underwent additional subtotal thermal ablation for stable disease or atypical progression on anti-PD-1 therapy, 2 of 33 (6.1%) achieved a complete response.",
    ],
    [
      "33163408-pfs-median",
      "combined",
      "progression-free-survival",
      "singleArm",
      "In NCT03939975, across all 50 patients with advanced hepatocellular carcinoma treated with anti-PD-1 therapy plus optional subtotal thermal ablation, median progression-free survival was 5 months (95% CI 2.9 to 7.1) with 41 progression or death events.",
    ],
    [
      "33163408-pfs-6m",
      "combined",
      "progression-free-survival",
      "singleArm",
      "In NCT03939975, across all 50 patients with advanced hepatocellular carcinoma treated with anti-PD-1 therapy plus optional subtotal thermal ablation, estimated 6-month progression-free survival was 44%.",
    ],
    [
      "33163408-pfs-12m",
      "combined",
      "progression-free-survival",
      "singleArm",
      "In NCT03939975, across all 50 patients with advanced hepatocellular carcinoma treated with anti-PD-1 therapy plus optional subtotal thermal ablation, estimated 12-month progression-free survival was 34%.",
    ],
    [
      "33163408-pfs-24m",
      "combined",
      "progression-free-survival",
      "singleArm",
      "In NCT03939975, across all 50 patients with advanced hepatocellular carcinoma treated with anti-PD-1 therapy plus optional subtotal thermal ablation, estimated 24-month progression-free survival was 11.9%.",
    ],
    [
      "33163408-os-median",
      "combined",
      "overall-survival",
      "singleArm",
      "In NCT03939975, across all 50 patients with advanced hepatocellular carcinoma treated with anti-PD-1 therapy plus optional subtotal thermal ablation, median overall survival was 16.9 months (95% CI 7.7 to 26.1) with 32 deaths.",
    ],
    [
      "33163408-os-6m",
      "combined",
      "overall-survival",
      "singleArm",
      "In NCT03939975, across all 50 patients with advanced hepatocellular carcinoma treated with anti-PD-1 therapy plus optional subtotal thermal ablation, estimated 6-month overall survival was 78%.",
    ],
    [
      "33163408-os-12m",
      "combined",
      "overall-survival",
      "singleArm",
      "In NCT03939975, across all 50 patients with advanced hepatocellular carcinoma treated with anti-PD-1 therapy plus optional subtotal thermal ablation, estimated 12-month overall survival was 56%.",
    ],
    [
      "33163408-os-24m",
      "combined",
      "overall-survival",
      "singleArm",
      "In NCT03939975, across all 50 patients with advanced hepatocellular carcinoma treated with anti-PD-1 therapy plus optional subtotal thermal ablation, estimated 24-month overall survival was 35.9%.",
    ],
    [
      "33163408-pfs-by-dc-median",
      "combined",
      "progression-free-survival",
      "postHocDc",
      "In NCT03939975, median progression-free survival was 16.4 months (95% CI 7.1 to 25.7) in patients with disease control lasting at least 3 months versus 2.6 months (95% CI 2.2 to 3.0) in those without.",
    ],
    [
      "33163408-os-by-dc-median",
      "combined",
      "overall-survival",
      "postHocDc",
      "In NCT03939975, median overall survival was 27 months (95% CI 11.5 to 42.5) in patients with disease control lasting at least 3 months versus 6.6 months (95% CI 5.3 to 7.9) in those without.",
    ],
    [
      "33163408-os-by-dc-hr",
      "combined",
      "overall-survival",
      "postHocDc",
      "In NCT03939975, patients with disease control lasting at least 3 months had an overall survival hazard ratio of 0.228 (95% CI 0.109 to 0.478; P < 0.001) compared with those without disease control.",
    ],
    [
      "33163408-ae-pd1-any",
      "combined",
      "adverse-event",
      "safety",
      "In NCT03939975, 41 of 50 patients (82%) with advanced hepatocellular carcinoma experienced at least one anti-PD-1 inhibitor-related adverse event.",
    ],
    [
      "33163408-ae-pd1-serious",
      "combined",
      "adverse-event",
      "safety",
      "In NCT03939975, 7 of 50 patients (14%) with advanced hepatocellular carcinoma experienced serious anti-PD-1 inhibitor-related adverse events.",
    ],
    [
      "33163408-ae-pd1-discontinue",
      "combined",
      "treatment-discontinuation",
      "safety",
      "In NCT03939975, 4 of 50 patients (8%) with advanced hepatocellular carcinoma discontinued immunotherapy due to adverse events.",
    ],
    [
      "33163408-ae-ablation-transaminitis",
      "combined",
      "adverse-event",
      "safety",
      "In NCT03939975, Grade C transaminase increase occurred in 9 of 47 subtotal thermal ablation sessions (19.1%).",
    ],
  ],
  rules: {
    applicability: () => ({}),
    kind: (r) => (r.endpointType === "safety" ? "safety" : "rate"),
    inference: (r) =>
      r.groupBasis === "observed-outcome"
        ? "prognostic-association"
        : r.endpointType === "safety"
          ? "rate-description"
          : "single-arm",
    uncontrolled: {
      when: (r) => r.groupBasis === "single-group",
      note: "All participants received anti-PD-1 therapy with optional subtotal thermal ablation in a single-arm trial.",
    },
  },
});
