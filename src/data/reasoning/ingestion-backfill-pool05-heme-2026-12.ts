import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms } from "./aml-mds-treatment/bindings";
import { unfitIdh1 } from "./aml-mds-treatment/situations";
import { EARLY_FAILURE_ELIGIBLE, THIRD_LINE_PLUS } from "./dlbcl-treatment/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// NCBI PMC efetch JATS, one article per request, SHA-256 of the XML response.
// PMC7327649 43ec3848124b980e4475eab41466586aba057f5ac7ada2c8b59a0b6689f4b182
// PMC7897944 b3b088863681ea2ef69e8923be0bc8f39a225ee52ac63378be883781f2bf3d17
// PMC10646768 2457539955fc223b448552318c266d62877ecd5ba76d8610735e56cc555e0799
// PMC12550153 d3b43b688cf0f4969b8b88e6b8a5403303b9f6f9d15878de803a8cb1f07e001e

const aml: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p05-heme-aaml1031-analysis", trial: "aaml1031", n: 1097,
      description: "Children and young adults in the randomised bortezomib comparison after exclusions" },
    { id: "p05-heme-aaml1031-induction", trial: "aaml1031", n: 1024, containedIn: "p05-heme-aaml1031-analysis",
      description: "Began the second induction course and evaluable at its end" },
    { id: "p05-heme-aaml1031-risk", trial: "aaml1031", containedIn: "p05-heme-aaml1031-analysis", overlapsWith: ["p05-heme-aaml1031-induction"],
      description: "Participants grouped by risk after initial induction, pooling both treatment arms" },
    // The long-term report adds participants after the original AGILE analysis.
    { id: "p05-heme-agile-itt", trial: "agile", overlapsWith: ["aml-agile"], n: 148,
      description: "Updated randomised population including those enrolled after the primary analysis" },
    { id: "p05-heme-agile-safety", trial: "agile", containedIn: "p05-heme-agile-itt",
      description: "Received study treatment, 72 on ivosidenib and 74 on placebo, each with azacitidine" },
    { id: "p05-heme-agile-conversion", trial: "agile", containedIn: "p05-heme-agile-itt",
      overlapsWith: ["p05-heme-agile-safety", "p05-heme-agile-mrd"], description: "Transfusion dependent at baseline, 39 and 41 participants" },
    { id: "p05-heme-agile-maintenance", trial: "agile", containedIn: "p05-heme-agile-itt",
      overlapsWith: ["p05-heme-agile-safety", "p05-heme-agile-mrd"], description: "Transfusion independent at baseline, 34 in each arm" },
    { id: "p05-heme-agile-mrd", trial: "agile", n: 33, containedIn: "p05-heme-agile-safety",
      description: "Ivosidenib recipients in complete remission with or without full blood count recovery and evaluable marrow" },
  ],
};

const lymphoma: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p05-heme-reliance-safety", trial: "reliance", n: 59, description: "All treated participants across both relma-cel doses" },
    { id: "p05-heme-reliance-efficacy", trial: "reliance", n: 58, containedIn: "p05-heme-reliance-safety",
      description: "Efficacy set excluding the recipient of product below the potency threshold" },
    { id: "p05-heme-transform-safety", trial: "transform", containedIn: "transform-itt",
      overlapsWith: ["transform-safety"], description: "Primary analysis safety set, 92 in the liso-cel arm and 91 in standard care" },
    { id: "p05-heme-transform-liso-safety", trial: "transform", containedIn: "p05-heme-transform-safety", n: 92,
      overlapsWith: ["transform-safety"], description: "Liso-cel arm as counted in the primary safety tables, including those without a conforming infusion" },
    { id: "p05-heme-transform-crossover", trial: "transform", containedIn: "transform-itt", n: 58,
      overlapsWith: ["p05-heme-transform-safety"], description: "Standard-care recipients infused after crossing over, including a nonconforming product" },
  ],
};

