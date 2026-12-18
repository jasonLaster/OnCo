import batch from "../paper-results-fulltext-pool479-trials-2026-12-18.json";
import { DEFAULT_RULES, definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const surgery = {
  slice: "pancreatic-first",
  population: { cancer: "pancreatic", resectability: ["resectable", "borderline"] },
  intervention: [{ kind: "procedure", id: "mesenteric-pancreatoduodenectomy" }],
  comparator: [{ kind: "procedure", id: "conventional-pancreatoduodenectomy" }],
  comparatorKind: "active",
} as const satisfies PoolDesign;

const aml = { cancer: "aml", amlSetting: ["newly-diagnosed"], treatmentFitness: ["fit"], flt3Status: ["itd-positive"] } as const;
const designs = {
  surgery,
  resectable: { ...surgery, population: { cancer: "pancreatic", resectability: ["resectable"] } },
  borderline: { ...surgery, population: { cancer: "pancreatic", resectability: ["borderline"] } },
  polarix: {
    slice: "dlbcl-treatment", population: { cancer: "dlbcl", dlbclLine: ["first-line"], dlbclIpi: ["2", "3-5"] },
    intervention: ["polatuzumab-vedotin"], comparator: ["vincristine"], comparatorKind: "active",
  },
  induction: {
    slice: "aml-mds-treatment", population: aml, intervention: ["quizartinib", "cytarabine-7-3"],
    comparator: ["cytarabine-7-3"], comparatorKind: "active",
  },
  marker: {
    slice: "aml-mds-treatment", population: aml, intervention: [{ kind: "observation", id: "flt3-itd-mrd-negative" }],
    comparator: [{ kind: "observation", id: "flt3-itd-mrd-positive" }], comparatorKind: "observation",
  },
} as const satisfies Record<string, PoolDesign>;

// KOHDIAK treated actinic keratosis, a precursor with no cancer treatment slice.
const additions = {
  "pancreatic-first": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p479-maple-itt", description: "MAPLE-PD randomised population.", trial: "maple-pd", n: 360 },
      { id: "p479-maple-itt-r", description: "MAPLE-PD randomised population with resectable disease.", trial: "maple-pd", n: 298, containedIn: "p479-maple-itt" },
      { id: "p479-maple-itt-br", description: "MAPLE-PD randomised population with borderline resectable disease involving the portal vein.", trial: "maple-pd", n: 62, containedIn: "p479-maple-itt" },
      { id: "p479-maple-itt-nat", description: "MAPLE-PD randomised population with preoperative treatment.", trial: "maple-pd", n: 188, containedIn: "p479-maple-itt" },
      { id: "p479-maple-itt-upfront", description: "MAPLE-PD randomised population with no preoperative treatment.", trial: "maple-pd", n: 172, containedIn: "p479-maple-itt" },
      { id: "p479-maple-pp", description: "MAPLE-PD per-protocol population.", trial: "maple-pd", n: 315, containedIn: "p479-maple-itt" },
      { id: "p479-maple-pp-r", description: "MAPLE-PD per-protocol population with resectable disease.", trial: "maple-pd", n: 258, containedIn: ["p479-maple-pp", "p479-maple-itt-r"] },
      { id: "p479-maple-pp-br", description: "MAPLE-PD per-protocol population with borderline resectable disease involving the portal vein.", trial: "maple-pd", n: 57, containedIn: ["p479-maple-pp", "p479-maple-itt-br"] },
      { id: "p479-maple-pp-nat", description: "MAPLE-PD per-protocol population with preoperative treatment.", trial: "maple-pd", n: 171, containedIn: ["p479-maple-pp", "p479-maple-itt-nat"] },
      { id: "p479-maple-pp-upfront", description: "MAPLE-PD per-protocol population with no preoperative treatment.", trial: "maple-pd", n: 144, containedIn: ["p479-maple-pp", "p479-maple-itt-upfront"] },
      { id: "p479-maple-ctc", description: "MAPLE-PD participants with portal vein blood samples.", trial: "maple-pd", n: 107, containedIn: "p479-maple-itt" },
    ],
  },
  "dlbcl-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p479-polarix-pro", description: "POLARIX participants with baseline and subsequent patient reports.", trial: "polarix", n: 874, containedIn: "polarix-itt" },
      { id: "p479-polarix-symptoms", description: "POLARIX symptom reporting during first-line therapy. The number with data varied by visit.", trial: "polarix", containedIn: "polarix-itt" },
    ],
  },
  "aml-mds-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p479-q-crc", description: "QuANTUM-First composite complete remission after induction.", trial: "quantum-first", n: 368, containedIn: "aml-quantum-first" },
      { id: "p479-q-tested", description: "Composite remission with measurable residual disease testing.", trial: "quantum-first", n: 321, containedIn: "p479-q-crc" },
      { id: "p479-q-cr", description: "Complete remission with induction residual disease testing.", trial: "quantum-first", n: 258, containedIn: "p479-q-tested" },
      { id: "p479-q-length-0", description: "QuANTUM-First insertion shorter than the median at enrolment.", trial: "quantum-first", n: 264, containedIn: "aml-quantum-first" },
      { id: "p479-q-length-1", description: "QuANTUM-First insertion at least as long as the median at enrolment.", trial: "quantum-first", n: 274, containedIn: "aml-quantum-first" },
      { id: "p479-q-npm-0", description: "Composite remission with wild-type NPM1 and residual disease testing.", trial: "quantum-first", containedIn: "p479-q-tested" },
      { id: "p479-q-npm-1", description: "Composite remission with mutated NPM1 and residual disease testing.", trial: "quantum-first", containedIn: "p479-q-tested" },
      { id: "p479-q-shift-6-0-0", description: "QuANTUM-First, with transplant in first complete remission, positive at the end of induction at the threshold of one part in ten thousand and retested.", trial: "quantum-first", n: 53, containedIn: "p479-q-tested" },
      { id: "p479-q-shift-6-1-0", description: "QuANTUM-First, without transplant in first complete remission, positive at the end of induction at the threshold of one part in ten thousand and retested.", trial: "quantum-first", n: 54, containedIn: "p479-q-tested" },
      { id: "p479-q-shift-7-0-0", description: "QuANTUM-First, with transplant in first complete remission, positive at the end of induction at the threshold of any detectable clone and retested.", trial: "quantum-first", n: 86, containedIn: "p479-q-tested" },
      { id: "p479-q-shift-7-1-0", description: "QuANTUM-First, without transplant in first complete remission, positive at the end of induction at the threshold of any detectable clone and retested.", trial: "quantum-first", n: 77, containedIn: "p479-q-tested" },
      { id: "p479-q-shift-8-0-0", description: "QuANTUM-First, with transplant in first composite complete remission, positive at the end of induction at the threshold of one part in ten thousand and retested.", trial: "quantum-first", n: 77, containedIn: "p479-q-tested" },
      { id: "p479-q-shift-8-1-0", description: "QuANTUM-First, without transplant in first composite complete remission, positive at the end of induction at the threshold of one part in ten thousand and retested.", trial: "quantum-first", n: 61, containedIn: "p479-q-tested" },
      { id: "p479-q-shift-9-0-0", description: "QuANTUM-First, with transplant in first composite complete remission, positive at the end of induction at the threshold of any detectable clone and retested.", trial: "quantum-first", n: 115, containedIn: "p479-q-tested" },
      { id: "p479-q-shift-9-1-0", description: "QuANTUM-First, without transplant in first composite complete remission, positive at the end of induction at the threshold of any detectable clone and retested.", trial: "quantum-first", n: 89, containedIn: "p479-q-tested" },
      { id: "p479-q-c1", description: "Complete remission with testing during induction cycle 1.", trial: "quantum-first", containedIn: "p479-q-cr" },
      { id: "p479-q-c2", description: "Complete remission with testing during induction cycle 2.", trial: "quantum-first", containedIn: "p479-q-cr" },
      { id: "p479-q-consol", description: "Complete remission with residual disease testing at consolidation.", trial: "quantum-first", n: 270, containedIn: "p479-q-crc" },
      { id: "p479-q-pairs", description: "Patients with paired blood and marrow samples with a detectable clone in either sample.", trial: "quantum-first", n: 18, containedIn: "aml-quantum-first" },
      { id: "p479-q-assay", description: "Composite remission with both insertion length assays.", trial: "quantum-first", n: 342, containedIn: "p479-q-crc" },
      { id: "p479-q-shift-6-0-1", description: "QuANTUM-First, with transplant in first complete remission, negative at the end of induction at the threshold of one part in ten thousand and retested.", trial: "quantum-first", n: 58, containedIn: "p479-q-tested" },
      { id: "p479-q-shift-6-0-2", description: "QuANTUM-First, with transplant in first complete remission, negative at the end of induction at the threshold of one part in ten thousand, including missing follow-up tests.", trial: "quantum-first", n: 71, containedIn: "p479-q-tested" },
      { id: "p479-q-shift-6-1-1", description: "QuANTUM-First, without transplant in first complete remission, negative at the end of induction at the threshold of one part in ten thousand and retested.", trial: "quantum-first", n: 33, containedIn: "p479-q-tested" },
      { id: "p479-q-shift-6-1-2", description: "QuANTUM-First, without transplant in first complete remission, negative at the end of induction at the threshold of one part in ten thousand, including missing follow-up tests.", trial: "quantum-first", n: 46, containedIn: "p479-q-tested" },
      { id: "p479-q-shift-7-0-1", description: "QuANTUM-First, with transplant in first complete remission, negative at the end of induction at the threshold of zero and retested.", trial: "quantum-first", n: 25, containedIn: "p479-q-tested" },
      { id: "p479-q-shift-7-0-2", description: "QuANTUM-First, with transplant in first complete remission, negative at the end of induction at the threshold of zero, including missing follow-up tests.", trial: "quantum-first", n: 27, containedIn: "p479-q-tested" },
      { id: "p479-q-shift-7-1-1", description: "QuANTUM-First, without transplant in first complete remission, negative at the end of induction at the threshold of zero and retested.", trial: "quantum-first", n: 10, containedIn: "p479-q-tested" },
      { id: "p479-q-shift-7-1-2", description: "QuANTUM-First, without transplant in first complete remission, negative at the end of induction at the threshold of zero, including missing follow-up tests.", trial: "quantum-first", n: 19, containedIn: "p479-q-tested" },
      { id: "p479-q-shift-8-0-1", description: "QuANTUM-First, with transplant in first composite complete remission, negative at the end of induction at the threshold of one part in ten thousand and retested.", trial: "quantum-first", n: 66, containedIn: "p479-q-tested" },
      { id: "p479-q-shift-8-0-2", description: "QuANTUM-First, with transplant in first composite complete remission, negative at the end of induction at the threshold of one part in ten thousand, including missing follow-up tests.", trial: "quantum-first", n: 79, containedIn: "p479-q-tested" },
      { id: "p479-q-shift-8-1-1", description: "QuANTUM-First, without transplant in first composite complete remission, negative at the end of induction at the threshold of one part in ten thousand and retested.", trial: "quantum-first", n: 41, containedIn: "p479-q-tested" },
      { id: "p479-q-shift-8-1-2", description: "QuANTUM-First, without transplant in first composite complete remission, negative at the end of induction at the threshold of one part in ten thousand, including missing follow-up tests.", trial: "quantum-first", n: 60, containedIn: "p479-q-tested" },
      { id: "p479-q-shift-9-0-1", description: "QuANTUM-First, with transplant in first composite complete remission, negative at the end of induction at the threshold of zero and retested.", trial: "quantum-first", n: 28, containedIn: "p479-q-tested" },
      { id: "p479-q-shift-9-0-2", description: "QuANTUM-First, with transplant in first composite complete remission, negative at the end of induction at the threshold of zero, including missing follow-up tests.", trial: "quantum-first", n: 30, containedIn: "p479-q-tested" },
      { id: "p479-q-shift-9-1-1", description: "QuANTUM-First, without transplant in first composite complete remission, negative at the end of induction at the threshold of zero and retested.", trial: "quantum-first", n: 13, containedIn: "p479-q-tested" },
      { id: "p479-q-shift-9-1-2", description: "QuANTUM-First, without transplant in first composite complete remission, negative at the end of induction at the threshold of zero, including missing follow-up tests.", trial: "quantum-first", n: 26, containedIn: "p479-q-tested" },
    ],
  },
} satisfies SliceAdditions;

