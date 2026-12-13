import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { MEL_ADVANCED_FIRST_BRAF } from "./melanoma-io/situations";
import { BRCA_ATM, MCRPC } from "./metastatic-prostate/situations";
import { FIRST_LINE } from "./rcc-treatment/situations";

/**
 * NCBI PMC JATS, SHA-256 of each article set before parsing.
 * PMC3549296 9b4414e3c9e25ed993b2893deafe8ed00a98826bdb5628e39959b14ff1b06ed5
 * PMC4418931 f4055ddfb04e736223eb9dad4961ce9e8f91eb5afd8a1fead565192444e089f8
 * PMC10064172 0e0331c10caa69693f2cb7de6949bdf17de738688cb75aa3c9ba73ed1061f0ae
 * PMC8436591 8958d85cad6eb6ecbc830a34e1110885f9f7c30dc6ab87b3d1b3e4c9b1a9453b
 * BRIM-3 used different minimum follow-up windows for each efficacy analysis.
 * PREVAIL reports interim and updated survival in the same article.
 * TRITON3 tested the BRCA subgroup before the full population. The control
 * drug comparisons reuse the same rucaparib patients and are exploratory.
 * CheckMate 9ER already has the interim death hazard ratio. The subgroup
 * summaries here are qualitative, without interaction tests in the text.
 */
function slice(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, claims: [], bindings: [], defeaters: [] };
}

const melanoma = slice([
  { id: "p22-gu-brim", n: 675, description: "BRIM-3 (NCT01006980), untreated unresectable stage IIIC or IV melanoma testing positive on the Cobas BRAF V600 assay." },
  { id: "p22-gu-brim-os", n: 672, containedIn: "p22-gu-brim", description: "Randomised at least two weeks before cutoff." },
  { id: "p22-gu-brim-pfs", n: 549, containedIn: "p22-gu-brim-os", description: "Randomised at least nine weeks before cutoff." },
  { id: "p22-gu-brim-response", n: 439, containedIn: "p22-gu-brim-pfs", description: "Randomised at least fourteen weeks before cutoff." },
  { id: "p22-gu-brim-variant", n: 10, containedIn: "p22-gu-brim-response", description: "Response-evaluable vemurafenib recipients subsequently found to have BRAF V600K." },
  { id: "p22-gu-brim-safety", n: 618, containedIn: "p22-gu-brim", overlapsWith: ["p22-gu-brim-os", "p22-gu-brim-pfs", "p22-gu-brim-response"], description: "Received study treatment and had at least one assessment." },
]);

const prostate = slice([
  { id: "p22-gu-prevail-itt", trial: "prevail", n: 1717, description: "Randomised before chemotherapy, with continued androgen deprivation." },
  { id: "p22-gu-prevail-scan", containedIn: "p22-gu-prevail-itt", description: "Earlier radiographic cutoff, 832 assigned enzalutamide and 801 placebo." },
  { id: "p22-gu-prevail-measurable", containedIn: "p22-gu-prevail-itt", description: "Measurable soft-tissue disease at baseline." },
  { id: "p22-gu-prevail-psa", containedIn: "p22-gu-prevail-itt", description: "At least one PSA assessment after baseline." },
  { id: "p22-gu-prevail-safety", n: 1715, containedIn: "p22-gu-prevail-itt", overlapsWith: ["p22-gu-prevail-scan", "p22-gu-prevail-measurable", "p22-gu-prevail-psa"], description: "Received at least one dose of enzalutamide or placebo." },
  { id: "p22-gu-triton-itt", trial: "triton3", n: 405, description: "Randomised after progression on an androgen receptor pathway inhibitor, without chemotherapy for castration-resistant disease." },
  { id: "p22-gu-triton-brca", n: 302, containedIn: "p22-gu-triton-itt", description: "Prespecified BRCA alteration subgroup." },
  { id: "p22-gu-triton-atm", n: 103, containedIn: "p22-gu-triton-itt", description: "Exploratory ATM alteration subgroup." },
  { id: "p22-gu-triton-itt-response", n: 161, containedIn: "p22-gu-triton-itt", overlapsWith: ["p22-gu-triton-brca", "p22-gu-triton-atm"], description: "Measurable disease at baseline." },
  { id: "p22-gu-triton-brca-response", containedIn: "p22-gu-triton-brca", overlapsWith: ["p22-gu-triton-itt-response"], description: "BRCA alteration and measurable disease at baseline." },
  { id: "p22-gu-triton-atm-response", containedIn: "p22-gu-triton-atm", overlapsWith: ["p22-gu-triton-itt-response"], description: "ATM alteration and measurable disease at baseline." },
  { id: "p22-gu-triton-brca-taxane", containedIn: "p22-gu-triton-brca", overlapsWith: ["p22-gu-triton-brca-arpi"], description: "Rucaparib compared with the docetaxel subset of the control arm." },
  { id: "p22-gu-triton-brca-arpi", containedIn: "p22-gu-triton-brca", description: "Rucaparib compared with the abiraterone acetate or enzalutamide subset of the control arm." },
  { id: "p22-gu-triton-safety", containedIn: "p22-gu-triton-itt", overlapsWith: ["p22-gu-triton-brca", "p22-gu-triton-atm", "p22-gu-triton-itt-response"], description: "Received at least one dose, 270 on rucaparib and 130 on control therapy." },
]);

