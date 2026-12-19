import batch from "../paper-results-fulltext-pool497-trials-2026-12-18.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const designs = {
  morpho: {
    slice: "aml-mds-treatment",
    population: { cancer: "aml", amlSetting: ["first-remission"], flt3Status: ["itd-positive"] },
    intervention: ["gilteritinib"], comparator: [], comparatorKind: "placebo",
    regimen: "Maintenance after donor transplant and engraftment in the United States and Germany",
  },
  combi: {
    slice: "melanoma-io",
    population: { cancer: "melanoma", melanomaPrimary: ["cutaneous"], brafV600: ["mutant"], clinicalStage: ["III", "IV"] },
    intervention: ["spartalizumab", "dabrafenib", "trametinib"], comparator: ["dabrafenib", "trametinib"], comparatorKind: "active",
    regimen: "Spartalizumab or placebo alongside dabrafenib and trametinib for unresectable or metastatic disease",
  },
  renal: {
    slice: "rcc-treatment",
    population: { cancer: "rcc", phase: ["metastatic-first-line"], rccHistology: ["clear-cell"] },
    intervention: ["nivolumab", "cabozantinib"], comparator: ["sunitinib"], comparatorKind: "active",
  },
  icwip: {
    slice: "nsclc-resected",
    population: { cancer: "nsclc", phase: ["adjuvant-after-primary-surgery"], driverAlteration: ["egfr-sensitizing"], stagingEdition: ["ajcc-7"], lungStage: ["II", "IIIA"], adjuvantChemotherapy: ["given"] },
    intervention: ["icotinib"], comparator: [], comparatorKind: "placebo",
    regimen: "Icotinib or placebo after complete resection and platinum chemotherapy",
  },
} as const satisfies Record<string, PoolDesign>;

// These ICWIP comparisons use the same arms, independent assessment and time origin.
// Keep the uncertain estimates alongside the primary result. The groups overlap.
const uncertainDfs = [
  "42660909-dfs-ii", "42660909-dfs-iiia", "42660909-dfs-n0", "42660909-dfs-n1",
  "42660909-dfs-n2", "42660909-dfs-ex19", "42660909-dfs-l858r", "42660909-dfs-negative",
];
const { population, regimen } = designs.icwip;
const dfsContrast = { intervention: ["icotinib"], comparator: [], regimen };
const dfsOutcome = { endpoint: "disease-free-survival", timeOrigin: "randomization" } as const;

