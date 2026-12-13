import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool131-unread-rcts-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { advanced } from "./metastatic-hrpos/situations";

// NCBI PMC efetch JATS, SHA-256 before parsing. Trial registry outcome definitions
// confirm the randomisation clocks (PROSPER NCT02003924, LIBRETTO-431 NCT04194944,
// EMBER-3 NCT04975308 and INAVO120 NCT04191499).
// PMC8288034 beb91cadadb02685f28a7e6d75a2c276ce74d224af62cc2b09553cc8d8d11aa9
// PMC10698285 3e5b3bd3b5685b024299a7840e5272415437521118c634f5e2c048555c759179
// PMC13674379 bce21f68233be87a4f17d8fc5b057abeed06ca2076685ac5dce534625c2cbc18
// PMC13496148 228a3a29357f754b8ff8965d409963c8891c0fdaccdf681fbbfe7798022f7ad0

const limits = {
  window: "The primary analysis counted deaths without radiographic progression only through 112 days after stopping treatment. This endpoint differs from overall survival.",
  sensitivity: "This sensitivity analysis changes the window for counting deaths in the same participants. It provides no independent replication.",
  early: "This was the first interim survival analysis. The interval included both benefit and harm and neither group had reached median survival.",
  prSafety: "The reporting period was longer with enzalutamide. The safety table includes events regardless of whether treatment caused them.",
  planned: "This interim analysis was restricted to patients whose physicians had planned pembrolizumab before randomisation. These patients also contributed to the overall comparison.",
  response: "Response was assessed in the planned pembrolizumab population. Tumour shrinkage alone cannot establish a survival advantage.",
  partners: "The authors described the direction of the estimates. This statement supplies no interaction test and cannot establish equal benefit across fusion partners.",
  crossover: "Survival data were immature and the interval included benefit and harm. Patients could switch from control treatment to selpercatinib after progression.",
  overall: "This interim comparison included controls with and without pembrolizumab. It cannot isolate the contribution of pembrolizumab.",
  libSafety: "Safety included patients who started treatment. Exposure was longer with selpercatinib and the control regimens varied.",
  mono: "Investigators knew the treatment assignment. The interval for the overall comparison included no effect. This does not establish equivalence.",
  hierarchy: "Overall survival was immature. The progression endpoint in this population missed its threshold, so the trial could not formally test this survival comparison.",
  mutated: "The protocol elevated this subgroup endpoint during the trial. The hazards changed over time. A within-group result cannot establish an interaction with mutation status.",
  boundary: "Few deaths had occurred at this interim analysis. The nominal P value did not meet the prespecified interim boundary. A difference by mutation status remains unproven.",
  combo: "The combination arm opened after enrolment began. Only concurrent controls contributed and investigators knew the assigned therapy.",
  comboOs: "Few deaths had occurred and the interval included both benefit and harm. The comparison used only concurrent controls.",
  modifier: "The reported pattern across subgroups does not provide a test for interaction or establish equal treatment effects.",
  emSafety: "These descriptive rates include all patients who started each regimen. The monotherapy safety group includes patients enrolled before the combination arm opened.",
  final: "This final survival comparison applies to early relapse during or after adjuvant endocrine therapy. Subsequent treatments differed between groups and could influence survival.",
  landmark: "These estimates describe survival at a fixed time. The trial tested the overall survival curves and did not establish a separate effect at this time point.",
  update: "The updated progression analysis was descriptive. It follows the same patients as the primary analysis.",
  confirm: "Investigators assessed confirmed responses in people with measurable disease. Response alone cannot establish longer survival.",
  inSafety: "Safety followed treatment received. Exposure was longer with inavolisib and both groups also received palbociclib and fulvestrant.",
  glucose: "Entry required low fasting glucose and glycated haemoglobin levels. These rates may underestimate risk in people with poorer glucose control.",
  component: "This outcome concerns stopping inavolisib or placebo. It does not count every interruption or discontinuation of the other drugs.",
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen"> & {
  slice: string;
  population: Situation;
};
const lung: Situation = {
  cancer: "nsclc", clinicalStage: ["III", "IV"], nsclcHistology: ["non-squamous"],
  driverAlteration: ["ret-rearranged"], resectability: ["locally-advanced", "metastatic"],
};
const mono: Design = {
  slice: "metastatic-hrpos", population: advanced, intervention: ["imlunestrant"], comparatorKind: "active",
  comparator: [{ kind: "strategy", id: "fulvestrant-or-exemestane" }],
  regimen: "Imlunestrant versus fulvestrant or exemestane after an aromatase inhibitor",
};
const designs = {
  prosper: {
    slice: "prostate-localised", population: { cancer: "prostate-nmcrpc" },
    intervention: ["enzalutamide"], comparatorKind: "placebo",
    regimen: "Enzalutamide versus placebo with continued androgen deprivation and rapidly rising PSA",
  },
  planned: {
    slice: "metastatic-nsclc", population: lung, intervention: ["selpercatinib"], comparatorKind: "active",
    comparator: [{ kind: "strategy", id: "platinum-pemetrexed" }, "pembrolizumab"],
    regimen: "First-line selpercatinib versus platinum and pemetrexed with planned pembrolizumab",
  },
  libretto: {
    slice: "metastatic-nsclc", population: lung, intervention: ["selpercatinib"], comparatorKind: "active",
    comparator: [{ kind: "strategy", id: "platinum-pemetrexed-with-or-without-pembrolizumab" }],
    regimen: "First-line selpercatinib versus platinum and pemetrexed with or without pembrolizumab",
  },
  mono,
  mutated: { ...mono, population: { ...advanced, esr1Mutation: ["mutated"] } },
  combo: {
    slice: "metastatic-hrpos", population: advanced, intervention: ["imlunestrant", "abemaciclib"],
    comparator: ["imlunestrant"], comparatorKind: "active",
    regimen: "Imlunestrant with versus without abemaciclib after an aromatase inhibitor",
  },
  inavo: {
    slice: "metastatic-hrpos", population: { ...advanced, pi3kAktPten: ["pik3ca-mutated"] },
    intervention: ["inavolisib", "palbociclib", "fulvestrant"], comparator: ["palbociclib", "fulvestrant"],
    comparatorKind: "placebo", regimen: "Inavolisib versus placebo added to palbociclib and fulvestrant after early endocrine relapse",
  },
} satisfies Record<string, Design>;