const kidney = slice([
  { id: "p22-gu-cm-safety", trial: "checkmate-9er", containedIn: "cm9er-itt", description: "Received at least one dose of trial treatment, 320 in each group." },
]);

export const pool22GuMelBackfill: Record<string, SliceAddition> = {
  "melanoma-io": melanoma,
  "metastatic-prostate": prostate,
  "rcc-treatment": kidney,
};

type Contrast = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "assay">;
type Inference = NonNullable<ClaimInput["evidence"]>[number]["inference"];

function report(slice: SliceAddition, population: Situation, contrast: Contrast) {
  return (key: string, endpoint: Endpoint, statement: string, limit: string,
    inference: Inference = "randomized-comparison", applicability: Record<string, string> = {}) => {
    const result = "p22-gu-" + key;
    const id = result + "-claim";
    const single = inference === "single-arm";
    const kind = endpoint === "adverse-event" || endpoint === "treatment-discontinuation" ? "safety"
      : single || inference === "rate-description" ? "rate" : "effect";
    slice.bindings.push({ result, population, endpoint, ...contrast });
    slice.claims.push({ id, kind, situation: population, outcome: { endpoint }, statement,
      intervention: contrast.intervention, comparator: contrast.comparator, assay: contrast.assay,
      evidence: [{ result, inference, direction: "supports", applicability }] });
    slice.defeaters.push({ id: result + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: single ? "open" : "residual",
      statement: single ? "This subgroup estimate has no control arm. " + limit : limit });
  };
}

const brim = report(melanoma, MEL_ADVANCED_FIRST_BRAF, {
  intervention: ["vemurafenib"], comparator: ["dacarbazine"], comparatorKind: "active", assay: "Cobas 4800 BRAF V600 Mutation Test",
});
const variant = report(melanoma, MEL_ADVANCED_FIRST_BRAF, {
  intervention: ["vemurafenib"], comparator: [], comparatorKind: "none", assay: "Sanger and 454 sequencing",
});
const prevail = report(prostate, { ...MCRPC, priorTaxane: ["not-given"] }, {
  intervention: ["enzalutamide"], comparator: [], comparatorKind: "placebo",
});
const triton = report(prostate, BRCA_ATM, {
  intervention: ["rucaparib"], comparator: [{ kind: "strategy", id: "physician-choice-docetaxel-abiraterone-or-enzalutamide" }], comparatorKind: "active",
});
const taxane = report(prostate, BRCA_ATM, {
  intervention: ["rucaparib"], comparator: ["docetaxel"], comparatorKind: "active",
});
const arpi = report(prostate, BRCA_ATM, {
  intervention: ["rucaparib"], comparator: [{ kind: "strategy", id: "abiraterone-or-enzalutamide" }], comparatorKind: "active",
});
const combination: Contrast = { intervention: ["nivolumab", "cabozantinib"], comparator: ["sunitinib"], comparatorKind: "active" };
const cm = report(kidney, FIRST_LINE, combination);
const pdl = report(kidney, FIRST_LINE, { ...combination, assay: "Dako PD-L1 IHC 28-8 pharmDx" });

