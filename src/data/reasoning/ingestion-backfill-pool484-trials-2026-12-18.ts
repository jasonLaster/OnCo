import batch from "../paper-results-fulltext-pool484-trials-2026-12-18.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const additions = {
  "metastatic-nsclc": {
    cohorts: [
      { id: "p484-tasuki", n: 550, description: "TASUKI-52, untreated advanced or recurrent non-squamous non-small-cell lung cancer, all randomised patients", trial: "tasuki-52" },
      { id: "p484-tasuki-treated", n: 548, description: "TASUKI-52, untreated advanced or recurrent non-squamous non-small-cell lung cancer, received study treatment", trial: "tasuki-52", containedIn: "p484-tasuki" },
      { id: "p484-tasuki-survivors", n: 130, description: "TASUKI-52, untreated advanced or recurrent non-squamous non-small-cell lung cancer, alive at four years", trial: "tasuki-52", containedIn: "p484-tasuki" },
      { id: "p484-tasuki-response", n: 338, description: "TASUKI-52, untreated advanced or recurrent non-squamous non-small-cell lung cancer, objective response", trial: "tasuki-52", containedIn: "p484-tasuki" },
      { id: "p484-tasuki-long-response", n: 109, description: "TASUKI-52, untreated advanced or recurrent non-squamous non-small-cell lung cancer, objective response and alive at four years", trial: "tasuki-52", containedIn: ["p484-tasuki-survivors", "p484-tasuki-response"] },
      { id: "p484-tasuki-low", n: 240, description: "TASUKI-52, untreated advanced or recurrent non-squamous non-small-cell lung cancer, Tumour PD-L1 below 1% or indeterminate", trial: "tasuki-52", containedIn: "p484-tasuki" },
      { id: "p484-tasuki-mid", n: 163, description: "TASUKI-52, untreated advanced or recurrent non-squamous non-small-cell lung cancer, Tumour PD-L1 1% to 49%", trial: "tasuki-52", containedIn: "p484-tasuki" },
      { id: "p484-tasuki-high", n: 147, description: "TASUKI-52, untreated advanced or recurrent non-squamous non-small-cell lung cancer, Tumour PD-L1 at least 50%", trial: "tasuki-52", containedIn: "p484-tasuki" },
    ], bindings: [], claims: [], defeaters: [],
  },
  "aml-mds-treatment": {
    cohorts: [
      { id: "p484-seq", n: 184, description: "Shimony and colleagues, newly diagnosed high-risk acute myeloid leukaemia at ages 60 to 75, diagnostic sample available", trial: "cpx-351-301", containedIn: "aml-cpx-351" },
      { id: "p484-tp53", n: 62, description: "Shimony and colleagues, newly diagnosed high-risk acute myeloid leukaemia at ages 60 to 75, TP53-AML", trial: "cpx-351-301", containedIn: "p484-seq" },
      { id: "p484-ddx41", n: 10, description: "Shimony and colleagues, newly diagnosed high-risk acute myeloid leukaemia at ages 60 to 75, DDX41-AML", trial: "cpx-351-301", containedIn: "p484-seq" },
      { id: "p484-mr", n: 88, description: "Shimony and colleagues, newly diagnosed high-risk acute myeloid leukaemia at ages 60 to 75, AML-MR", trial: "cpx-351-301", containedIn: "p484-seq" },
      { id: "p484-other", n: 24, description: "Shimony and colleagues, newly diagnosed high-risk acute myeloid leukaemia at ages 60 to 75, Other AML", trial: "cpx-351-301", containedIn: "p484-seq" },
    ], bindings: [], claims: [], defeaters: [],
  },
  "rcc-treatment": { cohorts: [], bindings: [], claims: [], defeaters: [] },
  "oesophageal-treatment": { cohorts: [], bindings: [], claims: [], defeaters: [] },
} as const satisfies SliceAdditions;

