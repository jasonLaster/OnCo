import batch from "../paper-results-fulltext-pool516-trials-2026-12-18.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const oesophagus: PoolDesign["population"] = {
  cancer: "esophageal", clinicalStage: ["II", "III"], phase: ["neoadjuvant"],
  resectability: ["resectable"], oesophagealHistology: ["squamous"],
};
const ovarian: PoolDesign["population"] = {
  cancer: "ovarian", clinicalStage: ["III", "IV"], firstLineBevacizumab: ["given"],
};

const designs = {
  jiao: {
    slice: "oesophageal-treatment", population: oesophagus,
    intervention: ["nivolumab", "cisplatin", "paclitaxel"], comparator: ["cisplatin", "paclitaxel"],
    comparatorKind: "active", regimen: "Nivolumab or placebo before surgery with chemotherapy. Both groups could receive nivolumab for residual cancer.",
  },
  nivolumabOnly: {
    slice: "oesophageal-treatment", population: oesophagus,
    intervention: ["nivolumab", "cisplatin", "paclitaxel"], comparator: [], comparatorKind: "none",
  },
  marker: {
    slice: "oesophageal-treatment", population: oesophagus,
    intervention: [{ kind: "observation", id: "detectable-ctdna" }],
    comparator: [{ kind: "observation", id: "undetectable-ctdna" }], comparatorKind: "observation",
  },
  lung: {
    slice: "metastatic-nsclc",
    population: { cancer: "nsclc", clinicalStage: ["IV"], nsclcHistology: ["non-squamous"] },
    intervention: ["atezolizumab", "bevacizumab", "carboplatin", { kind: "strategy", id: "pemetrexed-or-paclitaxel" }],
    comparator: ["bevacizumab", "carboplatin", { kind: "strategy", id: "pemetrexed-or-paclitaxel" }],
    comparatorKind: "active", regimen: "Atezolizumab or placebo with bevacizumab, carboplatin and either pemetrexed or paclitaxel.",
  },
  maintenance: {
    slice: "ovarian-maintenance", population: ovarian, intervention: ["rucaparib"], comparator: [], comparatorKind: "placebo",
  },
  pooled: {
    slice: "ovarian-maintenance", population: ovarian, intervention: [{ kind: "strategy", id: "mamoc-pooled-maintenance" }],
    comparator: [], comparatorKind: "none", regimen: "Both maintenance groups combined.",
  },
} as const satisfies Record<string, PoolDesign>;