const shortFollowUp = "Few patients remained under observation beyond the early months. The monitoring board subsequently recommended crossover.";
const noInteraction = "The authors describe consistency across subgroups. The passage gives no interaction test to establish whether effects differed.";
const scanWindow = "The progression analysis required sufficient time from randomisation to the cutoff. Follow-up was short.";
const responseLimit = "Tumour response measures shrinkage. It does not establish how long the benefit lasts.";
const examined = "Safety reporting required treatment and a subsequent assessment. More patients assigned dacarbazine went untreated.";
const earlyScans = "Scans were assessed centrally at an earlier cutoff than the analysis of deaths.";
const unstableMedians = "Few participants were still under observation at the estimated medians. Later treatment also differed between arms.";
const crossover = "The study stopped early and offered enzalutamide to eligible patients in the placebo arm. The median remained uncertain.";
const repeatTest = "Only patients with a repeat PSA test contributed. A laboratory change alone cannot establish symptom relief.";
const questionnaire = "Quality of life was an exploratory outcome. Scores depend on who continued to complete questionnaires.";
const exposure = "Men taking enzalutamide had a longer safety reporting period. The counts do not adjust for time on treatment.";
const overlap = "The BRCA subgroup was tested first. The overall population includes the same patients. No interaction test here establishes a difference by gene.";
const testingSequence = "Only measurable disease contributed. The testing sequence did not allow a confirmatory conclusion about response.";
const pooledControl = "The trial pooled several different control therapies. This estimate compares rucaparib with that overall strategy.";
const exploratoryAtm = "This was an exploratory analysis with few patients. The report gives no interaction test establishing a different effect by gene.";
const drugSelection = "Each comparison reuses the rucaparib group against part of the control group. Control drug selection was not randomised.";
const treated = "Safety counts cover those who started treatment. Exposure was longer with rucaparib and control therapies differed.";
const centralReview = "Blinded central review assessed progression. The trial itself was open label and follow-up was still short.";
const unequalDuration = "These counts include events of any cause among treated patients. Treatment lasted longer in the combination group.";

const immature = "Follow-up for this outcome was incomplete.";
const subgroup = "This subgroup was not identified as prespecified in the passage.";
const analysis = "The authors classified this analysis as exploratory.";
const imprecise = "The interval includes both a lower and a higher hazard.";

brim("brim-os-hr", "overall-survival",
  "At interim analysis, the hazard ratio for death with vemurafenib versus dacarbazine was 0.37.", shortFollowUp, "randomized-comparison", { immature });
brim("brim-os-rate", "overall-survival",
  "At six months, estimated overall survival was 84% with vemurafenib and 64% with dacarbazine.", shortFollowUp, "randomized-comparison", { immature });
brim("brim-os-stage", "overall-survival",
  "The authors reported a lower hazard of death with vemurafenib across the prespecified tumour stages.", noInteraction, "randomized-subgroup", { immature });
brim("brim-pfs-hr", "progression-free-survival",
  "The hazard ratio for progression or death with vemurafenib versus dacarbazine was 0.26.", scanWindow);
brim("brim-pfs-median", "progression-free-survival",
  "Median progression-free survival was 5.3 months with vemurafenib and 1.6 months with dacarbazine.", scanWindow);
brim("brim-response", "objective-response",
  "Among patients evaluable for response, 106 of 219 responded to vemurafenib and 12 of 220 to dacarbazine.", responseLimit);
variant("brim-variant", "objective-response",
  "Among patients later found to have the V600K variant, 4 of 10 responded to vemurafenib.",
  "The small subgroup was identified by later testing.", "single-arm", { subgroup });
