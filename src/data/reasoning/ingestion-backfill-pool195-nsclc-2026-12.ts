import batch from "../paper-results-fulltext-pool195-nsclc-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { DEFAULT_RULES, definePool, type PoolDesign, type PoolReading } from "./ingestion-pool";

// SHA-256 of cached PMC JATS before parsing.
// PMC13227333 c864c96ec3640f646da6a7083e3bdc3287baadc6f99f43fe91be9fcee6bff3ba
// PMC6886121  80c8351a4bec5216c9d7a553371bda63083ef9bc7887e845204e9867f4c37471
// ANVIL Methods defines both clocks from randomisation. Table 1 has 136 + 137 high expressers.
// OAK's primary and expanded safety cohorts already exist. Only the primary cohort branches here.
const additions: Record<string, SliceAddition> = {
  "nsclc-resected": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p195-anvil-treated", containedIn: "anvil-itt", description: "ANVIL participants who received at least one dose of adjuvant nivolumab." },
  ] },
  "metastatic-nsclc": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p195-oak-high", trial: "oak", containedIn: "p120-oak-positive", n: 137, description: "OAK with high PD-L1 expression on tumour or immune cells (TC3 or IC3)." },
    { id: "p195-oak-low", trial: "oak", containedIn: "p120-oak-itt", n: 379, description: "OAK with PD-L1 below 1% on both tumour and immune cells (TC0 and IC0)." },
    { id: "p195-oak-tc", trial: "oak", containedIn: "p120-oak-positive", description: "OAK with PD-L1 at or above 1% on tumour cells alone." },
    { id: "p195-oak-ic", trial: "oak", containedIn: "p120-oak-positive", description: "OAK with PD-L1 at or above 1% on immune cells alone." },
    { id: "p195-oak-sq", trial: "oak", containedIn: "p120-oak-itt", n: 222, description: "OAK participants with squamous disease." },
    { id: "p195-oak-nsq", trial: "oak", containedIn: "p120-oak-itt", n: 628, description: "OAK participants with non-squamous disease." },
    { id: "p195-oak-never", trial: "oak", containedIn: "p120-oak-itt", n: 156, description: "OAK participants who never smoked." },
    { id: "p195-oak-egfr", trial: "oak", containedIn: "p120-oak-itt", n: 85, description: "OAK participants with an EGFR mutation after prior tyrosine kinase inhibitor therapy." },
    { id: "p195-oak-cns", trial: "oak", containedIn: "p120-oak-itt", description: "OAK participants with treated central nervous system metastases at entry." },
  ] },
};

const anvil: PoolDesign = {
  slice: "nsclc-resected", intervention: ["nivolumab"], comparator: [], comparatorKind: "observation",
  population: { cancer: "nsclc", phase: ["adjuvant-after-primary-surgery"], driverAlteration: ["no-egfr-alk"] },
};
const oak: PoolDesign = {
  slice: "metastatic-nsclc", intervention: ["atezolizumab"], comparator: ["docetaxel"], comparatorKind: "active",
  population: { cancer: "nsclc", clinicalStage: ["III", "IV"], phase: ["metastatic-later-line"] },
  regimen: "Atezolizumab versus docetaxel after platinum chemotherapy",
};
const designs = {
  anvil,
  high: { ...anvil, population: { ...anvil.population, pdl1TumourCells: ["50-or-more"] } },
  treated: { ...anvil, comparatorKind: "none" },
  oak,
  squamous: { ...oak, population: { ...oak.population, nsclcHistology: ["squamous"] } },
  nonsquamous: { ...oak, population: { ...oak.population, nsclcHistology: ["non-squamous"] } },
} satisfies Record<string, PoolDesign>;

