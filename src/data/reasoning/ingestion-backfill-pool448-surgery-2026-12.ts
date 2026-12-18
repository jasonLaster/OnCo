import batch from "../paper-results-fulltext-pool448-surgery-2026-12.json";
import { DEFAULT_RULES, definePool, type PoolDesign } from "./ingestion-pool";
import { nsm } from "./mastectomy-type/situations";

const population: PoolDesign["population"] = {
  cancer: "melanoma", clinicalStage: ["III"], melanomaPrimary: ["cutaneous"],
  phase: ["adjuvant-after-primary-surgery"],
};
const trial = {
  slice: "melanoma-io", population, intervention: ["pembrolizumab"], comparator: [], comparatorKind: "placebo",
} as const;
const nipple = { kind: "procedure", id: "nipple-sparing-mastectomy" } as const;
const implant = { kind: "procedure", id: "immediate-implant-reconstruction" } as const;
const designs = {
  trial,
  mutant: { ...trial, population: { ...population, brafV600: ["mutant"] } },
  wild: { ...trial, population: { ...population, brafV600: ["wild-type"] } },
  pembrolizumab: { ...trial, comparatorKind: "none" },
  surgery: {
    slice: "mastectomy-type", population: nsm, comparatorKind: "active",
    intervention: [{ ...nipple, qualifier: "conventional open" }, implant],
    comparator: [{ ...nipple, qualifier: "robot-assisted" }, implant],
  },
  pooled: {
    slice: "mastectomy-type", population: nsm, comparatorKind: "none", intervention: [nipple, implant],
  },
} satisfies Record<string, PoolDesign>;

const limits = {
  braf: "The trial stratified randomisation by stage and region. The authors do not say whether they planned the BRAF analysis in advance. The interaction test did not establish a difference in benefit by BRAF status.",
  interaction: "The trial may have missed differences between groups. This test cannot show that the treatment effects were equal.",
  positive: "This co-primary comparison included only people whose tumours tested positive for PD-L1. It does not show whether PD-L1 predicts benefit.",
  negative: "This smaller subgroup was outside the two co-primary comparisons. Its estimate is less precise and cannot establish a difference by PD-L1 status.",
  distance: "This analysis counted distant spread at the first recurrence. It misses distant spread that occurred only after a local or regional recurrence.",
  sensitivity: "This sensitivity analysis excluded people who were ineligible or never started their assigned treatment. It draws on the same trial as the main analysis.",
  safety: "The safety analysis included only those who started their assigned treatment. It does not tell us how long side effects lasted.",
  early: "This small study at one hospital included only women who had immediate implant reconstruction. The groups differed in disease stage and treatment history.",
  care: "Treatment choices could reflect the cancer stage and other patient differences. Some treatment preceded surgery.",
  local: "The authors pooled both approaches and did not state the length of follow-up. A short observation period can miss later recurrences.",
};