brim("brim-dose", "adverse-event",
  "Adverse events prompted a dose change or interruption in 129 of 336 patients on vemurafenib and 44 of 282 on dacarbazine.", examined, "rate-description");
brim("brim-rash", "adverse-event",
  "Grade 3 rash occurred in 28 of 336 patients on vemurafenib and 0 of 282 on dacarbazine.", examined, "rate-description");
brim("brim-skin", "adverse-event",
  "Grade 3 cutaneous squamous-cell carcinoma occurred in 40 of 336 patients on vemurafenib and 1 of 282 on dacarbazine.", examined, "rate-description");
brim("brim-kerato", "adverse-event",
  "Grade 3 keratoacanthoma occurred in 20 of 336 patients on vemurafenib and 0 of 282 on dacarbazine.", examined, "rate-description");
brim("brim-neutropenia", "adverse-event",
  "Grade 3 neutropenia occurred in 0 of 336 patients on vemurafenib and 15 of 282 on dacarbazine.", examined, "rate-description");

prevail("prevail-rpfs-hr", "radiographic-progression-free-survival",
  "The hazard ratio for radiographic progression or death with enzalutamide versus placebo was 0.19.", earlyScans);
prevail("prevail-rpfs-rate", "radiographic-progression-free-survival",
  "At a year, estimated radiographic progression-free survival was 65% on enzalutamide and 14% on placebo.", earlyScans);
prevail("prevail-rpfs-median", "radiographic-progression-free-survival",
  "Median radiographic progression-free survival was not reached with enzalutamide and was 3.9 months with placebo.", earlyScans);
prevail("prevail-rpfs-events", "radiographic-progression-free-survival",
  "By the imaging cutoff, 118 of 832 men assigned enzalutamide and 321 of 801 assigned placebo had progression on scans or died.",
  "Crude event counts do not account for censoring.");
prevail("prevail-os-hr", "overall-survival",
  "At interim analysis, the hazard ratio for death with enzalutamide versus placebo was 0.71.", unstableMedians, "randomized-comparison", { immature });
prevail("prevail-os-median", "overall-survival",
  "At interim analysis, estimated median overall survival was 32.4 months with enzalutamide and 30.2 months with placebo.", unstableMedians, "randomized-comparison", { immature });
prevail("prevail-updated-hr", "overall-survival",
  "At the updated analysis, the hazard ratio for death with enzalutamide versus placebo was 0.73.", crossover, "randomized-comparison", { immature });
prevail("prevail-updated-rate", "overall-survival",
  "At the update, estimated survival at 18 months was 82% with enzalutamide and 73% with placebo.", crossover, "randomized-comparison", { immature });
prevail("prevail-updated-median", "overall-survival",
  "At the update, median overall survival was not reached on enzalutamide and was 31 months on placebo.", crossover, "randomized-comparison", { immature });
prevail("prevail-rpfs-prior", "radiographic-progression-free-survival",
  "The authors reported a consistent effect of enzalutamide on radiographic progression or death with or without previous antiandrogen use.", noInteraction, "randomized-subgroup");
prevail("prevail-os-prior", "overall-survival",
  "The authors reported a consistent effect of enzalutamide on overall survival with or without previous antiandrogen use.", noInteraction, "randomized-subgroup", { immature });
prevail("prevail-later", "treatment-received",
  "Subsequent treatment with a proven benefit was given to 40% assigned enzalutamide and 70% assigned placebo.",
  "These treatments were chosen after randomisation. Differences in later treatment complicate interpretation of the mortality comparison.", "rate-description");
prevail("prevail-orr", "objective-response",
  "With measurable soft-tissue disease, 233 of 396 men on enzalutamide and 19 of 381 on placebo had an objective response.", responseLimit);
prevail("prevail-psa50", "psa-response",
  "PSA fell by at least 50% in 666 of 854 men on enzalutamide and 27 of 777 on placebo.", repeatTest);