const additions: Record<string, SliceAddition> = {
  "prostate-localised": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p131-pr", trial: "prosper", n: 1401, description: "PROSPER — Men with nonmetastatic castration-resistant prostate cancer and a PSA doubling time of ten months or less continuing androgen deprivation." },
      { id: "p131-pr-safe", trial: "prosper", n: 1395, description: "PROSPER — Men who took at least one dose of enzalutamide or placebo.", containedIn: "p131-pr" },
    ],
  },
  "metastatic-nsclc": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p131-lib", trial: "libretto-431", n: 261, description: "LIBRETTO-431 — Patients with unresectable stage IIIB, IIIC or IV RET fusion-positive nonsquamous NSCLC and no prior systemic treatment for metastatic disease." },
      { id: "p131-lib-p", trial: "libretto-431", n: 212, description: "LIBRETTO-431 — Patients whose physicians planned pembrolizumab if assigned to control.", containedIn: "p131-lib" },
      { id: "p131-lib-safe", trial: "libretto-431", n: 256, description: "LIBRETTO-431 — Patients who started treatment, including controls with or without pembrolizumab.", containedIn: "p131-lib" },
    ],
  },
  "metastatic-hrpos": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p131-em", trial: "ember-3", n: 874, description: "EMBER-3 — ER-positive, HER2-negative advanced breast cancer progressing during or after an aromatase inhibitor." },
      { id: "p131-em-mono", trial: "ember-3", n: 661, description: "EMBER-3 — Randomised to imlunestrant or standard endocrine monotherapy.", containedIn: "p131-em" },
      { id: "p131-em-mut", trial: "ember-3", n: 256, description: "EMBER-3 — Patients with ESR1 mutations in the monotherapy comparison.", containedIn: "p131-em-mono" },
      { id: "p131-em-combo", trial: "ember-3", n: 426, description: "EMBER-3 — Concurrent randomisation to imlunestrant with or without abemaciclib.", containedIn: "p131-em", overlapsWith: ["p131-em-mono"] },
      { id: "p131-em-safe", trial: "ember-3", n: 859, description: "EMBER-3 — Participants who started any trial treatment.", containedIn: "p131-em" },
      { id: "p131-em-safe-mono", trial: "ember-3", description: "EMBER-3 — Patients who started imlunestrant alone or standard endocrine therapy.", containedIn: "p131-em-safe" },
      { id: "p131-em-safe-combo", trial: "ember-3", description: "EMBER-3 — Patients who started imlunestrant with or without abemaciclib, including nonconcurrent monotherapy controls.", containedIn: "p131-em-safe", overlapsWith: ["p131-em-safe-mono"] },
      { id: "p131-in", trial: "inavo120", n: 325, description: "INAVO120 — PIK3CA-mutated, hormone receptor-positive, HER2-negative advanced breast cancer recurring during or within a year after adjuvant endocrine therapy." },
      { id: "p131-in-safe", trial: "inavo120", description: "INAVO120 — Patients grouped by treatment received, with 161 on inavolisib and 163 on placebo.", containedIn: "p131-in" },
    ],
  },
};