// The existing melanoma claims retain the latest overall results. Stage subdivisions have
// no exact situation here. Operating time, hospital stay and pain lack matching endpoints.
export const pool448 = definePool({
  pool: 448, results: batch, designs, limits,
  additions: {
    "melanoma-io": { cohorts: [], bindings: [], claims: [], defeaters: [] },
    "mastectomy-type": {
      cohorts: [{ id: "p448-you-nsm", description: "You and colleagues, women having nipple-sparing mastectomy with immediate implant reconstruction at one hospital in 2021", n: 57 }],
      bindings: [], claims: [], defeaters: [],
    },
  },
  rules: {
    uncontrolled: {
      when: (_, c) => c.design.slice === "mastectomy-type",
      note: "This was an uncontrolled retrospective study. Patients were not randomly assigned to surgery. ",
    },
    kind: (r, c) => c.design.slice === "mastectomy-type" && r.endpointType !== "safety" ? "rate" : DEFAULT_RULES.kind(r, c),
    inference: (r, c) => c.design.slice === "mastectomy-type"
      ? (r.groupBasis === "single-group" ? "observational-rate" : "observational-comparison")
      : DEFAULT_RULES.inference(r, c),
  },
  readings: [
    ["32946353-braf-mutant-hr", "mutant", "recurrence-free-survival", "braf",
      "In KEYNOTE-054 after surgery for stage III BRAF V600E/K-mutant melanoma, the hazard ratio for recurrence or death with pembrolizumab versus placebo was 0.51 (99% confidence interval 0.36 to 0.73)."],
    ["32946353-braf-wild-type-hr", "wild", "recurrence-free-survival", "braf",
      "In KEYNOTE-054 after surgery for stage III BRAF wild-type melanoma, the hazard ratio for recurrence or death with pembrolizumab versus placebo was 0.66 (99% confidence interval 0.46 to 0.95)."],
    ["32946353-braf-mutant-3y", "mutant", "recurrence-free-survival", "braf",
      "In KEYNOTE-054 after surgery for stage III BRAF V600E/K-mutant melanoma, estimated three-year recurrence-free survival was 62.0% with pembrolizumab (95% confidence interval 54.9% to 68.3%) and 37.1% with placebo (30.8% to 43.4%)."],
    ["32946353-braf-wild-type-3y", "wild", "recurrence-free-survival", "braf",
      "In KEYNOTE-054 after surgery for stage III BRAF wild-type melanoma, estimated three-year recurrence-free survival was 61.8% with pembrolizumab (95% confidence interval 55.1% to 67.8%) and 46.5% with placebo (39.6% to 53.2%)."],
    ["32946353-interaction-braf", "trial", "recurrence-free-survival", "interaction",
      "In KEYNOTE-054 after surgery for stage III melanoma, the test for a difference by BRAF status in the effect of pembrolizumab versus placebo on recurrence-free survival gave P = 0.32."],
    ["32946353-pdl1-positive-hr", "trial", "recurrence-free-survival", "positive",
      "Among 853 people with resected stage III PD-L1-positive melanoma in KEYNOTE-054, the hazard ratio for recurrence or death with pembrolizumab versus placebo was 0.57 (99% confidence interval 0.43 to 0.74)."],
    ["32946353-pdl1-negative-hr", "trial", "recurrence-free-survival", "negative",
      "Among 116 people with resected stage III PD-L1-negative melanoma in KEYNOTE-054, the hazard ratio for recurrence or death with pembrolizumab versus placebo was 0.45 (99% confidence interval 0.23 to 0.90)."],
    ["32946353-pdl1-positive-3y", "trial", "recurrence-free-survival", "positive",
      "Among 853 people with resected stage III PD-L1-positive melanoma in KEYNOTE-054, estimated three-year recurrence-free survival was 65.3% with pembrolizumab and 46.4% with placebo."],
    ["32946353-pdl1-negative-3y", "trial", "recurrence-free-survival", "negative",
      "Among 116 people with resected stage III PD-L1-negative melanoma in KEYNOTE-054, estimated three-year recurrence-free survival was 56.9% with pembrolizumab and 33.3% with placebo."],
    ["32946353-rfs-pp-hr", "trial", "recurrence-free-survival", "sensitivity",
      "Among eligible KEYNOTE-054 participants who started their assigned treatment after surgery for stage III melanoma, the hazard ratio for recurrence or death with pembrolizumab versus placebo was 0.56 (95% confidence interval 0.47 to 0.68)."],
    ["32946353-distant-hr", "trial", "distant-metastasis", "distance",
      "In KEYNOTE-054 after surgery for stage III melanoma, the subdistribution hazard ratio for distant spread at first recurrence with pembrolizumab versus placebo was 0.55 (95% confidence interval 0.44 to 0.69)."],
    ["32946353-distant-3y", "trial", "distant-metastasis", "distance",
      "Among 1,019 people in KEYNOTE-054 after surgery for stage III melanoma, the estimated three-year incidence of distant spread at first recurrence was 22.3% with pembrolizumab and 37.3% with placebo."],
    ["32946353-ae-stop", "trial", "treatment-discontinuation", "safety",
      "In KEYNOTE-054 after surgery for stage III melanoma, 72 of 509 people who started pembrolizumab and 11 of 502 who started placebo stopped treatment because of an adverse event."],
    ["32946353-grade3-irae", "trial", "adverse-event", "safety",
      "In KEYNOTE-054 after surgery for stage III melanoma, grade 3 or 4 immune-related adverse events affected 7.7% of 509 people given pembrolizumab and 0.6% of 502 given placebo."],
    ["32946353-any-irae", "trial", "adverse-event", "safety",
      "In KEYNOTE-054 after surgery for stage III melanoma, immune-related adverse events affected 37.7% of 509 people given pembrolizumab and 9.0% of 502 given placebo."],
    ["32946353-fatal-myositis", "pembrolizumab", "adverse-event", "safety",
      "In KEYNOTE-054 after surgery for stage III melanoma, one of 509 people given pembrolizumab died from treatment-related myositis."],
    ["32946353-colitis", "trial", "adverse-event", "safety",
      "In KEYNOTE-054 after surgery for stage III melanoma, grade 3 or 4 immune-related colitis affected 2.2% of 509 people given pembrolizumab and 0.2% of 502 given placebo."],
    ["32946353-pituitary", "trial", "adverse-event", "safety",
      "In KEYNOTE-054 after surgery for stage III melanoma, grade 3 or 4 immune-related pituitary disorders affected 0.6% of 509 people given pembrolizumab and 0% of 502 given placebo."],
    ["32946353-diabetes", "trial", "adverse-event", "safety",
      "In KEYNOTE-054 after surgery for stage III melanoma, grade 3 or 4 immune-related type 1 diabetes affected 1.0% of 509 people given pembrolizumab and 0% of 502 given placebo."],
    ["32946353-endocrine", "trial", "adverse-event", "safety",
      "In KEYNOTE-054 after surgery for stage III melanoma, endocrine disorders affected 23.4% of 509 people given pembrolizumab and 5.0% of 502 given placebo."],
    ["32946353-hypothyroid", "trial", "adverse-event", "safety",
      "In KEYNOTE-054 after surgery for stage III melanoma, hypothyroidism affected 14.5% of 509 people given pembrolizumab and 2.6% of 502 given placebo."],
    ["32946353-hyperthyroid", "trial", "adverse-event", "safety",
      "In KEYNOTE-054 after surgery for stage III melanoma, hyperthyroidism affected 10.0% of 509 people given pembrolizumab and 1.0% of 502 given placebo."],
    ["32946353-sarcoidosis", "trial", "adverse-event", "safety",
      "In KEYNOTE-054 after surgery for stage III melanoma, sarcoidosis affected 1.2% of 509 people given pembrolizumab and 0% of 502 given placebo."],
    ["40648983-complication", "surgery", "reconstruction-complication", "early",
      "You and colleagues recorded complications after nipple-sparing mastectomy with immediate implant reconstruction for breast cancer in 9 of 49 women after open surgery and 1 of 8 after robotic surgery."],
    ["40648983-necrosis", "surgery", "reconstruction-complication", "early",
      "You and colleagues recorded skin necrosis after nipple-sparing mastectomy with immediate implant reconstruction for breast cancer in 7 of 49 women after open surgery and 0 of 8 after robotic surgery."],
    ["40648983-contracture", "surgery", "reconstruction-complication", "early",
      "You and colleagues recorded capsular contracture after nipple-sparing mastectomy with immediate implant reconstruction for breast cancer in 0 of 49 women after open surgery and 1 of 8 after robotic surgery."],
    ["40648983-infection", "surgery", "reconstruction-complication", "early",
      "You and colleagues recorded infection after nipple-sparing mastectomy with immediate implant reconstruction for breast cancer in 2 of 49 women after open surgery and 0 of 8 after robotic surgery."],
    ["40648983-chemo", "surgery", "treatment-received", "care",
      "In the breast cancer series by You and colleagues, 16 of 49 women who had open nipple-sparing mastectomy and 0 of 8 who had robotic surgery received chemotherapy."],
    ["40648983-neoadjuvant", "surgery", "treatment-received", "care",
      "In the breast cancer series by You and colleagues, 6 of 49 women who had open nipple-sparing mastectomy and 0 of 8 who had robotic surgery received chemotherapy before surgery."],
    ["40648983-adjuvant", "surgery", "treatment-received", "care",
      "In the breast cancer series by You and colleagues, 10 of 49 women who had open nipple-sparing mastectomy and 0 of 8 who had robotic surgery received chemotherapy after surgery."],
    ["40648983-radiotherapy", "surgery", "treatment-received", "care",
      "In the breast cancer series by You and colleagues, 4 of 49 women who had open nipple-sparing mastectomy and 0 of 8 who had robotic surgery received radiotherapy."],
    ["40648983-local", "pooled", "local-recurrence", "local",
      "You and colleagues observed no local recurrences during short follow-up after open or robotic nipple-sparing mastectomy with immediate implant reconstruction for breast cancer."],
  ],
});
