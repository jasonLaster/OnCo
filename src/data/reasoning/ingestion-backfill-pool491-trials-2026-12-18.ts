import batch from "../paper-results-fulltext-pool491-trials-2026-12-18.json";
import { DEFAULT_RULES, definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const additions = {
  "soft-tissue-sarcoma": {
    cohorts: [
      {id: "p491-limb", trial: "eortc-62961", description: "People with limb sarcoma in the Sarculator report", n: 143, containedIn: "p13-rare-heat"},
      {id: "p491-heat", description: "First limb sarcoma eligible for the post hoc Sarculator analysis", n: 135, containedIn: "p491-limb"},
      {id: "p491-heat-higher", description: "Higher risk by the predicted 10-year survival cut-off of 60%", containedIn: "p491-heat"},
      {id: "p491-heat-lower", description: "Lower risk by the predicted 10-year survival cut-off of 60%", containedIn: "p491-heat"},
    ], bindings: [], claims: [], defeaters: [],
  },
  "dlbcl-treatment": {
    cohorts: [
      {id: "p491-plasma", description: "Participants with pretreatment plasma available", n: 159, containedIn: "transform-itt"},
      {id: "p491-track", description: "Participants with trackable tumour DNA", n: 136, containedIn: "p491-plasma"},
      {id: "p491-mrd", description: "No measurable residual disease on day 126", containedIn: "p491-track"},
      {id: "p491-cr", description: "Complete scan response and no measurable residual disease on day 126", containedIn: "p491-mrd"},
      {id: "p491-pet", description: "Paired scans and blood tests on day 126", containedIn: "p491-track"},
    ], bindings: [], claims: [], defeaters: [],
  },
  "oesophageal-treatment": {
    cohorts: [
      {id: "p491-jp", description: "All participants enrolled in Japan", n: 141, containedIn: "oes-key"},
      {id: "p491-high", description: "Japanese participants, PD-L1 CPS≥10", n: 84, containedIn: "p491-jp"},
      {id: "p491-sq", description: "Japanese participants, squamous cell carcinoma", n: 126, containedIn: "p491-jp"},
      {id: "p491-both", description: "Japanese participants, squamous cell carcinoma and PD-L1 CPS≥10", n: 76, containedIn: "p491-jp"},
      {id: "p491-liver", description: "Japanese participants, liver metastases", n: 32, containedIn: "p491-jp"},
      {id: "p491-without", description: "Japanese participants, no liver metastases", n: 109, containedIn: "p491-jp"},
      {id: "p491-resp-jp", description: "All responders in Japan", containedIn: "p491-jp"},
      {id: "p491-resp-high", description: "Responders in Japan, PD-L1 CPS≥10", containedIn: "p491-high"},
      {id: "p491-resp-sq", description: "Responders in Japan, squamous cell carcinoma", containedIn: "p491-sq"},
      {id: "p491-resp-both", description: "Responders in Japan, squamous cell carcinoma and PD-L1 CPS≥10", containedIn: "p491-both"},
    ], bindings: [], claims: [], defeaters: [],
  },
  "pancreatic-first": {
    cohorts: [
      {id: "p491-mis", trial: "mistral", description: "MISTRAL participants randomly assigned to mistletoe extract or placebo", n: 290},
      {id: "p491-qol", description: "Completed questionnaires at baseline and follow-up", n: 241, containedIn: "p491-mis"},
      {id: "p491-weight", description: "Weight available at baseline and follow-up within the study windows", n: 257, containedIn: "p491-mis"},
      {id: "p491-blood", description: "Participants in the ancillary blood study", n: 86, containedIn: "p491-mis"},
    ], bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

const eia = ["etoposide", "ifosfamide", "doxorubicin"];
const lymphoma = {
  cancer: "dlbcl", dlbclLine: ["second-line"], transplantEligibility: ["eligible"],
  dlbclRelapseTiming: ["primary-refractory", "relapse-within-12-months"],
} as const;
// Liver spread has no dimension in this slice. Preserve both post hoc strata at paper
// level so neither can be applied to the other or treated as an all-Japan estimate.
const jp = {
  slice: "oesophageal-treatment", comparatorKind: "placebo",
  population: { cancer: "esophageal", phase: ["metastatic-first-line"], resectability: ["locally-advanced", "metastatic"], performanceStatus: ["0-1"] },
  intervention: ["pembrolizumab", "cisplatin", "fluorouracil"], comparator: ["cisplatin", "fluorouracil"],
} as const;
const high = { oesophagealCps: ["10-or-more"] } as const;
const sq = { oesophagealHistology: ["squamous"] } as const;
const designs = {
  heat: {
    slice: "soft-tissue-sarcoma", population: { cancer: "sarcoma", stsSetting: ["high-risk-limb-trunk"] },
    intervention: [...eia, { kind: "procedure", id: "regional-hyperthermia" }], comparator: eia,
  },
  liso: {
    slice: "dlbcl-treatment", population: lymphoma, intervention: ["lisocabtagene-maraleucel"],
    comparator: [{ kind: "strategy", id: "salvage-immunochemotherapy-and-transplant-in-responders" }],
  },
  // The authors give the transplant hazard relative to cell therapy in these selected responders.
  transplant: {
    slice: "dlbcl-treatment", population: lymphoma, intervention: [{ kind: "procedure", id: "autologous-transplant-after-high-dose-chemotherapy" }],
    comparator: ["lisocabtagene-maraleucel"],
  },
  jp,
  high: { ...jp, population: { ...jp.population, ...high } },
  sq: { ...jp, population: { ...jp.population, ...sq } },
  both: { ...jp, population: { ...jp.population, ...sq, ...high } },
  mis: {
    slice: "pancreatic-first", population: { cancer: "pancreatic", resectability: ["locally-advanced", "metastatic"], performanceStatus: ["0-1", "2"] },
    intervention: [{ kind: "strategy", id: "mistletoe-extract-with-standard-care" }], comparatorKind: "placebo", comparator: [],
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  heat: "This post hoc analysis covered first limb sarcomas eligible for the risk model. The small subgroup leaves uncertainty about the effect of heating.",
  modifier: "This post hoc interaction test had limited power. It cannot establish that heating has the same effect across risk scores.",
  risk: "The post hoc risk groups were small. The interval crosses no effect and the interaction test did not establish that benefit varied by risk.",
  clearance: "This planned exploratory analysis required trackable tumour DNA. Low baseline levels could prevent tracking. Clearance alone does not establish a clinical benefit.",
  marker: "The authors tested markers after treatment in an exploratory analysis. A marker can be associated with later events without identifying which treatment to choose beforehand.",
  selected: "This exploratory comparison selected people by their response after treatment. The groups may have differed in other ways that affected the outcome.",
  japan: "This post hoc analysis was limited to people in Japan. No significance threshold was allocated to these comparisons and the authors made no adjustment for multiple testing.",
  conduct: "The Japanese analysis was post hoc. Decisions about stopping or changing treatment could depend on how the cancer responded.",
  qol: "This secondary analysis required follow-up questionnaires. Fewer people responded over time, and the authors compared many measures.",
  mistletoeSafety: "This secondary report summarised safety from the earlier trial publication. Skin reactions could have revealed which injection someone received.",
};

export const pool491 = definePool({
  pool: 491, results: batch, additions, designs, limits,
  rules: {
    kind: (r, c) => {
      if (r.endpointType === "safety") return "safety";
      if (c.limit === limits.marker) return "prognosis";
      return c.limit === limits.conduct ? "rate" : "effect";
    },
    inference: (r, c) => {
      if (c.limit === limits.marker) return "prognostic-association";
      if (c.limit === limits.selected) return "observational-comparison";
      if (r.endpointType === "safety" || c.limit === limits.conduct) return "rate-description";
      if (c.limit === limits.clearance) return "surrogate";
      return r.subgroup ? "randomized-subgroup" : "randomized-comparison";
    },
    applicability: (r, c) => {
      const notes = DEFAULT_RULES.applicability(r, c);
      if (c.limit === limits.selected) notes.confounded = c.limit;
      return notes;
    },
  },
  readings: [
    ["42035475-dss", "heat", "disease-specific-survival", "heat", "In Albertsmeier’s analysis of high-risk limb sarcoma, the hazard ratio for death from sarcoma or treatment was 0.67 (95% confidence interval 0.39 to 1.17) with chemotherapy plus regional heating versus chemotherapy alone. The interval crosses no effect."],
    ["42035475-one-sided", "heat", "disease-specific-survival", "heat", "In Albertsmeier’s analysis of high-risk limb sarcoma, the one-sided survival comparison for adding regional heat to chemotherapy gave p = 0.081 among 135 people. Only deaths from sarcoma or treatment counted."],
    ["42035475-dss5", "heat", "disease-specific-survival", "heat", "In Albertsmeier’s analysis of 135 people with high-risk limb sarcoma, estimated disease-specific survival at 5 years was 75.2% with chemotherapy plus regional heating and 59.6% with chemotherapy alone."],
    ["42035475-dm5", "heat", "distant-metastasis", "heat", "In Albertsmeier’s analysis of 135 people with high-risk limb sarcoma, estimated distant spread at 5 years was 29% with chemotherapy plus regional heating and 33% with chemotherapy alone."],
    ["42035475-dss10", "heat", "disease-specific-survival", "heat", "In Albertsmeier’s analysis of 135 people with high-risk limb sarcoma, estimated disease-specific survival at 10 years was 67.7% with chemotherapy plus regional heating and 58.0% with chemotherapy alone."],
    ["42035475-dm10", "heat", "distant-metastasis", "heat", "In Albertsmeier’s analysis of 135 people with high-risk limb sarcoma, estimated distant spread at 10 years was 29% with chemotherapy plus regional heating and 33% with chemotherapy alone."],
    ["42035475-dm", "heat", "distant-metastasis", "heat", "In Albertsmeier’s analysis of 135 people with high-risk limb sarcoma, the subdistribution hazard ratio for distant spread was 0.83 with chemotherapy plus regional heating versus chemotherapy alone (p = 0.530)."],
    ["42035475-dss-interaction", "heat", "disease-specific-survival", "modifier", "In Albertsmeier’s analysis of high-risk limb sarcoma, the effect of adding regional heat to chemotherapy on disease-specific survival did not clearly vary with Sarculator score among 135 people (interaction p = 0.495)."],
    ["42035475-dm-interaction", "heat", "distant-metastasis", "modifier", "In Albertsmeier’s analysis of high-risk limb sarcoma, the effect of adding regional heat to chemotherapy on distant metastasis did not clearly vary with Sarculator score among 135 people (interaction p = 0.057)."],
    ["42035475-dss-higher", "heat", "disease-specific-survival", "risk", "In Albertsmeier’s analysis of high-risk limb sarcoma, the higher Sarculator risk group had a hazard ratio for death from sarcoma or treatment of 0.8 (95% confidence interval 0.39 to 1.69) with chemotherapy plus regional heating versus chemotherapy alone. The interval crosses no effect."],
    ["42035475-dss-lower", "heat", "disease-specific-survival", "risk", "In Albertsmeier’s analysis of high-risk limb sarcoma, the lower Sarculator risk group had a hazard ratio for death from sarcoma or treatment of 0.59 (95% confidence interval 0.26 to 1.36) with chemotherapy plus regional heating versus chemotherapy alone. The interval crosses no effect."],
    ["42044466-negative", "liso", "mrd-negativity", "clearance", "In TRANSFORM for second-line large B-cell lymphoma, the authors reported undetectable tumour DNA in 62% with lisocabtagene maraleucel versus 38% with standard care (p = 0.01). They did not print the denominators in the text."],
    ["42044466-pet-interaction", "liso", "event-free-survival", "marker", "In TRANSFORM for second-line large B-cell lymphoma, the association of scan response with event-free survival differed between lisocabtagene maraleucel and standard care (interaction hazard ratio 4.00, p = 0.03)."],
    ["42044466-mrd-interaction", "liso", "event-free-survival", "marker", "In TRANSFORM for second-line large B-cell lymphoma, the association of residual disease in blood with event-free survival did not clearly differ between lisocabtagene maraleucel and standard care (interaction hazard ratio 2.28, p = 0.21)."],
    ["42044466-efs", "transplant", "event-free-survival", "selected", "In TRANSFORM for second-line large B-cell lymphoma, among people with undetectable tumour DNA on day 126, the hazard ratio for event-free survival was 3.9 (95% confidence interval 1.4 to 10.6) after transplant versus lisocabtagene maraleucel."],
    ["42044466-pfs", "transplant", "progression-free-survival", "selected", "In TRANSFORM for second-line large B-cell lymphoma, among people with undetectable tumour DNA on day 126, the hazard ratio for progression-free survival was 4.6 (95% confidence interval 1.6 to 13.2) after transplant versus lisocabtagene maraleucel."],
    ["42044466-cr-efs", "transplant", "event-free-survival", "selected", "In TRANSFORM for second-line large B-cell lymphoma, among people with undetectable tumour DNA and complete scan response on day 126, the hazard ratio for event-free survival was 6.7 (95% confidence interval 2.1 to 21.2) after transplant versus lisocabtagene maraleucel."],
    ["42047965-jp-os", "jp", "overall-survival", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer, the hazard ratio for overall survival was 0.65 (95% confidence interval 0.45 to 0.94) with pembrolizumab plus chemotherapy versus placebo plus chemotherapy."],
    ["42047965-jp-os-median", "jp", "overall-survival", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer, median overall survival was 17.7 months with pembrolizumab plus chemotherapy (95% confidence interval 13.9 to 28.5) and 11.7 months with placebo plus chemotherapy (95% confidence interval 9.5 to 19)."],
    ["42047965-jp-os-60", "jp", "overall-survival", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer, estimated overall survival at 60 months was 24% versus 8.5% with pembrolizumab plus chemotherapy versus placebo plus chemotherapy among 141 participants."],
    ["42047965-high-os", "high", "overall-survival", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer with a PD-L1 combined positive score of at least 10, the hazard ratio for overall survival was 0.52 (95% confidence interval 0.33 to 0.84) with pembrolizumab plus chemotherapy versus placebo plus chemotherapy."],
    ["42047965-high-os-median", "high", "overall-survival", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer with a PD-L1 combined positive score of at least 10, median overall survival was 16.9 months with pembrolizumab plus chemotherapy (95% confidence interval 13.5 to 32.9) and 11.2 months with placebo plus chemotherapy (95% confidence interval 7.9 to 15.4)."],
    ["42047965-sq-os", "sq", "overall-survival", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer of squamous histology, the hazard ratio for overall survival was 0.65 (95% confidence interval 0.44 to 0.96) with pembrolizumab plus chemotherapy versus placebo plus chemotherapy."],
    ["42047965-sq-os-median", "sq", "overall-survival", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer of squamous histology, median overall survival was 17.7 months with pembrolizumab plus chemotherapy (95% confidence interval 13.7 to 32.9) and 11.7 months with placebo plus chemotherapy (95% confidence interval 9.6 to 18.3)."],
    ["42047965-both-os", "both", "overall-survival", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer of squamous histology with a PD-L1 combined positive score of at least 10, the hazard ratio for overall survival was 0.52 (95% confidence interval 0.31 to 0.85) with pembrolizumab plus chemotherapy versus placebo plus chemotherapy."],
    ["42047965-both-os-median", "both", "overall-survival", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer of squamous histology with a PD-L1 combined positive score of at least 10, median overall survival was 15.8 months with pembrolizumab plus chemotherapy (95% confidence interval 12.8 to 33.8) and 10.9 months with placebo plus chemotherapy (95% confidence interval 7.8 to 14.6)."],
    ["42047965-jp-pfs", "jp", "progression-free-survival", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer, the hazard ratio for progression-free survival was 0.57 (95% confidence interval 0.39 to 0.83) with pembrolizumab plus chemotherapy versus placebo plus chemotherapy."],
    ["42047965-jp-pfs-median", "jp", "progression-free-survival", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer, median progression-free survival was 6.3 months with pembrolizumab plus chemotherapy (95% confidence interval 6 to 8.2) and 6 months with placebo plus chemotherapy (95% confidence interval 4.2 to 6.2)."],
    ["42047965-jp-pfs-60", "jp", "progression-free-survival", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer, estimated progression-free survival at 60 months was 16.9% versus 0% with pembrolizumab plus chemotherapy versus placebo plus chemotherapy among 141 participants."],
    ["42047965-high-pfs", "high", "progression-free-survival", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer with a PD-L1 combined positive score of at least 10, the hazard ratio for progression-free survival was 0.36 (95% confidence interval 0.21 to 0.61) with pembrolizumab plus chemotherapy versus placebo plus chemotherapy."],
    ["42047965-high-pfs-median", "high", "progression-free-survival", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer with a PD-L1 combined positive score of at least 10, median progression-free survival was 8.2 months with pembrolizumab plus chemotherapy (95% confidence interval 6 to 10.4) and 4.3 months with placebo plus chemotherapy (95% confidence interval 3.9 to 6)."],
    ["42047965-sq-pfs", "sq", "progression-free-survival", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer of squamous histology, the hazard ratio for progression-free survival was 0.56 (95% confidence interval 0.37 to 0.83) with pembrolizumab plus chemotherapy versus placebo plus chemotherapy."],
    ["42047965-sq-pfs-median", "sq", "progression-free-survival", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer of squamous histology, median progression-free survival was 6.4 months with pembrolizumab plus chemotherapy (95% confidence interval 6 to 8.4) and 6.1 months with placebo plus chemotherapy (95% confidence interval 4.2 to 6.3)."],
    ["42047965-jp-orr", "jp", "objective-response", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer, response rates were 56.8% of 74 with pembrolizumab plus chemotherapy and 38.8% of 67 with placebo plus chemotherapy."],
    ["42047965-high-orr", "high", "objective-response", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer with a PD-L1 combined positive score of at least 10, response rates were 60.4% of 48 with pembrolizumab plus chemotherapy and 30.6% of 36 with placebo plus chemotherapy."],
    ["42047965-sq-orr", "sq", "objective-response", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer of squamous histology, response rates were 56.7% of 67 with pembrolizumab plus chemotherapy and 40.7% of 59 with placebo plus chemotherapy."],
    ["42047965-both-orr", "both", "objective-response", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer of squamous histology with a PD-L1 combined positive score of at least 10, response rates were 59.1% of 44 with pembrolizumab plus chemotherapy and 31.3% of 32 with placebo plus chemotherapy."],
    ["42047965-jp-cr", "jp", "complete-response", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer, 4 of 74 versus 3 of 67 had a complete response with pembrolizumab plus chemotherapy versus placebo plus chemotherapy."],
    ["42047965-jp-stopped", "jp", "treatment-discontinuation", "conduct", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer, treatment discontinuation for any reason occurred in 64 of 74 participants with pembrolizumab plus chemotherapy and 67 of 67 with placebo plus chemotherapy."],
    ["42047965-jp-progressed", "jp", "treatment-discontinuation", "conduct", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer, treatment discontinuation for progression occurred in 43 of 74 participants with pembrolizumab plus chemotherapy and 54 of 67 with placebo plus chemotherapy."],
    ["42047965-jp-surgery", "jp", "treatment-received", "conduct", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer, conversion surgery occurred in 10 of 74 participants with pembrolizumab plus chemotherapy and 6 of 67 with placebo plus chemotherapy."],
    ["42047965-jp-later", "jp", "treatment-received", "conduct", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer, subsequent systemic treatment occurred in 50 of 74 participants with pembrolizumab plus chemotherapy and 52 of 67 with placebo plus chemotherapy."],
    ["42047965-safety-3-0", "jp", "adverse-event", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer, treatment-related adverse events of any grade affected 73 of 74 participants with pembrolizumab plus chemotherapy and 66 of 67 with placebo plus chemotherapy."],
    ["42047965-safety-3-1", "jp", "adverse-event", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer, treatment-related adverse events of grade 3 or 4 affected 53 of 74 participants with pembrolizumab plus chemotherapy and 40 of 67 with placebo plus chemotherapy."],
    ["42047965-safety-3-2", "jp", "adverse-event", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer, treatment-related adverse events of grade 5 affected 2 of 74 participants with pembrolizumab plus chemotherapy and 1 of 67 with placebo plus chemotherapy."],
    ["42047965-safety-27-0", "jp", "adverse-event", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer, immune-mediated adverse events and infusion reactions of any grade affected 25 of 74 participants with pembrolizumab plus chemotherapy and 18 of 67 with placebo plus chemotherapy."],
    ["42047965-safety-27-1", "jp", "adverse-event", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer, immune-mediated adverse events and infusion reactions of grade 3 or 4 affected 8 of 74 participants with pembrolizumab plus chemotherapy and 0 of 67 with placebo plus chemotherapy."],
    ["42047965-safety-27-2", "jp", "adverse-event", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer, immune-mediated adverse events and infusion reactions of grade 5 affected 2 of 74 participants with pembrolizumab plus chemotherapy and 1 of 67 with placebo plus chemotherapy."],
    ["42047965-safety-0-0", "jp", "adverse-event", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer, all-cause adverse events of any grade affected 74 of 74 participants with pembrolizumab plus chemotherapy and 67 of 67 with placebo plus chemotherapy."],
    ["42047965-safety-0-1", "jp", "adverse-event", "japan", "In the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer, all-cause adverse events of grade 3 or 4 affected 61 of 74 participants with pembrolizumab plus chemotherapy and 49 of 67 with placebo plus chemotherapy."],
    ["42059487-qol", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, none of the quality-of-life measures showed a clear benefit from adding mistletoe extract to standard care among 120 people taking it and 121 taking placebo."],
    ["42059487-physical-functioning", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the physical functioning score for mistletoe extract versus placebo alongside standard care was -2.5 points (95% confidence interval -6.5 to 1.5). The interval crosses no effect."],
    ["42059487-role-functioning", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the role functioning score for mistletoe extract versus placebo alongside standard care was -2.8 points (95% confidence interval -8.8 to 3.2). The interval crosses no effect."],
    ["42059487-emotional-functioning", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the emotional functioning score for mistletoe extract versus placebo alongside standard care was -1.1 points (95% confidence interval -4.6 to 2.5). The interval crosses no effect."],
    ["42059487-cognitive-functioning", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the cognitive functioning score for mistletoe extract versus placebo alongside standard care was -2.6 points (95% confidence interval -6.4 to 1.3). The interval crosses no effect."],
    ["42059487-social-functioning", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the social functioning score for mistletoe extract versus placebo alongside standard care was -1.2 points (95% confidence interval -6.7 to 4.2). The interval crosses no effect."],
    ["42059487-fatigue", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the fatigue score for mistletoe extract versus placebo alongside standard care was 1.3 points (95% confidence interval -3.2 to 5.9). The interval crosses no effect."],
    ["42059487-appetite-loss", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the appetite loss score for mistletoe extract versus placebo alongside standard care was 6.5 points (95% confidence interval 0.9 to 12.2). Appetite improved less with mistletoe."],
    ["42059487-nausea-and-vomiting", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the nausea and vomiting score for mistletoe extract versus placebo alongside standard care was 2 points (95% confidence interval -1.4 to 5.3). The interval crosses no effect."],
    ["42059487-pain", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the pain score for mistletoe extract versus placebo alongside standard care was 1.9 points (95% confidence interval -2.9 to 6.7). The interval crosses no effect."],
    ["42059487-dyspnea", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the dyspnea score for mistletoe extract versus placebo alongside standard care was 1.2 points (95% confidence interval -3.6 to 6). The interval crosses no effect."],
    ["42059487-insomnia", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the insomnia score for mistletoe extract versus placebo alongside standard care was -1 point (95% confidence interval -5.5 to 3.4). The interval crosses no effect."],
    ["42059487-constipation", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the constipation score for mistletoe extract versus placebo alongside standard care was 2.9 points (95% confidence interval -1.6 to 7.4). The interval crosses no effect."],
    ["42059487-diarrhea", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the diarrhea score for mistletoe extract versus placebo alongside standard care was 2.9 points (95% confidence interval -2.4 to 8.2). The interval crosses no effect."],
    ["42059487-financial-difficulties", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the financial difficulties score for mistletoe extract versus placebo alongside standard care was -3.1 points (95% confidence interval -6.5 to 0.2). The interval crosses no effect."],
    ["42059487-pancreatic-pain", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the pancreatic pain score for mistletoe extract versus placebo alongside standard care was -1.1 points (95% confidence interval -4.7 to 2.4). The interval crosses no effect."],
    ["42059487-digestive-symptoms", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the digestive symptoms score for mistletoe extract versus placebo alongside standard care was 3.9 points (95% confidence interval -1.1 to 8.9). The interval crosses no effect."],
    ["42059487-hepatic", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the hepatic score for mistletoe extract versus placebo alongside standard care was 2 points (95% confidence interval -0.1 to 4.1). The interval crosses no effect."],
    ["42059487-altered-bowel-habit", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the altered bowel habit score for mistletoe extract versus placebo alongside standard care was 1.5 points (95% confidence interval -3.1 to 6.1). The interval crosses no effect."],
    ["42059487-body-image", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the body image score for mistletoe extract versus placebo alongside standard care was -0.5 points (95% confidence interval -5.9 to 4.8). The interval crosses no effect."],
    ["42059487-satisfaction-with-health-care", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the satisfaction with health care score for mistletoe extract versus placebo alongside standard care was 1.7 points (95% confidence interval -2.7 to 6.2). The interval crosses no effect."],
    ["42059487-sexuality", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the sexuality score for mistletoe extract versus placebo alongside standard care was -0.1 points (95% confidence interval -6.9 to 6.7). The interval crosses no effect."],
    ["42059487-bloated-feeling-in-your-abdomen", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the bloated feeling in your abdomen score for mistletoe extract versus placebo alongside standard care was 0.7 points (95% confidence interval -4.7 to 6.2). The interval crosses no effect."],
    ["42059487-food-and-drink-taste-different", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the score for changes in taste for mistletoe extract versus placebo alongside standard care was 1.7 points (95% confidence interval -4.1 to 7.5). The interval crosses no effect."],
    ["42059487-indigestion", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the indigestion score for mistletoe extract versus placebo alongside standard care was 3.3 points (95% confidence interval -1.6 to 8.2). The interval crosses no effect."],
    ["42059487-bothered-by-gas-flatulence", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the bothered by gas (flatulence) score for mistletoe extract versus placebo alongside standard care was -3.3 points (95% confidence interval -8.9 to 2.2). The interval crosses no effect."],
    ["42059487-weak-in-your-arms-and-legs", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the arm and leg weakness score for mistletoe extract versus placebo alongside standard care was -1.1 points (95% confidence interval -6.9 to 4.7). The interval crosses no effect."],
    ["42059487-dry-mouth", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the dry mouth score for mistletoe extract versus placebo alongside standard care was 2.6 points (95% confidence interval -3 to 8.3). The interval crosses no effect."],
    ["42059487-troubled-with-side-effects", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the score for side effects for mistletoe extract versus placebo alongside standard care was 4.6 points (95% confidence interval -0.9 to 10.2). The interval crosses no effect."],
    ["42059487-worried-about-future-health", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the score for worry about future health for mistletoe extract versus placebo alongside standard care was 1.6 points (95% confidence interval -3.6 to 6.8). The interval crosses no effect."],
    ["42059487-limited-in-planning-activities", "mis", "quality-of-life", "qol", "In MISTRAL for advanced pancreatic cancer, the difference in average change in the score for difficulty planning activities for mistletoe extract versus placebo alongside standard care was 1.9 points (95% confidence interval -4.2 to 7.9). The interval crosses no effect."],
    ["42059487-ae", "mis", "adverse-event", "mistletoeSafety", "In MISTRAL for advanced pancreatic cancer, at least one adverse or serious adverse event affected 46% with mistletoe extract versus 45% with placebo alongside standard care. The report gives percentages without safety denominators."],
    ["42059487-skin", "mis", "adverse-event", "mistletoeSafety", "In MISTRAL for advanced pancreatic cancer, local skin reactions affected 66% with mistletoe extract versus 1% with placebo alongside standard care. The report gives percentages without safety denominators."],
  ],
});