// PROSPER's composite includes death, so use the radiographic progression family
// and retain its precise metastasis-free survival definition on the result.
const readings: [string, keyof typeof designs, Endpoint, keyof typeof limits, string][] = [
  ["p131-pr-mfs", "prosper", "radiographic-progression-free-survival", "window", "The hazard ratio for radiographic progression or death was 0.29 with enzalutamide versus placebo."],
  ["p131-pr-mfs-median", "prosper", "radiographic-progression-free-survival", "window", "Median metastasis-free survival was 36.6 months with enzalutamide and 14.7 months with placebo."],
  ["p131-pr-mfs-sensitivity", "prosper", "radiographic-progression-free-survival", "sensitivity", "Counting deaths regardless of timing gave a hazard ratio of 0.30 with enzalutamide versus placebo."],
  ["p131-pr-os", "prosper", "overall-survival", "early", "At the first interim analysis, the hazard ratio for death was 0.80 with enzalutamide versus placebo. The interval included no difference."],
  ["p131-pr-os-median", "prosper", "overall-survival", "early", "Neither arm had reached median overall survival at this interim analysis."],
  ["p131-pr-severe", "prosper", "adverse-event", "prSafety", "Grade 3 or higher adverse events occurred in 31% with enzalutamide and 23% with placebo."],
  ["p131-pr-serious", "prosper", "adverse-event", "prSafety", "Serious adverse events occurred in 24% with enzalutamide and 18% with placebo."],
  ["p131-pr-stop", "prosper", "treatment-discontinuation", "prSafety", "In the safety population, adverse events led to discontinuation in 9% with enzalutamide and 6% with placebo."],
  ["p131-lib-planned-pfs", "planned", "progression-free-survival", "planned", "When pembrolizumab was planned for controls, the hazard ratio for progression or death was 0.46 with selpercatinib versus chemotherapy plus pembrolizumab."],
  ["p131-lib-planned-median", "planned", "progression-free-survival", "planned", "With pembrolizumab planned for controls, median progression-free survival was 24.8 months with selpercatinib and 11.2 months with control treatment."],
  ["p131-lib-response", "planned", "objective-response", "response", "Central review found objective responses in 84% with selpercatinib and 65% with chemotherapy plus pembrolizumab."],
  ["p131-lib-subgroups", "planned", "progression-free-survival", "partners", "The authors reported longer progression-free survival with selpercatinib across the fusion partners examined."],
  ["p131-lib-planned-os", "planned", "overall-survival", "crossover", "In the population with pembrolizumab planned for controls, the interim hazard ratio for death was 0.96."],
  ["p131-lib-pfs", "libretto", "progression-free-survival", "overall", "Across all randomised patients, the hazard ratio for progression or death was 0.48 with selpercatinib versus chemotherapy with or without pembrolizumab."],
  ["p131-lib-median", "libretto", "progression-free-survival", "overall", "In the full trial, median progression-free survival was 24.8 months with selpercatinib and 11.2 months with control treatment."],
  ["p131-lib-os", "libretto", "overall-survival", "crossover", "Across all randomised patients, the interim hazard ratio for death was 1.04 with selpercatinib versus control."],
  ["p131-lib-severe", "libretto", "adverse-event", "libSafety", "Grade 3 or higher adverse events occurred in 70% with selpercatinib and 57% with control treatment."],
  ["p131-lib-stop", "libretto", "treatment-discontinuation", "libSafety", "Adverse events led to permanent discontinuation in 10% with selpercatinib and 2% with control treatment."],
  ["p131-em-pfs", "mono", "progression-free-survival", "mono", "In the overall monotherapy comparison, the hazard ratio for progression or death was 0.87. The interval included no difference."],
  ["p131-em-median", "mono", "progression-free-survival", "mono", "Median progression-free survival was 5.6 months with imlunestrant and 5.5 months with standard endocrine therapy."],
  ["p131-em-os", "mono", "overall-survival", "hierarchy", "The interim hazard ratio for death was 0.69 in the overall monotherapy comparison. The testing plan did not allow a formal test."],
  ["p131-em-mut-median", "mutated", "progression-free-survival", "mutated", "Among patients with ESR1 mutations, median progression-free survival was 5.5 months with imlunestrant and 3.8 months with standard therapy."],
  ["p131-em-mut-mean", "mutated", "progression-free-survival", "mutated", "Among patients with ESR1 mutations, mean progression-free time through 19.4 months was 2.6 months longer with imlunestrant."],
  ["p131-em-mut-os", "mutated", "overall-survival", "boundary", "In patients with ESR1 mutations, the interim hazard ratio for death was 0.55. The result missed the interim significance threshold."],
  ["p131-em-combo-pfs", "combo", "progression-free-survival", "combo", "In the concurrent comparison, the hazard ratio for progression or death was 0.57 with imlunestrant plus abemaciclib versus imlunestrant alone."],
  ["p131-em-combo-median", "combo", "progression-free-survival", "combo", "Median progression-free survival was 9.4 months with the combination and 5.5 months with imlunestrant alone."],
  ["p131-em-combo-os", "combo", "overall-survival", "comboOs", "The interim hazard ratio for death with the combination versus imlunestrant was 1.34. The interval included no difference."],
  ["p131-em-combo-subgroups", "combo", "progression-free-survival", "modifier", "The authors described similar progression-free survival results for the combination comparison across ESR1 mutation groups."],
  ["p131-em-mono-severe", "mono", "adverse-event", "emSafety", "Grade 3 or higher adverse events occurred in 17.1% with imlunestrant and 20.7% with standard endocrine therapy."],
  ["p131-em-combo-severe", "combo", "adverse-event", "emSafety", "Grade 3 or higher adverse events occurred in 48.6% with imlunestrant plus abemaciclib and 17.1% with imlunestrant."],
  ["p131-in-os", "inavo", "overall-survival", "final", "Adding inavolisib to palbociclib and fulvestrant reduced the hazard of death versus placebo in the final analysis (hazard ratio 0.67)."],
  ["p131-in-os-median", "inavo", "overall-survival", "final", "Median overall survival was 34 months with inavolisib and 27 months with placebo with palbociclib and fulvestrant in both groups."],
  ["p131-in-os-24", "inavo", "overall-survival", "landmark", "Estimated survival at 24 months was 65.8% with inavolisib and 56.3% with placebo."],
  ["p131-in-pfs", "inavo", "progression-free-survival", "update", "The updated hazard ratio for progression or death was 0.42 with inavolisib versus placebo."],
  ["p131-in-pfs-median", "inavo", "progression-free-survival", "update", "Updated median progression-free survival was 17.2 months with inavolisib and 7.3 months with placebo."],
  ["p131-in-response", "inavo", "objective-response", "confirm", "Confirmed responses occurred in 62.7% with inavolisib and 28% with placebo."],
  ["p131-in-severe", "inavo", "adverse-event", "inSafety", "Grade 3 or 4 adverse events occurred in 90.7% with inavolisib and 84.7% with placebo."],
  ["p131-in-glucose", "inavo", "adverse-event", "glucose", "Grade 3 or 4 hyperglycaemia occurred in 6.8% with inavolisib and 0% with placebo."],
  ["p131-in-serious", "inavo", "adverse-event", "inSafety", "Serious adverse events occurred in 27.3% with inavolisib and 13.5% with placebo."],
  ["p131-in-stop", "inavo", "treatment-discontinuation", "component", "Adverse events led to discontinuation of inavolisib in 6.8% and placebo in 0.6%."],
];

const results = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id && "endpointType" in r ? [[r.id, r] as const] : []));

for (const [result, route, endpoint, limitation, statement] of readings) {
  const r = results.get(result);
  if (!r) throw new Error("Missing Pool 131 result " + result);
  const { slice, population, comparatorKind, ...contrast } = designs[route];
  const extra = additions[slice];
  const id = result + "-claim";
  const limit = limits[limitation];
  const safety = r.endpointType === "safety";
  const applicability: Record<string, string> = {};
  if (r.maturity?.final === false) applicability.immature = limit;
  if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
    applicability.imprecise = limit;
  }
  extra.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });
  extra.claims.push({
    id, situation: population, statement, ...contrast, outcome: { endpoint, timeOrigin: r.timeOrigin },
    kind: safety ? "safety" : "effect",
    evidence: [{
      result, direction: "supports", applicability,
      inference: safety ? "rate-description" : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
    }],
  });
  extra.defeaters.push({
    id: id + "-limit", target: { claim: id }, basis: { result },
    kind: "undercutting", status: "residual", statement: limit,
  });
}

export function appendPool131(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
