import type { ClaimInput } from "@/lib/reasoning/argument";
import { first } from "./situations";

const clinicalStage = "The trial enrolled postmenopausal women with advanced disease. The estimate does not isolate stage IV.";
const os = { endpoint: "overall-survival", timeOrigin: "randomization" } as const;
const pfs = { endpoint: "progression-free-survival", timeOrigin: "randomization" } as const;
const imprecise = "The interval includes no difference in the hazard of death and allows a benefit.";
const randomized = { inference: "randomized-comparison", direction: "supports" } as const;

export const firstClaims: ClaimInput[] = [
  {
    id: "mhrpos-ribociclib-os", kind: "effect", situation: first, outcome: os, intervention: ["ribociclib"],
    statement: "In MONALEESA-2, adding ribociclib to first-line letrozole improved median overall survival from 51.4 to 63.9 months (hazard ratio 0.76, 95% CI 0.63 to 0.93).",
    evidence: [{ ...randomized, result: "mhrpos-ml2-os", applicability: { clinicalStage } }],
  },
  {
    id: "mhrpos-abemaciclib-pfs", kind: "effect", situation: first, outcome: pfs, intervention: ["abemaciclib"],
    statement: "In MONARCH 3, adding abemaciclib to letrozole or anastrozole prolonged median progression-free survival from 14.76 to 28.18 months (hazard ratio 0.540).",
    evidence: [{ ...randomized, result: "mhrpos-m3-pfs", applicability: { clinicalStage } }],
  },
  {
    id: "mhrpos-abemaciclib-os", kind: "effect", situation: first, outcome: os, intervention: ["abemaciclib"],
    statement: "At the final MONARCH 3 analysis, median survival was 66.8 months with abemaciclib and 53.7 months with placebo on the same endocrine treatment, a statistically uncertain difference (hazard ratio 0.804, 95% CI 0.637 to 1.015).",
    evidence: [{ ...randomized, result: "mhrpos-m3-os", applicability: { clinicalStage, imprecise } }],
  },
  {
    id: "mhrpos-palbociclib-pfs", kind: "effect", situation: first, outcome: pfs, intervention: ["palbociclib"],
    statement: "In PALOMA-2, adding palbociclib to letrozole prolonged median progression-free survival from 14.5 to 27.6 months (hazard ratio 0.563).",
    evidence: [{ ...randomized, result: "mhrpos-pal2-pfs", applicability: { clinicalStage } }],
  },
  {
    id: "mhrpos-palbociclib-os", kind: "effect", situation: first, outcome: os, intervention: ["palbociclib"],
    statement: "PALOMA-2 did not establish an overall survival gain with palbociclib plus letrozole (hazard ratio 0.96, 95% CI 0.78 to 1.18), even after investigators recovered missing survival data (0.92, 95% CI 0.76 to 1.12).",
    evidence: [
      { ...randomized, result: "mhrpos-pal2-os", applicability: { clinicalStage, imprecise } },
      { ...randomized, result: "mhrpos-pal2-recovered-os", applicability: { clinicalStage, imprecise },
        overlapNote: "The recovered-data analysis revisits the same participants to assess missing outcomes." },
    ],
  },
  {
    id: "mhrpos-class-os", kind: "effect", situation: first, outcome: os,
    intervention: ["ribociclib", "abemaciclib", "palbociclib"],
    statement: "Among these first-line trials, only MONALEESA-2 established longer overall survival, so a survival gain cannot be assumed for every CDK4/6 inhibitor.",
    evidence: [
      { ...randomized, result: "mhrpos-ml2-os", applicability: { clinicalStage, intervention: "MONALEESA-2 tested only ribociclib with letrozole." } },
      { ...randomized, result: "mhrpos-m3-os", direction: "disputes",
        applicability: { clinicalStage, intervention: "MONARCH 3 tested abemaciclib with a nonsteroidal aromatase inhibitor and did not establish a survival gain." } },
      { ...randomized, result: "mhrpos-pal2-os", direction: "disputes",
        applicability: { clinicalStage, intervention: "PALOMA-2 tested palbociclib with letrozole and had incomplete survival follow-up." } },
    ],
  },
];
