import batch from "../paper-results-fulltext-pool527-trials-2026-12-18.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { DEFAULT_RULES, definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const backbone = ["bevacizumab", "paclitaxel", { kind: "strategy", id: "cisplatin-or-carboplatin" }] as const;
const designs = {
  switchArm: {
    slice: "waldenstrom-treatment", population: { cancer: "waldenstrom" },
    intervention: ["zanubrutinib"], comparator: [], comparatorKind: "none", regimen: "Switch from ibrutinib to zanubrutinib",
  },
  japan: {
    slice: "gynae-endometrial-cervical", population: { cancer: "cervical", phase: ["metastatic-first-line"] },
    intervention: ["atezolizumab", ...backbone], comparator: backbone, comparatorKind: "active",
  },
  sunrise: {
    slice: "metastatic-colorectal", population: { cancer: "colorectal", clinicalStage: ["IV"], phase: ["metastatic-later-line"] },
    intervention: ["sunitinib"], comparator: ["trifluridine-tipiracil"], comparatorKind: "active", regimen: "High-dose sunitinib every two weeks versus trifluridine and tipiracil",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  switchGroup: "This unplanned extension selected people whose cancer had not progressed on ibrutinib. Follow-up was short and earlier symptoms could go unrecorded if they did not worsen.",
  exploratory: "The Japanese subgroup was small. The researchers treated these comparisons as exploratory and could not establish a benefit in Japan alone.",
  interim: "The survival analysis was interim and the Japanese subgroup was too small to establish a survival benefit on its own.",
  adjusted: "The interim analysis used a model to account for later immunotherapy. Its assumptions and the small Japanese sample limit the comparison.",
  histology: "The exploratory analysis split a small Japanese sample by tumour type. The study does not establish a difference in treatment effect between types.",
  safety: "These observations come from a small Japanese subgroup. The reporting windows for serious events differed between groups.",
  earlyStop: "The trial stopped early because of toxicity. The team changed allocation after finding an imbalance and analysed only people who completed at least two weeks of therapy.",
  qol: "The trial stopped early. The model included people with a baseline questionnaire and made assumptions about missing scores after people left the trial.",
};

// A claim has a single situation, whereas these bindings span multiple cancers.
// Use the cancers represented in each escalation group (Table 2) and flag the
// gap explicitly for the small-cell lung cancer slice.
const common = ["sclc", "sarcoma"];
const twice = [...common, "mesothelioma", "pancreatic", "glioblastoma"];
const populations = {
  l: [...twice, "endometrial", "colorectal", "ovarian"],
  "l-rd": [...common, "endometrial", "pancreatic", "glioblastoma", "ovarian"],
  i: [...twice, "gastric", "neuroendocrine"],
  "i-rd": [...common, "mesothelioma"],
  once: [...common, "endometrial"],
};

const escalation = [
  ["40963055-dlt-3", "adverse-event", "l", "In Falcón’s study of advanced solid tumours, 1 of 6 evaluable patients had dose-limiting toxicity with lurbinectedin 1.0 mg/m² and irinotecan 75 mg/m² twice per cycle without preventive growth factor."],
  ["40963055-dlt-4", "adverse-event", "l", "In Falcón’s study of advanced solid tumours, 1 of 3 evaluable patients had dose-limiting toxicity with lurbinectedin 1.5 mg/m² and irinotecan 75 mg/m² twice per cycle without preventive growth factor."],
  ["40963055-dlt-5", "adverse-event", "l", "In Falcón’s study of advanced solid tumours, 4 of 11 evaluable patients had dose-limiting toxicity at the maximum tolerated dose of lurbinectedin 2.0 mg/m² and irinotecan 75 mg/m² twice per cycle without preventive growth factor."],
  ["40963055-dlt-8", "adverse-event", "l-rd", "In Falcón’s study of advanced solid tumours, 3 of 10 evaluable patients had dose-limiting toxicity at the recommended dose of lurbinectedin 2.0 mg/m² and irinotecan 75 mg/m² twice per cycle with preventive growth factor."],
  ["40963055-dlt-11", "adverse-event", "l", "In Falcón’s study of advanced solid tumours, 2 of 2 evaluable patients had dose-limiting toxicity at the maximum tolerated dose of lurbinectedin 2.4 mg/m² and irinotecan 75 mg/m² twice per cycle with preventive growth factor."],
  ["40963055-dlt-13", "adverse-event", "i", "In Falcón’s study of advanced solid tumours, 2 of 9 evaluable patients had dose-limiting toxicity with lurbinectedin 3.0 mg/m² and irinotecan 15 mg/m² twice per cycle without preventive growth factor."],
  ["40963055-dlt-15", "adverse-event", "i", "In Falcón’s study of advanced solid tumours, 1 of 6 evaluable patients had dose-limiting toxicity with lurbinectedin 3.0 mg/m² and irinotecan 30 mg/m² twice per cycle with preventive growth factor."],
  ["40963055-dlt-17", "adverse-event", "i", "In Falcón’s study of advanced solid tumours, 1 of 6 evaluable patients had dose-limiting toxicity at the recommended dose of lurbinectedin 3.0 mg/m² and irinotecan 40 mg/m² twice per cycle with preventive growth factor."],
  ["40963055-dlt-19", "adverse-event", "i", "In Falcón’s study of advanced solid tumours, 2 of 3 evaluable patients had dose-limiting toxicity at the maximum tolerated dose of lurbinectedin 3.0 mg/m² and irinotecan 50 mg/m² twice per cycle with preventive growth factor."],
  ["40963055-dlt-21", "adverse-event", "once", "In Falcón’s study of advanced solid tumours, 2 of 3 evaluable patients had dose-limiting toxicity at the maximum tolerated dose of lurbinectedin 2.6 mg/m² and irinotecan 50 mg/m² once per cycle without preventive growth factor."],
  ["40963055-dlt-23", "adverse-event", "once", "In Falcón’s study of advanced solid tumours, 1 of 5 evaluable patients had dose-limiting toxicity with lurbinectedin 2.6 mg/m² and irinotecan 50 mg/m² once per cycle with preventive growth factor."],
  ["40963055-dlt-25", "adverse-event", "once", "In Falcón’s study of advanced solid tumours, 2 of 9 evaluable patients had dose-limiting toxicity at the maximum tolerated dose of lurbinectedin 2.6 mg/m² and irinotecan 60 mg/m² once per cycle with preventive growth factor."],
  ["40963055-l-rd-9", "objective-response", "l-rd", "In Falcón’s study of lurbinectedin and irinotecan for advanced solid tumours, the objective response rate was 30.8% among 13 people at the recommended dose during lurbinectedin escalation (95% confidence interval 9.1 to 61.4%)."],
  ["40963055-l-rd-stop", "treatment-discontinuation", "l-rd", "In Falcón’s study of lurbinectedin and irinotecan for advanced solid tumours, 1 of 13 people at the recommended dose during lurbinectedin escalation stopped because of treatment-related adverse events."],
  ["40963055-l-9", "objective-response", "l", "In Falcón’s study of lurbinectedin and irinotecan for advanced solid tumours, the objective response rate was 12.8% among 39 people across doses in the lurbinectedin escalation group (95% confidence interval 4.3 to 27.4%)."],
  ["40963055-l-stop", "treatment-discontinuation", "l", "In Falcón’s study of lurbinectedin and irinotecan for advanced solid tumours, 2 of 39 people across doses in the lurbinectedin escalation group stopped because of treatment-related adverse events."],
  ["40963055-i-rd-9", "objective-response", "i-rd", "In Falcón’s study of lurbinectedin and irinotecan for advanced solid tumours, the objective response rate was 16.7% among 6 people at the recommended dose during twice per cycle irinotecan escalation (95% confidence interval 0.4 to 64.1%)."],
  ["40963055-i-9", "objective-response", "i", "In Falcón’s study of lurbinectedin and irinotecan for advanced solid tumours, the objective response rate was 7.7% among 26 people across doses of irinotecan given twice per cycle (95% confidence interval 0.9 to 25.1%)."],
  ["40963055-once-9", "objective-response", "once", "In Falcón’s study of lurbinectedin and irinotecan for advanced solid tumours, the objective response rate was 33.3% among 18 people across doses of irinotecan given once per cycle (95% confidence interval 13.3 to 59%)."],
  ["40963055-once-stop", "treatment-discontinuation", "once", "In Falcón’s study of lurbinectedin and irinotecan for advanced solid tumours, 4 of 18 people across doses of irinotecan given once per cycle stopped because of treatment-related adverse events."],
  ["40963055-fatal", "adverse-event", "once", "In Falcón’s study of lurbinectedin and irinotecan for advanced solid tumours, 11% of the 18 people receiving irinotecan once per cycle died from treatment-related events according to the Results section."],
  ["40963055-l-rd-neutropenia", "adverse-event", "l-rd", "In Falcón’s study of lurbinectedin and irinotecan for advanced solid tumours, 5 of 13 people at the recommended dose during lurbinectedin escalation developed grade 3 or higher neutropenia."],
  ["40963055-i-rd-neutropenia", "adverse-event", "i-rd", "In Falcón’s study of lurbinectedin and irinotecan for advanced solid tumours, 3 of 6 people at the recommended dose during twice per cycle irinotecan escalation developed grade 3 or higher neutropenia."],
  ["40963055-once-neutropenia", "adverse-event", "once", "In Falcón’s study of lurbinectedin and irinotecan for advanced solid tumours, 11 of 18 people across doses of irinotecan given once per cycle developed grade 3 or higher neutropenia."],
] as const;
const combination = ["lurbinectedin", "irinotecan"];
const mixed: SliceAddition = {
  cohorts: [
    { id: "p527-escalation", trial: "lurbinectedin-irinotecan", n: 83, description: "Treated in dose escalation across solid tumour types" },
    { id: "p527-l", n: 39, containedIn: "p527-escalation", description: "Increasing lurbinectedin with fixed irinotecan" },
    { id: "p527-i", n: 26, containedIn: "p527-escalation", description: "Increasing irinotecan twice per cycle" },
    { id: "p527-once", n: 18, containedIn: "p527-escalation", description: "Increasing irinotecan once per cycle" },
    { id: "p527-l-rd", n: 13, containedIn: "p527-l", description: "Recommended dose in lurbinectedin escalation" },
    { id: "p527-i-rd", n: 6, containedIn: "p527-i", description: "Recommended dose in twice per cycle irinotecan escalation, also evaluated for dose-limiting toxicity" },
    { id: "p527-dlt-3", n: 6, containedIn: "p527-l", description: "Lurbinectedin 1.0 mg/m² and irinotecan 75 mg/m² twice per cycle without preventive growth factor (dose level)" },
    { id: "p527-dlt-4", n: 3, containedIn: "p527-l", description: "Lurbinectedin 1.5 mg/m² and irinotecan 75 mg/m² twice per cycle without preventive growth factor (dose level)" },
    { id: "p527-dlt-5", n: 11, containedIn: "p527-l", description: "Lurbinectedin 2.0 mg/m² and irinotecan 75 mg/m² twice per cycle without preventive growth factor (maximum tolerated dose)" },
    { id: "p527-dlt-8", n: 10, containedIn: "p527-l-rd", description: "Lurbinectedin 2.0 mg/m² and irinotecan 75 mg/m² twice per cycle with preventive growth factor (recommended dose)" },
    { id: "p527-dlt-11", n: 2, containedIn: "p527-l", description: "Lurbinectedin 2.4 mg/m² and irinotecan 75 mg/m² twice per cycle with preventive growth factor (maximum tolerated dose)" },
    { id: "p527-dlt-13", n: 9, containedIn: "p527-i", description: "Lurbinectedin 3.0 mg/m² and irinotecan 15 mg/m² twice per cycle without preventive growth factor (dose level)" },
    { id: "p527-dlt-15", n: 6, containedIn: "p527-i", description: "Lurbinectedin 3.0 mg/m² and irinotecan 30 mg/m² twice per cycle with preventive growth factor (dose level)" },
    { id: "p527-dlt-19", n: 3, containedIn: "p527-i", description: "Lurbinectedin 3.0 mg/m² and irinotecan 50 mg/m² twice per cycle with preventive growth factor (maximum tolerated dose)" },
    { id: "p527-dlt-21", n: 3, containedIn: "p527-once", description: "Lurbinectedin 2.6 mg/m² and irinotecan 50 mg/m² once per cycle without preventive growth factor (maximum tolerated dose)" },
    { id: "p527-dlt-23", n: 5, containedIn: "p527-once", description: "Lurbinectedin 2.6 mg/m² and irinotecan 50 mg/m² once per cycle with preventive growth factor (dose level)" },
    { id: "p527-dlt-25", n: 9, containedIn: "p527-once", description: "Lurbinectedin 2.6 mg/m² and irinotecan 60 mg/m² once per cycle with preventive growth factor (maximum tolerated dose)" },
  ],
  bindings: escalation.map(([result, endpoint, key]) => ({
    result, endpoint, population: populations[key].map(cancer => ({ cancer })),
    intervention: combination, comparator: [], comparatorKind: "none",
  })),
  claims: escalation.map(([result, endpoint, , statement]) => ({
    id: result + "-claim", statement, kind: endpoint === "objective-response" ? "rate" : "safety",
    situation: { cancer: "sclc" }, intervention: combination, comparator: [], outcome: { endpoint },
    evidence: [{ result, direction: "supports", inference: "rate-description", applicability: {
      cancer: "The dose escalation included several solid tumours. This figure cannot give a rate specific to small-cell lung cancer.",
    } }],
  })),
  defeaters: escalation.map(([result]) => ({
    id: result + "-no-control", target: { claim: result + "-claim" }, basis: { result },
    kind: "undercutting", status: "open",
    statement: result === "40963055-fatal"
      ? "There was no control group. The abstract contradicts the deaths reported in Results and the Discussion gives a different denominator."
      : "This small dose escalation study had no control group. People treated at the recommended doses also count towards the totals across doses.",
  })),
};

const additions = {
  "sclc-treatment": mixed,
  "waldenstrom-treatment": {
    cohorts: [
      { id: "p527-switch", n: 47, trial: "nct04170283", containedIn: "wm-aspen-treated", description: "Ibrutinib recipients who switched to zanubrutinib in the extension" },
      { id: "p527-response", n: 46, containedIn: "p527-switch", description: "Switch recipients with a response assessment" },
      { id: "p527-prior", n: 30, containedIn: "p527-switch", description: "People who previously interrupted or reduced ibrutinib" },
    ], bindings: [], claims: [], defeaters: [],
  },
  "gynae-endometrial-cervical": {
    cohorts: [
      { id: "p527-japan", n: 56, trial: "beatcc", description: "Japanese participants randomised in BEATcc" },
      { id: "p527-responders", containedIn: "p527-japan", description: "Japanese participants with a response" },
      { id: "p527-squamous", containedIn: "p527-japan", description: "Japanese participants with squamous cell carcinoma" },
      { id: "p527-adenocarcinoma", containedIn: "p527-japan", description: "Japanese adenocarcinoma stratum. Stratification included adenosquamous cancers." },
    ], bindings: [], claims: [], defeaters: [],
  },
  "metastatic-colorectal": {
    cohorts: [
      { id: "p527-included", n: 70, trial: "sunrise-crc", description: "People included in SUNRISE-CRC" },
      { id: "p527-sunrise", n: 63, containedIn: "p527-included", description: "Evaluable after at least two weeks on treatment" },
      { id: "p527-qol", n: 60, containedIn: "p527-sunrise", description: "Participants who completed the baseline questionnaire" },
    ], bindings: [], claims: [], defeaters: [],
  },
} satisfies SliceAdditions;

export const pool527 = definePool({
  pool: 527, results: batch, designs, additions, limits,
  rules: {
    kind: (r, c) => c.limit === limits.adjusted ? "rate" : DEFAULT_RULES.kind(r, c),
    inference: (r, c) => c.limit === limits.adjusted ? "rate-description" : DEFAULT_RULES.inference(r, c),
    uncontrolled: { when: (_, c) => c.design.comparatorKind === "none", note: "There was no group that continued ibrutinib for comparison." },
  },
  readings: [
    ["40924923-extension-3", "switchArm", "adverse-event", "switchGroup", "Among people with Waldenström macroglobulinaemia who switched from ibrutinib to zanubrutinib after ASPEN, 38 of 47 had an adverse event."],
    ["40924923-extension-4", "switchArm", "adverse-event", "switchGroup", "Among people with Waldenström macroglobulinaemia who switched from ibrutinib to zanubrutinib after ASPEN, 17 of 47 had an event linked to treatment."],
    ["40924923-extension-5", "switchArm", "adverse-event", "switchGroup", "Among people with Waldenström macroglobulinaemia who switched from ibrutinib to zanubrutinib after ASPEN, 6 of 47 had a serious adverse event."],
    ["40924923-extension-6", "switchArm", "adverse-event", "switchGroup", "Among people with Waldenström macroglobulinaemia who switched from ibrutinib to zanubrutinib after ASPEN, none of 47 had a serious event linked to treatment."],
    ["40924923-extension-7", "switchArm", "treatment-discontinuation", "switchGroup", "Among people with Waldenström macroglobulinaemia who switched from ibrutinib to zanubrutinib after ASPEN, 2 of 47 stopped zanubrutinib because of an adverse event."],
    ["40924923-extension-8", "switchArm", "adverse-event", "switchGroup", "Among people with Waldenström macroglobulinaemia who switched from ibrutinib to zanubrutinib after ASPEN, none of 47 reduced the dose because of an adverse event."],
    ["40924923-extension-9", "switchArm", "adverse-event", "switchGroup", "Among people with Waldenström macroglobulinaemia who switched from ibrutinib to zanubrutinib after ASPEN, 11 of 47 paused treatment because of an adverse event."],
    ["40924923-extension-10", "switchArm", "adverse-event", "switchGroup", "Among people with Waldenström macroglobulinaemia who switched from ibrutinib to zanubrutinib after ASPEN, 2 of 47 had a fatal event during follow-up."],
    ["40924923-severe", "switchArm", "adverse-event", "switchGroup", "Among people with Waldenström macroglobulinaemia who switched from ibrutinib to zanubrutinib after ASPEN, 11 of 47 had a grade 3 or higher adverse event."],
    ["40968753-pfs-median", "japan", "progression-free-survival", "exploratory", "In the Japanese BEATcc group with advanced cervical cancer receiving first-line bevacizumab and chemotherapy with or without atezolizumab, median progression-free survival was 15.8 months (95% confidence interval 10.4 to 26.1) and 11.1 months (95% confidence interval 8.4 to 16.5), respectively."],
    ["40968753-os-median", "japan", "overall-survival", "interim", "In the Japanese BEATcc group with advanced cervical cancer receiving first-line bevacizumab and chemotherapy with or without atezolizumab, median overall survival was 34.1 months (95% confidence interval 23.2 to 38.6) and 31.6 months (95% confidence interval 16.4 to 36.5), respectively."],
    ["40968753-pfs-events", "japan", "progression-free-survival", "exploratory", "In the Japanese BEATcc group with advanced cervical cancer receiving first-line bevacizumab and chemotherapy with or without atezolizumab, 21 of 30 and 23 of 26 people, respectively, had progression or died."],
    ["40968753-hr-2", "japan", "progression-free-survival", "exploratory", "In the Japanese BEATcc group with advanced cervical cancer receiving first-line bevacizumab and chemotherapy with or without atezolizumab, the hazard ratio for progression or death was 0.51 (95% confidence interval 0.26 to 1.01), which crosses no effect."],
    ["40968753-hr-3", "japan", "progression-free-survival", "exploratory", "In the Japanese BEATcc group with advanced cervical cancer receiving first-line bevacizumab and chemotherapy with or without atezolizumab, without stratification, the hazard ratio for progression or death was 0.59 (95% confidence interval 0.33 to 1.07), which crosses no effect."],
    ["40968753-hr-4", "japan", "progression-free-survival", "exploratory", "In the Japanese BEATcc group with advanced cervical cancer receiving first-line bevacizumab and chemotherapy with or without atezolizumab, after censoring events following multiple missed visits, the hazard ratio for progression or death was 0.52 (95% confidence interval 0.25 to 1.06), which crosses no effect."],
    ["40968753-hr-5", "japan", "progression-free-survival", "exploratory", "In the Japanese BEATcc group with advanced cervical cancer receiving first-line bevacizumab and chemotherapy with or without atezolizumab, after censoring before new treatment without progression, the hazard ratio for progression or death was 0.53 (95% confidence interval 0.25 to 1.12), which crosses no effect."],
    ["40968753-hr-6", "japan", "overall-survival", "interim", "In the Japanese BEATcc group with advanced cervical cancer receiving first-line bevacizumab and chemotherapy with or without atezolizumab, the hazard ratio for death was 0.53 (95% confidence interval 0.23 to 1.21), which crosses no effect."],
    ["40968753-hr-7", "japan", "overall-survival", "interim", "In the Japanese BEATcc group with advanced cervical cancer receiving first-line bevacizumab and chemotherapy with or without atezolizumab, without stratification, the hazard ratio for death was 0.64 (95% confidence interval 0.31 to 1.3), which crosses no effect."],
    ["40968753-hr-8", "japan", "overall-survival", "adjusted", "In the Japanese BEATcc group with advanced cervical cancer receiving first-line bevacizumab and chemotherapy with or without atezolizumab, after adjustment for later checkpoint treatment, the hazard ratio for death was 0.53 (95% confidence interval 0.23 to 1.21), which crosses no effect."],
    ["40968753-pfs-1", "japan", "progression-free-survival", "exploratory", "In the Japanese BEATcc group with advanced cervical cancer receiving first-line bevacizumab and chemotherapy with or without atezolizumab, 1-year progression-free survival was 68.7% and 46.2%, respectively, in groups of 30 and 26."],
    ["40968753-pfs-2", "japan", "progression-free-survival", "exploratory", "In the Japanese BEATcc group with advanced cervical cancer receiving first-line bevacizumab and chemotherapy with or without atezolizumab, 2-year progression-free survival was 35.4% and 23.1%, respectively, in groups of 30 and 26."],
    ["40968753-os-2", "japan", "overall-survival", "interim", "In the Japanese BEATcc group with advanced cervical cancer receiving first-line bevacizumab and chemotherapy with or without atezolizumab, 2-year overall survival was 69.2% and 57.7%, respectively, in groups of 30 and 26."],
    ["40968753-os-3", "japan", "overall-survival", "interim", "In the Japanese BEATcc group with advanced cervical cancer receiving first-line bevacizumab and chemotherapy with or without atezolizumab, 3-year overall survival was 45.5% and 29.3%, respectively, in groups of 30 and 26."],
    ["40968753-squamous-pfs", "japan", "progression-free-survival", "histology", "In the Japanese BEATcc group with advanced cervical cancer receiving first-line bevacizumab and chemotherapy with or without atezolizumab, among those with squamous cell carcinoma, the hazard ratio for progression or death was 0.5 (95% confidence interval 0.24 to 1.03), which crosses no effect."],
    ["40968753-squamous-os", "japan", "overall-survival", "histology", "In the Japanese BEATcc group with advanced cervical cancer receiving first-line bevacizumab and chemotherapy with or without atezolizumab, among those with squamous cell carcinoma, the hazard ratio for death was 0.84 (95% confidence interval 0.35 to 2), which crosses no effect."],
    ["40968753-adenocarcinoma-pfs", "japan", "progression-free-survival", "histology", "In the Japanese BEATcc group with advanced cervical cancer receiving first-line bevacizumab and chemotherapy with or without atezolizumab, among those with adenocarcinoma, the hazard ratio for progression or death was 1.46 (95% confidence interval 0.47 to 4.6), which crosses no effect."],
    ["40968753-adenocarcinoma-os", "japan", "overall-survival", "histology", "In the Japanese BEATcc group with advanced cervical cancer receiving first-line bevacizumab and chemotherapy with or without atezolizumab, among those with adenocarcinoma, the hazard ratio for death was 0.4 (95% confidence interval 0.1 to 1.58), which crosses no effect."],
    ["40968753-orr", "japan", "objective-response", "exploratory", "In the Japanese BEATcc group with advanced cervical cancer receiving first-line bevacizumab and chemotherapy with or without atezolizumab, objective response rates were 86.7% and 84.6%, respectively, in groups of 30 and 26."],
    ["40968753-complete", "japan", "complete-response", "exploratory", "In the Japanese BEATcc group with advanced cervical cancer receiving first-line bevacizumab and chemotherapy with or without atezolizumab, complete response rates were 23.3% and 26.9%, respectively, in groups of 30 and 26."],
    ["40968753-severe", "japan", "adverse-event", "safety", "In the Japanese BEATcc group with advanced cervical cancer receiving first-line bevacizumab and chemotherapy with or without atezolizumab, 24 of 30 and 23 of 26 people, respectively, had an adverse event of grade 3 or higher."],
    ["40968753-stop", "japan", "treatment-discontinuation", "safety", "In the Japanese BEATcc group with advanced cervical cancer receiving first-line bevacizumab and chemotherapy with or without atezolizumab, 9 of 30 and 4 of 26 people, respectively, stopped treatment because of adverse events."],
    ["40968753-fatal", "japan", "adverse-event", "safety", "In the Japanese BEATcc group with advanced cervical cancer receiving first-line bevacizumab and chemotherapy with or without atezolizumab, no deaths were attributed to adverse events among 30 and 26 participants, respectively."],
    ["40973474-pfs-median", "sunrise", "progression-free-survival", "earlyStop", "In SUNRISE-CRC for previously treated metastatic colorectal cancer, with high-dose intermittent sunitinib versus trifluridine and tipiracil, median progression-free survival was 2.8 months (95% confidence interval 0.9 to 4.7) and 1.9 months (95% confidence interval 1.6 to 2.3), respectively."],
    ["40973474-pfs-hr", "sunrise", "progression-free-survival", "earlyStop", "In SUNRISE-CRC for previously treated metastatic colorectal cancer, with high-dose intermittent sunitinib versus trifluridine and tipiracil, the hazard ratio for progression or death was 1.22 (95% confidence interval 0.73 to 2.04), which crosses no effect."],
    ["40973474-os-median", "sunrise", "overall-survival", "earlyStop", "In SUNRISE-CRC for previously treated metastatic colorectal cancer, with high-dose intermittent sunitinib versus trifluridine and tipiracil, median overall survival was 4.7 months (95% confidence interval 3.6 to 5.8) and 6.3 months (95% confidence interval 3.5 to 9), respectively."],
    ["40973474-os-hr", "sunrise", "overall-survival", "earlyStop", "In SUNRISE-CRC for previously treated metastatic colorectal cancer, with high-dose intermittent sunitinib versus trifluridine and tipiracil, the hazard ratio for death was 1.63 (95% confidence interval 0.96 to 2.77), which crosses no effect."],
    ["40973474-any", "sunrise", "adverse-event", "earlyStop", "In SUNRISE-CRC for previously treated metastatic colorectal cancer, with high-dose intermittent sunitinib versus trifluridine and tipiracil, 29 of 29 and 30 of 34 people, respectively, had a treatment-related adverse event."],
    ["40973474-severe", "sunrise", "adverse-event", "earlyStop", "In SUNRISE-CRC for previously treated metastatic colorectal cancer, with high-dose intermittent sunitinib versus trifluridine and tipiracil, 18 of 29 and 11 of 34 people, respectively, had a treatment-related adverse event of grade 3 or higher."],
    ["40973474-reduction", "sunrise", "adverse-event", "earlyStop", "In SUNRISE-CRC for previously treated metastatic colorectal cancer, with high-dose intermittent sunitinib versus trifluridine and tipiracil, 5 of 29 and 13 of 34 people, respectively, needed a dose reduction because of side effects."],
    ["40973474-serious", "sunrise", "adverse-event", "earlyStop", "In SUNRISE-CRC for previously treated metastatic colorectal cancer, with high-dose intermittent sunitinib versus trifluridine and tipiracil, 52% of 29 and 15% of 34 people, respectively, had a serious adverse event."],
    ["40973474-stop", "sunrise", "treatment-discontinuation", "earlyStop", "In SUNRISE-CRC for previously treated metastatic colorectal cancer, with high-dose intermittent sunitinib versus trifluridine and tipiracil, 14% of 29 and 6% of 34 people, respectively, left the trial because of toxicity."],
    ["40973474-qol-8", "sunrise", "quality-of-life", "qol", "In SUNRISE-CRC for previously treated metastatic colorectal cancer, with high-dose intermittent sunitinib versus trifluridine and tipiracil, the difference in quality of life scores at week 8 was -5.3 points (95% confidence interval -11.7 to 1)."],
    ["40973474-qol-16", "sunrise", "quality-of-life", "qol", "In SUNRISE-CRC for previously treated metastatic colorectal cancer, with high-dose intermittent sunitinib versus trifluridine and tipiracil, the difference in quality of life scores at week 16 was -14.2 points (95% confidence interval -23.7 to -4.6)."],
  ],
});