const additions = {
  "aml-mds-treatment": {
    cohorts: [
      { id: "p497-mrd", trial: "morpho", n: 341, containedIn: "aml-morpho-itt", description: "MORPHO participants with a residual disease result around transplant." },
      { id: "p497-us-de", trial: "morpho", containedIn: "p497-mrd", description: "MORPHO participants from the United States and Germany in the post hoc analysis." },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "melanoma-io": {
    cohorts: [
      { id: "p497-combi", trial: "combi-i", n: 532, description: "COMBI-I randomised comparison, full analysis set." },
      { id: "p497-combi-safety", trial: "combi-i", n: 531, containedIn: "p497-combi", description: "COMBI-I safety analysis set." },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "rcc-treatment": {
    cohorts: [{ id: "p497-responders", trial: "checkmate-9er", containedIn: "cm9er-itt", description: "Patients included in the denominators for questionnaire availability." }],
    bindings: [], claims: [], defeaters: [],
  },
  "nsclc-resected": {
    cohorts: [
      { id: "p497-randomised", trial: "icwip", n: 141, description: "All participants randomly assigned in ICWIP." },
      { id: "p497-fas", trial: "icwip", n: 135, containedIn: "p497-randomised", description: "ICWIP participants who started the assigned study treatment. The full analysis and safety sets had the same membership." },
      { id: "p497-pps", trial: "icwip", n: 122, containedIn: "p497-fas", description: "Per-protocol analysis after the stated exclusions from the full analysis set." },
      { id: "p497-fact", trial: "icwip", n: 104, containedIn: "p497-fas", description: "ICWIP participants with a valid quality-of-life assessment." },
      { id: "p497-ico", trial: "icwip", n: 66, containedIn: "p497-fas", description: "Participants who received icotinib in ICWIP." },
      { id: "p497-ii", trial: "icwip", n: 59, containedIn: "p497-fas", description: "ICWIP stage II, combining IIA and IIB in the baseline table." },
      { id: "p497-iiia", trial: "icwip", n: 75, containedIn: "p497-fas", description: "ICWIP stage IIIA." },
      { id: "p497-n0", trial: "icwip", n: 12, containedIn: "p497-fas", description: "ICWIP N0 at baseline." },
      { id: "p497-n1", trial: "icwip", n: 53, containedIn: "p497-fas", description: "ICWIP N1 at baseline." },
      { id: "p497-n2", trial: "icwip", n: 68, containedIn: "p497-fas", description: "ICWIP N2 at baseline." },
      { id: "p497-ex19", trial: "icwip", n: 63, containedIn: "p497-fas", description: "ICWIP participants with an EGFR exon 19 deletion." },
      { id: "p497-l858r", trial: "icwip", n: 72, containedIn: "p497-fas", description: "ICWIP participants with EGFR L858R." },
      { id: "p497-positive", trial: "icwip", n: 75, containedIn: "p497-fas", description: "ICWIP participants with detectable circulating tumour DNA at baseline." },
      { id: "p497-negative", trial: "icwip", n: 30, containedIn: "p497-fas", description: "ICWIP participants without detectable circulating tumour DNA at baseline." },
      { id: "p497-brain", trial: "icwip", n: 22, containedIn: "p497-fas", description: "ICWIP participants who developed brain recurrence during follow-up." },
    ],
    bindings: ["42660909-dfs", ...uncertainDfs.filter(id => id !== "42660909-dfs-negative")].map(result => ({
      result, population, ...dfsContrast, endpoint: dfsOutcome.endpoint, comparatorKind: "placebo" as const,
    })),
    claims: [{
      id: "42660909-dfs-claim", kind: "effect", situation: population, ...dfsContrast, outcome: dfsOutcome,
      statement: "In ICWIP after surgery and chemotherapy for EGFR-mutated lung adenocarcinoma, the hazard ratio for recurrence or death with icotinib versus placebo was 0.54 (95% confidence interval 0.34 to 0.87) among 135 treated participants.",
      evidence: [
        { result: "42660909-dfs", direction: "supports", inference: "randomized-comparison", applicability: {} },
        ...uncertainDfs.map(result => ({
          result, direction: "disputes" as const, inference: "randomized-subgroup" as const,
          applicability: {
            subgroup: "The report does not establish advance specification of this exact comparison.",
            analysis: "The interval crosses no effect in this subgroup. This does not establish that benefit differs between groups.",
          },
          overlapNote: "These participants also contribute to the overall analysis and may appear in other subgroups.",
        })),
      ],
    }],
    defeaters: [{
      id: "42660909-dfs-claim-limit", target: { claim: "42660909-dfs-claim" }, basis: { result: "42660909-dfs" },
      kind: "undercutting", status: "residual",
      statement: "The analysis excluded people who never started treatment. Planned treatment duration changed during enrolment. The overall estimate cannot establish a benefit in each subgroup.",
    }],
  },
} satisfies SliceAdditions;

const limits = {
  region: "This post hoc comparison covers only the United States and Germany. Transplant timing and previous treatment differed across regions. The subgroup estimates cannot establish a regional difference in benefit.",
  primary: "This earlier primary analysis missed the trial threshold. The trial protocol counted progression-free survival from randomisation.",
  survival: "The primary goal was missed, so the final survival analysis was exploratory. The trial ended while many people were alive, and later immunotherapy use differed between groups.",
  melanomaSafety: "The safety analysis excluded one person from the placebo group. The counts describe events during treatment and can include overlapping problems.",
  questionnaires: "This post hoc analysis used available answers. People knew their treatment, and fewer people on sunitinib continued reporting. The model cannot establish what caused the change.",
  resected: "The analysis excluded people who never started treatment. The planned treatment duration changed during enrolment. The comparison was with placebo after chemotherapy.",
  immature: "Few deaths occurred and people on placebo could switch to icotinib after recurrence. The confidence interval crosses no effect.",
  marker: "Only a subset had these blood test results. The exploratory comparisons within each group cannot show whether the marker predicts a difference in treatment benefit.",
  lungSafety: "The investigators assessed treatment attribution in people who received at least one dose and had a safety assessment. Uncommon harms can be missed in a small trial.",
  function: "Only participants with at least one valid questionnaire contributed. The absence of a significant difference does not rule out changes in daily life.",
};

const melanoma = "In COMBI-I for unresectable or metastatic melanoma with a BRAF mutation, adding spartalizumab to dabrafenib and trametinib";
const lung = "In ICWIP after surgery and chemotherapy for EGFR-mutated lung adenocarcinoma, icotinib versus placebo";
const kidney = "In CheckMate 9ER for untreated advanced kidney cancer, nivolumab with cabozantinib versus sunitinib";

export const pool497 = definePool({
  pool: 497, results: batch, designs, additions, limits,
  // The regional and circulating DNA comparisons describe subgroups of a randomised trial.
  // Neither report establishes a treatment-by-subgroup interaction.
  rules: { kind: row => row.endpointType === "safety" ? "safety" : row.subgroup || row.endpointType === "patient-reported" ? "rate" : "effect" },
  readings: [
    ["42532509-regional-rfs", "morpho", "recurrence-free-survival", "region", "In the United States and Germany subgroup of MORPHO for acute myeloid leukaemia in first remission after transplant, the hazard ratio for relapse or death with gilteritinib versus placebo was 0.397 (95% confidence interval 0.220 to 0.718)."],
    ["42585631-pfs", "combi", "progression-free-survival", "primary", `${melanoma} gave a hazard ratio for progression or death of 0.82 (95% confidence interval 0.66 to 1.03), which missed the trial threshold.`],
    ["42585631-os", "combi", "overall-survival", "survival", `${melanoma} gave an exploratory hazard ratio for death of 0.760 (95% confidence interval 0.598 to 0.966).`],
    ["42585631-os-med", "combi", "overall-survival", "survival", `${melanoma} was associated with median survival of 61.5 months among 267 people versus 41.6 months among 265 on placebo with the same targeted drugs.`],
    ["42585631-os-60", "combi", "overall-survival", "survival", `${melanoma} was associated with estimated survival at 60 months of 50.1% (95% confidence interval 43.7 to 56.1%) versus 42.8% (36.6 to 48.9%) with placebo.`],
    ["42585631-trae-severe", "combi", "adverse-event", "melanomaSafety", "In COMBI-I for advanced melanoma, 153 of 267 people on spartalizumab and 97 of 264 on placebo had severe or worse treatment-related side effects alongside dabrafenib and trametinib."],
    ["42585631-fever", "combi", "adverse-event", "melanomaSafety", "In COMBI-I for advanced melanoma, 176 of 267 people on spartalizumab and 122 of 264 on placebo had treatment-related fever alongside dabrafenib and trametinib."],
    ["42585631-fatal", "combi", "adverse-event", "melanomaSafety", "In COMBI-I for advanced melanoma, serious adverse events had a fatal outcome in 10 of 267 people on spartalizumab and 12 of 264 on placebo, both alongside dabrafenib and trametinib."],
    ["42605077-utility-3", "renal", "quality-of-life", "questionnaires", `${kidney} was associated with a modelled difference in general health improvement of 0.08 points (95% confidence interval 0.05 to 0.12).`],
    ["42605077-function-3", "renal", "quality-of-life", "questionnaires", `${kidney} was associated with a modelled difference in functional well-being improvement of 0.22 points (95% confidence interval -0.19 to 0.63), which crosses no effect.`],
    ["42660909-dfs-med", "icwip", "disease-free-survival", "resected", `${lung} gave a median time to recurrence or death of 48.2 months among 66 people versus 20.0 months among 69.`],
    ["42660909-dfs-5", "icwip", "disease-free-survival", "resected", `${lung} gave estimated 5-year disease-free survival of 39.4% (95% confidence interval 22.2 to 56.2%) versus 25.8% (8.7 to 47.1%).`],
    ["42660909-os", "icwip", "overall-survival", "immature", `${lung} gave a hazard ratio for death of 0.84 (95% confidence interval 0.39 to 1.81).`],
    ["42660909-os-adjusted", "icwip", "overall-survival", "immature", `${lung} gave a hazard ratio for death of 1.06 (95% confidence interval 0.28 to 3.97) when follow-up stopped at the next cancer treatment.`],
    ["42660909-dfs-positive", "icwip", "disease-free-survival", "marker", `${lung} gave a hazard ratio for recurrence or death of 0.48 (95% confidence interval 0.25 to 0.95) in 75 people with detectable circulating tumour DNA.`],
    ["42660909-dfs-negative", "icwip", "disease-free-survival", "marker", `${lung} gave a hazard ratio for recurrence or death of 0.73 (95% confidence interval 0.29 to 1.83) in 30 people without detectable circulating tumour DNA.`],
    ["42660909-trae", "icwip", "adverse-event", "lungSafety", "In ICWIP after surgery and chemotherapy for EGFR-mutated lung adenocarcinoma, 32 of 66 people on icotinib and 16 of 69 on placebo had treatment-related side effects."],
    ["42660909-trae-severe", "icwip", "adverse-event", "lungSafety", "In ICWIP after surgery and chemotherapy for EGFR-mutated lung adenocarcinoma, 1 of 66 people on icotinib and 0 of 69 on placebo had severe or worse treatment-related side effects."],
    ["42660909-stop", "icwip", "treatment-discontinuation", "lungSafety", "In ICWIP after surgery and chemotherapy for EGFR-mutated lung adenocarcinoma, investigators attributed no treatment stops to side effects among 66 people on icotinib and 69 on placebo."],
    ["42660909-qol", "icwip", "quality-of-life", "function", "In ICWIP after surgery and chemotherapy for EGFR-mutated lung adenocarcinoma, the 104 questionnaire respondents showed no significant difference in quality-of-life change between icotinib and placebo."],
  ],
});