const lung = {
  slice: "metastatic-nsclc",
  population: { cancer: "nsclc", clinicalStage: ["III", "IV"], phase: ["metastatic-first-line"],
    nsclcHistology: ["non-squamous"], driverAlteration: ["no-egfr-alk"] },
  intervention: ["nivolumab", "carboplatin", "paclitaxel", "bevacizumab"],
  comparator: ["carboplatin", "paclitaxel", "bevacizumab"], comparatorKind: "active",
} as const;
const kidney = {
  slice: "rcc-treatment",
  population: { cancer: "rcc", phase: ["metastatic-first-line"], rccHistology: ["clear-cell"] },
  intervention: ["nivolumab", "cabozantinib"], comparator: ["sunitinib"], comparatorKind: "active",
} as const;
const oesophagus = {
  slice: "oesophageal-treatment",
  population: { cancer: "esophageal", phase: ["metastatic-first-line"], resectability: ["locally-advanced", "metastatic"] },
  intervention: ["pembrolizumab", "cisplatin", "fluorouracil"], comparator: ["cisplatin", "fluorouracil"], comparatorKind: "active",
} as const;
const designs = {
  lung,
  mid: { ...lung, population: { ...lung.population, pdl1TumourCells: ["1-to-49"] } },
  high: { ...lung, population: { ...lung.population, pdl1TumourCells: ["50-or-more"] } },
  kidney,
  fav: { ...kidney, population: { ...kidney.population, imdcRisk: ["favorable"] } },
  poorer: { ...kidney, population: { ...kidney.population, imdcRisk: ["intermediate", "poor"] } },
  oesophagus,
  cps: { ...oesophagus, population: { ...oesophagus.population, oesophagealCps: ["10-or-more"] } },
  sq: { ...oesophagus, population: { ...oesophagus.population, oesophagealHistology: ["squamous"] } },
  both: { ...oesophagus, population: { ...oesophagus.population, oesophagealHistology: ["squamous"], oesophagealCps: ["10-or-more"] } },
  aml: {
    slice: "aml-mds-treatment",
    population: { cancer: "aml", amlSetting: ["newly-diagnosed"], amlOrigin: ["high-risk-or-secondary"] },
    intervention: ["cpx-351"], comparator: ["cytarabine-7-3"], comparatorKind: "active",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  final: "This post hoc update included advanced and recurrent disease in three East Asian countries. Later immunotherapy was more common in the placebo group.",
  scan: "The four-year analysis was post hoc. Investigators assessed progression after independent review ended.",
  subgroup: "The post hoc split by tumour PD-L1 has no reported interaction test. Differences between these estimates cannot establish who benefits more.",
  harm: "This post hoc safety report includes only people who received study treatment. Events were recorded through one hundred days after the last dose.",
  later: "The trial allowed people in the placebo arm to receive nivolumab after progression. Subsequent treatment was not randomised.",
  partition: "This secondary analysis describes survival within the first four years. Later treatment choices were left to patients and their doctors.",
  risk: "This secondary analysis divides the trial by baseline risk. It does not test whether the treatment effect differs between these groups.",
  stop: "Investigators attributed reasons for stopping treatment in an open-label trial. The denominator includes everyone randomised.",
  duration: "This post hoc analysis counted all causes of severe side effects before progression. A longer time before progression also gives more time to record side effects.",
  nested: "This post hoc subgroup overlaps other groups in the trial. No formal test established that time with severe side effects differed by subgroup.",
  genetics: "Only patients with available samples entered this post hoc analysis. Some molecular groups were small. The interaction does not establish a benefit for each group.",
};

// Treatment-free time and utility-weighted survival have no exact endpoint here.
// Indeterminate PD-L1 cannot be assigned to the below-one group. The AML
// molecular strata cannot be expressed in the treatment slice individually.
export const pool484 = definePool({
  pool: 484, results: batch, additions, designs, limits,
  rules: {
    kind: r => r.endpointType === "safety" ? "safety"
      : r.subgroup || r.kind === "interaction-test" ? "rate" : "effect",
  },
  readings: [
    ["41611341-os-hr", "lung", "overall-survival", "final", "In TASUKI-52 for untreated advanced or recurrent non-squamous lung cancer, adding nivolumab to carboplatin, paclitaxel and bevacizumab gave a hazard ratio for death of 0.71 versus adding placebo (95% confidence interval 0.58 to 0.88)."],
    ["41611341-pfs-hr", "lung", "progression-free-survival", "scan", "In TASUKI-52 for untreated advanced or recurrent non-squamous lung cancer, adding nivolumab to carboplatin, paclitaxel and bevacizumab gave a hazard ratio for investigator-assessed progression or death of 0.61 versus adding placebo (95% confidence interval 0.50 to 0.74)."],
    ["41611341-os-four", "lung", "overall-survival", "final", "In TASUKI-52 for untreated advanced or recurrent non-squamous lung cancer, estimated four-year survival was 34.7% and 22.1% among 275 people per arm with nivolumab and placebo respectively, each added to carboplatin, paclitaxel and bevacizumab."],
    ["41611341-pfs-median", "lung", "progression-free-survival", "scan", "In TASUKI-52 for untreated advanced or recurrent non-squamous lung cancer, median time without progression was 9.9 and 8.2 months among 275 people per arm with nivolumab and placebo respectively, each added to carboplatin, paclitaxel and bevacizumab."],
    ["41611341-pfs-four", "lung", "progression-free-survival", "scan", "In TASUKI-52 for untreated advanced or recurrent non-squamous lung cancer, estimated four-year progression-free survival was 13.7% and 3.3% among 275 people per arm with nivolumab and placebo respectively, each added to carboplatin, paclitaxel and bevacizumab."],
    ["41611341-orr", "lung", "objective-response", "scan", "In TASUKI-52 for untreated advanced or recurrent non-squamous lung cancer, 185 of 275 and 153 of 275 people had an objective response with nivolumab and placebo respectively, each added to carboplatin, paclitaxel and bevacizumab."],
    ["41611341-os-mid-four", "mid", "overall-survival", "subgroup", "In TASUKI-52 for untreated advanced or recurrent non-squamous lung cancer, among people with tumour PD-L1 of 1% to 49%, estimated four-year survival was 34.2% in 82 people and 18.9% in 81 people with nivolumab and placebo respectively, each added to carboplatin, paclitaxel and bevacizumab."],
    ["41611341-pfs-mid-four", "mid", "progression-free-survival", "subgroup", "In TASUKI-52 for untreated advanced or recurrent non-squamous lung cancer, among people with tumour PD-L1 of 1% to 49%, estimated four-year progression-free survival was 9.5% in 82 people and 1.8% in 81 people with nivolumab and placebo respectively, each added to carboplatin, paclitaxel and bevacizumab."],
    ["41611341-os-high-four", "high", "overall-survival", "subgroup", "In TASUKI-52 for untreated advanced or recurrent non-squamous lung cancer, among people with tumour PD-L1 of at least 50%, estimated four-year survival was 42.5% in 73 people and 27.6% in 74 people with nivolumab and placebo respectively, each added to carboplatin, paclitaxel and bevacizumab."],
    ["41611341-pfs-high-four", "high", "progression-free-survival", "subgroup", "In TASUKI-52 for untreated advanced or recurrent non-squamous lung cancer, among people with tumour PD-L1 of at least 50%, estimated four-year progression-free survival was 17.7% in 73 people and 2.7% in 74 people with nivolumab and placebo respectively, each added to carboplatin, paclitaxel and bevacizumab."],
    ["41611341-trae-any", "lung", "adverse-event", "harm", "In TASUKI-52 for untreated advanced or recurrent non-squamous lung cancer, 269 of 273 and 274 of 275 people had a treatment-related side effect with nivolumab and placebo respectively, each added to carboplatin, paclitaxel and bevacizumab."],
    ["41611341-trae-severe", "lung", "adverse-event", "harm", "In TASUKI-52 for untreated advanced or recurrent non-squamous lung cancer, 208 of 273 and 206 of 275 people had a grade three or four treatment-related side effect with nivolumab and placebo respectively, each added to carboplatin, paclitaxel and bevacizumab."],
    ["41611341-trae-serious", "lung", "adverse-event", "harm", "In TASUKI-52 for untreated advanced or recurrent non-squamous lung cancer, 124 of 273 and 75 of 275 people had a serious treatment-related side effect with nivolumab and placebo respectively, each added to carboplatin, paclitaxel and bevacizumab."],
    ["41611341-trae-stop", "lung", "treatment-discontinuation", "harm", "In TASUKI-52 for untreated advanced or recurrent non-squamous lung cancer, treatment-related side effects led 50 of 273 people to stop nivolumab and 14 of 275 to stop placebo. Both groups received carboplatin, paclitaxel and bevacizumab."],
    ["41611341-trae-delay", "lung", "adverse-event", "harm", "In TASUKI-52 for untreated advanced or recurrent non-squamous lung cancer, treatment-related side effects delayed nivolumab for 145 of 273 people and placebo for 130 of 275. Both groups received carboplatin, paclitaxel and bevacizumab."],
    ["41611341-trae-fatal", "lung", "adverse-event", "harm", "In TASUKI-52 for untreated advanced or recurrent non-squamous lung cancer, 6 of 273 and 4 of 275 people had a fatal treatment-related side effect with nivolumab and placebo respectively, each added to carboplatin, paclitaxel and bevacizumab."],
    ["41611341-subsequent", "lung", "treatment-received", "later", "In TASUKI-52 for untreated advanced or recurrent non-squamous lung cancer, 62.2% and 78.2% of 275 people per arm received subsequent anticancer treatment after starting the trial with nivolumab and placebo respectively, each added to carboplatin, paclitaxel and bevacizumab."],
    ["41611341-systemic", "lung", "treatment-received", "later", "In TASUKI-52 for untreated advanced or recurrent non-squamous lung cancer, 55.3% and 57.8% of 275 people per arm received subsequent systemic therapy after starting the trial with nivolumab and placebo respectively, each added to carboplatin, paclitaxel and bevacizumab."],
    ["41611341-immuno", "lung", "treatment-received", "later", "In TASUKI-52 for untreated advanced or recurrent non-squamous lung cancer, 14.9% and 51.3% of 275 people per arm received subsequent immunotherapy after starting the trial with nivolumab and placebo respectively, each added to carboplatin, paclitaxel and bevacizumab."],
    ["41617395-os-48", "kidney", "overall-survival", "partition", "In CheckMate 9ER for untreated advanced clear-cell kidney cancer, estimated four-year survival was 49.2% with nivolumab plus cabozantinib and 40.2% with sunitinib among 651 people."],
    ["41617395-os-mean", "kidney", "overall-survival", "partition", "In CheckMate 9ER for untreated advanced clear-cell kidney cancer, mean survival over four years was 35.1 months with nivolumab plus cabozantinib and 30.7 months with sunitinib among 651 people."],
    ["41617395-fav-os-48", "fav", "overall-survival", "risk", "In CheckMate 9ER for untreated advanced clear-cell kidney cancer, estimated four-year survival was 57.2% with nivolumab plus cabozantinib and 56.8% with sunitinib among 146 people with favourable risk."],
    ["41617395-fav-os-mean", "fav", "overall-survival", "risk", "In CheckMate 9ER for untreated advanced clear-cell kidney cancer, mean survival over four years was 38.2 months with nivolumab plus cabozantinib and 38.6 months with sunitinib among 146 people with favourable risk."],
    ["41617395-int-poor-os-48", "poorer", "overall-survival", "risk", "In CheckMate 9ER for untreated advanced clear-cell kidney cancer, estimated four-year survival was 46.8% with nivolumab plus cabozantinib and 35.4% with sunitinib among 505 people with intermediate or poor risk."],
    ["41617395-int-poor-os-mean", "poorer", "overall-survival", "risk", "In CheckMate 9ER for untreated advanced clear-cell kidney cancer, mean survival over four years was 34.2 months with nivolumab plus cabozantinib and 28.5 months with sunitinib among 505 people with intermediate or poor risk."],
    ["41617395-stop", "kidney", "treatment-discontinuation", "stop", "In CheckMate 9ER for untreated advanced clear-cell kidney cancer, 285 of 323 people assigned nivolumab plus cabozantinib and 300 of 328 assigned sunitinib stopped protocol treatment for any reason."],
    ["41617395-tox", "kidney", "treatment-discontinuation", "stop", "In CheckMate 9ER for untreated advanced clear-cell kidney cancer, 35 of 323 people assigned nivolumab plus cabozantinib and 38 of 328 assigned sunitinib stopped protocol treatment because of study drug toxicity."],
    ["41617395-unrelated", "kidney", "treatment-discontinuation", "stop", "In CheckMate 9ER for untreated advanced clear-cell kidney cancer, 28 of 323 people assigned nivolumab plus cabozantinib and 26 of 328 assigned sunitinib stopped protocol treatment because of an adverse event judged unrelated to the study drug."],
    ["41617395-progression", "kidney", "treatment-discontinuation", "stop", "In CheckMate 9ER for untreated advanced clear-cell kidney cancer, 168 of 323 people assigned nivolumab plus cabozantinib and 208 of 328 assigned sunitinib stopped protocol treatment because the cancer progressed."],
    ["41620988-all-tox", "oesophagus", "adverse-event", "duration", "In KEYNOTE-590 for untreated advanced oesophageal or junction cancer, people spent a mean of 3.69 months with severe adverse events before progression on pembrolizumab plus chemotherapy (373 people) and 2.12 months on placebo plus chemotherapy (376 people) over the first 30 months."],
    ["41620988-high-tox", "cps", "adverse-event", "nested", "In KEYNOTE-590 for untreated advanced oesophageal or junction cancer, people with a PD-L1 combined positive score of at least ten spent a mean of 4.37 months with severe adverse events before progression on pembrolizumab plus chemotherapy (186 people) and 2.23 months on placebo plus chemotherapy (197 people) over the first 30 months."],
    ["41620988-sq-tox", "sq", "adverse-event", "nested", "In KEYNOTE-590 for untreated advanced oesophageal or junction cancer, people with squamous tumours spent a mean of 3.76 months with severe adverse events before progression on pembrolizumab plus chemotherapy (274 people) and 2.12 months on placebo plus chemotherapy (274 people) over the first 30 months."],
    ["41620988-sq-high-tox", "both", "adverse-event", "nested", "In KEYNOTE-590 for untreated advanced oesophageal or junction cancer, people with squamous tumours and a PD-L1 combined positive score of at least ten spent a mean of 4.71 months with severe adverse events before progression on pembrolizumab plus chemotherapy (143 people) and 2.27 months on placebo plus chemotherapy (143 people) over the first 30 months."],
    ["41628350-interaction", "aml", "overall-survival", "genetics", "In the Shimony analysis of 184 people with newly diagnosed high-risk acute myeloid leukaemia, the effect of CPX-351 versus conventional induction chemotherapy on overall survival varied across molecular groups (interaction p = 0.0004)."],
  ],
});