export const pool05HemeBackfill: Record<string, SliceAddition> = {
  "aml-mds-treatment": aml,
  "dlbcl-treatment": lymphoma,
};

const os = "overall-survival", pfs = "progression-free-survival", efs = "event-free-survival";
const ae = "adverse-event", cr = "complete-response", orr = "objective-response";
type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen">;
type Inference = NonNullable<ClaimInput["evidence"]>[number]["inference"];

function report(slice: SliceAddition, trial: string, situation: Situation, contrast: Arms) {
  return (key: string, endpoint: Endpoint, statement: string, limit: string,
    inference: Inference = "randomized-comparison", applicability?: Record<string, string>) => {
    const id = "p05-heme-" + trial + "-" + key;
    const single = inference === "single-arm";
    const safety = endpoint === ae || endpoint === "treatment-discontinuation";
    slice.bindings.push({ result: id, population: situation, endpoint, ...contrast });
    slice.claims.push({
      id, situation, statement, outcome: { endpoint },
      kind: safety ? "safety" : inference === "prognostic-association" ? "prognosis" : inference.startsWith("randomized") ? "effect" : "rate",
      intervention: contrast.intervention, comparator: contrast.comparator, regimen: contrast.regimen,
      evidence: [{ result: id, direction: "supports", inference, applicability }],
    });
    slice.defeaters.push({
      id: id + (single ? "-no-control" : "-limit"), kind: "undercutting", status: "open",
      target: { claim: id }, basis: { result: id },
      statement: single ? "This estimate has no concurrent control. " + limit : limit,
    });
  };
}

const paediatric: Situation = { cancer: "aml-paediatric" };
const backbone = { kind: "strategy", id: "standard-aml-chemotherapy" } as const;
const induction = report(aml, "aaml1031", paediatric, {
  intervention: ["bortezomib", backbone], comparator: [backbone], comparatorKind: "active",
});
// Results explicitly list control first for EFS and OS. The abstract lists bortezomib first for remission.
induction("efs", efs, "At three years, 47% with bortezomib and 44.8% with chemotherapy alone remained free of relapse, refractory disease or death.",
  "The trial found no clear difference in this combined outcome. It cannot establish an effect on mortality alone.");
induction("os", os, "Three-year survival was 67.2% with added bortezomib and 63.6% with standard chemotherapy alone.",
  "The difference was not statistically significant. Participants still receiving bortezomib switched to standard treatment after the interim review.");
induction("remission", cr, "Remission after induction occurred in 89% with added bortezomib and 91% with chemotherapy alone.",
  "Only participants evaluable after induction contributed. Remission does not establish how long disease control lasts.");
const toxicity = "The report gives the first-course test in the abstract. The full-text toxicity table is an image, so the absolute risk in each arm is unavailable here.";
induction("neuropathy", ae, "Peripheral neuropathy was more frequent with added bortezomib during the first course (P = 0.006).", toxicity);
induction("icu", ae, "More patients needed intensive care with added bortezomib during the first course (P = 0.025).", toxicity);
induction("dose", ae, "The trial reported more dose reductions with added bortezomib.", "The text gives the direction without the absolute rates.");
induction("trm", ae, "Investigators observed no difference in treatment-related mortality with added bortezomib.", "The absence of a detected difference does not establish equal risk.");

const risk = report(aml, "aaml1031", paediatric, { intervention: [], comparator: [], comparatorKind: "none" });
const pooled = "Risk was assigned after initial induction. The pooled estimates cannot show whether the effect of bortezomib varies by risk.";
risk("risk-dfs", "disease-free-survival", "Across treatment arms, 52.9% in the low-risk group and 27.8% in the high-risk group remained disease-free at three years.", pooled, "prognostic-association");
risk("risk-os", os, "Across treatment arms, three-year survival was 74.1% in the low-risk group and 36.9% in the high-risk group.", pooled, "prognostic-association");

