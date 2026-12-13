import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { eliana } from "./all-treatment/situations";
import { olderFirst } from "./cll-treatment/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// SHA-256 of each single-article JATS response. NCBI PMC efetch for the manuscripts,
// Europe PMC fullTextXML for ELIANA.
// PMC4722809 1f9ec982bd1843d39d516c2cbd6e28757cd50f120f3f4b43cebe41a66287631e
// PMC3662469 c94e07f7061ba7ef32a25bc3406d497a2a13ae5c76acca2d04d4724e775afb8b
// PMC7720281 173e49d61af230c8bf48d7cc02b79c61624eded52e82386f1f6c81baec383843
// PMC10022844 bca259012bb761b55c0c22300426fe283a00ba527f2bae311b58527de4f88f0a

const cll: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p15-heme-resonate2-itt", trial: "resonate-2", n: 269, description: "Randomised older adults with untreated CLL or small lymphocytic lymphoma" },
    { id: "p15-heme-resonate2-mutated", trial: "resonate-2", containedIn: "p15-heme-resonate2-itt", description: "Mutated IGHV at baseline" },
    { id: "p15-heme-resonate2-unmutated", trial: "resonate-2", containedIn: "p15-heme-resonate2-itt", description: "Unmutated IGHV at baseline" },
    { id: "p15-heme-resonate2-safety", trial: "resonate-2", containedIn: "p15-heme-resonate2-itt",
      overlapsWith: ["p15-heme-resonate2-mutated", "p15-heme-resonate2-unmutated"],
      description: "Safety population of 135 ibrutinib recipients and 132 chlorambucil recipients" },
  ],
};
const skin: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p15-heme-study201-itt", trial: "study-201", n: 260, description: "All randomised patients with early mycosis fungoides" },
    { id: "p15-heme-study201-ia", trial: "study-201", n: 141, containedIn: "p15-heme-study201-itt", description: "Stage IA at baseline" },
    { id: "p15-heme-study201-ib", trial: "study-201", n: 119, containedIn: "p15-heme-study201-itt", description: "Stage IB or IIA at baseline" },
    { id: "p15-heme-study201-safety", trial: "study-201", n: 255, containedIn: "p15-heme-study201-itt",
      overlapsWith: ["p15-heme-study201-ia", "p15-heme-study201-ib"], description: "Patients who applied either preparation" },
  ],
};
const lymphoma: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p15-heme-interb-expanded", trial: "inter-b-nhl-ritux-2010", n: 361, description: "Sensitivity analysis including children still on treatment when randomisation stopped" },
    { id: "p15-heme-interb-main", trial: "inter-b-nhl-ritux-2010", n: 328, containedIn: "p15-heme-interb-expanded",
      description: "Main randomised analysis of high-risk paediatric mature B-cell cancers, mostly Burkitt lymphoma" },
    { id: "p15-heme-interb-b", trial: "inter-b-nhl-ritux-2010", containedIn: "p15-heme-interb-main", description: "Therapeutic group B as counted in the events table" },
    { id: "p15-heme-interb-c1", trial: "inter-b-nhl-ritux-2010", containedIn: "p15-heme-interb-main", description: "Therapeutic group C1 as counted in the events table" },
    { id: "p15-heme-interb-c3", trial: "inter-b-nhl-ritux-2010", containedIn: "p15-heme-interb-main", description: "Therapeutic group C3 as counted in the events table" },
    { id: "p15-heme-interb-safety", trial: "inter-b-nhl-ritux-2010", n: 315, containedIn: "p15-heme-interb-main",
      overlapsWith: ["p15-heme-interb-b", "p15-heme-interb-c1", "p15-heme-interb-c3"],
      description: "Acute toxicity analysis excluding patients with missing data or only prephase treatment" },
  ],
};
const all: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p15-heme-eliana-responders", trial: "eliana", n: 66, containedIn: "all-eliana-79", description: "Complete remission with or without full blood count recovery at any time" },
    { id: "p15-heme-eliana-no-further", trial: "eliana", n: 32, containedIn: "p15-heme-eliana-responders", description: "Responders without subsequent therapy during complete remission" },
    { id: "p15-heme-eliana-late", trial: "eliana", n: 49, containedIn: "all-eliana-79", overlapsWith: ["p15-heme-eliana-responders"],
      description: "Patients in the late adverse event analysis beyond a year after infusion" },
  ],
};