prevail("prevail-psa90", "psa-response",
  "PSA fell by at least 90% in 400 of 854 men on enzalutamide and 9 of 777 on placebo.", repeatTest, "randomized-comparison", { analysis });
prevail("prevail-fact-median", "quality-of-life",
  "Median time to deterioration in quality of life was 11.3 months with enzalutamide and 5.6 months with placebo.", questionnaire, "randomized-comparison", { analysis });
prevail("prevail-fact-hr", "quality-of-life",
  "The hazard ratio for a decline in quality of life with enzalutamide versus placebo was 0.63.", questionnaire, "randomized-comparison", { analysis });
prevail("prevail-any", "adverse-event",
  "With enzalutamide, 844 of 871 men had any adverse event, compared with 787 of 844 on placebo.", exposure, "rate-description");
prevail("prevail-severe", "adverse-event",
  "With enzalutamide, 374 of 871 men had a grade 3 or higher adverse event, compared with 313 of 844 on placebo.", exposure, "rate-description");
prevail("prevail-serious", "adverse-event",
  "With enzalutamide, 279 of 871 men had a serious adverse event, compared with 226 of 844 on placebo.", exposure, "rate-description");
prevail("prevail-stop", "treatment-discontinuation",
  "With enzalutamide, 49 of 871 men had an adverse event leading to discontinuation, compared with 51 of 844 on placebo.", exposure, "rate-description");
prevail("prevail-fatal", "adverse-event",
  "With enzalutamide, 37 of 871 men had an adverse event leading to death, compared with 32 of 844 on placebo.",
  "The totals include disease progression and declining health. They do not establish drug causation.", "rate-description");
prevail("prevail-pressure", "adverse-event",
  "Grade 3 or higher hypertension occurred in 59 of 871 men taking enzalutamide and 19 of 844 taking placebo.", exposure, "rate-description");

triton("triton-brca-hr", "radiographic-progression-free-survival",
  "In the BRCA subgroup, the hazard ratio for progression on scans or death with rucaparib versus physician’s choice was 0.50.", overlap, "randomized-subgroup");
triton("triton-brca-median", "radiographic-progression-free-survival",
  "In the BRCA subgroup, median radiographic progression-free survival was 11.2 months with rucaparib and 6.4 months with physician’s choice.", overlap, "randomized-subgroup");
triton("triton-brca-response", "objective-response",
  "In the BRCA subgroup with measurable disease, 37 of 82 patients responded to rucaparib and 7 of 41 to physician’s choice.", testingSequence, "randomized-subgroup");
triton("triton-itt-hr", "radiographic-progression-free-survival",
  "In the overall population, the hazard ratio for progression on scans or death with rucaparib versus physician’s choice was 0.61.", pooledControl);
triton("triton-itt-median", "radiographic-progression-free-survival",
  "In the overall population, median radiographic progression-free survival was 10.2 months with rucaparib and 6.4 months with physician’s choice.", pooledControl);
triton("triton-itt-response", "objective-response",
  "In the overall population with measurable disease, 37 of 106 patients responded to rucaparib and 9 of 55 to physician’s choice.", testingSequence);
triton("triton-atm-hr", "radiographic-progression-free-survival",
  "In the ATM subgroup, the hazard ratio for progression on scans or death with rucaparib versus physician’s choice was 0.95.", exploratoryAtm, "randomized-subgroup", { analysis, subgroup, imprecise });
triton("triton-atm-median", "radiographic-progression-free-survival",
  "In the ATM subgroup, median radiographic progression-free survival was 8.1 months with rucaparib and 6.8 months with physician’s choice.", exploratoryAtm, "randomized-subgroup", { analysis, subgroup });
triton("triton-atm-response", "objective-response",
  "In the ATM subgroup with measurable disease, 0 of 24 patients responded to rucaparib and 2 of 14 to physician’s choice.", testingSequence, "randomized-subgroup", { analysis, subgroup });
