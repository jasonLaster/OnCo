import batch from "../paper-results-fulltext-pool504-trials-2026-12-18.json";
import { DEFAULT_RULES, definePool, type PoolDesign, type PoolReading, type SliceAdditions } from "./ingestion-pool";

const designs = {
  emerald: {
    slice: "metastatic-her2",
    population: { cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["III", "IV"] },
    intervention: ["eribulin", "trastuzumab", "pertuzumab"],
    comparator: [{ kind: "strategy", id: "docetaxel-or-paclitaxel" }, "trastuzumab", "pertuzumab"],
    comparatorKind: "active",
  },
  lung: {
    slice: "sclc-treatment",
    population: { cancer: "extensive-stage-sclc", phase: ["metastatic-first-line"], performanceStatus: ["0-1"] },
    intervention: ["socazolimab", "carboplatin", "etoposide"],
    comparator: ["carboplatin", "etoposide"], comparatorKind: "placebo",
  },
  clones: {
    slice: "indolent-mantle-lymphoma",
    population: { cancer: "mantle-cell-lymphoma", mclLine: ["first-line"] },
    intervention: [], comparator: [], comparatorKind: "none",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "metastatic-her2": {
    cohorts: [
      { id: "p504-emerald", trial: "nct03264547", n: 446, description: "Japanese EMERALD randomised population" },
      { id: "p504-emerald-safe", trial: "nct03264547", n: 442, containedIn: "p504-emerald", description: "Patients who received treatment" },
      { id: "p504-emerald-qol", trial: "nct03264547", n: 437, containedIn: "p504-emerald", description: "Baseline and follow-up quality of life questionnaires" },
    ], bindings: [], claims: [], defeaters: [],
  },
  "sclc-treatment": {
    cohorts: [
      { id: "p504-soca", trial: "nct04878016", n: 498, description: "Randomised in the socazolimab trial" },
      { id: "p504-soca-fas", trial: "nct04878016", n: 496, containedIn: "p504-soca", description: "Treated patients by random assignment" },
      { id: "p504-soca-safe", trial: "nct04878016", n: 496, containedIn: "p504-soca", overlapsWith: ["p504-soca-fas"], description: "The same treated patients grouped by drug received" },
    ], bindings: [], claims: [], defeaters: [],
  },
  "indolent-mantle-lymphoma": {
    cohorts: [
      { id: "p504-mcl", trial: "nct02354313", n: 300, description: "FIL MCL0208 enrolled population before maintenance selection" },
      { id: "p504-mcl-base", trial: "nct02354313", n: 254, containedIn: "p504-mcl", description: "Samples available at diagnosis" },
      { id: "p504-mcl-pairs", trial: "nct02354313", n: 191, containedIn: "p504-mcl-base", description: "Samples at diagnosis and after transplant" },
    ], bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

const limits = {
  breast: "Investigators knew which treatment people received. Most people in the taxane group received docetaxel. The study included prior treatment for recurrence.",
  survival: "This secondary analysis had relatively few deaths. The confidence interval crosses no effect.",
  qol: "Only people who completed questionnaires at baseline and later contributed. The reported interval and test disagree about statistical significance.",
  symptoms: "Only people with follow-up questionnaires contributed. Knowing the treatment may have influenced reporting.",
  toxicity: "These are selected drug-related events among treated patients. Treatment lasted longer with eribulin.",
  efficacy: "The study included people in China who could carry out most daily activities. The analysis excluded people who never received treatment.",
  response: "Response was assessed only in evaluable patients. The table gives the wider treated group in its heading.",
  safety: "These counts use treatment received. A person assigned placebo received socazolimab and changed groups for this analysis.",
  immune: "The two supplementary tables disagree on the severe event count with socazolimab. This reading uses the table that agrees with the main text.",
  marker: "The study measured clones in a selected group with available samples. These comparisons cannot show whether maintenance treatment helps.",
  large: "Very few people had large clones. The main text and abstract describe the comparison group differently. This estimate follows the main text.",
  adjusted: "The authors adjusted for baseline risks but left the precise reference group and model size unclear. Few people had large clones.",
};
type Reading = PoolReading<keyof typeof designs, keyof typeof limits>;
const breast = "In EMERALD for advanced HER2-positive breast cancer, both groups received trastuzumab and pertuzumab with first-line chemotherapy.";
const lung = "Chen’s first-line trial in extensive-stage small-cell lung cancer compared socazolimab with placebo alongside carboplatin and etoposide.";
const mcl = "Ragaini’s study examined blood cell clones at diagnosis in previously untreated mantle cell lymphoma.";
// Septic shock has no corresponding situation or vasopressor endpoint. The paper retains the three-way comparison.
// The earlier lung survival analysis is superseded. Response duration and clinical benefit lack matching endpoints.
const readings: Reading[] = [
  ["39787453-pfs", "emerald", "progression-free-survival", "breast", `${breast} Eribulin met the noninferiority margin of 1.33 against a taxane for progression or death (hazard ratio 0.95, 95% confidence interval 0.76 to 1.19).`],
  ["39787453-median-pfs", "emerald", "progression-free-survival", "breast", `${breast} Among 446 patients, median progression-free survival was 14.0 months with eribulin and 12.9 months with a taxane.`],
  ["39787453-pfs-logrank", "emerald", "progression-free-survival", "breast", `${breast} The separate comparison of progression-free survival curves for eribulin and a taxane in 446 patients gave a log-rank P value of 0.68.`],
  ["39787453-pfs-events", "emerald", "progression-free-survival", "breast", `${breast} Progression or death occurred in 159 of 224 patients on eribulin and 153 of 222 on a taxane.`],
  ["39787453-deaths", "emerald", "overall-survival", "survival", `${breast} At the cutoff, 60 of 224 people on eribulin and 54 of 222 on a taxane had died.`],
  ["39787453-os", "emerald", "overall-survival", "survival", `${breast} The hazard ratio for death with eribulin versus a taxane was 1.09 (95% confidence interval 0.76 to 1.58).`],
  ["39787453-median-os", "emerald", "overall-survival", "survival", `${breast} Among 446 patients, median survival was 65.3 months with a taxane and had yet to be reached with eribulin.`],
  ["39787453-orr", "emerald", "objective-response", "breast", `${breast} Tumours responded in 172 of 224 patients on eribulin and 167 of 222 on a taxane.`],
  ["39787453-cr", "emerald", "complete-response", "breast", `${breast} Investigators recorded complete responses in 26 of 224 patients on eribulin and 30 of 222 on a taxane.`],
  ["39787453-qol", "emerald", "quality-of-life", "qol", `${breast} The hazard ratio for worsening quality of life with eribulin versus a taxane was 0.80 (95% confidence interval 0.66 to 0.99, P = 0.08).`],
  ["39787453-median-qol", "emerald", "quality-of-life", "qol", `${breast} In 437 respondents the median time to worse quality of life was 7.16 months with eribulin and 4.57 with a taxane.`],
  ["39787453-qol-6", "emerald", "quality-of-life", "symptoms", `${breast} Among 437 respondents, 62.7% on eribulin and 43.8% on a taxane maintained quality of life at 6 months.`],
  ["39787453-qol-12", "emerald", "quality-of-life", "symptoms", `${breast} Among 437 respondents, 30.3% on eribulin and 25.7% on a taxane maintained quality of life at 12 months.`],
  ["39800716-deaths", "lung", "overall-survival", "efficacy", `${lung} In the final analysis, 182 of 248 people on socazolimab and 200 of 248 on placebo had died.`],
  ["39800716-events-irc", "lung", "progression-free-survival", "efficacy", `${lung} Independent review recorded progression or death in 155 of 248 patients on socazolimab and 185 of 248 on placebo.`],
  ["39800716-events-site", "lung", "progression-free-survival", "efficacy", `${lung} Investigators recorded progression or death in 199 of 248 patients on socazolimab and 214 of 248 on placebo.`],
  ["39800716-os", "lung", "overall-survival", "efficacy", `${lung} Of 498 randomised patients, 496 received treatment. The final hazard ratio for death was 0.799 (95% confidence interval 0.652 to 0.979).`],
  ["39800716-median-os", "lung", "overall-survival", "efficacy", `${lung} Among 496 treated patients, median survival was 13.90 months with socazolimab and 11.58 months with placebo.`],
  ["39800716-os-1", "lung", "overall-survival", "efficacy", `${lung} In 496 treated patients, estimated survival at one year was 56.8% with socazolimab and 48.8% with placebo.`],
  ["39800716-os-2", "lung", "overall-survival", "efficacy", `${lung} In 496 treated patients, estimated survival at two years was 20.7% with socazolimab and 5.9% with placebo.`],
  ["39808795-pfs-large", "clones", "progression-free-survival", "large", `${mcl} For large clones versus no clones, the hazard ratio for progression or death was 2.93 (confidence interval 1.36 to 6.31).`],
  ["39808795-os-large", "clones", "overall-survival", "large", `${mcl} For large clones versus no clones, the hazard ratio for death was 3.02 (confidence interval 1.21 to 7.55).`],
  ["39808795-pfs-adjusted", "clones", "progression-free-survival", "adjusted", `${mcl} The adjusted hazard ratio for progression or death associated with large clones was 2.27 (confidence interval 1.03 to 5.01).`],
  ["39808795-os-adjusted", "clones", "overall-survival", "adjusted", `${mcl} The adjusted hazard ratio for death associated with large clones was 1.87 (confidence interval 0.71 to 4.87).`],
  ["39808795-pfs-any", "clones", "progression-free-survival", "marker", `${mcl} In 254 patients, progression-free survival showed no clear difference by presence of a clone of any size (P = 0.457).`],
  ["39808795-os-any", "clones", "overall-survival", "marker", `${mcl} In 254 patients, overall survival showed no clear difference by presence of a clone of any size (P = 0.514).`],
  ["39808795-pfs-threshold", "clones", "progression-free-survival", "marker", `${mcl} Among 254 patients, progression-free survival was shorter in the group at or above the 10% threshold for large clones (log-rank P = 0.006).`],
  ["39808795-os-threshold", "clones", "overall-survival", "marker", `${mcl} Among 254 patients, survival was shorter in the group at or above the 10% threshold for large clones (log-rank P = 0.006).`],
  ["39808795-pfs-post", "clones", "progression-free-survival", "marker", "In Ragaini’s mantle cell lymphoma study, progression-free survival after transplant showed no clear difference by post-transplant clone status among 191 patients (P = 0.53)."],
  ["39808795-os-post", "clones", "overall-survival", "marker", "In Ragaini’s mantle cell lymphoma study, overall survival after transplant showed no clear difference by post-transplant clone status among 191 patients (P = 0.81)."],
];

for (const row of [...batch["39787453"], ...batch["39800716"]]) {
  if (row.endpointType !== "safety" || !("groups" in row) || !row.groups) continue;
  const [a, b] = row.groups;
  if (!a || !b || typeof a === "string" || typeof b === "string" || !("denominator" in a) || !("denominator" in b)) continue;
  const first = row.id.startsWith("39787453");
  const event = row.endpoint.toLowerCase();
  const outcome = event.includes("discontinuation") ? "treatment-discontinuation" : "adverse-event";
  const treatment = first ? "eribulin" : "socazolimab";
  const control = first ? "a taxane" : "placebo";
  readings.push([row.id, first ? "emerald" : "lung", outcome, first ? "toxicity" : row.id.endsWith("immune-severe") ? "immune" : "safety",
    `${first ? breast : lung} Researchers recorded ${event} in ${a.numerator} of ${a.denominator} people given ${treatment} and ${b.numerator} of ${b.denominator} given ${control}.`]);
}
for (const [suffix, assessor, ratio, ci, medians, early, late, responses] of [
  ["irc", "Independent review", "0.569", "0.457 to 0.708", "5.55 and 4.37", "41.3% and 21.9%", "18.2% and 5.2%", "75.5% (95% confidence interval 69.5 to 80.9) and 68.1% (61.7 to 74.0)"],
  ["site", "Investigator review", "0.653", "0.536 to 0.795", "5.32 and 4.30", "33.3% and 21.2%", "12.2% and 3.1%", "70.5% (95% confidence interval 64.2 to 76.3) and 65.3% (58.8 to 71.3)"],
]) {
  readings.push(
    [`39800716-pfs-${suffix}`, "lung", "progression-free-survival", "efficacy", `${lung} ${assessor} found a hazard ratio for progression or death of ${ratio} (95% confidence interval ${ci}).`],
    [`39800716-median-pfs-${suffix}`, "lung", "progression-free-survival", "efficacy", `${lung} ${assessor} in 496 treated patients found median progression-free survival of ${medians} months, respectively.`],
    [`39800716-pfs-6-${suffix}`, "lung", "progression-free-survival", "efficacy", `${lung} ${assessor} in 496 treated patients estimated progression-free survival at 6 months at ${early}, respectively.`],
    [`39800716-pfs-12-${suffix}`, "lung", "progression-free-survival", "efficacy", `${lung} ${assessor} in 496 treated patients estimated progression-free survival at 12 months at ${late}, respectively.`],
    [`39800716-orr-${suffix}`, "lung", "objective-response", "response", `${lung} ${assessor} found objective responses in ${responses} of evaluable patients, respectively.`],
  );
}

export const pool504 = definePool({
  pool: 504, results: batch, additions, designs, limits, readings,
  rules: {
    ...DEFAULT_RULES,
    kind: (r, c) => r.groupBasis === "measured-characteristic" ? "prognosis" : DEFAULT_RULES.kind(r, c),
    inference: (r, c) => r.groupBasis === "measured-characteristic" ? "prognostic-association" : DEFAULT_RULES.inference(r, c),
  },
});
