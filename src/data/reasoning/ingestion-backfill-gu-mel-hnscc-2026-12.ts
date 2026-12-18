import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { DREAMSEQ_REGIMEN } from "./melanoma-io/bindings";
import { MCRPC, MHSPC, PROSTATE } from "./metastatic-prostate/situations";

const local: SliceAddition = {
  cohorts: [
    { id: "pace-b-itt", trial: "pace-b", n: 874, description: "PACE-B randomised men with localised prostate cancer to stereotactic or control radiotherapy without hormone therapy." },
    { id: "pace-b-rtog-gu-evaluable", trial: "pace-b", containedIn: "pace-b-itt", n: 710, description: "Five-year urinary toxicity by treatment received, with RTOG assessments for 355 men in each group." },
    { id: "pace-b-ctcae-gu-evaluable", trial: "pace-b", containedIn: "pace-b-itt", n: 712, description: "Five-year urinary toxicity by treatment received, with CTCAE assessments for 355 men receiving stereotactic treatment and 357 controls.", overlapsWith: ["pace-b-rtog-gu-evaluable"] },
  ],
  bindings: [], claims: [], defeaters: [],
};
const metastatic: SliceAddition = {
  cohorts: [
    { id: "arches-treated", trial: "arches", containedIn: "arches-itt", n: 1146, description: "ARCHES participants who received at least one dose of study drug." },
    { id: "magnitude-hrr-positive", trial: "magnitude", n: 423, description: "The MAGNITUDE cohort with alterations in the trial's homologous recombination repair panel. Both groups received abiraterone and prednisone for first-line metastatic castration-resistant disease." },
    // The situation vocabulary groups ATM with BRCA. It cannot encode the exclusions in this sensitivity analysis.
    { id: "magnitude-hrr-sensitivity", trial: "magnitude", containedIn: "magnitude-hrr-positive", description: "MAGNITUDE sensitivity analysis excluding BRCA alterations and specified ATM and CDK12 alterations." },
  ],
  bindings: [], claims: [], defeaters: [],
};
const melanoma: SliceAddition = {
  cohorts: [
    { id: "dreamseq-os-evaluable", trial: "dreamseq", containedIn: "dreamseq-itt", n: 176, description: "DREAMseq participants with two-year follow-up data at the fourth interim analysis." },
    { id: "dreamseq-progression-reported", trial: "dreamseq", containedIn: "dreamseq-progressed", n: 115, description: "DREAMseq participants with submitted progression data among the 145 whose melanoma progressed." },
  ],
  bindings: [], claims: [], defeaters: [],
};

export const guMelHnsccBackfill: Record<string, SliceAddition> = {
  "prostate-localised": local, "metastatic-prostate": metastatic, "melanoma-io": melanoma,
};

type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen">;
type Line = NonNullable<ClaimInput["evidence"]>[number];
type Reading = {
  kind?: ClaimInput["kind"];
  inference?: Line["inference"];
  notes?: Record<string, string>;
  limit?: string;
  history?: string[];
};

// Bind earlier cuts so the graph can trace them. Only the current comparison supports the claim.
function comparison(slice: SliceAddition, population: Situation, arms: Arms) {
  return (endpoint: Endpoint, results: string[], statement: string, reading: Reading = {}) => {
    for (const result of [...results, ...reading.history ?? []]) {
      slice.bindings.push({ result, endpoint, population, ...arms });
    }
    const id = results[0] + "-claim";
    const { intervention, comparator, regimen } = arms;
    slice.claims.push({
      id, situation: population, kind: reading.kind ?? "effect", statement, intervention, comparator, regimen,
      outcome: { endpoint },
      evidence: results.map((result, index) => ({
        result, direction: "supports", inference: reading.inference ?? "randomized-comparison",
        applicability: result === "pace-b-os-5y" ? {} : reading.notes ?? {},
        ...(index > 0 && { overlapNote: "An additional analysis of the same participants in this report." }),
      })),
    });
    if (reading.limit) slice.defeaters.push({
      id: results[0] + "-limit", target: { claim: id }, basis: { result: results[0] },
      kind: "undercutting", status: "residual", statement: reading.limit,
    });
  };
}