const limits = {
  survival: "The trial took place in experienced Japanese centres. The confidence interval for the hazard ratio crosses no effect.",
  protocol: "The per-protocol analysis excluded patients after randomisation. Differences between the remaining groups could affect the comparison. The survival intervals cross no effect.",
  subset: "This exploratory subgroup is part of the same surgical trial. The interval crosses no effect. The subgroup results do not establish different effects between groups.",
  ppRates: "The per-protocol comparison excluded some patients after randomisation. These counts may differ from the experience of everyone assigned to surgery.",
  rates: "These are observed counts in experienced surgical centres. Some published tests differ from calculations using the printed arm sizes.",
  questionnaires: "This secondary analysis required both baseline and later questionnaires. Collection stopped at progression, death or withdrawal. The report gives no denominator by arm for each improvement rate.",
  visits: "These exploratory ranges cover separate visits. The people responding changed over time and collection stopped after progression.",
  remission: "This post hoc comparison includes only people in remission with available samples. The tests did not account for multiple comparisons.",
  length: "This post hoc subgroup analysis excluded a participant with unknown insertion length. It cannot establish that length changes the effect of treatment.",
  shift: "This post hoc analysis selected people by remission, transplant and available follow-up tests. Later sampling was optional. The remission groups overlap.",
  prognosis: "This post hoc association is limited to people in remission with measured residual disease. The paper does not give the survival clock or model size. The association cannot establish the benefit of acting on a test result.",
};