triton("triton-os-hr", "overall-survival",
  "In the BRCA subgroup, the interim hazard ratio for death with rucaparib versus physician’s choice was 0.81.",
  "The survival analysis was interim. Patients could cross over after progression and the interval includes no difference.", "randomized-subgroup", { immature, imprecise });
triton("triton-os-median", "overall-survival",
  "In the BRCA subgroup, interim median overall survival was 24.3 months with rucaparib and 20.8 months with physician’s choice.",
  "The interim survival test was inconclusive. Patients could cross over after progression.", "randomized-subgroup", { immature });
taxane("triton-taxane-hr", "radiographic-progression-free-survival",
  "In the BRCA subgroup, the exploratory hazard ratio for progression on scans or death with rucaparib versus docetaxel was 0.53.", drugSelection, "randomized-subgroup", { analysis });
taxane("triton-taxane-median", "radiographic-progression-free-survival",
  "In the BRCA subgroup, median radiographic progression-free survival was 11.2 months with rucaparib and 8.3 months with docetaxel.", drugSelection, "randomized-subgroup", { analysis });
arpi("triton-arpi-hr", "radiographic-progression-free-survival",
  "In the BRCA subgroup, the exploratory hazard ratio for progression on scans or death with rucaparib versus abiraterone acetate or enzalutamide was 0.38.", drugSelection, "randomized-subgroup", { analysis });
arpi("triton-arpi-median", "radiographic-progression-free-survival",
  "In the BRCA subgroup, median radiographic progression-free survival was 11.2 months with rucaparib and 4.5 months with abiraterone acetate or enzalutamide.", drugSelection, "randomized-subgroup", { analysis });
triton("triton-severe", "adverse-event",
  "The trial recorded an adverse event of grade 3 or higher in 161 of 270 patients taking rucaparib and 69 of 130 receiving physician’s choice.", treated, "rate-description");
triton("triton-anemia", "adverse-event",
  "The trial recorded grade 3 or higher anaemia or decreased haemoglobin in 64 of 270 patients taking rucaparib and 1 of 130 receiving physician’s choice.", treated, "rate-description");
triton("triton-serious", "adverse-event",
  "The trial recorded a serious adverse event in 78 of 270 patients taking rucaparib and 36 of 130 receiving physician’s choice.", treated, "rate-description");
triton("triton-pause", "adverse-event",
  "The trial recorded an interruption due to adverse events in 142 of 270 patients taking rucaparib and 31 of 130 receiving physician’s choice.", treated, "rate-description");
triton("triton-reduce", "adverse-event",
  "The trial recorded a dose reduction due to adverse events in 104 of 270 patients taking rucaparib and 32 of 130 receiving physician’s choice.", treated, "rate-description");
triton("triton-stop", "treatment-discontinuation",
  "The trial recorded discontinuation due to adverse events in 40 of 270 patients taking rucaparib and 28 of 130 receiving physician’s choice.", treated, "rate-description");
triton("triton-fatal", "adverse-event",
  "The trial recorded death from an adverse event during treatment in 5 of 270 patients taking rucaparib and 3 of 130 receiving physician’s choice.",
  "Investigators attributed none of these deaths to trial treatment.", "rate-description");

cm("cm-pfs-hr", "progression-free-survival",
  "The hazard ratio for progression or death with nivolumab plus cabozantinib versus sunitinib was 0.51.", centralReview);
cm("cm-pfs-median", "progression-free-survival",
  "Median progression-free survival was 16.6 months with nivolumab plus cabozantinib and 8.3 months with sunitinib.", centralReview);
cm("cm-pfs-rate", "progression-free-survival",
  "At 12 months, progression-free survival was 57.6% with nivolumab plus cabozantinib and 36.9% with sunitinib.", centralReview);
cm("cm-os-rate", "overall-survival",
  "At 12 months, estimated overall survival was 85.7% with nivolumab plus cabozantinib and 75.6% with sunitinib.",
  "This was the first interim analysis of deaths. Neither arm had reached median overall survival.", "randomized-comparison", { immature });
cm("cm-os-median", "overall-survival",
  "At this interim analysis, neither group had reached median overall survival.",
  "Additional follow-up was needed to estimate the medians.", "randomized-comparison", { immature });
