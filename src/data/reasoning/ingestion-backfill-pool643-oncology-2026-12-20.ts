import batch from "../paper-results-fulltext-pool643-oncology-2026-12-20.json";
import { definePool } from "./ingestion-pool";

export const pool643 = definePool({
  pool: 643, results: batch,
  additions: {
    "colon-adjuvant": { cohorts: [
      {id: "p643-35772045", trial: "kcsg-co09-07", n: 1788, description: "KCSG CO09-07 intention-to-treat population after colon cancer surgery"},
      {id: "p643-capox", trial: "kcsg-co09-07", n: 551, containedIn: "p643-35772045", description: "Stage III patients who received capecitabine and oxaliplatin"},
    ], bindings: [], claims: [], defeaters: [] },
    "metastatic-tnbc": { cohorts: [
      {id: "p643-ap-gp", trial: "ap-gp-tnbc", n: 254, description: "Wang and colleagues, randomised first-line metastatic triple-negative breast cancer population"},
      {id: "p643-35821019", trial: "ap-gp-tnbc", n: 253, containedIn: "p643-ap-gp", description: "Participants who received at least one dose"},
    ], bindings: [], claims: [], defeaters: [] },
    "oesophageal-treatment": { cohorts: [
      {id: "p643-pro", trial: "rationale-302", containedIn: "r302-itt", description: "Treated RATIONALE 302 participants with baseline and follow-up questionnaires"},
    ], bindings: [], claims: [], defeaters: [] },
    "dlbcl-treatment": { cohorts: [
      {id: "p643-35839452", trial: "zuma-7", n: 296, containedIn: "zuma7-itt", description: "ZUMA-7 participants with baseline and follow-up questionnaires"},
    ], bindings: [], claims: [], defeaters: [] },
  },
  designs: {
    colon: {slice: "colon-adjuvant", population: {cancer: "colorectal", primarySite: ["colon"], phase: ["adjuvant-after-primary-surgery"]},
      intervention: [{kind: "strategy", id: "six-month-oxaliplatin"}], comparator: [{kind: "strategy", id: "three-month-oxaliplatin"}], comparatorKind: "active"},
    breast: {slice: "metastatic-tnbc", population: {cancer: "tnbc", phase: ["metastatic-first-line"]},
      intervention: ["nab-paclitaxel", "cisplatin"], comparator: ["gemcitabine", "cisplatin"], comparatorKind: "active"},
    oesophagus: {slice: "oesophageal-treatment", population: {cancer: "esophageal", oesophagealHistology: ["squamous"], phase: ["metastatic-later-line"]},
      intervention: ["tislelizumab"], comparator: [{kind: "strategy", id: "investigator-choice-chemotherapy"}], comparatorKind: "active"},
    lymphoma: {slice: "dlbcl-treatment", population: {cancer: "dlbcl", dlbclLine: ["second-line"]},
      intervention: ["axicabtagene-ciloleucel"], comparator: [{kind: "strategy", id: "salvage-chemotherapy-transplant-if-responsive"}], comparatorKind: "active"},
  },
  limits: {
    duration: "Both groups continued fluoropyrimidine for the full course. The trial tested non-inferiority overall and could not establish it separately in every stage group.",
    local: "Investigators knew the treatment and assessed progression locally. One person assigned to gemcitabine withdrew before treatment.",
    secondary: "The trial reserved its statistical error allowance for progression-free survival. This secondary comparison is descriptive.",
    pro: "The analysis required follow-up questionnaires and assumed scores were missing at random. People knew their assigned treatment.",
    recovery: "Early progression could stop surveys. More people on standard care lacked follow-up, which could affect the comparison.",
  },
  rules: {kind: r => r.endpointType === "safety" ? "safety" : r.analysis === "primary" ? "effect" : "rate"},
  readings: [
    ["35772045-dfs", "colon", "disease-free-survival", "duration", "In Kim’s KCSG trial after surgery for high-risk stage II or stage III colon cancer, the disease-free survival hazard ratio was 0.953 (95% CI 0.769 to 1.180) for the comparison labelled 6 versus 3 months of oxaliplatin. The one-sided non-inferiority test used a margin of 1.25."],
    ["35772045-os", "colon", "overall-survival", "duration", "In Kim’s KCSG trial after surgery for high-risk stage II or stage III colon cancer, the hazard ratio for death with 6 versus 3 months of oxaliplatin was 0.86 (95% CI 0.635 to 1.165)."],
    ["35772045-neuropathy", "colon", "adverse-event", "duration", "In Kim’s KCSG trial after surgery for high-risk stage II or stage III colon cancer, neuropathy of any grade affected 69.5% of 895 people assigned 6 months of oxaliplatin and 58.3% of 893 assigned 3 months."],
    ["35821019-ae-4", "breast", "adverse-event", "secondary", "In Wang’s first-line metastatic triple-negative breast cancer trial, grade three or four neuropathy affected 24 of 127 people on nab-paclitaxel plus cisplatin and 0 of 126 on gemcitabine plus cisplatin."],
    ["35821019-ae-3", "breast", "adverse-event", "secondary", "In Wang’s first-line metastatic triple-negative breast cancer trial, grade three or four low platelet counts affected 5 of 127 people on nab-paclitaxel plus cisplatin and 37 of 126 on gemcitabine plus cisplatin."],
    ["35785595-score-1", "oesophagus", "quality-of-life", "pro", "In Van Cutsem’s RATIONALE study of advanced oesophageal squamous cell cancer, the difference in average global health score change at week 18 with second-line tislelizumab versus chemotherapy was 8.1 points (95% CI 3.4 to 12.8)."],
    ["35839452-score-3", "lymphoma", "quality-of-life", "recovery", "In ZUMA-7 for relapsed or refractory large B-cell lymphoma, the difference in average global health score change at day 150 with second-line axicabtagene ciloleucel versus standard care was 9.8 points (95% CI 2.6 to 17.0)."],
    ["35772045-dfs-3", "colon", "disease-free-survival", "duration", "In Kim’s KCSG trial after surgery for high-risk stage II or stage III colon cancer, 3-year disease-free survival was 83.7% with 6 months of oxaliplatin (95% CI 81.1 to 86.0) and 84.7% with 3 months (95% CI 82.2 to 87.0)."],
    ["35821019-pfs", "breast", "progression-free-survival", "local", "In Wang’s first-line metastatic triple-negative breast cancer trial, 253 of 254 randomised patients received treatment. The stratified hazard ratio for progression or death with nab-paclitaxel plus cisplatin versus gemcitabine plus cisplatin was 0.67 (95% CI 0.50 to 0.88)."],
    ["35821019-os", "breast", "overall-survival", "secondary", "In Wang’s first-line metastatic triple-negative breast cancer trial, the stratified hazard ratio for death with nab-paclitaxel plus cisplatin versus gemcitabine plus cisplatin was 0.62 (95% CI 0.44 to 0.90)."],
    ["35821019-orr", "breast", "objective-response", "secondary", "In Wang’s first-line metastatic triple-negative breast cancer trial, investigators recorded responses in 103 of 127 people on nab-paclitaxel plus cisplatin and 71 of 126 on gemcitabine plus cisplatin."],
    ["35785595-score-0", "oesophagus", "quality-of-life", "pro", "In Van Cutsem’s RATIONALE study for advanced oesophageal squamous cell cancer, the difference in average global health score change at week 12 with second-line tislelizumab versus chemotherapy was 5.8 points (95% CI 2.0 to 9.5)."],
    ["35839452-score-0", "lymphoma", "quality-of-life", "recovery", "In ZUMA-7 for relapsed or refractory large B-cell lymphoma, the difference in average global health score change at day 100 with second-line axicabtagene ciloleucel versus standard care was 18.1 points (95% CI 12.3 to 23.9)."],
  ],
});