export const pool479 = definePool({
  pool: 479, results: batch, designs, limits, additions,
  rules: {
    kind(r, c) {
      if (c.design === designs.marker) return "prognosis";
      if (c.design === designs.polarix || c.design === designs.induction) return "rate";
      if (r.kind === "reported-percentage" && r.endpointType !== "safety") return "rate";
      return DEFAULT_RULES.kind(r, c);
    },
    inference(r, c) {
      if (c.design === designs.marker) return "prognostic-association";
      if (c.design === designs.polarix || c.design === designs.induction || r.kind === "reported-percentage") return "rate-description";
      return DEFAULT_RULES.inference(r, c);
    },
  },
  readings: [
    ["40772617-intention-to-treat-os", "surgery", "overall-survival", "survival", "In MAPLE-PD for operable pancreatic cancer, the hazard ratio for death with mesenteric versus conventional surgery among all randomised patients was 1.02 (95% confidence interval 0.76 to 1.37)."],
    ["40772617-intention-to-treat-os-0", "surgery", "overall-survival", "survival", "In MAPLE-PD for operable pancreatic cancer, median survival among all randomised patients was 39.3 months with mesenteric surgery and 41.7 months with conventional surgery (groups of 179 and 181 patients, respectively)."],
    ["40772617-intention-to-treat-os-1", "surgery", "overall-survival", "survival", "In MAPLE-PD for operable pancreatic cancer, one-year survival among all randomised patients was 82.3% with mesenteric surgery and 86.1% with conventional surgery (groups of 179 and 181 patients, respectively)."],
    ["40772617-intention-to-treat-os-2", "surgery", "overall-survival", "survival", "In MAPLE-PD for operable pancreatic cancer, two-year survival among all randomised patients was 66.6% with mesenteric surgery and 70.8% with conventional surgery (groups of 179 and 181 patients, respectively)."],
    ["40772617-intention-to-treat-r-os", "resectable", "overall-survival", "subset", "In MAPLE-PD for operable pancreatic cancer, the hazard ratio for death with mesenteric versus conventional surgery in the subgroup with resectable disease was 1.17 (95% confidence interval 0.84 to 1.63)."],
    ["40772617-intention-to-treat-br-os", "borderline", "overall-survival", "subset", "In MAPLE-PD for operable pancreatic cancer, the hazard ratio for death with mesenteric versus conventional surgery in the subgroup with borderline resectable disease involving the portal vein was 0.61 (95% confidence interval 0.32 to 1.17)."],
    ["40772617-intention-to-treat-nat-os", "surgery", "overall-survival", "subset", "In MAPLE-PD for operable pancreatic cancer, the hazard ratio for death with mesenteric versus conventional surgery in the subgroup with preoperative treatment was 1.18 (95% confidence interval 0.77 to 1.81)."],
    ["40772617-intention-to-treat-upfront-os", "surgery", "overall-survival", "subset", "In MAPLE-PD for operable pancreatic cancer, the hazard ratio for death with mesenteric versus conventional surgery in the subgroup with no preoperative treatment was 0.90 (95% confidence interval 0.60 to 1.34)."],
    ["40772617-intention-to-treat-rfs", "surgery", "recurrence-free-survival", "survival", "In MAPLE-PD for operable pancreatic cancer, the hazard ratio for recurrence or death with mesenteric versus conventional surgery among all randomised patients was 1.08 (95% confidence interval 0.84 to 1.39)."],
    ["40772617-intention-to-treat-r-rfs", "resectable", "recurrence-free-survival", "subset", "In MAPLE-PD for operable pancreatic cancer, the hazard ratio for recurrence or death with mesenteric versus conventional surgery in the subgroup with resectable disease was 1.21 (95% confidence interval 0.91 to 1.61)."],
    ["40772617-intention-to-treat-br-rfs", "borderline", "recurrence-free-survival", "subset", "In MAPLE-PD for operable pancreatic cancer, the hazard ratio for recurrence or death with mesenteric versus conventional surgery in the subgroup with borderline resectable disease involving the portal vein was 0.60 (95% confidence interval 0.34 to 1.07)."],
    ["40772617-intention-to-treat-nat-rfs", "surgery", "recurrence-free-survival", "subset", "In MAPLE-PD for operable pancreatic cancer, the hazard ratio for recurrence or death with mesenteric versus conventional surgery in the subgroup with preoperative treatment was 1.14 (95% confidence interval 0.80 to 1.63)."],
    ["40772617-intention-to-treat-upfront-rfs", "surgery", "recurrence-free-survival", "subset", "In MAPLE-PD for operable pancreatic cancer, the hazard ratio for recurrence or death with mesenteric versus conventional surgery in the subgroup with no preoperative treatment was 1.02 (95% confidence interval 0.71 to 1.46)."],
    ["40772617-intention-to-treat-outcome-4", "surgery", "adverse-event", "rates", "In MAPLE-PD for operable pancreatic cancer, among all randomised patients, the counts for postoperative complications of grade III or higher were 11 of 179 with mesenteric surgery and 13 of 181 with conventional surgery."],
    ["40772617-intention-to-treat-outcome-5", "surgery", "adverse-event", "rates", "In MAPLE-PD for operable pancreatic cancer, among all randomised patients, the counts for pancreatic fistula were 11 of 179 with mesenteric surgery and 12 of 181 with conventional surgery."],
    ["40772617-intention-to-treat-outcome-6", "surgery", "adverse-event", "rates", "In MAPLE-PD for operable pancreatic cancer, among all randomised patients, the counts for delayed gastric emptying were 12 of 179 with mesenteric surgery and 17 of 181 with conventional surgery."],
    ["40772617-intention-to-treat-outcome-7", "surgery", "adverse-event", "rates", "In MAPLE-PD for operable pancreatic cancer, among all randomised patients, the counts for intra-abdominal bleeding were 4 of 179 with mesenteric surgery and 7 of 181 with conventional surgery."],
    ["40772617-intention-to-treat-outcome-8", "surgery", "adverse-event", "rates", "In MAPLE-PD for operable pancreatic cancer, among all randomised patients, the counts for severe diarrhoea were 9 of 179 with mesenteric surgery and 3 of 181 with conventional surgery."],
    ["40772617-intention-to-treat-outcome-19", "surgery", "treatment-received", "rates", "In MAPLE-PD for operable pancreatic cancer, among all randomised patients, the counts for starting adjuvant therapy were 147 of 179 with mesenteric surgery and 150 of 181 with conventional surgery."],
    ["40772617-intention-to-treat-outcome-34", "surgery", "local-recurrence", "rates", "In MAPLE-PD for operable pancreatic cancer, among all randomised patients, the counts for local recurrence were 38 of 179 with mesenteric surgery and 40 of 181 with conventional surgery."],
    ["40772617-per-protocol-os", "surgery", "overall-survival", "protocol", "In MAPLE-PD for operable pancreatic cancer, the hazard ratio for death with mesenteric versus conventional surgery in the per-protocol analysis was 0.93 (95% confidence interval 0.67 to 1.27)."],
    ["40772617-per-protocol-os-0", "surgery", "overall-survival", "protocol", "In MAPLE-PD for operable pancreatic cancer, median survival in the per-protocol analysis was 41.4 months with mesenteric surgery and 38.8 months with conventional surgery (groups of 151 and 164 patients, respectively)."],
    ["40772617-per-protocol-os-1", "surgery", "overall-survival", "protocol", "In MAPLE-PD for operable pancreatic cancer, one-year survival in the per-protocol analysis was 84.7% with mesenteric surgery and 87.1% with conventional surgery (groups of 151 and 164 patients, respectively)."],
    ["40772617-per-protocol-os-2", "surgery", "overall-survival", "protocol", "In MAPLE-PD for operable pancreatic cancer, two-year survival in the per-protocol analysis was 70.4% with mesenteric surgery and 72.1% with conventional surgery (groups of 151 and 164 patients, respectively)."],
    ["40772617-per-protocol-r-os", "resectable", "overall-survival", "subset", "In MAPLE-PD for operable pancreatic cancer, the hazard ratio for death with mesenteric versus conventional surgery in the per-protocol subgroup with resectable disease was 1.03 (95% confidence interval 0.72 to 1.48)."],
    ["40772617-per-protocol-br-os", "borderline", "overall-survival", "subset", "In MAPLE-PD for operable pancreatic cancer, the hazard ratio for death with mesenteric versus conventional surgery in the per-protocol subgroup with borderline resectable disease involving the portal vein was 0.64 (95% confidence interval 0.32 to 1.28)."],
    ["40772617-per-protocol-nat-os", "surgery", "overall-survival", "subset", "In MAPLE-PD for operable pancreatic cancer, the hazard ratio for death with mesenteric versus conventional surgery in the per-protocol subgroup with preoperative treatment was 1.23 (95% confidence interval 0.78 to 1.95)."],
    ["40772617-per-protocol-upfront-os", "surgery", "overall-survival", "subset", "In MAPLE-PD for operable pancreatic cancer, the hazard ratio for death with mesenteric versus conventional surgery in the per-protocol subgroup with no preoperative treatment was 0.72 (95% confidence interval 0.46 to 1.11)."],
    ["40772617-per-protocol-rfs", "surgery", "recurrence-free-survival", "protocol", "In MAPLE-PD for operable pancreatic cancer, the hazard ratio for recurrence or death with mesenteric versus conventional surgery in the per-protocol analysis was 1.04 (95% confidence interval 0.79 to 1.36)."],
    ["40772617-per-protocol-r-rfs", "resectable", "recurrence-free-survival", "subset", "In MAPLE-PD for operable pancreatic cancer, the hazard ratio for recurrence or death with mesenteric versus conventional surgery in the per-protocol subgroup with resectable disease was 1.16 (95% confidence interval 0.86 to 1.56)."],
    ["40772617-per-protocol-br-rfs", "borderline", "recurrence-free-survival", "subset", "In MAPLE-PD for operable pancreatic cancer, the hazard ratio for recurrence or death with mesenteric versus conventional surgery in the per-protocol subgroup with borderline resectable disease involving the portal vein was 0.62 (95% confidence interval 0.34 to 1.13)."],
    ["40772617-per-protocol-nat-rfs", "surgery", "recurrence-free-survival", "subset", "In MAPLE-PD for operable pancreatic cancer, the hazard ratio for recurrence or death with mesenteric versus conventional surgery in the per-protocol subgroup with preoperative treatment was 1.17 (95% confidence interval 0.81 to 1.71)."],
    ["40772617-per-protocol-upfront-rfs", "surgery", "recurrence-free-survival", "subset", "In MAPLE-PD for operable pancreatic cancer, the hazard ratio for recurrence or death with mesenteric versus conventional surgery in the per-protocol subgroup with no preoperative treatment was 0.91 (95% confidence interval 0.62 to 1.34)."],
    ["40772617-per-protocol-outcome-4", "surgery", "adverse-event", "ppRates", "In MAPLE-PD for operable pancreatic cancer, in the per-protocol analysis, the counts for postoperative complications of grade III or higher were 11 of 151 with mesenteric surgery and 13 of 164 with conventional surgery."],
    ["40772617-per-protocol-outcome-5", "surgery", "adverse-event", "ppRates", "In MAPLE-PD for operable pancreatic cancer, in the per-protocol analysis, the counts for pancreatic fistula were 9 of 151 with mesenteric surgery and 12 of 164 with conventional surgery."],
    ["40772617-per-protocol-outcome-6", "surgery", "adverse-event", "ppRates", "In MAPLE-PD for operable pancreatic cancer, in the per-protocol analysis, the counts for delayed gastric emptying were 11 of 151 with mesenteric surgery and 16 of 164 with conventional surgery."],
    ["40772617-per-protocol-outcome-7", "surgery", "adverse-event", "ppRates", "In MAPLE-PD for operable pancreatic cancer, in the per-protocol analysis, the counts for intra-abdominal bleeding were 3 of 151 with mesenteric surgery and 7 of 164 with conventional surgery."],
    ["40772617-per-protocol-outcome-8", "surgery", "adverse-event", "ppRates", "In MAPLE-PD for operable pancreatic cancer, in the per-protocol analysis, the counts for severe diarrhoea were 9 of 151 with mesenteric surgery and 3 of 164 with conventional surgery."],
    ["40772617-per-protocol-outcome-19", "surgery", "treatment-received", "ppRates", "In MAPLE-PD for operable pancreatic cancer, in the per-protocol analysis, the counts for starting adjuvant therapy were 132 of 151 with mesenteric surgery and 145 of 164 with conventional surgery."],
    ["40772617-per-protocol-outcome-34", "surgery", "local-recurrence", "ppRates", "In MAPLE-PD for operable pancreatic cancer, in the per-protocol analysis, the counts for local recurrence were 38 of 151 with mesenteric surgery and 40 of 164 with conventional surgery."],
    ["40772617-ctc-os", "surgery", "overall-survival", "subset", "In MAPLE-PD for operable pancreatic cancer, the hazard ratio for death with mesenteric versus conventional surgery in the subgroup with portal vein blood samples was 0.67 (95% confidence interval 0.39 to 1.13)."],
    ["40997297-physical", "polarix", "quality-of-life", "questionnaires", "In POLARIX for untreated diffuse large B-cell lymphoma, 42.4% with Pola-R-CHP and 39.6% with R-CHOP reported meaningful improvement in physical functioning. The questionnaire analysis included 874 people."],
    ["40997297-fatigue", "polarix", "quality-of-life", "questionnaires", "In POLARIX for untreated diffuse large B-cell lymphoma, 74.8% with Pola-R-CHP and 68.2% with R-CHOP reported meaningful improvement in fatigue. The questionnaire analysis included 874 people."],
    ["40997297-lymphoma", "polarix", "quality-of-life", "questionnaires", "In POLARIX for untreated diffuse large B-cell lymphoma, 82.3% with Pola-R-CHP and 81.3% with R-CHOP reported meaningful improvement in lymphoma symptoms. The questionnaire analysis included 874 people."],
    ["40997297-diarrhoea", "polarix", "quality-of-life", "visits", "In POLARIX for untreated diffuse large B-cell lymphoma, the share reporting diarrhoea across treatment visits ranged from 17% to 34% with Pola-R-CHP and from 18% to 24% with R-CHOP."],
    ["40997297-constipation", "polarix", "quality-of-life", "visits", "In POLARIX for untreated diffuse large B-cell lymphoma, the share reporting constipation across treatment visits ranged from 23% to 35% with Pola-R-CHP and from 21% to 42% with R-CHOP."],
    ["40997297-nausea", "polarix", "quality-of-life", "visits", "In POLARIX for untreated diffuse large B-cell lymphoma, the share reporting nausea across treatment visits ranged from 12% to 33% with Pola-R-CHP and from 11% to 30% with R-CHOP."],
    ["40997297-vomiting", "polarix", "quality-of-life", "visits", "In POLARIX for untreated diffuse large B-cell lymphoma, the share reporting vomiting across treatment visits ranged from 3% to 11% with Pola-R-CHP and from 4% to 10% with R-CHOP."],
    ["41052406-cr-negative", "induction", "mrd-negativity", "remission", "In QuANTUM-First for newly diagnosed acute myeloid leukaemia with an internal tandem duplication in FLT3, 258 people in complete remission had induction samples tested. No clone was detectable in 22.4% with quizartinib plus chemotherapy and 13.5% with placebo plus chemotherapy."],
    ["41052406-npm-negative-0", "induction", "mrd-negativity", "remission", "In QuANTUM-First for newly diagnosed acute myeloid leukaemia with an internal tandem duplication in FLT3, among people in composite remission with wild-type NPM1, 17.2% with quizartinib plus chemotherapy and 12.5% with placebo plus chemotherapy had no measurable residual disease at the end of induction."],
    ["41052406-npm-negative-1", "induction", "mrd-negativity", "remission", "In QuANTUM-First for newly diagnosed acute myeloid leukaemia with an internal tandem duplication in FLT3, among people in composite remission with mutated NPM1, 25.3% with quizartinib plus chemotherapy and 12.7% with placebo plus chemotherapy had no measurable residual disease at the end of induction."],
    ["41052406-prognosis-0", "marker", "overall-survival", "prognosis", "In QuANTUM-First for newly diagnosed acute myeloid leukaemia with an internal tandem duplication in FLT3, the hazard ratio for death in complete remission was 0.627 (95% confidence interval 0.427 to 0.922) for negative versus positive residual disease after induction at the threshold of one part in ten thousand, pooling both treatment arms."],
    ["41052406-prognosis-1", "marker", "overall-survival", "prognosis", "In QuANTUM-First for newly diagnosed acute myeloid leukaemia with an internal tandem duplication in FLT3, the hazard ratio for death in complete remission was 0.789 (95% confidence interval 0.470 to 1.323) for negative versus positive residual disease after induction at the threshold of any detectable clone, pooling both treatment arms."],
    ["41052406-length-0-0", "induction", "complete-response", "length", "In QuANTUM-First for newly diagnosed acute myeloid leukaemia with an internal tandem duplication in FLT3, 76 of 134 on quizartinib plus chemotherapy and 78 of 130 on placebo plus chemotherapy had complete remission by the end of induction in the group with insertion lengths below the median."],
    ["41052406-length-1-0", "induction", "complete-response", "length", "In QuANTUM-First for newly diagnosed acute myeloid leukaemia with an internal tandem duplication in FLT3, 71 of 133 on quizartinib plus chemotherapy and 72 of 141 on placebo plus chemotherapy had complete remission by the end of induction in the group with insertion lengths at or above the median."],
    ["41052406-length-0-2", "induction", "mrd-negativity", "length", "In QuANTUM-First for newly diagnosed acute myeloid leukaemia with an internal tandem duplication in FLT3, 40 of 134 on quizartinib plus chemotherapy and 32 of 130 on placebo plus chemotherapy had no measurable residual disease by the end of induction in the group with insertion lengths below the median."],
    ["41052406-length-1-2", "induction", "mrd-negativity", "length", "In QuANTUM-First for newly diagnosed acute myeloid leukaemia with an internal tandem duplication in FLT3, 28 of 133 on quizartinib plus chemotherapy and 27 of 141 on placebo plus chemotherapy had no measurable residual disease by the end of induction in the group with insertion lengths at or above the median."],
    ["41052406-shift-6-0-0", "induction", "mrd-negativity", "shift", "In QuANTUM-First for newly diagnosed acute myeloid leukaemia with an internal tandem duplication in FLT3, among those with a transplant in first complete remission, residual disease changed from positive after induction to negative during consolidation or maintenance in 26 of 27 on quizartinib and 21 of 26 on placebo with chemotherapy. The threshold was one part in ten thousand."],
    ["41052406-shift-6-1-0", "induction", "mrd-negativity", "shift", "In QuANTUM-First for newly diagnosed acute myeloid leukaemia with an internal tandem duplication in FLT3, among those without a transplant in first complete remission, residual disease changed from positive after induction to negative during consolidation or maintenance in 21 of 25 on quizartinib and 16 of 29 on placebo with chemotherapy. The threshold was one part in ten thousand."],
    ["41052406-shift-7-0-0", "induction", "mrd-negativity", "shift", "In QuANTUM-First for newly diagnosed acute myeloid leukaemia with an internal tandem duplication in FLT3, among those with a transplant in first complete remission, residual disease changed from positive after induction to negative during consolidation or maintenance in 38 of 46 on quizartinib and 30 of 40 on placebo with chemotherapy. The threshold was any detectable clone."],
    ["41052406-shift-7-1-0", "induction", "mrd-negativity", "shift", "In QuANTUM-First for newly diagnosed acute myeloid leukaemia with an internal tandem duplication in FLT3, among those without a transplant in first complete remission, residual disease changed from positive after induction to negative during consolidation or maintenance in 26 of 37 on quizartinib and 22 of 40 on placebo with chemotherapy. The threshold was any detectable clone."],
    ["41052406-shift-8-0-0", "induction", "mrd-negativity", "shift", "In QuANTUM-First for newly diagnosed acute myeloid leukaemia with an internal tandem duplication in FLT3, among those with a transplant in first composite complete remission, residual disease changed from positive after induction to negative during consolidation or maintenance in 37 of 41 on quizartinib and 29 of 36 on placebo with chemotherapy. The threshold was one part in ten thousand."],
    ["41052406-shift-8-1-0", "induction", "mrd-negativity", "shift", "In QuANTUM-First for newly diagnosed acute myeloid leukaemia with an internal tandem duplication in FLT3, among those without a transplant in first composite complete remission, residual disease changed from positive after induction to negative during consolidation or maintenance in 24 of 29 on quizartinib and 17 of 32 on placebo with chemotherapy. The threshold was one part in ten thousand."],
    ["41052406-shift-9-0-0", "induction", "mrd-negativity", "shift", "In QuANTUM-First for newly diagnosed acute myeloid leukaemia with an internal tandem duplication in FLT3, among those with a transplant in first composite complete remission, residual disease changed from positive after induction to negative during consolidation or maintenance in 50 of 62 on quizartinib and 39 of 53 on placebo with chemotherapy. The threshold was any detectable clone."],
    ["41052406-shift-9-1-0", "induction", "mrd-negativity", "shift", "In QuANTUM-First for newly diagnosed acute myeloid leukaemia with an internal tandem duplication in FLT3, among those without a transplant in first composite complete remission, residual disease changed from positive after induction to negative during consolidation or maintenance in 29 of 42 on quizartinib and 27 of 47 on placebo with chemotherapy. The threshold was any detectable clone."],
  ],
});
