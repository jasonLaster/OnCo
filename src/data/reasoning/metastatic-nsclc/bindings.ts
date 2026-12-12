import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { ALK, EGFR, EGFR_NON_SQUAMOUS, HIGH, NEGATIVE, NEITHER, NON_SQUAMOUS, POSITIVE, SQUAMOUS } from "./situations";

// Drug lists identify the agents in the comparison. The regimen distinguishes alternatives within a
// backbone and different durations. In CheckMate the comparison is with a histology-specific doublet.
const doublets227 = ["carboplatin", "cisplatin", "gemcitabine", "pemetrexed", "paclitaxel"];
const doublets9la = ["carboplatin", "cisplatin", "pemetrexed", "paclitaxel"];
export const arms = {
  flaura: { intervention: ["osimertinib"], comparator: ["gefitinib", "erlotinib"], regimen: "osimertinib-vs-gefitinib-or-erlotinib" },
  flaura2: { intervention: ["osimertinib", "pemetrexed", "carboplatin", "cisplatin"], comparator: ["osimertinib"], regimen: "add-pemetrexed-and-either-platinum" },
  mariposa: { intervention: ["amivantamab", "lazertinib"], comparator: ["osimertinib"] },
  alex: { intervention: ["alectinib"], comparator: ["crizotinib"] },
  crown: { intervention: ["lorlatinib"], comparator: ["crizotinib"] },
  // KEYNOTE-024 methods, https://pmc.ncbi.nlm.nih.gov/articles/PMC7734005/
  kn024: { assay: "PD-L1 IHC 22C3 pharmDx (TPS)", intervention: ["pembrolizumab"], comparator: ["carboplatin", "cisplatin", "gemcitabine", "pemetrexed", "paclitaxel"], regimen: "pembrolizumab-vs-platinum-doublet" },
  kn189: { intervention: ["pembrolizumab", "pemetrexed", "carboplatin", "cisplatin"], comparator: ["pemetrexed", "carboplatin", "cisplatin"], regimen: "add-pembrolizumab-to-pemetrexed-and-either-platinum" },
  kn407: { intervention: ["pembrolizumab", "carboplatin", "paclitaxel", "nab-paclitaxel"], comparator: ["carboplatin", "paclitaxel", "nab-paclitaxel"], regimen: "add-pembrolizumab-to-carboplatin-and-either-taxane" },
  // PERSEE enrolled on local PD-L1 results. Retrospective central review was not required for
  // eligibility and Table 1 gives no local clone: https://www.g-f-p-c.org/wp-content/uploads/2021/02/Pers%C3%A9eArticle.pdf
  persee: { intervention: ["pembrolizumab", "carboplatin", "cisplatin", "pemetrexed", "paclitaxel"], comparator: ["pembrolizumab"], regimen: "add-histology-specific-platinum-doublet" },
  // SITC lung guideline, https://pmc.ncbi.nlm.nih.gov/articles/PMC9157337/
  cm227: { assay: "PD-L1 IHC 28-8 pharmDx (tumour cells)", intervention: ["nivolumab", "ipilimumab"], comparator: doublets227, regimen: "dual-immunotherapy-vs-platinum-doublet" },
  cm9la: { intervention: ["nivolumab", "ipilimumab", ...doublets9la], comparator: doublets9la, regimen: "dual-immunotherapy-plus-two-cycles-vs-four-cycles" },
};

// Clocks from ClinicalTrials.gov primary and secondary outcomes for the randomized arms, checked
// 2026-12-11. FLAURA2 also has a safety run-in with a different clock, outside the randomized cohort.
// Stage III/IV or locally advanced disease and recurrent disease extend beyond the stage IV question.
export const advanced = (s: Situation): Situation => ({ ...s, clinicalStage: ["III", "IV"] });
const recurrent = (s: Situation): Situation => ({ ...s, clinicalStage: undefined });
const bind = (trial: keyof typeof arms, population: Situation, endpoint: Endpoint, ...ids: string[]): ResultBindingInput[] =>
  ids.map(result => ({ result, population, endpoint, ...arms[trial], comparatorKind: "active" }));

const pfs = "progression-free-survival";
const os = "overall-survival";
const ae = "adverse-event";
// NCT02296125 required adenocarcinoma. NCT04035486 allowed mixed histology. NCT02775435
// did not require a negative EGFR/ALK test. PERSEE excluded known activating EGFR/ALK alterations.
const squamousTrial: Situation = { ...SQUAMOUS, driverAlteration: undefined };
export const bindings: ResultBindingInput[] = [
  ...bind("flaura", advanced(EGFR_NON_SQUAMOUS), pfs, "flaura-pfs-hr-primary"),
  ...bind("flaura", advanced(EGFR_NON_SQUAMOUS), os, "flaura-os-hr-interim", "flaura-os-hr-final"),
  ...bind("flaura2", recurrent(EGFR_NON_SQUAMOUS), pfs, "flaura2-pfs-hr-primary"),
  ...bind("flaura2", recurrent(EGFR_NON_SQUAMOUS), os, "flaura2-os-hr-final"),
  ...bind("flaura2", recurrent(EGFR_NON_SQUAMOUS), ae, "flaura2-grade-3-ae"),
  ...bind("mariposa", advanced(EGFR), pfs, "mariposa-pfs-hr-primary"),
  ...bind("mariposa", advanced(EGFR), os, "mariposa-os-hr-interim", "mariposa-os-hr-final"),
  ...bind("mariposa", advanced(EGFR), ae, "mariposa-grade-3-ae"),
  ...bind("alex", advanced(ALK), pfs, "alex-pfs-hr-primary", "alex-pfs-hr-final"),
  ...bind("alex", advanced(ALK), os, "alex-os-hr-immature", "alex-os-hr-final"),
  ...bind("alex", advanced(ALK), ae, "alex-grade-3-5-ae"),
  ...bind("crown", advanced(ALK), pfs, "crown-pfs-hr-primary", "crown-pfs-hr-5y", "crown-pfs-hr-7y"),
  { result: "crown-cns-ae-5y", population: advanced(ALK), endpoint: ae, intervention: ["lorlatinib"], comparator: [], comparatorKind: "none" },
  ...bind("crown", advanced(ALK), ae, "crown-grade-3-4-ae"),
  ...bind("kn024", HIGH, pfs, "keynote-024-pfs-hr-primary", "keynote-024-pfs-hr-5y"),
  ...bind("kn024", HIGH, os, "keynote-024-os-hr-initial", "keynote-024-os-hr-5y", "keynote-024-os-rate-5y"),
  ...bind("kn189", NON_SQUAMOUS, os, "keynote-189-os-hr-initial", "keynote-189-os-hr-5y", "keynote-189-os-rate-5y"),
  ...bind("kn407", squamousTrial, os, "keynote-407-os-hr-initial", "keynote-407-os-hr-5y", "keynote-407-os-rate-5y"),
  ...bind("persee", advanced(HIGH), pfs, "persee-pfs-hr-primary"),
  ...bind("persee", advanced(HIGH), os, "persee-os-hr-secondary"),
  ...bind("persee", advanced(HIGH), ae, "persee-grade-3-trae"),
  ...bind("cm227", recurrent(POSITIVE), os, "checkmate-227-os-hr-positive"),
  ...bind("cm227", recurrent(NEGATIVE), os, "checkmate-227-os-hr-negative"),
  ...bind("cm9la", recurrent(NEITHER), os, "checkmate-9la-os-hr-final"),
];
