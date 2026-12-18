import batch from "../paper-results-fulltext-pool486-trials-2026-12-18.json";
import { DEFAULT_RULES, definePool, type PoolDesign, type PoolReading, type SliceAdditions } from "./ingestion-pool";

const additions = {
  "neuroendocrine-treatment": {
    cohorts: [
      { id: "p486-ax", trial: "axinet", n: 256, description: "AXINET randomised population" },
      { id: "p486-ax-scans", trial: "axinet", n: 243, containedIn: "p486-ax", description: "Patients with scans available for central response assessment" },
      { id: "p486-ax-safety", trial: "axinet", n: 255, containedIn: "p486-ax", description: "Patients who received at least one dose" },
    ], bindings: [], claims: [], defeaters: [],
  },
  "indolent-mantle-lymphoma": {
    cohorts: [
      { id: "p486-s0016-randomised", trial: "swog-s0016", n: 554, description: "Patients randomised in the SWOG long-term report" },
      { id: "p486-s0016", trial: "swog-s0016", n: 531, containedIn: "p486-s0016-randomised", description: "Eligible patients in the modified intention-to-treat analysis" },
    ], bindings: [], claims: [], defeaters: [],
  },
  "rectal-neoadjuvant": {
    cohorts: [
      { id: "p486-stellar", trial: "stellar-rectal", n: 539, containedIn: "wave9h-stellar-itt", description: "STELLAR participants with total chemotherapy duration available" },
      { id: "p486-stellar-tnt", trial: "stellar-rectal", n: 273, containedIn: "p486-stellar", description: "Total neoadjuvant therapy cohort with duration available" },
      { id: "p486-stellar-crt", trial: "stellar-rectal", n: 266, containedIn: "p486-stellar", description: "Long-course chemoradiotherapy cohort with duration available" },
      { id: "p486-stellar-tnt-op", trial: "stellar-rectal", n: 217, containedIn: "p486-stellar-tnt", description: "Surgical subset after total neoadjuvant therapy" },
      { id: "p486-stellar-crt-op", trial: "stellar-rectal", n: 206, containedIn: "p486-stellar-crt", description: "Surgical subset after long-course chemoradiotherapy" },
    ], bindings: [], claims: [], defeaters: [],
  },
} satisfies SliceAdditions;

const octreotide = { kind: "drug", id: "octreotide-lanreotide", qualifier: "octreotide LAR" } as const;
const chop = ["cyclophosphamide", "doxorubicin", "vincristine", "prednisone"];
const designs = {
  ax: {
    slice: "neuroendocrine-treatment",
    population: { cancer: "neuroendocrine", netSetting: ["unresectable-progressive", "metastatic-progressive"], netGrade: ["grade-1", "grade-2"], netPrimary: ["midgut", "hindgut", "other-gastrointestinal", "lung", "other-extrapancreatic", "unknown-primary"] },
    intervention: ["axitinib", octreotide], comparator: [octreotide], comparatorKind: "placebo",
  },
  fl: {
    slice: "indolent-mantle-lymphoma",
    population: { cancer: "follicular-lymphoma", flSetting: ["advanced-untreated-needing-treatment"], performanceStatus: ["0-1", "2"] },
    intervention: ["rituximab", ...chop], comparator: [...chop, { kind: "strategy", id: "iodine-131-tositumomab-after-chop" }], comparatorKind: "active",
  },
} satisfies Record<string, PoolDesign>;