export const pool15HemeBackfill: Record<string, SliceAddition> = {
  "cll-treatment": cll,
  "t-cell-lymphoma": skin,
  "dlbcl-treatment": lymphoma,
  "all-treatment": all,
};

type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen">;
type Inference = NonNullable<ClaimInput["evidence"]>[number]["inference"];
const ae = "adverse-event", stop = "treatment-discontinuation", response = "objective-response";
const pfs = "progression-free-survival", efs = "event-free-survival", os = "overall-survival";
const rate = "rate-description", subgroup = "randomized-subgroup";

function report(slice: SliceAddition, prefix: string, situation: Situation, arms: Arms) {
  const single = arms.comparatorKind === "none";
  return (key: string, endpoint: Endpoint, statement: string, limit: string,
    inference: Inference = single ? "single-arm" : "randomized-comparison", applicability?: Record<string, string>) => {
    const id = "p15-heme-" + prefix + "-" + key;
    slice.bindings.push({ result: id, population: situation, endpoint, ...arms });
    slice.claims.push({
      id, statement, situation, outcome: { endpoint },
      kind: endpoint === ae || endpoint === stop ? "safety" : inference.startsWith("randomized") ? "effect" : "rate",
      intervention: arms.intervention, comparator: arms.comparator, regimen: arms.regimen,
      evidence: [{ result: id, direction: "supports", inference, applicability }],
    });
    slice.defeaters.push({
      id: id + (single ? "-no-control" : "-limit"), kind: "undercutting", status: "open",
      target: { claim: id }, basis: { result: id },
      statement: single ? "There was no concurrent control group. " + limit : limit,
    });
  };
}

const oral: Arms = { intervention: ["ibrutinib"], comparator: ["chlorambucil"], comparatorKind: "active" };
const first = report(cll, "resonate2", olderFirst, oral);
const control = "The trial studied older adults without the high-risk chromosome deletion. Disease control alone cannot show an effect on mortality.";
first("pfs", pfs, "Median time to progression or death was not reached with ibrutinib and was 18.9 months with chlorambucil.", control);
first("pfs-rate", pfs, "At 18 months, 90% with ibrutinib and 52% with chlorambucil remained free of progression or death.", control);
first("pfs-hr", pfs, "Independent review found a hazard ratio of 0.16 for progression or death with ibrutinib versus chlorambucil.", control);
first("local-hr", pfs, "Investigators estimated a hazard ratio of 0.09 for progression or death with ibrutinib versus chlorambucil.",
  "Investigators knew which treatment each patient received. This was a sensitivity analysis of the same patients.");
for (const [status, percent] of [["mutated", 51], ["unmutated", 47]] as const) {
  const stratum = report(cll, "resonate2", { ...olderFirst, cllIghvStatus: [status] }, oral);
  stratum(status, pfs, `With ${status} IGHV, approximately 89% on ibrutinib and ${percent}% on chlorambucil remained free of progression or death at 18 months.`,
    "The paper gives an approximate estimate for ibrutinib. Separate rates cannot establish that the treatment effect varies by IGHV status.",
    subgroup, { subgroup: "The report does not establish that this comparison was planned in advance." });
}
const deaths = "Few deaths occurred and follow-up was short. Patients could switch to ibrutinib after progression on chlorambucil.";
first("os", os, "Median overall survival had not been reached in either treatment group.", deaths);
first("os-hr", os, "The hazard ratio for death with ibrutinib versus chlorambucil was 0.16.", deaths);
first("os-rate", os, "Estimated survival at 24 months was 98% with ibrutinib and 85% with chlorambucil.", deaths);
const depth = "Response at this assessment cannot establish how long disease control lasts.";
first("orr", response, "Independent review found a response in 86% with ibrutinib and 35% with chlorambucil.", depth, rate);
first("cr", "complete-response", "Complete response, including incomplete blood count recovery, occurred in 4% with ibrutinib and 2% with chlorambucil.", depth, rate);
const exposure = "Patients on ibrutinib were observed for adverse events for longer because treatment lasted longer.";
for (const [key, event, a, b] of [
  ["diarrhoea", "diarrhoea of any grade", 57, 22], ["neutropenia", "severe or worse neutropenia", 14, 24],
  ["hypertension", "severe or worse hypertension", 6, 0], ["pneumonia", "severe or worse pneumonia", 5, 2],
  ["severe-diarrhoea", "severe or worse diarrhoea", 5, 0], ["thrombocytopenia", "severe or worse thrombocytopenia", 3, 8],
  ["febrile", "severe or worse febrile neutropenia", 3, 3], ["basal", "basal-cell carcinoma reported as a serious adverse event", 5, 0],
  ["af", "atrial fibrillation", 8, 1],
] as const) {
  first(key, ae, `During treatment, ${a} of 135 patients on ibrutinib and ${b} of 132 on chlorambucil had ${event}.`, exposure, rate);
}
first("stop", stop, "Adverse events led 9% on ibrutinib and 23% on chlorambucil to stop treatment.", exposure, rate);

