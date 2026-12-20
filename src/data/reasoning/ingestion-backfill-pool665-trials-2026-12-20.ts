import batch from "../paper-results-fulltext-pool665-trials-2026-12-20.json";
import { definePool } from "./ingestion-pool";

const chemotherapy = { kind: "strategy", id: "xelox-or-mfolfox6" } as const;
const hormones = { kind: "strategy", id: "androgen-deprivation" } as const;

export const pool665 = definePool({
  pool: 665, results: batch,
  additions: {
    "urothelial-treatment": { bindings: [], claims: [], defeaters: [], cohorts: [
      { id: "p665-saul", description: "SAUL after cisplatin or carboplatin", n: 969, trial: "saul", overlapsWith: ["p565-saul-eligible"] },
      { id: "p665-saul-3", description: "Bellmunt risk factors 0", n: 296, trial: "saul", containedIn: "p665-saul" },
      { id: "p665-saul-4", description: "Bellmunt risk factors 1", n: 383, trial: "saul", containedIn: "p665-saul" },
      { id: "p665-saul-5", description: "Bellmunt risk factors 2-3", n: 265, trial: "saul", containedIn: "p665-saul" },
      { id: "p665-saul-7", description: "Prior platinum Cisplatin-based", n: 581, trial: "saul", containedIn: "p665-saul" },
      { id: "p665-saul-8", description: "Prior platinum Carboplatin-based", n: 388, trial: "saul", containedIn: "p665-saul" },
      { id: "p665-saul-10", description: "Previous lines for advanced disease 0", n: 369, trial: "saul", containedIn: "p665-saul" },
      { id: "p665-saul-11", description: "Previous lines for advanced disease 1-3", n: 600, trial: "saul", containedIn: "p665-saul" },
      { id: "p665-saul-13", description: "PD-L1 immune cell score IC0-1", n: 647, trial: "saul", containedIn: "p665-saul" },
      { id: "p665-saul-14", description: "PD-L1 immune cell score IC2-3", n: 257, trial: "saul", containedIn: "p665-saul" },
      { id: "p665-saul-16", description: "Months since last chemotherapy 0-3", n: 353, trial: "saul", containedIn: "p665-saul" },
      { id: "p665-saul-17", description: "Months since last chemotherapy 3-6", n: 240, trial: "saul", containedIn: "p665-saul" },
      { id: "p665-saul-18", description: "Months since last chemotherapy 6-9", n: 172, trial: "saul", containedIn: "p665-saul" },
      { id: "p665-saul-19", description: "Months since last chemotherapy 9-12", n: 96, trial: "saul", containedIn: "p665-saul" },
      { id: "p665-saul-20", description: "Months since last chemotherapy >12", n: 108, trial: "saul", containedIn: "p665-saul" },
      { id: "p665-saul-22", description: "Perioperative chemotherapy No", n: 506, trial: "saul", containedIn: "p665-saul" },
      { id: "p665-saul-23", description: "Perioperative chemotherapy Yes", n: 463, trial: "saul", containedIn: "p665-saul" },
    ] },
    "metastatic-prostate": { bindings: [], claims: [], defeaters: [], cohorts: [
      { id: "p665-chaarted-older", description: "CHAARTED aged 70 or older", n: 177, trial: "chaarted", containedIn: "chaarted-itt" },
      { id: "p665-chaarted-younger", description: "CHAARTED under 70", n: 613, trial: "chaarted", containedIn: "chaarted-itt" },
    ] },
    "metastatic-colorectal": { bindings: [], claims: [], defeaters: [], cohorts: [
      { id: "p665-hlx-all", description: "HLX04 randomised", n: 677, trial: "hlx04-mcrc" },
      { id: "p665-hlx-ss", description: "HLX04 safety population", n: 676, trial: "hlx04-mcrc", containedIn: "p665-hlx-all" },
      { id: "p665-hlx-fas", description: "HLX04 full analysis", n: 675, trial: "hlx04-mcrc", containedIn: "p665-hlx-ss" },
      { id: "p665-hlx-pps", description: "HLX04 per protocol", n: 650, trial: "hlx04-mcrc", containedIn: "p665-hlx-fas" },
    ] },
    "cll-treatment": { bindings: [], claims: [], defeaters: [], cohorts: [
      { id: "p665-irr", description: "iLLUMINATE with cytokine measurements", n: 183, trial: "illuminate", containedIn: "p627-illuminate-itt" },
    ] },
  },
  designs: {
    saul: { slice: "urothelial-treatment", population: { cancer: "urothelial" }, intervention: ["atezolizumab"], comparator: [], comparatorKind: "none" },
    age: { slice: "metastatic-prostate", population: { cancer: "prostate", prostateDiseaseState: ["mhspc"] }, intervention: ["docetaxel", hormones], comparator: [hormones] },
    crc: { slice: "metastatic-colorectal", population: { cancer: "colorectal", phase: ["metastatic-first-line"] }, intervention: [{ kind: "strategy", id: "hlx04" }, chemotherapy], comparator: ["bevacizumab", chemotherapy] },
    irr: { slice: "cll-treatment", population: { cancer: "cll", cllLine: ["first-line"] }, intervention: ["ibrutinib", "obinutuzumab"], comparator: ["chlorambucil", "obinutuzumab"] },
  },
  limits: {
    saul: "This post hoc analysis included non-urothelial urinary tract cancers and only patients previously given cisplatin or carboplatin.",
    age: "These age groups were analysed post hoc. The overall interaction test did not establish that the treatment effect differed by age.",
    crc: "Equivalence was assessed for this time point in the full analysis set, which excluded two participants assigned to the biosimilar.",
    safety: "These figures describe treated patients. Drug reactions include events whose relationship to the study drug was unknown.",
    irr: "Only people with cytokine measurements were included. This covers the first infusion in chronic lymphocytic leukaemia or small lymphocytic lymphoma.",
  },
  rules: {
    kind: (r) => r.endpointType === "safety" ? "safety" : "rate",
    inference: (r) => r.cohort === "p665-saul" ? "single-arm" : r.endpointType === "safety" ? "rate-description" : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
    uncontrolled: { when: r => r.cohort === "p665-saul", note: "SAUL had no control arm." },
  },
  readings: [
    ["33984672-os", "saul", "overall-survival", "saul", "In SAUL, median survival from starting atezolizumab after platinum for advanced urinary tract cancer was 8.6 months (95% confidence interval 7.6 to 9.7)."],
    ["33984672-pfs", "saul", "progression-free-survival", "saul", "In SAUL, median progression-free survival on atezolizumab after platinum for advanced urinary tract cancer was 2.2 months (95% confidence interval 2.1 to 2.4)."],
    ["33984672-orr", "saul", "objective-response", "saul", "In SAUL, 13.3% of 969 patients with advanced urinary tract cancer had an objective response to atezolizumab after platinum."],
    ["34007017-os-older", "age", "overall-survival", "age", "In the older CHAARTED group with metastatic hormone-sensitive prostate cancer, the hazard ratio for death with docetaxel plus hormone therapy versus hormone therapy alone was 0.45 (95% confidence interval 0.25 to 0.80)."],
    ["34007017-os-younger", "age", "overall-survival", "age", "In the younger CHAARTED group with metastatic hormone-sensitive prostate cancer, the hazard ratio for death with docetaxel plus hormone therapy versus hormone therapy alone was 0.71 (95% confidence interval 0.53 to 0.95)."],
    ["34014555-pfs-fas", "crc", "progression-free-survival", "crc", "In Qin’s first-line colorectal cancer trial, 675 of 677 randomised patients entered the main analysis. At 36 weeks, 46.4% receiving HLX04 and 50.7% receiving reference bevacizumab with chemotherapy were alive without progression. The difference was -4.2 percentage points (90% confidence interval -10.6 to 2.1)."],
    ["34018029-irr", "irr", "adverse-event", "irr", "In the iLLUMINATE blood sample group with untreated chronic lymphocytic leukaemia or small lymphocytic lymphoma, reactions on the day of the first obinutuzumab infusion affected 15 of 95 people given ibrutinib and 45 of 88 given chlorambucil."],
    ["34014555-t4-3", "crc", "adverse-event", "safety", "In Qin’s first-line trial for recurrent or metastatic colorectal cancer, 336 of 339 people on HLX04 and 334 of 337 on reference bevacizumab with chemotherapy had at least one treatment-emergent adverse event."],
    ["34014555-t4-4", "crc", "adverse-event", "safety", "In Qin’s first-line trial for recurrent or metastatic colorectal cancer, 222 of 339 people on HLX04 and 238 of 337 on reference bevacizumab with chemotherapy had at least one grade 3 or higher treatment-emergent adverse event."],
    ["34014555-t4-5", "crc", "adverse-event", "safety", "In Qin’s first-line trial for recurrent or metastatic colorectal cancer, 104 of 339 people on HLX04 and 91 of 337 on reference bevacizumab with chemotherapy had at least one serious treatment-emergent adverse event."],
    ["34014555-t4-6", "crc", "adverse-event", "safety", "In Qin’s first-line trial for recurrent or metastatic colorectal cancer, 11 of 339 people on HLX04 and 9 of 337 on reference bevacizumab with chemotherapy had at least one treatment-emergent adverse event leading to death."],
    ["34014555-t4-7", "crc", "adverse-event", "safety", "In Qin’s first-line trial for recurrent or metastatic colorectal cancer, 47 of 339 people on HLX04 and 54 of 337 on reference bevacizumab with chemotherapy had at least one treatment-emergent adverse event leading to treatment discontinuation."],
    ["34014555-t4-8", "crc", "adverse-event", "safety", "In Qin’s first-line trial for recurrent or metastatic colorectal cancer, 2 of 339 people on HLX04 and 0 of 337 on reference bevacizumab with chemotherapy had at least one treatment-emergent adverse event leading to dose adjustment."],
    ["34014555-t4-9", "crc", "adverse-event", "safety", "In Qin’s first-line trial for recurrent or metastatic colorectal cancer, 270 of 339 people on HLX04 and 280 of 337 on reference bevacizumab with chemotherapy had at least one adverse event classified as an adverse drug reaction."],
    ["34014555-t4-10", "crc", "adverse-event", "safety", "In Qin’s first-line trial for recurrent or metastatic colorectal cancer, 96 of 339 people on HLX04 and 124 of 337 on reference bevacizumab with chemotherapy had at least one grade 3 or higher adverse event classified as an adverse drug reaction."],
    ["34014555-t4-11", "crc", "adverse-event", "safety", "In Qin’s first-line trial for recurrent or metastatic colorectal cancer, 43 of 339 people on HLX04 and 38 of 337 on reference bevacizumab with chemotherapy had at least one serious adverse event classified as an adverse drug reaction."],
    ["34014555-t4-12", "crc", "adverse-event", "safety", "In Qin’s first-line trial for recurrent or metastatic colorectal cancer, 6 of 339 people on HLX04 and 3 of 337 on reference bevacizumab with chemotherapy had at least one adverse event classified as an adverse drug reaction leading to death."],
    ["34014555-t4-13", "crc", "adverse-event", "safety", "In Qin’s first-line trial for recurrent or metastatic colorectal cancer, 24 of 339 people on HLX04 and 34 of 337 on reference bevacizumab with chemotherapy had at least one adverse event classified as an adverse drug reaction leading to treatment discontinuation."],
    ["34014555-t4-14", "crc", "adverse-event", "safety", "In Qin’s first-line trial for recurrent or metastatic colorectal cancer, 209 of 339 people on HLX04 and 221 of 337 on reference bevacizumab with chemotherapy had at least one adverse event of special interest."],
    ["34014555-neutrophils", "crc", "adverse-event", "safety", "In Qin’s first-line chemotherapy trial for recurrent or metastatic colorectal cancer, grade 3 or higher decreases in neutrophil count affected 20.6% of 339 patients on HLX04 and 20.2% of 337 on reference bevacizumab."],
    ["34014555-platelets", "crc", "adverse-event", "safety", "In Qin’s first-line chemotherapy trial for recurrent or metastatic colorectal cancer, grade 3 or higher decreases in platelet count affected 10.3% of 339 patients on HLX04 and 10.1% of 337 on reference bevacizumab."],
    ["34014555-hypertension", "crc", "adverse-event", "safety", "In Qin’s first-line chemotherapy trial for recurrent or metastatic colorectal cancer, grade 3 or higher hypertension affected 7.4% of 339 patients on HLX04 and 12.5% of 337 on reference bevacizumab."],
  ],
});