const limits = {
  main: "The primary comparison was inconclusive. The confidence interval crosses no effect and the groups differed in some baseline risk factors.",
  central: "Reviewers assessed scans retrospectively and some scans were unavailable. The primary investigator assessment was inconclusive.",
  response: "Response was a secondary outcome. Tumour shrinkage alone cannot establish a survival advantage.",
  scans: "Only patients with available scans entered this secondary response analysis. The published exact test does not reproduce from the reported counts.",
  safety: "The safety analysis covered patients who started treatment and counted events through the month after treatment. Treatment duration differed between arms.",
  stop: "The reported reasons for stopping treatment depend on how investigators judged whether the drug caused an event.",
  long: "This secondary analysis excluded ineligible patients after randomisation. Less frequent late assessments could miss relapses.",
  late: "This secondary analysis included eligible participants only. Small event counts limit comparisons of late harms.",
  duration: "This post hoc comparison groups patients by chemotherapy received. Health and ability to complete treatment may explain part of the association.",
  weighted: "This post hoc sensitivity analysis reuses the same participants. Weighting cannot remove differences in unmeasured health factors.",
};
type Reading = PoolReading<keyof typeof designs, keyof typeof limits>;
const pfs = "progression-free-survival";
const ax = "In AXINET for advanced extrapancreatic neuroendocrine tumours";
const fl = "In SWOG S0016 for previously untreated advanced or bulky follicular lymphoma";
const readings: Reading[] = [
  ["ax-local", "ax", pfs, "main", `${ax}, the primary investigator review found no clear difference in progression or death with axitinib versus placebo alongside octreotide (hazard ratio 0.86, 95% CI 0.65 to 1.15).`],
  ["ax-central", "ax", pfs, "central", `${ax}, the secondary central review favoured axitinib over placebo alongside octreotide for progression or death (hazard ratio 0.71, 95% CI 0.54 to 0.94).`],
  ["ax-local-median", "ax", pfs, "main", `${ax}, investigators estimated median progression-free survival at 17.2 months (95% CI 13.6 to 24.7) with axitinib and 13.1 months (95% CI 10.9 to 18.6) with placebo, both with octreotide.`],
  ["ax-central-median", "ax", pfs, "central", `${ax}, central reviewers estimated median progression-free survival at 16.6 months (95% CI 13.5 to 24.2) with axitinib and 9.9 months (95% CI 8.2 to 13.9) with placebo, both with octreotide.`],
  ["ax-local-orr", "ax", "objective-response", "response", `${ax}, investigators saw responses in 22 of 126 patients on axitinib and 6 of 130 on placebo, both with octreotide.`],
  ["ax-central-orr", "ax", "objective-response", "scans", `${ax}, among patients with available scans, central reviewers saw responses in 15 of 117 patients on axitinib and 4 of 126 on placebo, both with octreotide.`],
  ["ax-local-complete", "ax", "complete-response", "response", `${ax}, investigators saw complete responses in 2 of 126 patients on axitinib and 1 of 130 on placebo, both with octreotide.`],
  ["ax-central-complete", "ax", "complete-response", "central", `${ax}, among patients with available scans, central reviewers saw complete responses in 2 of 117 patients on axitinib and 0 of 126 on placebo, both with octreotide.`],
  ["ax-any", "ax", "adverse-event", "safety", `${ax}, 96.8% of patients who started axitinib and 95.4% who started placebo had an adverse event. Both groups received octreotide.`],
  ["ax-serious", "ax", "adverse-event", "safety", `${ax}, 48 patients (38.4%) on axitinib and 30 (23.1%) on placebo had a serious adverse event. Both groups received octreotide.`],
  ["ax-fatal", "ax", "adverse-event", "safety", `${ax}, investigators judged that treatment might have contributed to one death (0.8%) on axitinib and two (1.5%) on placebo. Both groups received octreotide.`],
  ["ax-stop-all", "ax", "treatment-discontinuation", "stop", `${ax}, 109 of 126 patients assigned axitinib and 110 of 130 assigned placebo alongside octreotide had stopped treatment by the cutoff.`],
  ["ax-stop-related", "ax", "treatment-discontinuation", "stop", `${ax}, treatment-related side effects led 18.3% of the 126 patients assigned axitinib and 3.1% of the 130 assigned placebo to stop treatment. Both arms received octreotide.`],
  ["ax-stop-unrelated", "ax", "treatment-discontinuation", "stop", `${ax}, adverse events judged unrelated to treatment led 6.4% of the 126 patients assigned axitinib and 2.3% of the 130 assigned placebo to stop treatment. Both arms received octreotide.`],
  ["fl-os", "fl", "overall-survival", "long", `${fl}, estimated 15-year survival was 73% (95% CI 67.2% to 78.4%) with R-CHOP and 67% (95% CI 60.7% to 72.6%) with CHOP followed by radioimmunotherapy. The difference was inconclusive.`],
  ["fl-pfs", "fl", pfs, "long", `${fl}, estimated 15-year progression-free survival was 34% (95% CI 28.2% to 40%) with R-CHOP and 47% (95% CI 40.4% to 53%) with CHOP followed by radioimmunotherapy.`],
  ["fl-second", "fl", "second-primary", "late", `${fl}, second cancers occurred in 59 of 267 patients on R-CHOP and 52 of 264 on CHOP followed by radioimmunotherapy.`],
  ["fl-myeloid", "fl", "second-primary", "late", `${fl}, acute myeloid leukaemia or myelodysplastic syndrome developed in 6 of 267 patients on R-CHOP and 14 of 264 on CHOP followed by radioimmunotherapy.`],
];