const limits = {
  dfs: "Recurrence, a new lung cancer or death counted as an event. Neither primary comparison showed a clear improvement.",
  survival: "Neither disease-free survival test met its target, so the survival analysis was exploratory. The interval includes both benefit and harm.",
  median: "Overall survival was exploratory. Too few deaths had occurred under observation to estimate its median.",
  adjusted: "The authors chose these adjustments after the trial began. The interval still includes no difference.",
  strata: "The report describes results within each group. It gives no test of whether the effect differed between them.",
  toxicity: "The report gives counts and rounded percentages for those treated. The overall percentage does not reconcile with the number who started nivolumab.",
  grade: "This grade describes the severity of treatment-related effects among people who received nivolumab.",
  stop: "Stopping for an adverse event does not establish that nivolumab caused it.",
  marker: "These exploratory groups used staining on both tumour and immune cells. The size of the benefit in one group may differ by chance.",
  cells: "These small groups were examined separately. The interval includes no difference and cannot establish which cells predict benefit.",
  histology: "The trial was not designed to show that the size of the benefit was the same across tumour types.",
  uncertain: "The confidence interval includes both benefit and harm. This exploratory subgroup cannot settle the treatment choice.",
  cns: "Patients with brain metastases had already received treatment for them and had no symptoms. This analysis did not measure response in the brain.",
  interaction: "The authors suggest the highest expression group may explain the finding. The main text gives no test value and the appendix could not be verified.",
  progression: "Investigators knew which treatment each patient received. The overall comparison showed no clear difference in progression-free survival.",
  positive: "This group included people with PD-L1 on either tumour or immune cells. Its medians cannot predict how long an individual will live.",
  response: "Tumour shrinkage does not say how long a response lasted. Some patients had no usable response assessment.",
  responseGroup: "The subgroup was smaller than the overall trial. A response in this group does not establish that PD-L1 predicted response.",
  safety: "Safety included everyone who received a study drug, beyond the original efficacy group. Time on treatment differed between groups.",
  attribution: "Investigators judged which events were related to treatment in an open-label trial.",
  death: "The number of deaths attributed to treatment was too small to estimate a difference reliably.",
  change: "This combined count does not distinguish a temporary delay from a change in dose.",
};