const safety = { kind: "safety", inference: "rate-description" } as const;
const rate = { kind: "rate", inference: "rate-description" } as const;
const subgroup = { inference: "randomized-subgroup" } as const;
const rpfs = "radiographic-progression-free-survival";
const pace = comparison(local, PROSTATE, {
  intervention: [{ kind: "radiotherapy", id: "stereotactic-body-radiotherapy" }],
  comparator: [{ kind: "radiotherapy", id: "conventional-or-moderately-hypofractionated-radiotherapy" }],
  comparatorKind: "active",
});
pace("biochemical-or-clinical-failure", ["pace-b-failure"],
  "In PACE-B, stereotactic radiotherapy met the trial's non-inferiority margin for biochemical or clinical failure compared with longer schedules.",
  { notes: { imprecise: "The confidence interval stayed within the margin but included no difference. Superiority was not established." } });
pace("biochemical-or-clinical-failure", ["pace-b-interaction-risk", "pace-b-interaction-age", "pace-b-interaction-gleason"],
  "PACE-B found no clear difference in the treatment effect by risk group (interaction P = 0.42), age (P = 0.18) or Gleason score (P = 0.51).",
  { ...subgroup, limit: "Few failures occurred in the low-risk group. The appendix subgroup denominators do not all agree with the randomised counts. The interaction tests cannot establish equal effects." });
pace("overall-survival", ["pace-b-os", "pace-b-os-5y"],
  "Five-year survival in PACE-B was 93.4% with stereotactic radiotherapy and 96.4% with control radiotherapy. The trial did not establish a survival difference.",
  { notes: { imprecise: "The interval for the mortality hazard ratio includes both benefit and harm." },
    limit: "Survival was a secondary outcome. Most deaths were from causes other than prostate cancer." });
pace("adverse-event", ["pace-b-rtog-gu-grade3", "pace-b-ctcae-gu-grade3"],
  "At the five-year visit in PACE-B, grade 3 urinary toxicity after stereotactic radiotherapy was 1.4% by RTOG and 1.7% by CTCAE. Neither scale recorded a case in the control group.",
  { ...safety, limit: "These are assessments at one visit among men with available data, grouped by treatment received. Earlier symptoms that resolved would be missed." });
pace("adverse-event", ["pace-b-serious-ae"],
  "PACE-B reported treatment-related serious adverse events in six participants in each group.", safety);

const arches = comparison(metastatic, MHSPC, { intervention: ["enzalutamide"], comparator: [], comparatorKind: "placebo" });
arches(rpfs, ["arches-rpfs-primary"],
  "In ARCHES, adding enzalutamide to hormone therapy reduced the risk of progression on scans or death (hazard ratio 0.39).",
  { limit: "In the absence of progression, the primary endpoint counted deaths only within the trial's follow-up window after treatment stopped." });
arches(rpfs, ["arches-volume-rpfs"],
  "ARCHES reported a consistent effect on progression or death in both low-volume and high-volume disease.",
  { ...subgroup, limit: "The authors described consistency across disease volumes. The cited passage gives no interaction P-value." });
arches("treatment-discontinuation", ["arches-stop-all", "arches-stop-progression"],
  "At the primary ARCHES analysis, 23.5% stopped enzalutamide and 42.0% stopped placebo. Progression was the main reason, accounting for 11.3% and 29.7% of the respective groups.",
  { ...rate, limit: "The totals include progression and patient withdrawal. They cannot be read as rates of stopping because of side effects." });
arches("adverse-event", ["arches-fatal-ae"],
  "In ARCHES, adverse events leading to death occurred in 2.4% with enzalutamide and 1.7% with placebo.",
  { ...safety, limit: "Investigators attributed none of these deaths to enzalutamide and one to placebo." });
metastatic.bindings.push({ result: "arches-os-interim", population: MHSPC, endpoint: "overall-survival", intervention: ["enzalutamide"], comparatorKind: "placebo" });