// The table reports both severity bands on one line. Only the higher band is read here.
for (const row of batch["41719493"]) {
  if (!row.id.startsWith("p486-ax-ae-") || !row.groups) continue;
  const [a, b] = row.groups;
  if (typeof a !== "object" || typeof b !== "object" || !("percent" in a && "percent" in b && "numerator" in a && "numerator" in b)) throw new Error(row.id);
  const event = row.endpoint.replace("diarrhea", "diarrhoea").replace("asthenia", "weakness");
  readings.push([row.id.slice("p486-".length), "ax", "adverse-event", "safety",
    `${ax}, grade 3 to 5 ${event.toLowerCase()} occurred in ${a.numerator} ${a.numerator === 1 ? "patient" : "patients"} (${a.percent}%) on axitinib and ${b.numerator} (${b.percent}%) on placebo, both with octreotide.`]);
}

// Each table cell compares duration received within one model. Never compare the randomised schedules here.
const duration = [
  "No chemotherapy", "3 to 12 weeks of chemotherapy", "15 weeks of chemotherapy", "At least 18 weeks of chemotherapy",
];
const endpoints = {
  "Disease-free survival": "disease-free-survival", "Overall survival": "overall-survival",
  "Distant metastasis": "distant-metastasis", "Locoregional recurrence": "locoregional-recurrence",
} as const;
const exposure = (group: string) => {
  const index = duration.indexOf(group);
  if (index < 0) throw new Error(group);
  return { kind: "strategy" as const, id: ["no-chemotherapy", "chemotherapy-3-to-12-weeks", "chemotherapy-15-weeks", "chemotherapy-at-least-18-weeks"][index] };
};
for (const row of batch["41742206"]) {
  // The slice cannot specify both the actual schedule and subsequent surgery at randomisation.
  // Keep those nested estimates with the article, outside the pooled duration claims.
  if (row.subgroup || !row.group || !row.referenceGroup || !row.confidenceInterval) continue;
  const design: PoolDesign = {
    slice: "rectal-neoadjuvant",
    population: { cancer: "colorectal", primarySite: ["rectum"], clinicalStage: ["II", "III"], phase: ["neoadjuvant"] },
    intervention: [exposure(row.group)], comparator: [exposure(row.referenceGroup)], comparatorKind: "active",
  };
  const endpoint = endpoints[row.endpoint as keyof typeof endpoints];
  if (!endpoint) throw new Error(row.endpoint);
  const weighted = row.model?.name.includes("weighting");
  const limit = weighted ? "weighted" : "duration";
  const { lower, upper } = row.confidenceInterval;
  const result = `In STELLAR for locally advanced rectal cancer, the post hoc${weighted ? " weighted" : ""} analysis compared ${row.group.toLowerCase()} with ${row.referenceGroup.toLowerCase()}. The hazard ratio for ${row.endpoint.toLowerCase()} was ${row.estimate} (95% CI ${lower} to ${upper}).`;
  readings.push([row.id.slice("p486-".length), design, endpoint, limit, result]);
}

export const pool486 = definePool({
  pool: 486, prefix: "p486-", results: batch, additions, designs, limits, readings,
  rules: {
    // Central response rates exclude patients without scans. Central PFS uses the full trial cohort.
    inference: (r, c) => r.cohort === "p486-ax-scans" ? "rate-description"
      : r.groupBasis === "received-treatment" ? "observational-comparison" : DEFAULT_RULES.inference(r, c),
    kind: (r, c) => r.cohort === "p486-ax-scans" ? "rate"
      : r.groupBasis === "received-treatment" ? "prognosis" : DEFAULT_RULES.kind(r, c),
  },
});