const relma = ["relmacabtagene-autoleucel"];
const reliance = report(lymphoma, "reliance", THIRD_LINE_PLUS, { intervention: relma, comparator: [], comparatorKind: "none" });
const response = "Investigators assessed responses across several large B-cell lymphoma subtypes. A response alone cannot show whether people live longer.";
reliance("orr", orr, "At three months, 60.3% of evaluable patients responded to relma-cel.", response, "single-arm");
reliance("best", orr, "The best overall response rate with relma-cel was 75.9%.", response, "single-arm");
reliance("cr", cr, "A complete response occurred in 51.7% of evaluable relma-cel recipients.", response, "single-arm");
const censored = "Follow-up was short and many observations were censored. Disease control alone cannot establish a mortality benefit.";
reliance("os", os, "Median survival after relma-cel infusion remained unreached at a median follow-up of 8.9 months.", censored, "single-arm");
reliance("pfs", pfs, "Median time from relma-cel infusion to progression or death was 7 months.", censored, "single-arm");
for (const [key, event, rate] of [
  ["serious", "Serious adverse events", 23.7], ["crs", "Cytokine release syndrome", 47.5],
  ["crs-g3", "Grade 3 cytokine release syndrome", 3.4], ["crs-g4", "Grade 4 cytokine release syndrome", 1.7],
  ["neuro", "Neurotoxicity", 20.3], ["neuro-g3", "Grade 3 neurotoxicity", 5.1],
  ["infection", "Infection", 17], ["febrile", "Grade 3 febrile neutropenia", 5.1],
] as const) {
  reliance(key, ae, `${event} affected ${rate}% of treated relma-cel recipients.`,
    "The safety population pools both doses and includes a participant excluded from the efficacy analysis.", "single-arm");
}
reliance("fatal", ae, "The relma-cel safety table records grade 5 toxicity in 1.7% of treated patients.",
  "The patient died from sepsis during cytokine release syndrome. The investigator judged the death unrelated to the cell therapy.", "single-arm");
const doses = report(lymphoma, "reliance", THIRD_LINE_PLUS, {
  intervention: [{ kind: "drug", id: relma[0], qualifier: "lower-dose" }],
  comparator: [{ kind: "drug", id: relma[0], qualifier: "higher-dose" }], comparatorKind: "active",
});
const doseLimit = "The trial randomised dose within a single therapy. Small groups and few severe events limit comparisons between doses.";
doses("dose-crs", ae, "Cytokine release syndrome affected 48.1% at the lower relma-cel dose and 46.9% at the higher dose.", doseLimit, "rate-description");
doses("dose-neuro", ae, "Neurotoxicity affected 11.1% at the lower relma-cel dose and 28.1% at the higher dose.", doseLimit, "rate-description");

const liso = ["lisocabtagene-maraleucel"];
const transform = report(lymphoma, "transform", EARLY_FAILURE_ELIGIBLE, {
  intervention: liso, comparator: [{ kind: "strategy", id: "salvage-immunochemotherapy-and-transplant-in-responders" }], comparatorKind: "active",
});
const primary = "These estimates describe the primary analysis. Disease control cannot establish a mortality benefit, and follow-up continued.";
transform("efs-median", efs, "At primary analysis, median time to an event was unreached with liso-cel and 2.4 months with standard care.",
  "Events included failure to respond and starting new therapy for lack of efficacy. This combined outcome cannot establish a mortality benefit.");
transform("efs-18m", efs, "At 18 months, 52.6% with liso-cel and 20.8% with standard care remained event-free.", primary);
transform("efs-subgroups", efs, "The direction of the event-free estimates favoured liso-cel across prespecified subgroups.",
  "The main text gives no interaction test. A consistent direction cannot establish an equal effect across groups or a mortality benefit.");
