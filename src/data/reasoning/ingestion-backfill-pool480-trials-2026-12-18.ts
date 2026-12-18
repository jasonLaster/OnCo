import type { ResultBindingInput } from "@/lib/reasoning/argument";
import batch from "../paper-results-fulltext-pool480-trials-2026-12-18.json";
import { DEFAULT_RULES, definePool, type IngestionPool, type PoolDesign } from "./ingestion-pool";

const induction = {
  slice: "aml-mds-treatment", population: { cancer: "aml", treatmentFitness: ["fit"] },
  intervention: ["daunorubicin", "cytarabine", "gemtuzumab-ozogamicin"], comparator: ["cpx-351"],
  comparatorKind: "active", regimen: "Conventional induction with gemtuzumab unless liver function prevented it, versus liposomal induction",
} as const satisfies PoolDesign;
const pancreatic = {
  slice: "pancreatic-first", population: { cancer: "pancreatic", resectability: ["locally-advanced", "metastatic"] },
  intervention: ["liposomal-irinotecan", "fluorouracil", "leucovorin"], comparator: [], comparatorKind: "none",
  regimen: "Second-line treatment after gemcitabine and nab-paclitaxel",
} as const satisfies PoolDesign;
const designs = {
  induction,
  liposomal: { ...induction, intervention: induction.comparator, comparator: induction.intervention,
    regimen: "Liposomal induction versus conventional induction with gemtuzumab unless liver function prevented it" },
  pancreatic,
  duration: { ...pancreatic, comparatorKind: "observation", regimen: "Second-line treatment by longest versus shortest first-line treatment duration" },
  baseline: { ...pancreatic, comparatorKind: "observation", regimen: "Second-line treatment by baseline characteristics" },
  score: {
    slice: "dlbcl-treatment", population: { cancer: "dlbcl", dlbclLine: ["first-line"] },
    intervention: ["rituximab", "cyclophosphamide", "doxorubicin", "vincristine", "prednisone"],
    comparator: [], comparatorKind: "observation", regimen: "Prognosis by plasma NMR score among responders to first-line R-CHOP",
  },
  lymphoma: {
    slice: "dlbcl-treatment", population: { cancer: "dlbcl", dlbclLine: ["first-line"] },
    intervention: ["rituximab", "cyclophosphamide", "doxorubicin", "vincristine", "prednisone"],
    comparator: [], comparatorKind: "none", regimen: "Responders to R-CHOP with high plasma NMR scores",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  induction: "Recruitment slowed during the pandemic. Investigators changed the primary endpoint to event-free survival and closed the comparison below target. Some people in the conventional arm could not receive gemtuzumab.",
  response: "The comparison closed early. Complete remission with incomplete blood count recovery was included in the combined response measure.",
  mrd: "Only evaluable patients contributed. The paper distinguishes no detectable residual disease from a low level of residual disease.",
  mortality: "The number of early deaths was small. The table and prose label the ratio differently, so the counts are the clearest comparison.",
  genetics: "The mutation analysis was exploratory and the groups can overlap. An effect within one group cannot establish that the treatment works differently by mutation.",
  marker: "Only responders with stored plasma were studied. The researchers chose and tested the thresholds within the trial and the high-score group was small.",
  overall: "Everyone received the same second-line regimen. The study cannot estimate the benefit compared with supportive care.",
  survival: "The abstract and the supplement agree on this estimate. Another section gives a slightly different median and upper confidence limit without explaining why.",
  duration: "The first treatment duration was observed. Comparing the longest and shortest groups leaves out the middle group and cannot rule out other differences in prognosis.",
  baseline: "These comparisons were post hoc. The adjusted models used people with the necessary measurements and cannot show which treatment would work better.",
  toxicity: "The supplement lists reasons for stopping treatment without separating each side effect or its severity.",
};
const mixed = "The induction comparison included fit older adults with untreated acute myeloid leukaemia or high-risk myelodysplastic syndrome. The estimate pools both diagnoses.";
const pool = definePool({
  pool: 480, results: batch, designs, limits,
  additions: {
    "aml-mds-treatment": {
      cohorts: [
        { id: "p480-aml18", trial: "ncri-aml18", n: 439, description: "AML18 induction comparison, including high-risk myelodysplastic syndrome" },
        { id: "p480-aml18-molecular", n: 404, containedIn: "p480-aml18", description: "Participants with mutation panel data" },
        { id: "p480-aml18-npm", n: 97, containedIn: "p480-aml18-molecular", description: "NPM1 mutation" },
        { id: "p480-aml18-flt", n: 66, containedIn: "p480-aml18-molecular", description: "FLT3 mutation" },
        { id: "p480-aml18-mds", n: 243, containedIn: "p480-aml18-molecular", description: "MDS-related mutations, including those with NPM1 or FLT3 mutations" },
        { id: "p480-aml18-joint", n: 199, containedIn: "p480-aml18-mds", description: "MDS-related mutations without NPM1 or FLT3 mutations" },
        { id: "p480-aml18-others", containedIn: "p480-aml18-molecular", description: "Remaining participants in the joint molecular comparison" },
        { id: "p480-aml18-mrd", n: 404, containedIn: "p480-aml18", description: "Evaluable for the composite remission endpoint after the first course" },
        { id: "p480-aml18-remission", containedIn: "p480-aml18", description: "Complete remission with or without full count recovery after induction" },
        { id: "p480-aml18-early", containedIn: "p480-aml18-remission", description: "In remission by day fifty" },
        { id: "p480-aml18-mrd-remission", n: 191, containedIn: ["p480-aml18-mrd", "p480-aml18-early"], description: "In remission with residual disease results after course one" },
        { id: "p480-aml18-transplant", n: 137, containedIn: "p480-aml18-remission", description: "Transplant in first remission" },
        { id: "p480-aml18-second", n: 107, containedIn: "p480-aml18", description: "CPX recipients randomised again to standard or intensified treatment" },
      ], bindings: [], claims: [], defeaters: [],
    },
    "dlbcl-treatment": {
      cohorts: [
        { id: "p480-remarc-randomised", trial: "remarc", n: 650, description: "REMARC responders randomised to maintenance or placebo" },
        { id: "p480-remarc", n: 154, containedIn: "p480-remarc-randomised", description: "REMARC responders with diagnostic plasma" },
        { id: "p480-remarc-high", n: 15, containedIn: "p480-remarc", description: "High NMR score" },
        { id: "p480-remarc-cr", n: 131, containedIn: "p480-remarc", description: "Complete response to R-CHOP" },
        { id: "p480-remarc-pr", n: 23, containedIn: "p480-remarc", description: "Partial response to R-CHOP" },
      ], bindings: [], claims: [], defeaters: [],
    },
    "pancreatic-first": {
      cohorts: [
        { id: "p480-predict-enrolled", trial: "predict-aio-pak", n: 151, description: "PREDICT participants enrolled at German sites" },
        { id: "p480-predict", n: 146, containedIn: "p480-predict-enrolled", description: "Received at least one dose of second-line therapy" },
        { id: "p480-predict-extremes", containedIn: "p480-predict", description: "Longest and shortest first-line treatment duration groups" },
        { id: "p480-predict-gmi", n: 77, containedIn: "p480-predict", description: "Documented progression on both lines" },
        { id: "p480-predict-adjusted", n: 106, containedIn: "p480-predict", description: "Participants in multivariable survival and treatment failure models" },
      ], bindings: [], claims: [], defeaters: [],
    },
  },
  rules: {
    kind(r, c) {
      if (r.endpointType === "safety") return "safety";
      if (c.design.slice === "aml-mds-treatment") return "effect";
      return r.groupBasis === "single-group" ? "rate" : "prognosis";
    },
    inference(r, c) {
      if (c.design.slice === "aml-mds-treatment") return DEFAULT_RULES.inference(r, c);
      return r.groupBasis === "single-group" ? "single-arm" : "prognostic-association";
    },
    applicability(r, c) {
      const notes = DEFAULT_RULES.applicability(r, c);
      if (c.design.slice === "aml-mds-treatment") notes.cancer = mixed;
      // REMARC assessed response before maintenance randomisation. Only the induction comparison
      // selects patients by response to the treatment they had already been assigned.
      if (r.groupBasis === "assigned-treatment" && r.subgroup?.basis === "observed-outcome") notes["post-randomization"] = "Response and availability of test results after treatment can change who enters this comparison.";
      return notes;
    },
    uncontrolled: {
      when: (_, c) => c.design.comparatorKind === "none",
      note: "There was no separate control group for this estimate.",
    },
  },
  // Infection and precancer in placebo recipients do not describe an anal cancer treatment population.
  readings: [
    ["41056515-os-high", "lymphoma", "overall-survival", "marker",
      "In REMARC, median survival from randomisation was 39.7 months for the 15 people with a high blood metabolite score whose diffuse large B-cell lymphoma responded to first-line R-CHOP."],
    ["41056515-pfs-high", "lymphoma", "progression-free-survival", "marker",
      "In REMARC, the 15 people with a high blood metabolite score whose diffuse large B-cell lymphoma responded to first-line R-CHOP had median progression-free survival of 15.4 months from randomisation."],
    ["41056515-os-nmr", "score", "overall-survival", "marker",
      "In REMARC, overall survival differed across plasma metabolite score groups among 154 people whose diffuse large B-cell lymphoma responded to first-line R-CHOP (log-rank p < 0.0001)."],
    ["41056515-pfs-nmr", "score", "progression-free-survival", "marker",
      "In REMARC, progression-free survival differed across plasma metabolite score groups among 154 people whose diffuse large B-cell lymphoma responded to first-line R-CHOP (log-rank p = 0.0003)."],
    ["41056515-os-nmr-cr", "score", "overall-survival", "marker",
      "Among 131 people in REMARC whose diffuse large B-cell lymphoma responded completely to first-line R-CHOP, a high plasma metabolite score was associated with shorter overall survival (p = 0.0011)."],
    ["41056515-pfs-nmr-cr", "score", "progression-free-survival", "marker",
      "Among 131 people in REMARC whose diffuse large B-cell lymphoma responded completely to first-line R-CHOP, a high plasma metabolite score was associated with shorter progression-free survival (p = 0.0189)."],
    ["41056515-os-nmr-pr", "score", "overall-survival", "marker",
      "Among 23 people in REMARC whose diffuse large B-cell lymphoma responded partially to first-line R-CHOP, a high plasma metabolite score was associated with shorter overall survival (p = 0.0219)."],
    ["41087530-ttf", "pancreatic", "treatment-discontinuation", "overall",
      "In PREDICT, the 146 people treated for advanced pancreatic cancer with second-line liposomal irinotecan, fluorouracil and folinic acid had a median of 3.71 months from consent to permanent treatment discontinuation."],
    ["41087530-ttf-tertiles", "duration", "treatment-discontinuation", "duration",
      "In PREDICT for advanced pancreatic cancer, median time to stopping second-line liposomal irinotecan, fluorouracil and folinic acid was 3.22 months for the 50 people with the longest first treatment and 2.83 months for the 49 with the shortest. The difference was uncertain."],
    ["41087530-ttf-tertiles-hr", "duration", "treatment-discontinuation", "duration",
      "In PREDICT for advanced pancreatic cancer, the hazard ratio for stopping second-line liposomal irinotecan, fluorouracil and folinic acid was 0.95 for the longest versus shortest first treatment (95% confidence interval 0.63 to 1.43, which crosses no effect)."],
    ["41087530-os", "pancreatic", "overall-survival", "survival",
      "In PREDICT for advanced pancreatic cancer, median survival from consent was 7.72 months among 146 people given second-line liposomal irinotecan, fluorouracil and folinic acid."],
    ["41087530-os-tertiles", "duration", "overall-survival", "duration",
      "In PREDICT for advanced pancreatic cancer treated with second-line liposomal irinotecan, fluorouracil and folinic acid, median survival was 6.41 months for the 50 people with the longest first treatment and 8.08 months for the 49 with the shortest. The difference was uncertain."],
    ["41087530-os-tertiles-hr", "duration", "overall-survival", "duration",
      "In PREDICT for advanced pancreatic cancer treated with second-line liposomal irinotecan, fluorouracil and folinic acid, the death hazard ratio for the longest versus shortest first treatment was 0.93 (95% confidence interval 0.58 to 1.47, which crosses no effect)."],
    ["41087530-stop-toxicity", "pancreatic", "treatment-discontinuation", "toxicity",
      "In PREDICT, 8 of 146 people treated for advanced pancreatic cancer stopped second-line liposomal irinotecan, fluorouracil and folinic acid because of adverse events or toxicity."],
    ["41087530-ttf-six", "pancreatic", "treatment-discontinuation", "overall",
      "In PREDICT, an estimated 28.3% of 146 people receiving second-line liposomal irinotecan, fluorouracil and folinic acid for advanced pancreatic cancer were still on treatment six months after consent."],
    ["41087530-os-six", "pancreatic", "overall-survival", "overall",
      "In PREDICT, an estimated 60.5% of 146 people receiving second-line liposomal irinotecan, fluorouracil and folinic acid for advanced pancreatic cancer were alive six months after consent."],
    ["41087530-ttf-ca-adjusted", "baseline", "treatment-discontinuation", "baseline",
      "In PREDICT for advanced pancreatic cancer treated with second-line liposomal irinotecan, fluorouracil and folinic acid, the adjusted hazard ratio for permanent treatment discontinuation with higher versus lower baseline CA 19-9 was 1.18 (95% confidence interval 0.75 to 1.87, which crosses no effect)."],
    ["41087530-os-ca-adjusted", "baseline", "overall-survival", "baseline",
      "In PREDICT for advanced pancreatic cancer treated with second-line liposomal irinotecan, fluorouracil and folinic acid, the adjusted hazard ratio for death with higher versus lower baseline CA 19-9 was 1.22 (95% confidence interval 0.74 to 2.02, which crosses no effect)."],
    ["41087530-ttf-crp-adjusted", "baseline", "treatment-discontinuation", "baseline",
      "In PREDICT for advanced pancreatic cancer treated with second-line liposomal irinotecan, fluorouracil and folinic acid, the adjusted hazard ratio for permanent treatment discontinuation with elevated versus lower C-reactive protein was 1.76 (95% confidence interval 1.1 to 2.84)."],
    ["41087530-os-crp-adjusted", "baseline", "overall-survival", "baseline",
      "In PREDICT for advanced pancreatic cancer treated with second-line liposomal irinotecan, fluorouracil and folinic acid, the adjusted hazard ratio for death with elevated versus lower C-reactive protein was 2.21 (95% confidence interval 1.29 to 3.77)."],
    ["41087530-ttf-ecog-adjusted", "baseline", "treatment-discontinuation", "baseline",
      "In PREDICT for advanced pancreatic cancer treated with second-line liposomal irinotecan, fluorouracil and folinic acid, the adjusted hazard ratio for permanent treatment discontinuation with restricted versus fully active performance status was 1.23 (95% confidence interval 0.8 to 1.87, which crosses no effect)."],
    ["41087530-os-ecog-adjusted", "baseline", "overall-survival", "baseline",
      "In PREDICT for advanced pancreatic cancer treated with second-line liposomal irinotecan, fluorouracil and folinic acid, the adjusted hazard ratio for death with restricted versus fully active performance status was 2.3 (95% confidence interval 1.4 to 3.76)."],
    ["41087530-ttf-neutrophils-adjusted", "baseline", "treatment-discontinuation", "baseline",
      "In PREDICT for advanced pancreatic cancer treated with second-line liposomal irinotecan, fluorouracil and folinic acid, the adjusted hazard ratio for permanent treatment discontinuation with abnormal versus normal neutrophil count was 2.16 (95% confidence interval 1.32 to 3.55)."],
    ["41087530-os-neutrophils-adjusted", "baseline", "overall-survival", "baseline",
      "In PREDICT for advanced pancreatic cancer treated with second-line liposomal irinotecan, fluorouracil and folinic acid, the adjusted hazard ratio for death with abnormal versus normal neutrophil count was 2.74 (95% confidence interval 1.62 to 4.65)."],
    ["41087530-ttf-liver-adjusted", "baseline", "treatment-discontinuation", "baseline",
      "In PREDICT for advanced pancreatic cancer treated with second-line liposomal irinotecan, fluorouracil and folinic acid, the adjusted hazard ratio for permanent treatment discontinuation with liver metastases versus none was 1.57 (95% confidence interval 1.0 to 2.46)."],
    ["41087530-os-liver-adjusted", "baseline", "overall-survival", "baseline",
      "In PREDICT for advanced pancreatic cancer treated with second-line liposomal irinotecan, fluorouracil and folinic acid, the adjusted hazard ratio for death with liver metastases versus none was 1.73 (95% confidence interval 1.05 to 2.86)."],
    ["41237344-efs", "induction", "event-free-survival", "induction",
      "In AML18, fit older adults with untreated AML or high-risk myelodysplastic syndrome assigned to conventional induction, usually with gemtuzumab, had a lower hazard of treatment failure, relapse or death than those assigned to CPX-351 (hazard ratio 0.73, 95% confidence interval 0.57 to 0.93)."],
    ["41237344-efs-three", "induction", "event-free-survival", "induction",
      "In AML18, fit older adults with untreated AML or high-risk myelodysplastic syndrome had estimated three-year event-free survival of 34% among 144 assigned to conventional induction, usually with gemtuzumab, and 27% among 295 assigned to CPX-351."],
    ["41237344-os", "induction", "overall-survival", "induction",
      "In AML18, fit older adults with untreated AML or high-risk myelodysplastic syndrome assigned to conventional induction, usually with gemtuzumab, had a lower hazard of death than those assigned to CPX-351 (hazard ratio 0.62, 95% confidence interval 0.46 to 0.83)."],
    ["41237344-os-three", "induction", "overall-survival", "induction",
      "In AML18, fit older adults with untreated AML or high-risk myelodysplastic syndrome had estimated three-year survival of 52% among 144 assigned to conventional induction, usually with gemtuzumab, and 35% among 295 assigned to CPX-351."],
    ["41237344-os-mds", "liposomal", "overall-survival", "genetics",
      "In the exploratory AML18 analysis of older adults with untreated AML or high-risk myelodysplastic syndrome, the death hazard ratio for CPX-351 versus conventional induction, usually with gemtuzumab, was 1.4 among people with MDS-related mutations (95% confidence interval 0.97 to 2.03, which crosses no effect)."],
    ["41237344-os-npm", "liposomal", "overall-survival", "genetics",
      "In the exploratory AML18 analysis of older adults with untreated AML or high-risk myelodysplastic syndrome, the death hazard ratio for CPX-351 versus conventional induction, usually with gemtuzumab, was 2.83 among people with NPM1 mutations (95% confidence interval 1.17 to 6.82)."],
    ["41237344-os-flt", "liposomal", "overall-survival", "genetics",
      "In the exploratory AML18 analysis of older adults with untreated AML or high-risk myelodysplastic syndrome, the death hazard ratio for CPX-351 versus conventional induction, usually with gemtuzumab, was 2.14 among people with FLT3 mutations (95% confidence interval 0.98 to 4.68, which crosses no effect)."],
    ["41237344-os-joint", "liposomal", "overall-survival", "genetics",
      "In the exploratory AML18 analysis of older adults with untreated AML or high-risk myelodysplastic syndrome, the death hazard ratio for CPX-351 versus conventional induction, usually with gemtuzumab, was 1.09 among people with MDS-related mutations and wild-type NPM1 and FLT3 (95% confidence interval 0.73 to 1.62, which crosses no effect)."],
    ["41237344-os-others", "liposomal", "overall-survival", "genetics",
      "In the exploratory AML18 analysis of older adults with untreated AML or high-risk myelodysplastic syndrome, the death hazard ratio for CPX-351 versus conventional induction, usually with gemtuzumab, was 2.08 among people outside the group with MDS-related mutations and wild-type NPM1 and FLT3 (95% confidence interval 1.29 to 3.37)."],
    ["41237344-response-3", "liposomal", "objective-response", "response",
      "In AML18 for fit older adults with untreated AML or high-risk myelodysplastic syndrome, investigators recorded complete remission with or without full blood count recovery after induction in 230 of 295 assigned to CPX-351 and 122 of 144 assigned to conventional induction, usually with gemtuzumab."],
    ["41237344-response-4", "liposomal", "complete-response", "response",
      "In AML18 for fit older adults with untreated AML or high-risk myelodysplastic syndrome, investigators recorded complete remission after induction in 201 of 295 assigned to CPX-351 and 113 of 144 assigned to conventional induction, usually with gemtuzumab."],
    ["41237344-response-5", "liposomal", "objective-response", "response",
      "In AML18 for fit older adults with untreated AML or high-risk myelodysplastic syndrome, investigators recorded complete remission with or without full blood count recovery after the first course in 140 of 295 assigned to CPX-351 and 86 of 144 assigned to conventional induction, usually with gemtuzumab."],
    ["41237344-response-6", "liposomal", "complete-response", "response",
      "In AML18 for fit older adults with untreated AML or high-risk myelodysplastic syndrome, investigators recorded complete remission after the first course in 115 of 295 assigned to CPX-351 and 73 of 144 assigned to conventional induction, usually with gemtuzumab."],
    ["41237344-response-11", "liposomal", "mrd-negative-complete-response", "mrd",
      "In AML18 for fit older adults with untreated AML or high-risk myelodysplastic syndrome, investigators recorded complete remission with undetectable residual disease after the first course among evaluable patients in 66 of 273 assigned to CPX-351 and 48 of 131 assigned to conventional induction, usually with gemtuzumab."],
    ["41237344-response-15", "liposomal", "mrd-negativity", "mrd",
      "In AML18 for fit older adults with untreated AML or high-risk myelodysplastic syndrome, investigators recorded undetectable residual disease among people in remission with test results after the first course in 68 of 118 assigned to CPX-351 and 50 of 73 assigned to conventional induction, usually with gemtuzumab."],
    ["41237344-response-18", "liposomal", "early-death", "mortality",
      "In AML18 for fit older adults with untreated AML or high-risk myelodysplastic syndrome, investigators recorded death by day 30 in 20 of 295 assigned to CPX-351 and 6 of 144 assigned to conventional induction, usually with gemtuzumab."],
    ["41237344-response-19", "liposomal", "early-death", "mortality",
      "In AML18 for fit older adults with untreated AML or high-risk myelodysplastic syndrome, investigators recorded death by day 60 in 32 of 295 assigned to CPX-351 and 6 of 144 assigned to conventional induction, usually with gemtuzumab."],
    ["41237344-response-20", "liposomal", "treatment-received", "induction",
      "In AML18 for fit older adults with untreated AML or high-risk myelodysplastic syndrome, investigators recorded an allogeneic stem cell transplant in 108 of 295 assigned to CPX-351 and 54 of 144 assigned to conventional induction, usually with gemtuzumab."],
    ["41237344-os-interaction", "liposomal", "overall-survival", "genetics",
      "In AML18 for older adults with untreated AML or high-risk myelodysplastic syndrome, the exploratory comparison of CPX-351 with conventional induction, usually with gemtuzumab, suggested different survival effects for people with MDS-related mutations and wild-type NPM1 and FLT3 versus everyone else tested (heterogeneity p = 0.038)."],
  ],
});

// PoolDesign uses one situation for the claim. The induction evidence spans both diagnoses.
export const pool480: IngestionPool = {
  results: pool.results,
  append(name, slice, results) {
    const start = slice.bindings.length;
    pool.append(name, slice, results);
    if (name !== induction.slice) return;
    const added = slice.bindings.slice(start) as ResultBindingInput[];
    slice.bindings = [
      ...slice.bindings.slice(0, start),
      ...added.map(binding => ({
        ...binding,
        population: [induction.population, { cancer: "mds-higher-risk", treatmentFitness: ["fit"] }],
      } satisfies ResultBindingInput)),
    ];
  },
};