cm("cm-response", "objective-response",
  "Central review found an objective response in 55.7% on nivolumab plus cabozantinib and 27.1% on sunitinib.", responseLimit);
cm("cm-cr", "complete-response",
  "Central review found complete responses in 26 of 323 patients assigned nivolumab plus cabozantinib and 15 of 328 assigned sunitinib.", responseLimit);
cm("cm-pfs-risk", "progression-free-survival",
  "The authors reported consistent results for progression-free survival with nivolumab plus cabozantinib versus sunitinib across groups defined by IMDC risk.", noInteraction, "randomized-subgroup");
pdl("cm-pfs-pdl", "progression-free-survival",
  "The authors reported consistent results for progression-free survival with nivolumab plus cabozantinib versus sunitinib across groups defined by tumour PD-L1 expression.", noInteraction, "randomized-subgroup");
cm("cm-pfs-bone", "progression-free-survival",
  "The authors reported consistent results for progression-free survival with nivolumab plus cabozantinib versus sunitinib across groups defined by bone metastases.", noInteraction, "randomized-subgroup");
cm("cm-os-risk", "overall-survival",
  "The authors reported consistent results for overall survival with nivolumab plus cabozantinib versus sunitinib across groups defined by IMDC risk.", noInteraction, "randomized-subgroup", { immature });
pdl("cm-os-pdl", "overall-survival",
  "The authors reported consistent results for overall survival with nivolumab plus cabozantinib versus sunitinib across groups defined by tumour PD-L1 expression.", noInteraction, "randomized-subgroup", { immature });
cm("cm-os-bone", "overall-survival",
  "The authors reported consistent results for overall survival with nivolumab plus cabozantinib versus sunitinib across groups defined by bone metastases.", noInteraction, "randomized-subgroup", { immature });
cm("cm-orr-risk", "objective-response",
  "The authors reported consistent results for objective response with nivolumab plus cabozantinib versus sunitinib across groups defined by IMDC risk.", noInteraction, "randomized-subgroup");
pdl("cm-orr-pdl", "objective-response",
  "The authors reported consistent results for objective response with nivolumab plus cabozantinib versus sunitinib across groups defined by tumour PD-L1 expression.", noInteraction, "randomized-subgroup");
cm("cm-orr-bone", "objective-response",
  "The authors reported consistent results for objective response with nivolumab plus cabozantinib versus sunitinib across groups defined by bone metastases.", noInteraction, "randomized-subgroup");
cm("cm-severe", "adverse-event",
  "The trial recorded grade 3 or higher adverse events in 241 of 320 patients on nivolumab plus cabozantinib and 226 of 320 on sunitinib.", unequalDuration, "rate-description");
cm("cm-diarrhoea", "adverse-event",
  "The trial recorded grade 3 or higher diarrhoea in 22 of 320 patients on nivolumab plus cabozantinib and 14 of 320 on sunitinib.", unequalDuration, "rate-description");
cm("cm-pressure", "adverse-event",
  "The trial recorded grade 3 or higher hypertension in 40 of 320 patients on nivolumab plus cabozantinib and 42 of 320 on sunitinib.", unequalDuration, "rate-description");
cm("cm-related", "adverse-event",
  "Grade 3 or higher treatment-related events affected 60.6% on nivolumab plus cabozantinib and 50.9% on sunitinib.",
  "Attribution depends on investigator judgement. The text reports percentages without event counts.", "rate-description");
cm("cm-stop", "treatment-discontinuation",
  "Adverse events led 19.7% on the combination and 16.9% on sunitinib to stop at least one trial drug.",
  "Patients on the combination could stop one drug and continue the other. The report gives percentages without counts.", "rate-description");
cm("cm-fatal", "adverse-event",
  "Investigators attributed 1 death among 320 patients on the combination and 2 among 320 on sunitinib to treatment.",
  "The event counts are too small to estimate a reliable difference in fatal toxicity.", "rate-description");