transform("pfs-median", pfs, "Median time to progression or death was unreached with liso-cel and 6.2 months with standard care at primary analysis.", primary);
transform("pfs-18m", pfs, "At 18 months, 58.2% with liso-cel and 28.8% with standard care remained free of progression or death.", primary);
transform("pfs-hr", pfs, "The hazard ratio for progression or death with liso-cel versus standard care was 0.400 at primary analysis.", primary);
transform("orr", orr, "Independent reviewers recorded responses in 87% with liso-cel and 49% with standard care.", primary);
const crossover = "Many patients crossed from standard care to cell therapy. Later follow-up covers the same randomised population.";
transform("os-median", os, "At primary analysis, median survival was unreached with liso-cel and 29.9 months with standard care.", crossover);
transform("os-18m", os, "Estimated survival at 18 months was 73.1% with liso-cel and 60.6% with standard care as randomised.", crossover);
transform("os-hr", os, "The primary analysis found no statistically significant difference in survival by assignment to liso-cel or standard care (hazard ratio 0.724).",
  crossover, "randomized-comparison", { imprecise: "The interval allows a lower or higher hazard of death." });
const model = "The model estimates what might have happened without crossover. Its assumptions cannot be checked fully against the observed trial.";
transform("os-two-stage", os, "The two-stage model adjusting for crossover estimated a hazard ratio for death of 0.415 for liso-cel versus standard care.", model, "rate-description");
transform("os-rpsft", os, "The rank-preserving model adjusting for crossover estimated a hazard ratio for death of 0.279 for liso-cel versus standard care.", model, "rate-description");
for (const [key, event, cell, standard] of [
  ["severe", "Grade 3 or higher events", 92, 89], ["serious", "Serious events", 48, 49],
  ["fatal", "Deaths due to treatment-emergent events", 2, 2], ["neutropenia", "Grade 3 or higher neutropenia", 82, 52],
  ["anaemia", "Grade 3 or higher anaemia", 52, 56], ["platelets", "Grade 3 or higher thrombocytopenia", 50, 68],
  ["febrile", "Grade 3 or higher febrile neutropenia", 12, 23], ["infections", "Severe infections", 15, 21],
  ["cytopenia", "Grade 3 or higher cytopenia on study day 64", 43, 3],
] as const) {
  transform(key, ae, `${event} occurred in ${cell}% of the liso-cel arm and ${standard}% of the standard-care arm.`,
    "The safety sets differ from the randomised groups. Events during treatment can have causes other than treatment.", "rate-description");
}

const lisoSafety = report(lymphoma, "transform", EARLY_FAILURE_ELIGIBLE, { intervention: liso, comparator: [], comparatorKind: "none" });
for (const [key, event, rate] of [
  ["crs", "Cytokine release syndrome", 49], ["crs-g3", "Grade 3 cytokine release syndrome", 1],
  ["neuro", "Neurological events", 11], ["neuro-g3", "Grade 3 neurological events", 4],
] as const) {
  lisoSafety(key, ae, `${event} affected ${rate}% in the liso-cel safety arm.`,
    "The special-interest table reports this arm alone and uses the full safety denominator.", "single-arm");
}
const crossed = report(lymphoma, "transform", THIRD_LINE_PLUS, {
  intervention: [{ kind: "strategy", id: "car-t-after-crossover" }], comparator: [], comparatorKind: "none",
});
const selection = "These patients crossed over after standard care failed. Their outcomes cannot estimate the effect of earlier treatment on mortality.";
const selected = { analysis: "Crossover endpoints were exploratory.", subgroup: "Membership depended on care after randomisation." };
crossed("crossover-orr", orr, "Among patients infused after crossover, 61% responded.", selection, "single-arm", selected);
crossed("crossover-cr", cr, "Among patients infused after crossover, 53% had a complete response.", selection, "single-arm", selected);
crossed("crossover-efs", efs, "The crossover group had a median time to an event of 5.9 months.", selection, "single-arm", selected);