// The colon reassessment reports surgical margins and peritoneal deposits.
// Neither a general recurrence endpoint nor a local relapse captures that analysis.
const additions = {
  "oesophageal-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p516-jiao", description: "Jiao trial, randomised participants", trial: "ca209-6kp", n: 90 },
      { id: "p516-jiao-surgery", description: "Underwent oesophagectomy", trial: "ca209-6kp", n: 85, containedIn: "p516-jiao" },
      { id: "p516-jiao-dfs", description: "Participants assessed for recurrence after surgery", trial: "ca209-6kp", containedIn: "p516-jiao-surgery" },
      { id: "p516-jiao-residual", description: "Residual disease at surgery", trial: "ca209-6kp", n: 72, containedIn: "p516-jiao-surgery" },
      { id: "p516-jiao-blood", description: "Participants with tumour DNA assessments", trial: "ca209-6kp", n: 65, containedIn: "p516-jiao" },
      { id: "p516-jiao-pre", description: "Participants with preoperative blood samples", trial: "ca209-6kp", n: 63, containedIn: "p516-jiao-blood" },
      { id: "p516-jiao-post", description: "Participants with postoperative landmark samples", trial: "ca209-6kp", n: 43, containedIn: "p516-jiao-blood" },
      { id: "p516-jiao-younger", description: "Age under 65", trial: "ca209-6kp", n: 49, containedIn: "p516-jiao" },
      { id: "p516-jiao-older", description: "Age 65 or older", trial: "ca209-6kp", n: 41, containedIn: "p516-jiao" },
      { id: "p516-jiao-male", description: "Male", trial: "ca209-6kp", n: 76, containedIn: "p516-jiao" },
      { id: "p516-jiao-female", description: "Female", trial: "ca209-6kp", n: 14, containedIn: "p516-jiao" },
      { id: "p516-jiao-upper", description: "Upper tumour", trial: "ca209-6kp", n: 13, containedIn: "p516-jiao" },
      { id: "p516-jiao-middle", description: "Middle tumour", trial: "ca209-6kp", n: 50, containedIn: "p516-jiao" },
      { id: "p516-jiao-lower", description: "Lower tumour", trial: "ca209-6kp", n: 27, containedIn: "p516-jiao" },
      { id: "p516-jiao-ii", description: "Clinical stage II", trial: "ca209-6kp", n: 15, containedIn: "p516-jiao" },
      { id: "p516-jiao-iii", description: "Clinical stage III", trial: "ca209-6kp", n: 75, containedIn: "p516-jiao" },
      { id: "p516-jiao-positive", description: "PD-L1 positive by TPS+CPS", trial: "ca209-6kp", n: 17, containedIn: "p516-jiao" },
      { id: "p516-jiao-negative", description: "PD-L1 negative by TPS+CPS", trial: "ca209-6kp", n: 31, containedIn: "p516-jiao" },
      { id: "p516-jiao-missing", description: "PD-L1 unavailable by TPS+CPS", trial: "ca209-6kp", n: 42, containedIn: "p516-jiao" },
      { id: "p516-jiao-cps-low", description: "PD-L1 CPS below 1", trial: "ca209-6kp", n: 12, containedIn: "p516-jiao" },
      { id: "p516-jiao-cps-mid", description: "PD-L1 CPS 1 to below 10", trial: "ca209-6kp", n: 29, containedIn: "p516-jiao" },
      { id: "p516-jiao-cps-high", description: "PD-L1 CPS at least 10", trial: "ca209-6kp", n: 7, containedIn: "p516-jiao" },
      { id: "p516-jiao-cps-na", description: "PD-L1 CPS unavailable", trial: "ca209-6kp", n: 42, containedIn: "p516-jiao" },
    ],
  },
  "metastatic-nsclc": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p516-im", description: "IMpower151 randomised population", trial: "impower151", n: 305 },
      { id: "p516-im-responders", description: "Patients with a confirmed response", trial: "impower151", n: 149, containedIn: "p516-im" },
      { id: "p516-im-pdl-neg", description: "PD-L1 on less than 1% of tumour cells", trial: "impower151", n: 146, containedIn: "p516-im" },
      { id: "p516-im-pdl-pos", description: "PD-L1 on at least 1% of tumour cells", trial: "impower151", n: 159, containedIn: "p516-im" },
      { id: "p516-im-pdl-under", description: "PD-L1 on less than 50% of tumour cells", trial: "impower151", n: 213, containedIn: "p516-im" },
      { id: "p516-im-pdl-high", description: "PD-L1 on at least 50% of tumour cells", trial: "impower151", n: 92, containedIn: "p516-im" },
      { id: "p516-im-male", description: "Men", trial: "impower151", n: 181, containedIn: "p516-im" },
      { id: "p516-im-female", description: "Women", trial: "impower151", n: 124, containedIn: "p516-im" },
      { id: "p516-im-mut", description: "EGFR mutation group including ALK rearrangements", trial: "impower151", n: 163, containedIn: "p516-im" },
      { id: "p516-im-wt", description: "Wild-type group", trial: "impower151", n: 142, containedIn: "p516-im" },
    ],
  },
  "ovarian-maintenance": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p516-mamoc", description: "MAMOC maintenance trial", trial: "mamoc", n: 42 },
      { id: "p516-mamoc-clock", description: "Participants who provided saliva for circadian profiling", trial: "mamoc", n: 15, containedIn: "p516-mamoc" },
    ],
  },
} as const satisfies SliceAdditions;

const limits = {
  pathology: "The trial was small. The published test differs from a two-sided Fisher test on the counts. A response at surgery does not establish longer survival.",
  early: "A major pathological response does not establish a survival benefit.",
  short: "The estimate is imprecise. Both groups could receive nivolumab after surgery, so the comparison cannot isolate its effects after surgery.",
  strata: "These small subgroups have sparse counts and some printed intervals are inconsistent. The counts cannot establish whether the treatment works differently across groups.",
  surgery: "Only people who reached surgery contributed. Some participants assigned nivolumab did not have surgery.",
  neo: "The appendix separates the groups in the table but gives an ambiguous combined description in the text.",
  residual: "Only people with residual disease entered this comparison. Both groups could receive nivolumab after surgery.",
  biomarker: "Blood samples were available for only part of the trial. The association cannot establish whether changing treatment based on a blood test helps.",
  clearance: "The abstract and results give different p-values. A negative blood test does not prove the cancer has gone.",
  severe: "In the table, the grade is the highest each patient experienced. A person with a fatal event can still have a lower-grade treatment-related event.",
  primary: "The confidence interval crosses no effect. Most participants received pemetrexed, and some had already received targeted therapy.",
  response: "A scan response cannot establish whether people live longer.",
  final: "This exploratory update followed study closure. Sites closed at different times and the overall interval crosses no effect.",
  subset: "The study lacked power to establish differences between subgroups. The estimates do not demonstrate that the marker or sex changes the effect of treatment.",
  harm: "These counts describe events during combination therapy. They cannot isolate the contribution of any one drug.",
  pro: "This exploratory analysis tested many symptoms in a small group with ovarian, fallopian tube or primary peritoneal cancer. The test alone does not measure how much worse symptoms felt.",
  pooled: "The paper gives a combined count across both arms, so the rate on each treatment remains unknown.",
};