const topical = report(skin, "study201", { cancer: "mycosis-fungoides" }, {
  intervention: ["mechlorethamine"], comparator: ["mechlorethamine"], comparatorKind: "active",
  regimen: "Topical gel versus compounded ointment in early mycosis fungoides",
});
const lesions = "CAILS scores selected skin lesions. Other areas of skin can respond differently.";
topical("response", response, "A confirmed response in selected lesions occurred in 76 of 130 patients using gel and 62 of 130 using ointment.", lesions);
topical("cr", "complete-response", "The selected lesions cleared completely in 18 of 130 patients using gel and 15 of 130 using ointment.", lesions, rate);
topical("ratio", response, "The response ratio of 1.23 for gel versus ointment met the prespecified non-inferiority criterion.",
  "The interval includes equal response rates. The primary analysis cannot establish superiority.");
const stage = { subgroup: "The paper reports responses within baseline strata without establishing that these comparisons were planned." };
const interaction = "Separate stage estimates cannot establish that stage changes the effect of the formulation.";
for (const [key, label, a, b, ratio] of [["ia", "IA", 59, 40, 1.48], ["ib", "IB or IIA", 57, 55, 1.04]] as const) {
  topical(key, response, `At stage ${label}, selected lesions responded in ${a}% using gel and ${b}% using ointment.`, interaction, subgroup, stage);
  topical(key + "-ratio", response, `At stage ${label}, the ratio of response rates for gel versus ointment was ${ratio}.`, interaction,
    subgroup, key === "ib" ? { ...stage, imprecise: "The interval includes equal response rates." } : stage);
}
topical("time", response, "Median time to a confirmed skin response was 26 weeks with gel and 42 weeks with ointment.",
  "An earlier response cannot establish that a response lasts longer.");
topical("mswat", response, "On whole-skin assessment, 47% responded to gel and 46% to ointment.",
  "This secondary measure covers more skin than the primary assessment.", rate);
const local = "Only patients who used study medication contributed. These findings apply to topical treatment of early disease.";
for (const [key, event, gel, ointment] of [
  ["irritation", "skin irritation", 32, 18], ["itch", "itching", 25, 20], ["erythema", "skin redness", 22, 18],
  ["dermatitis", "contact dermatitis", 19, 19], ["pigment", "skin darkening", 7, 9], ["folliculitis", "folliculitis", 7, 5],
] as const) {
  topical(key, ae, `During treatment, ${gel} of 128 patients using gel and ${ointment} of 127 using ointment reported ${event}.`, local, rate);
}
topical("stop", stop, "Skin reactions led 26 of 128 gel users and 22 of 127 ointment users to withdraw under the protocol.",
  "The paper gives different counts in its discussion of possible allergic dermatitis. These counts come from the protocol-defined withdrawal comparison.", rate);