const magnitude = comparison(metastatic, { ...MCRPC, hrrAlteration: ["brca1-brca2-atm", "other-hrr"] }, {
  intervention: ["niraparib", "abiraterone"], comparator: ["abiraterone"], comparatorKind: "placebo",
});
magnitude(rpfs, ["magnitude-rpfs-second"],
  "At the second MAGNITUDE analysis, adding niraparib to abiraterone and prednisone delayed progression on scans or death in the group with a DNA repair alteration (hazard ratio 0.76).",
  { history: ["magnitude-rpfs-first"], limit: "The estimate pools alterations in the trial's repair gene panel. It cannot establish benefit for each gene separately." });
const immature = "The second interim report preceded the planned final survival analysis.";
const imprecise = "The interval includes both a reduction and an increase in mortality.";
magnitude("overall-survival", ["magnitude-os-second"],
  "The second interim MAGNITUDE analysis did not establish a survival advantage from adding niraparib in the group with a DNA repair alteration (stratified hazard ratio 1.01).",
  { notes: { immature, imprecise }, limit: "The trial was still following patients for survival. Later treatments differed between groups." });
magnitude("overall-survival", ["magnitude-adjusted-os-second"],
  "After adjustment for baseline factors, the second interim MAGNITUDE survival estimate remained uncertain in the group with a DNA repair alteration (hazard ratio 0.82).",
  { history: ["magnitude-adjusted-os-first"], notes: { immature, imprecise, analysis: "The adjusted analysis explored the impact of baseline differences." } });
magnitude("adverse-event", ["magnitude-grade3-second"],
  "At the second MAGNITUDE analysis, grade 3 or higher adverse events occurred in 72.2% with niraparib and 49.3% with placebo, both alongside abiraterone and prednisone.",
  { ...safety, history: ["magnitude-grade3-first"] });
magnitude("treatment-discontinuation", ["magnitude-discontinuation"],
  "Adverse events led 15.1% to stop niraparib and 5.7% to stop placebo in the second MAGNITUDE report.", safety);
magnitude("adverse-event", ["magnitude-transfusion"],
  "At the second MAGNITUDE analysis, 27.4% needed transfusion support for anaemia with niraparib compared with 5.2% with placebo.", safety);
magnitude("adverse-event", ["magnitude-deaths-on-treatment"],
  "The first MAGNITUDE report counted 19 deaths during treatment in each group with a DNA repair alteration.",
  { ...safety, limit: "These counts describe when deaths occurred. They do not identify treatment as the cause." });

const dream = comparison(melanoma, {
  cancer: "melanoma", clinicalStage: ["III", "IV"], brafV600: ["mutant"],
  melanomaPrimary: ["cutaneous", "unknown-primary", "mucosal"], phase: ["metastatic-first-line"],
}, {
  intervention: ["ipilimumab", "nivolumab"], comparator: ["dabrafenib", "trametinib"],
  comparatorKind: "active", regimen: DREAMSEQ_REGIMEN,
});
dream("overall-survival", ["dreamseq-os-protocol"],
  "In DREAMseq, the planned comparison among 176 participants with two-year follow-up did not cross the interim efficacy boundary (P = 0.163).",
  { notes: { immature: "This test used only participants with two-year follow-up at the interim review." },
    limit: "The monitoring committee stopped accrual based on a separate Kaplan-Meier analysis that crossed its boundary." });
dream("progression-free-survival", ["dreamseq-pfs-first"],
  "Median progression-free survival on the first DREAMseq regimen was 11.8 months with nivolumab plus ipilimumab and 8.5 months with dabrafenib plus trametinib (P = 0.054).",
  { limit: "The curves crossed. The difference between medians does not describe how the risk changed during early treatment." });
dream("treatment-received", ["dreamseq-step2-registration"],
  "Among DREAMseq participants with progression data submitted, 21 of 44 starting with immunotherapy and 39 of 71 starting with targeted therapy registered for the second regimen.",
  { ...rate, limit: "Some patients with progression lacked submitted data. Registration alone does not establish that treatment began." });
dream("overall-survival", ["dreamseq-variant-os"],
  "DREAMseq reported numerically higher two-year survival with immunotherapy first in both BRAF variant groups.",
  { ...subgroup, limit: "The report describes the direction of the estimates without a formal test of whether the treatment effect differed by variant." });
