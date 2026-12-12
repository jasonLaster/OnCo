import type { Cohort } from "@/lib/reasoning/argument";

export const cohorts: Cohort[] = [
  { id: "wm-aspen-mutated", trial: "aspen-wm", n: 201, description: "ASPEN randomised MYD88 L265P cohort" },
  { id: "wm-aspen-treated", trial: "aspen-wm", n: 199, containedIn: "wm-aspen-mutated", description: "ASPEN randomised patients who received treatment" },
  { id: "wm-aspen-second", trial: "aspen-wm", n: 28, description: "ASPEN single-arm cohort with wild-type or unknown MYD88" },
  { id: "wm-aspen-wild", trial: "aspen-wm", n: 26, containedIn: "wm-aspen-second", description: "ASPEN centrally confirmed MYD88 wild-type group" },
  { id: "wm-innovate", trial: "innovate-wm", n: 150, description: "iNNOVATE randomised patients across both reports" },
  { id: "wm-stil", trial: "stil-nhl1", description: "StiL NHL1 pooled per-protocol population across indolent and mantle cell lymphomas" },
  { id: "wm-drc", trial: "drc-wm", n: 72, description: "Previously untreated symptomatic patients in the DRC study" },
  { id: "wm-bruin-all", trial: "nct03740529", n: 80, description: "BRUIN participants with Waldenström macroglobulinaemia" },
  { id: "wm-bruin-exposed", trial: "nct03740529", n: 63, containedIn: "wm-bruin-all", description: "BRUIN Waldenström cohort previously given a covalent BTK inhibitor" },
  { id: "wm-venetoclax", trial: "nct02677324", n: 32, description: "Evaluable patients with MYD88 L265P disease, including those without prior BTK inhibition" },
  { id: "wm-venetoclax-safety", trial: "nct02677324", overlapsWith: ["wm-venetoclax"], description: "Venetoclax safety population, denominator unspecified for neutropenia" },
];