// DLBCL was a minority histology. Keep the mixed paediatric cohort off adult DLBCL situations.
const lmb = { kind: "strategy", id: "paediatric-lmb-chemotherapy" } as const;
const ritux = report(lymphoma, "interb", { cancer: "non-hodgkin-lymphoma" }, {
  intervention: ["rituximab", lmb], comparator: [lmb], comparatorKind: "active",
  regimen: "High-risk paediatric mature B-cell lymphoma or leukaemia, LMB with or without rituximab",
});
const pooled = "Randomisation stopped early for efficacy. Most children had Burkitt lymphoma, so these pooled results cannot establish a separate effect in diffuse large B-cell lymphoma.";
const extended = "The expanded analysis includes patients advised to receive rituximab regardless of assignment. It overlaps the main analysis.";
for (const [prefix, label, event, controlEvent, hr, alive, controlAlive, deathHr, limit] of [
  ["", "main analysis", 93.9, 82.3, 0.32, 95.1, 87.3, 0.36, pooled],
  ["sensitivity-", "sensitivity analysis", 92.8, 83.4, 0.40, 94.3, 88.5, 0.45, extended],
] as const) {
  ritux(prefix + "efs", efs, `In the paediatric ${label}, ${event}% with added rituximab and ${controlEvent}% with chemotherapy alone remained event-free at three years.`, limit);
  ritux(prefix + "efs-hr", efs, `In the paediatric ${label}, the hazard ratio for a first event with added rituximab was ${hr}.`, limit);
  ritux(prefix + "os", os, `In the paediatric ${label}, three-year survival was ${alive}% with added rituximab and ${controlAlive}% with chemotherapy alone.`, limit);
  ritux(prefix + "os-hr", os, `In the paediatric ${label}, the hazard ratio for death with added rituximab was ${deathHr}.`, limit);
}
for (const [key, a, n, b, m] of [["b", 5, 81, 14, 84], ["c1", 4, 65, 10, 64], ["c3", 1, 18, 4, 16]] as const) {
  ritux(key + "-events", efs, `In therapeutic group ${key.toUpperCase()}, a first event occurred in ${a} of ${n} children with added rituximab and ${b} of ${m} with chemotherapy alone.`,
    "These are observed event counts. They do not account for follow-up time or test whether effects differ across therapeutic groups.", subgroup);
}
for (const [key, timing, event, a, b] of [
  ["all", "Across therapy", "an adverse event", 61, 50], ["pre", "During the prephase", "an adverse event", 10, 17],
  ["post", "After the prephase", "an adverse event", 54, 37], ["febrile", "After the prephase", "febrile neutropenia", 19, 10],
  ["stomatitis", "After the prephase", "stomatitis", 13, 7], ["infection", "After the prephase", "an infection", 30, 17],
] as const) {
  ritux(key, ae, `${timing}, ${a} of 162 children assigned rituximab plus chemotherapy and ${b} of 153 assigned chemotherapy alone had ${event} of grade 4 or higher.`,
    "The acute toxicity analysis excluded children with missing data and those who received only prephase treatment.", rate);
}

const infused = report(all, "eliana", eliana, { intervention: ["tisagenlecleucel"], comparator: [], comparatorKind: "none" });
const selected = "Only infused patients contributed. Patients who enrolled but never reached infusion are excluded.";
infused("remission", response, "Within three months of infusion, 65 of 79 patients achieved remission.", selected);
infused("efs", efs, "Median time without an event was 24 months among infused patients.", selected);
infused("os", os, "Median overall survival had not been reached among infused patients.", selected);
infused("responder-efs", efs, "Among responders, median time without an event had not been reached.",
  "Response was determined after infusion. Responders are a selected part of the infused population.");
for (const [key, label, earlier, later, limit] of [
  ["censored", "With follow-up censored at subsequent therapy", 58, 52, "Patients starting further therapy may differ in their underlying risk of relapse."],
  ["uncensored", "With follow-up continuing after subsequent therapy", 52.3, 47.8, "Outcomes can reflect later treatments, including transplantation."],
  ["untreated", "Among responders without further therapy during remission", 81, 76, "Later treatment was not assigned at random. This group cannot establish whether further treatment helps."],
] as const) {
  for (const [month, percent] of [[24, earlier], [36, later]] as const) {
    infused(key + "-" + month, "recurrence-free-survival", `${label}, estimated relapse-free survival was ${percent}% at ${month} months.`, limit);
  }
}
// Late percentages are printed without event counts. Do not back-calculate counts from rounded rates.
for (const [key, event, percent] of [["late", "adverse events", 29], ["infection", "infections", 20.4], ["skin", "skin disorders", 6.1]] as const) {
  infused(key, ae, `More than a year after infusion, ${percent}% of the 49 patients followed for late toxicity had grade 3 or 4 ${event}.`,
    "Only patients followed beyond a year contributed. Earlier and later toxicity rates have different denominators.");
}
