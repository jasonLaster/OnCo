import type { ResultBindingInput } from "@/lib/reasoning/argument-schema";
import batch from "../paper-results-fulltext-pool482-trials-2026-12-18.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const aramisSurvival = {
  population: { cancer: "prostate", prostateDiseaseState: ["nmcrpc"] },
  endpoint: "overall-survival", intervention: ["darolutamide"], comparator: [],
  comparatorKind: "placebo", regimen: "continued-androgen-deprivation",
} satisfies Omit<ResultBindingInput, "result">;
const postHoc = "The researchers compared these groups after the trial began.";

const additions = {
  "metastatic-prostate": {
    cohorts: [
      { id: "p482-ar-all", trial: "aramis", description: "ARAMIS randomised population", n: 1509 },
      { id: "p482-ar-known", description: "ARAMIS with known local treatment history", containedIn: "p482-ar-all", n: 1508 },
      { id: "p482-ar-prior", description: "Prior prostatectomy or radiotherapy", containedIn: "p482-ar-known", n: 639 },
      { id: "p482-ar-rp", description: "Prior prostatectomy", containedIn: "p482-ar-prior", n: 373 },
      { id: "p482-ar-rt", description: "Prior radiotherapy", containedIn: "p482-ar-prior", n: 266 },
      { id: "p482-ar-none", description: "Neither prior treatment", containedIn: "p482-ar-known", n: 869 },
      { id: "p482-ar-safe-prior", description: "Treated patients with prior local therapy", containedIn: "p482-ar-prior", n: 638 },
    ],
    // The groups are disjoint. Only the interaction compares the treatment effects.
    bindings: [
      { ...aramisSurvival, result: "41450200-os-prior" },
      { ...aramisSurvival, result: "41450200-os-none" },
      { ...aramisSurvival, result: "41450200-os-interaction" },
    ],
    claims: [{
      id: "p482-aramis-survival-by-local-therapy", kind: "effect", situation: aramisSurvival.population,
      intervention: ["darolutamide"], comparator: [], regimen: aramisSurvival.regimen,
      outcome: { endpoint: "overall-survival", timeOrigin: "not-stated" },
      statement: "In ARAMIS, men with non-metastatic castration-resistant prostate cancer continued hormone therapy. For darolutamide versus placebo, the hazard ratio for death was 0.80 (95% confidence interval 0.50 to 1.30) after prior prostatectomy or radiotherapy and 0.67 (0.50 to 0.90) without either. The interaction estimate of 1.19 (0.69 to 2.08) leaves it unclear whether previous local treatment changed the effect.",
      evidence: [
        {
          result: "41450200-os-prior", direction: "supports", inference: "randomized-subgroup",
          applicability: { subgroup: "These men had local treatment before trial entry.", analysis: postHoc, imprecise: "The interval crosses no effect." },
        },
        {
          result: "41450200-os-none", direction: "supports", inference: "randomized-subgroup",
          applicability: { subgroup: "These men had neither local treatment before trial entry.", analysis: postHoc },
        },
        {
          result: "41450200-os-interaction", direction: "supports", inference: "randomized-subgroup",
          applicability: { analysis: postHoc, imprecise: "The interaction interval crosses no effect and allows differences in either direction." },
          overlapNote: "The interaction reuses both groups to test whether their treatment effects differ.",
        },
      ],
    }],
    defeaters: [{
      id: "p482-aramis-survival-by-local-therapy-limit", target: { claim: "p482-aramis-survival-by-local-therapy" },
      kind: "undermining", status: "residual", basis: { result: "41450200-os-interaction" },
      statement: "Earlier local therapy was not randomised. The post hoc comparison cannot establish that the effects are the same in both groups.",
    }],
  },
  "oesophageal-treatment": {
    cohorts: [
      { id: "p482-es", trial: "sichuan-escc", description: "Sichuan randomised population", n: 245 },
      { id: "p482-es-operated", description: "Analysed after surgery", containedIn: "p482-es", n: 230 },
      { id: "p482-es-r0", description: "Surgery with clear margins", containedIn: "p482-es-operated", n: 224 },
      { id: "p482-es-pre", description: "Operated after preoperative chemoradiotherapy", containedIn: "p482-es-operated", n: 118 },
      { id: "p482-es-post", description: "Operated in the surgery-first group", containedIn: "p482-es-operated", n: 112 },
      { id: "p482-es-pre-r0", description: "Clear margins after preoperative treatment", containedIn: ["p482-es-pre", "p482-es-r0"], n: 116 },
      { id: "p482-es-safe", description: "Patients in the toxicity comparison", containedIn: "p482-es-operated", n: 221 },
      { id: "p482-es-late", description: "Clinical stage III to IVA", containedIn: "p482-es-operated", n: 159 },
      { id: "p482-es-late-r0", description: "Clinical stage III to IVA with clear margins", containedIn: ["p482-es-late", "p482-es-r0"] },
    ], bindings: [], claims: [], defeaters: [],
  },
  "aml-mds-treatment": {
    cohorts: [
      { id: "p482-cbf", trial: "amlsg-21-13", description: "AMLSG intention-to-treat population", n: 202 },
      { id: "p482-cbf-safe", description: "Patients starting trial treatment", containedIn: "p482-cbf", n: 200 },
      { id: "p482-cbf-cr", description: "Remission with or without complete count recovery", containedIn: "p482-cbf", n: 189 },
      { id: "p482-cbf-landmark", description: "In remission at the end of consolidation", containedIn: "p482-cbf", n: 130 },
      { id: "p482-dd", trial: "daunodouble", description: "DaunoDouble initial dose randomisation cohort", n: 317 },
    ], bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

const escc = {
  cancer: "esophageal", phase: ["neoadjuvant"], resectability: ["resectable"], oesophagealHistology: ["squamous"],
} as const;
const preoperative = ["carboplatin", "paclitaxel", { kind: "radiotherapy", id: "preoperative-radiotherapy" }, { kind: "procedure", id: "resection" }] as const;
const designs = {
  ar: {
    slice: "metastatic-prostate", population: { cancer: "prostate", prostateDiseaseState: ["nmcrpc"] },
    intervention: ["darolutamide"], comparator: [], comparatorKind: "placebo", regimen: "continued-androgen-deprivation",
  },
  es: {
    slice: "oesophageal-treatment", population: escc, intervention: preoperative,
    comparator: [{ kind: "procedure", id: "resection" }, { kind: "strategy", id: "planned-adjuvant-therapy" }], comparatorKind: "active",
  },
  pre: { slice: "oesophageal-treatment", population: escc, intervention: preoperative, comparator: [], comparatorKind: "none" },
  response: {
    slice: "oesophageal-treatment", population: escc,
    intervention: [{ kind: "observation", id: "pathological-complete-response" }],
    comparator: [{ kind: "observation", id: "residual-disease" }], comparatorKind: "observation",
    regimen: "after-neoadjuvant-chemoradiotherapy-and-resection",
  },
  cbf: {
    slice: "aml-mds-treatment", population: { cancer: "aml", amlSetting: ["newly-diagnosed"], treatmentFitness: ["fit"] },
    intervention: ["daunorubicin", "cytarabine", "dasatinib"], comparator: ["daunorubicin", "cytarabine"], comparatorKind: "active",
    regimen: "intensive-chemotherapy-with-or-without-dasatinib-including-maintenance",
  },
  dd: {
    slice: "aml-mds-treatment", population: { cancer: "aml", amlSetting: ["newly-diagnosed"] },
    intervention: ["daunorubicin", "cytarabine"], comparator: ["daunorubicin", "cytarabine"], comparatorKind: "active",
    regimen: "daunorubicin-60-vs-90-mg-per-square-metre",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  prior: "This post hoc analysis grouped men by earlier local treatment. Differences in the estimates do not show that prior treatment changed the effect of darolutamide.",
  arSafety: "The comparison was post hoc and included only men who took study treatment. An event during treatment may have other causes.",
  es: "This single-centre trial excluded patients after randomisation. Many people assigned to postoperative treatment did not complete the planned regimen.",
  margins: "Only patients whose surgery left clear margins contributed. The publication starts follow-up at surgery, although the protocol specified randomisation.",
  stage: "These estimates come from a clinical stage subgroup after exclusions. The study did not show that stage changed the treatment effect.",
  response: "Response was known only after surgery. Groups defined by response may differ in other ways and cannot tell us who would benefit before treatment.",
  responseDfs: "Response was measured after treatment. This comparison includes only patients whose surgery left clear margins and cannot establish a treatment effect.",
  pcr: "Only people who went on to surgery could have their response assessed.",
  toxicity: "The postoperative group includes only people who received adjuvant therapy. The appendix reports a single test across grades.",
  surgery: "The analysis excludes people who did not reach surgery and comes from one centre.",
  main: "This open-label trial enrolled fit adults with core-binding factor leukaemia. The main outcome included persistence or return of molecular evidence of disease.",
  alternate: "This exploratory analysis excluded molecular persistence and relapse. It uses the same patients as the primary analysis.",
  secondary: "This was an exploratory secondary outcome in fit adults with core-binding factor leukaemia. The trial was designed around event-free survival.",
  remission: "Only patients who reached remission were included. This exploratory analysis starts at remission, after treatment assignment.",
  toxicityAml: "These are observations during treatment in an open-label trial. They do not establish what caused each event.",
  heart: "Repeated heart tests were missing for many patients. These early measures do not establish the long-term risk of heart failure.",
  early: "The early deaths were few and the investigators attributed none to a cardiac cause.",
};

export const pool482 = definePool({
  pool: 482, results: batch, additions, designs, limits,
  rules: {
    kind: (r) => r.endpointType === "safety" ? "safety" : r.groupBasis === "observed-outcome" ? "prognosis" : r.groupBasis === "single-group" ? "rate" : "effect",
    inference: (r) => r.groupBasis === "observed-outcome" ? "prognostic-association" : r.groupBasis === "single-group" ? "single-arm" :
      r.endpointType === "safety" ? "rate-description" : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
    uncontrolled: { when: r => r.groupBasis === "single-group", note: "There was no separate control group for this response rate." },
  },
  readings: [
    ["41450200-mfs-prior", "ar", "distant-disease-free-survival", "prior", "In ARAMIS, men with non-metastatic castration-resistant prostate cancer after earlier prostatectomy or radiotherapy received darolutamide or placebo alongside hormone treatment. For distant metastasis or death, darolutamide versus placebo gave a hazard ratio of 0.36 (95% confidence interval 0.26 to 0.48)."],
    ["41450200-os-three-prior", "ar", "overall-survival", "prior", "In ARAMIS, men with non-metastatic castration-resistant prostate cancer after earlier prostatectomy or radiotherapy received darolutamide or placebo alongside hormone treatment. Overall survival at 3 years was 86.9% (95% confidence interval 83 to 90.8) versus 84%."],
    ["41450200-grade-prior", "ar", "adverse-event", "arSafety", "In ARAMIS, men with non-metastatic castration-resistant prostate cancer after earlier prostatectomy or radiotherapy received darolutamide or placebo alongside hormone treatment. A grade 3 or 4 adverse event occurred in 111 of 415 versus 51 of 223."],
    ["41450200-serious-prior", "ar", "adverse-event", "arSafety", "In ARAMIS, men with non-metastatic castration-resistant prostate cancer after earlier prostatectomy or radiotherapy received darolutamide or placebo alongside hormone treatment. A serious adverse event occurred in 102 of 415 versus 41 of 223."],
    ["41450200-stop-prior", "ar", "treatment-discontinuation", "arSafety", "In ARAMIS, men with non-metastatic castration-resistant prostate cancer after earlier prostatectomy or radiotherapy received darolutamide or placebo alongside hormone treatment. Adverse events led to stopping treatment in 32 of 415 versus 18 of 223."],
    ["41450200-any-prior", "ar", "adverse-event", "arSafety", "In ARAMIS, men with non-metastatic castration-resistant prostate cancer after earlier prostatectomy or radiotherapy received darolutamide or placebo alongside hormone treatment. An adverse event occurred in 364 of 415 versus 173 of 223."],
    ["41450200-mfs-none", "ar", "distant-disease-free-survival", "prior", "In ARAMIS, men with non-metastatic castration-resistant prostate cancer without earlier prostatectomy or radiotherapy received darolutamide or placebo alongside hormone treatment. For distant metastasis or death, darolutamide versus placebo gave a hazard ratio of 0.46 (95% confidence interval 0.36 to 0.59)."],
    ["41450200-os-three-none", "ar", "overall-survival", "prior", "In ARAMIS, men with non-metastatic castration-resistant prostate cancer without earlier prostatectomy or radiotherapy received darolutamide or placebo alongside hormone treatment. Overall survival at 3 years was 79% (95% confidence interval 74.8 to 83.3) versus 72.1%."],
    ["41450200-grade-none", "ar", "adverse-event", "arSafety", "In ARAMIS, men with non-metastatic castration-resistant prostate cancer without earlier prostatectomy or radiotherapy received darolutamide or placebo alongside hormone treatment. A grade 3 or 4 adverse event occurred in 140 of 538 versus 69 of 331."],
    ["41450200-serious-none", "ar", "adverse-event", "arSafety", "In ARAMIS, men with non-metastatic castration-resistant prostate cancer without earlier prostatectomy or radiotherapy received darolutamide or placebo alongside hormone treatment. A serious adverse event occurred in 147 of 538 versus 80 of 331."],
    ["41450200-stop-none", "ar", "treatment-discontinuation", "arSafety", "In ARAMIS, men with non-metastatic castration-resistant prostate cancer without earlier prostatectomy or radiotherapy received darolutamide or placebo alongside hormone treatment. Adverse events led to stopping treatment in 53 of 538 versus 30 of 331."],
    ["41450200-any-none", "ar", "adverse-event", "arSafety", "In ARAMIS, men with non-metastatic castration-resistant prostate cancer without earlier prostatectomy or radiotherapy received darolutamide or placebo alongside hormone treatment. An adverse event occurred in 453 of 538 versus 266 of 331."],
    ["41490111-os", "es", "overall-survival", "es", "In the Sichuan trial of resectable oesophageal squamous cell cancer, He and colleagues compared chemoradiotherapy before surgery with surgery and planned adjuvant treatment. The Results distinguish 254 screened, 245 randomised and 230 analysed after surgery. For death, the authors reported a hazard ratio of 1.01 (95% confidence interval 0.67 to 1.51)."],
    ["41490111-os-1y", "es", "overall-survival", "es", "In the Sichuan trial of resectable oesophageal squamous cell cancer, He and colleagues compared chemoradiotherapy before surgery with surgery and planned adjuvant treatment. Overall survival at 1 year was 90.7% (95% confidence interval 85.8 to 96.1) versus 88.4%."],
    ["41490111-os-3y", "es", "overall-survival", "es", "In the Sichuan trial of resectable oesophageal squamous cell cancer, He and colleagues compared chemoradiotherapy before surgery with surgery and planned adjuvant treatment. Overall survival at 3 years was 64.4% (95% confidence interval 56.3 to 73.7) versus 67%."],
    ["41490111-os-5y", "es", "overall-survival", "es", "In the Sichuan trial of resectable oesophageal squamous cell cancer, He and colleagues compared chemoradiotherapy before surgery with surgery and planned adjuvant treatment. Overall survival at 5 years was 59.2% (95% confidence interval 51 to 68.8) versus 59.6%."],
    ["41490111-dfs", "es", "disease-free-survival", "margins", "In the Sichuan trial of resectable oesophageal squamous cell cancer, He and colleagues compared chemoradiotherapy before surgery with surgery and planned adjuvant treatment. For recurrence or death after clear-margin surgery, the authors reported a hazard ratio of 1.13 (95% confidence interval 0.77 to 1.68)."],
    ["41490111-dfs-1y", "es", "disease-free-survival", "margins", "In the Sichuan trial of resectable oesophageal squamous cell cancer, He and colleagues compared chemoradiotherapy before surgery with surgery and planned adjuvant treatment. Disease-free survival at 1 year was 75% (95% confidence interval 67.5 to 83.3) versus 82.4%."],
    ["41490111-dfs-3y", "es", "disease-free-survival", "margins", "In the Sichuan trial of resectable oesophageal squamous cell cancer, He and colleagues compared chemoradiotherapy before surgery with surgery and planned adjuvant treatment. Disease-free survival at 3 years was 57.7% (95% confidence interval 49.3 to 67.4) versus 60.2%."],
    ["41490111-dfs-5y", "es", "disease-free-survival", "margins", "In the Sichuan trial of resectable oesophageal squamous cell cancer, He and colleagues compared chemoradiotherapy before surgery with surgery and planned adjuvant treatment. Disease-free survival at 5 years was 53.1% (95% confidence interval 44.7 to 63.1) versus 56.5%."],
    ["41490111-response-os", "response", "overall-survival", "response", "In the Sichuan trial of oesophageal squamous cell cancer, He and colleagues compared complete pathological response with residual disease after preoperative chemoradiotherapy and surgery. For death, the authors reported a hazard ratio of 0.39 (95% confidence interval 0.18 to 0.82)."],
    ["41490111-response-os-1y", "response", "overall-survival", "response", "In the Sichuan trial of oesophageal squamous cell cancer, He and colleagues compared complete pathological response with residual disease after preoperative chemoradiotherapy and surgery. Overall survival at 1 year was 97.1% (95% confidence interval 91.5 to 100) versus 88.1%."],
    ["41490111-response-os-3y", "response", "overall-survival", "response", "In the Sichuan trial of oesophageal squamous cell cancer, He and colleagues compared complete pathological response with residual disease after preoperative chemoradiotherapy and surgery. Overall survival at 3 years was 79.4% (95% confidence interval 66.9 to 94.2) versus 58.3%."],
    ["41490111-response-os-5y", "response", "overall-survival", "response", "In the Sichuan trial of oesophageal squamous cell cancer, He and colleagues compared complete pathological response with residual disease after preoperative chemoradiotherapy and surgery. Overall survival at 5 years was 76.5% (95% confidence interval 63.5 to 92.1) versus 52.1%."],
    ["41490111-response-dfs", "response", "disease-free-survival", "responseDfs", "In the Sichuan trial of oesophageal squamous cell cancer, He and colleagues compared complete pathological response with residual disease after preoperative chemoradiotherapy and surgery. For recurrence or death after clear-margin surgery, the authors reported a hazard ratio of 0.5 (95% confidence interval 0.26 to 0.97)."],
    ["41490111-response-dfs-1y", "response", "disease-free-survival", "responseDfs", "In the Sichuan trial of oesophageal squamous cell cancer, He and colleagues compared complete pathological response with residual disease after preoperative chemoradiotherapy and surgery. Disease-free survival at 1 year was 91.2% (95% confidence interval 82.1 to 100) versus 68.3%."],
    ["41490111-response-dfs-3y", "response", "disease-free-survival", "responseDfs", "In the Sichuan trial of oesophageal squamous cell cancer, He and colleagues compared complete pathological response with residual disease after preoperative chemoradiotherapy and surgery. Disease-free survival at 3 years was 73.5% (95% confidence interval 60.1 to 90) versus 51%."],
    ["41490111-response-dfs-5y", "response", "disease-free-survival", "responseDfs", "In the Sichuan trial of oesophageal squamous cell cancer, He and colleagues compared complete pathological response with residual disease after preoperative chemoradiotherapy and surgery. Disease-free survival at 5 years was 67.6% (95% confidence interval 53.6 to 85.3) versus 46.8%."],
    ["41490111-stage-os", "es", "overall-survival", "stage", "In the Sichuan trial of resectable clinical stage III to IVA oesophageal squamous cell cancer, He and colleagues compared chemoradiotherapy before surgery with surgery and planned adjuvant treatment. For death, the authors reported a hazard ratio of 0.82 (95% confidence interval 0.52 to 1.31)."],
    ["41490111-stage-dfs", "es", "disease-free-survival", "stage", "In the Sichuan trial of resectable clinical stage III to IVA oesophageal squamous cell cancer, He and colleagues compared chemoradiotherapy before surgery with surgery and planned adjuvant treatment. For recurrence or death after clear-margin surgery, the authors reported a hazard ratio of 0.93 (95% confidence interval 0.6 to 1.46)."],
    ["41490111-complications", "es", "adverse-event", "surgery", "In the Sichuan trial of resectable oesophageal squamous cell cancer, He and colleagues compared chemoradiotherapy before surgery with surgery and planned adjuvant treatment. Postoperative complications occurred in 45 of 118 versus 44 of 112."],
    ["41490111-leak", "es", "adverse-event", "surgery", "In the Sichuan trial of resectable oesophageal squamous cell cancer, He and colleagues compared chemoradiotherapy before surgery with surgery and planned adjuvant treatment. A leak at the surgical join occurred in 13 of 118 versus 16 of 112."],
    ["41490111-pcr", "pre", "pathologic-complete-response", "pcr", "In the Sichuan trial of resectable oesophageal squamous cell cancer, He and colleagues found no viable cancer at surgery in 34 of 118 people after preoperative chemoradiotherapy."],
    ["41490111-anaemia", "es", "adverse-event", "toxicity", "In the Sichuan trial of resectable oesophageal squamous cell cancer, He and colleagues compared chemoradiotherapy before surgery with surgery and planned adjuvant treatment. Grade 3 or 4 anaemia occurred in 3 of 118 versus 2 of 103."],
    ["41490111-leukopenia", "es", "adverse-event", "toxicity", "In the Sichuan trial of resectable oesophageal squamous cell cancer, He and colleagues compared chemoradiotherapy before surgery with surgery and planned adjuvant treatment. Grade 3 or 4 leukopenia occurred in 42 of 118 versus 27 of 103."],
    ["41490111-neutropenia", "es", "adverse-event", "toxicity", "In the Sichuan trial of resectable oesophageal squamous cell cancer, He and colleagues compared chemoradiotherapy before surgery with surgery and planned adjuvant treatment. Grade 3 or 4 neutropenia occurred in 38 of 118 versus 24 of 103."],
    ["41490111-platelets", "es", "adverse-event", "toxicity", "In the Sichuan trial of resectable oesophageal squamous cell cancer, He and colleagues compared chemoradiotherapy before surgery with surgery and planned adjuvant treatment. Grade 3 or 4 thrombocytopenia occurred in 5 of 118 versus 2 of 103."],
    ["41490111-anorexia", "es", "adverse-event", "toxicity", "In the Sichuan trial of resectable oesophageal squamous cell cancer, He and colleagues compared chemoradiotherapy before surgery with surgery and planned adjuvant treatment. Grade 3 or 4 anorexia occurred in 4 of 118 versus 1 of 103."],
    ["41490111-vomiting", "es", "adverse-event", "toxicity", "In the Sichuan trial of resectable oesophageal squamous cell cancer, He and colleagues compared chemoradiotherapy before surgery with surgery and planned adjuvant treatment. Grade 3 or 4 vomiting occurred in 1 of 118 versus 0 of 103."],
    ["41490111-fatigue", "es", "adverse-event", "toxicity", "In the Sichuan trial of resectable oesophageal squamous cell cancer, He and colleagues compared chemoradiotherapy before surgery with surgery and planned adjuvant treatment. Grade 3 or 4 fatigue occurred in 3 of 118 versus 1 of 103."],
    ["41490515-efs", "cbf", "event-free-survival", "main", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Adding dasatinib gave a hazard ratio of 0.92 (95% confidence interval 0.63 to 1.33) for an event including persistent or returning molecular disease."],
    ["41490515-efs-alternative", "cbf", "event-free-survival", "alternate", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Adding dasatinib gave a hazard ratio of 1.06 (95% confidence interval 0.7 to 1.62) for an event when molecular persistence and molecular relapse were excluded."],
    ["41490515-efs-1y", "cbf", "event-free-survival", "main", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Event-free survival at 1 year was 57.0% (95% confidence interval 48.0 to 68.0) versus 51.0%, respectively."],
    ["41490515-efs-2y", "cbf", "event-free-survival", "main", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Event-free survival at 2 years was 49.0% (95% confidence interval 40.0 to 60.0) versus 43.0%, respectively."],
    ["41490515-efs-3y", "cbf", "event-free-survival", "main", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Event-free survival at 3 years was 46.0% (95% confidence interval 36.0 to 57.0) versus 41.0%, respectively."],
    ["41490515-efs-4y", "cbf", "event-free-survival", "main", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Event-free survival at 4 years was 44.0% (95% confidence interval 35.0 to 56.0) versus 41.0%, respectively."],
    ["41490515-os", "cbf", "overall-survival", "secondary", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Adding dasatinib gave a hazard ratio of 0.93 (95% confidence interval 0.53 to 1.63) for death."],
    ["41490515-os-1y", "cbf", "overall-survival", "secondary", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Overall survival at 1 year was 92.0% (95% confidence interval 86.0 to 97.0) versus 91.0%, respectively."],
    ["41490515-os-2y", "cbf", "overall-survival", "secondary", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Overall survival at 2 years was 85.0% (95% confidence interval 78.0 to 93.0) versus 80.0%, respectively."],
    ["41490515-os-3y", "cbf", "overall-survival", "secondary", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Overall survival at 3 years was 78.0% (95% confidence interval 70.0 to 87.0) versus 76.0%, respectively."],
    ["41490515-os-4y", "cbf", "overall-survival", "secondary", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Overall survival at 4 years was 78.0% (95% confidence interval 70.0 to 87.0) versus 76.0%, respectively."],
    ["41490515-rfs", "cbf", "recurrence-free-survival", "remission", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Adding dasatinib gave a hazard ratio of 0.82 (95% confidence interval 0.55 to 1.21) for relapse, molecular persistence or death after remission."],
    ["41490515-rfs-1y", "cbf", "recurrence-free-survival", "remission", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Relapse-free survival from first remission at 1 year was 62.0% (95% confidence interval 52.0 to 73.0) versus 50.0%, respectively."],
    ["41490515-rfs-2y", "cbf", "recurrence-free-survival", "remission", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Relapse-free survival from first remission at 2 years was 54.0% (95% confidence interval 44.0 to 65.0) versus 43.0%, respectively."],
    ["41490515-rfs-3y", "cbf", "recurrence-free-survival", "remission", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Relapse-free survival from first remission at 3 years was 50.0% (95% confidence interval 40.0 to 62.0) versus 42.0%, respectively."],
    ["41490515-rfs-4y", "cbf", "recurrence-free-survival", "remission", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Relapse-free survival from first remission at 4 years was 49.0% (95% confidence interval 39.0 to 61.0) versus 42.0%, respectively."],
    ["41490515-cr", "cbf", "complete-response", "secondary", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Complete remission after induction occurred in 55 of 100 versus 66 of 102."],
    ["41490515-serious", "cbf", "adverse-event", "toxicityAml", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Serious adverse events affected 64% of 99 people in the dasatinib group and 36% of 101 in the comparison group."],
    ["41490515-stop", "cbf", "treatment-discontinuation", "toxicityAml", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Adverse events led 27 of 99 people on dasatinib and 4 of 101 on chemotherapy alone to leave the study."],
    ["41490515-fatal", "cbf", "adverse-event", "toxicityAml", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Serious adverse events were fatal in 5 of 99 people and 5 of 101, respectively."],
    ["41490515-severe-thrombocytopenia", "cbf", "adverse-event", "toxicityAml", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Grade 3 or higher thrombocytopenia occurred in 90 of 99 versus 95 of 101."],
    ["41490515-severe-leukopenia", "cbf", "adverse-event", "toxicityAml", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Grade 3 or higher leucopenia occurred in 78 of 99 versus 92 of 101."],
    ["41490515-severe-neutropenia", "cbf", "adverse-event", "toxicityAml", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Grade 3 or higher neutropenia occurred in 69 of 99 versus 65 of 101."],
    ["41490515-severe-anemia", "cbf", "adverse-event", "toxicityAml", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Grade 3 or higher anaemia occurred in 87 of 99 versus 89 of 101."],
    ["41490515-severe-febrile-neutropenia", "cbf", "adverse-event", "toxicityAml", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Grade 3 or higher febrile neutropenia occurred in 44 of 99 versus 43 of 101."],
    ["41490515-severe-atrial-fibrillation", "cbf", "adverse-event", "toxicityAml", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Grade 3 or higher atrial fibrillation occurred in 4 of 99 versus 0 of 101."],
    ["41490515-severe-colitis", "cbf", "adverse-event", "toxicityAml", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Grade 3 or higher colitis occurred in 8 of 99 versus 1 of 101."],
    ["41490515-severe-diarrhea", "cbf", "adverse-event", "toxicityAml", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Grade 3 or higher diarrhoea occurred in 14 of 99 versus 8 of 101."],
    ["41490515-severe-nausea", "cbf", "adverse-event", "toxicityAml", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Grade 3 or higher nausea occurred in 15 of 99 versus 9 of 101."],
    ["41490515-severe-pyrexia", "cbf", "adverse-event", "toxicityAml", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Grade 3 or higher pyrexia occurred in 19 of 99 versus 13 of 101."],
    ["41490515-severe-device-related-infection", "cbf", "adverse-event", "toxicityAml", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Grade 3 or higher device-related infection occurred in 8 of 99 versus 13 of 101."],
    ["41490515-severe-infection", "cbf", "adverse-event", "toxicityAml", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Grade 3 or higher infection occurred in 21 of 99 versus 26 of 101."],
    ["41490515-severe-pneumonia", "cbf", "adverse-event", "toxicityAml", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Grade 3 or higher pneumonia occurred in 29 of 99 versus 19 of 101."],
    ["41490515-severe-c-reactive-protein-increased", "cbf", "adverse-event", "toxicityAml", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Grade 3 or higher elevation of C-reactive protein occurred in 14 of 99 versus 8 of 101."],
    ["41490515-severe-hypokalemia", "cbf", "adverse-event", "toxicityAml", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Grade 3 or higher hypokalemia occurred in 11 of 99 versus 7 of 101."],
    ["41490515-severe-acute-kidney-injury", "cbf", "adverse-event", "toxicityAml", "In the AMLSG trial, fit adults with newly diagnosed core-binding factor acute myeloid leukaemia received intensive chemotherapy with or without dasatinib. Grade 3 or higher acute kidney injury occurred in 4 of 99 versus 0 of 101."],
    ["41492073-lvef", "dd", "cardiac-event", "heart", "In DaunoDouble, adults with newly diagnosed acute myeloid leukaemia received cytarabine with lower-dose or higher-dose daunorubicin. Among 128 people assessed after induction, median left ventricular ejection fraction was 63% and 60%, respectively. The difference was not statistically significant."],
    ["41492073-fall", "dd", "cardiac-event", "heart", "In DaunoDouble, adults with newly diagnosed acute myeloid leukaemia received cytarabine with lower-dose or higher-dose daunorubicin. Ejection fraction fell by at least 10 percentage points during induction in 9 of 52 and 11 of 60 people, respectively."],
    ["41492073-early", "dd", "early-death", "early", "In DaunoDouble, adults with newly diagnosed acute myeloid leukaemia received cytarabine with lower-dose or higher-dose daunorubicin. Within 30 days of treatment, 3 of 155 and 5 of 154 people died, respectively."],
  ],
});