const agile = report(aml, "agile", unfitIdh1, { ...arms.agile, comparatorKind: "active" });
const updated = { analysis: "The long-term analysis was post hoc and included additional participants." };
agile("deaths", os, "At extended follow-up, investigators recorded 37 deaths with ivosidenib plus azacitidine and 58 with placebo plus azacitidine.",
  "These counts accompany the published time-to-event estimates. They do not account for differences in observation time.", "rate-description", updated);

for (const [key, event, drug, placebo] of [
  ["anaemia", "Grade 3 or higher anaemia", 26.4, 27], ["neutropenia", "Grade 3 or higher neutropenia", 30.6, 21.6],
  ["platelets", "Grade 3 or higher thrombocytopenia", 25, 18.9], ["febrile", "Grade 3 or higher febrile neutropenia", 27.8, 33.8],
  ["pneumonia", "Grade 3 or higher pneumonia", 22.2, 29.7], ["infection", "Grade 3 or higher infection", 22.2, 31.1],
  ["bleeding", "Grade 3 or higher bleeding", 6.9, 8.1], ["qt", "QT prolongation", 29.2, 12.2],
  ["qt-severe", "Grade 3 or higher QT prolongation", 12.5, 4.1], ["differentiation", "Differentiation syndrome", 13.9, 8.1],
  ["differentiation-severe", "Grade 3 or higher differentiation syndrome", 4.2, 4.1],
  ["stop", "Stopping treatment because of adverse events", 26.4, 25.7], ["reduce", "Dose reductions because of adverse events", 18.1, 8.1],
  ["fatal", "Fatal adverse events", 15.3, 31.1],
] as const) {
  agile(key, key === "stop" ? "treatment-discontinuation" : ae,
    `${event} occurred in ${drug}% with ivosidenib plus azacitidine and ${placebo}% with placebo plus azacitidine.`,
    key === "fatal" ? "Investigators judged none of the fatal events related to treatment."
      : "The safety analysis includes treated patients. Exposure lasted longer with ivosidenib, which affects the opportunity to observe events.",
    "rate-description", updated);
}

// Use the care-received axis for transfusion use, keeping the definition of independence in the results.
const baseline = { ...updated, subgroup: "These groups were defined by transfusion use at study entry." };
const support = "These are separate baseline groups. The report gives no interaction test showing that starting transfusion status changes the treatment effect.";
agile("conversion", "treatment-received", "Among those needing transfusions at baseline, 53.8% with ivosidenib and 17.1% with placebo became transfusion independent on azacitidine.", support, "randomized-subgroup", baseline);
agile("maintenance", "treatment-received", "Among those initially transfusion independent, 70.6% with ivosidenib and 67.6% with placebo maintained independence on azacitidine.", support, "randomized-subgroup", baseline);

const molecular = report(aml, "agile", unfitIdh1, { intervention: arms.agile.intervention, comparator: [], comparatorKind: "none" });
const sampling = { analysis: "The molecular analyses were exploratory.", subgroup: "Only responders with marrow available during treatment entered these analyses." };
const association = "Response groups formed during treatment. The comparison cannot establish that deeper clearance caused longer survival or that the marker predicts treatment benefit.";
molecular("clearance", "mrd-negativity", "Among evaluable responders on ivosidenib plus azacitidine, 10 of 33 met the molecular clearance criteria.",
  "The analysis required both remission and a marrow sample. Clearance alone does not establish a mortality benefit.", "single-arm", sampling);
molecular("mrd-os", os, "Among ivosidenib responders, survival did not differ significantly by molecular clearance under the original definition (one-sided P = 0.19).", association, "prognostic-association", sampling);
molecular("exploratory-os", os, "Among ivosidenib responders, survival was longer below the exploratory 1% molecular threshold (one-sided P = 0.03).", association, "prognostic-association", sampling);