export const pool516 = definePool({
  pool: 516, results: batch, additions, designs, limits,
  rules: {
    kind: (r, { design }) => {
      if (design.comparatorKind === "observation") return "prognosis";
      if (r.endpointType === "safety") return "safety";
      if (r.subgroup || r.analysis === "exploratory" || r.kind !== "relative-effect") return "rate";
      return "effect";
    },
    inference: (r, { design }) => {
      if (design.comparatorKind === "observation") return "prognostic-association";
      if (design.comparatorKind === "none") return "single-arm";
      if (r.endpointType === "safety" || r.endpointType === "patient-reported" || r.groupBasis === "single-group") return "rate-description";
      if (r.subgroup) return "randomized-subgroup";
      return "randomized-comparison";
    },
    uncontrolled: { when: (_r, { design }) => design.comparatorKind === "none", note: "There is no separate comparison group." },
  },
  readings: [
    ["40375301-pcr", "jiao", "pathologic-complete-response", "pathology", "In Jiao’s trial of resectable oesophageal squamous cell cancer, 9 of 60 people given nivolumab plus chemotherapy and 4 of 30 given placebo plus chemotherapy had a complete pathological response."],
    ["40375301-pcr-rr", "jiao", "pathologic-complete-response", "pathology", "In Jiao’s trial of resectable oesophageal squamous cell cancer, the risk ratio for a complete pathological response with nivolumab versus placebo added to chemotherapy before surgery was 1.13 (95% CI 0.38 to 3.36)."],
    ["40375301-mpr", "jiao", "major-pathologic-response", "early", "In Jiao’s trial of resectable oesophageal squamous cell cancer, 20 of 60 people assigned nivolumab plus chemotherapy and 10 of 30 assigned placebo plus chemotherapy had a major pathological response."],
    ["40375301-pcr-younger", "jiao", "pathologic-complete-response", "strata", "In Jiao’s trial of resectable oesophageal squamous cell cancer, people aged under 65 had complete pathological responses in 4 of 33 on nivolumab plus chemotherapy and 1 of 16 on placebo plus chemotherapy."],
    ["40375301-pcr-older", "jiao", "pathologic-complete-response", "strata", "In Jiao’s trial of resectable oesophageal squamous cell cancer, people aged 65 or older had complete pathological responses in 5 of 27 on nivolumab plus chemotherapy and 3 of 14 on placebo plus chemotherapy."],
    ["40375301-pcr-male", "jiao", "pathologic-complete-response", "strata", "In Jiao’s trial of resectable oesophageal squamous cell cancer, men had complete pathological responses in 6 of 50 on nivolumab plus chemotherapy and 4 of 26 on placebo plus chemotherapy."],
    ["40375301-pcr-female", "jiao", "pathologic-complete-response", "strata", "In Jiao’s trial of resectable oesophageal squamous cell cancer, women had complete pathological responses in 3 of 10 on nivolumab plus chemotherapy and 0 of 4 on placebo plus chemotherapy."],
    ["40375301-pcr-upper", "jiao", "pathologic-complete-response", "strata", "In Jiao’s trial of resectable oesophageal squamous cell cancer, people with upper tumours had complete pathological responses in 1 of 9 on nivolumab plus chemotherapy and 2 of 4 on placebo plus chemotherapy."],
    ["40375301-pcr-middle", "jiao", "pathologic-complete-response", "strata", "In Jiao’s trial of resectable oesophageal squamous cell cancer, people with middle tumours had complete pathological responses in 5 of 34 on nivolumab plus chemotherapy and 2 of 16 on placebo plus chemotherapy."],
    ["40375301-pcr-lower", "jiao", "pathologic-complete-response", "strata", "In Jiao’s trial of resectable oesophageal squamous cell cancer, people with lower tumours had complete pathological responses in 3 of 17 on nivolumab plus chemotherapy and 0 of 10 on placebo plus chemotherapy."],
    ["40375301-pcr-ii", "jiao", "pathologic-complete-response", "strata", "In Jiao’s trial of resectable oesophageal squamous cell cancer, the subgroup with clinical stage II had complete pathological responses in 2 of 10 on nivolumab plus chemotherapy and 0 of 5 on placebo plus chemotherapy."],
    ["40375301-pcr-iii", "jiao", "pathologic-complete-response", "strata", "In Jiao’s trial of resectable oesophageal squamous cell cancer, the subgroup with clinical stage III had complete pathological responses in 7 of 50 on nivolumab plus chemotherapy and 4 of 25 on placebo plus chemotherapy."],
    ["40375301-pcr-positive", "jiao", "pathologic-complete-response", "strata", "In Jiao’s trial of resectable oesophageal squamous cell cancer, the subgroup with PD-L1 positive by TPS+CPS had complete pathological responses in 7 of 15 on nivolumab plus chemotherapy and 0 of 2 on placebo plus chemotherapy."],
    ["40375301-pcr-negative", "jiao", "pathologic-complete-response", "strata", "In Jiao’s trial of resectable oesophageal squamous cell cancer, the subgroup with PD-L1 negative by TPS+CPS had complete pathological responses in 1 of 30 on nivolumab plus chemotherapy and 0 of 1 on placebo plus chemotherapy."],
    ["40375301-pcr-missing", "jiao", "pathologic-complete-response", "strata", "In Jiao’s trial of resectable oesophageal squamous cell cancer, the subgroup with PD-L1 unavailable by TPS+CPS had complete pathological responses in 1 of 15 on nivolumab plus chemotherapy and 4 of 27 on placebo plus chemotherapy."],
    ["40375301-pcr-cps-low", "nivolumabOnly", "pathologic-complete-response", "strata", "In Jiao’s trial of resectable oesophageal squamous cell cancer, the subgroup with PD-L1 CPS below 1 had complete pathological responses in 1 of 12 on nivolumab plus chemotherapy. This subgroup had no controls."],
    ["40375301-pcr-cps-mid", "jiao", "pathologic-complete-response", "strata", "In Jiao’s trial of resectable oesophageal squamous cell cancer, the subgroup with PD-L1 CPS 1 to below 10 had complete pathological responses in 5 of 27 on nivolumab plus chemotherapy and 0 of 2 on placebo plus chemotherapy."],
    ["40375301-pcr-cps-high", "jiao", "pathologic-complete-response", "strata", "In Jiao’s trial of resectable oesophageal squamous cell cancer, the subgroup with PD-L1 CPS at least 10 had complete pathological responses in 2 of 6 on nivolumab plus chemotherapy and 0 of 1 on placebo plus chemotherapy."],
    ["40375301-pcr-cps-na", "jiao", "pathologic-complete-response", "strata", "In Jiao’s trial of resectable oesophageal squamous cell cancer, the subgroup with PD-L1 CPS unavailable had complete pathological responses in 1 of 15 on nivolumab plus chemotherapy and 4 of 27 on placebo plus chemotherapy."],
    ["40375301-efs-rate", "jiao", "event-free-survival", "short", "In Jiao’s trial of resectable oesophageal squamous cell cancer, estimated two-year event-free survival was 63.11% with nivolumab plus chemotherapy and 60.47% with placebo plus chemotherapy."],
    ["40375301-efs", "jiao", "event-free-survival", "short", "In Jiao’s trial of resectable oesophageal squamous cell cancer, the hazard ratio for an event such as progression or death with nivolumab versus placebo added to chemotherapy before surgery was 0.97 (95% CI 0.49 to 1.92)."],
    ["40375301-os-rate", "jiao", "overall-survival", "short", "In Jiao’s trial of resectable oesophageal squamous cell cancer, estimated two-year overall survival was 83.32% with nivolumab plus chemotherapy and 79.4% with placebo plus chemotherapy."],
    ["40375301-os", "jiao", "overall-survival", "short", "In Jiao’s trial of resectable oesophageal squamous cell cancer, the hazard ratio for death with nivolumab versus placebo added to chemotherapy before surgery was 0.82 (95% CI 0.29 to 2.31)."],
    ["40375301-dfs-rate", "jiao", "disease-free-survival", "surgery", "In Jiao’s trial of resectable oesophageal squamous cell cancer, estimated two-year disease-free survival was 65.54% with nivolumab plus chemotherapy and 58.56% with placebo plus chemotherapy."],
    ["40375301-complications", "jiao", "adverse-event", "surgery", "In Jiao’s trial of resectable oesophageal squamous cell cancer, 20 of 55 assigned nivolumab plus chemotherapy and 8 of 30 assigned placebo plus chemotherapy had postoperative complications."],
    ["40375301-neo-ae", "jiao", "adverse-event", "neo", "In Jiao’s trial of resectable oesophageal squamous cell cancer, 46 of 60 assigned nivolumab plus chemotherapy and 25 of 30 assigned placebo plus chemotherapy reported treatment-related side effects before surgery."],
    ["40375301-neo-severe", "jiao", "adverse-event", "neo", "In Jiao’s trial of resectable oesophageal squamous cell cancer, 6 of 60 assigned nivolumab plus chemotherapy and 3 of 30 assigned placebo plus chemotherapy had severe treatment-related side effects before surgery."],
    ["40375301-adj-severe", "jiao", "adverse-event", "residual", "In Jiao’s trial of resectable oesophageal squamous cell cancer, 1 of 46 assigned nivolumab plus chemotherapy and 0 of 26 assigned placebo plus chemotherapy had severe treatment-related side effects on adjuvant nivolumab."],
    ["40375301-adj-immune", "jiao", "adverse-event", "residual", "In Jiao’s trial of resectable oesophageal squamous cell cancer, 10 of 46 assigned nivolumab plus chemotherapy and 4 of 26 assigned placebo plus chemotherapy had immune-related side effects on adjuvant nivolumab."],
    ["40375301-clearance", "jiao", "ctdna-detection", "clearance", "In Jiao’s trial of resectable oesophageal squamous cell cancer, tumour DNA was undetectable before surgery in 89% on nivolumab plus chemotherapy and 62.5% on placebo plus chemotherapy."],
    ["40375301-pre-dfs", "marker", "disease-free-survival", "biomarker", "In Jiao’s trial of resectable oesophageal squamous cell cancer, detectable versus undetectable tumour DNA after neoadjuvant therapy and before surgery carried a hazard ratio for recurrence of 4.29 (95% CI 1.68 to 10.93)."],
    ["40375301-pre-os", "marker", "overall-survival", "biomarker", "In Jiao’s trial of resectable oesophageal squamous cell cancer, detectable versus undetectable tumour DNA after neoadjuvant therapy and before surgery carried a hazard ratio for death of 3.31 (95% CI 0.74 to 14.84)."],
    ["40375301-post-dfs", "marker", "disease-free-survival", "biomarker", "In Jiao’s trial of resectable oesophageal squamous cell cancer, detectable versus undetectable tumour DNA within two months after resection carried a hazard ratio for recurrence of 10.89 (95% CI 3.22 to 36.83)."],
    ["40375301-serial-dfs", "marker", "disease-free-survival", "biomarker", "In Jiao’s trial of resectable oesophageal squamous cell cancer, detectable versus undetectable tumour DNA at any point after surgery carried a hazard ratio for recurrence of 19.65 (95% CI 4.26 to 90.58)."],
    ["40379995-pfs", "lung", "progression-free-survival", "primary", "In IMpower151 for metastatic nonsquamous lung cancer in China, the hazard ratio for investigator-assessed progression or death with atezolizumab versus placebo added to bevacizumab and chemotherapy was 0.84 (95% CI 0.65 to 1.09)."],
    ["40379995-median-pfs", "lung", "progression-free-survival", "primary", "In IMpower151 for metastatic nonsquamous lung cancer in China, median time to investigator-assessed progression or death with atezolizumab versus placebo added to bevacizumab and chemotherapy was 9.5 versus 7.1 months."],
    ["40379995-irf", "lung", "progression-free-survival", "primary", "In IMpower151 for metastatic nonsquamous lung cancer in China, the hazard ratio for progression or death on independent review with atezolizumab versus placebo added to bevacizumab and chemotherapy was 0.88 (95% CI 0.68 to 1.15)."],
    ["40379995-median-irf", "lung", "progression-free-survival", "primary", "In IMpower151 for metastatic nonsquamous lung cancer in China, median time to progression or death on independent review with atezolizumab versus placebo added to bevacizumab and chemotherapy was 9.5 versus 8.2 months."],
    ["40379995-sensitivity", "lung", "progression-free-survival", "primary", "In IMpower151 for metastatic nonsquamous lung cancer in China, the hazard ratio for progression or death in the sensitivity analysis with atezolizumab versus placebo added to bevacizumab and chemotherapy was 0.86 (95% CI 0.67 to 1.11)."],
    ["40379995-median-sensitivity", "lung", "progression-free-survival", "primary", "In IMpower151 for metastatic nonsquamous lung cancer in China, median time to progression or death in the sensitivity analysis with atezolizumab versus placebo added to bevacizumab and chemotherapy was 8.54 versus 6.87 months."],
    ["40379995-os-final", "lung", "overall-survival", "final", "In IMpower151 for metastatic nonsquamous lung cancer in China, the hazard ratio for death at the exploratory final analysis with atezolizumab versus placebo added to bevacizumab and chemotherapy was 0.79 (95% CI 0.59 to 1.05)."],
    ["40379995-median-os-final", "lung", "overall-survival", "final", "In IMpower151 for metastatic nonsquamous lung cancer in China, median survival at the exploratory final analysis with atezolizumab versus placebo added to bevacizumab and chemotherapy was 22.5 versus 18.3 months."],
    ["40379995-pfs-pdl-neg", "lung", "progression-free-survival", "subset", "In IMpower151 for metastatic nonsquamous lung cancer in China, among people with PD-L1 on less than 1% of tumour cells, the hazard ratio for progression or death with atezolizumab versus placebo added to bevacizumab and chemotherapy was 0.8 (95% CI 0.56 to 1.15)."],
    ["40379995-pfs-pdl-pos", "lung", "progression-free-survival", "subset", "In IMpower151 for metastatic nonsquamous lung cancer in China, among people with PD-L1 on at least 1% of tumour cells, the hazard ratio for progression or death with atezolizumab versus placebo added to bevacizumab and chemotherapy was 0.86 (95% CI 0.6 to 1.23)."],
    ["40379995-pfs-pdl-under", "lung", "progression-free-survival", "subset", "In IMpower151 for metastatic nonsquamous lung cancer in China, among people with PD-L1 on less than 50% of tumour cells, the hazard ratio for progression or death with atezolizumab versus placebo added to bevacizumab and chemotherapy was 0.83 (95% CI 0.62 to 1.12)."],
    ["40379995-pfs-pdl-high", "lung", "progression-free-survival", "subset", "In IMpower151 for metastatic nonsquamous lung cancer in China, among people with PD-L1 on at least 50% of tumour cells, the hazard ratio for progression or death with atezolizumab versus placebo added to bevacizumab and chemotherapy was 0.9 (95% CI 0.56 to 1.46)."],
    ["40379995-pfs-male", "lung", "progression-free-survival", "subset", "In IMpower151 for metastatic nonsquamous lung cancer in China, among men, the hazard ratio for progression or death with atezolizumab versus placebo added to bevacizumab and chemotherapy was 0.72 (95% CI 0.52 to 1)."],
    ["40379995-pfs-female", "lung", "progression-free-survival", "subset", "In IMpower151 for metastatic nonsquamous lung cancer in China, among women, the hazard ratio for progression or death with atezolizumab versus placebo added to bevacizumab and chemotherapy was 1.07 (95% CI 0.71 to 1.61)."],
    ["40379995-pfs-mut", "lung", "progression-free-survival", "subset", "In IMpower151 for metastatic nonsquamous lung cancer in China, among the EGFR mutation group including ALK rearrangements, the hazard ratio for progression or death with atezolizumab versus placebo added to bevacizumab and chemotherapy was 0.86 (95% CI 0.61 to 1.21)."],
    ["40379995-os-mut-final", "lung", "overall-survival", "subset", "In IMpower151 for metastatic nonsquamous lung cancer in China, among the EGFR mutation group including ALK rearrangements, the exploratory final hazard ratio for death with atezolizumab versus placebo added to bevacizumab and chemotherapy was 0.65 (95% CI 0.44 to 0.97)."],
    ["40379995-pfs-wt", "lung", "progression-free-survival", "subset", "In IMpower151 for metastatic nonsquamous lung cancer in China, among the wild-type group, the hazard ratio for progression or death with atezolizumab versus placebo added to bevacizumab and chemotherapy was 0.81 (95% CI 0.55 to 1.19)."],
    ["40379995-os-wt-final", "lung", "overall-survival", "subset", "In IMpower151 for metastatic nonsquamous lung cancer in China, among the wild-type group, the exploratory final hazard ratio for death with atezolizumab versus placebo added to bevacizumab and chemotherapy was 0.96 (95% CI 0.63 to 1.47)."],
    ["40379995-orr", "lung", "objective-response", "response", "In IMpower151 for metastatic nonsquamous lung cancer in China, 73 of 152 on atezolizumab and 76 of 153 on placebo had a confirmed objective response. Both groups also received bevacizumab and chemotherapy."],
    ["40379995-cr", "lung", "complete-response", "response", "In IMpower151 for metastatic nonsquamous lung cancer in China, 0 of 152 on atezolizumab and 1 of 153 on placebo had a confirmed complete response. Both groups also received bevacizumab and chemotherapy."],
    ["40379995-ae", "lung", "adverse-event", "harm", "In IMpower151 for metastatic nonsquamous lung cancer in China, an adverse event was recorded for 151 of 152 on atezolizumab and 153 of 153 on placebo. Both groups received bevacizumab and chemotherapy."],
    ["40379995-g34", "lung", "adverse-event", "harm", "In IMpower151 for metastatic nonsquamous lung cancer in China, a maximum adverse event grade of 3 or 4 was recorded for 101 of 152 on atezolizumab and 94 of 153 on placebo. Both groups received bevacizumab and chemotherapy."],
    ["40379995-fatal", "lung", "adverse-event", "harm", "In IMpower151 for metastatic nonsquamous lung cancer in China, a fatal adverse event was recorded for 12 of 152 on atezolizumab and 12 of 153 on placebo. Both groups received bevacizumab and chemotherapy."],
    ["40379995-trae", "lung", "adverse-event", "harm", "In IMpower151 for metastatic nonsquamous lung cancer in China, a treatment-related adverse event was recorded for 150 of 152 on atezolizumab and 153 of 153 on placebo. Both groups received bevacizumab and chemotherapy."],
    ["40379995-tr34", "lung", "adverse-event", "severe", "In IMpower151 for metastatic nonsquamous lung cancer in China, a maximum treatment-related adverse event grade of 3 or 4 was recorded for 102 of 152 on atezolizumab and 95 of 153 on placebo. Both groups received bevacizumab and chemotherapy."],
    ["40379995-tr5", "lung", "adverse-event", "harm", "In IMpower151 for metastatic nonsquamous lung cancer in China, a fatal treatment-related adverse event was recorded for 9 of 152 on atezolizumab and 10 of 153 on placebo. Both groups received bevacizumab and chemotherapy."],
    ["40379995-serious", "lung", "adverse-event", "harm", "In IMpower151 for metastatic nonsquamous lung cancer in China, a serious adverse event was recorded for 64 of 152 on atezolizumab and 52 of 153 on placebo. Both groups received bevacizumab and chemotherapy."],
    ["40379995-trsae", "lung", "adverse-event", "harm", "In IMpower151 for metastatic nonsquamous lung cancer in China, a serious treatment-related adverse event was recorded for 56 of 152 on atezolizumab and 49 of 153 on placebo. Both groups received bevacizumab and chemotherapy."],
    ["40379995-stop", "lung", "treatment-discontinuation", "harm", "In IMpower151 for metastatic nonsquamous lung cancer in China, an adverse event leading to withdrawal from any treatment was recorded for 35 of 152 on atezolizumab and 23 of 153 on placebo. Both groups received bevacizumab and chemotherapy."],
    ["40379995-stop-atezo", "lung", "treatment-discontinuation", "harm", "In IMpower151 for metastatic nonsquamous lung cancer in China, an adverse event leading to withdrawal of atezolizumab or placebo was recorded for 11 of 152 on atezolizumab and 8 of 153 on placebo. Both groups received bevacizumab and chemotherapy."],
    ["40379995-stop-bev", "lung", "treatment-discontinuation", "harm", "In IMpower151 for metastatic nonsquamous lung cancer in China, an adverse event leading to withdrawal of bevacizumab was recorded for 22 of 152 on atezolizumab and 16 of 153 on placebo. Both groups received bevacizumab and chemotherapy."],
    ["40379995-aesi", "lung", "adverse-event", "harm", "In IMpower151 for metastatic nonsquamous lung cancer in China, an adverse event of special interest for atezolizumab was recorded for 103 of 152 on atezolizumab and 109 of 153 on placebo. Both groups received bevacizumab and chemotherapy."],
    ["40379995-special34", "lung", "adverse-event", "harm", "In IMpower151 for metastatic nonsquamous lung cancer in China, a severe adverse event of special interest was recorded for 17 of 152 on atezolizumab and 11 of 153 on placebo. Both groups received bevacizumab and chemotherapy."],
    ["40379995-special5", "lung", "adverse-event", "harm", "In IMpower151 for metastatic nonsquamous lung cancer in China, a fatal adverse event of special interest was recorded for 2 of 152 on atezolizumab and 1 of 153 on placebo. Both groups received bevacizumab and chemotherapy."],
    ["40379995-steroid", "lung", "adverse-event", "harm", "In IMpower151 for metastatic nonsquamous lung cancer in China, an adverse event of special interest requiring systemic corticosteroids was recorded for 28 of 152 on atezolizumab and 15 of 153 on placebo. Both groups received bevacizumab and chemotherapy."],
    ["40379995-covid", "lung", "adverse-event", "harm", "In IMpower151 for metastatic nonsquamous lung cancer in China, confirmed or suspected COVID was recorded for 20 of 152 on atezolizumab and 15 of 153 on placebo. Both groups received bevacizumab and chemotherapy."],
    ["40382284-stop-ae", "pooled", "treatment-discontinuation", "pooled", "In MAMOC after bevacizumab for advanced ovarian, fallopian tube or primary peritoneal cancer, 4 of 42 participants stopped maintenance rucaparib or placebo because of adverse events."],
    ["40382284-qol-c30", "maintenance", "quality-of-life", "pro", "In the full cohort of MAMOC after bevacizumab for advanced ovarian and related cancers, people on maintenance rucaparib reported greater general symptom burden than those on placebo (p = 0.03)."],
    ["40382284-qol-c30-subset", "maintenance", "quality-of-life", "pro", "In the saliva subgroup of MAMOC after bevacizumab for advanced ovarian and related cancers, people on maintenance rucaparib reported greater general symptom burden than those on placebo (p = 0.006)."],
    ["40382284-qol-ov28", "maintenance", "quality-of-life", "pro", "In the full cohort of MAMOC after bevacizumab for advanced ovarian and related cancers, people on maintenance rucaparib reported greater ovarian cancer symptom burden than those on placebo (p = 0.05)."],
    ["40382284-qol-ov28-subset", "maintenance", "quality-of-life", "pro", "In the saliva subgroup of MAMOC after bevacizumab for advanced ovarian and related cancers, people on maintenance rucaparib reported greater ovarian cancer symptom burden than those on placebo (p = 0.003)."],
    ["40382284-qol-ov28-function-subset", "maintenance", "quality-of-life", "pro", "In the saliva subgroup of MAMOC after bevacizumab for advanced ovarian and related cancers, people on maintenance rucaparib reported worse functioning on the ovarian cancer questionnaire than those on placebo (p = 0.023)."],
    ["40382284-fatigue-frequency", "maintenance", "quality-of-life", "pro", "In the full cohort of MAMOC after bevacizumab for advanced ovarian and related cancers, people on maintenance rucaparib reported more frequent fatigue than those on placebo (p = 0.003)."],
    ["40382284-fatigue-frequency-subset", "maintenance", "quality-of-life", "pro", "In the saliva subgroup of MAMOC after bevacizumab for advanced ovarian and related cancers, people on maintenance rucaparib reported more frequent fatigue than those on placebo (p = 0.0001)."],
    ["40382284-fatigue-severity", "maintenance", "quality-of-life", "pro", "In the full cohort of MAMOC after bevacizumab for advanced ovarian and related cancers, people on maintenance rucaparib reported more severe fatigue than those on placebo (p = 0.018)."],
    ["40382284-fatigue-severity-subset", "maintenance", "quality-of-life", "pro", "In the saliva subgroup of MAMOC after bevacizumab for advanced ovarian and related cancers, people on maintenance rucaparib reported more severe fatigue than those on placebo (p = 0.002)."],
    ["40382284-fatigue-perceived", "maintenance", "quality-of-life", "pro", "In the full cohort of MAMOC after bevacizumab for advanced ovarian and related cancers, people on maintenance rucaparib reported greater interference from fatigue than those on placebo (p = 0.005)."],
    ["40382284-fatigue-perceived-subset", "maintenance", "quality-of-life", "pro", "In the saliva subgroup of MAMOC after bevacizumab for advanced ovarian and related cancers, people on maintenance rucaparib reported greater interference from fatigue than those on placebo (p = 0.0006)."],
  ],
});