const readings: PoolReading<keyof typeof designs, keyof typeof limits>[] = [
  ["anvil-dfs", "anvil", "disease-free-survival", "dfs",
    "After surgery and planned adjuvant care, median disease-free survival was 71.3 months with nivolumab and 68.8 months with observation."],
  ["anvil-high-dfs", "high", "disease-free-survival", "dfs",
    "With tumour PD-L1 of at least 50%, median disease-free survival was 89.8 months with nivolumab and 78.5 months with observation."],
  ["anvil-os", "anvil", "overall-survival", "survival",
    "ANVIL found no clear difference in overall survival between nivolumab and observation (hazard ratio for death 1.02, 95% CI 0.82 to 1.26)."],
  ["anvil-high-os", "high", "overall-survival", "survival",
    "With tumour PD-L1 of at least 50%, the hazard ratio for death with nivolumab versus observation was 0.82 (95% CI 0.53 to 1.28)."],
  ["anvil-os-median", "anvil", "overall-survival", "median",
    "Median overall survival was 96 months with nivolumab and had not been reached with observation."],
  ["anvil-high-os-median", "high", "overall-survival", "median",
    "With tumour PD-L1 of at least 50%, median overall survival was 96 months with nivolumab and had not been reached with observation."],
  ["anvil-adjusted", "anvil", "disease-free-survival", "adjusted",
    "After adjustment, the hazard ratio for a disease-free survival event with nivolumab versus observation was 0.99 (95% CI 0.82 to 1.19)."],
  ["anvil-high-adjusted", "high", "disease-free-survival", "adjusted",
    "In the high PD-L1 group, the adjusted hazard ratio for a disease-free survival event with nivolumab versus observation was 0.82 (95% CI 0.56 to 1.20)."],
  ["anvil-modifier", "anvil", "disease-free-survival", "strata",
    "ANVIL reported no clear difference in disease-free survival between nivolumab and observation in either the PD-L1 negative group or the group with staining of 1% to 49%."],
  ["anvil-severe", "treated", "adverse-event", "toxicity",
    "ANVIL reported grade 3 to 5 treatment-related side effects in 116 patients given nivolumab, including 2 fatal events."],
  ["anvil-grade3", "treated", "adverse-event", "grade",
    "ANVIL reported grade 3 treatment-related side effects in 103 patients (23%) who received nivolumab."],
  ["anvil-grade4", "treated", "adverse-event", "grade",
    "ANVIL reported grade 4 treatment-related side effects in 11 patients (2%) who received nivolumab."],
  ["anvil-stop", "treated", "treatment-discontinuation", "stop",
    "In ANVIL, 127 patients (29%) stopped nivolumab because of an adverse event."],

  ["oak-low", "oak", "overall-survival", "marker",
    "With low or undetectable PD-L1 on both cell types, the hazard ratio for death with atezolizumab versus docetaxel was 0.75 (95% CI 0.59 to 0.96)."],
  ["oak-high", "oak", "overall-survival", "marker",
    "With high PD-L1 on tumour or immune cells, the hazard ratio for death with atezolizumab versus docetaxel was 0.41 (95% CI 0.27 to 0.64)."],
  ["oak-tc", "oak", "overall-survival", "cells",
    "When only tumour cells met the PD-L1 threshold, the hazard ratio for death with atezolizumab versus docetaxel was 0.72 (95% CI 0.36 to 1.45)."],
  ["oak-ic", "oak", "overall-survival", "cells",
    "When only immune cells met the PD-L1 threshold, the hazard ratio for death with atezolizumab versus docetaxel was 0.73 (95% CI 0.52 to 1.02)."],
  ["oak-sq", "squamous", "overall-survival", "histology",
    "In squamous lung cancer, the hazard ratio for death with atezolizumab versus docetaxel was 0.73 (95% CI 0.54 to 0.98)."],
  ["oak-nsq", "nonsquamous", "overall-survival", "histology",
    "In non-squamous lung cancer, the hazard ratio for death with atezolizumab versus docetaxel was 0.73 (95% CI 0.60 to 0.89)."],
  ["oak-never", "oak", "overall-survival", "uncertain",
    "Among people who never smoked, the hazard ratio for death with atezolizumab versus docetaxel was 0.71 (95% CI 0.47 to 1.08)."],
  ["oak-cns", "oak", "overall-survival", "cns",
    "Among people with treated central nervous system metastases, the hazard ratio for death with atezolizumab versus docetaxel was 0.54 (95% CI 0.31 to 0.94)."],
  ["oak-egfr", "oak", "overall-survival", "uncertain",
    "In EGFR mutation-positive disease, the hazard ratio for death with atezolizumab versus docetaxel was 1.24 (95% CI 0.71 to 2.18)."],
  ["oak-high-pfs", "oak", "progression-free-survival", "marker",
    "With high PD-L1 on tumour or immune cells, the hazard ratio for progression or death with atezolizumab versus docetaxel was 0.63 (95% CI 0.43 to 0.91)."],
  ["oak-modifier", "oak", "overall-survival", "interaction",
    "The OAK investigators reported that the survival benefit of atezolizumab versus docetaxel might vary with PD-L1 expression."],
  ["oak-pfs", "oak", "progression-free-survival", "progression",
    "Median progression-free survival was 2.8 months with atezolizumab and 4.0 months with docetaxel."],
  ["oak-low-median", "oak", "overall-survival", "marker",
    "With low or undetectable PD-L1 on both cell types, median survival was 12.6 months with atezolizumab and 8.9 months with docetaxel."],
  ["oak-high-median", "oak", "overall-survival", "marker",
    "With high PD-L1 on tumour or immune cells, median survival was 20.5 months with atezolizumab and 8.9 months with docetaxel."],
  ["oak-positive-median", "oak", "overall-survival", "positive",
    "In the PD-L1 positive population, median survival was 15.7 months with atezolizumab and 10.3 months with docetaxel."],
  ["oak-high-orr", "oak", "objective-response", "responseGroup",
    "With high PD-L1 on tumour or immune cells, 22 of 72 patients on atezolizumab and 7 of 65 on docetaxel had an objective response."],
  ["oak-low-orr", "oak", "objective-response", "responseGroup",
    "With low or undetectable PD-L1 on both cell types, 14 of 180 patients on atezolizumab and 21 of 199 on docetaxel had an objective response."],
  ["oak-positive-orr", "oak", "objective-response", "responseGroup",
    "In the PD-L1 positive population, 43 of 241 patients on atezolizumab and 36 of 222 on docetaxel had an objective response."],
  ["oak-orr", "oak", "objective-response", "response",
    "In the primary OAK population, 58 of 425 patients on atezolizumab and 57 of 425 on docetaxel had an objective response."],
  ["oak-cr", "oak", "complete-response", "response",
    "In the primary OAK population, 6 of 425 patients on atezolizumab and 1 of 425 on docetaxel had a complete response."],
  ["oak-serious", "oak", "adverse-event", "safety",
    "Serious adverse events occurred in 194 of 609 patients on atezolizumab and 181 of 578 on docetaxel."],
  ["oak-death", "oak", "adverse-event", "death",
    "Investigators attributed no deaths to atezolizumab and one death to docetaxel."],
  ["oak-any", "oak", "adverse-event", "safety",
    "Adverse events occurred in 573 of 609 patients on atezolizumab and 555 of 578 on docetaxel."],
  ["oak-related", "oak", "adverse-event", "attribution",
    "Investigators attributed side effects to treatment in 390 of 609 patients on atezolizumab and 496 of 578 on docetaxel."],
  ["oak-change", "oak", "adverse-event", "change",
    "Adverse events led to a dose change, delay or interruption in 152 of 609 patients on atezolizumab and 210 of 578 on docetaxel."],
];

export const pool195 = definePool({
  pool: 195, prefix: "p195-", results: batch, additions, designs, limits, readings, complete: true,
  rules: {
    kind: (r, c) => r.kind === "observed-proportion" && r.endpointType === "clinical" ? "rate" : DEFAULT_RULES.kind(r, c),
    inference: (r, c) => r.kind === "observed-proportion" ? "rate-description" : DEFAULT_RULES.inference(r, c),
    uncontrolled: {
      when: r => r.groupBasis === "single-group",
      note: "These figures describe nivolumab recipients alone. ",
    },
  },
});
